import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Writable } from 'node:stream';
import { PruefungResponseSchema } from '@eligibilitycheck/shared';
import { erstelleApp } from '../app.js';
import { ladeEnv } from '../config/env.js';

const env = ladeEnv({ NODE_ENV: 'test', PORT: '8999', CORS_ORIGIN: 'http://localhost:5174' });

/** Ein Haushalt mit lauter Werten, die laut SPEC.md 9.1 nie in ein Log gehoeren. */
const HAUSHALT = {
  pruefungsStichtag: '2026-03-15',
  mitglieder: [
    {
      id: 'p1',
      geburtsdatum: '1990-05-14',
      istHauptantragsteller: true,
      istPartnerDesHauptantragstellers: false,
      istKind: false,
      erwerbsstatusPrimaer: 'angestellt',
      isEmployed: true,
      isSelfEmployed: false,
      isStudent: false,
      isRetired: false,
      isUnemployed: false,
      hasDisability: false,
      einkommen: {
        bruttoMonatlichCent: '2847,33',
        nettoMonatlichCent: '1911,07',
        arten: {
          erwerbstaetigkeitCent: '2847,33',
          renteCent: '0',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
      vermoegenCent: '7412,91',
    },
  ],
  wohnsituation: {
    plz: '24113',
    wohnort: 'Kiel',
    bundesland: 'SH',
    wohnverhaeltnis: 'miete',
    kaltmieteCent: '683,44',
    nebenkostenCent: '80',
    heizkostenCent: '70',
    wohnflaecheQm: 48,
  },
};

const ANFRAGE = { haushalt: HAUSHALT, interessierendeSysteme: ['wohngeld'] };

/**
 * Koeln liegt eindeutig auf 50667 (Mietstufe VI) — hier rechnet das Modul durch.
 * Der Haushalt oben liegt auf 24113, wo Kiel und Molfsee verschiedene Mietstufen
 * haben; das ist der Rueckfragefall.
 */
const RECHNENDER_HAUSHALT = {
  ...HAUSHALT,
  mitglieder: [
    {
      ...HAUSHALT.mitglieder[0],
      einkommen: {
        bruttoMonatlichCent: '1400',
        nettoMonatlichCent: '1100',
        arten: {
          erwerbstaetigkeitCent: '1400',
          renteCent: '0',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
      // ueber dem Vermoegensfreibetrag der Neuen Grundsicherung, damit Wohngeld
      // allein rechnet und nicht nach § 7 WoGG verdraengt wird
      vermoegenCent: '15000',
    },
  ],
  wohnsituation: {
    ...HAUSHALT.wohnsituation,
    plz: '50667',
    wohnort: 'Koeln',
    bundesland: 'NW',
    kaltmieteCent: '600',
  },
};

describe('POST /api/v1/pruefung', () => {
  it('rechnet Wohngeld durch, wenn die Postleitzahl eindeutig ist', async () => {
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({ haushalt: RECHNENDER_HAUSHALT, interessierendeSysteme: ['wohngeld'] });

    expect(antwort.status).toBe(200);
    expect(antwort.body.rechtsstandVersion).toBe('2026-01');

    /*
     * Koeln, Mietstufe VI, eine Person: Hoechstbetrag 744,60 Euro, Bruttokaltmiete
     * 680 Euro, also M = 680. Angestellt -> erst der Arbeitnehmer-Pauschbetrag
     * (§ 14 WoGG i.V.m. § 9a EStG): 16.800 - 1.230 = 15.570 Euro im Jahr, dann
     * 30 Prozent nach § 16, Y = 908,25 Euro. Nach Anlage 3 ergibt das 360,81 Euro,
     * gerundet 361 Euro (ohne Pauschbetrag waeren es 324 Euro gewesen).
     */
    const wohngeld = antwort.body.ergebnisse[0];
    expect(wohngeld.system).toBe('wohngeld');
    expect(wohngeld.eligible).toBe('ja');
    expect(wohngeld.geschaetzterBetragCent).toBe(36100);
    expect(wohngeld.datenlage).toBe('vollstaendig');
    // Wohngeld befreit nicht vom Rundfunkbeitrag, ohne Kind kein Bildungspaket (SPEC.md 6.5.7)
    expect(antwort.body.folgeleistungen).toEqual([]);
  });

  it('liefert Folgeleistungen nach dem Vertrag (SPEC.md 6.5.7)', async () => {
    // Ohne Einkommen und Vermoegen: Neue Grundsicherung -> Befreiung vom Rundfunkbeitrag
    const mitglied = RECHNENDER_HAUSHALT.mitglieder[0]!;
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({
        haushalt: {
          ...RECHNENDER_HAUSHALT,
          mitglieder: [
            {
              ...mitglied,
              erwerbsstatusPrimaer: 'arbeitslos',
              isEmployed: false,
              isUnemployed: true,
              einkommen: {
                bruttoMonatlichCent: '0',
                nettoMonatlichCent: '0',
                arten: {
                  erwerbstaetigkeitCent: '0',
                  renteCent: '0',
                  kapitalertraegeCent: '0',
                  sonstigeCent: '0',
                },
              },
              vermoegenCent: '0',
            },
          ],
        },
        interessierendeSysteme: ['buergergeld'],
      });

    expect(antwort.status).toBe(200);
    const body = PruefungResponseSchema.parse(antwort.body);
    expect(body.folgeleistungen.map((h) => h.id)).toEqual(['rundfunkbeitrag']);
  });

  it('fragt nicht_pruefbar zurueck, wenn die Postleitzahl mehrere Mietstufen trifft', async () => {
    // 24113 trifft Kiel und Molfsee. Geraten wird nicht (wohngeld.md 4.4).
    const antwort = await request(erstelleApp(env)).post('/api/v1/pruefung').send(ANFRAGE);

    expect(antwort.status).toBe(200);
    // Die ganze Systemgruppe wird gerechnet (SPEC.md 5.1): Wohngeld, Neue Grundsicherung,
    // Kinderzuschlag, Unterhaltsvorschuss und Grundsicherung (SGB XII)
    expect(antwort.body.ergebnisse).toHaveLength(5);
    const wohngeld = antwort.body.ergebnisse[0];
    expect(wohngeld.system).toBe('wohngeld');
    expect(wohngeld.eligible).toBe('nicht_pruefbar');
    expect(wohngeld.geschaetzterBetragCent).toBeUndefined();
    expect(wohngeld.datenluecken).toContain('Mietstufe für diesen Wohnort nicht hinterlegt');
  });

  it('rechnet mit der vom Nutzer gewaehlten Gemeinde, wenn die PLZ mehrdeutig ist', async () => {
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({
        ...ANFRAGE,
        systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
      });

    expect(antwort.status).toBe(200);
    expect(antwort.body.ergebnisse[0].eligible).not.toBe('nicht_pruefbar');
  });

  it('speichert nichts zwischen (Cache-Control: no-store)', async () => {
    // architektur.md 5.1 — die Antwort darf nicht in Proxy-Caches liegenbleiben
    const antwort = await request(erstelleApp(env)).post('/api/v1/pruefung').send(ANFRAGE);
    expect(antwort.headers['cache-control']).toBe('no-store');
  });

  it('meldet einen veralteten Rechtsstand statt still weiterzurechnen', async () => {
    // architektur.md 12.2
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({ ...ANFRAGE, haushalt: { ...HAUSHALT, pruefungsStichtag: '2028-03-01' } });

    expect(antwort.status).toBe(200);
    expect(antwort.body.rechtsstandAktuell).toBe(false);
  });

  it('antwortet auf eine ungueltige PLZ mit 422 und einer Feldliste', async () => {
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({
        ...ANFRAGE,
        haushalt: { ...HAUSHALT, wohnsituation: { ...HAUSHALT.wohnsituation, plz: '1234' } },
      });

    expect(antwort.status).toBe(422);
    expect(antwort.headers['content-type']).toContain('application/problem+json');
    // Der Schluessel ist der tatsaechliche Pfad im Request-Body. architektur.md 5.3
    // zeigt im Beispiel 'wohnsituation.plz' — der Haushalt liegt im Request aber
    // unter 'haushalt'. Ein Abschneiden des Praefixes waere Magie, die bricht,
    // sobald ein anderer Zweig (interessierendeSysteme) einen Feldfehler hat.
    expect(antwort.body.felder['haushalt.wohnsituation.plz']).toBe('5 Ziffern erwartet');
  });

  it('nennt in der Fehlermeldung nie den eingegebenen Wert', async () => {
    // architektur.md 5.3 — Fehlerobjekte wandern in Logs und Fehler-Reports
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({
        ...ANFRAGE,
        haushalt: { ...HAUSHALT, wohnsituation: { ...HAUSHALT.wohnsituation, plz: '1234' } },
      });

    expect(JSON.stringify(antwort.body)).not.toContain('1234');
  });

  it('lehnt eine Anfrage ohne ausgewaehlte Systeme ab', async () => {
    const antwort = await request(erstelleApp(env))
      .post('/api/v1/pruefung')
      .send({ haushalt: HAUSHALT, interessierendeSysteme: [] });
    expect(antwort.status).toBe(422);
  });

  it('antwortet auf einen unbekannten Pfad mit problem+json', async () => {
    const antwort = await request(erstelleApp(env)).get('/api/v1/gibtsnicht');
    expect(antwort.status).toBe(404);
    expect(antwort.headers['content-type']).toContain('application/problem+json');
  });
});

/**
 * docs/architektur.md 11.2: "Ein Test haelt das fest: Ein Testfall schickt einen
 * vollstaendigen Haushalt durch die API und prueft, dass keiner der sensiblen
 * Werte im aufgezeichneten Log-Strom vorkommt. Ohne diesen Test ist die Regel
 * eine Absichtserklaerung."
 */
describe('Logging-Redaction (architektur.md 11.2, SPEC.md 9.3)', () => {
  it('schreibt keinen sensiblen Wert in den Log-Strom', async () => {
    const zeilen: string[] = [];
    const mitschnitt = new Writable({
      write(chunk, _kodierung, weiter) {
        zeilen.push(String(chunk));
        weiter();
      },
    });

    // Der Logger laeuft hier auf 'info', nicht 'silent' — sonst prueft der Test nichts
    const app = erstelleApp({ ...env, NODE_ENV: 'development' }, mitschnitt);
    await request(app).post('/api/v1/pruefung').send(ANFRAGE);

    const log = zeilen.join('');
    expect(log.length).toBeGreaterThan(0); // es wurde ueberhaupt geloggt

    // Die Feldwerte aus SPEC.md 9.1, jeder mit einer im Testhaushalt eindeutigen Ziffernfolge
    for (const wert of ['2847,33', '1911,07', '7412,91', '683,44', '24113', 'Kiel', '1990-05-14']) {
      expect(log, `sensibler Wert im Log: ${wert}`).not.toContain(wert);
    }
  });

  it('schreibt auch bei einem Validierungsfehler keinen Eingabewert ins Log', async () => {
    const zeilen: string[] = [];
    const mitschnitt = new Writable({
      write(chunk, _kodierung, weiter) {
        zeilen.push(String(chunk));
        weiter();
      },
    });

    const app = erstelleApp({ ...env, NODE_ENV: 'development' }, mitschnitt);
    await request(app)
      .post('/api/v1/pruefung')
      .send({
        ...ANFRAGE,
        haushalt: { ...HAUSHALT, wohnsituation: { ...HAUSHALT.wohnsituation, plz: '1234' } },
      });

    expect(zeilen.join('')).not.toContain('2847,33');
  });
});

describe('GET /api/v1/referenz/gemeinden', () => {
  it('liefert die Gemeinden zu einer Postleitzahl', async () => {
    const antwort = await request(erstelleApp(env)).get('/api/v1/referenz/gemeinden?plz=24113');

    expect(antwort.status).toBe(200);
    expect(antwort.body.plz).toBe('24113');
    expect(antwort.body.mietstufeEindeutig).toBe(false);
    expect(antwort.body.gemeinden.length).toBeGreaterThan(1);
    expect(antwort.body.gemeinden[0]).toHaveProperty('ags');
    expect(antwort.body.gemeinden[0]).toHaveProperty('mietstufe');
  });

  it('darf zwischengespeichert werden — Referenzdaten sind oeffentlich', async () => {
    const antwort = await request(erstelleApp(env)).get('/api/v1/referenz/gemeinden?plz=50667');
    expect(antwort.headers['cache-control']).toContain('public');
  });

  it('antwortet auf eine ungueltige Postleitzahl mit 422', async () => {
    const antwort = await request(erstelleApp(env)).get('/api/v1/referenz/gemeinden?plz=abc');
    expect(antwort.status).toBe(422);
    expect(antwort.body.felder['plz']).toBe('5 Ziffern erwartet');
  });
});
