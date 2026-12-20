import { randomBytes, randomUUID } from 'node:crypto';
import { EINWILLIGUNG_VERSION } from '@eligibilitycheck/shared';
import { decodeJwt, jwtVerify, SignJWT } from 'jose';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { erstelleApp } from '../app.js';
import { trenneDatenbank, verbindeDatenbank } from '../config/datenbank.js';
import { ladeEnv } from '../config/env.js';
import { HaushaltModel } from '../models/haushalt.model.js';
import { RefreshTokenModel, UserModel, VerifizierungsTokenModel } from '../models/konto.model.js';
import type { Mail } from '../services/mail.service.js';
import { verschluessele } from '../services/verschluesselung.service.js';

/**
 * Gegen eine echte MongoDB, denn geprueft werden Eindeutigkeit und gleichzeitige
 * Zugriffe. Lokal: MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm test. Ohne die
 * Variable werden die Tests uebersprungen — in der CI nie.
 */
const uri = process.env['MONGODB_TEST_URI'];
it.runIf(process.env['CI'])('die CI hat eine Datenbank', () => expect(uri).toBeTruthy());

const APP = 'http://localhost:5174';
const JWT = 'j'.repeat(43);
const LAUF = 'l'.repeat(43);
const SCHLUESSEL = randomBytes(32);
const PASSWORT = 'korrekt pferd batterie';
const EMAIL = 'mia@example.org';

describe.skipIf(!uri)('Konten (architektur.md 9)', () => {
  let app: ReturnType<typeof erstelleApp>;
  let post: ReturnType<typeof erstellePost>;
  let mails: Mail[];
  let log: string;
  let mailKaputtFuer: string | undefined;

  const erstellePost =
    (origin = APP) =>
    (pfad: string, body: object = {}, cookies: string[] = []) =>
      request(app)
        .post(`/api/v1/auth/${pfad}`)
        .set('Origin', origin)
        .set('Cookie', cookies)
        .send(body);

  beforeAll(() => verbindeDatenbank(uri!, `test-${randomUUID()}`));
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await trenneDatenbank();
  });
  beforeEach(async () => {
    await Promise.all(
      [UserModel, RefreshTokenModel, VerifizierungsTokenModel, HaushaltModel].map((m) =>
        (m as typeof UserModel).deleteMany(),
      ),
    );
    mails = [];
    log = '';
    mailKaputtFuer = undefined;
    const env = ladeEnv({
      // nicht 'test': Dort schweigt der Logger, und wir wollen mitlesen
      NODE_ENV: 'development',
      CORS_ORIGIN: APP,
      MONGODB_URI: uri,
      ENCRYPTION_KEY_V1: SCHLUESSEL.toString('base64'),
      JWT_SECRET: JWT,
      LOESCHLAUF_SECRET: LAUF,
    });
    // Je Test eine eigene App, damit die Rate-Limits sich nicht vermischen
    app = erstelleApp(
      env,
      { write: (zeile) => void (log += zeile) },
      {
        mail: (mail) => {
          if (mail.an === mailKaputtFuer) return Promise.reject(new Error(`an ${mail.an}`));
          return Promise.resolve(void mails.push(mail));
        },
      },
    );
    post = erstellePost();
  });

  const naechsteMail = async (anzahl: number) => {
    await vi.waitFor(() => expect(mails).toHaveLength(anzahl));
    return mails.at(-1)!;
  };
  const token = (mail: Mail) => /#([\w-]{43})/.exec(mail.text)![1]!;
  const cookies = (antwort: request.Response) =>
    ((antwort.get('Set-Cookie') ?? []) as string[]).map((c) => c.split(';')[0]!);

  async function bestaetigtesKonto() {
    await post('registrierung', { email: EMAIL, passwort: PASSWORT }).expect(202);
    const mail = await naechsteMail(1);
    await post('email-bestaetigen', { token: token(mail), passwort: PASSWORT }).expect(200);
    mails.length = 0;
  }
  const anmelden = (mehr: object = {}) =>
    post('anmeldung', { email: EMAIL, passwort: PASSWORT, ...mehr });

  it('Registrierung, Bestaetigung, Anmeldung; gespeichert wird kein Klartext', async () => {
    await post('registrierung', { email: ' Mia@Example.org ', passwort: PASSWORT }).expect(202);
    const mail = await naechsteMail(1);
    expect(mail.an).toBe(EMAIL);
    expect(mail.text).toContain(`${APP}/konto/email-bestaetigen#`);

    await post('email-bestaetigen', { token: token(mail), passwort: PASSWORT }).expect(200);
    // Der Link gilt nur einmal
    await post('email-bestaetigen', { token: token(mail), passwort: PASSWORT }).expect(400);

    const antwort = await anmelden().expect(200);
    const gesetzt = antwort.get('Set-Cookie')!;
    expect(gesetzt).toHaveLength(2);
    for (const c of gesetzt) expect(c).toMatch(/HttpOnly; SameSite=Lax/);
    expect(gesetzt[0]).toMatch(/^zugang=.*Path=\/api;/);
    expect(gesetzt[1]).toMatch(/^erneuerung=.*Path=\/api\/v1\/auth;/);
    expect(gesetzt.join()).not.toMatch(/Max-Age/i);

    const user = await UserModel.findOne();
    expect(user?.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,(p=1,t=2|t=2,p=1)\$/);
    expect(user?.zuletztAngemeldet).toBeInstanceOf(Date);
    const inDb = JSON.stringify([
      await RefreshTokenModel.find(),
      await VerifizierungsTokenModel.find(),
      user,
    ]);
    expect(inDb).not.toContain(cookies(antwort)[1]!.split('=')[1]);
    expect(inDb).not.toContain(PASSWORT);
  });

  it('das Access-Token gilt 15 Minuten und enthaelt nur die Kennung', async () => {
    await bestaetigtesKonto();
    const jwt = cookies(await anmelden())[0]!.split('=')[1]!;
    await jwtVerify(jwt, new TextEncoder().encode(JWT), { algorithms: ['HS256'] });
    const inhalt = decodeJwt(jwt);
    expect(Object.keys(inhalt).sort()).toEqual(['exp', 'iat', 'sub', 'ver']);
    expect(inhalt.exp! - inhalt.iat!).toBe(900);
  });

  it('„Angemeldet bleiben“ setzt 30 Tage und uebersteht die Erneuerung', async () => {
    await bestaetigtesKonto();
    const an = await anmelden({ angemeldetBleiben: true });
    expect(an.get('Set-Cookie')![1]).toMatch(/Max-Age=2592000/);
    const neu = await post('erneuern', {}, cookies(an)).expect(200);
    expect(neu.get('Set-Cookie')![1]).toMatch(/Max-Age=2592000/);
  });

  describe('verraet nicht, ob es ein Konto gibt', () => {
    it('Registrierung und Reset antworten immer gleich; der Unterschied steht in der Mail', async () => {
      await bestaetigtesKonto();
      const bekannt = await post('registrierung', { email: EMAIL, passwort: 'ganz anderes wort' });
      expect((await naechsteMail(1)).betreff).toBe('Du hast schon ein Konto');
      const neu = await post('registrierung', { email: 'neu@example.org', passwort: PASSWORT });
      expect([bekannt.status, bekannt.body]).toEqual([neu.status, neu.body]);
      // Das Passwort des bestehenden Kontos bleibt
      await anmelden().expect(200);

      const r1 = await post('passwort-vergessen', { email: EMAIL });
      const r2 = await post('passwort-vergessen', { email: 'niemand@example.org' });
      expect([r1.status, r1.body]).toEqual([r2.status, r2.body]);
    });

    it('Anmeldung: falsches Passwort, unbekannt und unbestaetigt sind nicht zu unterscheiden', async () => {
      await post('registrierung', { email: 'offen@example.org', passwort: PASSWORT });
      await naechsteMail(1);
      mails.length = 0;
      await bestaetigtesKonto();
      const antworten = await Promise.all([
        anmelden({ passwort: 'falsch' }),
        anmelden({ email: 'niemand@example.org' }),
        anmelden({ email: 'offen@example.org' }),
      ]);
      for (const a of antworten) {
        expect(a.status).toBe(401);
        expect(a.body).toEqual(antworten[0]!.body);
        expect(a.get('Set-Cookie')).toBeUndefined();
      }
    });
  });

  it('wer eine fremde Adresse vorab registriert, kommt nicht ins spaetere Konto', async () => {
    await post('registrierung', { email: EMAIL, passwort: 'passwort des angreifers' });
    const alteMail = await naechsteMail(1);
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    const neueMail = await naechsteMail(2);

    await post('email-bestaetigen', { token: token(alteMail), passwort: PASSWORT }).expect(400);
    await post('email-bestaetigen', { token: token(neueMail), passwort: PASSWORT }).expect(200);
    await anmelden({ passwort: 'passwort des angreifers' }).expect(401);
    await anmelden().expect(200);
    expect(await UserModel.countDocuments()).toBe(1);
  });

  it('registriert jemand die Adresse waehrenddessen erneut, bestaetigt die Inhaberin nicht dessen Passwort', async () => {
    const fremd = 'passwort des angreifers';
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    await naechsteMail(1);
    await post('registrierung', { email: EMAIL, passwort: fremd });
    const link = token(await naechsteMail(2));

    const antwort = await post('email-bestaetigen', { token: link, passwort: PASSWORT });
    expect(antwort.status).toBe(422);
    expect(antwort.body.felder.passwort).toBeTruthy();
    await anmelden({ passwort: fremd }).expect(401);

    // Ausweg: Ein neues Passwort bestaetigt die Adresse mit
    await post('passwort-vergessen', { email: EMAIL });
    const reset = token(await naechsteMail(3));
    await post('passwort-zuruecksetzen', { token: reset, passwort: PASSWORT }).expect(200);
    await anmelden({ passwort: fremd }).expect(401);
    await anmelden().expect(200);
  });

  it('eine Registrierung uebernimmt keine Haushalte aus einem abgebrochenen Loeschlauf', async () => {
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    await naechsteMail(1);
    await HaushaltModel.create({
      userId: (await UserModel.findOne())!._id,
      inhalt: 'x',
      rechtsstandVersion: 'x',
      einwilligungAm: new Date(),
      einwilligungVersion: 'x',
      geaendertAm: new Date(),
    });
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    await naechsteMail(2);
    expect(await HaushaltModel.countDocuments()).toBe(0);
  });

  it('scheitert eine Mail, steht die Adresse nicht im Log', async () => {
    mailKaputtFuer = EMAIL;
    await post('registrierung', { email: EMAIL, passwort: PASSWORT }).expect(202);
    await vi.waitFor(() => expect(log).toContain('Mail nicht verschickt'));
    expect(log).not.toContain(EMAIL);
  });

  describe('Rotation', () => {
    it('jede Erneuerung gibt ein neues Token aus', async () => {
      await bestaetigtesKonto();
      const alt = cookies(await anmelden());
      const neu = cookies(await post('erneuern', {}, alt).expect(200));
      expect(neu[1]).not.toBe(alt[1]);
      await post('erneuern', {}, neu).expect(200);
    });

    it('Wiederverwendung entwertet die ganze Familie, andere Geraete bleiben', async () => {
      await bestaetigtesKonto();
      const anderesGeraet = cookies(await anmelden());
      const gestohlen = cookies(await anmelden());
      const neu = cookies(await post('erneuern', {}, gestohlen).expect(200));

      const antwort = await post('erneuern', {}, gestohlen).expect(401);
      expect(antwort.get('Set-Cookie')!.join()).toMatch(/erneuerung=;.*Expires=Thu, 01 Jan 1970/);
      await post('erneuern', {}, neu).expect(401);
      await post('erneuern', {}, anderesGeraet).expect(200);
    });

    it('zwei gleichzeitige Erneuerungen: genau eine gewinnt', async () => {
      await bestaetigtesKonto();
      for (let i = 0; i < 5; i++) {
        const c = cookies(await anmelden());
        const status = (await Promise.all([post('erneuern', {}, c), post('erneuern', {}, c)])).map(
          (a) => a.status,
        );
        // Kommt der Widerruf dazwischen, verlieren beide — aber nie gewinnen beide
        expect(status.filter((s) => s === 200).length).toBeLessThanOrEqual(1);
        expect(status).toContain(401);
      }
    });

    it('abgelaufen, unbekannt oder ohne Cookie: 401', async () => {
      await bestaetigtesKonto();
      const c = cookies(await anmelden());
      await RefreshTokenModel.updateMany({}, { laeuftAbAm: new Date(Date.now() - 1) });
      await post('erneuern', {}, c).expect(401);
      await post('erneuern', {}, ['erneuerung=quatsch']).expect(401);
      await post('erneuern').expect(401);
    });
  });

  it('Abmeldung loescht die Familie, auch ohne Access-Token', async () => {
    await bestaetigtesKonto();
    const c = cookies(await anmelden());
    await post('abmeldung', {}, [c[1]!]).expect(200);
    expect(await RefreshTokenModel.countDocuments()).toBe(0);
    await post('erneuern', {}, c).expect(401);
    await post('abmeldung').expect(200);
  });

  it('Passwort-Reset: neues Passwort gilt, alle Sitzungen enden, der Link nur einmal', async () => {
    await bestaetigtesKonto();
    const c = cookies(await anmelden());
    await post('passwort-vergessen', { email: EMAIL }).expect(202);
    const link = token(await naechsteMail(1));

    // Ein zu kurzes Passwort verbraucht den Link nicht
    await post('passwort-zuruecksetzen', { token: link, passwort: 'kurz' }).expect(422);
    // Der Link ist nicht fuer die Bestaetigung zu gebrauchen
    await post('email-bestaetigen', { token: link, passwort: PASSWORT }).expect(400);
    await post('passwort-zuruecksetzen', { token: link, passwort: 'ein neues passwort' }).expect(
      200,
    );
    await post('passwort-zuruecksetzen', { token: link, passwort: 'noch ein passwort' }).expect(
      400,
    );

    await post('erneuern', {}, c).expect(401);
    await anmelden().expect(401);
    await anmelden({ passwort: 'ein neues passwort' }).expect(200);
  });

  it('abgelaufene Links gelten nicht, auch wenn MongoDB sie noch nicht aufgeraeumt hat', async () => {
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    const link = token(await naechsteMail(1));
    await VerifizierungsTokenModel.updateMany({}, { laeuftAbAm: new Date(Date.now() - 1) });
    await post('email-bestaetigen', { token: link, passwort: PASSWORT }).expect(400);
  });

  it('lehnt fremde und fehlende Herkunft ab (CSRF)', async () => {
    await erstellePost('https://boese.example')('anmeldung', {}).expect(403);
    await request(app).post('/api/v1/auth/abmeldung').send({}).expect(403);
  });

  it('prueft Eingaben, ohne sie zu wiederholen; Abfrage-Objekte kommen nicht durch', async () => {
    const antwort = await post('registrierung', { email: 'geheim-ohne-at', passwort: 'kurz' });
    expect(antwort.status).toBe(422);
    expect(Object.keys(antwort.body.felder)).toEqual(['email', 'passwort']);
    expect(antwort.text).not.toMatch(/geheim|kurz/);
    await post('anmeldung', { email: { $gt: '' }, passwort: { $gt: '' } }).expect(422);
  });

  it('bremst das Durchprobieren von Passwoertern', async () => {
    const status = [];
    for (let i = 0; i < 21; i++) status.push((await post('anmeldung', {})).status);
    expect(status.slice(0, 20)).not.toContain(429);
    expect(status[20]).toBe(429);
  });

  it('schreibt weder Adresse noch Passwort, Token oder Cookie ins Log', async () => {
    await bestaetigtesKonto();
    const c = cookies(await anmelden());
    await post('erneuern', {}, c);
    await post('registrierung', { email: EMAIL, passwort: PASSWORT });
    await naechsteMail(1);
    expect(log).toContain('/auth/anmeldung');
    for (const wert of [EMAIL, PASSWORT, ...c.map((x) => x.split('=')[1]!)])
      expect(log).not.toContain(wert);
  });

  describe('Gespeicherte Haushalte (architektur.md 10.2)', () => {
    const ergebnis = {
      ergebnisse: [],
      folgeleistungen: [],
      rechtsstandVersion: '2026-01',
      rechtsstandAktuell: true,
    };
    const inhalt = {
      name: 'Mit neuer Wohnung',
      eingaben: {
        personen: [{ id: 'p1', rolle: 'ich', nettoMonatlich: '1100', schwanger: true }],
        plz: '24113',
        bafoeg: { art: 'uni' },
      },
      interessierendeSysteme: ['wohngeld'],
      ergebnis,
    };
    const mitEinwilligung = { ...inhalt, einwilligungVersion: EINWILLIGUNG_VERSION };

    type Methode = 'get' | 'post' | 'put' | 'delete';
    const sende = (methode: Methode, pfad: string) => {
      const agent = request(app);
      return agent[methode](`/api/v1${pfad}`);
    };
    const ruf = (methode: Methode, pfad: string, c: string[], body?: object) =>
      sende(methode, pfad)
        // wie der Browser: beim Lesen kein Origin
        .set(methode === 'get' ? {} : { Origin: APP })
        .set('Cookie', c)
        .send(body);

    async function konto(email: string) {
      await post('registrierung', { email, passwort: PASSWORT }).expect(202);
      await post('email-bestaetigen', {
        token: token(await naechsteMail(1)),
        passwort: PASSWORT,
      }).expect(200);
      mails.length = 0;
      return cookies(await anmelden({ email }).expect(200));
    }

    it('speichern, auflisten, oeffnen, aendern, loeschen', async () => {
      const ich = await konto(EMAIL);
      const neu = await ruf('post', '/haushalte', ich, mitEinwilligung).expect(201);
      expect(neu.get('Cache-Control')).toBe('no-store');
      const pfad = `/haushalte/${neu.body.id}`;

      const liste = await ruf('get', '/haushalte', ich).expect(200);
      expect(liste.body.haushalte).toEqual([neu.body]);
      expect(liste.text).not.toContain('24113');

      const offen = await ruf('get', pfad, ich).expect(200);
      expect(offen.body).toMatchObject(inhalt);

      await ruf('put', pfad, ich, { ...inhalt, name: 'Umbenannt' }).expect(200);
      expect((await ruf('get', pfad, ich)).body).toMatchObject({ ...inhalt, name: 'Umbenannt' });

      await ruf('delete', pfad, ich).expect(200);
      await ruf('get', pfad, ich).expect(404);
      expect(await HaushaltModel.countDocuments()).toBe(0);
    });

    it('in der Datenbank steht nichts Persoenliches im Klartext', async () => {
      await ruf('post', '/haushalte', await konto(EMAIL), mitEinwilligung).expect(201);
      const dokument = await HaushaltModel.findOne().lean();
      expect(Object.keys(dokument!).sort()).toEqual([
        '__v',
        '_id',
        'einwilligungAm',
        'einwilligungVersion',
        'geaendertAm',
        'inhalt',
        'rechtsstandVersion',
        'userId',
      ]);
      expect(dokument!.inhalt).toMatch(/^v1:1:/);
      expect(JSON.stringify(dokument)).not.toMatch(/Wohnung|24113|1100|schwanger|wohngeld/);
    });

    it('ohne Einwilligung wird nichts gespeichert', async () => {
      const ich = await konto(EMAIL);
      for (const version of [undefined, true, '2020-01']) {
        const a = await ruf('post', '/haushalte', ich, { ...inhalt, einwilligungVersion: version });
        expect(a.status).toBe(422);
        expect(a.body.felder.einwilligungVersion).toMatch(/Einwilligung/);
      }
      expect(await HaushaltModel.countDocuments()).toBe(0);
    });

    it('ein fremder Haushalt ist nicht vorhanden: 404 beim Lesen, Aendern, Loeschen', async () => {
      const ich = await konto(EMAIL);
      const fremd = await konto('fremd@example.org');
      const { id } = (await ruf('post', '/haushalte', ich, mitEinwilligung)).body;
      for (const pfad of [`/haushalte/${id}`, '/haushalte/gibtsnicht', '/haushalte/zwoelfzeiche']) {
        await ruf('get', pfad, fremd).expect(404);
        await ruf('put', pfad, fremd, inhalt).expect(404);
        await ruf('delete', pfad, fremd).expect(404);
      }
      expect((await ruf('get', '/haushalte', fremd)).body.haushalte).toEqual([]);
      expect((await ruf('get', `/haushalte/${id}`, ich)).body.name).toBe(inhalt.name);
    });

    it('nur mit gueltigem Access-Token', async () => {
      const ich = await konto(EMAIL);
      const sub = (await UserModel.findOne())!._id.toString();
      const signiere = (geheim: string, ablauf: string) =>
        new SignJWT({ ver: 0 })
          .setProtectedHeader({ alg: 'HS256' })
          .setSubject(sub)
          .setExpirationTime(ablauf)
          .sign(new TextEncoder().encode(geheim));
      const ohneSignatur = [{ alg: 'none' }, { sub, ver: 0, exp: 9_999_999_999 }]
        .map((teil) => Buffer.from(JSON.stringify(teil)).toString('base64url'))
        .join('.');
      for (const wert of [
        '',
        'quatsch',
        `${ohneSignatur}.`,
        await signiere('x'.repeat(43), '1h'),
        await signiere(JWT, '-1s'),
      ])
        await ruf('get', '/haushalte', [`zugang=${wert}`]).expect(401);
      await ruf('get', '/haushalte', []).expect(401);
      await ruf('get', '/haushalte', ich).expect(200);
    });

    it('ein neues Passwort beendet auch noch gueltige Access-Tokens sofort', async () => {
      const ich = await konto(EMAIL);
      await ruf('get', '/haushalte', ich).expect(200);
      await post('passwort-vergessen', { email: EMAIL });
      const link = token(await naechsteMail(1));
      await post('passwort-zuruecksetzen', { token: link, passwort: 'ein neues passwort' });
      await ruf('get', '/haushalte', ich).expect(401);
      const neu = cookies(await anmelden({ passwort: 'ein neues passwort' }).expect(200));
      await ruf('get', '/haushalte', neu).expect(200);
      // Eine Sitzung, die waehrend des Resets entstand, laesst sich nicht verlaengern
      await UserModel.updateOne({}, { $inc: { sitzungsVersion: 1 } });
      await post('erneuern', {}, neu).expect(401);
    });

    it('die Schreibweise der Kennung macht einen Haushalt nicht unlesbar', async () => {
      const ich = await konto(EMAIL);
      const { id } = (await ruf('post', '/haushalte', ich, mitEinwilligung)).body;
      await ruf('put', `/haushalte/${id.toUpperCase()}`, ich, inhalt).expect(200);
      await ruf('get', `/haushalte/${id}`, ich).expect(200);
    });

    it('schreiben nur von der eigenen Seite (CSRF)', async () => {
      const ich = await konto(EMAIL);
      for (const methode of ['post', 'put', 'delete'] as const)
        await sende(methode, '/haushalte/x')
          .set('Origin', 'https://boese.example')
          .set('Cookie', ich)
          .expect(403);
    });

    it('meldet einen veralteten Rechtsstand', async () => {
      const ich = await konto(EMAIL);
      const alt = { ...mitEinwilligung, ergebnis: { ...ergebnis, rechtsstandVersion: '2020-01' } };
      const { body } = await ruf('post', '/haushalte', ich, alt).expect(201);
      expect(body.rechtsstandVeraltet).toBe(true);
    });

    it('passt ein altes Ergebnis nicht mehr zum Format, bleiben die Angaben lesbar', async () => {
      const ich = await konto(EMAIL);
      const { id } = (await ruf('post', '/haushalte', ich, mitEinwilligung)).body;
      const { userId } = (await HaushaltModel.findById(id))!;
      const alt = JSON.stringify({ ...inhalt, ergebnis: { ergebnisse: 'frueher anders' } });
      const chiffrat = verschluessele(
        alt,
        { userId: userId.toString(), id },
        { schluessel: new Map([[1, SCHLUESSEL]]), aktuelleVersion: 1 },
      );
      await HaushaltModel.updateOne({ _id: id }, { inhalt: chiffrat });
      const offen = await ruf('get', `/haushalte/${id}`, ich).expect(200);
      expect(offen.body).toMatchObject({ eingaben: inhalt.eingaben, ergebnis: null });
    });

    it('hoechstens 20 Haushalte je Konto', async () => {
      const ich = await konto(EMAIL);
      const { body } = await ruf('post', '/haushalte', ich, mitEinwilligung);
      const vorlage = { ...(await HaushaltModel.findById(body.id).lean())!, _id: undefined };
      await HaushaltModel.insertMany(Array.from({ length: 19 }, () => vorlage));
      await ruf('post', '/haushalte', ich, mitEinwilligung).expect(409);
    });

    it('Konto loeschen: nur mit Passwort, hinterlaesst nichts, andere Konten bleiben', async () => {
      const ich = await konto(EMAIL);
      const andere = await konto('andere@example.org');
      await ruf('post', '/haushalte', ich, mitEinwilligung).expect(201);
      await ruf('post', '/haushalte', andere, mitEinwilligung).expect(201);
      await post('passwort-vergessen', { email: EMAIL });
      await naechsteMail(1);

      const falsch = await ruf('delete', '/konto', ich, { passwort: 'falsch' }).expect(422);
      expect(falsch.body.felder.passwort).toBeTruthy();
      expect(await UserModel.countDocuments()).toBe(2);

      const weg = await ruf('delete', '/konto', ich, { passwort: PASSWORT }).expect(200);
      expect(weg.get('Set-Cookie')!.join()).toMatch(/zugang=;.*erneuerung=;/);
      const uebrig = await UserModel.findOne();
      expect(uebrig!.email).toBe('andere@example.org');
      for (const m of [HaushaltModel, RefreshTokenModel, VerifizierungsTokenModel]) {
        const ids = await (m as typeof HaushaltModel).distinct('userId');
        expect(ids.filter((x) => !x.equals(uebrig!._id))).toEqual([]);
      }

      // Das Access-Token laeuft noch, darf aber nichts mehr anlegen
      await ruf('post', '/haushalte', ich, mitEinwilligung).expect(401);
      expect(await HaushaltModel.countDocuments()).toBe(1);
      await anmelden().expect(401);
    });
  });

  describe('Loeschlauf (architektur.md 10.4)', () => {
    const laufe = (geheimnis = LAUF) =>
      request(app).post('/api/v1/intern/loeschlauf').set('Authorization', `Bearer ${geheimnis}`);
    const vorTagen = (tage: number) => new Date(Date.now() - tage * 86_400_000);
    const ALT = vorTagen(23 * 31);

    /** Ein bestaetigtes Konto mit einem Haushalt; das Passwort spielt hier keine Rolle. */
    async function lege(email: string, felder: object) {
      const user = await UserModel.create({
        email,
        emailVerifiziert: true,
        passwordHash: 'x',
        erstelltAm: vorTagen(900),
        ...felder,
      });
      await HaushaltModel.create({
        userId: user._id,
        inhalt: 'x',
        rechtsstandVersion: 'x',
        einwilligungAm: ALT,
        einwilligungVersion: 'x',
        geaendertAm: ALT,
      });
    }
    const uebrig = async () => (await UserModel.find().sort({ email: 1 })).map((u) => u.email);

    it('warnt nach 23 Monaten einmal, loescht erst 30 Tage danach samt Haushalten', async () => {
      await lege('aktiv@example.org', { zuletztAngemeldet: vorTagen(22 * 30) });
      await lege('warnen@example.org', { zuletztAngemeldet: ALT });
      await lege('wartet@example.org', {
        zuletztAngemeldet: ALT,
        loeschungAngekuendigtAm: vorTagen(29),
      });
      await lege('weg@example.org', {
        zuletztAngemeldet: ALT,
        loeschungAngekuendigtAm: vorTagen(31),
      });

      const { body } = await laufe().expect(200);
      expect(body).toEqual({ geloescht: 1, angekuendigt: 1, fehlgeschlagen: 0 });
      expect(await uebrig()).toEqual([
        'aktiv@example.org',
        'warnen@example.org',
        'wartet@example.org',
      ]);
      expect(await HaushaltModel.countDocuments()).toBe(3);
      expect(mails.map((m) => m.an)).toEqual(['warnen@example.org']);
      expect(mails[0]!.text).toContain(`${APP}/pruefungen`);

      // Am naechsten Tag: keine zweite Mail, nichts weiter geloescht
      await laufe().expect(200, { geloescht: 0, angekuendigt: 0, fehlgeschlagen: 0 });
    });

    it('eine Anmeldung nimmt die Warnung zurueck', async () => {
      await bestaetigtesKonto();
      // Bestaetigt, aber nie angemeldet: zaehlt ab der Bestaetigung
      expect((await UserModel.findOne())!.zuletztAngemeldet).toBeInstanceOf(Date);
      await UserModel.updateOne(
        {},
        { zuletztAngemeldet: ALT, loeschungAngekuendigtAm: vorTagen(31) },
      );
      await anmelden().expect(200);
      expect((await UserModel.findOne())!.loeschungAngekuendigtAm).toBeUndefined();
      await laufe().expect(200, { geloescht: 0, angekuendigt: 0, fehlgeschlagen: 0 });
    });

    it('ohne verschickte Warnung laeuft keine Frist; die anderen kommen trotzdem dran', async () => {
      await lege('a-kaputt@example.org', { zuletztAngemeldet: ALT });
      await lege('b@example.org', { zuletztAngemeldet: ALT });
      mailKaputtFuer = 'a-kaputt@example.org';
      await laufe().expect(500, { geloescht: 0, angekuendigt: 1, fehlgeschlagen: 1 });
      const kaputt = await UserModel.findOne({ email: mailKaputtFuer });
      expect(kaputt!.loeschungAngekuendigtAm).toBeUndefined();
      expect(log).toContain('Loeschlauf');
      expect(log).not.toContain('a-kaputt');
    });

    it('raeumt nie bestaetigte Adressen nach einer Woche weg, frisch registrierte nicht', async () => {
      const offen = { emailVerifiziert: false };
      await lege('alt@example.org', { ...offen, erstelltAm: vorTagen(8) });
      await lege('neu@example.org', { ...offen, erstelltAm: vorTagen(6) });
      await lege('wieder@example.org', { ...offen, erstelltAm: vorTagen(8) });
      await post('registrierung', { email: 'wieder@example.org', passwort: PASSWORT });
      await naechsteMail(1);
      expect((await laufe().expect(200)).body.geloescht).toBe(1);
      expect(await uebrig()).toEqual(['neu@example.org', 'wieder@example.org']);
    });

    it('ohne das Geheimnis gibt es den Endpunkt nicht', async () => {
      await lege('weg@example.org', { zuletztAngemeldet: ALT, loeschungAngekuendigtAm: ALT });
      await laufe('l'.repeat(42)).expect(404);
      await request(app).post('/api/v1/intern/loeschlauf').expect(404);
      expect(await UserModel.countDocuments()).toBe(1);
    });
  });
});

it('ohne Konten-Konfiguration gibt es die Endpunkte nicht', async () => {
  const antwort = await request(erstelleApp(ladeEnv({ NODE_ENV: 'test' })))
    .post('/api/v1/auth/anmeldung')
    .set('Origin', APP)
    .send({});
  expect(antwort.status).toBe(404);
  // Danach richtet sich, ob das Frontend „Speichern“ anbietet
  const gesundheit = await request(erstelleApp(ladeEnv({ NODE_ENV: 'test' }))).get(
    '/api/v1/gesundheit',
  );
  expect(gesundheit.body).toEqual({ status: 'ok', konten: false });
});
