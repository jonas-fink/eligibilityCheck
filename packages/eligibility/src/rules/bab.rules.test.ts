import { describe, expect, it } from 'vitest';
import {
  PruefungRequestSchema,
  type BabAntwortenWire,
  type BafoegAntwortenWire,
  type HaushaltWire,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { berechneAusgaben, pruefe } from '../orchestrator.js';
import type { ReferenzdatenPort } from '../ports/referenzdaten.js';

/**
 * Testvektoren aus docs/module-specs/bab.md 12, von Hand gerechnet. Betraege im Wire-Format: Euro.
 * Stichtag 15.10.2026, Rechtsstand 2026-01.
 */

type MitgliedWire = HaushaltWire['mitglieder'][number];
type ElternWire = NonNullable<BabAntwortenWire['eltern']>;

function person(
  rolle: 'ich' | 'partner' | 'kind',
  o: { lohn?: string } & Partial<MitgliedWire> = {},
): MitgliedWire {
  const { lohn = '0', ...rest } = o;
  const status = o.erwerbsstatusPrimaer ?? (rolle === 'ich' ? 'ausbildung' : 'sonstiges');
  return {
    id: rolle,
    geburtsdatum: rolle === 'kind' ? '2024-08-01' : '2007-03-01',
    istHauptantragsteller: rolle === 'ich',
    istPartnerDesHauptantragstellers: rolle === 'partner',
    istKind: rolle === 'kind',
    erwerbsstatusPrimaer: status,
    isEmployed: status === 'angestellt',
    isSelfEmployed: false,
    isStudent: status === 'studium',
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: {
      bruttoMonatlichCent: lohn,
      nettoMonatlichCent: lohn,
      arten: {
        erwerbstaetigkeitCent: lohn,
        renteCent: '0',
        kapitalertraegeCent: '0',
        sonstigeCent: '0',
      },
    },
    vermoegenCent: '0',
    ...rest,
  };
}

/** Fertiges § 21-Einkommen im Monat, wie in bafoeg.rules.test.ts */
const teil = (monat: number): ElternWire['teile'][number] => ({
  bekannt: true,
  gruppe: 'angestellt',
  einkuenfteJahrCent: '75000',
  steuernJahrCent: String(58275 - 12 * monat),
});
const eltern = (
  situation: ElternWire['situation'],
  teile: ElternWire['teile'],
  geschwister: Partial<ElternWire> = {},
): ElternWire => ({
  situation,
  teile,
  geschwisterInAusbildung: 0,
  geschwisterSonstige: 0,
  ...geschwister,
});

/** TV 1: 19, eigene Wohnung, weit weg, Monatskarte 49, Heimfahrt 40, Eltern 3.000 */
const TV1: BabAntwortenWire = {
  personId: 'ich',
  art: 'betrieblich',
  wohnen: 'eigene',
  wohnheim: false,
  ersteAusbildung: 'ja',
  beginn: '2026-08-01',
  staatsangehoerigkeit: 'deutsch',
  weitWeg: 'ja',
  fahrkosten: { bekannt: true, monatCent: '49' },
  heimfahrtCent: '40',
  eltern: eltern('verheiratetZusammen', [teil(3000), teil(0)]),
};

const kiel: ReferenzdatenPort = {
  agsFuerPlz: () => ['01002000'],
  mietstufeFuerAgs: () => 4,
};

function eingabeFuer(
  antworten: Partial<BabAntwortenWire> | null,
  mitglieder: MitgliedWire[] = [person('ich', { lohn: '1000' })],
  systeme: SystemKey[] = ['bab'],
  bafoeg?: BafoegAntwortenWire,
) {
  const anfrage = PruefungRequestSchema.parse({
    haushalt: {
      pruefungsStichtag: '2026-10-15',
      mitglieder,
      wohnsituation: {
        plz: '24113',
        wohnort: 'Kiel',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmieteCent: '400',
        nebenkostenCent: '50',
        heizkostenCent: '50',
        wohnflaecheQm: 40,
      },
    },
    interessierendeSysteme: systeme,
    systemSpecificAnswers: {
      ...(antworten ? { bab: { ...TV1, ...antworten } } : {}),
      ...(bafoeg ? { bafoeg } : {}),
    },
  });
  return {
    haushalt: anfrage.haushalt,
    interessierendeSysteme: anfrage.interessierendeSysteme,
    systemSpecificAnswers: {
      ...anfrage.systemSpecificAnswers,
      wohngeld: { gemeindeschluessel: '01002000' },
    },
    referenzdaten: kiel,
    rechtsstandVersion: '2026-01',
  };
}

function alle(...args: Parameters<typeof eingabeFuer>) {
  const eingabe = eingabeFuer(...args);
  const report = pruefe(eingabe);
  const { ausgaben } = berechneAusgaben(eingabe);
  return (system: SystemKey) => {
    const e = report.find((x) => x.system === system)!;
    return {
      ...e,
      wirkung: ausgaben.bab?.babWirkung,
      text: [...e.begruendung.erfuellteKriterien, ...e.begruendung.nichtErfuellteKriterien].join(
        ' ',
      ),
    };
  };
}
const bab = (...args: Parameters<typeof eingabeFuer>) => alle(...args)('bab');
const euro = (betrag: number) => Math.round(betrag * 100);
const ja = (betrag: number) => ({
  eligible: 'ja',
  geschaetzterBetragCent: euro(betrag),
  betragsart: 'zuschuss',
});
const allein = (lohn: string, geburtsdatum = '2007-03-01') => [
  person('ich', { lohn, geburtsdatum }),
];

describe('Berufsausbildungsbeihilfe — Testvektoren bab.md 12', () => {
  it('TV 1: 927 − (1.000 − 223 − 85) = 235, Eltern unter 2.540 + 901', () => {
    const e = alle(TV1, allein('1000'), ['bab', 'wohngeld']);
    expect(e('bab')).toMatchObject(ja(235));
    expect(e('bab').text).toMatch(/927 Euro im Monat/);
    expect(e('bab').text).toMatch(/§ 325|Zuschuss/);
    expect(e('bab').wirkung?.ausschluss.wohngeld).toBe('ausgeschlossen');
    // 'nachrangig', wenn die Neue Grundsicherung ohnehin greift; der Grund nach § 20 steht trotzdem da
    expect(['nein', 'nachrangig']).toContain(e('wohngeld').eligible);
    expect(e('wohngeld').text).toMatch(/Berufsausbildungsbeihilfe geben kann.*§ 20 Abs\. 2 WoGG/);
  });

  it('TV 2: Merkblatt „Sven“: 970 − 692 − (4.500 − 4.211) × 45 % = 147,95 -> 148', () => {
    const e = bab(
      {
        heimfahrtCent: '83',
        eltern: eltern('verheiratetZusammen', [teil(4500), teil(0)], { geschwisterSonstige: 1 }),
      },
      allein('1000'),
    );
    expect(e).toMatchObject(ja(148));
  });

  it('TV 3: 17, erreichbar, keine Ausnahme -> nein, Wohngeld nicht ausgeschlossen', () => {
    const tv3 = {
      weitWeg: 'nein',
      sozialeGruende: 'nein',
      frueherVerheiratet: false,
      heimfahrtCent: undefined,
      eltern: eltern('nichtVerheiratetOderGetrennt', [teil(2000), teil(1500)]),
    } as const;
    const e = bab(tv3, allein('800', '2009-03-01'));
    expect(e.eligible).toBe('nein');
    expect(e.geschaetzterBetragCent).toBeUndefined();
    expect(e.text).toMatch(/§ 60 SGB III/);
    expect(e.wirkung?.ausschluss.wohngeld).toBe('nicht');

    // TV 3b: soziale Gruende unsicher -> vielleicht, gerechnet wie TV 4 ohne Kind:
    // 887 − 621,60 − 155 = 110,40 -> 110
    const b = bab({ ...tv3, sozialeGruende: 'unsicher' }, allein('800', '2009-03-01'));
    expect(b).toMatchObject({ eligible: 'vielleicht', geschaetzterBetragCent: euro(110) });
    expect(b.wirkung?.ausschluss.wohngeld).toBe('offen');
  });

  it('TV 4: 17 mit Kind, erreichbar: 1.047 − 621,60 − 155 = 270,40 -> 270', () => {
    const e = alle(
      {
        weitWeg: 'nein',
        heimfahrtCent: undefined,
        eltern: eltern('nichtVerheiratetOderGetrennt', [teil(2000), teil(1500)]),
      },
      [person('ich', { lohn: '800', geburtsdatum: '2009-03-01' }), person('kind')],
      ['bab', 'buergergeld'],
    );
    expect(e('bab')).toMatchObject(ja(270));
    expect(e('bab').text).toMatch(/160 Euro für die Betreuung deiner Kinder/);
    // NG: nicht ausgeschlossen; BAB zaehlt ohne die 160 Euro (§ 11a Abs. 3 S. 2 Nr. 4 SGB II)
    expect(e('bab').wirkung?.ausschluss.buergergeld).toBe('nicht');
    expect(e('buergergeld').text).toMatch(
      /Deine Berufsausbildungsbeihilfe ist hier mit 110 Euro im Monat als Einkommen eingerechnet.*Kinderbetreuung zählt nicht/,
    );
  });

  it('TV 5: Bruder 12, Schwester studiert: 283,70 − (4.800 − 4.211) × 45 % / 2 = 151,175 -> 151', () => {
    const e = bab(
      {
        fahrkosten: { bekannt: true, monatCent: '0' },
        heimfahrtCent: '60',
        eltern: eltern('verheiratetZusammen', [teil(4800), teil(0)], {
          geschwisterSonstige: 1,
          geschwisterInAusbildung: 1,
        }),
      },
      allein('900', '2006-03-01'),
    );
    expect(e).toMatchObject(ja(151));
  });

  it('TV 6: 1.400 Vergütung: 887 − 981,05 < 0 -> nein, Wohngeld trotzdem ausgeschlossen', () => {
    const e = alle({ heimfahrtCent: '0' }, allein('1400', '2004-03-01'), ['bab', 'wohngeld']);
    expect(e('bab').eligible).toBe('nein');
    expect(e('bab').text).toMatch(/Pauschale für die Steuer/);
    expect(e('bab').text).toMatch(/trotzdem kein Wohngeld/);
    expect(['nein', 'nachrangig']).toContain(e('wohngeld').eligible);
  });

  it('TV 7: wohnt bei den Eltern -> nein, Wohngeld der Eltern nicht ausgeschlossen', () => {
    const e = alle(
      { personId: 'kind', wohnen: undefined },
      [
        person('ich', {
          geburtsdatum: '1975-01-01',
          erwerbsstatusPrimaer: 'angestellt',
          lohn: '1500',
        }),
        person('kind', {
          geburtsdatum: '2006-03-01',
          erwerbsstatusPrimaer: 'ausbildung',
          lohn: '900',
        }),
      ],
      ['bab', 'wohngeld'],
    );
    expect(e('bab').eligible).toBe('nein');
    expect(e('bab').text).toMatch(/§ 60 Abs\. 1 SGB III/);
    expect(e('bab').wirkung?.ausschluss.wohngeld).toBe('nicht');
    expect(e('wohngeld').text).not.toMatch(/§ 20 Abs\. 2 WoGG/);
  });

  it('TV 8: mit unverheiratetem Partner: 887 − 738,15 = 148,85 -> 149; Wohngeld mit 74,50 Euro', () => {
    const tv8 = {
      weitWeg: 'nein',
      verheiratet: false,
      heimfahrtCent: undefined,
      eltern: eltern('verheiratetZusammen', [teil(2500), teil(0)]),
    } as const;
    const e = alle(
      tv8,
      [
        person('ich', { lohn: '950' }),
        person('partner', {
          geburtsdatum: '2000-01-01',
          erwerbsstatusPrimaer: 'angestellt',
          lohn: '1200',
        }),
      ],
      ['bab', 'wohngeld'],
    );
    expect(e('bab')).toMatchObject(ja(149));
    // Der Partner ist nicht gefoerdert: kein Ausschluss, die Haelfte zaehlt (§ 14 Abs. 2 Nr. 27 d)
    expect(e('wohngeld').text).not.toMatch(/§ 20 Abs\. 2 WoGG\)\./);
    expect(e('wohngeld').text).toMatch(/mit 74,50 Euro im Monat als Einkommen eingerechnet/);

    // TV 8b: allein -> Wohngeld nein
    const b = alle(tv8, allein('950'), ['bab', 'wohngeld']);
    expect(b('bab')).toMatchObject(ja(149));
    expect(['nein', 'nachrangig']).toContain(b('wohngeld').eligible);
  });

  it('TV 9: getrennte Eltern, 901 im Verhältnis 800 : 550: 429,10 − 224,50 = 204,60 -> 205', () => {
    const e = bab(
      {
        fahrkosten: { bekannt: true, monatCent: '0' },
        heimfahrtCent: '50',
        eltern: eltern('nichtVerheiratetOderGetrennt', [teil(2490), teil(2240)]),
      },
      allein('700', '2006-03-01'),
    );
    expect(e).toMatchObject(ja(205));
  });

  it('TV 10: Elterneinkommen unbekannt: 0 bis 235, vielleicht; Wohngeld trotzdem nein', () => {
    const e = alle(
      { eltern: eltern('verheiratetZusammen', [{ bekannt: false }, { bekannt: false }]) },
      allein('1000'),
      ['bab', 'wohngeld'],
    );
    expect(e('bab')).toMatchObject({
      eligible: 'vielleicht',
      betragSpanne: { vonCent: 0, bisCent: euro(235) },
    });
    expect(e('bab').wirkung).toMatchObject({ mindestensCent: 0, hoechstensCent: euro(235) });
    expect(['nein', 'nachrangig']).toContain(e('wohngeld').eligible);
  });

  it('TV 11: 887 − 878,01 = 8,99 -> 9 Euro, unter 10 Euro keine Zahlung -> vielleicht', () => {
    const e = alle(
      {
        weitWeg: 'nein',
        heimfahrtCent: undefined,
        eltern: eltern('verheiratetZusammen', [teil(2000), teil(0)]),
      },
      allein('1130', '2005-03-01'),
      ['bab', 'wohngeld'],
    );
    expect(e('bab').eligible).toBe('vielleicht');
    expect(e('bab').text).toMatch(/Unter 10 Euro/);
    expect(['nein', 'nachrangig']).toContain(e('wohngeld').eligible);
  });

  // TV 12 rechnet mit dem Entwurf des 30. BAföGÄndG (Bedarf 882/909, Sozialpauschale 22,2 %). Der ist
  // nicht verkuendet; die Werte stehen nur im Vorbehalt des Sets 2027-01 (bab.md 10). Erst nach der
  // Verkuendung mit den Sets 2027-04 und 2027-08 aktivieren. Bis dahin gilt TV 2 durchgehend (148).
  it.skip('TV 12: Entwurf 30. BAföGÄndG — 148 / 207 / 234 (erst nach Verkündung)', () => {});

  it('TV 12, solange nicht verkündet: auch im Set 2027-01 bleibt es bei 148', () => {
    const eingabe = {
      ...eingabeFuer(
        {
          heimfahrtCent: '83',
          eltern: eltern('verheiratetZusammen', [teil(4500), teil(0)], { geschwisterSonstige: 1 }),
        },
        allein('1000'),
      ),
      rechtsstandVersion: '2027-01',
    };
    const e = pruefe(eingabe).find((x) => x.system === 'bab')!;
    expect(e).toMatchObject(ja(148));
    expect(e.begruendung.erfuellteKriterien.join(' ')).toMatch(/noch nicht beschlossen/);
  });
});

describe('Berufsausbildungsbeihilfe — Status und Spannen (bab.md 4.3, 5)', () => {
  it('Weg unbekannt (ab 18): ohne und mit 85/901/Heimfahrt -> Spanne', () => {
    // Eltern 2.000: erreichbar 887 − 777 = 110; weit 927 − 692 = 235 (2.000 < 2.540 + 901)
    const e = bab(
      { weitWeg: 'unsicher', eltern: eltern('verheiratetZusammen', [teil(2000), teil(0)]) },
      allein('1000'),
    );
    expect(e.eligible).toBe('ja');
    expect(e.betragSpanne).toEqual({ vonCent: euro(110), bisCent: euro(235) });
  });

  it('Fahrkosten unbekannt: mit 0 gerechnet, Hinweis', () => {
    const e = bab({ fahrkosten: { bekannt: false } }, allein('1000'));
    expect(e).toMatchObject(ja(186)); // 878 − 692
    expect(e.text).toMatch(/Fahrkosten .* kommen noch dazu/);
  });

  it('schulisch: kein BAB, Verweis aufs BAföG, sagt nichts zum Wohngeld', () => {
    const e = bab({ art: 'schulisch' });
    expect(e.eligible).toBe('nein');
    expect(e.text).toMatch(/BAföG/);
    expect(e.wirkung?.ausschluss).toEqual({});
  });

  it('berufsvorbereitende Maßnahme: nur Hinweis, Wohngeld offen', () => {
    const e = bab({ art: 'berufsvorbereitung' });
    expect(e.eligible).toBe('nicht_pruefbar');
    expect(e.datenluecken?.join(' ')).toMatch(/berufsvorbereitenden Maßnahme/);
    expect(e.wirkung?.ausschluss.wohngeld).toBe('offen');
  });

  it('zweite Ausbildung: nicht prüfbar mit Bedarf als Hinweis', () => {
    const e = bab({ ersteAusbildung: 'nein' }, allein('1000'));
    expect(e.eligible).toBe('nicht_pruefbar');
    expect(e.text).toMatch(/Höchstens wären es 927 Euro/);
    expect(e.wirkung?.ausschluss.wohngeld).toBe('nicht');
  });

  it('Wohnheim mit voller Verpflegung: nicht prüfbar, NG ausgeschlossen', () => {
    const e = bab({ wohnheim: true }, allein('1000'));
    expect(e.eligible).toBe('nicht_pruefbar');
    expect(e.wirkung?.ausschluss).toMatchObject({
      wohngeld: 'ausgeschlossen',
      buergergeld: 'ausgeschlossen',
    });
  });

  it('andere Staatsangehörigkeit: vielleicht mit Betrag und § 60 Abs. 3', () => {
    const e = bab({ staatsangehoerigkeit: 'andere' }, allein('1000'));
    expect(e).toMatchObject({ eligible: 'vielleicht', geschaetzterBetragCent: euro(235) });
    expect(e.text).toMatch(/§ 60 Abs\. 3/);
    expect(e.wirkung?.ausschluss.wohngeld).toBe('offen');
  });

  it('Wohnung im Eigentum der Eltern zählt als außerhalb (FW 61.1.2)', () => {
    expect(bab({ wohnen: 'eigentumDerEltern' }, allein('1000'))).toMatchObject(ja(235));
  });

  it('späterer Beginn: Geld ab Beginn, Wohngeld heute nicht ausgeschlossen', () => {
    const e = alle({ beginn: '2027-02-01' }, allein('1000'), ['bab', 'wohngeld']);
    expect(e('bab').text).toMatch(/ab Februar 2027/);
    expect(e('bab').wirkung).toMatchObject({ abBeginn: true, ausschluss: {} });
    expect(e('wohngeld').eligible).not.toBe('nein');
  });
});

describe('BAföG und BAB zusammen (orchestrator.md 5.3, § 20 Abs. 2 WoGG)', () => {
  const STUDIUM: BafoegAntwortenWire = {
    personId: 'partner',
    ausbildungsart: 'hochschule',
    beginn: '2026-10-01',
    wohnen: 'eigene',
    krankenversicherung: 'studentisch',
    staatsangehoerigkeit: 'deutsch',
    regulaer: 'ja',
    vorherGearbeitet: 'nein',
    eltern: eltern('verheiratetZusammen', [teil(0), teil(0)]),
  };
  const wg = [
    person('ich', { lohn: '1000' }),
    person('partner', { geburtsdatum: '2005-03-01', erwerbsstatusPrimaer: 'studium' }),
  ];

  it('Studentin und Azubi: allen steht Förderung dem Grunde nach zu -> kein Wohngeld', () => {
    const e = alle(TV1, wg, ['bab', 'wohngeld'], STUDIUM);
    expect(['nein', 'nachrangig']).toContain(e('wohngeld').eligible);
    expect(e('wohngeld').text).toMatch(
      /BAföG oder Berufsausbildungsbeihilfe .*\(§ 20 Abs\. 2 WoGG\)/,
    );
  });

  it('Azubi unter 18 ohne Ausnahme neben der Studentin: Wohngeld bleibt', () => {
    const e = alle(
      { weitWeg: 'nein', sozialeGruende: 'nein', verheiratet: false },
      [person('ich', { lohn: '1000', geburtsdatum: '2009-03-01' }), wg[1]!],
      ['bab', 'wohngeld'],
      STUDIUM,
    );
    expect(e('wohngeld').text).not.toMatch(/gibt es kein Wohngeld \(§ 20 Abs\. 2 WoGG\)/);
  });

  it('BAföG-Karte bei betrieblicher Ausbildung verweist auf die BAB-Karte (bab.md 8)', () => {
    const betrieb = { ...STUDIUM, personId: 'ich', ausbildungsart: 'betrieblich' } as const;
    const mit = alle(TV1, allein('1000'), ['bafoeg', 'bab'], betrieb)('bafoeg');
    expect(mit.eligible).toBe('nein');
    expect(mit.text).toMatch(/steht auf der Karte „Berufsausbildungsbeihilfe“/);
    const ohne = alle(null, allein('1000'), ['bafoeg'], betrieb)('bafoeg');
    expect(ohne.text).toMatch(/Wähl sie mit aus, dann rechnen wir sie dir aus/);
  });
});
