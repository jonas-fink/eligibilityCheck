import { describe, expect, it } from 'vitest';
import {
  BERECHNETE_SYSTEME,
  HaushaltEingabeSchema,
  SYSTEM_KEYS,
  type HaushaltEingabe,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import type { ModuleCalculation, SystemKey } from '@eligibilitycheck/shared';
import type { Modulausgabe } from './modul.js';
import {
  loeseVorrangAuf,
  pruefe,
  reichtSpanneBisNull,
  validierePrecedenceRules,
  type Ausgaben,
  type PrecedenceRule,
} from './orchestrator.js';
import { LEERER_REFERENZDATEN_PORT, type ReferenzdatenPort } from './ports/referenzdaten.js';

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
