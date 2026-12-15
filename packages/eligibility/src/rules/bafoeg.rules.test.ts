import { describe, expect, it } from 'vitest';
import {
  PruefungRequestSchema,
  type BafoegAntwortenWire,
  type HaushaltWire,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { pruefe } from '../orchestrator.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';

/** Testfaelle aus bafoeg-recherche-2026-12.md. Betraege im Wire-Format: Euro. */

type MitgliedWire = HaushaltWire['mitglieder'][number];
type ElternWire = NonNullable<BafoegAntwortenWire['eltern']>;

function person(
  rolle: 'ich' | 'partner' | 'kind',
  o: { lohn?: string; netto?: string; sonstiges?: string } & Partial<MitgliedWire> = {},
): MitgliedWire {
  const { lohn = '0', sonstiges = '0', netto, ...rest } = o;
  const brutto = String(Number(lohn) + Number(sonstiges));
  const status = o.erwerbsstatusPrimaer ?? (rolle === 'ich' ? 'studium' : 'sonstiges');
  return {
    id: rolle,
    geburtsdatum: rolle === 'kind' ? '2021-03-01' : '2005-03-01',
    istHauptantragsteller: rolle === 'ich',
    istPartnerDesHauptantragstellers: rolle === 'partner',
    istKind: rolle === 'kind',
    erwerbsstatusPrimaer: status,
    isEmployed: status === 'angestellt',
    isSelfEmployed: status === 'selbststaendig',
    isStudent: status === 'studium',
    isRetired: status === 'rente',
    isUnemployed: false,
    hasDisability: false,
    einkommen: {
      bruttoMonatlichCent: brutto,
      nettoMonatlichCent: netto ?? brutto,
      arten: {
        erwerbstaetigkeitCent: lohn,
        renteCent: '0',
        kapitalertraegeCent: '0',
        sonstigeCent: sonstiges,
      },
    },
    vermoegenCent: '0',
    ...rest,
  };
}

/**
 * Elternteil mit einem fertigen § 21-Einkommen im Monat: 75.000 Einkuenfte, davon bleiben nach
 * 22,3 % Sozialpauschale 58.275; den Rest bis zum Ziel bilden die Steuern.
 */
const teil = (monat: number): ElternWire['teile'][number] => ({
  bekannt: true,
  gruppe: 'angestellt',
  einkuenfteJahrCent: '75000',
  steuernJahrCent: String(58275 - 12 * monat),
});
const eltern = (
  situation: ElternWire['situation'],
  teile: ElternWire['teile'],
  geschwister: Partial<ElternWire> = {},
): ElternWire => ({
  situation,
  teile,
  geschwisterInAusbildung: 0,
  geschwisterSonstige: 0,
  ...geschwister,
});
const ohneAnrechnung = eltern('verheiratetZusammen', [teil(0), teil(0)]);
const unbekannt = { bekannt: false } as const;

const STUDIUM: BafoegAntwortenWire = {
  personId: 'ich',
  ausbildungsart: 'hochschule',
  beginn: '2026-10-01',
  wohnen: 'eigene',
  krankenversicherung: 'studentisch',
  staatsangehoerigkeit: 'deutsch',
  regulaer: 'ja',
  vorherGearbeitet: 'nein',
  eltern: ohneAnrechnung,
};

function ergebnisse(
  antworten: Partial<BafoegAntwortenWire> | null,
  mitglieder: MitgliedWire[] = [person('ich')],
  systeme: SystemKey[] = ['bafoeg'],
  version = '2026-01',
) {
  const anfrage = PruefungRequestSchema.parse({
    haushalt: {
      pruefungsStichtag: version === '2026-01' ? '2026-10-15' : '2027-01-10',
      mitglieder,
      wohnsituation: {
        plz: '24113',
        wohnort: 'Kiel',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmieteCent: '400',
        nebenkostenCent: '50',
        heizkostenCent: '50',
        wohnflaecheQm: 40,
      },
    },
    interessierendeSysteme: systeme,
    ...(antworten ? { systemSpecificAnswers: { bafoeg: { ...STUDIUM, ...antworten } } } : {}),
  });
  return pruefe({
    haushalt: anfrage.haushalt,
    interessierendeSysteme: anfrage.interessierendeSysteme,
    systemSpecificAnswers: anfrage.systemSpecificAnswers ?? {},
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    rechtsstandVersion: version,
  });
}

function bafoeg(...args: Parameters<typeof ergebnisse>) {
  const e = ergebnisse(...args).find((x) => x.system === 'bafoeg')!;
  const { erfuellteKriterien, nichtErfuellteKriterien } = e.begruendung;
  return { ...e, text: [...erfuellteKriterien, ...nichtErfuellteKriterien].join(' ') };
}
const euro = (betrag: number) => Math.round(betrag * 100);
const halbeHalbe = (betrag: number) => ({
  eligible: 'ja',
  geschaetzterBetragCent: euro(betrag),
  betragsart: 'zuschussUndDarlehen',
  betragAufteilung: { zuschussCent: euro(betrag / 2), darlehenCent: euro(betrag / 2) },
});

describe('BAföG — Testfaelle der Recherche', () => {
  it('TV 1: Hoechstsatz 475 + 380 + 102 + 35 = 992', () => {
    const e = bafoeg({});
    expect(e).toMatchObject(halbeHalbe(992));
    expect(e.text).toMatch(/zählt beim Wohngeld und bei der Neuen Grundsicherung als Einkommen/);
    expect(e.text).toMatch(/Nach 77 Raten/);
  });

  it('TV 2: verheiratete Eltern 3.500, Geschwister 12: (3500 − 3310) × 45 % = 85,50 -> 770', () => {
    const e = bafoeg({
      krankenversicherung: 'familie',
      eltern: eltern('verheiratetZusammen', [teil(2000), teil(1500)], { geschwisterSonstige: 1 }),
    });
    expect(e).toMatchObject(halbeHalbe(770));
  });

  it('TV 3: getrennte Eltern, je 1.690 frei, nicht uebertragbar: 992 − 355 = 637', () => {
    const teile = [teil(2400), teil(1500)];
    expect(bafoeg({ eltern: eltern('nichtVerheiratetOderGetrennt', teile) })).toMatchObject(
      halbeHalbe(637),
    );
    // dieselben Einkommen verheiratet: (3900 − 2540) × 0,5 = 680 -> 312
    expect(bafoeg({ eltern: eltern('verheiratetZusammen', teile) })).toMatchObject(halbeHalbe(312));
  });

  it('TV 4: Schwester studiert auch: 980 / 2 = 490 -> 502', () => {
    const e = bafoeg({
      eltern: eltern('verheiratetZusammen', [teil(2500), teil(2000)], {
        geschwisterInAusbildung: 1,
      }),
    });
    expect(e).toMatchObject(halbeHalbe(502));
  });

  it('TV 5a: Minijob 603 Euro bleibt unter dem Freibetrag -> 855', () => {
    const e = bafoeg({ krankenversicherung: 'familie' }, [person('ich', { lohn: '603' })]);
    expect(e).toMatchObject(halbeHalbe(855));
  });

  it('TV 5b: 900 Euro brutto: 797,50 × 0,777 − 389 = 230,66 -> 761, auch im Set 2027-01', () => {
    const job = [person('ich', { lohn: '900' })];
    expect(bafoeg({}, job)).toMatchObject(halbeHalbe(761));
    const neu = bafoeg({}, job, ['bafoeg'], '2027-01');
    expect(neu).toMatchObject(halbeHalbe(761));
    expect(neu.text).toMatch(/geplant, aber noch nicht beschlossen/);
    expect(bafoeg({}, job).text).not.toMatch(/geplant/);
  });

  it('TV 6: 17.400 Euro Vermoegen: 2.400 / 12 = 200 -> 792, keine Absage', () => {
    expect(bafoeg({}, [person('ich', { vermoegenCent: '17400' })])).toMatchObject(halbeHalbe(792));
  });

  it('TV 7: Beginn mit 31, Kind 5: 1.088 + 160 = 1.248, Darlehen nur auf 1.088', () => {
    const e = bafoeg({ krankenversicherung: 'freiwillig', eltern: undefined }, [
      person('ich', { geburtsdatum: '1995-03-01' }),
      person('kind'),
    ]);
    expect(e).toMatchObject({
      eligible: 'ja',
      geschaetzterBetragCent: euro(1248),
      betragAufteilung: { zuschussCent: euro(704), darlehenCent: euro(544) },
    });
    expect(e.text).toMatch(/Das Einkommen deiner Eltern zählt bei dir nicht/);
  });

  it('TV 8: 855 − 850 = 5 Euro, unter 10 keine Zahlung, Grenzbereich; ab 10 Euro Zahlung', () => {
    const mit = (monat: number) =>
      bafoeg({
        krankenversicherung: 'familie',
        eltern: eltern('verheiratetZusammen', [teil(monat), teil(0)]),
      });
    expect(mit(4240)).toMatchObject({ eligible: 'vielleicht', geschaetzterBetragCent: 0 });
    expect(mit(4230)).toMatchObject({ eligible: 'ja', geschaetzterBetragCent: euro(10) });
    // weit darueber: (4800 − 2540) / 2 = 1130 -> nein, mit Hinweis auf die Aktualisierung
    expect(mit(4800).eligible).toBe('nein');
    expect(mit(4800).text).toMatch(/§ 24 Abs\. 3/);
  });

  const KIND16 = { geburtsdatum: '2010-03-01', erwerbsstatusPrimaer: 'schulisch' } as const;

  it('TV 9: Berufsfachschule mit Abschluss bei den Eltern 276, Vollzuschuss; Gymnasium nein', () => {
    const mitglieder = [
      person('ich', { geburtsdatum: '1980-01-01', erwerbsstatusPrimaer: 'sonstiges' }),
      person('kind', KIND16),
      person('partner', { geburtsdatum: '1980-01-01' }),
    ];
    const schule: Partial<BafoegAntwortenWire> = {
      personId: 'kind',
      ausbildungsart: 'berufsfachschuleMitAbschluss',
      wohnen: undefined, // der Wizard fragt ein Kind im Haushalt nicht
      krankenversicherung: 'familie',
    };
    const e = bafoeg(schule, mitglieder);
    expect(e).toMatchObject({
      eligible: 'ja',
      geschaetzterBetragCent: euro(276),
      betragsart: 'zuschuss',
      betragAufteilung: { zuschussCent: euro(276), darlehenCent: 0 },
      betrifftPersonId: 'kind',
    });
    expect(e.text).toMatch(/nichts zurückzahlen/);
    const gymnasium = bafoeg({ ...schule, ausbildungsart: 'schuleAllgemein' }, mitglieder);
    expect(gymnasium.eligible).toBe('nein');
    expect(gymnasium.text).toMatch(/§ 2 Abs\. 1a/);
  });

  it('TV 9b: Der Unterhaltsvorschuss zaehlt als Einkommen: 394 − 389 = 5 -> 271', () => {
    // Elternteil mit 700 Euro brutto: Zugang ab 12 ueber § 1 Abs. 1a Nr. 2 UVG
    const mitglieder = (lohn: string) => [
      person('ich', {
        geburtsdatum: '1980-01-01',
        erwerbsstatusPrimaer: 'angestellt',
        lohn: '700',
      }),
      person('kind', { ...KIND16, lohn, kindergeldWirdBezogen: true }),
    ];
    const schule: Partial<BafoegAntwortenWire> = {
      personId: 'kind',
      ausbildungsart: 'berufsfachschuleMitAbschluss',
      krankenversicherung: 'familie',
      eltern: eltern('nichtVerheiratetOderGetrennt', [teil(700), teil(0)]),
    };
    // Nur BAföG gewaehlt: Der Vorschuss wird gerechnet, aber nicht zusaetzlich angezeigt
    expect(ergebnisse(schule, mitglieder('0')).map((e) => e.system)).toEqual(['bafoeg']);
    expect(bafoeg(schule, mitglieder('0')).geschaetzterBetragCent).toBe(euro(271));
    // 2027: UVG 410 (669 − 259) − 389 = 21 -> 255 (die Recherche rechnet mit 413 Euro Freibetrag)
    expect(bafoeg(schule, mitglieder('0'), ['bafoeg'], '2027-01').geschaetzterBetragCent).toBe(
      euro(255),
    );
  });

  it('TV 9b mit Job: ein Freibetrag fuer beides: 153,46 + 394 − 389 = 158,46 -> 118', () => {
    // UVG direkt als Einkommen, damit seine Kuerzung durch den Job aussen vor bleibt
    const e = bafoeg(
      {
        personId: 'kind',
        ausbildungsart: 'berufsfachschuleMitAbschluss',
        krankenversicherung: 'familie',
      },
      [
        person('ich', { geburtsdatum: '1980-01-01' }),
        person('partner', { geburtsdatum: '1980-01-01' }),
        person('kind', { ...KIND16, lohn: '300', sonstiges: '394' }),
      ],
    );
    expect(e.geschaetzterBetragCent).toBe(euro(118));
  });

  it('TV 10: Ehegatte 2.100: (2100 − 1690) / 2 = 205 -> 787; unverheiratet 992', () => {
    const paar = [
      person('ich'),
      person('partner', { erwerbsstatusPrimaer: 'angestellt', lohn: '2900', netto: '2000' }),
    ];
    const mit = (verheiratet: boolean, ehegatte?: BafoegAntwortenWire['ehegatte']) =>
      bafoeg({ vorherGearbeitet: 'ja', eltern: undefined, verheiratet, ehegatte }, paar);
    expect(mit(true, teil(2100))).toMatchObject(halbeHalbe(787));
    expect(mit(false)).toMatchObject(halbeHalbe(992));
    expect(mit(true, unbekannt)).toMatchObject({
      eligible: 'vielleicht',
      betragSpanne: { vonCent: 0, bisCent: euro(992) },
    });
  });

  // TV 11 (Stufen des 30. BAföGÄndG) fehlt mit Absicht: nicht beschlossen, die Betraege duerfen
  // nicht im Code stehen. Nach der Verkuendung mit eigenen Sets nachholen (vorbehalte, 2027-01.ts).
});

describe('BAföG — offene Angaben', () => {
  it('Einkommen der Eltern unbekannt: Spanne 0 bis zum Hoechstbetrag, nie eine Zahl', () => {
    const e = bafoeg({ eltern: eltern('verheiratetZusammen', [unbekannt, unbekannt]) });
    expect(e.eligible).toBe('vielleicht');
    expect(e.betragSpanne).toEqual({ vonCent: 0, bisCent: euro(992) });
    expect(e.geschaetzterBetragCent).toBeUndefined();
    expect(e.betragAufteilung).toBeUndefined();
    expect(e.text).toMatch(/im Jahr 2024/);
  });

  it('ein Elternteil bekannt: dessen Anrechnung senkt die obere Grenze (992 − 355)', () => {
    const e = bafoeg({ eltern: eltern('nichtVerheiratetOderGetrennt', [teil(2400), unbekannt]) });
    expect(e.betragSpanne).toEqual({ vonCent: 0, bisCent: euro(637) });
  });

  it('die Eltern im Haushalt zaehlen nicht mit ihrem heutigen Einkommen', () => {
    const mitLohn = (lohn: string) =>
      bafoeg(
        {
          personId: 'kind',
          eltern: eltern('nurEinElternteil', [unbekannt]),
        },
        [
          person('ich', { geburtsdatum: '1975-01-01', erwerbsstatusPrimaer: 'angestellt', lohn }),
          person('kind', { geburtsdatum: '2006-03-01', erwerbsstatusPrimaer: 'studium' }),
        ],
      ).betragSpanne;
    // 475 + 59 + 137 = 671
    expect(mitLohn('9000')).toEqual({ vonCent: 0, bisCent: euro(671) });
    expect(mitLohn('9000')).toEqual(mitLohn('0'));
  });

  it('Elternunabhaengigkeit unsicher: beide Wege als Spanne', () => {
    const teile = [teil(2400), teil(1500)];
    const e = bafoeg({
      vorherGearbeitet: 'unsicher',
      eltern: eltern('nichtVerheiratetOderGetrennt', teile),
    });
    expect(e).toMatchObject({
      eligible: 'ja',
      betragSpanne: { vonCent: euro(637), bisCent: euro(992) },
    });
  });

  it('privat versichert: Zuschlag bis 137 Euro', () => {
    expect(bafoeg({ krankenversicherung: 'privat' }).betragSpanne).toEqual({
      vonCent: euro(855),
      bisCent: euro(992),
    });
  });

  it('Studium vielleicht nicht foerderfaehig: "vielleicht" mit Betrag; klar ausserhalb: nicht pruefbar', () => {
    expect(bafoeg({ regulaer: 'unsicher' })).toMatchObject({
      eligible: 'vielleicht',
      geschaetzterBetragCent: euro(992),
    });
    expect(bafoeg({ regulaer: 'nein' }).eligible).toBe('nicht_pruefbar');
    expect(bafoeg({ staatsangehoerigkeit: 'eu' }).eligible).toBe('vielleicht');
  });

  it('andere Staatsangehoerigkeit: nicht pruefbar mit dem Bedarf als Hinweis', () => {
    const e = bafoeg({ staatsangehoerigkeit: 'andere' });
    expect(e.eligible).toBe('nicht_pruefbar');
    expect(e.text).toMatch(/992 Euro/);
  });

  it('selbststaendige Eltern: nicht pruefbar', () => {
    const teile = [{ ...teil(2000), gruppe: 'selbststaendig' as const }, teil(0)];
    expect(bafoeg({ eltern: eltern('verheiratetZusammen', teile) }).eligible).toBe(
      'nicht_pruefbar',
    );
  });

  it('ohne Antworten: nicht pruefbar, kein Absturz', () => {
    expect(bafoeg(null).eligible).toBe('nicht_pruefbar');
    expect(bafoeg({ beginn: undefined }).eligible).toBe('nicht_pruefbar');
  });
});

describe('BAföG — klare Absagen und Schulen', () => {
  it('Teilzeit und Betrieb', () => {
    expect(bafoeg({ ausbildungsart: 'teilzeit' }).eligible).toBe('nein');
    expect(bafoeg({ ausbildungsart: 'betrieblich' }).text).toMatch(/Berufsausbildungsbeihilfe/);
  });

  it('45 bei Beginn: nein nur ohne moegliche Ausnahme; am Tag davor noch nicht betroffen', () => {
    const mit = (geburtsdatum: string, ausnahmeAb45?: 'nein' | 'unsicher') =>
      bafoeg({ ausnahmeAb45 }, [person('ich', { geburtsdatum })]).eligible;
    expect(mit('1981-10-01', 'nein')).toBe('nein');
    expect(mit('1981-10-01', 'unsicher')).toBe('nicht_pruefbar');
    expect(mit('1981-10-02', 'nein')).toBe('ja');
  });

  it('Gymnasium ohne die Eltern: 666 nur mit einem Grund nach § 2 Abs. 1a', () => {
    const mit = (schulwegOderEheFrueher: 'ja' | 'nein') =>
      bafoeg({
        ausbildungsart: 'schuleAllgemein',
        krankenversicherung: 'familie',
        schulwegOderEheFrueher,
      });
    expect(mit('ja').geschaetzterBetragCent).toBe(euro(666));
    expect(mit('nein').eligible).toBe('nicht_pruefbar');
  });

  it('Bedarf je Schulart und Wohnform, Vollzuschuss ausser an Hochschulen', () => {
    const mit = (
      ausbildungsart: BafoegAntwortenWire['ausbildungsart'],
      wohnen: 'eigene' | 'eigentumDerEltern',
    ) => {
      const e = bafoeg({ ausbildungsart, wohnen, krankenversicherung: 'familie' });
      return [e.geschaetzterBetragCent! / 100, e.betragAufteilung!.darlehenCent / 100];
    };
    expect(mit('zweiterBildungsweg', 'eigene')).toEqual([775, 0]);
    expect(mit('zweiterBildungsweg', 'eigentumDerEltern')).toEqual([498, 0]);
    expect(mit('abendgymnasiumKolleg', 'eigene')).toEqual([822, 0]);
    expect(mit('fachschuleNachAusbildung', 'eigentumDerEltern')).toEqual([501, 0]);
    expect(mit('hochschule', 'eigentumDerEltern')).toEqual([534, 267]);
  });
});

describe('BAföG — Studienstarthilfe und andere Leistungen', () => {
  it('nennt die Frist (Ende des Folgemonats) und schweigt danach und ab 25', () => {
    expect(bafoeg({}).text).toMatch(/Studienstarthilfe.*bis Ende November 2026/);
    expect(bafoeg({ beginn: '2026-12-01' }).text).toMatch(/bis Ende Januar 2027/);
    expect(bafoeg({ beginn: '2026-08-01' }).text).not.toMatch(/Studienstarthilfe/);
    expect(bafoeg({}, [person('ich', { geburtsdatum: '2001-10-01' })]).text).not.toMatch(
      /Studienstarthilfe/,
    );
  });

  it('Stufe 1: BAföG aendert kein Ergebnis einer anderen Leistung', () => {
    const haushalt = [person('ich', { lohn: '500' }), person('kind')];
    const ohne = ergebnisse(null, haushalt, ['wohngeld']);
    const mit = ergebnisse({}, haushalt, ['wohngeld', 'bafoeg']);
    expect(ohne.some((e) => e.system === 'bafoeg')).toBe(false);
    expect(mit.filter((e) => e.system !== 'bafoeg')).toEqual(ohne);
  });

  it('die API-Grenze lehnt eine Person ab, die nicht im Haushalt lebt', () => {
    expect(() => ergebnisse({ personId: 'fremd' })).toThrow(/wer die Ausbildung macht/);
  });
});
