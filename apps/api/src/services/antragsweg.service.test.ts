import { describe, expect, it, vi } from 'vitest';
import { AntragswegService, alsText, nurHttps } from './antragsweg.service.js';
import { erstelleFakeAbruf, haengenderAbruf, ladeFixture } from './testdaten/pvog-fake.js';

/**
 * Oertliche Antragswege ueber PVOG (docs/architektur.md 8.4). PVOG ist immer ein
 * Fake mit gekuerzten echten Antworten vom 19.12.2026 — kein Netz im Test.
 */

/** Eine Handvoll Gemeinden statt des ganzen Artefakts (docs/konventionen.md 8). */
const ARS: Record<string, string> = {
  '05315000': '053150000000', // Koeln
  '09162000': '091620000000', // Muenchen
  '10042111': '100420111111', // Beckingen, Saarland
  '08111000': '081110000000', // Stuttgart
};
const arsFuerAgs = (ags: string) => ARS[ags];

const KOELN = {
  v3: ladeFixture('koeln-wbs-v3'),
  v6: ladeFixture('koeln-wbs-v6'),
  v5: ladeFixture('koeln-wbs-v5'),
};

/** Tiefe Kopie einer Fixture mit Aenderungen — die Fixtures selbst bleiben unberuehrt. */
function abgewandelt<T>(fixture: unknown, aendere: (kopie: T) => void): T {
  const kopie = structuredClone(fixture) as T;
  aendere(kopie);
  return kopie;
}

type V6 = {
  onlineServiceLinks: { title: string; uri: string }[];
  forms: { name: string; uri: string }[];
  organisations: { id: string; title: string }[];
};

describe('Antragsweg aus PVOG', () => {
  it('liefert Online-Antrag und zustaendige Stelle mit Anschrift (Koeln, WBS)', async () => {
    const abruf = erstelleFakeAbruf(KOELN);
    const service = new AntragswegService(arsFuerAgs, { abruf });

    const antwort = await service.antragswegFuer('wbs', '05315000');

    expect(antwort).toEqual({
      quelle: 'pvog',
      onlineAntraege: [
        {
          titel: 'Wohnberechtigungsschein beantragen',
          url: 'https://www.stadt-koeln.de/service/produkte/wohnberechtigungsschein',
        },
      ],
      stelle: {
        name: 'Wohnberechtigungsschein und Wohnungsberatung',
        anschrift: 'Ottmar-Pohl-Platz 1, 51103 Köln, Stadt',
        telefon: '0221 / 221-0',
      },
      formulare: [],
    });
  });

  it('schickt PVOG nur Leistungskennung, Regionalschluessel und PVOG-eigene IDs', async () => {
    const abruf = erstelleFakeAbruf(KOELN);
    await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer('wbs', '05315000');

    expect(abruf.aufrufe.map((url) => url.pathname.replace('/suchdienst/api/', ''))).toEqual([
      'v3/servicedescriptions/leikaid',
      'v6/servicedescriptions/L100002.LB.121393397/detail',
      'v5/organisationunits/detail',
    ]);
    const [suche, detail, stelle] = abruf.aufrufe;
    expect(Object.fromEntries(suche!.searchParams)).toEqual({
      leikaIds: '99107022012000',
      ars: '053150000000',
    });
    expect(Object.fromEntries(detail!.searchParams)).toEqual({ ars: '053150000000' });
    expect(Object.fromEntries(stelle!.searchParams)).toEqual({
      q: 'L100002.OE.121793118',
      ars: '053150000000',
      lbId: 'L100002.LB.121393397',
    });
    for (const url of abruf.aufrufe) expect(url.protocol).toBe('https:');
  });

  it('uebernimmt Formulare und Website nur mit https (Muenchen, WBS)', async () => {
    const abruf = erstelleFakeAbruf({
      v3: ladeFixture('muenchen-wbs-v3'),
      v6: ladeFixture('muenchen-wbs-v6'),
      v5: ladeFixture('muenchen-wbs-v5'),
    });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wbs',
      '09162000',
    );

    expect(antwort.quelle).toBe('pvog');
    expect(antwort.onlineAntraege).toEqual([
      {
        titel: 'Geförderte Wohnung (sogenannte Sozialwohnung) beantragen',
        url: 'https://sowon.muenchen.de/SOWON/anmelden.jsf',
      },
    ]);
    // Vier Formulare im Verzeichnis, eins davon nur unter http — es faellt weg
    expect(antwort.formulare).toHaveLength(3);
    expect(antwort.formulare.every((f) => f.url.startsWith('https://'))).toBe(true);
    expect(antwort.formulare.map((f) => f.titel)).not.toContain(
      'Einkommenserklärung für weitere Haushaltsangehörige (Stabau III b)',
    );
    // Antraege zuerst, danach alphabetisch
    expect(antwort.formulare[0]?.titel).toMatch(/^Antrag auf Erteilung/);
    expect(antwort.stelle).toEqual({
      name: 'Landeshauptstadt München',
      anschrift: 'Marienplatz 8, 80331 München',
      telefon: '+49 89 115',
      website: 'https://stadt.muenchen.de/',
    });
  });

  it('laesst http-Links weg, behaelt aber die Anschrift der Stelle', async () => {
    const abruf = erstelleFakeAbruf({
      v3: KOELN.v3,
      v6: abgewandelt<V6>(KOELN.v6, (v6) => {
        v6.onlineServiceLinks.push({ title: 'Antrag (alt)', uri: 'http://www.stadt-koeln.de/alt' });
        v6.forms.push({ name: 'Antrag als PDF', uri: 'http://www.stadt-koeln.de/antrag.pdf' });
        v6.forms.push({ name: 'Skript', uri: 'javascript:alert(1)' });
      }),
      v5: abgewandelt<{ internetAddresses: { uri: string }[] }>(KOELN.v5, (v5) => {
        v5.internetAddresses = [{ uri: 'http://www.stadt-koeln.de' }];
      }),
    });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wbs',
      '05315000',
    );

    expect(antwort.onlineAntraege.map((l) => l.url)).toEqual([
      'https://www.stadt-koeln.de/service/produkte/wohnberechtigungsschein',
    ]);
    expect(antwort.formulare).toEqual([]);
    expect(antwort.stelle?.website).toBeUndefined();
    expect(antwort.stelle?.anschrift).toBe('Ottmar-Pohl-Platz 1, 51103 Köln, Stadt');
  });

  it('waehlt bei Land und Kreis zugleich den Kreis, unabhaengig von der Reihenfolge (Saarland)', async () => {
    const v6 = ladeFixture('saar-gs-v6');
    const umgedreht = abgewandelt<V6>(v6, (kopie) => kopie.organisations.reverse());

    for (const detail of [v6, umgedreht]) {
      const abruf = erstelleFakeAbruf({
        v3: ladeFixture('saar-gs-v3'),
        v6: detail,
        v5: ladeFixture('saar-gs-v5-kreis'),
      });
      const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
        'grundsicherung',
        '10042111',
      );

      expect(abruf.aufrufe.at(-1)?.searchParams.get('q')).toBe('L100010.OE.100082802');
      expect(antwort.stelle?.name).toBe(
        'Landkreis Merzig-Wadern - Amt für soziale Angelegenheiten',
      );
      expect(antwort.stelle?.anschrift).toBe('Bahnhofstraße 44, 66663 Merzig, Kreisstadt');
      // Kein Online-Antrag im Verzeichnis — die Stelle allein ist ein Treffer
      expect(antwort.onlineAntraege).toEqual([]);
      expect(antwort.quelle).toBe('pvog');
    }
  });

  it('zeigt keine Stelle, wenn mehrere auf derselben Ebene in Frage kommen (Berlin, Koeln)', async () => {
    // Zweite Stelle neben der Koelner: welche zustaendig ist, haengt vom Bezirk ab
    const v6 = abgewandelt<V6>(KOELN.v6, (kopie) => {
      const erste = kopie.organisations[0]!;
      kopie.organisations.push({
        ...erste,
        id: `${erste.id}-2`,
        title: `${erste.title} – Bezirk 2`,
      });
    });
    const abruf = erstelleFakeAbruf({ ...KOELN, v6 });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wbs',
      '05315000',
    );

    expect(antwort.stelle).toBeNull();
    expect(abruf.aufrufe.some((url) => url.pathname.includes('/v5/'))).toBe(false);
    // Der Online-Antrag gilt fuer die ganze Stadt und bleibt
    expect(antwort.onlineAntraege.length).toBeGreaterThan(0);
    expect(antwort.quelle).toBe('pvog');
  });

  it('sortiert Widerspruch und Rechner aus, Antraege zuerst, hoechstens drei', async () => {
    const abruf = erstelleFakeAbruf({
      v3: KOELN.v3,
      v6: abgewandelt<V6>(KOELN.v6, (v6) => {
        v6.onlineServiceLinks = [
          { title: 'Widerspruch gegen Wohngeldbescheid', uri: 'https://example.org/w' },
          { title: 'Wohngeldrechner', uri: 'https://example.org/r' },
          { title: 'Informationen zum Wohngeld', uri: 'https://example.org/i' },
          { title: 'Wohngeld Mietzuschuss beantragen', uri: 'https://example.org/m' },
          { title: 'Lastenzuschuss Antrag', uri: 'https://example.org/l' },
          { title: 'Weiterleistungsantrag', uri: 'https://example.org/x' },
          { title: 'Doppelt', uri: 'https://example.org/m' },
        ];
      }),
      v5: KOELN.v5,
    });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wohngeld',
      '05315000',
    );

    expect(antwort.onlineAntraege.map((l) => l.titel)).toEqual([
      'Lastenzuschuss Antrag',
      'Weiterleistungsantrag',
      'Wohngeld Mietzuschuss beantragen',
    ]);
  });

  it('gibt Titel als reinen Text weiter, nie als HTML', async () => {
    const abruf = erstelleFakeAbruf({
      v3: KOELN.v3,
      v6: abgewandelt<V6>(KOELN.v6, (v6) => {
        v6.onlineServiceLinks = [
          {
            title: '<b>Wohngeld</b> &amp; Lastenzuschuss<script>x()</script> beantragen',
            uri: 'https://example.org/a',
          },
        ];
      }),
      v5: KOELN.v5,
    });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wohngeld',
      '05315000',
    );
    expect(antwort.onlineAntraege[0]?.titel).toBe('Wohngeld & Lastenzuschuss x() beantragen');
  });
});

describe('Rueckfallweg', () => {
  it('ohne Regionalschluessel, ohne PVOG zu fragen', async () => {
    const abruf = erstelleFakeAbruf(KOELN);
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wohngeld',
      '01053105',
    );
    expect(antwort).toEqual({
      onlineAntraege: [],
      stelle: null,
      formulare: [],
      quelle: 'rueckfall',
    });
    expect(abruf.aufrufe).toHaveLength(0);
  });

  it('wenn PVOG zu Ort und Leistung nichts kennt (WBS Stuttgart)', async () => {
    const abruf = erstelleFakeAbruf({ ...KOELN, v3: ladeFixture('stuttgart-wbs-v3') });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wbs',
      '08111000',
    );
    expect(antwort.quelle).toBe('rueckfall');
    expect(abruf.aufrufe).toHaveLength(1);
  });

  it('wenn PVOG nicht rechtzeitig antwortet — innerhalb des Zeitlimits', async () => {
    const meldeStoerung = vi.fn();
    const service = new AntragswegService(arsFuerAgs, {
      abruf: haengenderAbruf(),
      zeitlimitMs: 50,
      meldeStoerung,
    });

    const start = performance.now();
    const antwort = await service.antragswegFuer('wbs', '05315000');

    expect(antwort.quelle).toBe('rueckfall');
    expect(performance.now() - start).toBeLessThan(1_000);
    expect(meldeStoerung).toHaveBeenCalledWith('zeitlimit');
  });

  it('wenn das Zeitlimit mitten in der Kette ablaeuft', async () => {
    const haengt = haengenderAbruf();
    const abruf = erstelleFakeAbruf({ v3: KOELN.v3, v6: KOELN.v6, v5: KOELN.v5 });
    // v3 und v6 antworten, v5 haengt
    const gemischt = Object.assign(
      (url: string, init: RequestInit) =>
        url.includes('/v5/') ? haengt(url, init) : abruf(url, init),
      { aufrufe: [] },
    );
    const antwort = await new AntragswegService(arsFuerAgs, {
      abruf: gemischt,
      zeitlimitMs: 50,
    }).antragswegFuer('wbs', '05315000');
    expect(antwort.quelle).toBe('rueckfall');
    expect(antwort.onlineAntraege).toEqual([]);
  });

  const stoerungen = [
    ['Liste mit falschem Typ', { v3: { content: 'kaputt' } }, 'daten'],
    ['Stellen kein Array', { v6: { organisations: 5 } }, 'daten'],
    ['kein JSON', { v3: { roh: '<html>Wartung</html>' } }, 'daten'],
    ['HTTP 503', { v3: { status: 503 } }, 'http'],
    ['Netzfehler', { v6: { wirft: true } }, 'netz'],
    ['Stelle ohne Titel', { v5: { id: 'x' } }, 'daten'],
  ] as const;

  for (const [fall, abweichung, grund] of stoerungen) {
    it(`bei ungueltiger Antwort: ${fall}`, async () => {
      const meldeStoerung = vi.fn();
      const abruf = erstelleFakeAbruf({ ...KOELN, ...abweichung });
      const antwort = await new AntragswegService(arsFuerAgs, {
        abruf,
        meldeStoerung,
      }).antragswegFuer('wbs', '05315000');
      expect(antwort.quelle).toBe('rueckfall');
      expect(meldeStoerung).toHaveBeenCalledWith(grund);
    });
  }

  it('meldet Stoerungen ohne System, Gemeinde oder Regionalschluessel', async () => {
    const meldeStoerung = vi.fn();
    await new AntragswegService(arsFuerAgs, {
      abruf: erstelleFakeAbruf({ ...KOELN, v3: { wirft: true } }),
      meldeStoerung,
    }).antragswegFuer('wbs', '05315000');
    const gemeldet = JSON.stringify(meldeStoerung.mock.calls);
    for (const wert of ['wbs', '05315000', '053150000000']) expect(gemeldet).not.toContain(wert);
  });

  it('ueberspringt einzelne kaputte Eintraege, statt alles zu verwerfen', async () => {
    const abruf = erstelleFakeAbruf({
      ...KOELN,
      v6: abgewandelt<{ onlineServiceLinks: unknown[] }>(KOELN.v6, (v6) => {
        v6.onlineServiceLinks.unshift({ title: 42, uri: null });
      }),
    });
    const antwort = await new AntragswegService(arsFuerAgs, { abruf }).antragswegFuer(
      'wbs',
      '05315000',
    );
    expect(antwort.quelle).toBe('pvog');
    expect(antwort.onlineAntraege).toHaveLength(1);
  });
});

describe('Zwischenspeicher', () => {
  it('fragt PVOG fuer dieselbe Leistung am selben Ort nur einmal', async () => {
    const abruf = erstelleFakeAbruf(KOELN);
    const service = new AntragswegService(arsFuerAgs, { abruf });

    const erste = await service.antragswegFuer('wbs', '05315000');
    const aufrufe = abruf.aufrufe.length;
    const zweite = await service.antragswegFuer('wbs', '05315000');

    expect(zweite).toEqual(erste);
    expect(abruf.aufrufe).toHaveLength(aufrufe);

    // Andere Leistung, anderer Schluessel
    await service.antragswegFuer('wohngeld', '05315000');
    expect(abruf.aufrufe.length).toBeGreaterThan(aufrufe);
  });

  it('haelt Treffer 24 Stunden, Stoerungen nur eine Minute', async () => {
    let jetzt = 0;
    let stoert = true;
    const gut = erstelleFakeAbruf(KOELN);
    const kaputt = erstelleFakeAbruf({ ...KOELN, v3: { status: 500 } });
    let aufrufe = 0;
    const abruf = (url: string, init: RequestInit) => {
      aufrufe += 1;
      return stoert ? kaputt(url, init) : gut(url, init);
    };
    const service = new AntragswegService(arsFuerAgs, { abruf, jetzt: () => jetzt });

    expect((await service.antragswegFuer('wbs', '05315000')).quelle).toBe('rueckfall');
    jetzt += 30_000;
    await service.antragswegFuer('wbs', '05315000');
    expect(aufrufe).toBe(1); // Stoerung kurz gemerkt

    stoert = false;
    jetzt += 31_000;
    expect((await service.antragswegFuer('wbs', '05315000')).quelle).toBe('pvog');
    const nachTreffer = aufrufe;

    jetzt += 23 * 60 * 60 * 1000;
    await service.antragswegFuer('wbs', '05315000');
    expect(aufrufe).toBe(nachTreffer);

    jetzt += 2 * 60 * 60 * 1000;
    await service.antragswegFuer('wbs', '05315000');
    expect(aufrufe).toBeGreaterThan(nachTreffer);
  });
});

describe('Hilfsfunktionen', () => {
  it('laesst nur https ohne Zugangsdaten durch', () => {
    expect(nurHttps('https://example.org/a')).toBe('https://example.org/a');
    expect(nurHttps(' https://example.org ')).toBe('https://example.org/');
    expect(nurHttps('http://example.org')).toBeUndefined();
    expect(nurHttps('javascript:alert(1)')).toBeUndefined();
    expect(nurHttps('https://nutzer:pw@example.org')).toBeUndefined();
    expect(nurHttps('kein link')).toBeUndefined();
  });

  it('macht aus HTML reinen Text', () => {
    expect(alsText('<p>Wohngeld&#xa0;beantragen</p>')).toBe('Wohngeld beantragen');
    expect(alsText('A &lt;b&gt; &unbekannt; &#0;')).toBe('A <b> &unbekannt;');
  });
});
