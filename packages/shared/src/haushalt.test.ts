import { describe, expect, it } from 'vitest';
import {
  HaushaltEingabeSchema,
  alterAmStichtag,
  leiteHaushaltAb,
  type HaushaltEingabe,
} from './haushalt.js';

/** Ein gueltiger Alleinstehender als Ausgangspunkt; jeder Test aendert nur eine Sache. */
function person(ueberschreibung: Record<string, unknown> = {}) {
  return {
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
    ...ueberschreibung,
  };
}

function haushalt(ueberschreibung: Record<string, unknown> = {}) {
  return {
    pruefungsStichtag: '2026-03-15',
    mitglieder: [person()],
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
    ...ueberschreibung,
  };
}

describe('harte Validierungsregeln (SPEC.md 8.1)', () => {
  it('nimmt einen vollstaendigen Haushalt an und wandelt Euro in Cent', () => {
    const ergebnis = HaushaltEingabeSchema.parse(haushalt());
    expect(ergebnis.wohnsituation.kaltmieteCent).toBe(60000);
    expect(ergebnis.mitglieder[0]?.einkommen.bruttoMonatlichCent).toBe(140000);
  });

  it('lehnt ab, wenn die Einkunftsarten sich nicht zum Brutto summieren', () => {
    const kaputt = haushalt({
      mitglieder: [
        person({
          einkommen: {
            bruttoMonatlichCent: '1400',
            nettoMonatlichCent: '1100',
            arten: {
              erwerbstaetigkeitCent: '900',
              renteCent: '0',
              kapitalertraegeCent: '0',
              sonstigeCent: '0',
            },
          },
        }),
      ],
    });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });

  it('lehnt eine Zusatzrente ab, die hoeher ist als die ganze Rente', () => {
    const mit = (zusatzrenteCent: string) =>
      HaushaltEingabeSchema.safeParse(
        haushalt({
          mitglieder: [
            person({
              erwerbsstatusPrimaer: 'rente',
              isEmployed: false,
              isRetired: true,
              einkommen: {
                bruttoMonatlichCent: '700',
                nettoMonatlichCent: '700',
                arten: {
                  erwerbstaetigkeitCent: '0',
                  renteCent: '700',
                  kapitalertraegeCent: '0',
                  sonstigeCent: '0',
                },
              },
              rente: { art: 'altersrente', grundrentenzeiten33: 'nein', zusatzrenteCent },
            }),
          ],
        }),
      );
    expect(mit('700').success).toBe(true);
    const fehler = mit('700,01');
    expect(fehler.error?.issues.map((i) => i.path.join('.'))).toEqual([
      'mitglieder.0.rente.zusatzrenteCent',
    ]);
  });

  it('erlaubt eine Abweichung von einem Euro bei den Einkunftsarten', () => {
    const gerundet = haushalt({
      mitglieder: [
        person({
          einkommen: {
            bruttoMonatlichCent: '1400',
            nettoMonatlichCent: '1100',
            arten: {
              erwerbstaetigkeitCent: '1399',
              renteCent: '0',
              kapitalertraegeCent: '0',
              sonstigeCent: '0',
            },
          },
        }),
      ],
    });
    expect(HaushaltEingabeSchema.safeParse(gerundet).success).toBe(true);
  });

  it('lehnt ab, wenn das Netto ueber dem Brutto liegt', () => {
    const kaputt = haushalt({
      mitglieder: [
        person({
          einkommen: {
            bruttoMonatlichCent: '1400',
            nettoMonatlichCent: '1500',
            arten: {
              erwerbstaetigkeitCent: '1400',
              renteCent: '0',
              kapitalertraegeCent: '0',
              sonstigeCent: '0',
            },
          },
        }),
      ],
    });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });

  it('verlangt genau eine antragstellende Person', () => {
    const ohne = haushalt({ mitglieder: [person({ istHauptantragsteller: false })] });
    expect(HaushaltEingabeSchema.safeParse(ohne).success).toBe(false);

    const zwei = haushalt({ mitglieder: [person(), person({ id: 'p2' })] });
    expect(HaushaltEingabeSchema.safeParse(zwei).success).toBe(false);
  });

  it('laesst ein Mitglied nicht zugleich Kind und antragstellende Person sein', () => {
    const kaputt = haushalt({ mitglieder: [person({ istKind: true })] });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });

  it('lehnt einen Erwerbsstatus ab, der den Detail-Flags widerspricht', () => {
    // SPEC.md 6.2.2 — 'rente' mit isRetired === false
    const kaputt = haushalt({
      mitglieder: [person({ erwerbsstatusPrimaer: 'rente', isRetired: false })],
    });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });

  it('erlaubt den Rentner mit Minijob', () => {
    // SPEC.md 6.2.2 — die Booleans beschreiben ergaenzende Tatsachen
    const rentnerMitMinijob = haushalt({
      mitglieder: [person({ erwerbsstatusPrimaer: 'rente', isRetired: true, isEmployed: true })],
    });
    expect(HaushaltEingabeSchema.safeParse(rentnerMitMinijob).success).toBe(true);
  });

  it('lehnt ein Geburtsdatum nach dem Stichtag ab', () => {
    const kaputt = haushalt({ mitglieder: [person({ geburtsdatum: '2027-01-01' })] });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });

  it('meldet eine falsche PLZ ohne den eingegebenen Wert zu nennen', () => {
    const kaputt = haushalt({
      wohnsituation: { ...haushalt().wohnsituation, plz: '1234' },
    });
    const ergebnis = HaushaltEingabeSchema.safeParse(kaputt);
    expect(ergebnis.success).toBe(false);
    if (!ergebnis.success) {
      const meldung = ergebnis.error.issues.map((i) => i.message).join(' ');
      expect(meldung).toContain('5 Ziffern erwartet');
      expect(meldung).not.toContain('1234');
    }
  });

  it('gezahlter Unterhalt: optional, Betrag in Cent, Empfaenger aus der Liste', () => {
    const mit = (unterhaltGezahlt: unknown) =>
      HaushaltEingabeSchema.safeParse(haushalt({ mitglieder: [person({ unterhaltGezahlt })] }));
    const ok = mit({ betragMonatlichCent: '400', empfaenger: 'exPartner', festgelegt: true });
    expect(ok.success && ok.data.mitglieder[0]?.unterhaltGezahlt).toEqual({
      betragMonatlichCent: 40000,
      empfaenger: 'exPartner',
      festgelegt: true,
    });
    const ohneEmpfaenger = mit({ betragMonatlichCent: '400', empfaenger: '', festgelegt: false });
    expect(ohneEmpfaenger.error?.issues[0]?.message).toBe(
      'Bitte wähle aus, an wen du Unterhalt zahlst',
    );
    // Altes Wire-Format mit dem nie abgefragten Einzelbetrag bleibt gueltig
    const alt = HaushaltEingabeSchema.parse(
      haushalt({ mitglieder: [person({ unterhaltGezahltCent: '100' })] }),
    );
    expect(alt.mitglieder[0]?.unterhaltGezahlt).toBeUndefined();
  });

  it('lehnt eine Wohnflaeche von 0 ab', () => {
    const kaputt = haushalt({
      wohnsituation: { ...haushalt().wohnsituation, wohnflaecheQm: 0 },
    });
    expect(HaushaltEingabeSchema.safeParse(kaputt).success).toBe(false);
  });
});

describe('leiteHaushaltAb (SPEC.md 6.2.4)', () => {
  function abgeleitet(mitglieder: unknown[]) {
    const eingabe = HaushaltEingabeSchema.parse(haushalt({ mitglieder })) as HaushaltEingabe;
    return leiteHaushaltAb(eingabe);
  }

  const kind = (id: string) =>
    person({
      id,
      geburtsdatum: '2018-02-02',
      istHauptantragsteller: false,
      istKind: true,
      erwerbsstatusPrimaer: 'schulisch',
      isEmployed: false,
      einkommen: {
        bruttoMonatlichCent: '0',
        nettoMonatlichCent: '0',
        arten: {
          erwerbstaetigkeitCent: '0',
          renteCent: '0',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      },
    });

  const partner = person({
    id: 'p2',
    istHauptantragsteller: false,
    istPartnerDesHauptantragstellers: true,
  });

  it('1 Erwachsener, keine Kinder -> alleinstehend', () => {
    expect(abgeleitet([person()]).haushaltstyp).toBe('alleinstehend');
  });

  it('1 Erwachsener, ein Kind -> alleinerziehend', () => {
    expect(abgeleitet([person(), kind('k1')]).haushaltstyp).toBe('alleinerziehend');
  });

  it('2 Erwachsene, keine Kinder -> paarOhneKinder', () => {
    expect(abgeleitet([person(), partner]).haushaltstyp).toBe('paarOhneKinder');
  });

  it('2 Erwachsene, ein Kind -> paarMitKindern', () => {
    expect(abgeleitet([person(), partner, kind('k1')]).haushaltstyp).toBe('paarMitKindern');
  });

  it('summiert Warmmiete, Vermoegen und Einkommen', () => {
    const h = abgeleitet([
      person({ vermoegenCent: '5000' }),
      { ...partner, vermoegenCent: '2000' },
    ]);
    expect(h.warmmieteCent).toBe(60000 + 8000 + 7000);
    expect(h.vermoegenGesamtCent).toBe(700000);
    expect(h.gesamtEinkommenBruttoMonatlichCent).toBe(280000);
    expect(h.gesamtEinkommenNettoMonatlichCent).toBe(220000);
    expect(h.anzahlPersonen).toBe(2);
    expect(h.anzahlKinder).toBe(0);
  });
});

describe('alterAmStichtag', () => {
  it('rechnet den Geburtstag am Stichtag noch mit', () => {
    expect(alterAmStichtag('1990-05-14', '2026-05-14')).toBe(36);
  });

  it('zaehlt einen Tag vor dem Geburtstag ein Jahr weniger', () => {
    expect(alterAmStichtag('1990-05-14', '2026-05-13')).toBe(35);
  });
});

/**
 * Regressionstest fuer einen gefundenen Rechenfehler (docs/konventionen.md 8).
 *
 * DER FEHLER: Der Client baute seine Nutzlast mit `HaushaltEingabeSchema.parse`
 * und schickte damit bereits gewandelte Cent-Werte. Der Server parste dieselbe
 * Nutzlast erneut — und las `140000` als 140.000 EURO statt als 1.400 Euro.
 * Das Einkommen war damit um den Faktor 100 zu hoch, und Wohngeld fiel still
 * von 324 Euro auf 0.
 *
 * Die Wandlung Euro -> Cent ist NICHT idempotent. Sie darf deshalb genau einmal
 * passieren: an der Systemgrenze im Server (docs/konventionen.md 4,
 * docs/architektur.md 7). Das Wire-Format ist Euro.
 */
describe('Euro-Cent-Wandlung passiert genau einmal (Regression)', () => {
  it('wandelt eine Euro-Eingabe beim Parsen in Cent', () => {
    const einmal = HaushaltEingabeSchema.parse(haushalt());
    expect(einmal.wohnsituation.kaltmieteCent).toBe(60000);
  });

  it('verhundertfacht den Betrag, wenn dieselbe Nutzlast zweimal geparst wird', () => {
    // Diese Zeile HAELT den Fehler fest: Sie beschreibt, was passiert, wenn ein
    // bereits gewandeltes Ergebnis erneut durch das Schema geht. Genau das darf
    // im Zusammenspiel Client/Server nie vorkommen.
    const einmal = HaushaltEingabeSchema.parse(haushalt());
    const zweimal = HaushaltEingabeSchema.parse(einmal);
    expect(zweimal.wohnsituation.kaltmieteCent).toBe(6_000_000);
    expect(zweimal.wohnsituation.kaltmieteCent).not.toBe(einmal.wohnsituation.kaltmieteCent);
  });
});
