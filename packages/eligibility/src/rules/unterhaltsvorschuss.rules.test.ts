import { describe, expect, it } from 'vitest';
import {
  HaushaltEingabeSchema,
  leiteHaushaltAb,
  type Haushalt,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import { ladeKonstanten, type Konstanten } from '../constants/index.js';
import { toResult } from '../ergebnis.js';
import type { NeueGrundsicherungFuerUvg } from '../modul.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';
import {
  ANTWORT_PARTNER_OHNE_AUSSCHLUSS,
  rundeUvgCent,
  unterhaltsvorschussModul,
} from './unterhaltsvorschuss.rules.js';

const k = ladeKonstanten('2026-01');
const k2027 = ladeKonstanten('2027-01');
/** 2027, falls das Einkommensteuerreformgesetz 2027 verkuendet wird (Vorbehalt in 2027-01.ts) */
const k2027EStRefG: Konstanten = {
  ...k2027,
  kindergeldMonatlichCent: 26700,
  arbeitnehmerPauschbetragJahrCent: 143000,
};
/** Recherche, Testvektoren: Rechtsstand 2026, Pruefungsmonat September 2026 */
const STICHTAG = '2026-09-01';

/*
 * Testvektoren aus docs/module-specs/unterhaltsvorschuss-recherche-2026-12.md. Jeder
 * Erwartungswert ist von Hand mit den Werten aus constants/2026-01.ts und 2027-01.ts
 * nachgerechnet (Mindestunterhalt 486/558/653 bzw. 497/571/669, Kindergeld 259,
 * Regelbedarf Kind 14–17 471 Euro); die Rechnung steht jeweils im Kommentar.
 * Gemeinsame Annahmen der Recherche: Elternteil ledig, kein Partner, Kind ohne Einkommen.
 */

type PersonWire = HaushaltWire['mitglieder'][number];

function einkommen(bruttoEuro: number | string, nettoEuro: number | string = bruttoEuro) {
  return {
    bruttoMonatlichCent: String(bruttoEuro),
    nettoMonatlichCent: String(nettoEuro),
    arten: {
      erwerbstaetigkeitCent: String(bruttoEuro),
      renteCent: '0',
      kapitalertraegeCent: '0',
      sonstigeCent: '0',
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
    erwerbsstatusPrimaer: 'angestellt',
    isEmployed: true,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: einkommen(0),
    vermoegenCent: '0',
    ...ueberschreibung,
  };
}

const elternteil = (bruttoEuro: number | string) =>
  person('p1', { einkommen: einkommen(bruttoEuro) });

function kind(id: string, geburtsdatum: string, ueberschreibung: Partial<PersonWire> = {}) {
  return person(id, {
    geburtsdatum,
    istKind: true,
    erwerbsstatusPrimaer: 'schulisch',
    isEmployed: false,
    kindergeldWirdBezogen: true,
    ...ueberschreibung,
  });
}

function haushalt(mitglieder: PersonWire[], warmEuro = 700, stichtag = STICHTAG): Haushalt {
  return leiteHaushaltAb(
    HaushaltEingabeSchema.parse({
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
        wohnflaecheQm: 60,
      },
    }),
  );
}

function berechne(
  h: Haushalt,
  konstanten = k,
  optionen: { antworten?: Record<string, unknown>; ng?: NeueGrundsicherungFuerUvg } = {},
) {
  return unterhaltsvorschussModul.berechne({
    haushalt: h,
    konstanten,
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    systemSpecificAnswers: { unterhaltsvorschuss: optionen.antworten ?? {} },
    ...(optionen.ng ? { neueGrundsicherungFuerUvg: optionen.ng } : {}),
  });
}

const status = (h: Haushalt, konstanten = k, optionen = {}) =>
  toResult(unterhaltsvorschussModul, berechne(h, konstanten, optionen), konstanten.version)
    .eligible;

// ---------------------------------------------------------------------------

describe('Testvektoren (unterhaltsvorschuss-recherche-2026-12.md)', () => {
  describe('TV 1 — Kind 4 Jahre, kein Unterhalt', () => {
    it('2026: 486 − 259 = 227 Euro', () => {
      // alterEnde 4 -> Stufe 1: 48600 − 25900 = 22700; unter 12, kein Abzug, glatte Euro
      const a = berechne(haushalt([elternteil(0), kind('k1', '2022-03-01')]));
      expect(a.berechnung.voraussetzungenErfuellt).toBe(true);
      expect(a.berechnung.betragCent).toBe(22700);
      expect(a.berechnung.teilbetraege).toEqual([
        expect.objectContaining({ personId: 'k1', betragCent: 22700 }),
      ]);
      expect(a.zugangHaengtAnNeuerGrundsicherung).toBeUndefined();
    });

    it('2027 mit Kindergeld 259 (Set wie verkuendet): 497 − 259 = 238 Euro', () => {
      // Stichtag 01.09.2027, Kind 5 -> Stufe 1: 49700 − 25900 = 23800
      const h = haushalt([elternteil(0), kind('k1', '2022-03-01')], 700, '2027-09-01');
      expect(berechne(h, k2027).berechnung.betragCent).toBe(23800);
    });

    it('2027 mit Kindergeld 267 (EStRefG verkuendet): 497 − 267 = 230 Euro', () => {
      // 49700 − 26700 = 23000 — der Zahlbetrag folgt dem Kindergeld-Vorbehalt von selbst
      const h = haushalt([elternteil(0), kind('k1', '2022-03-01')], 700, '2027-09-01');
      expect(berechne(h, k2027EStRefG).berechnung.betragCent).toBe(23000);
    });

    it('TV 1b — sechster Geburtstag am 20.09.: schon im September Stufe 2 (299 Euro)', () => {
      // alterStichtag 5, alterEnde (30.09.) 6 -> Stufe 2: 55800 − 25900 = 29900 (§ 1612a Abs. 3 BGB)
      const a = berechne(haushalt([elternteil(0), kind('k1', '2020-09-20')]));
      expect(a.berechnung.betragCent).toBe(29900);
    });
  });

  describe('TV 2 — Kind 14 Jahre, Elternteil über/unter 600 Euro', () => {
    const kind14 = kind('k1', '2012-03-01');

    it('a — Elternteil 650 Euro brutto: Alternative C, 394 Euro', () => {
      // 65300 − 25900 = 39400; 65000 >= 60000 -> Zugang ja
      const a = berechne(haushalt([elternteil(650), kind14]));
      expect(a.berechnung.betragCent).toBe(39400);
      expect(a.berechnung.voraussetzungenErfuellt).toBe(true);
      expect(a.zugangHaengtAnNeuerGrundsicherung).toBeUndefined();
    });

    it('b — 550 Euro, 700 Euro warm: weder C noch B1, Zugang haengt an der NG', () => {
      /*
       * C: 55000 < 60000. B1: Bedarf Kind 47100 + 70000/2 = 82100;
       * UVG 39400 + Kindergeld 25900 = 65300 < 82100 -> 'abhaengigVonNG'.
       * Ohne NG-Ergebnis (erster Lauf) vorlaeufig mit 39400 gerechnet.
       */
      const h = haushalt([elternteil(550), kind14]);
      const vorlaeufig = berechne(h);
      expect(vorlaeufig.zugangHaengtAnNeuerGrundsicherung).toBe(true);
      expect(vorlaeufig.berechnung.betragCent).toBe(39400);

      const mitNg = berechne(h, k, { ng: 'anspruch' });
      expect(mitNg.berechnung.betragCent).toBe(0);
      expect(mitNg.berechnung.voraussetzungenErfuellt).toBe(false);
      expect(mitNg.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/Jobcenter/);
      expect(status(h, k, { ng: 'anspruch' })).toBe('nein');

      // Alternative A: Das Kind bekommt keine NG
      expect(berechne(h, k, { ng: 'keinAnspruch' }).berechnung.betragCent).toBe(39400);
      expect(status(h, k, { ng: 'keinAnspruch' })).toBe('ja');

      // NG im Grenzbereich: nicht entscheidbar -> 'vielleicht' mit Betrag (Recherche F7, Schritt 4)
      expect(status(h, k, { ng: 'unklar' })).toBe('vielleicht');
      expect(berechne(h, k, { ng: 'unklar' }).berechnung.betragCent).toBe(39400);
    });

    it('c — wie b, aber 300 Euro warm: Alternative B1, 394 Euro', () => {
      // B1: Bedarf 47100 + 30000/2 = 62100 <= 65300 -> Zugang ja
      const a = berechne(haushalt([elternteil(550), kind14], 300));
      expect(a.berechnung.betragCent).toBe(39400);
      expect(a.berechnung.voraussetzungenErfuellt).toBe(true);
      expect(a.zugangHaengtAnNeuerGrundsicherung).toBeUndefined();
    });
  });

  describe('TV 3 — Kind 8 Jahre, Teilunterhalt', () => {
    const mitUnterhalt = (euro: string) =>
      haushalt([elternteil(0), kind('k1', '2018-03-01', { unterhaltErhaltenCent: euro })]);

    it('Unterhalt 120,40 Euro: 178,60 -> aufgerundet 179 Euro', () => {
      // 55800 − 25900 − 12040 = 17860 -> § 9 Abs. 3: 17900
      expect(berechne(mitUnterhalt('120.40')).berechnung.betragCent).toBe(17900);
    });

    it('Unterhalt 295 Euro: 4 Euro Rest werden nicht geleistet', () => {
      // 29900 − 29500 = 400 -> aufgerundet 400 < 500 -> 0 (§ 9 Abs. 3 Satz 3)
      const a = berechne(mitUnterhalt('295'));
      expect(a.berechnung.betragCent).toBe(0);
      expect(a.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/weniger als 5 Euro/);
      expect(status(mitUnterhalt('295'))).toBe('nein');
    });

    it('Unterhalt 300 Euro: kein Anspruch, der Unterhalt deckt den UVG', () => {
      // 30000 >= 29900 -> § 1 Abs. 1 Nr. 3 nicht erfuellt
      const a = berechne(mitUnterhalt('300'));
      expect(a.berechnung.betragCent).toBe(0);
      expect(a.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/deckt/);
    });
  });

  describe('TV 4 — Kind 16 Jahre, Auszubildende, 800 Euro Auszahlungsbetrag', () => {
    // brutto 1.000, netto (Auszahlungsbetrag) 800; Elternteil 1.800 brutto -> Alternative C
    const azubi = (geburtsdatum: string) =>
      kind('k1', geburtsdatum, {
        erwerbsstatusPrimaer: 'ausbildung',
        einkommen: einkommen(1000, 800),
      });

    it('2026: 96 Euro', () => {
      /*
       * basis 65300 − 25900 = 39400; arbeit 80000 − 123000/12 (10250) = 69750;
       * − 10000 Ausbildungspauschale = 59750; Haelfte 29875; 39400 − 29875 = 9525 -> 9600
       */
      expect(
        berechne(haushalt([elternteil(1800), azubi('2010-03-01')])).berechnung.betragCent,
      ).toBe(9600);
    });

    it('2027, EStRefG verkuendet (KG 267, Pauschbetrag 1.430): 112 Euro', () => {
      /*
       * Stichtag 01.09.2027, Kind 17. 66900 − 26700 = 40200;
       * 80000 − 143000/12 (11916,67) − 10000 = 58083,33; Haelfte 29041,67;
       * 40200 − 29041,67 = 11158,33 -> 11200
       */
      const h = haushalt([elternteil(1800), azubi('2010-03-01')], 700, '2027-09-01');
      expect(berechne(h, k2027EStRefG).berechnung.betragCent).toBe(11200);
    });

    it('2027, nicht verkuendet (KG 259, Pauschbetrag 1.230): 112 Euro', () => {
      // 66900 − 25900 − 29875 = 11125 -> 11200
      const h = haushalt([elternteil(1800), azubi('2010-03-01')], 700, '2027-09-01');
      expect(berechne(h, k2027).berechnung.betragCent).toBe(11200);
    });

    it('dasselbe Einkommen bei einem Schulkind mindert nicht (§ 2 Abs. 4: nur ohne Schulbesuch)', () => {
      // erwerbsstatus 'schulisch' -> kein Abzug: 39400
      const schueler = kind('k1', '2010-03-01', { einkommen: einkommen(1000, 800) });
      expect(berechne(haushalt([elternteil(1800), schueler])).berechnung.betragCent).toBe(39400);
    });
  });
});

// ---------------------------------------------------------------------------

describe('Grenzfaelle', () => {
  describe('zwoelfter Geburtstag (§ 1 Abs. 1 Nr. 1, § 1612a Abs. 3 BGB)', () => {
    it('Geburtstag am 20.09.: am Stichtag noch 11 -> ohne Zusatzvoraussetzung, aber schon Stufe 3', () => {
      // alterStichtag 11 -> Zugang ja trotz 0 Euro Einkommen; alterEnde 12 -> 65300 − 25900 = 39400
      const a = berechne(haushalt([elternteil(0), kind('k1', '2014-09-20')]));
      expect(a.berechnung.betragCent).toBe(39400);
      expect(a.berechnung.voraussetzungenErfuellt).toBe(true);
      expect(a.zugangHaengtAnNeuerGrundsicherung).toBeUndefined();
    });

    it('Geburtstag am Stichtag: 12 -> § 1 Abs. 1a gilt', () => {
      // 0 Euro Einkommen, 700 warm: B1 65300 < 82100 -> haengt an der NG
      const a = berechne(haushalt([elternteil(0), kind('k1', '2014-09-01')]));
      expect(a.zugangHaengtAnNeuerGrundsicherung).toBe(true);
    });
  });

  describe('Einkommen des Elternteils (§ 1 Abs. 1a Nr. 2: "mindestens 600 Euro")', () => {
    const mit = (euro: string) => berechne(haushalt([elternteil(euro), kind('k1', '2012-03-01')]));

    it('genau 600,00 Euro genuegen', () => {
      expect(mit('600').zugangHaengtAnNeuerGrundsicherung).toBeUndefined();
      expect(mit('600').berechnung.voraussetzungenErfuellt).toBe(true);
    });

    it('599,99 Euro genuegen nicht', () => {
      expect(mit('599.99').zugangHaengtAnNeuerGrundsicherung).toBe(true);
    });
  });

  describe('Rundung und 5-Euro-Grenze (§ 9 Abs. 3, Reihenfolge: Auslegung)', () => {
    const mitUnterhalt = (euro: string) =>
      berechne(haushalt([elternteil(0), kind('k1', '2018-03-01', { unterhaltErhaltenCent: euro })]))
        .berechnung.betragCent;

    it('Rest genau 5,00 Euro wird gezahlt', () => {
      // 29900 − 29400 = 500 -> 500 >= 500
      expect(mitUnterhalt('294')).toBe(500);
    });

    it('Rest 4,99 Euro: erst aufrunden auf 5 Euro, dann ist er nicht "unter 5 Euro"', () => {
      // 29900 − 29401 = 499 -> aufgerundet 500 -> gezahlt
      expect(mitUnterhalt('294.01')).toBe(500);
    });

    it('Rest genau 4,00 Euro wird nicht gezahlt', () => {
      // 29900 − 29500 = 400 -> 400 < 500
      expect(mitUnterhalt('295')).toBe(0);
    });

    it('Unterhalt genau in Hoehe des UVG: kein Anspruch ("mindestens in der Hoehe")', () => {
      // 29900 >= 29900
      expect(mitUnterhalt('299')).toBe(0);
    });

    it('rundet einen Gleitkommarest nicht auf den naechsten Euro', () => {
      expect(rundeUvgCent(17900.000000001, k.unterhaltsvorschuss)).toBe(17900);
      expect(rundeUvgCent(17900.01, k.unterhaltsvorschuss)).toBe(18000);
    });
  });

  describe('Partner im Haushalt (§ 1 Abs. 1 Nr. 2, Abs. 3 UVG)', () => {
    const mitPartner = () => haushalt([elternteil(0), person('p2'), kind('k1', '2022-03-01')]);

    it('ohne Antwort: kein UVG, mit Erklaerung, dass ein neuer Partner nicht schadet', () => {
      const a = berechne(mitPartner());
      expect(a.berechnung.voraussetzungenErfuellt).toBe(false);
      expect(a.berechnung.betragCent).toBe(0);
      expect(a.begruendung.nichtErfuellteKriterien[0]).toMatch(/neuer Partner/);
    });

    it('neuer Partner, weder Ehegatte noch anderer Elternteil: 227 Euro', () => {
      const a = berechne(mitPartner(), k, {
        antworten: { [ANTWORT_PARTNER_OHNE_AUSSCHLUSS]: true },
      });
      expect(a.berechnung.betragCent).toBe(22700);
    });
  });

  it('Kindergeldabzug haengt am Anspruch, nicht am Bezug (UVG-RL 2.3.2)', () => {
    const a = berechne(
      haushalt([elternteil(0), kind('k1', '2022-03-01', { kindergeldWirdBezogen: false })]),
    );
    expect(a.berechnung.betragCent).toBe(22700);
  });

  it('Waisenrente des Kindes mindert voll (§ 2 Abs. 3 Nr. 2)', () => {
    // 29900 − 10000 = 19900
    const waise = kind('k1', '2018-03-01', {
      einkommen: {
        bruttoMonatlichCent: '100',
        nettoMonatlichCent: '100',
        arten: {
          erwerbstaetigkeitCent: '0',
          renteCent: '100',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
    });
    expect(berechne(haushalt([elternteil(0), waise])).berechnung.betragCent).toBe(19900);
  });

  it('18. Geburtstag im Pruefungsmonat: anteilig bis zum Vortag', () => {
    // Geburtstag 16.09.: 15 Tage; 39400 * 15/30 = 19700
    const a = berechne(haushalt([elternteil(650), kind('k1', '2008-09-16')]));
    expect(a.berechnung.betragCent).toBe(19700);
  });

  it('mehrere Kinder: je Kind ein Teilbetrag, die Summe als Betrag', () => {
    // 22700 (4 Jahre) + 29900 (8 Jahre)
    const a = berechne(
      haushalt([elternteil(0), kind('k1', '2022-03-01'), kind('k2', '2018-03-01')]),
    );
    expect(a.berechnung.betragCent).toBe(52600);
    expect(a.berechnung.teilbetraege?.map((t) => t.betragCent)).toEqual([22700, 29900]);
  });

  it('ohne Kinder unter 18: kein Anspruch', () => {
    const a = berechne(haushalt([elternteil(0)]));
    expect(a.berechnung.voraussetzungenErfuellt).toBe(false);
    expect(a.begruendung.nichtErfuellteKriterien[0]).toMatch(/unter 18/);
  });
});
