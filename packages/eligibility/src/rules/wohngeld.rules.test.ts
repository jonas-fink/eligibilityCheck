import { describe, expect, it } from 'vitest';
import {
  HaushaltEingabeSchema,
  leiteHaushaltAb,
  type Haushalt,
  type Haushaltsmitglied,
  type Unterhaltszahlung,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';
import {
  jahreseinkommenCent,
  unterhaltsabzugJahrCent,
  wohngeldModul,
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

  it('Sonderzahlungen zaehlen im Jahr voll (§ 15 Abs. 3 WoGG), ein Pauschbetrag fuer beides', () => {
    // 1.800 × 12 + 13. Gehalt 1.800 − 1.230 = 22.170
    const m = { ...mitglied('angestellt', 1800), sonderzahlungenJahrCent: 180000 };
    expect(euro(jahreseinkommenCent(m, pauschbetrag))).toBe(22_170);
    // 50 × 12 + 900 − 1.230 = 270: Der Pauschbetrag ist auf Lohn samt Sonderzahlung gedeckelt
    const klein = { ...mitglied('ausbildung', 50), sonderzahlungenJahrCent: 90000 };
    expect(euro(jahreseinkommenCent(klein, pauschbetrag))).toBe(270);
  });

  it('macht kleine Einkuenfte nicht negativ (§ 9a Satz 2 EStG)', () => {
    expect(jahreseinkommenCent(mitglied('ausbildung', 50), pauschbetrag)).toBe(0);
  });
});

describe('§ 18 WoGG — gezahlter Unterhalt (offene-rechtsfragen-recherche-2026-12.md Q3a)', () => {
  const zahler = (...zahlungen: Unterhaltszahlung[]) =>
    ({ mitglieder: zahlungen.map((unterhaltGezahlt) => ({ unterhaltGezahlt })) }) as Haushalt;
  const z = (
    euroMonat: number,
    empfaenger: Unterhaltszahlung['empfaenger'],
    festgelegt: boolean,
  ): Unterhaltszahlung => ({ betragMonatlichCent: euroMonat * 100, empfaenger, festgelegt });

  it('Kind mit Jugendamtsurkunde, 400 Euro gezahlt: 4.800 Euro, ueber dem Deckel (Satz 2)', () => {
    expect(euro(unterhaltsabzugJahrCent(zahler(z(400, 'kind', true)), k.wohngeld))).toBe(4_800);
  });

  it('dasselbe ohne Titel: gedeckelt auf 3.000 Euro (Satz 1 Nr. 4)', () => {
    expect(euro(unterhaltsabzugJahrCent(zahler(z(400, 'kind', false)), k.wohngeld))).toBe(3_000);
  });

  it('frueherer Ehegatte ohne Titel, 600 Euro im Monat: Deckel 6.000 Euro (Nr. 3)', () => {
    expect(euro(unterhaltsabzugJahrCent(zahler(z(600, 'exPartner', false)), k.wohngeld))).toBe(
      6_000,
    );
  });

  it('sonstige Person ohne Titel unter dem Deckel: die tatsaechliche Zahlung', () => {
    // 200 Euro × 12 = 2.400 < 3.000
    expect(euro(unterhaltsabzugJahrCent(zahler(z(200, 'andere', false)), k.wohngeld))).toBe(2_400);
  });

  it('je Zahler einzeln gedeckelt und summiert; ohne Zahlung 0', () => {
    // 3.000 (Kind, gedeckelt) + 6.000 (Ex, gedeckelt) = 9.000
    expect(
      euro(
        unterhaltsabzugJahrCent(
          zahler(z(400, 'kind', false), z(700, 'exPartner', false)),
          k.wohngeld,
        ),
      ),
    ).toBe(9_000);
    expect(unterhaltsabzugJahrCent({ mitglieder: [{}] } as Haushalt, k.wohngeld)).toBe(0);
  });

  it('die Deckel gelten 2027 unveraendert (BT-Drs. 21/9694 aendert § 18 nicht)', () => {
    expect(ladeKonstanten('2027-01').wohngeld.unterhaltsabzugHoechstensJahrCent).toEqual(
      k.wohngeld.unterhaltsabzugHoechstensJahrCent,
    );
  });

  it('im Modul: Y sinkt um ein Zwoelftel des Abzugs (§ 13 Abs. 1 WoGG)', () => {
    /*
     * Allein, angestellt 2.000 brutto, Mietstufe IV, 600 Euro kalt.
     * § 14: 24.000 − 1.230 = 22.770; § 16 30 %: 15.939 Euro im Jahr -> Y = 1.328,25.
     * Mit Titel, 400 Euro: 15.939 − 4.800 = 11.139 -> Y = 928,25.
     * Ohne Titel: 15.939 − 3.000 = 12.939 -> Y = 1.078,25.
     */
    const y = (unterhaltGezahlt?: { betragMonatlichCent: string; festgelegt: boolean }) =>
      wohngeldModul.berechne({
        haushalt: leiteHaushaltAb(
          HaushaltEingabeSchema.parse({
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
                  bruttoMonatlichCent: '2000',
                  nettoMonatlichCent: '1400',
                  arten: {
                    erwerbstaetigkeitCent: '2000',
                    renteCent: '0',
                    kapitalertraegeCent: '0',
                    sonstigeCent: '0',
                  },
                },
                vermoegenCent: '0',
                ...(unterhaltGezahlt
                  ? { unterhaltGezahlt: { ...unterhaltGezahlt, empfaenger: 'kind' } }
                  : {}),
              },
            ],
            wohnsituation: {
              plz: '24113',
              wohnort: 'Kiel',
              bundesland: 'SH',
              wohnverhaeltnis: 'miete',
              kaltmieteCent: '600',
              nebenkostenCent: '0',
              heizkostenCent: '0',
              wohnflaecheQm: 50,
            },
          }),
        ),
        konstanten: k,
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        systemSpecificAnswers: { wohngeld: { mietstufe: 4 } },
      }).berechnung.anrechenbaresEinkommenCent;

    expect(y()).toBe(132825);
    expect(y({ betragMonatlichCent: '400', festgelegt: true })).toBe(92825);
    expect(y({ betragMonatlichCent: '400', festgelegt: false })).toBe(107825);
  });
});
