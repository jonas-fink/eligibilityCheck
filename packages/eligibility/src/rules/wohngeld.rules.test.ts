import { describe, expect, it } from 'vitest';
import type { Haushaltsmitglied } from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import {
  jahreseinkommenCent,
  vermoegensgrenzeCent,
  berechneHoechstbetragCent,
  berechneNachAnlage3,
  bereinigtesEinkommenJahrCent,
} from './wohngeld.rules.js';

const k = ladeKonstanten('2026-01');
const euro = (cent: number) => cent / 100;

/**
 * docs/module-specs/wohngeld.md 6 — Verifikation gegen eine veroeffentlichte
 * Beispielrechnung. Der einzige Fall, der gegen eine EXTERNE Quelle geprueft ist;
 * alle uebrigen Vektoren sind Selbstkontrolle.
 */
describe('Verifikation gegen die veroeffentlichte Beispielrechnung (wohngeld.md 6)', () => {
  it('Familie Roth, 4 Personen, Mietstufe VI: 621,6601 Euro ungerundet, 622 Euro gerundet', () => {
    const ergebnis = berechneNachAnlage3(4, 99780, 177825, k.wohngeld);
    expect(ergebnis.ungerundetEuro.toFixed(4)).toBe('621.6601');
    expect(ergebnis.betragCent).toBe(62200);
  });
});

/**
 * docs/module-specs/wohngeld.md 6.1 — die Testvektoren der Modul-Spec, unveraendert
 * uebernommen (docs/konventionen.md 8: "werden uebernommen, nicht neu erfunden").
 */
describe('Testvektoren aus wohngeld.md 6.1', () => {
  const vektoren = [
    {
      n: 1,
      mietstufe: 4,
      bruttokaltmiete: 600,
      y: 1400,
      hoechstbetrag: 640.6,
      m: 600.0,
      wohngeld: 70,
    },
    {
      n: 1,
      mietstufe: 2,
      bruttokaltmiete: 450,
      y: 1100,
      hoechstbetrag: 537.6,
      m: 450.0,
      wohngeld: 137,
    },
    {
      n: 2,
      mietstufe: 4,
      bruttokaltmiete: 700,
      y: 1800,
      hoechstbetrag: 786.4,
      m: 700.0,
      wohngeld: 112,
    },
    {
      n: 3,
      mietstufe: 5,
      bruttokaltmiete: 950,
      y: 2400,
      hoechstbetrag: 1008.8,
      m: 950.0,
      wohngeld: 110,
    },
    {
      n: 4,
      mietstufe: 3,
      bruttokaltmiete: 900,
      y: 2600,
      hoechstbetrag: 998.2,
      m: 900.0,
      wohngeld: 286,
    },
    // Deckelung am Hoechstbetrag
    {
      n: 4,
      mietstufe: 6,
      bruttokaltmiete: 1300,
      y: 3000,
      hoechstbetrag: 1267.2,
      m: 1267.2,
      wohngeld: 295,
    },
    {
      n: 6,
      mietstufe: 4,
      bruttokaltmiete: 1300,
      y: 3400,
      hoechstbetrag: 1398.0,
      m: 1300.0,
      wohngeld: 438,
    },
    // kein Anspruch
    {
      n: 1,
      mietstufe: 4,
      bruttokaltmiete: 600,
      y: 2600,
      hoechstbetrag: 640.6,
      m: 600.0,
      wohngeld: 0,
    },
  ] as const;

  for (const v of vektoren) {
    it(`${v.n} Personen, Mietstufe ${v.mietstufe}, ${v.bruttokaltmiete} Euro Miete, Y ${v.y} Euro -> ${v.wohngeld} Euro`, () => {
      const hoechstbetragCent = berechneHoechstbetragCent(v.n, v.mietstufe, k.wohngeld);
      expect(euro(hoechstbetragCent)).toBeCloseTo(v.hoechstbetrag, 2);

      // § 11, § 12 WoGG: M ist die Bruttokaltmiete, gedeckelt am Hoechstbetrag
      const mCent = Math.min(v.bruttokaltmiete * 100, hoechstbetragCent);
      expect(euro(mCent)).toBeCloseTo(v.m, 2);

      const { betragCent } = berechneNachAnlage3(v.n, mCent, v.y * 100, k.wohngeld);
      expect(euro(betragCent)).toBe(v.wohngeld);
    });
  }
});

describe('Hoechstbetrag nach Anlage 1 zuzueglich der Komponenten (wohngeld.md 4.1, 4.2)', () => {
  it('rechnet die Konsistenzprobe aus 4.2 nach: 1 Person, Mietstufe I -> 490,60 Euro', () => {
    // 361 + 110,40 + 19,20 — geht laut Spec in allen 49 Zellen auf
    expect(euro(berechneHoechstbetragCent(1, 1, k.wohngeld))).toBeCloseTo(490.6, 2);
  });

  it('setzt die Komponenten-Staffelung linear fort (4.2)', () => {
    // 3 Personen: 170,20 Heizkosten / 29,60 Klima -> 521 + 199,80 = 720,80
    expect(euro(berechneHoechstbetragCent(3, 1, k.wohngeld))).toBeCloseTo(720.8, 2);
    // 6 Personen: 253,00 / 44,00 -> 776 + 297 = 1073,00
    expect(euro(berechneHoechstbetragCent(6, 1, k.wohngeld))).toBeCloseTo(1073.0, 2);
  });

  it('setzt Anlage 1 ueber sechs Mitglieder mit dem Mehrbetrag fort (4.3.1)', () => {
    // 7 Personen, Mietstufe IV: 1101 + 119 = 1220 Grundbetrag,
    // dazu 253,00 + 27,60 = 280,60 Heizkosten und 44,00 + 4,80 = 48,80 Klima
    expect(euro(berechneHoechstbetragCent(7, 4, k.wohngeld))).toBeCloseTo(1220 + 280.6 + 48.8, 2);
  });

  it('steigt mit der Mietstufe streng monoton', () => {
    for (let n = 1; n <= 8; n += 1) {
      for (let ms = 1; ms < 7; ms += 1) {
        expect(berechneHoechstbetragCent(n, ms + 1, k.wohngeld)).toBeGreaterThan(
          berechneHoechstbetragCent(n, ms, k.wohngeld),
        );
      }
    }
  });
});

describe('Anlage 3: Mindestwerte, Rechenschritte, Rundung (wohngeld.md 4.6)', () => {
  it('ersetzt ein zu kleines M durch den Mindestwert', () => {
    // 1 Person: Mindest-M ist 54 Euro. Mit M = 10 Euro muss dasselbe herauskommen.
    const mitZehn = berechneNachAnlage3(1, 1000, 39600, k.wohngeld);
    const mitMindest = berechneNachAnlage3(1, 5400, 39600, k.wohngeld);
    expect(mitZehn.betragCent).toBe(mitMindest.betragCent);
  });

  it('ersetzt ein zu kleines Y durch den Mindestwert', () => {
    // 1 Person: Mindest-Y ist 396 Euro. Ein Haushalt ohne Einkommen rechnet damit.
    const ohneEinkommen = berechneNachAnlage3(1, 60000, 0, k.wohngeld);
    const mitMindest = berechneNachAnlage3(1, 60000, 39600, k.wohngeld);
    expect(ohneEinkommen.betragCent).toBe(mitMindest.betragCent);
  });

  it('rundet ab 0,50 Euro auf und darunter ab (kaufmaennisch)', () => {
    // Der Fall, fuer den die Dezimal-Arithmetik ueberhaupt vorgeschrieben ist:
    // bei IEEE-754 kann ein Ergebnis knapp an der Grenze in den falschen Euro kippen.
    expect(berechneNachAnlage3(1, 60000, 140000, k.wohngeld).betragCent).toBe(7000); // 70,2466 -> 70
    expect(berechneNachAnlage3(1, 45000, 110000, k.wohngeld).betragCent).toBe(13700); // 137,0576 -> 137
  });

  it('liefert nie einen negativen Betrag', () => {
    const ergebnis = berechneNachAnlage3(1, 60000, 260000, k.wohngeld);
    expect(ergebnis.betragCent).toBe(0);
    expect(ergebnis.ungerundetEuro.isNegative()).toBe(true);
  });

  it('gibt einen Punktbetrag in vollen Euro aus', () => {
    for (const y of [100000, 140000, 180000, 220000]) {
      expect(berechneNachAnlage3(2, 70000, y, k.wohngeld).betragCent % 100).toBe(0);
    }
  });

  it('addiert ueber zwoelf Mitgliedern 65 Euro je Person, gedeckelt auf M (§ 19 Abs. 3)', () => {
    const zwoelf = berechneNachAnlage3(12, 200000, 300000, k.wohngeld).betragCent;
    const dreizehn = berechneNachAnlage3(13, 200000, 300000, k.wohngeld).betragCent;
    expect(dreizehn).toBe(zwoelf + 6500);

    // Deckelung: der Zuschlag darf M nicht uebersteigen
    const vieleMitglieder = berechneNachAnlage3(40, 200000, 300000, k.wohngeld).betragCent;
    expect(vieleMitglieder).toBe(200000);
  });
});

describe('Einkommensermittlung nach §§ 13 bis 18 WoGG (wohngeld.md 4.5)', () => {
  it('zieht je erwarteter Zahlungsart 10 Prozent ab, hoechstens 30 Prozent', () => {
    const jahresbrutto = 12 * 200000; // 2.000 Euro im Monat

    const ohneAbzug = bereinigtesEinkommenJahrCent(
      [
        {
          jahreseinkommenCent: jahresbrutto,
          zahltSteuern: false,
          zahltKrankenversicherung: false,
          zahltRentenversicherung: false,
        },
      ],
      0,
      k.wohngeld,
    );
    expect(ohneAbzug).toBe(jahresbrutto);

    const alleDrei = bereinigtesEinkommenJahrCent(
      [
        {
          jahreseinkommenCent: jahresbrutto,
          zahltSteuern: true,
          zahltKrankenversicherung: true,
          zahltRentenversicherung: true,
        },
      ],
      0,
      k.wohngeld,
    );
    expect(alleDrei).toBe(jahresbrutto * 0.7);

    const eineArt = bereinigtesEinkommenJahrCent(
      [
        {
          jahreseinkommenCent: jahresbrutto,
          zahltSteuern: true,
          zahltKrankenversicherung: false,
          zahltRentenversicherung: false,
        },
      ],
      0,
      k.wohngeld,
    );
    expect(eineArt).toBe(jahresbrutto * 0.9);
  });

  it('zieht die Freibetraege nach § 17 ab und faellt nicht unter null', () => {
    const mitglieder = [
      {
        jahreseinkommenCent: 1200000,
        zahltSteuern: true,
        zahltKrankenversicherung: true,
        zahltRentenversicherung: true,
      },
    ];
    // 12.000 Euro brutto, 30 Prozent Abzug -> 8.400 Euro, minus 1.320 Euro Alleinerziehende
    expect(bereinigtesEinkommenJahrCent(mitglieder, 132000, k.wohngeld)).toBe(840000 - 132000);

    // Ein Freibetrag ueber dem Einkommen fuehrt zu null, nicht ins Negative
    expect(bereinigtesEinkommenJahrCent(mitglieder, 99_000_00, k.wohngeld)).toBe(0);
  });

  it('summiert ueber alle Haushaltsmitglieder', () => {
    const summe = bereinigtesEinkommenJahrCent(
      [
        {
          jahreseinkommenCent: 1200000,
          zahltSteuern: false,
          zahltKrankenversicherung: false,
          zahltRentenversicherung: false,
        },
        {
          jahreseinkommenCent: 600000,
          zahltSteuern: false,
          zahltKrankenversicherung: false,
          zahltRentenversicherung: false,
        },
      ],
      0,
      k.wohngeld,
    );
    expect(summe).toBe(1800000);
  });
});

describe('Vermoegensgrenze nach § 21 Abs. 2 WoGG n.F.', () => {
  const grenze = ladeKonstanten('2027-01').wohngeld.vermoegensgrenze!;

  it('60.000 Euro fuer das erste, 30.000 je weiteres Mitglied, hoechstens 120.000', () => {
    expect([1, 2, 3, 4, 8].map((n) => euro(vermoegensgrenzeCent(n, grenze)))).toEqual([
      60_000, 90_000, 120_000, 120_000, 120_000,
    ]);
  });
});

describe('Jahreseinkommen nach § 14 WoGG — Arbeitnehmer-Pauschbetrag (§ 9a EStG)', () => {
  const pauschbetrag = {
    arbeitnehmerJahrCent: k.arbeitnehmerPauschbetragJahrCent, // 1.230 Euro
    renteJahrCent: k.rentenPauschbetragJahrCent, // 102 Euro
  };
  const mitglied = (
    erwerbsstatusPrimaer: Haushaltsmitglied['erwerbsstatusPrimaer'],
    monatlichEuro: number,
    isEmployed = erwerbsstatusPrimaer === 'angestellt',
    renteMonatlichEuro = erwerbsstatusPrimaer === 'rente' ? monatlichEuro : 0,
  ) =>
    ({
      erwerbsstatusPrimaer,
      isEmployed,
      einkommen: {
        bruttoMonatlichCent: monatlichEuro * 100,
        arten: {
          erwerbstaetigkeitCent: (monatlichEuro - renteMonatlichEuro) * 100,
          renteCent: renteMonatlichEuro * 100,
        },
      },
    }) as Haushaltsmitglied;

  it('zieht bei Angestellten und Auszubildenden 1.230 Euro im Jahr ab', () => {
    expect(euro(jahreseinkommenCent(mitglied('angestellt', 1400), pauschbetrag))).toBe(15_570);
    expect(euro(jahreseinkommenCent(mitglied('ausbildung', 900), pauschbetrag))).toBe(9_570);
  });

  it('auch beim Werkstudenten, weil isEmployed', () => {
    expect(euro(jahreseinkommenCent(mitglied('studium', 520, true), pauschbetrag))).toBe(5_010);
  });

  it('nicht bei Selbststaendigen', () => {
    expect(euro(jahreseinkommenCent(mitglied('selbststaendig', 1400), pauschbetrag))).toBe(16_800);
  });

  it('bei Rente 102 Euro (§ 9a Nr. 3 EStG), nicht den Arbeitnehmer-Pauschbetrag', () => {
    expect(euro(jahreseinkommenCent(mitglied('rente', 1200), pauschbetrag))).toBe(14_298);
  });

  it('Kindesunterhalt zaehlt voll, ohne Pauschbetrag (§ 14 Abs. 2 Nr. 19 WoGG)', () => {
    // Schulkind ohne eigenes Einkommen, 250 Euro Unterhalt im Monat -> 3.000 Euro im Jahr
    const kind = { ...mitglied('schulisch', 0), unterhaltErhaltenCent: 25000 } as Haushaltsmitglied;
    expect(euro(jahreseinkommenCent(kind, pauschbetrag))).toBe(3_000);
  });

  it('Rentner mit Minijob: beide Pauschbetraege, jeder auf seine Einnahme', () => {
    // 1.000 Euro Rente + 400 Euro Lohn im Monat
    const m = mitglied('rente', 1400, true, 1000);
    expect(euro(jahreseinkommenCent(m, pauschbetrag))).toBe(16_800 - 1_230 - 102);
  });

  it('eine kleine Rente wird nicht negativ', () => {
    expect(jahreseinkommenCent(mitglied('rente', 5), pauschbetrag)).toBe(0);
  });

  it('macht kleine Einkuenfte nicht negativ (§ 9a Satz 2 EStG)', () => {
    expect(jahreseinkommenCent(mitglied('ausbildung', 50), pauschbetrag)).toBe(0);
  });
});
