import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Anmeldung, PasswortZuruecksetzen, Registrierung } from '@eligibilitycheck/shared';
import argon2 from 'argon2';
import { SignJWT } from 'jose';
import type { Types } from 'mongoose';
import { HaushaltModel } from '../models/haushalt.model.js';
import {
  RefreshTokenModel,
  UserModel,
  VerifizierungsTokenModel,
  type VerifizierungsTokenDokument,
} from '../models/konto.model.js';
import {
  mailBestaetigen,
  mailPasswortReset,
  mailSchonRegistriert,
  type Mailversand,
} from './mail.service.js';

const MINUTE = 60_000;
const STUNDE = 60 * MINUTE;
export const ZUGANG_MS = 15 * MINUTE;
export const ERNEUERUNG_MS = 30 * 24 * STUNDE;
const LINK_MS = { email: 24 * STUNDE, passwort: STUNDE } as const;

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
        { $set: { passwordHash }, $setOnInsert: { erstelltAm: new Date() } },
        { upsert: true, returnDocument: 'after' },
      );
    } catch (fehler) {
      if ((fehler as { code?: unknown }).code !== 11000) throw fehler;
      await this.sendeMail(mailSchonRegistriert(email, `${this.appUrl}/konto/passwort-vergessen`));
      return;
    }
    const token = await this.neuerLink(user._id, 'email');
    await this.sendeMail(mailBestaetigen(email, this.link('email-bestaetigen', token)));
  }

  async bestaetigeEmail(token: string): Promise<void> {
    const userId = await this.verbraucheLink(token, 'email');
    await UserModel.updateOne({ _id: userId }, { emailVerifiziert: true });
  }

  async meldeAn(an: Anmeldung): Promise<Sitzung> {
    const user = await UserModel.findOne({ email: an.email });
    const passt = await argon2.verify(user?.passwordHash ?? (await this.platzhalter), an.passwort);
    if (!user?.emailVerifiziert || !passt) throw new KontoFehler('anmeldungFehlgeschlagen');
    await UserModel.updateOne({ _id: user._id }, { zuletztAngemeldet: new Date() });
    return this.neueSitzung(user._id, randomUUID(), an.angemeldetBleiben);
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
    const sitzung = await this.neueSitzung(altes.userId, altes.familieId, altes.angemeldetBleiben);
    // Wurde die Familie waehrenddessen widerrufen, darf das neue Token nicht uebrig bleiben
    if (!(await RefreshTokenModel.exists({ tokenHash: hash }))) {
      await RefreshTokenModel.deleteMany({ familieId: altes.familieId });
      throw new KontoFehler('sitzungAbgelaufen');
    }
    // Wer angemeldet bleibt, meldet sich nie neu an — sonst gaelte er als inaktiv (10.4)
    await UserModel.updateOne({ _id: altes.userId }, { zuletztAngemeldet: new Date() });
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
    await UserModel.updateOne({ _id: userId }, { passwordHash, emailVerifiziert: true });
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
    const loescheDaten = () =>
      Promise.all([
        HaushaltModel.deleteMany({ userId }),
        RefreshTokenModel.deleteMany({ userId }),
        VerifizierungsTokenModel.deleteMany({ userId }),
      ]);
    await loescheDaten();
    await UserModel.deleteOne({ _id: userId });
    // Was ein anderer Tab waehrenddessen noch geschrieben hat
    await loescheDaten();
  }

  private async neueSitzung(
    userId: Types.ObjectId,
    familieId: string,
    angemeldetBleiben: boolean,
  ): Promise<Sitzung> {
    const erneuerung = neuesToken();
    await RefreshTokenModel.create({
      tokenHash: tokenHash(erneuerung),
      familieId,
      userId,
      angemeldetBleiben,
      laeuftAbAm: inMs(ERNEUERUNG_MS),
    });
    // Nur sub, iat, exp — keine E-Mail-Adresse im Token
    const zugang = await new SignJWT()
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
