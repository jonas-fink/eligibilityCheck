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
  DATENLUECKE_SELBSTSTAENDIG,
  buergergeldModul,
  erwerbstaetigenfreibetragCent,
  liegtUnterRegelaltersgrenze,
  mehrbedarfAlleinerziehendSatz,
  regelbedarfCent,
  vermoegensfreibetragCent,
} from './buergergeld.rules.js';

const k = ladeKonstanten('2026-01');
const STICHTAG = '2026-03-15';

/*
 * docs/module-specs/buergergeld.md enthaelt keine Testvektoren. Die Vektoren hier
 * sind von Hand nachgerechnete Selbstkontrolle nach dem Rechenweg aus
 * buergergeld.md 3 und 6, mit den Werten aus constants/2026-01.ts
 * (Regelbedarf 563/506/451/471/390/357 Euro, Kindergeld 259 Euro).
 */

type PersonWire = HaushaltWire['mitglieder'][number];

function person(id: string, ueberschreibung: Partial<PersonWire> = {}): PersonWire {
  return {
    id,
    geburtsdatum: '1990-05-14',
    istHauptantragsteller: id === 'p1',
    istPartnerDesHauptantragstellers: false,
    istKind: false,
    erwerbsstatusPrimaer: 'arbeitslos',
    isEmployed: false,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: true,
    hasDisability: false,
    einkommen: einkommen(0, 0),
    vermoegenCent: '0',
    ...ueberschreibung,
  };
}

function kind(id: string, geburtsdatum: string, ueberschreibung: Partial<PersonWire> = {}) {
  return person(id, {
    geburtsdatum,
    istHauptantragsteller: false,
    istKind: true,
    erwerbsstatusPrimaer: 'schulisch',
    isUnemployed: false,
    kindergeldWirdBezogen: true,
    ...ueberschreibung,
  });
}

/** Erwerbseinkommen: Brutto liegt auf arten.erwerbstaetigkeit */
function einkommen(bruttoEuro: number, nettoEuro: number, art: 'erwerb' | 'sonstige' = 'erwerb') {
  return {
    bruttoMonatlichCent: String(bruttoEuro),
    nettoMonatlichCent: String(nettoEuro),
    arten: {
      erwerbstaetigkeitCent: art === 'erwerb' ? String(bruttoEuro) : '0',
      renteCent: '0',
      kapitalertraegeCent: '0',
      sonstigeCent: art === 'sonstige' ? String(bruttoEuro) : '0',
    },
  };
}

const angestellt = (bruttoEuro: number, nettoEuro: number): Partial<PersonWire> => ({
  erwerbsstatusPrimaer: 'angestellt',
  isEmployed: true,
  isUnemployed: false,
  einkommen: einkommen(bruttoEuro, nettoEuro),
});

function haushalt(
  mitglieder: PersonWire[],
  warm: { kalt: number; neben: number; heiz: number },
  stichtag = STICHTAG,
): Haushalt {
  return leiteHaushaltAb(
    HaushaltEingabeSchema.parse({
      pruefungsStichtag: stichtag,
      mitglieder,
      wohnsituation: {
        plz: '24113',
        wohnort: 'Kiel',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmieteCent: String(warm.kalt),
        nebenkostenCent: String(warm.neben),
        heizkostenCent: String(warm.heiz),
        wohnflaecheQm: 50,
      },
    }),
  );
}

function berechne(h: Haushalt, antworten: Record<string, unknown> = {}) {
  return buergergeldModul.berechne({
    haushalt: h,
    konstanten: k,
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    systemSpecificAnswers: { buergergeld: antworten },
  });
}

function bericht(h: Haushalt, antworten: Record<string, unknown> = {}) {
  return toResult(buergergeldModul, berechne(h, antworten), k.version, k.buergergeld.unschaerfe);
}

// ---------------------------------------------------------------------------

describe('§ 11b SGB II — Erwerbstaetigenfreibetrag (am Brutto bemessen)', () => {
  const fb = k.buergergeld.erwerbstaetigenfreibetrag;
  const faelle: [number, boolean, number][] = [
    [0, false, 0],
    [50, false, 50], // Grundfreibetrag nur bis zur Hoehe des Einkommens
    [100, false, 100],
    [520, false, 184], // 100 + 20 % von 420
    [1000, false, 328], // 100 + 84 + 30 % von 480
    [1200, false, 348], // 100 + 84 + 144 + 10 % von 200
    [2000, false, 348], // Hoechstbetrag ohne Kind
    [1300, true, 358], // mit minderjaehrigem Kind: 10 % bis 1.500
    [2000, true, 378], // Hoechstbetrag mit Kind
  ];
  for (const [brutto, mitKind, erwartet] of faelle) {
    it(`${brutto} Euro brutto${mitKind ? ' mit minderjaehrigem Kind' : ''} -> ${erwartet} Euro`, () => {
      expect(erwerbstaetigenfreibetragCent(brutto * 100, mitKind, fb)).toBeCloseTo(
        erwartet * 100,
        6,
      );
    });
  }
});

describe('§ 20, § 23 SGB II — Regelbedarfsstufen', () => {
  const h = haushalt(
    [
      person('p1', { geburtsdatum: '1986-01-01' }),
      person('p2', {
        geburtsdatum: '1988-01-01',
        istHauptantragsteller: false,
        istPartnerDesHauptantragstellers: true,
      }),
      kind('k5', '2020-03-16'), // 5 Jahre
      kind('k6', '2020-03-15'), // 6 Jahre am Stichtag
      kind('k13', '2012-06-01'),
      kind('k14', '2012-01-01'),
      kind('k17', '2008-06-01'),
      kind('k18', '2008-01-01'),
    ],
    { kalt: 900, neben: 150, heiz: 100 },
  );
  const stufe = (id: string) =>
    regelbedarfCent(
      h.mitglieder.find((m) => m.id === id)!,
      h,
      k.regelbedarf,
    ) / 100;

  it('Partner je Stufe 2 (506 Euro)', () => {
    expect([stufe('p1'), stufe('p2')]).toEqual([506, 506]);
  });
  it('Kinder 0–5 Stufe 6, 6–13 Stufe 5, 14–17 Stufe 4, volljaehrig unter 25 Stufe 3', () => {
    expect(['k5', 'k6', 'k13', 'k14', 'k17', 'k18'].map(stufe)).toEqual([
      357, 390, 390, 471, 471, 451,
    ]);
  });
  it('Alleinstehende Stufe 1 (563 Euro)', () => {
    const allein = haushalt([person('p1')], { kalt: 400, neben: 50, heiz: 0 });
    expect(regelbedarfCent(allein.mitglieder[0]!, allein, k.regelbedarf)).toBe(56300);
  });
});

describe('§ 21 Abs. 3 SGB II — Mehrbedarf Alleinerziehende (Maximum, keine Summe)', () => {
  const ma = k.buergergeld.mehrbedarf.alleinerziehend;
  it('ein Kind unter 7 -> 36 %', () => expect(mehrbedarfAlleinerziehendSatz([4], ma)).toBe(0.36));
  it('ein Kind von 10 -> 12 %', () => expect(mehrbedarfAlleinerziehendSatz([10], ma)).toBe(0.12));
  it('zwei Kinder unter 16 -> 36 %', () =>
    expect(mehrbedarfAlleinerziehendSatz([10, 12], ma)).toBe(0.36));
  it('vier Kinder -> 48 % (12-%-Regel ist hoeher)', () =>
    expect(mehrbedarfAlleinerziehendSatz([3, 8, 12, 17], ma)).toBeCloseTo(0.48, 10));
  it('sechs Kinder -> gedeckelt bei 60 %', () =>
    expect(mehrbedarfAlleinerziehendSatz([1, 3, 5, 8, 12, 17], ma)).toBe(0.6));
});

describe('§ 12 Abs. 2 SGB II n.F. — Vermoegensfreibetrag', () => {
  it('Paar 28 und 45 Jahre: 5.000 + 12.500 Euro', () => {
    const h = haushalt(
      [
        person('p1', { geburtsdatum: '1997-06-01' }),
        person('p2', {
          geburtsdatum: '1980-06-01',
          istHauptantragsteller: false,
          istPartnerDesHauptantragstellers: true,
        }),
      ],
      { kalt: 600, neben: 100, heiz: 50 },
    );
    expect(vermoegensfreibetragCent(h, k.buergergeld)).toBe(1_750_000);
  });

  it('der hoehere Freibetrag gilt ab Beginn des Geburtstagsmonats (Abs. 2 Satz 2)', () => {
    // 30. Geburtstag am 20.03.2026, Stichtag 15.03.2026: schon 10.000 Euro
    const h = haushalt([person('p1', { geburtsdatum: '1996-03-20' })], {
      kalt: 400,
      neben: 50,
      heiz: 0,
    });
    expect(vermoegensfreibetragCent(h, k.buergergeld)).toBe(1_000_000);
  });

  it('ab 40 Jahren 12.500, ab 50 Jahren 20.000 Euro ("ab dem 41./51. Lebensjahr")', () => {
    const mit = (geburtsdatum: string) =>
      vermoegensfreibetragCent(
        haushalt([person('p1', { geburtsdatum })], { kalt: 400, neben: 50, heiz: 0 }),
        k.buergergeld,
      );
    expect(mit('1986-01-01')).toBe(1_250_000); // 40
    expect(mit('1976-01-01')).toBe(2_000_000); // 50
  });
});

describe('§ 7a SGB II — Regelaltersgrenze nach Geburtsjahr', () => {
  const rag = k.regelaltersgrenze;
  it('Jahrgang 1960 (66 J + 4 M): Januar 1960 geboren -> Grenze im Mai 2026', () => {
    expect(liegtUnterRegelaltersgrenze('1960-01-10', '2026-05-31', rag)).toBe(true);
    expect(liegtUnterRegelaltersgrenze('1960-01-10', '2026-06-01', rag)).toBe(false);
  });
  it('Jahrgang 1964: 67 Jahre', () => {
    // Geburt am 2.: am 1. waere das Lebensjahr schon im Vormonat vollendet (§ 188 Abs. 2 BGB,
    // geprueft in grundsicherung.rules.test.ts)
    expect(liegtUnterRegelaltersgrenze('1964-07-02', '2031-07-31', rag)).toBe(true);
    expect(liegtUnterRegelaltersgrenze('1964-07-02', '2031-08-01', rag)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Ganze Haushalte
// ---------------------------------------------------------------------------

describe('Neue Grundsicherung — ganze Haushalte (buergergeld.md 3)', () => {
  it('alleinstehend, ohne Einkommen: Bedarf 563 + 450 = 1.013 Euro, Spanne 860–1.170 Euro', () => {
    const h = haushalt([person('p1')], { kalt: 350, neben: 60, heiz: 40 });
    const { berechnung } = berechne(h);
    expect(berechnung.bedarfCent).toBe(101300);
    expect(berechnung.anrechenbaresEinkommenCent).toBe(0);
    expect(berechnung.betragCent).toBe(101300);

    // SPEC.md 6.5.2: delta = max(30, 15 % × 1.013 = 151,95); 861,05 -> 860, 1.164,95 -> 1.170
    const ergebnis = bericht(h);
    expect(ergebnis.eligible).toBe('ja');
    expect(ergebnis.betragSpanne).toEqual({ vonCent: 86000, bisCent: 117000 });
    expect(ergebnis.geschaetzterBetragCent).toBeUndefined();
  });

  it('alleinstehend, angestellt 1.400 brutto / 1.100 netto, 750 Euro warm -> 561 Euro', () => {
    /*
     * Von Hand:
     *   Bedarf          = 563 (Stufe 1) + 750 (Warmmiete in voller Hoehe) = 1.313,00
     *   Freibetrag      = 100 + 20 % × 420 + 30 % × 480 + 10 % × 200
     *                   = 100 + 84 + 144 + 20 = 348,00 (am Brutto, § 11b)
     *   anrechenbar     = 1.100 netto − 348 = 752,00
     *   Bedarfsluecke   = 1.313 − 752 = 561,00
     *   Spanne          = 561 ± max(30; 84,15) -> 476,85..645,15 -> 470–650
     */
    const h = haushalt([person('p1', angestellt(1400, 1100))], {
      kalt: 600,
      neben: 80,
      heiz: 70,
    });
    const { berechnung } = berechne(h);
    expect(berechnung.bedarfCent).toBe(131300);
    expect(berechnung.anrechenbaresEinkommenCent).toBe(75200);
    expect(berechnung.bedarfslueckeCent).toBe(56100);
    expect(berechnung.betragCent).toBe(56100);
    expect(bericht(h).betragSpanne).toEqual({ vonCent: 47000, bisCent: 65000 });
  });

  it('alleinerziehend mit Kind (4), ohne Einkommen: Mehrbedarf 36 %, Kindergeld voll angerechnet', () => {
    /*
     * Bedarf = 563 + 36 % × 563 (202,68) + 357 + 700 = 1.822,68
     * Kind: Restbedarf 357 + 700/2 = 707 > 259 -> Kindergeld voll: 259
     * Luecke = 1.822,68 − 259 = 1.563,68
     */
    const h = haushalt([person('p1', { geburtsdatum: '1995-06-01' }), kind('k1', '2021-08-01')], {
      kalt: 550,
      neben: 100,
      heiz: 50,
    });
    const { berechnung } = berechne(h);
    expect(berechnung.bedarfCent).toBe(182268);
    expect(berechnung.anrechenbaresEinkommenCent).toBe(25900);
    expect(berechnung.betragCent).toBe(156368);
  });

  it('Kindergeld beim Kind nur bis zum Restbedarf, der Ueberschuss beim Elternteil (§ 11 Abs. 1 Satz 5, FW Rz. 11.40)', () => {
    /*
     * Wie oben, das Kind erhaelt 600 Euro Unterhalt:
     * Restbedarf Kind = 707 − 600 = 107 -> 107 Euro Kindergeld beim Kind
     * Ueberschuss 259 − 107 = 152 beim Elternteil; der hat kein eigenes Einkommen,
     * also mindert die 30-Euro-Pauschale den Ueberschuss: 152 − 30 = 122
     * anrechenbar = 600 + 107 + 122 = 829; Luecke = 1.822,68 − 829 = 993,68
     */
    const h = haushalt(
      [
        person('p1', { geburtsdatum: '1995-06-01' }),
        kind('k1', '2021-08-01', { unterhaltErhaltenCent: '600' }),
      ],
      { kalt: 550, neben: 100, heiz: 50 },
    );
    const { berechnung } = berechne(h);
    expect(berechnung.anrechenbaresEinkommenCent).toBe(82900);
    expect(berechnung.betragCent).toBe(99368);
  });

  it('Kindergeld-Ueberschuss bei erwerbstaetigem Elternteil voll, ohne Pauschale', () => {
    /*
     * Wie oben, Elternteil 1.000 brutto / 800 netto. Freibetrag 100 + 0,2 × 420 + 0,3 × 480
     * = 328 -> 472. Kind: 600 Unterhalt + 107 Kindergeld; Ueberschuss 152 beim Elternteil.
     * anrechenbar = 472 + 600 + 107 + 152 = 1.331
     */
    const h = haushalt(
      [
        person('p1', { geburtsdatum: '1995-06-01', ...angestellt(1000, 800) }),
        kind('k1', '2021-08-01', { unterhaltErhaltenCent: '600' }),
      ],
      { kalt: 550, neben: 100, heiz: 50 },
    );
    expect(berechne(h).berechnung.anrechenbaresEinkommenCent).toBe(133100);
  });

  describe('§ 7 Abs. 3 Nr. 4 SGB II — Kind deckt seinen Bedarf ohne Kindergeld selbst (Recherche Q1-NB)', () => {
    /** Alleinerziehend ohne Einkommen, Kind 4, 700 Euro warm: Bedarf des Kindes 357 + 350 = 707 */
    const mitUnterhalt = (euro: string) =>
      berechne(
        haushalt(
          [
            person('p1', { geburtsdatum: '1995-06-01' }),
            kind('k1', '2021-08-01', { unterhaltErhaltenCent: euro }),
          ],
          { kalt: 550, neben: 100, heiz: 50 },
        ),
      ).berechnung;

    it('Unterhalt genau 707 Euro: Kind nicht in der BG, ganzes Kindergeld beim Elternteil', () => {
      /*
       * Bedarf ohne Kind: 563 + 202,68 (Mehrbedarf 36 %, das Kind lebt weiter im Haushalt)
       * + 700 − 350 (Kopfteil des Kindes) = 1.115,68
       * Einkommen: Kindergeld 259 an den Elternteil − 30 Pauschale (ohne eigenes Einkommen)
       * = 229; Luecke 1.115,68 − 229 = 886,68
       */
      const r = mitUnterhalt('707');
      expect(r.bedarfCent).toBe(111568);
      expect(r.anrechenbaresEinkommenCent).toBe(22900);
      expect(r.betragCent).toBe(88668);
    });

    it('Unterhalt 706,99 Euro: Kind bleibt in der BG, Kindergeld bis zum Restbedarf', () => {
      /*
       * Bedarf 1.822,68 wie oben. Restbedarf Kind 707 − 706,99 = 0,01 -> 0,01 Kindergeld beim
       * Kind; Ueberschuss 258,99 − 30 = 228,99 beim Elternteil.
       * Einkommen 706,99 + 0,01 + 228,99 = 935,99; Luecke 1.822,68 − 935,99 = 886,69
       */
      const r = mitUnterhalt('706.99');
      expect(r.bedarfCent).toBe(182268);
      expect(r.anrechenbaresEinkommenCent).toBe(93599);
      expect(r.betragCent).toBe(88669);
    });

    it('Unterhalt 800 Euro: der Ueberschuss von 93 Euro senkt die Luecke der Eltern nicht', () => {
      /*
       * Wie bei 707 Euro: Luecke 886,68. Vorher zaehlte der Unterhalt in der BG-Summe:
       * 1.822,68 − (800 + 229) = 793,68 — 93 Euro zu wenig.
       */
      const r = mitUnterhalt('800');
      expect(r.bedarfCent).toBe(111568);
      expect(r.betragCent).toBe(88668);
    });
  });

  describe('§ 11b Abs. 1 Satz 1 Nr. 7 SGB II — gezahlter Unterhalt (Recherche Q3b)', () => {
    /** Allein, 1.500 brutto / 1.200 netto, 450 Euro warm; zahlt 400 Euro fuer ein Kind */
    const zahlt = (festgelegt: boolean, nettoEuro = 1200) =>
      berechne(
        haushalt(
          [
            person('p1', {
              ...angestellt(1500, nettoEuro),
              unterhaltGezahlt: { betragMonatlichCent: '400', empfaenger: 'kind', festgelegt },
            }),
          ],
          { kalt: 350, neben: 60, heiz: 40 },
        ),
      ).berechnung;

    it('mit Titel: 400 Euro vom Einkommen der zahlenden Person', () => {
      /*
       * Freibetrag 100 + 0,2 × 420 + 0,3 × 480 + 0,1 × 200 = 348 (ohne minderjaehriges Kind
       * im Haushalt bis 1.200); 1.200 − 348 − 400 = 452
       */
      expect(zahlt(true).anrechenbaresEinkommenCent).toBe(45200);
    });

    it('ohne Titel: kein Abzug', () => {
      // 1.200 − 348 = 852
      expect(zahlt(false).anrechenbaresEinkommenCent).toBe(85200);
    });

    it('nie unter 0: 600 netto − 348 = 252 < 400 -> 0', () => {
      expect(zahlt(true, 600).anrechenbaresEinkommenCent).toBe(0);
    });
  });

  it('Paar mit zwei Kindern (10, 15), ein Einkommen 2.000 brutto / 1.500 netto -> 1.233 Euro', () => {
    /*
     * Bedarf     = 2 × 506 + 390 + 471 + 1.000 = 2.873
     * Freibetrag = 378 (minderjaehriges Kind: 10 % bis 1.500)
     * Erwerb     = 1.500 − 378 = 1.122
     * Kindergeld = 259 + 259 (Restbedarf 640 bzw. 721 je Kind, beide > 259)
     * Luecke     = 2.873 − 1.640 = 1.233
     */
    const h = haushalt(
      [
        person('p1', { geburtsdatum: '1985-06-01', ...angestellt(2000, 1500) }),
        person('p2', {
          geburtsdatum: '1987-06-01',
          istHauptantragsteller: false,
          istPartnerDesHauptantragstellers: true,
        }),
        kind('k1', '2015-06-01'),
        kind('k2', '2010-06-01'),
      ],
      { kalt: 800, neben: 120, heiz: 80 },
    );
    const { berechnung } = berechne(h);
    expect(berechnung.bedarfCent).toBe(287300);
    expect(berechnung.anrechenbaresEinkommenCent).toBe(164000);
    expect(berechnung.betragCent).toBe(123300);
  });

  it('Schwangerschaft: Mehrbedarf 17 % des Regelbedarfs (§ 21 Abs. 2)', () => {
    // 563 + 95,71 + 450 = 1.108,71
    const h = haushalt([person('p1', { geburtsdatum: '2000-06-01' })], {
      kalt: 350,
      neben: 60,
      heiz: 40,
    });
    expect(berechne(h, { werdendeMutterIds: ['p1'] }).berechnung.bedarfCent).toBe(110871);
  });
});

describe('Neue Grundsicherung — Voraussetzungen und Status', () => {
  const allein = (ueberschreibung: Partial<PersonWire> = {}, stichtag = STICHTAG) =>
    haushalt([person('p1', ueberschreibung)], { kalt: 350, neben: 60, heiz: 40 }, stichtag);

  describe('§ 6 Abs. 1 Nr. 1 GrusiGV — 30 Euro Versicherungspauschale', () => {
    const eingerechnet = (ueberschreibung: Partial<PersonWire>) =>
      berechne(allein(ueberschreibung)).berechnung.anrechenbaresEinkommenCent;

    it('ohne Erwerb: 500 sonstige - 30 = 470 Euro', () => {
      expect(eingerechnet({ einkommen: einkommen(500, 500, 'sonstige') })).toBe(47000);
    });

    it('mit Erwerb steckt sie im Grundfreibetrag: 500 - (100 + 0,2 x 400) = 320 Euro', () => {
      expect(eingerechnet(angestellt(500, 500))).toBe(32000);
    });

    it('nur vom eigenen Einkommen: 20 sonstige -> 0, nicht -10', () => {
      expect(eingerechnet({ einkommen: einkommen(20, 20, 'sonstige') })).toBe(0);
    });
  });

  it('Vermoegen genau auf dem Freibetrag ist noch kein Ausschluss ("uebersteigt")', () => {
    expect(bericht(allein({ vermoegenCent: '10000' })).eligible).toBe('ja');
  });

  it('Vermoegen einen Cent ueber dem Freibetrag -> nein, mit Begruendung', () => {
    const ergebnis = bericht(allein({ vermoegenCent: '10000.01' }));
    expect(ergebnis.eligible).toBe('nein');
    expect(ergebnis.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/10\.000 Euro/);
    expect(ergebnis.betragSpanne).toBeUndefined();
  });

  it('nicht erwerbsfaehig -> nein', () => {
    const ergebnis = bericht(allein(), { kannMindestens3StundenTaeglichArbeiten: false });
    expect(ergebnis.eligible).toBe('nein');
  });

  it('ohne Antwort zur Erwerbsfaehigkeit gilt der Regelfall: erwerbsfaehig', () => {
    expect(berechne(allein()).berechnung.voraussetzungenErfuellt).toBe(true);
  });

  it('ueber der Regelaltersgrenze -> nein', () => {
    expect(bericht(allein({ geburtsdatum: '1956-01-01' })).eligible).toBe('nein');
  });

  it('Jahrgang 1960 hat im Maerz 2026 die Grenze noch nicht erreicht', () => {
    expect(
      berechne(allein({ geburtsdatum: '1960-01-10' })).berechnung.voraussetzungenErfuellt,
    ).toBe(true);
  });

  it('Selbststaendige -> nicht_pruefbar mit der Datenluecke aus buergergeld.md 6', () => {
    const ergebnis = bericht(
      allein({
        erwerbsstatusPrimaer: 'selbststaendig',
        isSelfEmployed: true,
        isUnemployed: false,
        einkommen: einkommen(1500, 1500),
      }),
    );
    expect(ergebnis.eligible).toBe('nicht_pruefbar');
    expect(ergebnis.datenluecken).toEqual([DATENLUECKE_SELBSTSTAENDIG]);
    expect(ergebnis.betragSpanne).toBeUndefined();
  });

  it('knapp verfehlt (27 Euro ueber dem Bedarf) -> vielleicht, ohne Betrag', () => {
    // Bedarf 1.013, Einkommen 1.070 (sonstige, kein § 11b) - 30 Pauschale = 1.040:
    // Abstand 27 < max(50; 50,65)
    const ergebnis = bericht(allein({ einkommen: einkommen(1070, 1070, 'sonstige') }));
    expect(ergebnis.eligible).toBe('vielleicht');
    expect(ergebnis.geschaetzterBetragCent).toBeUndefined();
    expect(ergebnis.betragSpanne).toBeUndefined();
  });

  it('deutlich verfehlt (87 Euro ueber dem Bedarf) -> nein', () => {
    // 1.130 - 30 Pauschale = 1.100; 1.100 - 1.013 = 87
    expect(bericht(allein({ einkommen: einkommen(1130, 1130, 'sonstige') })).eligible).toBe('nein');
  });

  it('Spanne erreicht die Null -> vielleicht statt ja (SPEC.md 6.5.2, Regel 3)', () => {
    // 1.023 - 30 Pauschale = 993; Luecke 1.013 - 993 = 20 Euro: 20 ± 30 -> 0–50
    const ergebnis = bericht(allein({ einkommen: einkommen(1023, 1023, 'sonstige') }));
    expect(ergebnis.eligible).toBe('vielleicht');
    expect(ergebnis.betragSpanne).toEqual({ vonCent: 0, bisCent: 5000 });
  });
});
