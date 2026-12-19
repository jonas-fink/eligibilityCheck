import { describe, expect, it } from 'vitest';
import {
  PruefungRequestSchema,
  type BafoegAntwortenWire,
  type HaushaltWire,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { berechneAusgaben, pruefe } from '../orchestrator.js';
import { LEERER_REFERENZDATEN_PORT, type ReferenzdatenPort } from '../ports/referenzdaten.js';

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

const kiel: ReferenzdatenPort = {
  agsFuerPlz: () => ['01002000'],
  mietstufeFuerAgs: () => 4,
};

function eingabeFuer(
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
  return {
    haushalt: anfrage.haushalt,
    interessierendeSysteme: anfrage.interessierendeSysteme,
    systemSpecificAnswers: {
      ...anfrage.systemSpecificAnswers,
      wohngeld: { gemeindeschluessel: '01002000' },
    },
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    rechtsstandVersion: version,
  };
}
const ergebnisse = (...args: Parameters<typeof eingabeFuer>) => pruefe(eingabeFuer(...args));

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
    expect(e.text).toMatch(/zählt beim Wohngeld, bei der Neuen Grundsicherung, .* als Einkommen/);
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
    // Nur BAföG gewaehlt: Der Vorschuss wird gerechnet, aber nicht zusaetzlich angezeigt; die BAB
    // steht als Teil der Gruppe dabei
    expect(ergebnisse(schule, mitglieder('0')).map((e) => e.system)).toEqual(['bafoeg', 'bab']);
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

  it('die API-Grenze lehnt eine Person ab, die nicht im Haushalt lebt', () => {
    expect(() => ergebnisse({ personId: 'fremd' })).toThrow(/wer die Ausbildung macht/);
  });
});

/**
 * Wirkung auf die anderen Leistungen (orchestrator.md 5.3, 6.5). Warmmiete 500 Euro, Regelbedarf
 * 2026: Stufe 1 563, Stufe 2 506, Stufe 3 451, Stufe 4 471, Stufe 6 357; Kindergeld 259.
 */
describe('BAföG und andere Leistungen', () => {
  /** `ng` in Cent, `status` und `text` wie im Report */
  function alle(
    antworten: Partial<BafoegAntwortenWire> | null,
    mitglieder: MitgliedWire[],
    port: ReferenzdatenPort = LEERER_REFERENZDATEN_PORT,
    systeme: SystemKey[] = ['wohngeld', 'bafoeg'],
  ) {
    const eingabe = { ...eingabeFuer(antworten, mitglieder, systeme), referenzdaten: port };
    const report = pruefe(eingabe);
    const { ausgaben } = berechneAusgaben(eingabe);
    return (system: SystemKey) => {
      const e = report.find((x) => x.system === system)!;
      return {
        status: e.eligible,
        cent: ausgaben[system]!.berechnung.betragCent,
        lueckeCent: ausgaben[system]!.berechnung.bedarfslueckeCent,
        text: [...e.begruendung.erfuellteKriterien, ...e.begruendung.nichtErfuellteKriterien].join(
          ' ',
        ),
      };
    };
  }
  const partner = (o: Parameters<typeof person>[1] = {}) =>
    person('partner', { geburtsdatum: '2000-01-10', ...o });
  const kindergeld = { kindergeldWirdBezogen: true };
  const elternUnbekannt = { eltern: eltern('verheiratetZusammen', [unbekannt, unbekannt]) };

  describe('nicht ausgewaehlt oder ohne Aussage: alles wie vorher', () => {
    const haushalte = [
      [person('ich', { lohn: '500' })],
      [person('ich', { lohn: '500' }), partner()],
      [person('ich', { lohn: '500' }), person('kind', kindergeld)],
    ];
    it('Antworten ohne ausgewaehltes BAföG aendern nichts', () => {
      for (const mitglieder of haushalte) {
        const ohne = ergebnisse(null, mitglieder, ['wohngeld']);
        expect(ohne.some((e) => e.system === 'bafoeg')).toBe(false);
        expect(ergebnisse({}, mitglieder, ['wohngeld'])).toEqual(ohne);
      }
    });
    it('betriebliche Ausbildung: BAföG entscheidet nichts', () => {
      for (const mitglieder of haushalte) {
        const ohne = ergebnisse(null, mitglieder, ['wohngeld']);
        const mit = ergebnisse({ ausbildungsart: 'betrieblich' }, mitglieder, [
          'wohngeld',
          'bafoeg',
        ]);
        // Die BAB rechnet als Teil der Gruppe mit; ohne ihre Antworten sagt sie nichts
        expect(mit.filter((e) => !['bafoeg', 'bab'].includes(e.system))).toEqual(ohne);
      }
    });
  });

  describe('als Einkommen', () => {
    it('Wohngeld (TV 7): Haelfte des Zuschusses ohne § 14b: 1.088 / 2 / 2 = 272 Euro', () => {
      // Mit Lohn, sonst verdeckt der Hoechstbetrag des Wohngeldes den Unterschied
      const mutter = { geburtsdatum: '1995-03-01', lohn: '1200' };
      const kind = person('kind', kindergeld);
      const tv7 = { krankenversicherung: 'freiwillig', vorherGearbeitet: 'nein' } as const;
      const mit = alle(tv7, [person('ich', mutter), kind], kiel);
      expect(mit('bafoeg').cent).toBe(euro(1248));
      expect(mit('wohngeld').text).toMatch(/mit 272 Euro im Monat als Einkommen eingerechnet/);
      const von = alle(null, [person('ich', { ...mutter, sonstiges: '272' }), kind], kiel, [
        'wohngeld',
      ]);
      expect(mit('wohngeld').cent).toBe(von('wohngeld').cent);
      const ohne = alle(null, [person('ich', mutter), kind], kiel, ['wohngeld']);
      expect(mit('wohngeld').cent).toBeGreaterThan(0);
      expect(mit('wohngeld').cent).toBeLessThan(ohne('wohngeld').cent);
    });

    it('Neue Grundsicherung und KiZ des Elternteils (TV 7): nur das Kind bleibt, 607 − 259 − 227 UVG = 121', () => {
      // Mutter: 1.088 − 100 = 988, Bedarf 563 + 202,68 + 250 = 1.015,68 -> kein Ueberschuss.
      // KiZ: 1.088 ueber dem Mindesteinkommen; 297 − 45 % × 227 = 194,85 decken die 121
      const e = alle({ krankenversicherung: 'freiwillig' }, [
        person('ich', { geburtsdatum: '1995-03-01' }),
        person('kind', kindergeld),
      ]);
      expect(e('buergergeld')).toMatchObject({ status: 'nachrangig', lueckeCent: euro(121) });
      expect(e('buergergeld').text).toMatch(/Dieses Ergebnis gilt nur für die anderen/);
      expect(e('kinderzuschlag')).toMatchObject({ status: 'ja', cent: euro(195) });
    });

    // Schuelerin, 18 (kein Unterhaltsvorschuss mehr), Berufsfachschule, BAföG 276, Elternteil mit Lohn
    const schuelerin = (lohn: string) =>
      alle(
        {
          personId: 'kind',
          ausbildungsart: 'berufsfachschuleMitAbschluss',
          krankenversicherung: 'familie',
        },
        [
          person('ich', { geburtsdatum: '1980-01-10', erwerbsstatusPrimaer: 'angestellt', lohn }),
          person('kind', {
            ...kindergeld,
            geburtsdatum: '2008-01-10',
            erwerbsstatusPrimaer: 'schulisch',
          }),
        ],
      );
    it('NG: 276 − 100 = 176 Einkommen des Kindes, kein Ausschluss bei den Eltern', () => {
      // (563 + 250) + (451 + 250) = 1.514; Lohn 1.000 − 328 = 672; 176; Kindergeld 259
      const e = schuelerin('1000');
      expect(e('bafoeg').cent).toBe(euro(276));
      expect(e('buergergeld')).toMatchObject({ status: 'ja', cent: euro(407) });
      expect(e('buergergeld').text).toMatch(/BAföG-Antrag deshalb gleich mit/);
      expect(e('buergergeld').text).toMatch(/Das BAföG deines Kindes ist hier mit 276 Euro/);
    });
    it('KiZ: 297 − 45 % × 176 = 217,80; Lohn 1.400: − 45 % × 104 = 171', () => {
      // Elternteil: 563 + 77 % × 500 = 948; 1.400 − 348 = 1.052
      const e = schuelerin('1400');
      expect(e('kinderzuschlag')).toMatchObject({ status: 'ja', cent: euro(171) });
      expect(e('buergergeld').lueckeCent).toBe(euro(27));
    });

    it('Studentin mit Partner: nur der Ueberschuss zaehlt, 756 − (992 − 100 − 756) = 620', () => {
      const e = alle({}, [person('ich'), partner()]);
      expect(e('buergergeld')).toMatchObject({ status: 'ja', cent: euro(620) });
      expect(e('buergergeld').text).toMatch(/Für dich gibt es im Studium keine/);
      // Mit Lohn 300: 300 − 140 + 992 = 1.152 (die 100 Euro sind schon im Lohn) -> 756 − 396
      expect(alle({}, [person('ich', { lohn: '300' }), partner()])('buergergeld').cent).toBe(
        euro(360),
      );
      // 60 Euro Lohn: davon bleibt 0, vom BAföG gehen noch 40 ab -> 756 − (952 − 756)
      expect(alle({}, [person('ich', { lohn: '60' }), partner()])('buergergeld').cent).toBe(
        euro(560),
      );
    });

    it('SGB XII: BAföG der Partnerin zaehlt ueber ihrem Bedarf: 756 − 300 − 136 = 320', () => {
      const rentner = partner({ geburtsdatum: '1950-01-10', erwerbsstatusPrimaer: 'rente' });
      rentner.einkommen = {
        bruttoMonatlichCent: '300',
        nettoMonatlichCent: '300',
        arten: {
          erwerbstaetigkeitCent: '0',
          renteCent: '300',
          kapitalertraegeCent: '0',
          sonstigeCent: '0',
        },
      };
      const e = alle({}, [person('ich'), rentner]);
      expect(e('grundsicherung')).toMatchObject({ status: 'ja', cent: euro(320) });
      expect(e('grundsicherung').text).toMatch(/§ 83 SGB XII/);
      expect(e('buergergeld').status).toBe('nein'); // niemand uebrig
    });

    it('spaeterer Beginn: heute zaehlt nichts, der Hinweis steht dabei', () => {
      const mitglieder = [person('ich'), partner()];
      const ohne = alle(null, mitglieder, undefined, ['wohngeld'])('buergergeld');
      const mit = alle({ beginn: '2027-04-01' }, mitglieder)('buergergeld');
      expect(mit).toMatchObject({ status: ohne.status, cent: ohne.cent });
      expect(mit.text).toMatch(/nur, bis die Ausbildung beginnt/);
    });

    it('nennt das doppelte Zaehlen, wenn Lohn eingetragen ist', () => {
      expect(bafoeg({}, [person('ich', { lohn: '500' })]).text).toMatch(/zählt es doppelt/);
      expect(bafoeg({}).text).not.toMatch(/zählt es doppelt/);
    });
  });

  describe('offener Betrag: nichts Geratenes', () => {
    it('kippt nichts: "ja" ohne BAföG gerechnet, mit dem moeglichen Betrag', () => {
      const e = alle(elternUnbekannt, [person('ich'), partner()])('buergergeld');
      expect(e).toMatchObject({ status: 'ja', cent: euro(756) });
      expect(e.text).toMatch(/noch nicht eingerechnet.*\(992 Euro im Monat\).*etwa 620 Euro/);
    });
    it('kippt: 756 − 602 = 154 ohne, 18 mit BAföG -> "vielleicht"', () => {
      const e = alle(elternUnbekannt, [
        person('ich'),
        partner({ erwerbsstatusPrimaer: 'angestellt', lohn: '900' }),
      ])('buergergeld');
      expect(e).toMatchObject({ status: 'vielleicht', cent: euro(154) });
      expect(e.text).toMatch(/etwa 18 Euro/);
    });
    it('privat versichert: 855 sind sicher und zaehlen, bis 992 nur als Hinweis', () => {
      // 756 − (855 − 100 − 756 < 0) = 756; mit 992: 620
      const e = alle({ krankenversicherung: 'privat' }, [person('ich'), partner()])('buergergeld');
      expect(e).toMatchObject({ status: 'ja', cent: euro(756) });
      expect(e.text).toMatch(/Gerechnet haben wir mit dem, was es mindestens gibt.*620/);
    });
    it('KiZ: erst das moegliche BAföG hebt ueber das Mindesteinkommen -> "vielleicht"', () => {
      const e = alle({ ...elternUnbekannt }, [person('ich'), person('kind', kindergeld)]);
      expect(e('kinderzuschlag').status).toBe('vielleicht');
    });
  });

  describe('Ausschluss dem Grunde nach', () => {
    const allein = (a: Partial<BafoegAntwortenWire>, o: Parameters<typeof person>[1] = {}) =>
      alle(a, [person('ich', { lohn: '500', ...o })], kiel);

    it('Studentin allein: Wohngeld und NG "nein", auch bei 0 Euro oder offenem BAföG', () => {
      const reich = { eltern: eltern('verheiratetZusammen', [teil(4000), teil(4000)]) };
      for (const a of [{}, reich, elternUnbekannt]) {
        const e = allein(a);
        expect(e('wohngeld').status).toBe('nein');
        expect(e('wohngeld').text).toMatch(/§ 20 Abs\. 2 WoGG/);
        expect(e('buergergeld').status).toBe('nein');
        expect(e('buergergeld').text).toMatch(/§ 7 Abs\. 5 SGB II.*§ 27 SGB II/);
      }
      expect(allein(reich)('bafoeg').status).toBe('nein');
    });

    it('offener Zugang bleibt "vielleicht", nie ja oder nein', () => {
      const ab45 = { geburtsdatum: '1980-01-10' };
      const faelle: [Partial<BafoegAntwortenWire>, Parameters<typeof person>[1]?][] = [
        [{ staatsangehoerigkeit: 'eu' }],
        [{ staatsangehoerigkeit: 'andere' }],
        [{ regulaer: 'nein' }],
        [{ regulaer: 'unsicher' }],
        [{ ausnahmeAb45: 'unsicher' }, ab45],
        [{ ausnahmeAb45: 'ja' }, ab45],
        [
          { ausbildungsart: 'schuleAllgemein', schulwegOderEheFrueher: 'unsicher' },
          { erwerbsstatusPrimaer: 'schulisch' },
        ],
      ];
      for (const [a, o] of faelle) {
        const e = allein(a, o);
        expect([a, e('wohngeld').status, e('buergergeld').status]).toEqual([
          a,
          'vielleicht',
          'vielleicht',
        ]);
      }
    });

    it('Teilzeit: kein Ausschluss; ab 45 ohne Ausnahme nur beim Wohngeld keiner', () => {
      const teilzeit = allein({ ausbildungsart: 'teilzeit' });
      expect(teilzeit('buergergeld').status).toBe('ja');
      expect(teilzeit('wohngeld').status).toBe('nachrangig');

      const zuAlt = allein({ ausnahmeAb45: 'nein' }, { geburtsdatum: '1980-01-10' });
      expect(zuAlt('wohngeld').status).toBe('ja');
      expect(zuAlt('buergergeld').status).toBe('vielleicht');
    });

    it('Schule mit BAföG, eigene Wohnung (§ 7 Abs. 6 Nr. 2 SGB II): NG moeglich, Wohngeld nicht', () => {
      // 666 Euro BAföG (TV 9): 563 + 500 − (666 − 100) = 497
      const e = alle(
        {
          ausbildungsart: 'schuleAllgemein',
          schulwegOderEheFrueher: 'ja',
          krankenversicherung: 'familie',
        },
        [person('ich', { erwerbsstatusPrimaer: 'schulisch' })],
        kiel,
      );
      expect(e('bafoeg').cent).toBe(euro(666));
      expect(e('buergergeld')).toMatchObject({ status: 'ja', cent: euro(497) });
      expect(e('wohngeld').status).toBe('nachrangig'); // die NG geht vor
      expect(e('wohngeld').text).toMatch(/§ 20 Abs\. 2 WoGG/);
    });

    it('Wohngeld: alle im Haushalt muessen betroffen sein', () => {
      const ueberNg = { vermoegenCent: '50000' };
      const mit = (zweite: MitgliedWire) =>
        alle(
          { eltern: eltern('verheiratetZusammen', [teil(4000), teil(4000)]) },
          [person('ich', { lohn: '500', ...ueberNg }), zweite],
          kiel,
        )('wohngeld').status;
      expect(mit(partner({ erwerbsstatusPrimaer: 'angestellt', lohn: '900' }))).toBe('ja');
      expect(mit(partner({ erwerbsstatusPrimaer: 'studium', lohn: '900' }))).toBe('vielleicht');
      expect(mit(person('kind'))).toBe('ja');
    });

    it('Studium bei den Eltern: NG bleibt, 813 − 672 + 701 − 434 − 259 = 149', () => {
      // Kind, 20: Bedarf 451 + 250; BAföG 475 + 59 = 534, davon 100 frei
      const e = alle({ personId: 'kind', krankenversicherung: 'familie' }, [
        person('ich', {
          geburtsdatum: '1975-01-10',
          erwerbsstatusPrimaer: 'angestellt',
          lohn: '1000',
        }),
        person('kind', {
          ...kindergeld,
          geburtsdatum: '2006-01-10',
          erwerbsstatusPrimaer: 'studium',
        }),
      ]);
      expect(e('buergergeld')).toMatchObject({ status: 'ja', cent: euro(149) });
    });

    it('SGB XII (§ 22): im Studium keine, an der Berufsfachschule bei den Eltern doch', () => {
      const dauerhaft = { erwerbsfaehigkeit: 'neinDauerhaft' } as const;
      const studium = alle({}, [person('ich', dauerhaft)])('grundsicherung');
      expect(studium.status).toBe('nein');
      expect(studium.text).toMatch(/§ 22 SGB XII/);

      const haushalt = [
        person('ich', { geburtsdatum: '1975-01-10', erwerbsstatusPrimaer: 'angestellt' }),
        person('kind', {
          ...dauerhaft,
          geburtsdatum: '2006-01-10',
          erwerbsstatusPrimaer: 'schulisch',
        }),
      ];
      const ohne = alle(null, haushalt, undefined, ['wohngeld'])('grundsicherung').cent;
      const mit = alle(
        {
          personId: 'kind',
          ausbildungsart: 'berufsfachschuleMitAbschluss',
          krankenversicherung: 'familie',
        },
        haushalt,
      )('grundsicherung');
      expect(mit.status).toBe('ja');
      expect(ohne - mit.cent).toBe(euro(276)); // § 82 Abs. 1 SGB XII: voll, ohne Freibetrag
    });
  });
});
