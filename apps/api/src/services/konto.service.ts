import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type {
  Anmeldung,
  EmailBestaetigen,
  PasswortZuruecksetzen,
  Registrierung,
} from '@eligibilitycheck/shared';
import argon2 from 'argon2';
import { SignJWT } from 'jose';
import type { Types } from 'mongoose';
import { HaushaltModel } from '../models/haushalt.model.js';
import {
  RefreshTokenModel,
  UserModel,
  VerifizierungsTokenModel,
  type UserDokument,
  type VerifizierungsTokenDokument,
} from '../models/konto.model.js';
import {
  mailBestaetigen,
  mailLoeschungAngekuendigt,
  mailPasswortReset,
  mailSchonRegistriert,
  type Mailversand,
} from './mail.service.js';

const MINUTE = 60_000;
const STUNDE = 60 * MINUTE;
export const ZUGANG_MS = 15 * MINUTE;
export const ERNEUERUNG_MS = 30 * 24 * STUNDE;
const TAG = 24 * STUNDE;
const LINK_MS = { email: 24 * STUNDE, passwort: STUNDE } as const;

// architektur.md 10.4 — zusammen hoechstens 24 Monate ohne Anmeldung
const INAKTIV_MONATE = 23;
const VORWARNUNG_MS = 30 * TAG;
/** Nie bestaetigte Adressen; der Link darin gilt nur einen Tag */
const UNBESTAETIGT_MS = 7 * TAG;

// architektur.md 9 — Startwerte nach OWASP; das Salt erzeugt argon2 selbst
const ARGON2 = { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

/** Fachfehler; den Statuscode waehlt die Fehler-Middleware (architektur.md 11.1). */
export class KontoFehler extends Error {
  constructor(
    readonly art:
      | 'anmeldungFehlgeschlagen'
      | 'sitzungAbgelaufen'
      | 'linkUngueltig'
      | 'passwortFalsch'
      | 'haushaltNichtGefunden'
      | 'zuVieleHaushalte',
  ) {
    super(art);
    this.name = 'KontoFehler';
  }
}

/** Was der Controller in Cookies legt. */
export interface Sitzung {
  zugang: string;
  erneuerung: string;
  angemeldetBleiben: boolean;
}

const neuesToken = () => randomBytes(32).toString('base64url');
// Ohne Salt: Der Wert ist zufaellig und 32 Byte lang, Wortlisten helfen nicht
const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const inMs = (ms: number) => new Date(Date.now() + ms);

/** Setzt die Frist der Inaktivitaetsloeschung zurueck, samt einer schon verschickten Warnung. */
const aktivJetzt = (dazu: { emailVerifiziert?: true; passwordHash?: string } = {}) => ({
  $set: { ...dazu, zuletztAngemeldet: new Date() },
  $unset: { loeschungAngekuendigtAm: 1 },
});

/** Alles, was an einem Konto haengt, ausser dem Konto selbst. */
const loescheDaten = (userId: Types.ObjectId) =>
  Promise.all([
    HaushaltModel.deleteMany({ userId }),
    RefreshTokenModel.deleteMany({ userId }),
    VerifizierungsTokenModel.deleteMany({ userId }),
  ]);

/**
 * Registrierung, Anmeldung und Sitzungen (docs/architektur.md 9).
 *
 * Grundsatz: Keine Antwort verraet, ob es zu einer Adresse ein Konto gibt. Deshalb
 * ist die Anmeldung vor der Bestaetigung nicht moeglich und scheitert mit derselben
 * Meldung wie ein falsches Passwort — sonst zeigte „registrieren, dann anmelden“,
 * ob die Adresse schon vergeben war.
 */
export class KontoService {
  /** Gegen diesen Hash rechnet die Anmeldung bei unbekannter Adresse: gleiche Antwortzeit */
  private readonly platzhalter = argon2.hash(neuesToken(), ARGON2);

  constructor(
    private readonly jwtSecret: Uint8Array,
    /** Adresse des Frontends, fuer Links in Mails */
    private readonly appUrl: string,
    private readonly sendeMail: Mailversand,
  ) {}

  async registriere({ email, passwort }: Registrierung): Promise<void> {
    const passwordHash = await argon2.hash(passwort, ARGON2);
    let user;
    try {
      /*
       * In einem Schritt: neu anlegen oder ein unbestaetigtes Konto uebernehmen — daran
       * haengen noch keine Daten, und es kann von jemand anderem stammen. Gibt es ein
       * bestaetigtes Konto, scheitert das Anlegen am eindeutigen Index.
       */
      user = await UserModel.findOneAndUpdate(
        { email, emailVerifiziert: false },
        { $set: { passwordHash, erstelltAm: new Date() } },
        { upsert: true, returnDocument: 'after' },
      );
    } catch (fehler) {
      if ((fehler as { code?: unknown }).code !== 11000) throw fehler;
      await this.sendeMail(mailSchonRegistriert(email, `${this.appUrl}/konto/passwort-vergessen`));
      return;
    }
    // Reste eines abgebrochenen Loeschlaufs gehoeren nicht ins neue Konto
    await HaushaltModel.deleteMany({ userId: user._id });
    const token = await this.neuerLink(user._id, 'email');
    await this.sendeMail(mailBestaetigen(email, this.link('email-bestaetigen', token)));
  }

  /**
   * Der Link allein genuegt nicht: Wer eine fremde, noch unbestaetigte Adresse erneut
   * registriert, setzt sein eigenes Passwort, und die Inhaberin bestaetigte es mit.
   */
  async bestaetigeEmail({ token, passwort }: EmailBestaetigen): Promise<void> {
    const gefunden = await VerifizierungsTokenModel.findOne({
      tokenHash: tokenHash(token),
      zweck: 'email',
      laeuftAbAm: { $gt: new Date() },
    });
    const user = gefunden && (await UserModel.findById(gefunden.userId));
    if (!user) throw new KontoFehler('linkUngueltig');
    // Ein Tippfehler verbraucht den Link nicht
    if (!(await argon2.verify(user.passwordHash, passwort))) {
      throw new KontoFehler('passwortFalsch');
    }
    // Nur genau dieses Passwort: Es kann sich seit der Pruefung geaendert haben
    const { matchedCount } = await UserModel.updateOne(
      { _id: user._id, passwordHash: user.passwordHash },
      aktivJetzt({ emailVerifiziert: true }),
    );
    if (matchedCount === 0) throw new KontoFehler('linkUngueltig');
    await VerifizierungsTokenModel.deleteOne({ _id: gefunden._id });
  }

  async meldeAn(an: Anmeldung): Promise<Sitzung> {
    const user = await UserModel.findOne({ email: an.email });
    const passt = await argon2.verify(user?.passwordHash ?? (await this.platzhalter), an.passwort);
    if (!user?.emailVerifiziert || !passt) throw new KontoFehler('anmeldungFehlgeschlagen');
    await UserModel.updateOne({ _id: user._id }, aktivJetzt());
    // Die Version von vor der Passwortpruefung: Kam ein Reset dazwischen, gilt die Sitzung nicht
    return this.neueSitzung(user, randomUUID(), an.angemeldetBleiben);
  }

  /** Rotation: Jedes Refresh-Token gilt genau einmal. */
  async erneuere(token: string | undefined): Promise<Sitzung> {
    if (!token) throw new KontoFehler('sitzungAbgelaufen');
    const hash = tokenHash(token);
    // Pruefen und Entwerten in einem Schritt, sonst kaemen zwei gleichzeitige Anfragen durch
    const altes = await RefreshTokenModel.findOneAndUpdate(
      { tokenHash: hash, verwendetAm: null, laeuftAbAm: { $gt: new Date() } },
      { verwendetAm: new Date() },
    );
    if (!altes) {
      // Schon verbraucht heisst: Es gibt eine Kopie. Dann gilt die ganze Familie nicht mehr
      const verbraucht = await RefreshTokenModel.findOne({
        tokenHash: hash,
        verwendetAm: { $ne: null },
      });
      if (verbraucht) await RefreshTokenModel.deleteMany({ familieId: verbraucht.familieId });
      throw new KontoFehler('sitzungAbgelaufen');
    }
    const user = await UserModel.findById(altes.userId);
    if (user?.sitzungsVersion !== altes.sitzungsVersion) {
      await RefreshTokenModel.deleteMany({ familieId: altes.familieId });
      throw new KontoFehler('sitzungAbgelaufen');
    }
    const sitzung = await this.neueSitzung(user, altes.familieId, altes.angemeldetBleiben);
    // Wurde die Familie waehrenddessen widerrufen, darf das neue Token nicht uebrig bleiben
    if (!(await RefreshTokenModel.exists({ tokenHash: hash }))) {
      await RefreshTokenModel.deleteMany({ familieId: altes.familieId });
      throw new KontoFehler('sitzungAbgelaufen');
    }
    // Wer angemeldet bleibt, meldet sich nie neu an — sonst gaelte er als inaktiv (10.4)
    await UserModel.updateOne({ _id: altes.userId }, aktivJetzt());
    return sitzung;
  }

  async meldeAb(token: string | undefined): Promise<void> {
    if (!token) return;
    const gefunden = await RefreshTokenModel.findOne({ tokenHash: tokenHash(token) });
    if (gefunden) await RefreshTokenModel.deleteMany({ familieId: gefunden.familieId });
  }

  async fordereResetAn(email: string): Promise<void> {
    const user = await UserModel.findOne({ email });
    if (!user) return;
    const token = await this.neuerLink(user._id, 'passwort');
    await this.sendeMail(mailPasswortReset(email, this.link('passwort-zuruecksetzen', token)));
  }

  async setzePasswortZurueck({ token, passwort }: PasswortZuruecksetzen): Promise<void> {
    const userId = await this.verbraucheLink(token, 'passwort');
    const passwordHash = await argon2.hash(passwort, ARGON2);
    // Der Link kam an der Adresse an, damit ist sie auch bestaetigt
    await UserModel.updateOne(
      { _id: userId },
      {
        ...aktivJetzt({ passwordHash, emailVerifiziert: true }),
        // Beendet auch Access-Tokens, die sonst noch bis zu 15 Minuten galten
        $inc: { sitzungsVersion: 1 },
      },
    );
    await RefreshTokenModel.deleteMany({ userId });
  }

  /**
   * Sofort und vollstaendig (architektur.md 10.4). Die Haushalte zuerst: Bricht es
   * mittendrin ab, gibt es das Konto noch, und der Mensch kann es erneut versuchen.
   */
  async loescheKonto(userId: string, passwort: string): Promise<void> {
    const user = await UserModel.findById(userId);
    if (!user) throw new KontoFehler('sitzungAbgelaufen');
    if (!(await argon2.verify(user.passwordHash, passwort))) {
      throw new KontoFehler('passwortFalsch');
    }
    await loescheDaten(user._id);
    await UserModel.deleteOne({ _id: user._id });
    // Was ein anderer Tab waehrenddessen noch geschrieben hat
    await loescheDaten(user._id);
  }

  /**
   * Der taegliche Lauf (architektur.md 10.4): warnen nach 23 Monaten ohne Anmeldung,
   * loeschen 30 Tage nach der Warnung. Scheitert ein Konto, geht es mit dem naechsten
   * weiter; der Lauf am folgenden Tag versucht es erneut.
   */
  async loescheInaktive(): Promise<{
    geloescht: number;
    angekuendigt: number;
    fehler: unknown[];
  }> {
    const ergebnis = { geloescht: 0, angekuendigt: 0, fehler: [] as unknown[] };
    const grenze = new Date();
    grenze.setMonth(grenze.getMonth() - INAKTIV_MONATE);
    const inaktiv = { emailVerifiziert: true, zuletztAngemeldet: { $lt: grenze } };

    /*
     * Erst sperren, dann loeschen. Pruefen und Sperren ist ein Schritt: Wer sich genau
     * jetzt anmeldet, behaelt alles oder kommt nicht mehr hinein, aber nie in ein halb
     * geloeschtes Konto. Bricht der Lauf ab, findet der naechste die gesperrten wieder.
     */
    await UserModel.updateMany(
      { ...inaktiv, loeschungAngekuendigtAm: { $lte: inMs(-VORWARNUNG_MS) } },
      { emailVerifiziert: false, erstelltAm: new Date(0) },
    );
    const faellig = { emailVerifiziert: false, erstelltAm: { $lt: inMs(-UNBESTAETIGT_MS) } };
    for (const { _id } of await UserModel.find(faellig, { _id: 1 })) {
      try {
        await loescheDaten(_id);
        // Noch einmal mit Bedingung: Eben neu registriert heisst behalten
        const { deletedCount } = await UserModel.deleteOne({ ...faellig, _id });
        ergebnis.geloescht += deletedCount;
      } catch (fehler) {
        ergebnis.fehler.push(fehler);
      }
    }

    const datum = inMs(VORWARNUNG_MS).toLocaleDateString('de-DE', {
      dateStyle: 'long',
      timeZone: 'Europe/Berlin',
    });
    const ohneWarnung = { ...inaktiv, loeschungAngekuendigtAm: null };
    for (const { _id, email } of await UserModel.find(ohneWarnung, { email: 1 })) {
      try {
        // Erst die Mail: Ohne verschickte Warnung darf die Frist nicht laufen
        await this.sendeMail(mailLoeschungAngekuendigt(email, datum, `${this.appUrl}/pruefungen`));
        await UserModel.updateOne({ ...inaktiv, _id }, { loeschungAngekuendigtAm: new Date() });
        ergebnis.angekuendigt += 1;
      } catch (fehler) {
        ergebnis.fehler.push(fehler);
      }
    }
    return ergebnis;
  }

  private async neueSitzung(
    { _id: userId, sitzungsVersion }: Pick<UserDokument, '_id' | 'sitzungsVersion'>,
    familieId: string,
    angemeldetBleiben: boolean,
  ): Promise<Sitzung> {
    const erneuerung = neuesToken();
    await RefreshTokenModel.create({
      tokenHash: tokenHash(erneuerung),
      familieId,
      userId,
      angemeldetBleiben,
      sitzungsVersion,
      laeuftAbAm: inMs(ERNEUERUNG_MS),
    });
    // Nur Kennung, Version und Zeiten — keine E-Mail-Adresse im Token
    const zugang = await new SignJWT({ ver: sitzungsVersion })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId.toString())
      .setIssuedAt()
      .setExpirationTime(inMs(ZUGANG_MS))
      .sign(this.jwtSecret);
    return { zugang, erneuerung, angemeldetBleiben };
  }

  /** Nur der neueste Link je Zweck gilt. */
  private async neuerLink(
    userId: Types.ObjectId,
    zweck: VerifizierungsTokenDokument['zweck'],
  ): Promise<string> {
    const token = neuesToken();
    await VerifizierungsTokenModel.deleteMany({ userId, zweck });
    await VerifizierungsTokenModel.create({
      tokenHash: tokenHash(token),
      userId,
      zweck,
      laeuftAbAm: inMs(LINK_MS[zweck]),
    });
    return token;
  }

  private async verbraucheLink(
    token: string,
    zweck: VerifizierungsTokenDokument['zweck'],
  ): Promise<Types.ObjectId> {
    const gefunden = await VerifizierungsTokenModel.findOneAndDelete({
      tokenHash: tokenHash(token),
      zweck,
      laeuftAbAm: { $gt: new Date() },
    });
    if (!gefunden) throw new KontoFehler('linkUngueltig');
    return gefunden.userId;
  }

  /** Das Token steht hinter `#`: Der Browser schickt es nicht mit, es landet in keinem Log. */
  private link(seite: string, token: string): string {
    return `${this.appUrl}/konto/${seite}#${token}`;
  }
}
