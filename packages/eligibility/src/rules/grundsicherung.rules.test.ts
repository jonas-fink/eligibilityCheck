import { describe, expect, it } from 'vitest';
import {
  HaushaltEingabeSchema,
  leiteHaushaltAb,
  type HaushaltWire,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import { toResult } from '../ergebnis.js';
import { berechneAusgaben, pruefe } from '../orchestrator.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';
import { DATENLUECKE_SELBSTSTAENDIG, liegtUnterRegelaltersgrenze } from './buergergeld.rules.js';
import { grundsicherungModul, rentenfreibetragCent } from './grundsicherung.rules.js';

/*
 * Testvektoren TV 1 bis TV 10 aus docs/module-specs/grundsicherung-recherche-2026-12.md,
 * dort von Hand gerechnet. Stichtag 15.12.2026, Konstanten 2026-01. TV 11 (Werkstattlohn)
 * fehlt bewusst: Die Formel ist nicht abgebildet, die Begruendung weist darauf hin.
 */
const k = ladeKonstanten('2026-01');
const STICHTAG = '2026-12-15';

type PersonWire = HaushaltWire['mitglieder'][number];
type Rente = NonNullable<PersonWire['rente']>;

/** Einkommen aus Teilen, alles in Euro; Brutto ist die Summe, Netto ohne Angabe gleich Brutto */
function einkommen(teile: {
  rente?: number;
  erwerb?: number;
  kapital?: number;
  sonstige?: number;
  netto?: number;
}) {
  const { rente = 0, erwerb = 0, kapital = 0, sonstige = 0 } = teile;
  const brutto = rente + erwerb + kapital + sonstige;
  return {
    bruttoMonatlichCent: String(brutto),
    nettoMonatlichCent: String(teile.netto ?? brutto),
    arten: {
      erwerbstaetigkeitCent: String(erwerb),
      renteCent: String(rente),
      kapitalertraegeCent: String(kapital),
      sonstigeCent: String(sonstige),
    },
  };
}

function person(id: string, geburtsdatum: string, mehr: Partial<PersonWire> = {}): PersonWire {
  return {
    id,
    geburtsdatum,
    istHauptantragsteller: id === 'a',
    istPartnerDesHauptantragstellers: id === 'b',
    istKind: id.startsWith('k'),
    erwerbsstatusPrimaer: 'sonstiges',
    isEmployed: false,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: einkommen({}),
    vermoegenCent: '0',
    ...(id.startsWith('k') ? { kindergeldWirdBezogen: true } : {}),
    ...mehr,
  };
}

const rente = (
  grundrentenzeiten33: Rente['grundrentenzeiten33'] = 'nein',
  zusatzrente = 0,
  art: Rente['art'] = 'altersrente',
): Rente => ({ art, grundrentenzeiten33, zusatzrenteCent: String(zusatzrente) });

function eingabe(mitglieder: PersonWire[], warmEuro: number, stichtag = STICHTAG) {
  return HaushaltEingabeSchema.parse({
    pruefungsStichtag: stichtag,
    mitglieder,
    wohnsituation: {
      plz: '24113',
      wohnort: 'Kiel',
      bundesland: 'SH',
      wohnverhaeltnis: 'miete',
      kaltmieteCent: String(warmEuro),
      nebenkostenCent: '0',
      heizkostenCent: '0',
      wohnflaecheQm: 50,
    },
  } satisfies HaushaltWire);
}

function berechne(
  mitglieder: PersonWire[],
  warmEuro: number,
  o: { stichtag?: string; version?: string; antworten?: Record<string, unknown> } = {},
) {
  const ausgabe = grundsicherungModul.berechne({
    haushalt: leiteHaushaltAb(eingabe(mitglieder, warmEuro, o.stichtag)),
    konstanten: ladeKonstanten(o.version ?? '2026-01'),
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    systemSpecificAnswers: { buergergeld: o.antworten ?? {} },
  });
  const r = ausgabe.berechnung;
  // Entscheidung 4: Betrag und Teilbetraege duerfen sich nie widersprechen
  expect((r.teilbetraege ?? []).reduce((s, t) => s + t.betragCent, 0)).toBe(r.betragCent);
  const status = toResult(
    grundsicherungModul,
    ausgabe,
    k.version,
    k.grundsicherung.unschaerfe,
  ).eligible;
  const b = ausgabe.begruendung;
  return {
    ...r,
    status,
    text: [...b.erfuellteKriterien, ...b.nichtErfuellteKriterien].join(' | '),
    ausgabe,
  };
}

/** Grundsicherung und Neue Grundsicherung nach dem Orchestrator, in Cent */
function imGesamtablauf(mitglieder: PersonWire[], warmEuro: number) {
  const pruefung = {
    haushalt: eingabe(mitglieder, warmEuro),
    interessierendeSysteme: ['grundsicherung'] as SystemKey[],
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    rechtsstandVersion: '2026-01',
  };
  const { ausgaben } = berechneAusgaben(pruefung);
  return {
    sgb12: ausgaben.grundsicherung!.berechnung.betragCent,
    ng: ausgaben.buergergeld!.berechnung.betragCent,
    ausgaben,
    ergebnisse: pruefe(pruefung),
  };
}

const ALT = '1956-03-10';

describe('Testvektoren der Recherche', () => {
  for (const version of ['2026-01', '2027-01']) {
    it(`TV 1 (${version}): alleinlebend, Rente 790/700, 450 warm -> 313,00`, () => {
      const r = berechne(
        [person('a', ALT, { einkommen: einkommen({ rente: 790, netto: 700 }), rente: rente() })],
        450,
        { version },
      );
      expect(r.betragCent).toBe(31300);
      expect(r.status).toBe('ja');
      // § 94 Abs. 1a SGB XII — der entlastende Hinweis
      expect(r.text).toMatch(/100\.000 Euro im Jahr/);
    });
  }

  it('TV 2: wie TV 1 mit 33 Jahren Grundrentenzeiten -> 594,50', () => {
    const r = berechne(
      [
        person('a', ALT, {
          einkommen: einkommen({ rente: 790, netto: 700 }),
          rente: rente('ja'),
        }),
      ],
      450,
    );
    expect(r.betragCent).toBe(59450);
  });

  it('TV 3: Paar ueber der Altersgrenze, A mit 94 Euro Ueberschuss -> nur B, 412,00', () => {
    const r = berechne(
      [
        person('a', '1954-01-10', { einkommen: einkommen({ rente: 900 }), rente: rente() }),
        person('b', '1955-01-10', { einkommen: einkommen({ rente: 300 }), rente: rente() }),
      ],
      600,
    );
    expect(r.betragCent).toBe(41200);
    expect(r.teilbetraege).toMatchObject([
      { personId: 'a', betragCent: 0 },
      { personId: 'b', betragCent: 41200 },
    ]);
  });

  const tv4 = (mehr: Partial<PersonWire> = {}) =>
    person('a', '1950-05-10', {
      einkommen: einkommen({ rente: 710 }),
      rente: rente('nein', 160),
      hatMerkzeichenG: true,
      ...mehr,
    });
  it('TV 4: Merkzeichen G und Betriebsrente -> 486,71', () => {
    expect(berechne([tv4()], 420).betragCent).toBe(48671);
  });

  it('TV 5: Rentner mit Minijob -> 188,20', () => {
    const r = berechne(
      [
        person('a', '1955-05-10', {
          einkommen: einkommen({ rente: 600, erwerb: 300 }),
          rente: rente(),
        }),
      ],
      430,
    );
    expect(r.betragCent).toBe(18820);
  });

  it('TV 7: erwachsenes Kind mit dauerhafter EM bei den Eltern -> mindestens 658,71', () => {
    const r = berechne(
      [
        person('a', '1970-01-10', {
          einkommen: einkommen({ erwerb: 3000, netto: 2200 }),
          vermoegenCent: '80000',
        }),
        person('b', '1972-01-10', { einkommen: einkommen({ erwerb: 3000, netto: 2200 }) }),
        person('k1', '2001-05-10', {
          erwerbsfaehigkeit: 'neinDauerhaft',
          hatMerkzeichenG: true,
          vermoegenCent: '3000', // TV 9, Zeile 4: die 80.000 der Eltern zaehlen nicht
        }),
      ],
      1200,
    );
    expect(r.betragCent).toBe(65871);
    expect(r.teilbetraege).toMatchObject([{ personId: 'k1', betragCent: 65871 }]);
    expect(r.status).toBe('ja');
    expect(r.text).toMatch(/Mindestbetrag/);
    expect(r.text).not.toMatch(/Miete ist voll angesetzt/);
  });

  it('TV 7: das Einkommen des Kindes deckt nur den Bedarf ohne Miete -> Grenzbereich statt Absage', () => {
    // 700 + 100 ueber 563 + 95,71 = 658,71; Kopfteil 1.200 / 3 = 400 -> koennte mit Miete reichen
    const r = berechne(
      [
        person('a', '1970-01-10'),
        person('b', '1972-01-10'),
        person('k1', '2001-05-10', {
          erwerbsfaehigkeit: 'neinDauerhaft',
          hatMerkzeichenG: true,
          einkommen: einkommen({ sonstige: 800 }),
        }),
      ],
      1200,
    );
    expect(r.betragCent).toBe(0);
    expect(r.status).toBe('vielleicht');
  });

  it('TV 8: alleinerziehend mit dauerhafter EM -> 245,68, Kind nur als Hinweis', () => {
    const r = berechne(
      [
        person('a', '1990-05-10', {
          einkommen: einkommen({ rente: 800 }),
          rente: rente('nein', 0, 'erwerbsminderung'),
          erwerbsfaehigkeit: 'neinDauerhaft',
        }),
        person('k1', '2021-05-10', { einkommen: einkommen({ sonstige: 227 }) }),
      ],
      560,
    );
    expect(r.betragCent).toBe(24568);
    expect(r.text).toMatch(/Kinder unter 18/);
    expect(r.ausgabe.weitereMitgliederOhneAusschluss).toBe(true);
  });
});

describe('TV 6 — gemischtes Paar (Grundsicherung vor Neuer Grundsicherung)', () => {
  const a = (nettoEuro: number, mehr: Partial<PersonWire> = {}) =>
    person('a', '1955-03-10', {
      einkommen: einkommen({ rente: nettoEuro }),
      rente: rente(),
      ...mehr,
    });
  const b = (mehr: Partial<PersonWire> = {}) => person('b', '1971-05-14', mehr);

  it('6a: A bekommt SGB XII und bleibt in der NG ganz draussen -> 166 + 816 = 982', () => {
    const r = imGesamtablauf([a(650), b()], 620);
    expect([r.sgb12, r.ng]).toEqual([16600, 81600]);
  });

  it('6b: A ohne Anspruch, nur sein Ueberschuss zaehlt -> 0 + 762', () => {
    const r = imGesamtablauf([a(900), b()], 620);
    expect([r.sgb12, r.ng]).toEqual([0, 76200]);
  });

  it('6c: B verdient, Vergleichsberechnung mit dem kleineren Ueberschuss -> 416 + 14', () => {
    const r = imGesamtablauf(
      [a(400), b({ einkommen: einkommen({ erwerb: 1500, netto: 1150 }) })],
      620,
    );
    expect([r.sgb12, r.ng]).toEqual([41600, 1400]);
  });

  it('Rollen vertauscht: der Rentner ist der Partner -> dieselben Betraege', () => {
    const rentner = person('b', '1955-03-10', {
      einkommen: einkommen({ rente: 650 }),
      rente: rente(),
    });
    const r = imGesamtablauf([person('a', '1971-05-14'), rentner], 620);
    expect([r.sgb12, r.ng]).toEqual([16600, 81600]);
  });

  it('Fall B mit eigenem Fehlbetrag nach SGB II: die NG zahlt ihn nicht mit', () => {
    // A 820 > 816 (SGB XII: kein Anspruch), aber 820 − 30 = 790 < 816 (SGB II). Frueher
    // gepoolt: 1.632 − 790 = 842; richtig nur B: 816
    const r = imGesamtablauf([a(820), b()], 620);
    expect([r.sgb12, r.ng]).toEqual([0, 81600]);
  });

  it('Fall C: dauerhaft EM ohne SGB-XII-Anspruch rechnet in der NG normal mit', () => {
    /*
     * A 45 Jahre, EM-Rente 825 > 816 -> kein SGB XII. NG gepoolt: 1.632 − (825 − 30) = 837
     */
    const em = person('a', '1981-03-10', {
      einkommen: einkommen({ rente: 825 }),
      rente: rente('nein', 0, 'erwerbsminderung'),
      erwerbsfaehigkeit: 'neinDauerhaft',
    });
    const r = imGesamtablauf([em, b()], 620);
    expect([r.sgb12, r.ng]).toEqual([0, 83700]);
  });

  it('der Ueberschuss des erwerbsfaehigen Partners geht zuerst an die Kinder in der NG (Kaskade)', () => {
    /*
     * 900 warm / 3 = 300. A 806, B 806, Kind 10 Jahre 390 + 300 = 690.
     * B 2.500 brutto / 1.800 netto: SGB XII 1.800 − 5,20 − 281,50 − 806 = 707,30;
     * SGB II 1.800 − 378 − 806 = 616. Kind ohne Einkommen, Kindergeld 259: offen 431.
     * Fuer A bleiben 616 − 431 = 185 -> 806 − 400 − 185 = 221. NG: 806 + 690 − 1.422 − 259 < 0.
     */
    const r = imGesamtablauf(
      [
        a(400),
        b({ einkommen: einkommen({ erwerb: 2500, netto: 1800 }) }),
        person('k1', '2016-05-10', { unterhaltErhaltenCent: '0' }),
      ],
      900,
    );
    expect(r.sgb12).toBe(22100);
    expect(r.ng).toBe(0);
    // Kinderzuschlag neben einem SGB-XII-Elternteil ist ungeregelt: weder "ja" noch Absage
    const kiz = r.ergebnisse.find((e) => e.system === 'kinderzuschlag')!;
    expect(kiz.eligible).toBe('vielleicht');
    expect(kiz.begruendung.erfuellteKriterien.join(' ')).toMatch(/nicht eindeutig geregelt/);
  });
});

describe('§ 82a, § 82 Abs. 4 SGB XII — Freibetrag fuer Renten', () => {
  const f = (euro: number) =>
    rentenfreibetragCent(euro * 100, k.grundsicherung.rentenfreibetrag, k.regelbedarf) / 100;
  it('bis 100 Euro ganz frei, dann 30 %, ab 705 Euro gedeckelt bei 281,50', () => {
    expect([0, 80, 100, 160, 704, 705, 2000].map(f)).toEqual([
      0, 80, 100, 118, 281.2, 281.5, 281.5,
    ]);
  });
});

describe('Grundrentenzeiten unbekannt', () => {
  const mit = (netto: number, zeiten?: Rente['grundrentenzeiten33']) =>
    berechne(
      [
        person('a', ALT, {
          einkommen: einkommen({ rente: netto }),
          ...(zeiten ? { rente: rente(zeiten) } : {}),
        }),
      ],
      450,
    );

  it('der niedrigere Betrag gilt, der moegliche hoehere wird genannt', () => {
    const r = mit(700, 'unbekannt');
    expect(r.betragCent).toBe(31300);
    // 100 + 0,3 * 600 = 280
    expect(r.text).toMatch(/280 Euro höher/);
  });

  it('Anspruch nur mit Freibetrag -> Grenzbereich, keine Absage', () => {
    const r = mit(1200, 'unbekannt'); // 187 ueber dem Bedarf, mit Freibetrag 94,50 darunter
    expect(r.betragCent).toBe(0);
    expect(r.imGrenzbereich).toBe(true);
    expect(r.status).toBe('vielleicht');
    expect(mit(1200, 'nein').status).toBe('nein');
  });

  it('altes Wire-Format ohne Rentenangaben gilt als unbekannt', () => {
    expect(mit(1200).status).toBe('vielleicht');
  });

  it('die NG des Partners sagt, dass das Ergebnis daran haengt', () => {
    const r = imGesamtablauf(
      [
        person('a', '1955-03-10', {
          einkommen: einkommen({ rente: 900 }),
          rente: rente('unbekannt'),
        }),
        person('b', '1971-05-14'),
      ],
      620,
    );
    expect(r.ng).toBe(76200);
    expect(r.ausgaben.buergergeld!.begruendung.erfuellteKriterien.join(' ')).toMatch(
      /steht noch nicht fest/,
    );
  });
});

describe('TV 9 — Vermoegen (§ 1 VO zu § 90 Abs. 2 Nr. 9 SGB XII)', () => {
  const paar = (vermoegenA: string, partner: Partial<PersonWire> = {}, kinder: PersonWire[] = []) =>
    berechne(
      [
        person('a', ALT, {
          einkommen: einkommen({ rente: 400 }),
          rente: rente(),
          vermoegenCent: vermoegenA,
        }),
        person('b', '1954-03-10', {
          einkommen: einkommen({ rente: 850 }),
          rente: rente(),
          ...partner,
        }),
        ...kinder,
      ],
      600,
    );

  it('allein: 10.000,00 erfuellt, 10.000,01 ueberschritten', () => {
    const allein = (vermoegenCent: string) =>
      berechne(
        [person('a', ALT, { einkommen: einkommen({ rente: 400 }), rente: rente(), vermoegenCent })],
        450,
      ).status;
    expect(allein('10000')).toBe('ja');
    expect(allein('10000.01')).toBe('nein');
  });

  it('Paar, nur A leistungsberechtigt: 20.000,00 erfuellt, 20.000,01 ueberschritten', () => {
    expect(paar('20000').status).toBe('ja');
    const ueber = paar('20000.01');
    expect(ueber.status).toBe('nein');
    expect(ueber.text).toMatch(/20\.000 Euro/);
    expect(ueber.text).toMatch(/Auto/); // was geschuetzt ist, steht dabei
  });

  it('das Vermoegen des Partners zaehlt mit, das der Kinder nicht', () => {
    expect(paar('10000', { vermoegenCent: '10000.01' }).status).toBe('nein');
    expect(paar('10000', {}, [person('k1', '2015-05-10', { vermoegenCent: '50000' })]).status).toBe(
      'ja',
    );
  });

  it('mit 2 minderjaehrigen Kindern: 21.000,00 erfuellt, 21.000,01 ueberschritten', () => {
    const kinder = [person('k1', '2015-05-10'), person('k2', '2012-05-10')];
    expect(paar('21000', {}, kinder).status).toBe('ja');
    expect(paar('21000.01', {}, kinder).status).toBe('nein');
  });

  it('Partner im SGB II (55 Jahre, § 12: 20.000): zwischen 20.000 und 30.000 Grenzbereich', () => {
    const gemischt = (v: string) => paar(v, { geburtsdatum: '1971-05-14', rente: undefined });
    expect(gemischt('20000').status).toBe('ja');
    expect(gemischt('20000.01').status).toBe('vielleicht');
    expect(gemischt('30000').status).toBe('vielleicht');
    expect(gemischt('30000.01').status).toBe('nein');
  });

  it('junger Partner im SGB II (§ 12: 5.000): die 20.000 gelten trotzdem', () => {
    const jung = (v: string) => paar(v, { geburtsdatum: '2000-05-14', rente: undefined });
    expect(jung('20000').status).toBe('ja');
    expect(jung('20000.01').status).toBe('nein');
  });
});

describe('TV 10 — Altersgrenze und Geburt am Ersten (§ 187 Abs. 2 S. 2, § 188 Abs. 2 BGB)', () => {
  const faelle: [string, string, string][] = [
    // geboren, letzter Monat im SGB II, erster Monat danach
    ['1960-09-10', '2027-01-31', '2027-02-01'],
    ['1960-09-01', '2026-12-31', '2027-01-01'],
    ['1964-06-15', '2031-06-30', '2031-07-01'],
    // 1. Januar: Staffel nach dem Geburtsjahr selbst (1960: 66 J 4 M), vollendet am 30.04.2026
    ['1960-01-01', '2026-04-30', '2026-05-01'],
    // 1964 -> 67 Jahre, vollendet am 31.12.2030
    ['1964-01-01', '2030-12-31', '2031-01-01'],
  ];
  for (const [geboren, bis, ab] of faelle) {
    it(`geboren ${geboren}: SGB II bis ${bis}`, () => {
      expect(liegtUnterRegelaltersgrenze(geboren, bis, k.regelaltersgrenze)).toBe(true);
      expect(liegtUnterRegelaltersgrenze(geboren, ab, k.regelaltersgrenze)).toBe(false);
    });
  }

  it('im Grenzmonat noch Neue Grundsicherung, aber mit dem Hinweis auf den Antrag', () => {
    const r = berechne([person('a', '1960-09-10')], 450, {
      stichtag: '2027-01-15',
      version: '2027-01',
    });
    expect(r.status).toBe('nein');
    expect(r.text).toMatch(/in diesem Monat/);
  });

  it('wer schon Altersrente bezieht, ist ab dem Grenzmonat berechtigt (§ 44 Abs. 2 S. 1)', () => {
    const r = berechne(
      [person('a', '1960-09-10', { einkommen: einkommen({ rente: 700 }), rente: rente() })],
      450,
      { stichtag: '2027-01-15', version: '2027-01' },
    );
    expect(r.betragCent).toBe(31300);
  });
});

describe('Wer ist nicht oder nicht sicher berechtigt?', () => {
  it('unter der Altersgrenze und erwerbsfaehig -> nein, Verweis auf die Neue Grundsicherung', () => {
    const r = berechne([person('a', '1990-05-14')], 450);
    expect(r.status).toBe('nein');
    expect(r.text).toMatch(/Neue Grundsicherung/);
  });

  it('Altersrente vor der Altersgrenze: weder hier noch in der NG, Hinweis auf HLU', () => {
    const r = imGesamtablauf(
      [person('a', '1963-05-14', { einkommen: einkommen({ rente: 700 }), rente: rente() })],
      450,
    );
    for (const system of ['grundsicherung', 'buergergeld'] as const) {
      const e = r.ergebnisse.find((x) => x.system === system)!;
      expect(e.eligible).toBe('nein');
      expect(e.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/Hilfe zum Lebensunterhalt/);
    }
  });

  it('EM-Rente, aber "3 Stunden moeglich" (vorbelegt): die Absage nennt den Widerspruch', () => {
    const r = berechne(
      [
        person('a', '1980-05-14', {
          einkommen: einkommen({ rente: 700 }),
          rente: rente('nein', 0, 'erwerbsminderung'),
        }),
      ],
      450,
    );
    expect(r.status).toBe('nein');
    expect(r.text).toMatch(/ändere die Angabe zur Arbeit/);
  });

  it('EM befristet oder ungeklaert -> nicht_pruefbar, hier und in der NG', () => {
    const r = imGesamtablauf(
      [person('a', '1990-05-14', { erwerbsfaehigkeit: 'neinUngeklaert' })],
      450,
    );
    for (const system of ['grundsicherung', 'buergergeld'] as const) {
      expect(r.ergebnisse.find((x) => x.system === system)!.eligible).toBe('nicht_pruefbar');
    }
  });

  it('altes Wire-Format: "nein" fuer den ganzen Haushalt gilt als ungeklaert, ohne Antwort "ja"', () => {
    const antworten = { kannMindestens3StundenTaeglichArbeiten: false };
    expect(berechne([person('a', '1990-05-14')], 450, { antworten }).status).toBe('nicht_pruefbar');
    expect(berechne([person('a', '1990-05-14')], 450).status).toBe('nein');
  });

  it('selbststaendig, auch als Partner -> nicht_pruefbar', () => {
    const selbststaendig = {
      erwerbsstatusPrimaer: 'selbststaendig' as const,
      isSelfEmployed: true,
      einkommen: einkommen({ erwerb: 500 }),
    };
    const r = berechne([person('a', ALT), person('b', '1970-05-14', selbststaendig)], 600);
    expect(r.status).toBe('nicht_pruefbar');
    expect(r.datenluecken).toEqual([DATENLUECKE_SELBSTSTAENDIG]);
  });

  it('selbststaendige Eltern verdecken den Anspruch des erwachsenen EM-Kindes nicht', () => {
    const r = berechne(
      [
        person('a', ALT, {
          erwerbsstatusPrimaer: 'selbststaendig',
          isSelfEmployed: true,
          einkommen: einkommen({ erwerb: 500 }),
        }),
        person('k1', '1995-05-14', { erwerbsfaehigkeit: 'neinDauerhaft' }),
      ],
      600,
    );
    expect(r.betragCent).toBe(56300);
    expect(r.status).toBe('ja');
    expect(r.text).toMatch(/Für dich fehlt uns noch etwas/);
  });

  it('ungeklaerte EM des Partners verdeckt den Anspruch der Rentnerin nicht, steht aber dabei', () => {
    const r = berechne(
      [
        person('a', ALT, { einkommen: einkommen({ rente: 650 }), rente: rente() }),
        person('b', '1971-05-14', { erwerbsfaehigkeit: 'neinUngeklaert' }),
      ],
      620,
    );
    expect(r.betragCent).toBe(16600);
    expect(r.status).toBe('ja');
    expect(r.text).toMatch(/Für deine Partnerin oder deinen Partner fehlt uns noch etwas/);
  });

  it('minderjaehrig mit EM: kein Anspruch nach dem 4. Kapitel', () => {
    const r = berechne(
      [
        person('a', '1985-05-14'),
        person('k1', '2010-05-14', { erwerbsfaehigkeit: 'neinDauerhaft' }),
      ],
      600,
    );
    expect(r.status).toBe('nein');
  });
});

describe('Weitere Einkommensregeln', () => {
  const allein = (mehr: Partial<PersonWire>) => berechne([person('a', ALT, mehr)], 450).betragCent;

  it('§ 43 Abs. 2: 26 Euro Kapitalertraege im Jahr sind frei', () => {
    // 50 − 26/12 = 47,8333; 1.013 − 47,8333 = 965,1667
    expect(allein({ einkommen: einkommen({ kapital: 50 }) })).toBe(96517);
  });

  it('erhaltener Unterhalt ist Einkommen', () => {
    expect(allein({ unterhaltErhaltenCent: '200' })).toBe(81300);
  });

  it('Kindergeld fuer ein volljaehriges Kind ist Einkommen des Elternteils (BSG B 8 SO 20/09 R)', () => {
    // 563 + 600/2 − 259 = 604
    const r = berechne([person('a', ALT), person('k1', '2004-05-14')], 600);
    expect(r.betragCent).toBe(60400);
  });

  it('Merkzeichen G ohne Altersgrenze und ohne EM wirkt nicht', () => {
    const b = (hatMerkzeichenG: boolean) =>
      berechne(
        [
          person('a', ALT, { einkommen: einkommen({ rente: 600 }), rente: rente() }),
          person('b', '1971-05-14', {
            einkommen: einkommen({ erwerb: 2500, netto: 1800 }),
            hatMerkzeichenG,
          }),
        ],
        620,
      ).betragCent;
    expect(b(true)).toBe(b(false));
  });

  it('Arbeitslohn jenseits der Altersgrenze: Hinweis, dass darin keine Rente stecken darf', () => {
    const r = berechne([person('a', ALT, { einkommen: einkommen({ erwerb: 600 }) })], 450);
    expect(r.text).toMatch(/In Rente/);
  });
});
