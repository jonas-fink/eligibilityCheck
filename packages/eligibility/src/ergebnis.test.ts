import { describe, expect, it } from 'vitest';
import type { ModuleCalculation } from '@eligibilitycheck/shared';
import { statusAusBerechnung, toResult } from './ergebnis.js';
import type { Modulausgabe, Regelmodul } from './modul.js';

function berechnung(ueberschreibung: Partial<ModuleCalculation> = {}): ModuleCalculation {
  return {
    system: 'wohngeld',
    berechnungsart: 'bedarfsdeckung',
    voraussetzungenErfuellt: true,
    betragCent: 7000,
    imGrenzbereich: false,
    datenluecken: [],
    ...ueberschreibung,
  };
}

const modul: Regelmodul = {
  system: 'wohngeld',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'detailliert',
  naechsteSchritte: { beschreibung: 'x', benoetigteUnterlagen: [], zustaendigeStelle: 'y' },
  berechne: () => ({
    berechnung: berechnung(),
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
  }),
};

function ausgabe(b: ModuleCalculation): Modulausgabe {
  return { berechnung: b, begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] } };
}

describe('Status aus der Berechnung (SPEC.md 6.5.1)', () => {
  it('Anspruch mit Betrag ergibt "ja"', () => {
    expect(statusAusBerechnung(berechnung())).toBe('ja');
  });

  it('Voraussetzungen nicht erfuellt und keine Datenluecke ergibt "nein"', () => {
    expect(statusAusBerechnung(berechnung({ voraussetzungenErfuellt: false, betragCent: 0 }))).toBe(
      'nein',
    );
  });

  it('fehlende Grundlagen ergeben "nicht_pruefbar", nicht "nein"', () => {
    // Der Nutzer liest ein "nein" als "kein Anspruch" — die Luecke liegt aber bei uns
    expect(
      statusAusBerechnung(
        berechnung({
          voraussetzungenErfuellt: false,
          betragCent: 0,
          datenluecken: ['Mietstufe fuer diesen Wohnort nicht hinterlegt'],
        }),
      ),
    ).toBe('nicht_pruefbar');
  });

  it('Grenzbereich ergibt "vielleicht" statt "nein"', () => {
    expect(
      statusAusBerechnung(
        berechnung({ voraussetzungenErfuellt: false, betragCent: 0, imGrenzbereich: true }),
      ),
    ).toBe('vielleicht');
  });

  it('eine vorrangige Leistung ergibt "nachrangig", auch bei rechnerischem Anspruch', () => {
    expect(
      statusAusBerechnung(
        berechnung({ nachrangigDurch: ['buergergeld'], nachrangigGrund: 'ausschluss' }),
      ),
    ).toBe('nachrangig');
  });

  it('Vorrang schlaegt eine Datenluecke', () => {
    expect(
      statusAusBerechnung(
        berechnung({
          voraussetzungenErfuellt: false,
          betragCent: 0,
          datenluecken: ['irgendwas fehlt'],
          nachrangigDurch: ['buergergeld'],
        }),
      ),
    ).toBe('nachrangig');
  });

  it('eine Berechtigung ohne Geldleistung ergibt "ja" (SPEC.md 6.5.4)', () => {
    // Der WBS liefert keinen Betrag; ohne diese Regel waere er immer "nein"
    expect(
      statusAusBerechnung(
        berechnung({ system: 'wbs', berechnungsart: 'berechtigung', betragCent: 0 }),
      ),
    ).toBe('ja');
  });
});

describe('toResult', () => {
  it('traegt bei "nicht_pruefbar" niemals einen Betrag (SPEC.md 6.5.3)', () => {
    const ergebnis = toResult(
      modul,
      ausgabe(
        berechnung({
          voraussetzungenErfuellt: false,
          betragCent: 12345,
          datenluecken: ['Mietstufe fuer diesen Wohnort nicht hinterlegt'],
        }),
      ),
      '2026-01',
    );
    expect(ergebnis.eligible).toBe('nicht_pruefbar');
    expect(ergebnis.geschaetzterBetragCent).toBeUndefined();
    expect(ergebnis.datenlage).toBe('unvollstaendig');
    expect(ergebnis.datenluecken).toEqual(['Mietstufe fuer diesen Wohnort nicht hinterlegt']);
  });

  it('traegt bei betragsart "keineGeldleistung" niemals einen Betrag (SPEC.md 6.5.4)', () => {
    const wbs: Regelmodul = {
      ...modul,
      system: 'wbs',
      berechnungsart: 'berechtigung',
      betragsart: 'keineGeldleistung',
    };
    const ergebnis = toResult(
      wbs,
      ausgabe(berechnung({ system: 'wbs', berechnungsart: 'berechtigung', betragCent: 0 })),
      '2026-01',
    );
    expect(ergebnis.eligible).toBe('ja');
    expect(ergebnis.geschaetzterBetragCent).toBeUndefined();
  });

  it('reicht die Orchestrator-Felder unter dem Report-Namen durch (SPEC.md 6.3.1)', () => {
    const ergebnis = toResult(
      modul,
      ausgabe(berechnung({ nachrangigDurch: ['buergergeld'], nachrangigGrund: 'vermeidung' })),
      '2026-01',
    );
    expect(ergebnis.ausgeschlossenDurch).toEqual(['buergergeld']);
    expect(ergebnis.nachrangigGrund).toBe('vermeidung');
  });

  it('traegt den verwendeten Rechtsstand (SPEC.md 6.4)', () => {
    expect(toResult(modul, ausgabe(berechnung()), '2026-01').rechtsstandVersion).toBe('2026-01');
  });
});

/**
 * SPEC.md 6.5.3 — jeder Status hat eine feste Kernaussage. Ein Betrag gehoert
 * nur dorthin, wo er eine Aussage traegt.
 */
describe('Welche Status einen Betrag tragen (SPEC.md 6.5.3)', () => {
  function betragBei(ueberschreibung: Partial<ModuleCalculation>) {
    return toResult(modul, ausgabe(berechnung(ueberschreibung)), '2026-01').geschaetzterBetragCent;
  }

  it('"ja" traegt den Betrag', () => {
    expect(betragBei({})).toBe(7000);
  });

  it('"vielleicht" traegt den Betrag — der Antrag lohnt sich ja gerade', () => {
    expect(betragBei({ voraussetzungenErfuellt: false, betragCent: 0, imGrenzbereich: true })).toBe(
      0,
    );
  });

  it('"nein" traegt keinen Betrag, sondern nur das nicht erfuellte Kriterium', () => {
    // Ein gross gesetztes "0 Euro" liest sich als Rechenergebnis statt als Auskunft
    expect(betragBei({ voraussetzungenErfuellt: false, betragCent: 0 })).toBeUndefined();
  });

  it('"nachrangig" traegt keinen Betrag — der Anspruch bestuende, er wird verdraengt', () => {
    expect(
      betragBei({ nachrangigDurch: ['buergergeld'], nachrangigGrund: 'ausschluss' }),
    ).toBeUndefined();
  });
});
