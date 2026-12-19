import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Writable } from 'node:stream';
import { AntragswegResponseSchema } from '@eligibilitycheck/shared';
import { erstelleApp } from '../app.js';
import { ladeEnv } from '../config/env.js';
import { erstelleFakeAbruf, ladeFixture } from '../services/testdaten/pvog-fake.js';

const env = ladeEnv({ NODE_ENV: 'test', PORT: '8999', CORS_ORIGIN: 'http://localhost:5174' });

/** PVOG als Fake mit den gekuerzten Koeln-Antworten — kein Netz im Test. */
const koeln = () =>
  erstelleFakeAbruf({
    v3: ladeFixture('koeln-wbs-v3'),
    v6: ladeFixture('koeln-wbs-v6'),
    v5: ladeFixture('koeln-wbs-v5'),
  });

describe('GET /api/v1/referenz/antragsweg (architektur.md 8.4)', () => {
  it('liefert Online-Antrag und Stelle aus PVOG', async () => {
    const app = erstelleApp(env, undefined, { pvogAbruf: koeln() });
    const antwort = await request(app).get('/api/v1/referenz/antragsweg?system=wbs&ags=05315000');

    expect(antwort.status).toBe(200);
    const inhalt = AntragswegResponseSchema.parse(antwort.body);
    expect(inhalt.quelle).toBe('pvog');
    expect(inhalt.onlineAntraege[0]?.url).toBe(
      'https://www.stadt-koeln.de/service/produkte/wohnberechtigungsschein',
    );
    expect(inhalt.stelle?.name).toBe('Wohnberechtigungsschein und Wohnungsberatung');
    // Nur der Browser darf zwischenspeichern, kein geteilter Cache
    expect(antwort.headers['cache-control']).toBe('private, max-age=86400');
  });

  it('fragt fuer Berlin den Landesschluessel 110000000000', async () => {
    const abruf = koeln();
    const app = erstelleApp(env, undefined, { pvogAbruf: abruf });
    await request(app).get('/api/v1/referenz/antragsweg?system=wohngeld&ags=11000000');
    expect(abruf.aufrufe[0]?.searchParams.get('ars')).toBe('110000000000');
  });

  it('antwortet fuer eine Gemeinde ohne Regionalschluessel mit dem Rueckfallweg, nicht mit einem Fehler', async () => {
    const abruf = koeln();
    const app = erstelleApp(env, undefined, { pvogAbruf: abruf });
    // Forstgutsbezirk in Schleswig-Holstein — einer der 7 AGS ohne ARS (data/README.md)
    const antwort = await request(app).get(
      '/api/v1/referenz/antragsweg?system=wohngeld&ags=01053105',
    );

    expect(antwort.status).toBe(200);
    expect(antwort.body).toEqual({
      onlineAntraege: [],
      stelle: null,
      formulare: [],
      quelle: 'rueckfall',
    });
    expect(antwort.headers['cache-control']).toBe('no-store');
    expect(abruf.aufrufe).toHaveLength(0);
  });

  it('antwortet bei gestoertem PVOG mit dem Rueckfallweg', async () => {
    const app = erstelleApp(env, undefined, {
      pvogAbruf: erstelleFakeAbruf({ v3: { wirft: true }, v6: {}, v5: {} }),
    });
    const antwort = await request(app).get('/api/v1/referenz/antragsweg?system=wbs&ags=05315000');
    expect(antwort.status).toBe(200);
    expect(antwort.body.quelle).toBe('rueckfall');
  });

  const ungueltig = [
    ['AGS zu kurz', 'system=wbs&ags=0531500', 'ags'],
    ['AGS mit Buchstaben', 'system=wbs&ags=0531500x', 'ags'],
    ['AGS fehlt', 'system=wbs', 'ags'],
    ['Leistung ohne oertlichen Weg', 'system=buergergeld&ags=05315000', 'system'],
    ['unbekannte Leistung', 'system=xyz&ags=05315000', 'system'],
    ['doppelter Parameter', 'system=wbs&ags=05315000&ags=05315000', 'ags'],
  ] as const;

  for (const [fall, query, feld] of ungueltig) {
    it(`lehnt ungueltige Parameter mit 422 ab: ${fall}`, async () => {
      const abruf = koeln();
      const app = erstelleApp(env, undefined, { pvogAbruf: abruf });
      const antwort = await request(app).get(`/api/v1/referenz/antragsweg?${query}`);

      expect(antwort.status).toBe(422);
      expect(antwort.headers['content-type']).toContain('application/problem+json');
      expect(antwort.body.felder).toHaveProperty(feld);
      expect(abruf.aufrufe).toHaveLength(0);
    });
  }

  it('nennt in der Fehlermeldung nie den eingegebenen Wert', async () => {
    const antwort = await request(erstelleApp(env, undefined, { pvogAbruf: koeln() })).get(
      '/api/v1/referenz/antragsweg?system=wbs&ags=0531577',
    );
    expect(JSON.stringify(antwort.body)).not.toContain('0531577');
  });
});

/**
 * architektur.md 8.4: „Die Query wird nicht geloggt, denn Ort plus Leistung neben
 * einer IP-Adresse ist eine Aussage ueber eine Person.“
 */
describe('Logging des Antragswegs (architektur.md 8.4, 11.2)', () => {
  function mitschnitt() {
    const zeilen: string[] = [];
    const strom = new Writable({
      write(chunk, _kodierung, weiter) {
        zeilen.push(String(chunk));
        weiter();
      },
    });
    return { strom, log: () => zeilen.join('') };
  }

  const faelle = [
    ['Treffer', koeln],
    ['PVOG gestoert', () => erstelleFakeAbruf({ v3: { status: 503 }, v6: {}, v5: {} })],
  ] as const;

  for (const [fall, abruf] of faelle) {
    it(`schreibt weder Leistung noch Gemeinde ins Log: ${fall}`, async () => {
      const { strom, log } = mitschnitt();
      // 'development' statt 'test' — sonst loggt der Logger nichts und der Test prueft nichts
      const app = erstelleApp({ ...env, NODE_ENV: 'development' }, strom, {
        pvogAbruf: abruf(),
      });
      await request(app).get('/api/v1/referenz/antragsweg?system=unterhaltsvorschuss&ags=05315000');

      const text = log();
      expect(text).toContain('/api/v1/referenz/antragsweg'); // es wurde ueberhaupt geloggt
      for (const wert of ['05315000', '053150000000', 'unterhaltsvorschuss', 'ags=', 'system=']) {
        expect(text, `im Log: ${wert}`).not.toContain(wert);
      }
    });
  }
});
