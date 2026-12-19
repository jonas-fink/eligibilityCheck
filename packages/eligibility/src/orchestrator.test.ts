import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BERECHNETE_SYSTEME,
  HaushaltEingabeSchema,
  SYSTEM_KEYS,
  type HaushaltEingabe,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import type { ModuleCalculation, SystemKey } from '@eligibilitycheck/shared';
import { leiteHaushaltAb } from '@eligibilitycheck/shared';
import { ladeKonstanten } from './constants/index.js';
import type { Modulausgabe } from './modul.js';
import {
  ANRECHNUNGS_RULES,
  berechneAusgaben,
  loeseVorrangAuf,
  mitAnrechnung,
  neueGrundsicherungFuerUvg,
  ordneNachAnrechnung,
  pruefe,
  reichtSpanneBisNull,
  validiereAnrechnungsRules,
  validierePrecedenceRules,
  type Ausgaben,
  type EinkommensanrechnungsRule,
  type PrecedenceRule,
} from './orchestrator.js';
import { LEERER_REFERENZDATEN_PORT, type ReferenzdatenPort } from './ports/referenzdaten.js';
import { buergergeldModul } from './rules/buergergeld.rules.js';
import { kinderzuschlagModul } from './rules/kinderzuschlag.rules.js';
import { unterhaltsvorschussModul } from './rules/unterhaltsvorschuss.rules.js';
import { wohngeldModul } from './rules/wohngeld.rules.js';

/**
 * Rohe Eingabe im Wire-Format (Euro). Abgewandelte Haushalte in den Tests werden
 * aus DIESEM Objekt gebaut und erst dann geparst — nie aus `eingabeHaushalt`,
 * sonst wandelt das Schema die schon gewandelten Cent ein zweites Mal
 * (konventionen.md 4; genau dieser Fehler steckte hier in drei Tests).
 */
const eingabeWire = {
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
        bruttoMonatlichCent: '1400',
        nettoMonatlichCent: '1100',
        arten: {
          erwerbstaetigkeitCent: '1400',
          renteCent: '0',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
      /*
       * Ueber dem Vermoegensfreibetrag der Neuen Grundsicherung (10.000 Euro mit 35
       * Jahren, § 12 SGB II), 2026 aber ohne Wohngeld-Grenze: So rechnet Wohngeld
       * hier allein, ohne von der Neuen Grundsicherung verdraengt zu werden (§ 7 WoGG).
       */
      vermoegenCent: '15000',
    },
  ],
  wohnsituation: {
    plz: '24113',
    wohnort: 'Kiel',
    bundesland: 'SH',
    wohnverhaeltnis: 'miete',
    kaltmieteCent: '600',
    nebenkostenCent: '80',
    heizkostenCent: '70',
    wohnflaecheQm: 48,
  },
} satisfies HaushaltWire;

const eingabeHaushalt: HaushaltEingabe = HaushaltEingabeSchema.parse(eingabeWire);

/** Ein Fake mit einer Handvoll Eintraege — nie gegen die echte Datenmenge testen (konventionen.md 8). */
const fakeReferenzdaten: ReferenzdatenPort = {
  agsFuerPlz: (plz) => (plz === '24113' ? ['01002000', '01058107'] : []),
  mietstufeFuerAgs: (ags) => (ags === '01002000' ? 4 : undefined),
};

describe('Orchestrator', () => {
  it('rechnet genau die Systeme, die der Wizard als verfuegbar anbietet', () => {
    // Faellt dieser Test, fehlt ein neues Modul in BERECHNETE_SYSTEME (oder umgekehrt)
    const gerechnet = SYSTEM_KEYS.filter((system) =>
      pruefe({
        haushalt: eingabeHaushalt,
        interessierendeSysteme: [system],
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        rechtsstandVersion: '2026-01',
      }).some((e) => e.system === system),
    );
    expect(gerechnet).toEqual([...BERECHNETE_SYSTEME]);
  });

  it('liefert ohne Referenzdaten ein ehrliches "nicht_pruefbar" statt einer geratenen Zahl', () => {
    const ergebnisse = pruefe({
      haushalt: eingabeHaushalt,
      interessierendeSysteme: ['wohngeld'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    });

    const wohngeld = ergebnisse.find((e) => e.system === 'wohngeld')!;
    expect(wohngeld.system).toBe('wohngeld');
    expect(wohngeld.eligible).toBe('nicht_pruefbar');
    expect(wohngeld.datenluecken).toContain('Mietstufe für diesen Wohnort nicht hinterlegt');
    expect(wohngeld.geschaetzterBetragCent).toBeUndefined();
    expect(wohngeld.rechtsstandVersion).toBe('2026-01');
  });

  it('rechnet Wohngeld, sobald der Port die Mietstufe kennt', () => {
    const ergebnisse = pruefe({
      haushalt: eingabeHaushalt,
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    });

    /*
     * Kiel, Mietstufe IV, eine Person, 680 Euro Bruttokaltmiete, 1.400 Euro
     * Bruttoeinkommen im Monat. Hoechstbetrag 640,60 Euro, also M = 640,60.
     * Angestellt -> Arbeitnehmer-Pauschbetrag (16.800 - 1.230 Euro), dann
     * 30 Prozent nach § 16: Y = 908,25 Euro. Anlage 3: 335,24 -> 335 Euro.
     */
    const wohngeld = ergebnisse[0]!;
    expect(wohngeld.eligible).toBe('ja');
    expect(wohngeld.geschaetzterBetragCent).toBe(33500);
    expect(wohngeld.datenlage).toBe('vollstaendig');
  });

  it('zieht bei Rente den Renten-Pauschbetrag ab (§ 9a Nr. 3 EStG)', () => {
    const rentner = HaushaltEingabeSchema.parse({
      ...eingabeWire,
      mitglieder: eingabeWire.mitglieder.map((m) => ({
        ...m,
        erwerbsstatusPrimaer: 'rente',
        isEmployed: false,
        isRetired: true,
        einkommen: {
          bruttoMonatlichCent: '1200',
          nettoMonatlichCent: '1080',
          arten: {
            erwerbstaetigkeitCent: '0',
            renteCent: '1200',
            kapitalertraegeCent: '0',
            sonstigeCent: '0',
          },
        },
        vermoegenCent: '15000',
      })),
    });
    const wohngeld = pruefe({
      haushalt: rentner,
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    })[0]!;
    /*
     * Von Hand: 14.400 - 102 = 14.298 Euro, § 16 bei Rente nur KV/PV (10 %):
     * Y = 1.072,35 Euro. M = 640,60 (Mietstufe IV). Anlage 3: 254,45 -> 254 Euro.
     * Ohne Pauschbetrag waeren es 251 Euro.
     */
    expect(wohngeld.geschaetzterBetragCent).toBe(25400);
  });

  describe('Vermoegensgrenze § 21 Abs. 2 WoGG n.F. (ab 2027)', () => {
    const mitVermoegen = (euro: number) =>
      HaushaltEingabeSchema.parse({
        ...eingabeWire,
        mitglieder: eingabeWire.mitglieder.map((m) => ({
          ...m,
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
          vermoegenCent: String(euro),
        })),
      });
    const wohngeldBei = (euro: number, rechtsstandVersion: string) =>
      pruefe({
        haushalt: mitVermoegen(euro),
        interessierendeSysteme: ['wohngeld'],
        systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
        referenzdaten: fakeReferenzdaten,
        rechtsstandVersion,
      })[0]!;

    it('schliesst ab 2027 ueber 60.000 Euro bei einer Person aus — mit Begruendung', () => {
      const wohngeld = wohngeldBei(60_001, '2027-01');
      expect(wohngeld.eligible).toBe('nein');
      expect(wohngeld.geschaetzterBetragCent).toBeUndefined();
      expect(wohngeld.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/60\.000 Euro/);
    });

    it('genau auf der Grenze ist noch kein erhebliches Vermoegen ("uebersteigt")', () => {
      expect(wohngeldBei(60_000, '2027-01').eligible).toBe('ja');
    });

    it('greift auch, wo die Mietstufe fehlt', () => {
      const ergebnis = pruefe({
        haushalt: mitVermoegen(200_000),
        interessierendeSysteme: ['wohngeld'],
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        rechtsstandVersion: '2027-01',
      })[0]!;
      expect(ergebnis.eligible).toBe('nein');
    });

    it('aendert 2026 nichts — dort gibt es keine feste Grenze', () => {
      expect(wohngeldBei(200_000, '2026-01').eligible).toBe('ja');
    });
  });

  it('raet nicht, wenn der Gemeindeschluessel unbekannt ist', () => {
    // wohngeld.md 4.4, Schritt 4: kein Mittelwert, keine Nachbargemeinde
    const ergebnisse = pruefe({
      haushalt: eingabeHaushalt,
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01058107' } },
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    });
    expect(ergebnisse[0]!.eligible).toBe('nicht_pruefbar');
  });

  it('wirft bei einem unbekannten Rechtsstand', () => {
    expect(() =>
      pruefe({
        haushalt: eingabeHaushalt,
        interessierendeSysteme: ['wohngeld'],
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        rechtsstandVersion: '1999-01',
      }),
    ).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Vorrang zwischen Neuer Grundsicherung und Wohngeld (docs/orchestrator.md)
// ---------------------------------------------------------------------------

describe('Vorrang im Gesamtablauf: Neue Grundsicherung und Wohngeld (§ 7 WoGG)', () => {
  const pruefeMitVermoegen = (vermoegenEuro: string) =>
    pruefe({
      haushalt: HaushaltEingabeSchema.parse({
        ...eingabeWire,
        mitglieder: eingabeWire.mitglieder.map((m) => ({
          ...m,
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
          vermoegenCent: vermoegenEuro,
        })),
        // `eingabeHaushalt` ist schon geparst (Cent); erneut geparst wuerde die
        // Miete ein zweites Mal gewandelt (konventionen.md 4) — deshalb in Euro
        wohnsituation: {
          ...eingabeWire.wohnsituation,
          kaltmieteCent: '600',
          nebenkostenCent: '80',
          heizkostenCent: '70',
        },
      }),
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    });
  const ergebnis = (alle: ReturnType<typeof pruefe>, system: SystemKey) =>
    alle.find((e) => e.system === system)!;

  it('Neue Grundsicherung greift -> Wohngeld wird nachrangig (Ausschluss)', () => {
    /*
     * Kiel, eine Person, 1.400 brutto / 1.100 netto, 750 Euro warm, kein Vermoegen.
     * Wohngeld rechnerisch 335 Euro (Test oben). Neue Grundsicherung:
     * 563 + 750 − (1.100 − 348) = 561 Euro. Die § 6a-Pruefung greift nicht
     * (335 < 561), also schliesst die NG das Wohngeld nach § 7 WoGG aus.
     */
    const alle = pruefeMitVermoegen('0');
    const ng = ergebnis(alle, 'buergergeld');
    const wohngeld = ergebnis(alle, 'wohngeld');

    expect(ng.eligible).toBe('ja');
    expect(ng.betragSpanne).toEqual({ vonCent: 47000, bisCent: 65000 });

    expect(wohngeld.eligible).toBe('nachrangig');
    expect(wohngeld.ausgeschlossenDurch).toEqual(['buergergeld']);
    expect(wohngeld.nachrangigGrund).toBe('ausschluss');
    expect(wohngeld.geschaetzterBetragCent).toBeUndefined();
    expect(wohngeld.begruendung.nichtErfuellteKriterien).toContain(
      'Weil die Unterkunftskosten bereits in der Neuen Grundsicherung enthalten sind, gibt es daneben kein Wohngeld.',
    );
  });

  it('Neue Grundsicherung greift nicht (Vermoegen ueber dem Freibetrag) -> Wohngeld unveraendert', () => {
    const alle = pruefeMitVermoegen('15000');
    expect(ergebnis(alle, 'buergergeld').eligible).toBe('nein');

    const wohngeld = ergebnis(alle, 'wohngeld');
    expect(wohngeld.eligible).toBe('ja');
    expect(wohngeld.geschaetzterBetragCent).toBe(33500);
    expect(wohngeld.ausgeschlossenDurch).toBeUndefined();
    expect(wohngeld.vorrangUnklar).toBeUndefined();
  });
});

describe('Vorrangregeln mit vorgegebenen Berechnungen (orchestrator.md 8)', () => {
  const calc = (
    system: SystemKey,
    betragEuro: number,
    weiteres: Partial<ModuleCalculation> = {},
  ): Modulausgabe => ({
    berechnung: {
      system,
      berechnungsart: 'bedarfsdeckung',
      voraussetzungenErfuellt: true,
      betragCent: betragEuro * 100,
      imGrenzbereich: false,
      datenluecken: [],
      ...(system === 'buergergeld' ? { bedarfslueckeCent: betragEuro * 100 } : {}),
      ...weiteres,
    },
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
  });
  const nach = (ausgaben: Ausgaben) => {
    loeseVorrangAuf(ausgaben);
    return ausgaben;
  };

  it('harter Ausschluss: genau ein vorrangiges System, Grund "ausschluss" (Fall 11)', () => {
    const a = nach({ buergergeld: calc('buergergeld', 500), wohngeld: calc('wohngeld', 200) });
    expect(a.wohngeld!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
    expect(a.wohngeld!.berechnung.nachrangigGrund).toBe('ausschluss');
    expect(a.wohngeld!.berechnung.betragCent).toBe(0);
    // Befund C1: die Eingangsvoraussetzungen bleiben unangetastet
    expect(a.wohngeld!.berechnung.voraussetzungenErfuellt).toBe(true);
  });

  it('NG mit Betrag, aber Voraussetzungen nicht erfuellt -> kein Ausschluss (Fall 5, Befund A6)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 500, { voraussetzungenErfuellt: false }),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.betragCent).toBe(20000);
  });

  it('Wohngeld deckt die Luecke -> NG nachrangig ("vermeidung"), Wohngeld bleibt (Faelle 1 und 6)', () => {
    // Liefe der Ausschluss zuerst, waere Wohngeld weg, bevor die Vermeidung geprueft ist
    const a = nach({ buergergeld: calc('buergergeld', 150), wohngeld: calc('wohngeld', 200) });
    expect(a.buergergeld!.berechnung.nachrangigDurch).toEqual(['wohngeld']);
    expect(a.buergergeld!.berechnung.nachrangigGrund).toBe('vermeidung');
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.betragCent).toBe(20000);
  });

  it('Gleichstand Vermeidungspaket = Luecke -> das Vermeidungspaket gewinnt (Fall 3)', () => {
    const a = nach({ buergergeld: calc('buergergeld', 200), wohngeld: calc('wohngeld', 200) });
    expect(a.buergergeld!.berechnung.nachrangigGrund).toBe('vermeidung');
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
  });

  it('KiZ und Wohngeld zusammen decken die Luecke -> beide genannt (Fall 10)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 400),
      kinderzuschlag: calc('kinderzuschlag', 250),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.buergergeld!.berechnung.nachrangigDurch).toEqual(['kinderzuschlag', 'wohngeld']);
  });

  it('nur KiZ ist berechtigt -> nur KiZ genannt (Fall 12)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 200),
      kinderzuschlag: calc('kinderzuschlag', 250),
      wohngeld: calc('wohngeld', 0, { voraussetzungenErfuellt: false }),
    });
    expect(a.buergergeld!.berechnung.nachrangigDurch).toEqual(['kinderzuschlag']);
  });

  it('Paket deckt die Luecke nicht -> KiZ nachrangig, NG bleibt, Wohngeld ausgeschlossen (Fall 2)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 800),
      kinderzuschlag: calc('kinderzuschlag', 250),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
    expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.nachrangigGrund).toBe('ausschluss');
  });

  describe('§ 6a Abs. 1a BKGG — erweiterter Zugang', () => {
    /** KiZ 250 + Wohngeld 200 = Paket 450 Euro; die NG-Luecke steuert den Fehlbetrag */
    const mitZugang = (lueckeCent: number, absetzbetraegeCent: number) =>
      nach({
        buergergeld: calc('buergergeld', 0, {
          betragCent: lueckeCent,
          bedarfslueckeCent: lueckeCent,
        }),
        kinderzuschlag: {
          ...calc('kinderzuschlag', 250),
          erweiterterZugang: {
            erwerbsAbsetzbetraegeCent: absetzbetraegeCent,
            hoechstensFehlendCent: 10000,
            mindestAbsetzbetragCent: 10000,
          },
        },
        wohngeld: calc('wohngeld', 200),
      });

    it('es fehlen genau 100 Euro und Absetzbetraege genau 100 Euro -> KiZ bleibt, NG bleibt', () => {
      const a = mitZugang(55000, 10000);
      expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toBeUndefined();
      expect(a.kinderzuschlag!.berechnung.betragCent).toBe(25000);
      expect(a.kinderzuschlag!.begruendung.erfuellteKriterien.join(' ')).toMatch(/§ 6a Abs. 1a/);
      // Die Luecke ist nicht gedeckt: Die Neue Grundsicherung wird nicht verdraengt
      expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
      // Wahlrecht: Wohngeld gehoert zum KiZ-Weg und faellt nicht unter § 7 WoGG
      expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
      expect(a.wohngeld!.berechnung.betragCent).toBe(20000);
      expect(a.wohngeld!.begruendung.erfuellteKriterien.join(' ')).toMatch(/§ 7 WoGG/);
    });

    it('es fehlen 100,01 Euro -> KiZ nachrangig', () => {
      const a = mitZugang(55001, 37800);
      expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
      expect(a.wohngeld!.berechnung.nachrangigGrund).toBe('ausschluss');
    });

    it('Absetzbetraege aus Erwerb nur 99,99 Euro -> KiZ nachrangig', () => {
      const a = mitZugang(55000, 9999);
      expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
    });

    it('ohne Angaben zum erweiterten Zugang -> KiZ nachrangig wie bisher', () => {
      const a = nach({
        buergergeld: calc('buergergeld', 500),
        kinderzuschlag: calc('kinderzuschlag', 450),
      });
      expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
    });
  });

  it('KiZ ohne eigenen Anspruch wird nicht als nachrangig ausgewiesen', () => {
    // Sonst stuende jeder Haushalt ohne Kinder mit "Kinderzuschlag: eine andere Leistung greift" da
    const a = nach({
      buergergeld: calc('buergergeld', 500),
      kinderzuschlag: calc('kinderzuschlag', 0, { voraussetzungenErfuellt: false }),
    });
    expect(a.kinderzuschlag!.berechnung.nachrangigDurch).toBeUndefined();
  });

  describe('Grundsicherung (SGB XII) und Wohngeld — § 7 Abs. 1 Nr. 5, Abs. 2 Nr. 2 WoGG', () => {
    const text = (a?: Modulausgabe) => a!.begruendung.erfuellteKriterien.join(' ');
    const mitWeiteren = { weitereMitgliederOhneAusschluss: true };

    it('Empfaenger und Partner sind der ganze Haushalt -> Wohngeld ausgeschlossen', () => {
      const a = nach({
        grundsicherung: calc('grundsicherung', 313),
        wohngeld: calc('wohngeld', 200),
      });
      expect(a.wohngeld!.berechnung).toMatchObject({
        nachrangigDurch: ['grundsicherung'],
        nachrangigGrund: 'ausschluss',
      });
    });

    it('weitere Mitglieder -> keine Absage, aber auch kein sicherer Betrag', () => {
      const a = nach({
        grundsicherung: { ...calc('grundsicherung', 659), ...mitWeiteren },
        wohngeld: calc('wohngeld', 442),
      });
      expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
      expect(a.wohngeld!.berechnung).toMatchObject({
        voraussetzungenErfuellt: false,
        imGrenzbereich: true,
        betragCent: 44200,
      });
      expect(text(a.wohngeld)).toMatch(/für den ganzen Haushalt gerechnet/);
    });

    it('weitere Mitglieder: unsicheres Wohngeld verdraengt die NG der Eltern nicht', () => {
      const a = nach({
        grundsicherung: { ...calc('grundsicherung', 659), ...mitWeiteren },
        buergergeld: calc('buergergeld', 300),
        wohngeld: calc('wohngeld', 442),
      });
      expect(a.buergergeld!.berechnung).toMatchObject({ betragCent: 30000 });
      expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
      expect(text(a.buergergeld)).toMatch(/nicht zusammen/);
      expect(a.wohngeld!.berechnung.imGrenzbereich).toBe(true);
    });

    it('weitere Mitglieder: reicht das Wohngeld nicht, greift die NG und schliesst es aus', () => {
      const a = nach({
        grundsicherung: { ...calc('grundsicherung', 659), ...mitWeiteren },
        buergergeld: calc('buergergeld', 800),
        wohngeld: calc('wohngeld', 442),
      });
      expect(a.wohngeld!.berechnung.nachrangigDurch).toEqual(['buergergeld']);
    });

    it('gemischtes Paar: ausgeschlossenes Wohngeld verdraengt die NG des Partners nicht', () => {
      // 416 + 60 = 476 > Wohngeld 300. Ohne die Reihenfolge fiele beides weg: erst die NG durch
      // das Wohngeld, dann das Wohngeld durch die Grundsicherung
      const a = nach({
        grundsicherung: calc('grundsicherung', 416),
        buergergeld: calc('buergergeld', 60),
        wohngeld: calc('wohngeld', 300),
      });
      expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
      expect(a.buergergeld!.berechnung.betragCent).toBe(6000);
      expect(a.wohngeld!.berechnung.nachrangigDurch).toContain('buergergeld');
    });

    it('Wohngeld hoeher als die Grundsicherung -> Wahl, beide bleiben (§ 8 Abs. 2 WoGG)', () => {
      const a = nach({
        grundsicherung: calc('grundsicherung', 83),
        wohngeld: calc('wohngeld', 258),
      });
      expect(a.wohngeld!.berechnung).toMatchObject({ betragCent: 25800, imGrenzbereich: false });
      expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
      expect(a.grundsicherung!.berechnung.betragCent).toBe(8300);
      expect(text(a.wohngeld)).toMatch(/wählen/);
      expect(text(a.grundsicherung)).toMatch(/Wohngeld wählen/);
    });

    it('Gleichstand -> keine Wahl, Wohngeld ausgeschlossen', () => {
      const a = nach({
        grundsicherung: calc('grundsicherung', 200),
        wohngeld: calc('wohngeld', 200),
      });
      expect(a.wohngeld!.berechnung.nachrangigDurch).toEqual(['grundsicherung']);
    });

    it('Grundsicherung nur im Grenzbereich -> kein Ausschluss, vorrangUnklar', () => {
      const a = nach({
        grundsicherung: calc('grundsicherung', 0, { imGrenzbereich: true }),
        wohngeld: calc('wohngeld', 200),
      });
      expect(a.wohngeld!.berechnung).toMatchObject({
        betragCent: 20000,
        vorrangUnklar: ['grundsicherung'],
      });
    });
  });

  it('NG mit Betrag 0 (Luecke geschlossen) -> keine Vermeidung, kein Ausschluss (Fall 14)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 0, { bedarfslueckeCent: -2000 }),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
  });

  it('NG im Grenzbereich, nicht berechtigt -> kein Ausschluss, Wohngeld bekommt vorrangUnklar (Faelle 9, 15)', () => {
    const a = nach({
      buergergeld: calc('buergergeld', 0, { imGrenzbereich: true, bedarfslueckeCent: -2000 }),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.buergergeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.vorrangUnklar).toEqual(['buergergeld']);
  });

  it('NG positiv, aber im Grenzbereich -> trotzdem kein Ausschluss, nur vorrangUnklar (orchestrator.md 3)', () => {
    // Der Fall, den istAnspruchsberechtigt frueher durchliess: Betrag > 0 und
    // Voraussetzungen erfuellt, aber unsicher. Ein Grenzbereich schliesst nie aus.
    const a = nach({
      buergergeld: calc('buergergeld', 40, { imGrenzbereich: true }),
      wohngeld: calc('wohngeld', 200),
    });
    expect(a.wohngeld!.berechnung.nachrangigDurch).toBeUndefined();
    expect(a.wohngeld!.berechnung.vorrangUnklar).toEqual(['buergergeld']);
  });

  it('eine Unschaerfe-Spanne, die bei 0 beginnt, gilt als Grenzbereich (SPEC 6.5.2 Regel 3)', () => {
    const unschaerfe = { relativ: 0.15, absolutMinCent: 5000 };
    const mit = (euro: number) => ({ ...calc('buergergeld', euro).berechnung });
    expect(reichtSpanneBisNull(mit(30), unschaerfe)).toBe(true); // 30 € +- 50 € -> ab 0
    expect(reichtSpanneBisNull(mit(800), unschaerfe)).toBe(false);
    expect(reichtSpanneBisNull(mit(30), undefined)).toBe(false); // detaillierte Module: keine Spanne
    expect(reichtSpanneBisNull(mit(0), unschaerfe)).toBe(false);
  });

  it('validierePrecedenceRules schlaegt bei einem System an, das Gewinner und Verlierer ist (Fall 7)', () => {
    const regel = (id: string, wennBerechtigt: SystemKey, dannNachrangig: SystemKey) =>
      ({
        id,
        beschreibung: id,
        wennBerechtigt,
        dannNachrangig,
        begruendungFuerNutzer: id,
      }) satisfies PrecedenceRule;
    expect(() =>
      validierePrecedenceRules([
        regel('a', 'buergergeld', 'wohngeld'),
        regel('b', 'wohngeld', 'kinderzuschlag'),
      ]),
    ).toThrow(/wohngeld/);
  });
});

describe('Kinderzuschlag im Gesamtablauf', () => {
  it('TV 1 der KiZ-Recherche: Luecke der NG 1.019 Euro, KiZ 594 Euro reicht nicht -> KiZ nachrangig', () => {
    /*
     * Paar, Kinder 4 und 9, 900 Euro warm, A 2.000/1.500 Erwerb. NG-Bedarf
     * 90000 + 2*50600 + 35700 + 39000 = 265900; Einkommen 150000 - 37800 = 112200
     * plus Kindergeld 2*25900 -> 164000; Luecke 101900 (Recherche TV 1, Einordnung).
     * Ohne Wohngeld (keine Mietstufe) fehlen nach KiZ 101900 - 59400 = 42500 > 10000:
     * kein erweiterter Zugang, der KiZ tritt hinter die NG zurueck.
     */
    const elternteil = eingabeWire.mitglieder[0];
    const ohneEinkommen = {
      bruttoMonatlichCent: '0',
      nettoMonatlichCent: '0',
      arten: {
        erwerbstaetigkeitCent: '0',
        renteCent: '0',
        kapitalertraegeCent: '0',
        sonstigeCent: '0',
      },
    };
    const kind = (id: string, geburtsdatum: string) => ({
      ...elternteil,
      id,
      geburtsdatum,
      istHauptantragsteller: false,
      istKind: true,
      erwerbsstatusPrimaer: 'schulisch' as const,
      isEmployed: false,
      einkommen: ohneEinkommen,
      vermoegenCent: '0',
      kindergeldWirdBezogen: true,
    });
    const ergebnisse = pruefe({
      haushalt: HaushaltEingabeSchema.parse({
        ...eingabeWire,
        pruefungsStichtag: '2026-09-01',
        mitglieder: [
          {
            ...elternteil,
            einkommen: {
              bruttoMonatlichCent: '2000',
              nettoMonatlichCent: '1500',
              arten: { ...ohneEinkommen.arten, erwerbstaetigkeitCent: '2000' },
            },
            vermoegenCent: '0',
          },
          {
            ...elternteil,
            id: 'p2',
            istHauptantragsteller: false,
            istPartnerDesHauptantragstellers: true,
            erwerbsstatusPrimaer: 'hausarbeitOderPflege' as const,
            isEmployed: false,
            einkommen: ohneEinkommen,
            vermoegenCent: '0',
          },
          kind('k1', '2022-03-01'),
          kind('k2', '2017-03-01'),
        ],
        wohnsituation: {
          ...eingabeWire.wohnsituation,
          kaltmieteCent: '900',
          nebenkostenCent: '0',
          heizkostenCent: '0',
        },
      }),
      interessierendeSysteme: ['kinderzuschlag'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    });
    const kiz = ergebnisse.find((e) => e.system === 'kinderzuschlag')!;
    const ng = ergebnisse.find((e) => e.system === 'buergergeld')!;
    expect(kiz.eligible).toBe('nachrangig');
    expect(kiz.ausgeschlossenDurch).toEqual(['buergergeld']);
    expect(ng.eligible).toBe('ja');
  });

  it('Haushalt ohne Kinder: Kinderzuschlag "nein", nicht "nachrangig"', () => {
    const kiz = pruefe({
      haushalt: eingabeHaushalt,
      interessierendeSysteme: ['kinderzuschlag'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    }).find((e) => e.system === 'kinderzuschlag')!;
    expect(kiz.eligible).toBe('nein');
  });
});

// ---------------------------------------------------------------------------
// Unterhaltsvorschuss als Einkommen des Kindes (orchestrator.md 6)
// ---------------------------------------------------------------------------

describe('Anrechnungsregeln (orchestrator.md 6)', () => {
  const regel = (quelle: SystemKey, ziel: SystemKey): EinkommensanrechnungsRule => ({
    id: `${quelle}-${ziel}`,
    quelle,
    ziel,
    anteil: 1,
    beschreibung: 'Test',
  });

  it('der Graph der Regeln ist azyklisch: UVG speist alle, BAföG speist NG, Grundsicherung, KiZ und Wohngeld, BAB nur NG und Wohngeld', () => {
    expect(() => validiereAnrechnungsRules(ANRECHNUNGS_RULES)).not.toThrow();
    expect(ANRECHNUNGS_RULES.map((r) => `${r.quelle}->${r.ziel}`).sort()).toEqual([
      'bab->buergergeld',
      'bab->wohngeld',
      'bafoeg->buergergeld',
      'bafoeg->grundsicherung',
      'bafoeg->kinderzuschlag',
      'bafoeg->wohngeld',
      'elterngeld->bafoeg',
      'elterngeld->buergergeld',
      'elterngeld->grundsicherung',
      'elterngeld->kinderzuschlag',
      'elterngeld->unterhaltsvorschuss',
      'elterngeld->wohngeld',
      'unterhaltsvorschuss->bafoeg',
      'unterhaltsvorschuss->buergergeld',
      'unterhaltsvorschuss->grundsicherung',
      'unterhaltsvorschuss->kinderzuschlag',
      'unterhaltsvorschuss->wohngeld',
    ]);
    // Den Prozentsatz wendet das Zielmodul an (KiZ 45 %), nie die Regel (Recherche F6 b)
    // Nur § 14 Abs. 2 Nr. 27 WoGG nennt selbst einen Anteil: die Haelfte des Zuschusses (a, d)
    expect(ANRECHNUNGS_RULES.filter((r) => r.anteil !== 1).map((r) => [r.id, r.anteil])).toEqual([
      ['bafoeg-als-einkommen-wohngeld', 0.5],
      ['bab-als-einkommen-wohngeld', 0.5],
    ]);
  });

  it('ein Zyklus ist ein Startup-Fehler, keine stille Naeherung', () => {
    expect(() =>
      validiereAnrechnungsRules([
        regel('unterhaltsvorschuss', 'buergergeld'),
        regel('buergergeld', 'unterhaltsvorschuss'),
      ]),
    ).toThrow(/Zyklus: unterhaltsvorschuss -> buergergeld -> unterhaltsvorschuss/);
  });

  it('ordnet Quellen vor ihre Ziele, sonst bleibt die Reihenfolge', () => {
    const module = [
      { system: 'wohngeld' as const },
      { system: 'buergergeld' as const },
      { system: 'kinderzuschlag' as const },
      { system: 'unterhaltsvorschuss' as const },
    ];
    expect(ordneNachAnrechnung(module, ANRECHNUNGS_RULES).map((m) => m.system)).toEqual([
      'unterhaltsvorschuss',
      'wohngeld',
      'buergergeld',
      'kinderzuschlag',
    ]);
  });

  it('NG-Ergebnis fuer den UVG: streng, Grenzbereich und Datenluecke entscheiden nichts', () => {
    expect(neueGrundsicherungFuerUvg(calc({ betragCent: 50000 }))).toBe('anspruch');
    expect(neueGrundsicherungFuerUvg(calc({ betragCent: 0 }))).toBe('keinAnspruch');
    expect(neueGrundsicherungFuerUvg(calc({ betragCent: 0, imGrenzbereich: true }))).toBe('unklar');
    expect(neueGrundsicherungFuerUvg(calc({ betragCent: 0, datenluecken: ['x'] }))).toBe('unklar');
    expect(neueGrundsicherungFuerUvg(undefined)).toBe('unklar');
  });
});

/** Ein Haushalt der UVG-Recherche im Wire-Format: Elternteil angestellt, Kinder schulisch. */
function uvgHaushalt(o: {
  bruttoEuro: string;
  nettoEuro: string;
  kindGeburtsdatum: string;
  warmEuro: string;
  vermoegenEuro?: string;
}): HaushaltEingabe {
  const elternteil = eingabeWire.mitglieder[0]!;
  return HaushaltEingabeSchema.parse({
    ...eingabeWire,
    pruefungsStichtag: '2026-09-01',
    mitglieder: [
      {
        ...elternteil,
        einkommen: {
          bruttoMonatlichCent: o.bruttoEuro,
          nettoMonatlichCent: o.nettoEuro,
          arten: { ...elternteil.einkommen.arten, erwerbstaetigkeitCent: o.bruttoEuro },
        },
        vermoegenCent: o.vermoegenEuro ?? '0',
      },
      {
        ...elternteil,
        id: 'k1',
        geburtsdatum: o.kindGeburtsdatum,
        istHauptantragsteller: false,
        istKind: true,
        erwerbsstatusPrimaer: 'schulisch' as const,
        isEmployed: false,
        einkommen: {
          bruttoMonatlichCent: '0',
          nettoMonatlichCent: '0',
          arten: { ...elternteil.einkommen.arten, erwerbstaetigkeitCent: '0' },
        },
        vermoegenCent: '0',
        kindergeldWirdBezogen: true,
      },
    ],
    wohnsituation: {
      ...eingabeWire.wohnsituation,
      kaltmieteCent: o.warmEuro,
      nebenkostenCent: '0',
      heizkostenCent: '0',
    },
  });
}

function rohesModul(
  modul: typeof wohngeldModul,
  h: HaushaltEingabe,
  answers: Record<string, unknown> = {},
  port: ReferenzdatenPort = LEERER_REFERENZDATEN_PORT,
) {
  return modul.berechne({
    haushalt: leiteHaushaltAb(h),
    konstanten: ladeKonstanten('2026-01'),
    referenzdaten: port,
    systemSpecificAnswers: answers,
  }).berechnung;
}

describe('Unterhaltsvorschuss im Gesamtablauf', () => {
  /** TV 5 der UVG-Recherche: alleinerziehend, Kind 7, 700 Euro warm, 1.400/1.100 Erwerb */
  const tv5 = (vermoegenEuro?: string) =>
    uvgHaushalt({
      bruttoEuro: '1400',
      nettoEuro: '1100',
      kindGeburtsdatum: '2019-03-01',
      warmEuro: '700',
      ...(vermoegenEuro ? { vermoegenEuro } : {}),
    });

  it('TV 5: UVG 299 Euro senkt den Kinderzuschlag von 297 auf 162 Euro', () => {
    /*
     * 20.000 Euro Vermoegen schliessen die NG aus (Freibetrag 10.000 + 5.000, § 12 SGB II),
     * nicht den KiZ (40.000 + 15.000): So bleibt der KiZ ohne Vorrangfrage sichtbar.
     * UVG: 55800 − 25900 = 29900. KiZ: Anrechnung 0,45 * 29900 = 13455; Kind deckt Bedarf?
     * 13455 + 25900 = 39355 < 39000 + 35000 = 74000, nein; Einzel-KiZ 29700 − 13455 = 16245.
     * Eltern: E = 110000 − 36800 = 73200 < G = 56300 + 6756 + 0,77 * 70000 = 116956 -> keine
     * Minderung. 16245 -> § 11 Abs. 2 BKGG 16200. Ohne UVG: 29700.
     */
    const h = tv5('20000');
    const ergebnisse = pruefe({
      haushalt: h,
      interessierendeSysteme: ['unterhaltsvorschuss'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    });
    const uvg = ergebnisse.find((e) => e.system === 'unterhaltsvorschuss')!;
    const kiz = ergebnisse.find((e) => e.system === 'kinderzuschlag')!;
    expect(uvg.eligible).toBe('ja');
    expect(uvg.geschaetzterBetragCent).toBe(29900);
    expect(kiz.eligible).toBe('ja');
    expect(kiz.geschaetzterBetragCent).toBe(16200);
    expect(rohesModul(kinderzuschlagModul, h).betragCent).toBe(29700);
  });

  it('TV 5: beim Wohngeld zaehlt der UVG voll als Einkommen des Kindes (+299 Euro Y)', () => {
    /*
     * Jahreseinkommen des Kindes 12 * 29900 = 358800, § 16-Satz des Schulkindes 0 %,
     * kein § 17 Nr. 4 (kein Erwerb) -> Y steigt um 358800 / 12 = 29900 Cent im Monat.
     */
    const h = tv5('20000');
    const answers = { wohngeld: { gemeindeschluessel: '01002000' } };
    const { ausgaben } = berechneAusgaben({
      haushalt: h,
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: answers,
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    });
    const mit = ausgaben.wohngeld!.berechnung;
    const ohne = rohesModul(wohngeldModul, h, answers, fakeReferenzdaten);
    expect(mit.anrechenbaresEinkommenCent! - ohne.anrechenbaresEinkommenCent!).toBe(29900);
    expect(ohne.betragCent).toBeGreaterThan(0);
    expect(mit.betragCent).toBeLessThan(ohne.betragCent);
  });

  it('TV 5 ohne Vermoegen: die Luecke der NG sinkt um den UVG von 729,56 auf 430,56 Euro', () => {
    /*
     * Bedarf 70000 + 56300 + 6756 (12 % Mehrbedarf, ein Kind 7) + 39000 = 172056.
     * Mutter 110000 − 36800 = 73200. Kind mit UVG: 29900, Restbedarf 39000 + 35000 − 29900
     * = 44100 >= Kindergeld 25900. Einkommen 129000 -> Luecke 43056.
     * Ohne UVG: 73200 + 25900 = 99100 -> Luecke 72956.
     * KiZ 16200 deckt 43056 nicht: KiZ tritt zurueck, die NG bleibt (§ 6a BKGG).
     */
    const h = tv5();
    const { ausgaben } = berechneAusgaben({
      haushalt: h,
      interessierendeSysteme: ['buergergeld'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    });
    expect(ausgaben.buergergeld!.berechnung.betragCent).toBe(43056);
    expect(rohesModul(buergergeldModul, h).betragCent).toBe(72956);
    // UVG unter 12 haengt nicht an der NG
    expect(ausgaben.unterhaltsvorschuss!.berechnung.betragCent).toBe(29900);
  });

  describe('§ 1 Abs. 1a UVG — zwei Laeufe (orchestrator.md 6.2)', () => {
    /** TV 2b: Kind 14, Elternteil Minijob 550 Euro brutto = netto, 700 Euro warm */
    const tv2b = (vermoegenEuro?: string) =>
      uvgHaushalt({
        bruttoEuro: '550',
        nettoEuro: '550',
        kindGeburtsdatum: '2012-03-01',
        warmEuro: '700',
        ...(vermoegenEuro ? { vermoegenEuro } : {}),
      });

    it('TV 2b: NG greift -> kein UVG fuer das Kind, NG neu ohne UVG (Luecke 1.185,56 Euro)', () => {
      /*
       * Erster Lauf mit UVG 39400: § 11b 10000 + 8400 + 900 = 19300, Elternteil 35700;
       * Mehrbedarf 12 % * 56300 = 6756; Bedarf 56300 + 6756 + 47100 + 70000 = 180156;
       * Kind 39400 + Kindergeld 25900 (Restbedarf 42700) -> Luecke 180156 − 35700 − 65300
       * = 79156. KiZ: 55000 < 60000 -> nein; Wohngeld ohne Mietstufe -> nicht pruefbar.
       * NG anspruchsberechtigt -> Zugang 'nein', zweiter Lauf ohne UVG:
       * 180156 − 35700 − 25900 = 118556.
       */
      const h = tv2b();
      const k = ladeKonstanten('2026-01');
      const roh = leiteHaushaltAb(h);
      const vorlaeufig = unterhaltsvorschussModul.berechne({
        haushalt: roh,
        konstanten: k,
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        systemSpecificAnswers: {},
      });
      const ersterLauf = buergergeldModul.berechne({
        haushalt: mitAnrechnung(roh, 'buergergeld', { unterhaltsvorschuss: vorlaeufig }),
        konstanten: k,
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        systemSpecificAnswers: {},
      });
      expect(ersterLauf.berechnung.betragCent).toBe(79156);

      const eingabe = {
        haushalt: h,
        interessierendeSysteme: ['unterhaltsvorschuss'] as SystemKey[],
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        rechtsstandVersion: '2026-01',
      };
      const { ausgaben } = berechneAusgaben(eingabe);
      expect(ausgaben.buergergeld!.berechnung.betragCent).toBe(118556);
      expect(ausgaben.unterhaltsvorschuss!.berechnung.betragCent).toBe(0);

      const uvg = pruefe(eingabe).find((e) => e.system === 'unterhaltsvorschuss')!;
      expect(uvg.eligible).toBe('nein');
      expect(uvg.begruendung.nichtErfuellteKriterien.join(' ')).toMatch(/Bescheid des Jobcenters/);
    });

    it('Haushalt ohne NG (Vermoegen), Elternteil unter 600 Euro: UVG ueber Alternative A', () => {
      // 20.000 Euro > NG-Freibetrag 10.000 + 5.000 -> NG nein -> das Kind bezieht keine NG
      const ergebnisse = pruefe({
        haushalt: tv2b('20000'),
        interessierendeSysteme: ['unterhaltsvorschuss'],
        referenzdaten: LEERER_REFERENZDATEN_PORT,
        rechtsstandVersion: '2026-01',
      });
      const uvg = ergebnisse.find((e) => e.system === 'unterhaltsvorschuss')!;
      expect(ergebnisse.find((e) => e.system === 'buergergeld')!.eligible).toBe('nein');
      expect(uvg.eligible).toBe('ja');
      expect(uvg.geschaetzterBetragCent).toBe(39400);
    });
  });
});

describe('§ 6a Abs. 1a BKGG und UVG ab 12 (offene-rechtsfragen-recherche-2026-12.md Q2)', () => {
  /*
   * Beispiel Q2: Mutter (Minijob 400/400) + unverheirateter Partner (1.800/1.350, nicht
   * Vater des Kindes) + Kind 13, 900 Euro warm, kein Unterhalt vom Vater.
   * UVG 65300 − 25900 = 39400. Alt. C: 40000 < 60000 nein. Alt. B1: 39400 + 25900 = 65300
   * < 39000 + 30000 = 69000 nein -> Zugang haengt an der NG.
   * § 11b Mutter 10000 + 0,2 · 30000 = 16000 -> 24000; Partner 37800 -> 97200.
   * NG-Bedarf 2 · 50600 + 39000 + 90000 = 230200.
   * Lauf 1 (mit UVG): Einkommen 24000 + 97200 + 39400 + 25900 = 186500, Luecke 43700.
   *   KiZ: 0,45 · 39400 = 17730; 17730 + 25900 < 69000 -> Kind bleibt; 29700 − 17730 = 11970;
   *   G = 101200 + 0,83 · 90000 = 175900 > E 121200 -> keine Minderung -> 12000.
   * Lauf 2 (ohne UVG): Luecke 230200 − (24000 + 97200 + 25900) = 83100; KiZ 29700.
   * Wohngeld ist eine Annahme der Recherche (kein Handrechenweg) und hier gemockt.
   */
  const haushaltQ2 = (): HaushaltEingabe => {
    const basis = eingabeWire.mitglieder[0]!;
    const einkommen = (brutto: string, netto: string) => ({
      bruttoMonatlichCent: brutto,
      nettoMonatlichCent: netto,
      arten: { ...basis.einkommen.arten, erwerbstaetigkeitCent: brutto },
    });
    return HaushaltEingabeSchema.parse({
      ...eingabeWire,
      pruefungsStichtag: '2026-09-01',
      mitglieder: [
        { ...basis, einkommen: einkommen('400', '400'), vermoegenCent: '0' },
        {
          ...basis,
          id: 'p2',
          geburtsdatum: '1988-01-01',
          istHauptantragsteller: false,
          istPartnerDesHauptantragstellers: true,
          einkommen: einkommen('1800', '1350'),
          vermoegenCent: '0',
        },
        {
          ...basis,
          id: 'k1',
          geburtsdatum: '2013-03-01',
          istHauptantragsteller: false,
          istKind: true,
          erwerbsstatusPrimaer: 'schulisch' as const,
          isEmployed: false,
          einkommen: einkommen('0', '0'),
          vermoegenCent: '0',
          kindergeldWirdBezogen: true,
        },
      ],
      wohnsituation: {
        ...eingabeWire.wohnsituation,
        kaltmieteCent: '900',
        nebenkostenCent: '0',
        heizkostenCent: '0',
      },
    });
  };

  /** Wohngeld gemockt: `mitUvg`, wenn der UVG beim Kind als Einkommen ankommt, sonst `ohneUvg` */
  const mitWohngeld = (mitUvgCent: number, ohneUvgCent: number) => {
    vi.spyOn(wohngeldModul, 'berechne').mockImplementation(({ haushalt }) => {
      const kind = haushalt.mitglieder.find((m) => m.id === 'k1')!;
      return {
        berechnung: {
          system: 'wohngeld',
          berechnungsart: 'bedarfsdeckung',
          voraussetzungenErfuellt: true,
          betragCent: kind.einkommen.arten.sonstigeCent > 0 ? mitUvgCent : ohneUvgCent,
          imGrenzbereich: false,
          datenluecken: [],
        },
        begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      };
    });
    const eingabe = {
      haushalt: haushaltQ2(),
      interessierendeSysteme: ['unterhaltsvorschuss'] as SystemKey[],
      systemSpecificAnswers: { unterhaltsvorschuss: { partnerWederEhegatteNochElternteil: true } },
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    };
    const ergebnisse = pruefe(eingabe);
    const ergebnis = (system: SystemKey) => ergebnisse.find((e) => e.system === system)!;
    /** Die NG ist ein grobes Modul: im Report nur als Spanne, der Punktbetrag steht hier */
    const ngCent = berechneAusgaben(eingabe).ausgaben.buergergeld!.berechnung.betragCent;
    return Object.assign(ergebnis, { ngCent });
  };

  afterEach(() => vi.restoreAllMocks());

  it('TV-Q2: Wahlrecht — KiZ-Weg mit UVG 394 + KiZ 120 + WG 300, NG-Weg 831 ohne UVG', () => {
    // Paket 12000 + 30000 = 42000; Fehlbetrag 43700 − 42000 = 1700 <= 10000,
    // Absetzbetraege 16000 + 37800 = 53800 >= 10000 -> § 6a Abs. 1a
    const ergebnis = mitWohngeld(30000, 38000);
    const uvg = ergebnis('unterhaltsvorschuss');
    const kiz = ergebnis('kinderzuschlag');
    const wg = ergebnis('wohngeld');
    const ng = ergebnis('buergergeld');

    expect(uvg.eligible).toBe('ja');
    expect(uvg.geschaetzterBetragCent).toBe(39400);
    expect(uvg.begruendung.erfuellteKriterien.join(' ')).toMatch(/Weg über den Kinderzuschlag/);
    expect(kiz.eligible).toBe('ja');
    expect(kiz.geschaetzterBetragCent).toBe(12000);
    expect(kiz.begruendung.erfuellteKriterien.join(' ')).toMatch(/§ 6a Abs. 1a/);
    expect(wg.eligible).toBe('ja');
    expect(wg.geschaetzterBetragCent).toBe(30000);
    // Die Alternative: NG aus dem Lauf ohne UVG, nicht die Luecke 43700 des ersten Laufs
    expect(ng.eligible).toBe('ja');
    expect(ergebnis.ngCent).toBe(83100);
    expect(ng.begruendung.erfuellteKriterien.join(' ')).toMatch(
      /stattdessen die Neue Grundsicherung/,
    );
    // Weg A = 39400 + 12000 + 30000 = 81400; Weg B − Weg A = 1700 = der Fehlbetrag
  });

  it('kein Abs. 1a (Fehlbetrag 117 Euro): NG ohne UVG, KiZ nachrangig — wie bisher', () => {
    // Lauf 1: Paket 12000 + 20000 = 32000, Fehlbetrag 11700 > 10000 -> NG greift, UVG nein.
    // Lauf 2: NG 83100, KiZ 29700 nachrangig, Wohngeld ausgeschlossen (§ 7 WoGG).
    const ergebnis = mitWohngeld(20000, 38000);
    expect(ergebnis('unterhaltsvorschuss').eligible).toBe('nein');
    expect(ergebnis('kinderzuschlag').eligible).toBe('nachrangig');
    expect(ergebnis('wohngeld').eligible).toBe('nachrangig');
    expect(ergebnis('buergergeld').eligible).toBe('ja');
    expect(ergebnis.ngCent).toBe(83100);
  });

  it('Lauf 2 oeffnet den KiZ-Weg nicht neu, auch wenn KiZ und Wohngeld ohne UVG reichten', () => {
    // Lauf 1 wie oben verneint. Lauf 2: Paket 29700 + 54000 = 83700 >= 83100 — ohne die
    // Sperre wuerde die NG verdraengt, obwohl es auf dem KiZ-Weg wieder UVG gaebe.
    const ergebnis = mitWohngeld(20000, 54000);
    expect(ergebnis('buergergeld').eligible).toBe('ja');
    expect(ergebnis.ngCent).toBe(83100);
    expect(ergebnis('kinderzuschlag').eligible).toBe('nachrangig');
    expect(ergebnis('wohngeld').eligible).toBe('nachrangig');
    expect(ergebnis('unterhaltsvorschuss').eligible).toBe('nein');
  });
});

// ---------------------------------------------------------------------------
// Studium und Ausbildung (§ 20 Abs. 2 WoGG, § 7 Abs. 5 SGB II, § 22 SGB XII)
// ---------------------------------------------------------------------------

describe('Studium und Ausbildung: Grenzbereich statt "ja" (orchestrator.md 5.3)', () => {
  type MitgliedWire = HaushaltWire['mitglieder'][number];
  const person = (
    rolle: 'ich' | 'partner' | 'kind',
    status: MitgliedWire['erwerbsstatusPrimaer'],
    o: { euro?: string; geburtsdatum?: string; vermoegen?: string } & Partial<MitgliedWire> = {},
  ): MitgliedWire => {
    const { euro = '0', vermoegen = '0', ...rest } = o;
    const istRente = status === 'rente';
    return {
      ...eingabeWire.mitglieder[0]!,
      id: rolle,
      geburtsdatum: rolle === 'kind' ? '2024-01-10' : '2002-05-14',
      istHauptantragsteller: rolle === 'ich',
      istPartnerDesHauptantragstellers: rolle === 'partner',
      istKind: rolle === 'kind',
      erwerbsstatusPrimaer: status,
      isEmployed: status === 'angestellt',
      isStudent: status === 'studium',
      isRetired: istRente,
      einkommen: {
        bruttoMonatlichCent: euro,
        nettoMonatlichCent: euro,
        arten: {
          erwerbstaetigkeitCent: istRente ? '0' : euro,
          renteCent: istRente ? euro : '0',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
      vermoegenCent: vermoegen,
      ...(rolle === 'kind' ? { kindergeldWirdBezogen: true } : {}),
      ...rest,
    };
  };
  const berechne = (...mitglieder: MitgliedWire[]) => {
    const ergebnisse = pruefe({
      haushalt: HaushaltEingabeSchema.parse({ ...eingabeWire, mitglieder }),
      interessierendeSysteme: ['wohngeld'],
      systemSpecificAnswers: { wohngeld: { gemeindeschluessel: '01002000' } },
      referenzdaten: fakeReferenzdaten,
      rechtsstandVersion: '2026-01',
    });
    return (system: SystemKey) => {
      const e = ergebnisse.find((x) => x.system === system)!;
      return { ...e, text: e.begruendung.erfuellteKriterien.join(' ') };
    };
  };
  // Ueber dem Vermoegensfreibetrag der NG: Das Wohngeld steht dann ohne Vorrangfrage da
  const OHNE_NG = '50000';

  it('Studentin allein: Wohngeld und Neue Grundsicherung "vielleicht", Betraege bleiben stehen', () => {
    const e = berechne(person('ich', 'studium', { euro: '500' }));
    expect(e('wohngeld').eligible).toBe('vielleicht');
    expect(e('wohngeld').geschaetzterBetragCent).toBeGreaterThan(0);
    expect(e('wohngeld').text).toMatch(/§ 20 Abs\. 2 WoGG/);
    expect(e('wohngeld').text).toMatch(/Eltern zu viel verdienen/);
    expect(e('buergergeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').betragSpanne!.vonCent).toBeGreaterThan(0);
    expect(e('buergergeld').text).toMatch(/^.*Für dich ist die Neue Grundsicherung/);
    expect(e('buergergeld').text).toMatch(/§ 7 Abs\. 5 SGB II/);
    // Niemand sonst hat einen Anspruch
    expect(e('buergergeld').text).not.toMatch(/Die anderen/);
  });

  it('`isStudent` neben einem anderen Hauptstatus zaehlt wie "studium"', () => {
    const e = berechne(person('ich', 'angestellt', { euro: '500', isStudent: true }));
    expect(e('wohngeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').eligible).toBe('vielleicht');
  });

  it('zwei Studierende als Paar: beides "vielleicht", beide genannt', () => {
    const e = berechne(
      person('ich', 'studium', { euro: '500' }),
      person('partner', 'studium', { euro: '400' }),
    );
    expect(e('wohngeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').text).toMatch(/Für dich und für deine Partnerin/);
    expect(e('buergergeld').text).not.toMatch(/Die anderen/);
  });

  it('Studentin mit Kleinkind ("schulisch" ist nur die Vorbelegung): Wohngeld "ja", NG "vielleicht"', () => {
    const e = berechne(person('ich', 'studium', { euro: '500' }), person('kind', 'schulisch'));
    expect(e('wohngeld').eligible).toBe('ja');
    expect(e('wohngeld').text).not.toMatch(/§ 20 Abs\. 2/);
    expect(e('wohngeld').vorrangUnklar).toEqual(['buergergeld']);
    expect(e('buergergeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').text).toMatch(/Die anderen .* für alle zusammen/);
  });

  it('Kind ab 15 "in der Schule": koennte eine BAföG-faehige Berufsfachschule sein -> Wohngeld offen', () => {
    const mitKind = (geburtsdatum: string) =>
      berechne(
        person('ich', 'studium', { euro: '500', vermoegen: OHNE_NG }),
        person('kind', 'schulisch', { geburtsdatum }),
      )('wohngeld').eligible;
    // Stichtag 2026-03-15
    expect(mitKind('2011-03-16')).toBe('ja');
    expect(mitKind('2011-03-15')).toBe('vielleicht');
  });

  it('Student mit arbeitender Partnerin: Wohngeld unveraendert, NG "vielleicht"', () => {
    const e = berechne(person('ich', 'studium'), person('partner', 'angestellt', { euro: '1100' }));
    expect(e('wohngeld').eligible).toBe('ja');
    expect(e('buergergeld').eligible).toBe('vielleicht');
    expect(e('buergergeld').text).toMatch(/Die anderen/);
  });

  it('studierendes erwachsenes Kind bei den Eltern (§ 7 Abs. 6 SGB II): nichts aendert sich', () => {
    const mitKind = (status: 'studium' | 'sonstiges') => {
      const e = berechne(
        person('ich', 'angestellt', { euro: '600', geburtsdatum: '1975-01-10' }),
        person('kind', status, { geburtsdatum: '2005-01-10' }),
      );
      return [e('buergergeld'), e('wohngeld'), e('kinderzuschlag')];
    };
    expect(mitKind('studium')[0]!.eligible).toBe('ja');
    expect(mitKind('studium')).toEqual(mitKind('sonstiges'));
  });

  it('Azubi allein: Wohngeld "vielleicht" mit Berufsausbildungsbeihilfe, NG unveraendert "ja"', () => {
    const ohneNg = berechne(person('ich', 'ausbildung', { euro: '900', vermoegen: OHNE_NG }));
    expect(ohneNg('wohngeld').eligible).toBe('vielleicht');
    expect(ohneNg('wohngeld').text).toMatch(/Berufsausbildungsbeihilfe/);

    const mitNg = berechne(person('ich', 'ausbildung', { euro: '900' }));
    expect(mitNg('buergergeld').eligible).toBe('ja');
    expect(mitNg('buergergeld').text).not.toMatch(/§ 7 Abs\. 5/);
    // Die sichere NG schliesst das Wohngeld weiter aus (§ 7 WoGG)
    expect(mitNg('wohngeld').eligible).toBe('nachrangig');
  });

  it('fragliches Wohngeld, das die Luecke decken wuerde: NG "ja", Wohngeld bleibt "vielleicht"', () => {
    // Luecke klein, das Wohngeld allein wuerde sie decken (§ 6a-Pruefung)
    const e = berechne(person('ich', 'ausbildung', { euro: '1450' }));
    expect(e('buergergeld').eligible).toBe('ja');
    expect(e('buergergeld').ausgeschlossenDurch).toBeUndefined();
    expect(e('wohngeld').eligible).toBe('vielleicht');
    expect(e('wohngeld').ausgeschlossenDurch).toBeUndefined();
  });

  it('Schuelerin allein: Wohngeld offen, NG unveraendert', () => {
    const e = berechne(person('ich', 'schulisch', { vermoegen: OHNE_NG, euro: '700' }));
    expect(e('wohngeld').eligible).toBe('vielleicht');
    expect(berechne(person('ich', 'schulisch'))('buergergeld').eligible).toBe('ja');
  });

  describe('Grundsicherung (§ 22 SGB XII)', () => {
    const alt = { geburtsdatum: '1950-01-10', euro: '700' };

    it('studierender Rentner: Grundsicherung und Wohngeld "vielleicht", keins schliesst das andere aus', () => {
      const e = berechne(person('ich', 'rente', { ...alt, isStudent: true }));
      expect(e('grundsicherung').eligible).toBe('vielleicht');
      expect(e('grundsicherung').betragSpanne!.vonCent).toBeGreaterThan(0);
      expect(e('grundsicherung').text).toMatch(/§ 22 SGB XII/);
      expect(e('wohngeld').eligible).toBe('vielleicht');
      expect(e('wohngeld').vorrangUnklar).toEqual(['grundsicherung']);
    });

    it('nur der Partner ohne Studium bekommt Grundsicherung: unveraendert "ja"', () => {
      const e = berechne(
        person('ich', 'rente', { ...alt, euro: '1000', isStudent: true }),
        person('partner', 'rente', { ...alt, euro: '300' }),
      );
      expect(e('grundsicherung').teilbetraege!.map((t) => t.betragCent > 0)).toEqual([false, true]);
      expect(e('grundsicherung').eligible).toBe('ja');
    });

    it('Partner juenger, Erwerbsfaehigkeit ungeklaert: "vielleicht" mit Betrag, nicht "nicht_pruefbar"', () => {
      const e = berechne(
        person('ich', 'rente', { ...alt, isStudent: true }),
        person('partner', 'sonstiges', {
          geburtsdatum: '1970-01-10',
          erwerbsfaehigkeit: 'neinUngeklaert',
        }),
      );
      expect(e('grundsicherung').eligible).toBe('vielleicht');
      expect(e('grundsicherung').betragSpanne).toBeDefined();
      expect(e('grundsicherung').datenlage).toBe('unvollstaendig');
    });

    it('arbeitsloser Partner: Die NG erfaehrt, dass die Grundsicherung unsicher ist', () => {
      const e = berechne(
        person('ich', 'rente', { ...alt, isStudent: true }),
        person('partner', 'sonstiges', { geburtsdatum: '1970-01-10' }),
      );
      expect(e('grundsicherung').eligible).toBe('vielleicht');
      expect(e('buergergeld').text).toMatch(/steht noch nicht fest/);
    });

    it('Rentner als Partner einer Studentin: im NG-Betrag steckt niemand sonst', () => {
      const e = berechne(person('ich', 'studium'), person('partner', 'rente', alt));
      expect(e('buergergeld').eligible).toBe('vielleicht');
      expect(e('buergergeld').text).not.toMatch(/Die anderen/);
    });
  });

  describe('Kinderzuschlag und Unterhaltsvorschuss neben einer fraglichen NG', () => {
    it('KiZ und Wohngeld decken die Luecke nicht: KiZ "vielleicht" statt "nachrangig" oder sicher "ja"', () => {
      const e = berechne(
        person('ich', 'studium', { euro: '620' }),
        person('kind', 'schulisch', { unterhaltErhaltenCent: '300' }),
      );
      expect(e('buergergeld').eligible).toBe('vielleicht');
      expect(e('kinderzuschlag').eligible).toBe('vielleicht');
      expect(e('kinderzuschlag').geschaetzterBetragCent).toBeGreaterThan(0);
      expect(e('kinderzuschlag').text).toMatch(/Familienkasse/);
    });

    it('KiZ und Wohngeld decken die Luecke: beide bleiben "ja", die NG ist nicht noetig', () => {
      const e = berechne(
        person('ich', 'studium', { euro: '1300' }),
        person('kind', 'schulisch', { unterhaltErhaltenCent: '300' }),
      );
      expect(e('kinderzuschlag').eligible).toBe('ja');
      expect(e('wohngeld').eligible).toBe('ja');
      expect(e('wohngeld').vorrangUnklar).toBeUndefined();
      expect(e('buergergeld').eligible).toBe('nachrangig');
      expect(e('buergergeld').nachrangigGrund).toBe('vermeidung');
    });

    it('Kind ab 12: Der Zugang zum UVG bleibt offen, weil der NG-Bezug offen ist (§ 1 Abs. 1a UVG)', () => {
      const e = berechne(
        person('ich', 'studium', { euro: '400' }),
        person('kind', 'schulisch', { geburtsdatum: '2013-01-10' }),
      );
      expect(e('buergergeld').eligible).toBe('vielleicht');
      expect(e('unterhaltsvorschuss').eligible).toBe('vielleicht');
    });
  });
});

function calc(teil: Partial<ModuleCalculation>): ModuleCalculation {
  return {
    system: 'buergergeld',
    berechnungsart: 'bedarfsdeckung',
    voraussetzungenErfuellt: true,
    betragCent: 0,
    imGrenzbereich: false,
    datenluecken: [],
    ...teil,
  };
}
