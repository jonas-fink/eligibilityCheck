import { describe, expect, it } from 'vitest';
import {
  FolgeleistungHinweisSchema,
  type BabAntworten,
  type BafoegAntworten,
  type EligibilityResult,
  type EligibilityStatus,
  type ErwerbsstatusPrimaer,
  type FolgeleistungHinweis,
  type FolgeleistungId,
  type HaushaltEingabe,
  type Haushaltsmitglied,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { aktuellerRechtsstand } from './constants/index.js';
import { ermittleFolgeleistungen, letzterTagDesMonats, monatPlus } from './folgeleistungen.js';

/**
 * Testvektoren aus docs/module-specs/folgeleistungen.md 8. Nicht genannte Systeme sind `nein`;
 * erwartet ist die Liste der Hinweise mit den Kernangaben.
 */

type Rolle = 'ich' | 'partner' | 'kind';

function person(
  id: string,
  rolle: Rolle,
  geburtsdatum: string,
  status: ErwerbsstatusPrimaer = 'angestellt',
  extra: Partial<Haushaltsmitglied> = {},
): Haushaltsmitglied {
  return {
    id,
    geburtsdatum,
    istHauptantragsteller: rolle === 'ich',
    istPartnerDesHauptantragstellers: rolle === 'partner',
    istKind: rolle === 'kind',
    erwerbsstatusPrimaer: status,
    isEmployed: status === 'angestellt',
    isSelfEmployed: false,
    isStudent: status === 'studium',
    isRetired: status === 'rente',
    isUnemployed: false,
    hasDisability: false,
    einkommen: {
      bruttoMonatlichCent: 0,
      nettoMonatlichCent: 0,
      arten: { erwerbstaetigkeitCent: 0, renteCent: 0, kapitalertraegeCent: 0, sonstigeCent: 0 },
    },
    vermoegenCent: 0,
    ...(rolle === 'kind' ? { kindergeldWirdBezogen: true } : {}),
    ...extra,
  };
}

function haushalt(stichtag: string, mitglieder: Haushaltsmitglied[]): HaushaltEingabe {
  return {
    pruefungsStichtag: stichtag,
    mitglieder,
    wohnsituation: {
      plz: '50667',
      wohnort: 'Köln',
      bundesland: 'NW',
      wohnverhaeltnis: 'miete',
      kaltmieteCent: 60000,
      nebenkostenCent: 8000,
      heizkostenCent: 7000,
      wohnflaecheQm: 60,
    },
  };
}

function ergebnis(
  system: SystemKey,
  eligible: EligibilityStatus,
  extra: Partial<EligibilityResult> = {},
): EligibilityResult {
  return {
    system,
    eligible,
    betragsart: 'zuschuss',
    genauigkeit: 'detailliert',
    datenlage: 'vollstaendig',
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
    naechsteSchritte: { beschreibung: '', benoetigteUnterlagen: [], zustaendigeStelle: '' },
    rechtsstandVersion: '2026-01',
    ...extra,
  };
}

/** Alle genannten Systeme mit ihrem Status, die uebrigen `nein` */
function ergebnisse(
  status: Partial<Record<SystemKey, EligibilityStatus>>,
  extra: Partial<Record<SystemKey, Partial<EligibilityResult>>> = {},
): EligibilityResult[] {
  const alle: SystemKey[] = [
    'grundsicherung',
    'buergergeld',
    'wohngeld',
    'kinderzuschlag',
    'bafoeg',
    'bab',
    'elterngeld',
    'unterhaltsvorschuss',
    'wbs',
  ];
  return alle.map((s) => ergebnis(s, status[s] ?? 'nein', extra[s]));
}

function bafoeg(personId: string, antworten: Partial<BafoegAntworten>): BafoegAntworten {
  return { personId, ausbildungsart: 'hochschule', ...antworten };
}

function pruefe(
  h: HaushaltEingabe,
  e: EligibilityResult[],
  antworten?: BafoegAntworten,
  bab?: BabAntworten,
): FolgeleistungHinweis[] {
  const hinweise = ermittleFolgeleistungen({
    ergebnisse: e,
    haushalt: h,
    systemSpecificAnswers: { ...(antworten ? { bafoeg: antworten } : {}), ...(bab ? { bab } : {}) },
    rechtsstandVersion: aktuellerRechtsstand(h.pruefungsStichtag).version,
  });
  // Jeder Hinweis erfuellt den API-Vertrag (nur https-Links, keine leeren Ausloeser)
  for (const hinweis of hinweise) FolgeleistungHinweisSchema.parse(hinweis);
  return hinweise;
}

function finde<I extends FolgeleistungId>(
  hinweise: FolgeleistungHinweis[],
  id: I,
): Extract<FolgeleistungHinweis, { id: I }> | undefined {
  return hinweise.find((h): h is Extract<FolgeleistungHinweis, { id: I }> => h.id === id);
}

const ich = (geburtsdatum = '1980-01-01', status: ErwerbsstatusPrimaer = 'angestellt') =>
  person('ich', 'ich', geburtsdatum, status);
const partner = () => person('partner', 'partner', '1982-01-01');

// ---------------------------------------------------------------------------

describe('Studienstarthilfe (§ 56 BAföG, folgeleistungen.md 8)', () => {
  const kindL = (geburtsdatum = '2008-05-01') => person('L', 'kind', geburtsdatum, 'studium');
  const s1Ergebnisse = () =>
    ergebnisse(
      { kinderzuschlag: 'ja', wohngeld: 'nachrangig' },
      { kinderzuschlag: { teilbetraege: [{ personId: 'L', betragCent: 29700 }] } },
    );

  it('S1: Kinderzuschlag fuer L im Vormonat, Frist Ende des Folgemonats (§ 56 Abs. 1 S. 2 Nr. 7, Abs. 3 S. 1)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      s1Ergebnisse(),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toEqual({
      id: 'studienstarthilfe',
      // Wohngeld ist nachrangig und zaehlt nicht
      ausgeloestDurch: ['kinderzuschlag'],
      link: 'https://bafoeg-digital.de/studienstarthilfe',
      personId: 'L',
      einmaligCent: 100000,
      bezugsmonat: '2027-03',
      bezugsmonatVorbei: false,
      antragBis: '2027-05-31',
    });
  });

  it('S2: kein Hinweis, wenn das 25. Lebensjahr bei Beginn vollendet ist (§ 56 Abs. 1 S. 1)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL('2002-03-01')]),
      s1Ergebnisse(),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('S3: kein Hinweis nach Ablauf der Frist (§ 56 Abs. 3 S. 1: 30.11.2026)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2006-01-15', 'studium')]),
      ergebnisse({ wohngeld: 'ja' }),
      bafoeg('ich', { beginn: '2026-10-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('S4: auch bei BAföG nicht_pruefbar wegen der Staatsangehoerigkeit (§ 56 Abs. 2: kein § 8)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2007-06-01', 'studium')]),
      ergebnisse({ bafoeg: 'nicht_pruefbar', buergergeld: 'ja' }),
      bafoeg('ich', { beginn: '2026-11-01', staatsangehoerigkeit: 'andere' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toMatchObject({
      ausgeloestDurch: ['buergergeld'],
      bezugsmonat: '2026-10',
      // Vergangenheit: „bezogen habt“
      bezugsmonatVorbei: true,
      antragBis: '2026-12-31',
    });
  });

  it('S5: kein Hinweis ohne Hochschule (§ 56 Abs. 1 S. 1 i.V.m. § 2 Abs. 1 S. 1 Nr. 6)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      s1Ergebnisse(),
      bafoeg('L', { ausbildungsart: 'berufsfachschuleMitAbschluss', beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('S6: BAföG selbst ist kein Ausloeser (§ 56 Abs. 1 S. 2)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      ergebnisse({ bafoeg: 'ja' }),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('kein Hinweis ohne BAföG-Schritt, auch bei Schueler·innen mit Ausloeser (folgeleistungen.md 7 Nr. 4)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), person('S', 'kind', '2008-05-01', 'schulisch')]),
      ergebnisse({ buergergeld: 'ja' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('kein Hinweis ohne Beginn der Ausbildung', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      s1Ergebnisse(),
      bafoeg('L', {}),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('Kinderzuschlag nur fuer eine andere Person loest nicht aus (Nr. 7: „fuer sie“)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL(), person('K', 'kind', '2015-01-01', 'schulisch')]),
      ergebnisse(
        { kinderzuschlag: 'ja' },
        { kinderzuschlag: { teilbetraege: [{ personId: 'K', betragCent: 29700 }] } },
      ),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')).toBeUndefined();
  });

  it('Kinderzuschlag ohne Teilbetraege loest aus, der Text nennt „fuer dich“ als Bedingung', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      ergebnisse({ kinderzuschlag: 'vielleicht' }),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')?.ausgeloestDurch).toEqual(['kinderzuschlag']);
  });

  it('mehrere Ausloeser in der Reihenfolge der Spec (2.4)', () => {
    const hinweise = pruefe(
      haushalt('2027-02-10', [ich(), kindL()]),
      ergebnisse({ wohngeld: 'ja', buergergeld: 'vielleicht' }),
      bafoeg('L', { beginn: '2027-04-01' }),
    );
    expect(finde(hinweise, 'studienstarthilfe')?.ausgeloestDurch).toEqual([
      'buergergeld',
      'wohngeld',
    ]);
  });

  it('am letzten Tag der Frist noch, am Tag danach nicht mehr', () => {
    const fall = (stichtag: string) =>
      finde(
        pruefe(
          haushalt(stichtag, [ich('2006-01-15', 'studium')]),
          ergebnisse({ wohngeld: 'ja' }),
          bafoeg('ich', { beginn: '2026-10-01' }),
        ),
        'studienstarthilfe',
      );
    expect(fall('2026-11-30')).toBeDefined();
    expect(fall('2026-12-01')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------

describe('Bildung und Teilhabe (§ 28 SGB II, § 6b BKGG, folgeleistungen.md 8)', () => {
  const kindA = () => person('A', 'kind', '2016-03-01', 'schulisch');
  const kindB = () => person('B', 'kind', '2023-05-01', 'sonstiges');

  it('B1: Kinderzuschlag -> BKGG Nr. 1, eigener Antrag, Schulbedarf Februar 2027 unter Vorbehalt', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), partner(), kindA(), kindB()]),
      ergebnisse({ kinderzuschlag: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')).toEqual({
      id: 'bildungUndTeilhabe',
      ausgeloestDurch: ['kinderzuschlag'],
      link: 'https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Bildungspaket/Anlaufstellen/anlaufstellen.html',
      rechtsweg: 'bkggKinderzuschlag',
      kinder: [
        {
          personId: 'A',
          bildung: true,
          schulbedarf: { faelligAm: '2027-02-01', betragCent: 6500, bestaetigt: false },
          teilhabePauschaleCent: 1500,
          kitaBedingung: false,
          kindergeldBedingung: false,
        },
        {
          personId: 'B',
          bildung: false,
          teilhabePauschaleCent: 1500,
          kitaBedingung: true,
          kindergeldBedingung: false,
        },
      ],
      // § 6b Abs. 2a: Schulbedarf August 2026 -> bis 31.08.2027
      verjaehrung: { monate: 12, schulbedarf: { faelligAm: '2026-08-01', bis: '2027-08-31' } },
    });
  });

  it('B2: Wohngeld -> BKGG Nr. 2, Schulbedarf August 2027, Verjaehrung im Schaltjahr 29.02.2028', () => {
    const hinweise = pruefe(
      haushalt('2027-03-01', [ich(), person('C', 'kind', '2012-09-01', 'schulisch')]),
      ergebnisse({ wohngeld: 'ja', kinderzuschlag: 'nein' }),
    );
    const but = finde(hinweise, 'bildungUndTeilhabe');
    expect(but?.rechtsweg).toBe('bkggWohngeld');
    expect(but?.kinder).toEqual([
      {
        personId: 'C',
        bildung: true,
        schulbedarf: { faelligAm: '2027-08-01', betragCent: 13000, bestaetigt: false },
        teilhabePauschaleCent: 1500,
        kitaBedingung: false,
        kindergeldBedingung: false,
      },
    ]);
    expect(but?.verjaehrung).toEqual({
      monate: 12,
      schulbedarf: { faelligAm: '2027-02-01', bis: '2028-02-29' },
    });
  });

  it('B3: Neue Grundsicherung -> SGB II, keine Verjaehrung, ab 18 keine Teilhabe (§ 28 Abs. 7)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), partner(), person('D', 'kind', '2007-04-01', 'schulisch')]),
      ergebnisse({ buergergeld: 'ja' }),
    );
    const but = finde(hinweise, 'bildungUndTeilhabe');
    expect(but?.rechtsweg).toBe('sgb2');
    // § 37 Abs. 1 S. 2 SGB II: mit dem Hauptantrag beantragt, keine Verjaehrung nach § 6b BKGG
    expect(but?.verjaehrung).toBeUndefined();
    expect(but?.kinder).toEqual([
      {
        personId: 'D',
        bildung: true,
        schulbedarf: { faelligAm: '2027-02-01', betragCent: 6500, bestaetigt: false },
        kitaBedingung: false,
        kindergeldBedingung: false,
      },
    ]);
  });

  it('B4: kein Hinweis fuer 19-Jaehrige in Ausbildung (§ 28 Abs. 1 S. 2: Verguetung; Abs. 7: ab 18)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), person('E', 'kind', '2007-01-01', 'ausbildung')]),
      ergebnisse({ buergergeld: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')).toBeUndefined();
  });

  it('B5: nachrangig loest nicht aus', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), partner(), kindA()]),
      ergebnisse({ buergergeld: 'nachrangig', kinderzuschlag: 'nein', wohngeld: 'nein' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')).toBeUndefined();
  });

  it('B6: Grundsicherung (SGB XII) ohne Kinder: kein Hinweis', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('1958-01-01', 'rente')]),
      ergebnisse({ grundsicherung: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')).toBeUndefined();
  });

  it('Grundsicherung (SGB XII) loest auch mit Schulkind nicht aus (folgeleistungen.md 3.4)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('1958-01-01', 'rente'), kindA()]),
      ergebnisse({ grundsicherung: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')).toBeUndefined();
  });

  it('BKGG-Weg ohne Kindergeld: Bedingung statt Ausschluss (§ 6b Abs. 1: Anspruch, nicht Bezug)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), { ...kindA(), kindergeldWirdBezogen: false }]),
      ergebnisse({ wohngeld: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')?.kinder[0]?.kindergeldBedingung).toBe(true);
  });

  it('SGB-II-Weg fragt nicht nach Kindergeld', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), { ...kindA(), kindergeldWirdBezogen: false }]),
      ergebnisse({ buergergeld: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')?.kinder[0]?.kindergeldBedingung).toBe(false);
  });

  it('Kinderzuschlag geht beim Weg vor Wohngeld, beide sind Ausloeser (§ 6b Abs. 1 Nr. 1, 2)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), kindA()]),
      ergebnisse({ wohngeld: 'ja', kinderzuschlag: 'vielleicht' }),
    );
    const but = finde(hinweise, 'bildungUndTeilhabe');
    expect(but?.rechtsweg).toBe('bkggKinderzuschlag');
    expect(but?.ausgeloestDurch).toEqual(['kinderzuschlag', 'wohngeld']);
  });

  it('Minderjaehrige in Ausbildung: nur Teilhabe, kein Bildungsteil (folgeleistungen.md 7 Nr. 6)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich(), person('F', 'kind', '2010-01-01', 'ausbildung')]),
      ergebnisse({ wohngeld: 'ja' }),
    );
    const but = finde(hinweise, 'bildungUndTeilhabe');
    expect(but?.kinder).toEqual([
      {
        personId: 'F',
        bildung: false,
        teilhabePauschaleCent: 1500,
        kitaBedingung: false,
        kindergeldBedingung: false,
      },
    ]);
    // Ohne Schulkind kein Satz zum nachholbaren Schulbedarf, die Verjaehrung bleibt
    expect(but?.verjaehrung).toEqual({ monate: 12 });
  });

  it('am Faelligkeitstag ist der Teilbetrag noch der naechste', () => {
    const hinweise = pruefe(
      haushalt('2027-02-01', [ich(), kindA()]),
      ergebnisse({ wohngeld: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')?.kinder[0]?.schulbedarf?.faelligAm).toBe(
      '2027-02-01',
    );
  });

  it('2026 bestaetigt: Schulbedarf August 2026 aus der Anlage zu § 34 SGB XII', () => {
    const hinweise = pruefe(
      haushalt('2026-05-01', [ich(), kindA()]),
      ergebnisse({ wohngeld: 'ja' }),
    );
    expect(finde(hinweise, 'bildungUndTeilhabe')?.kinder[0]?.schulbedarf).toEqual({
      faelligAm: '2026-08-01',
      betragCent: 13000,
      bestaetigt: true,
    });
  });
});

// ---------------------------------------------------------------------------

describe('Befreiung vom Rundfunkbeitrag (§ 4 RBStV, folgeleistungen.md 8)', () => {
  const familie = () => [ich(), partner(), person('K', 'kind', '2015-01-01', 'schulisch')];

  it('R1: Neue Grundsicherung -> ganzer Haushalt, Bescheid abwarten, drei Jahre zurueck', () => {
    const hinweise = pruefe(haushalt('2026-12-19', familie()), ergebnisse({ buergergeld: 'ja' }));
    expect(finde(hinweise, 'rundfunkbeitrag')).toEqual({
      id: 'rundfunkbeitrag',
      ausgeloestDurch: ['buergergeld'],
      link: 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen',
      haertefall: false,
      beitrag: { monatlichCent: 1836, stand: '2026-12-19' },
      rueckwirkungJahre: 3,
    });
  });

  it('R2: Wohngeld und Kinderzuschlag befreien nicht (§ 4 Abs. 1)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', familie()),
      ergebnisse({ wohngeld: 'ja', kinderzuschlag: 'ja' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toBeUndefined();
  });

  it('R3: BAföG mit eigener Wohnung -> Befreiung fuer die Person (§ 4 Abs. 1 Nr. 5a)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2003-01-01', 'studium')]),
      ergebnisse({ bafoeg: 'ja' }),
      bafoeg('ich', { wohnen: 'eigene' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toMatchObject({
      ausgeloestDurch: ['bafoeg'],
      personId: 'ich',
      haertefall: false,
    });
  });

  it('R4: BAföG fuer ein Kind im Haushalt: wohnt bei den Eltern, kein Hinweis (§ 4 Abs. 1 Nr. 5)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('1975-01-01'), person('F', 'kind', '2005-01-01', 'studium')]),
      ergebnisse({ bafoeg: 'ja' }),
      bafoeg('F', { wohnen: 'eigene' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toBeUndefined();
  });

  it('R5: Wohnung im Eigentum der Eltern: nicht bestaetigt, kein Hinweis (folgeleistungen.md 4.2)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2004-01-01', 'studium')]),
      ergebnisse({ bafoeg: 'ja' }),
      bafoeg('ich', { wohnen: 'eigentumDerEltern' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toBeUndefined();
  });

  it('R6: Grundsicherung vielleicht -> mit Haertefall-Satz (§ 4 Abs. 6 S. 2)', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('1958-01-01', 'rente')]),
      ergebnisse({ grundsicherung: 'vielleicht' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toMatchObject({
      ausgeloestDurch: ['grundsicherung'],
      haertefall: true,
    });
  });

  it('R7: Merkzeichen G ist nicht RF, alle nein: kein Hinweis', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [
        person('ich', 'ich', '1990-01-01', 'angestellt', { hatMerkzeichenG: true }),
      ]),
      ergebnisse({}),
    );
    expect(hinweise).toEqual([]);
  });

  it('R8: BAB mit eigener Wohnung -> Befreiung fuer die Person (§ 4 Abs. 1 Nr. 5b, bab.md 6.4)', () => {
    const azubi = [ich('2006-01-01', 'ausbildung')];
    const bab = (wohnen: BabAntworten['wohnen']): BabAntworten => ({
      personId: 'ich',
      art: 'betrieblich',
      wohnen,
    });
    for (const status of ['ja', 'vielleicht'] as const) {
      const hinweise = pruefe(
        haushalt('2026-12-19', azubi),
        ergebnisse({ bab: status }),
        undefined,
        bab('eigene'),
      );
      expect(finde(hinweise, 'rundfunkbeitrag')).toMatchObject({
        ausgeloestDurch: ['bab'],
        personId: 'ich',
      });
    }
    // 0 Euro (nein) und Eigentum der Eltern (nicht bestaetigt) loesen nichts aus
    const nein = pruefe(haushalt('2026-12-19', azubi), ergebnisse({}), undefined, bab('eigene'));
    expect(finde(nein, 'rundfunkbeitrag')).toBeUndefined();
    const eigentum = pruefe(
      haushalt('2026-12-19', azubi),
      ergebnisse({ bab: 'ja' }),
      undefined,
      bab('eigentumDerEltern'),
    );
    expect(finde(eigentum, 'rundfunkbeitrag')).toBeUndefined();
  });

  it('BAföG bei den Eltern: kein Hinweis', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2004-01-01', 'studium')]),
      ergebnisse({ bafoeg: 'ja' }),
      bafoeg('ich', { wohnen: 'beiEltern' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')).toBeUndefined();
  });

  it('Neue Grundsicherung vor BAföG: ganzer Haushalt, keine Person', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('2003-01-01', 'studium')]),
      ergebnisse({ bafoeg: 'ja', buergergeld: 'vielleicht' }),
      bafoeg('ich', { wohnen: 'eigene' }),
    );
    const rf = finde(hinweise, 'rundfunkbeitrag');
    expect(rf?.ausgeloestDurch).toEqual(['buergergeld', 'bafoeg']);
    expect(rf?.personId).toBeUndefined();
    expect(rf?.haertefall).toBe(true);
  });

  it('kein Haertefall-Satz, wenn eine Grundsicherung sicher ist', () => {
    const hinweise = pruefe(
      haushalt('2026-12-19', [ich('1958-01-01', 'rente')]),
      ergebnisse({ grundsicherung: 'ja', buergergeld: 'vielleicht' }),
    );
    expect(finde(hinweise, 'rundfunkbeitrag')?.haertefall).toBe(false);
  });

  it('2027: kein Beitrag genannt, solange er nicht bestaetigt ist (folgeleistungen.md 7 Nr. 2)', () => {
    const hinweise = pruefe(haushalt('2027-03-01', familie()), ergebnisse({ buergergeld: 'ja' }));
    const rf = finde(hinweise, 'rundfunkbeitrag');
    expect(rf).toBeDefined();
    expect(rf?.beitrag).toBeUndefined();
  });
});

describe('Kalender', () => {
  it('rechnet Monate ueber den Jahreswechsel', () => {
    expect(monatPlus('2027-01', -1)).toBe('2026-12');
    expect(monatPlus('2026-12', 1)).toBe('2027-01');
    expect(monatPlus('2027-02', 12)).toBe('2028-02');
  });

  it('kennt Monatsenden und Schaltjahre', () => {
    expect(letzterTagDesMonats('2028-02')).toBe('2028-02-29');
    expect(letzterTagDesMonats('2027-02')).toBe('2027-02-28');
    expect(letzterTagDesMonats('2100-02')).toBe('2100-02-28');
    expect(letzterTagDesMonats('2000-02')).toBe('2000-02-29');
    expect(letzterTagDesMonats('2026-11')).toBe('2026-11-30');
    expect(letzterTagDesMonats('2026-12')).toBe('2026-12-31');
  });
});
