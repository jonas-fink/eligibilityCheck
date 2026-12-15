import { describe, expect, it } from 'vitest';
import {
  HaushaltEingabeSchema,
  leiteHaushaltAb,
  type Haushalt,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import { toResult } from '../ergebnis.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';
import {
  kinderzuschlagModul,
  rundeAufEuro,
  teileNettoAuf,
  wohnanteilEltern,
} from './kinderzuschlag.rules.js';

const k = ladeKonstanten('2026-01');
/** Recherche, Testvektoren: Rechtsstand 2026, Antragsmonat September 2026 */
const STICHTAG = '2026-09-01';

/*
 * Testvektoren aus docs/module-specs/kinderzuschlag-recherche-2026-12.md. Jeder
 * Erwartungswert ist von Hand mit den Werten aus constants/2026-01.ts nachgerechnet
 * (Regelbedarf 563/506/471/390/357, Kindergeld 259, Hoechstbetrag 297, § 11b mit
 * Kind hoechstens 378 Euro); die Rechnung steht jeweils im Kommentar.
 */

type PersonWire = HaushaltWire['mitglieder'][number];

function einkommen(
  bruttoEuro: number,
  nettoEuro: number,
  art: 'erwerb' | 'sonstige' | 'rente' = 'erwerb',
) {
  return {
    bruttoMonatlichCent: String(bruttoEuro),
    nettoMonatlichCent: String(nettoEuro),
    arten: {
      erwerbstaetigkeitCent: art === 'erwerb' ? String(bruttoEuro) : '0',
      renteCent: art === 'rente' ? String(bruttoEuro) : '0',
      kapitalertraegeCent: '0',
      sonstigeCent: art === 'sonstige' ? String(bruttoEuro) : '0',
    },
  };
}

function person(id: string, ueberschreibung: Partial<PersonWire> = {}): PersonWire {
  return {
    id,
    geburtsdatum: '1990-05-14',
    istHauptantragsteller: id === 'p1',
    istPartnerDesHauptantragstellers: id === 'p2',
    istKind: false,
    erwerbsstatusPrimaer: 'hausarbeitOderPflege',
    isEmployed: false,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: einkommen(0, 0),
    vermoegenCent: '0',
    ...ueberschreibung,
  };
}

const angestellt = (bruttoEuro: number, nettoEuro: number): Partial<PersonWire> => ({
  erwerbsstatusPrimaer: 'angestellt',
  isEmployed: true,
  einkommen: einkommen(bruttoEuro, nettoEuro),
});

function kind(id: string, alterJahre: number, ueberschreibung: Partial<PersonWire> = {}) {
  // Geburtstag im Fruehjahr: am Stichtag 01.09.2026 genau `alterJahre` alt
  return person(id, {
    geburtsdatum: `${2026 - alterJahre}-03-01`,
    istKind: true,
    erwerbsstatusPrimaer: 'schulisch',
    kindergeldWirdBezogen: true,
    ...ueberschreibung,
  });
}

function haushalt(mitglieder: PersonWire[], warmEuro: number): Haushalt {
  return leiteHaushaltAb(
    HaushaltEingabeSchema.parse({
      pruefungsStichtag: STICHTAG,
      mitglieder,
      wohnsituation: {
        plz: '24113',
        wohnort: 'Kiel',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmieteCent: String(warmEuro),
        nebenkostenCent: '0',
        heizkostenCent: '0',
        wohnflaecheQm: 70,
      },
    }),
  );
}

function berechne(h: Haushalt, konstanten = k, ngAntworten: Record<string, unknown> = {}) {
  return kinderzuschlagModul.berechne({
    haushalt: h,
    konstanten,
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    systemSpecificAnswers: { buergergeld: ngAntworten },
  });
}

/** TV 1 — Paar, 2 Kinder (4, 9), 900 Euro warm, A 2.000/1.500 Erwerb, B ohne Einkommen */
const tv1 = (vermoegenEuro = 0) =>
  haushalt(
    [
      person('p1', { ...angestellt(2000, 1500), vermoegenCent: String(vermoegenEuro) }),
      person('p2'),
      kind('k1', 4),
      kind('k2', 9),
    ],
    900,
  );

// ---------------------------------------------------------------------------

describe('Testvektoren (kinderzuschlag-recherche-2026-12.md)', () => {
  it('TV 1 — Paar, 2 Kinder, voller KiZ: 594 Euro', () => {
    /*
     * Mindesteinkommen 200000 >= 90000. Einzel-KiZ 2 x 29700 = 59400.
     * § 11b A: 10000 + 0,2*42000 + 0,3*48000 + 0,1*(150000-100000) = 37800.
     * E = 150000 - 37800 = 112200. B: 0 - 3000 Pauschale -> 0, also S = 0.
     * G = 2*50600 + 0,71*90000 = 101200 + 63900 = 165100.
     * Minderung 0,45 * max(0, 112200 - 165100) = 0 -> 59400.
     */
    const a = berechne(tv1());
    expect(a.berechnung.voraussetzungenErfuellt).toBe(true);
    expect(a.berechnung.betragCent).toBe(59400);
    expect(a.berechnung.bedarfCent).toBe(165100);
    expect(a.berechnung.anrechenbaresEinkommenCent).toBe(112200);
    expect(a.erweiterterZugang?.erwerbsAbsetzbetraegeCent).toBe(37800);
    expect(a.berechnung.teilbetraege).toEqual([
      { personId: 'k1', betragCent: 29700 },
      { personId: 'k2', betragCent: 29700 },
    ]);
  });

  it('TV 2 — alleinerziehend, 1 Kind (7) mit 300 Euro Unterhalt: 162 Euro', () => {
    /*
     * Mindesteinkommen 140000 >= 60000 (Kindesunterhalt zaehlt nicht).
     * Anrechnung Kind 0,45 * 30000 = 13500. Deckt es seinen Bedarf?
     * 13500 + 25900 = 39400 < 39000 + 70000/2 = 74000 -> nein. Einzel-KiZ 29700 - 13500 = 16200.
     * § 11b: 10000 + 8400 + 14400 + 0,1*40000 = 36800; E = 110000 - 36800 = 73200.
     * Mehrbedarf AE: Kind 7, nicht unter 7, ein Kind -> 12 % * 56300 = 6756.
     * G = 56300 + 6756 + 0,77*70000 (53900) = 116956. Minderung 0 -> 16200.
     */
    const h = haushalt(
      [person('p1', angestellt(1400, 1100)), kind('k1', 7, { unterhaltErhaltenCent: '300' })],
      700,
    );
    const a = berechne(h);
    expect(a.berechnung.bedarfCent).toBe(116956);
    expect(a.berechnung.betragCent).toBe(16200);
  });

  it('TV 3 — Paar, 3 Kinder, Erwerb + Arbeitslosengeld (anderes Einkommen): 622 Euro', () => {
    /*
     * Einzel-KiZ 3 x 29700 = 89100 (Kind 15: 25900 < 47100 + 110000/5 -> bleibt).
     * E (A) = 230000 - 37800 = 192200. S (B) = 40000 - 3000 Versicherungspauschale = 37000.
     * G = 101200 + 0,62*110000 (68200) = 169400. S <= G -> alles gilt als Erwerbsueberschreitung.
     * Minderung 0,45 * (192200 + 37000 - 169400) = 0,45 * 59800 = 26910.
     * 89100 - 26910 = 62190 -> 621,90 Euro -> 622 Euro (§ 11 Abs. 2 BKGG).
     */
    const h = haushalt(
      [
        person('p1', angestellt(3200, 2300)),
        person('p2', {
          erwerbsstatusPrimaer: 'arbeitslos',
          isUnemployed: true,
          einkommen: einkommen(400, 400, 'sonstige'),
        }),
        kind('k1', 2),
        kind('k2', 10),
        kind('k3', 15),
      ],
      1100,
    );
    const a = berechne(h);
    expect(a.berechnung.bedarfCent).toBe(169400);
    expect(a.berechnung.anrechenbaresEinkommenCent).toBe(192200 + 37000);
    expect(a.berechnung.betragCent).toBe(62200);
  });

  it('TV 4 — alleinerziehend, 2 Kinder, Einkommen ueber Bedarf: 323 Euro', () => {
    /*
     * Kind 3: 29700. Kind 12: Anrechnung 0,45*40000 = 18000; 18000 + 25900 = 43900
     * < 39000 + 80000/3 = 65666,67 -> bleibt; 29700 - 18000 = 11700. Gesamt 41400.
     * E = 185000 - 37800 = 147200. Mehrbedarf AE: Kind unter 7 -> 36 % (> 2*12 %) * 56300 = 20268.
     * G = 56300 + 20268 + 0,63*80000 (50400) = 126968.
     * Minderung 0,45 * (147200 - 126968) = 0,45 * 20232 = 9104,4.
     * 41400 - 9104,4 = 32295,6 -> 322,956 Euro -> 323 Euro.
     */
    const h = haushalt(
      [
        person('p1', angestellt(2600, 1850)),
        kind('k1', 3),
        kind('k2', 12, { unterhaltErhaltenCent: '400' }),
      ],
      800,
    );
    const a = berechne(h);
    expect(a.berechnung.bedarfCent).toBe(126968);
    expect(a.berechnung.betragCent).toBe(32300);
    // Anzeige: 32300 proportional zu 29700 : 11700
    expect(a.berechnung.teilbetraege).toEqual([
      { personId: 'k1', betragCent: 23172 }, // 32300 * 29700 / 41400 = 23171,74 -> 23172
      { personId: 'k2', betragCent: 9128 }, // Rest: 32300 - 23172
    ]);
  });

  describe('TV 5 — wie TV 1, mit Vermoegen (Freibetrag 40.000 + 3 x 15.000 = 85.000 Euro)', () => {
    it('(a) 90.000 Euro: Ueberschuss 5.000 > KiZ 594 -> kein Anspruch', () => {
      const a = berechne(tv1(90_000));
      expect(a.berechnung.betragCent).toBe(0);
      expect(a.berechnung.imGrenzbereich).toBe(false);
      expect(a.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/85\.000 Euro/);
    });

    it('(b) 85.300 Euro: Ueberschuss 300 < 594 -> laufend 594, im ersten Monat 294', () => {
      const a = berechne(tv1(85_300));
      expect(a.berechnung.betragCent).toBe(59400);
      expect(a.begruendung.erfuellteKriterien.join(' ')).toMatch(/ersten Monat .* 294 Euro/);
    });

    it('85.594 Euro: Ueberschuss genau 594 ist nicht "hoeher als" der KiZ -> laufend 594, erster Monat 0', () => {
      const a = berechne(tv1(85_594));
      expect(a.berechnung.betragCent).toBe(59400);
      expect(a.begruendung.erfuellteKriterien.join(' ')).toMatch(/ersten Monat .* 0 Euro/);
    });

    it('(c) 60.000 Euro: unter dem Freibetrag -> 594', () => {
      expect(berechne(tv1(60_000)).berechnung.betragCent).toBe(59400);
    });
  });
});

// ---------------------------------------------------------------------------

describe('Grenzfaelle', () => {
  it('Vermoegen genau auf dem Freibetrag mindert nicht ("uebersteigt")', () => {
    const a = berechne(tv1(85_000));
    expect(a.berechnung.betragCent).toBe(59400);
    expect(a.begruendung.erfuellteKriterien.join(' ')).not.toMatch(/Freibetrag/);
  });

  describe('Mindesteinkommen § 6a Abs. 1 Nr. 2 BKGG (brutto)', () => {
    const allein = (bruttoEuro: number) =>
      berechne(haushalt([person('p1', angestellt(bruttoEuro, bruttoEuro)), kind('k1', 5)], 500));
    const paar = (bruttoEuro: number) =>
      berechne(
        haushalt(
          [person('p1', angestellt(bruttoEuro, bruttoEuro)), person('p2'), kind('k1', 5)],
          500,
        ),
      );

    it('alleinerziehend genau 600 Euro reicht, 599,99 nicht', () => {
      expect(allein(600).berechnung.voraussetzungenErfuellt).toBe(true);
      const darunter = allein(599.99);
      expect(darunter.berechnung.voraussetzungenErfuellt).toBe(false);
      expect(darunter.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/600 Euro/);
    });

    it('Paar genau 900 Euro reicht, 899,99 nicht', () => {
      expect(paar(900).berechnung.voraussetzungenErfuellt).toBe(true);
      expect(paar(899.99).berechnung.voraussetzungenErfuellt).toBe(false);
    });

    it('Kindesunterhalt zaehlt nicht zum Mindesteinkommen', () => {
      const h = haushalt(
        [person('p1', angestellt(500, 500)), kind('k1', 5, { unterhaltErhaltenCent: '400' })],
        500,
      );
      expect(berechne(h).berechnung.voraussetzungenErfuellt).toBe(false);
    });
  });

  describe('Rundung § 11 Abs. 2 BKGG', () => {
    it('unter 50 Cent ab, ab 50 Cent auf', () => {
      expect(rundeAufEuro(32249)).toBe(32200);
      expect(rundeAufEuro(32249.6)).toBe(32200);
      expect(rundeAufEuro(32250)).toBe(32300);
      expect(rundeAufEuro(49)).toBe(0); // 0,49 Euro -> kein Anspruch (DA-KiZ E.5 Abs. 2)
      expect(rundeAufEuro(50)).toBe(100); // 0,50 Euro -> 1 Euro
    });

    it('errechnete 0,45 Euro ergeben 0 — knapp verfehlt, also Grenzbereich', () => {
      /*
       * TV 3 mit A 4.000 brutto / 3.681 netto: § 11b gedeckelt bei 37800,
       * E = 368100 - 37800 = 330300; 0,45 * (330300 + 37000 - 169400) = 0,45 * 197900
       * = 89055; 89100 - 89055 = 45 Cent -> 0.
       */
      const h = haushalt(
        [
          person('p1', angestellt(4000, 3681)),
          person('p2', { einkommen: einkommen(400, 400, 'sonstige') }),
          kind('k1', 2),
          kind('k2', 10),
          kind('k3', 15),
        ],
        1100,
      );
      const a = berechne(h);
      expect(a.berechnung.betragCent).toBe(0);
      expect(a.berechnung.imGrenzbereich).toBe(true);
      expect(toResult(kinderzuschlagModul, a, k.version).eligible).toBe('vielleicht');
    });
  });

  it('volljaehriges Kind (20) zaehlt mit, aber § 11b ohne Variante "minderjaehriges Kind"', () => {
    /*
     * Paar, Kind 20, 700 Euro warm, A 3.000/2.200. § 11b ohne minderjaehriges Kind:
     * 10000 + 8400 + 14400 + 0,1*20000 = 34800 (mit Kind waeren es 37800).
     * Kind deckt Bedarf? 25900 < 45100 + 70000/3 -> nein.
     * G = 101200 + 0,83*70000 (58100) = 159300. E = 220000 - 34800 = 185200.
     * Minderung 0,45 * (185200 - 159300) = 0,45 * 25900 = 11655.
     * 29700 - 11655 = 18045 -> 180,45 -> 180 Euro.
     */
    const kind20 = kind('k1', 20, { erwerbsstatusPrimaer: 'ausbildung' });
    const mit = (kinder: PersonWire[]) =>
      berechne(haushalt([person('p1', angestellt(3000, 2200)), person('p2'), ...kinder], 700));
    const a = mit([kind20]);
    expect(a.berechnung.betragCent).toBe(18000);
    expect(a.erweiterterZugang?.erwerbsAbsetzbetraegeCent).toBe(34800);

    // Mit 25 Jahren ist das Kind keins mehr im Sinne des § 6a Abs. 1 BKGG
    expect(mit([kind('k1', 25)]).berechnung.voraussetzungenErfuellt).toBe(false);
  });

  it('Kind deckt seinen Bedarf selbst: kein KiZ fuer das Kind, Kindergeldueberschuss wird Elterneinkommen', () => {
    /*
     * Alleinerziehend, Kind 5 ohne Einkommen, Kind 17 mit 1.000 Euro Unterhalt, 600 warm.
     * Kind 17: 0,45*100000 = 45000; 45000 + 25900 = 70900 >= 47100 + 60000/3 = 67100
     *   -> faellt heraus; Ueberschuss 25900 - (67100 - 45000) = 3800 -> anderes Einkommen.
     * Wohnkosten ohne dessen Kopfteil: 60000 - 20000 = 40000, Anteil 1 Kind 0,77 -> 30800.
     * Mehrbedarf AE (Kinder 5 und 17): 36 % * 56300 = 20268. G = 56300 + 20268 + 30800 = 107368.
     * E = 185000 - 37800 = 147200; S = 3800 <= G.
     * Minderung 0,45 * (147200 + 3800 - 107368) = 0,45 * 43632 = 19634,4.
     * 29700 - 19634,4 = 10065,6 -> 101 Euro (ohne Ueberschuss waeren es 118 Euro).
     */
    const h = haushalt(
      [
        person('p1', angestellt(2600, 1850)),
        kind('k1', 5),
        kind('k2', 17, { unterhaltErhaltenCent: '1000' }),
      ],
      600,
    );
    const a = berechne(h);
    expect(a.berechnung.bedarfCent).toBe(107368);
    expect(a.berechnung.anrechenbaresEinkommenCent).toBe(147200 + 3800);
    expect(a.berechnung.betragCent).toBe(10100);
    expect(a.berechnung.teilbetraege).toEqual([
      { personId: 'k1', betragCent: 10100 },
      {
        personId: 'k2',
        betragCent: 0,
        hinweis: 'Deckt den eigenen Bedarf mit eigenem Einkommen und Kindergeld.',
      },
    ]);
  });

  it('kein Kind mit Kindergeldbezug -> kein Anspruch', () => {
    const h = haushalt(
      [person('p1', angestellt(2000, 1500)), kind('k1', 5, { kindergeldWirdBezogen: false })],
      600,
    );
    const a = berechne(h);
    expect(a.berechnung.voraussetzungenErfuellt).toBe(false);
    expect(a.erweiterterZugang).toBeUndefined();
  });

  it('Einkommen zehrt den KiZ weit auf -> nein, nicht Grenzbereich', () => {
    const h = haushalt([person('p1', angestellt(6000, 3800)), kind('k1', 5)], 600);
    const a = berechne(h);
    expect(a.berechnung.betragCent).toBe(0);
    expect(a.berechnung.imGrenzbereich).toBe(false);
    expect(toResult(kinderzuschlagModul, a, k.version).eligible).toBe('nein');
  });

  it('Schwangerschaft aus den Gruppen-Antworten erhoeht den Elternbedarf (§ 21 Abs. 2 SGB II)', () => {
    // TV 1: G = 165100; werdende Mutter p2 -> + 0,17 * 50600 = 8602
    const a = berechne(tv1(), k, { werdendeMutterIds: ['p2'] });
    expect(a.berechnung.bedarfCent).toBe(165100 + 8602);
  });

  it('rechnet mit dem Set 2027 denselben Betrag (Hoechstbetrag 297 Euro als Untergrenze)', () => {
    expect(berechne(tv1(), ladeKonstanten('2027-01')).berechnung.betragCent).toBe(59400);
  });
});

describe('Bausteine', () => {
  it('Netto-Aufteilung: Rente als anderes Einkommen, Erwerb nicht unter 0 (Brutto-Rente im Wizard)', () => {
    const h = haushalt(
      [
        person('p1', {
          erwerbsstatusPrimaer: 'rente',
          isRetired: true,
          einkommen: einkommen(1200, 1080, 'rente'),
        }),
      ],
      500,
    );
    expect(teileNettoAuf(h.mitglieder[0]!.einkommen)).toEqual({
      anderesCent: 120000,
      erwerbCent: 0,
    });
  });

  it('Wohnanteil: Tabelle der DA-KiZ = 12. EMB-Bedarfe, auf ganze Prozent gerundet', () => {
    // Die Tabelle ist aus den Bedarfen abgeleitet; die Formel muss alle 20 Zellen treffen
    const emb = k.kinderzuschlag.wohnbedarf12EmbJahrCent;
    const formel = (eltern: number, n: number) =>
      Math.round((eltern / (eltern + n * emb.kindCent)) * 100) / 100;
    for (let n = 1; n <= 10; n++) {
      expect(wohnanteilEltern(n, true, k.kinderzuschlag)).toBe(formel(emb.alleinstehendCent, n));
      expect(wohnanteilEltern(n, false, k.kinderzuschlag)).toBe(formel(emb.ehepaarCent, n));
    }
    // ueber zehn Kinder abgeleitet: 421200 / (421200 + 11*124800) = 23,48 % -> 23 %
    expect(wohnanteilEltern(11, true, k.kinderzuschlag)).toBe(0.23);
    expect(wohnanteilEltern(11, false, k.kinderzuschlag)).toBe(0.31);
  });
});

describe('§ 11b Abs. 1 Satz 1 Nr. 7 SGB II — Unterhalt, den ein Elternteil zahlt (Recherche Q3c)', () => {
  const zahlung = (euro: number, festgelegt = true) => ({
    unterhaltGezahlt: {
      betragMonatlichCent: String(euro),
      empfaenger: 'kind' as const,
      festgelegt,
    },
  });
  /** TV 3 mit Zahlungen: A 3.200/2.300 Erwerb, B 400 Arbeitslosengeld, Kinder 2, 10, 15 */
  const tv3 = (a: Partial<PersonWire> = {}, b: Partial<PersonWire> = {}) =>
    berechne(
      haushalt(
        [
          person('p1', { ...angestellt(3200, 2300), ...a }),
          person('p2', {
            erwerbsstatusPrimaer: 'arbeitslos',
            isUnemployed: true,
            einkommen: einkommen(400, 400, 'sonstige'),
            ...b,
          }),
          kind('k1', 2),
          kind('k2', 10),
          kind('k3', 15),
        ],
        1100,
      ),
    ).berechnung;

  it('A zahlt 500 Euro mit Titel: vom Erwerb, KiZ 622 -> 847 Euro', () => {
    /*
     * E = 192200 − 50000 = 142200, S = 37000, G = 169400.
     * Minderung 0,45 · (142200 + 37000 − 169400) = 0,45 · 9800 = 4410.
     * 89100 − 4410 = 84690 -> 846,90 -> 847 Euro (§ 11 Abs. 2 BKGG).
     */
    const r = tv3(zahlung(500));
    expect(r.anrechenbaresEinkommenCent).toBe(142200 + 37000);
    expect(r.betragCent).toBe(84700);
  });

  it('ohne Titel kein Abzug: 622 Euro wie TV 3', () => {
    expect(tv3(zahlung(500, false)).betragCent).toBe(62200);
  });

  it('B ohne Erwerb zahlt 450 Euro mit Titel: Rest vom anderen Einkommen, nicht unter 0', () => {
    /*
     * B: Erwerb 0, also alles vom anderen Einkommen: max(0, 37000 − 45000) = 0.
     * E = 192200, S = 0. Minderung 0,45 · (192200 − 169400) = 0,45 · 22800 = 10260.
     * 89100 − 10260 = 78840 -> 788,40 -> 788 Euro.
     */
    const r = tv3({}, zahlung(450));
    expect(r.anrechenbaresEinkommenCent).toBe(192200);
    expect(r.betragCent).toBe(78800);
  });

  it('nicht beim Mindesteinkommen: 700 brutto, 200 Unterhalt mit Titel -> trotzdem >= 600', () => {
    /*
     * Alleinerziehend, Kind 5, 600 Euro warm. Freibetrag 100 + 84 + 0,3 · 180 = 238;
     * E = 600 − 238 − 200 = 162. Kind 25900 < 35700 + 30000 -> bleibt, 29700.
     * G = 56300 + 20268 (36 %, Kind unter 7) + 0,77 · 60000 = 122768 > E -> 297 Euro.
     */
    const a = berechne(
      haushalt([person('p1', { ...angestellt(700, 600), ...zahlung(200) }), kind('k1', 5)], 600),
    ).berechnung;
    expect(a.voraussetzungenErfuellt).toBe(true);
    expect(a.anrechenbaresEinkommenCent).toBe(16200);
    expect(a.betragCent).toBe(29700);
  });
});
