import { describe, expect, it } from 'vitest';
import { HaushaltEingabeSchema, type HaushaltEingabe } from '@eligibilitycheck/shared';
import { pruefe } from './orchestrator.js';
import { LEERER_REFERENZDATEN_PORT, type ReferenzdatenPort } from './ports/referenzdaten.js';

const eingabeHaushalt: HaushaltEingabe = HaushaltEingabeSchema.parse({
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
      vermoegenCent: '0',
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
});

/** Ein Fake mit einer Handvoll Eintraege — nie gegen die echte Datenmenge testen (konventionen.md 8). */
const fakeReferenzdaten: ReferenzdatenPort = {
  agsFuerPlz: (plz) => (plz === '24113' ? ['01002000', '01058107'] : []),
  mietstufeFuerAgs: (ags) => (ags === '01002000' ? 4 : undefined),
};

describe('Orchestrator', () => {
  it('liefert ohne Referenzdaten ein ehrliches "nicht_pruefbar" statt einer geratenen Zahl', () => {
    const ergebnisse = pruefe({
      haushalt: eingabeHaushalt,
      interessierendeSysteme: ['wohngeld'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: '2026-01',
    });

    expect(ergebnisse).toHaveLength(1);
    const wohngeld = ergebnisse[0]!;
    expect(wohngeld.system).toBe('wohngeld');
    expect(wohngeld.eligible).toBe('nicht_pruefbar');
    expect(wohngeld.datenluecken).toContain('Mietstufe fuer diesen Wohnort nicht hinterlegt');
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
     * Angestellt -> 30 Prozent Abzug nach § 16, Y = 980 Euro.
     */
    const wohngeld = ergebnisse[0]!;
    expect(wohngeld.eligible).toBe('ja');
    expect(wohngeld.geschaetzterBetragCent).toBe(30000);
    expect(wohngeld.datenlage).toBe('vollstaendig');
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
