import { describe, expect, it } from 'vitest';
import {
  BERECHNETE_SYSTEME,
  HaushaltEingabeSchema,
  SYSTEM_KEYS,
  type HaushaltEingabe,
} from '@eligibilitycheck/shared';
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

    expect(ergebnisse).toHaveLength(1);
    const wohngeld = ergebnisse[0]!;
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
      ...eingabeHaushalt,
      mitglieder: eingabeHaushalt.mitglieder.map((m) => ({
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
        vermoegenCent: '0',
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
        ...eingabeHaushalt,
        mitglieder: eingabeHaushalt.mitglieder.map((m) => ({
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
