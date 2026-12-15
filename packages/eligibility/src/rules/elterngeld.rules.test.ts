import { describe, expect, it } from 'vitest';
import {
  PruefungRequestSchema,
  SYSTEM_KEYS,
  lebensmonatAm,
  type BafoegAntwortenWire,
  type ElterngeldAntwortenWire,
  type HaushaltWire,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import { berechneAusgaben, pruefe } from '../orchestrator.js';
import type { ReferenzdatenPort } from '../ports/referenzdaten.js';
import { ersatzratePromille } from './elterngeld.rules.js';

/**
 * Testfaelle TV1 bis TV12 aus elterngeld-recherche-2026-12.md. Betraege im Wire-Format: Euro.
 * Die Recherche nennt das Elterngeld-Netto E; das Netto hier ist E + 102,50.
 */

type MitgliedWire = HaushaltWire['mitglieder'][number];

function person(
  id: string,
  geburtsdatum: string,
  o: Partial<MitgliedWire> & { lohn?: string } = {},
): MitgliedWire {
  const { lohn = '0', ...rest } = o;
  return {
    id,
    geburtsdatum,
    istHauptantragsteller: id === 'ich',
    istPartnerDesHauptantragstellers: id === 'partner',
    istKind: id !== 'ich' && id !== 'partner',
    erwerbsstatusPrimaer: 'sonstiges',
    isEmployed: false,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: {
      bruttoMonatlichCent: lohn,
      nettoMonatlichCent: lohn,
      arten: {
        erwerbstaetigkeitCent: lohn,
        renteCent: '0',
        kapitalertraegeCent: '0',
        sonstigeCent: '0',
      },
    },
    vermoegenCent: '0',
    ...rest,
  };
}

const ich = person('ich', '1995-03-01');
const baby = (geburtsdatum = '2026-05-10') => person('baby', geburtsdatum);

const ANTWORTEN: ElterngeldAntwortenWire = {
  personId: 'ich',
  laufend: 'nein',
  einkommenUeberGrenze: 'nein',
  wochenstunden: 0,
  aufenthaltGesichert: true,
  einkommensart: 'nurLohn',
  andereLeistung: 'keine',
  mutterschaftsgeld: false,
  nettoVorherCent: '1850',
  variante: 'basis',
};

const kiel: ReferenzdatenPort = { agsFuerPlz: () => ['01002000'], mietstufeFuerAgs: () => 4 };

interface Fall {
  antworten?: Partial<ElterngeldAntwortenWire> | null;
  kinder?: MitgliedWire[];
  mitPartner?: boolean;
  ichAnders?: Partial<MitgliedWire> & { lohn?: string };
  partnerLohn?: string;
  partnerAnders?: Partial<MitgliedWire>;
  bafoeg?: BafoegAntwortenWire;
  stichtag?: string;
  systeme?: SystemKey[];
}

function eingabeFuer({
  antworten = {},
  kinder = [baby()],
  mitPartner = false,
  ichAnders,
  partnerLohn = '1500',
  partnerAnders = {},
  bafoeg,
  stichtag = '2026-10-15',
  systeme = ['elterngeld'],
}: Fall) {
  const anfrage = PruefungRequestSchema.parse({
    haushalt: {
      pruefungsStichtag: stichtag,
      mitglieder: [
        ichAnders ? person('ich', '1995-03-01', ichAnders) : ich,
        ...(mitPartner
          ? [person('partner', '1994-03-01', { lohn: partnerLohn, ...partnerAnders })]
          : []),
        ...kinder,
      ],
      wohnsituation: {
        plz: '24113',
        wohnort: 'Kiel',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmieteCent: '600',
        nebenkostenCent: '80',
        heizkostenCent: '70',
        wohnflaecheQm: 60,
      },
    },
    interessierendeSysteme: systeme,
    systemSpecificAnswers: {
      ...(antworten ? { elterngeld: { ...ANTWORTEN, ...antworten } } : {}),
      ...(bafoeg ? { bafoeg } : {}),
    },
  });
  return {
    haushalt: anfrage.haushalt,
    interessierendeSysteme: anfrage.interessierendeSysteme,
    systemSpecificAnswers: anfrage.systemSpecificAnswers ?? {},
    referenzdaten: kiel,
    rechtsstandVersion: stichtag < '2027-01-01' ? '2026-01' : '2027-01',
  };
}

function elterngeld(fall: Fall = {}) {
  const e = pruefe(eingabeFuer(fall)).find((x) => x.system === 'elterngeld')!;
  const { erfuellteKriterien, nichtErfuellteKriterien } = e.begruendung;
  return {
    ...e,
    text: [...erfuellteKriterien, ...nichtErfuellteKriterien, ...(e.datenluecken ?? [])].join(' '),
  };
}
/** Der gerechnete Betrag ohne Spanne — das, was die Testfaelle der Recherche nennen */
const mitte = (fall: Fall) =>
  berechneAusgaben(eingabeFuer(fall)).ausgaben.elterngeld!.berechnung.betragCent;

const cent = (euro: number) => Math.round(euro * 100);
const spanne = (von: number, bis: number) => ({ vonCent: cent(von), bisCent: cent(bis) });
/** [Basis, Plus] */
const beide = (antworten: Partial<ElterngeldAntwortenWire>, rest: Fall = {}) =>
  (['basis', 'plus'] as const).map((variante) =>
    mitte({ ...rest, antworten: { ...antworten, variante } }),
  );
const beideSpannen = (antworten: Partial<ElterngeldAntwortenWire>, rest: Fall = {}) =>
  (['basis', 'plus'] as const).map((variante) => {
    const e = elterngeld({ ...rest, antworten: { ...antworten, variante } });
    return e.betragSpanne ?? e.geschaetzterBetragCent;
  });

describe('Elterngeld: Hoehe', () => {
  it('TV1 Normalfall: 1.135,88 Basis, 567,94 Plus, gezeigt als Spanne', () => {
    const n = { nettoVorherCent: '1850' };
    expect(beide(n)).toEqual([113588, 56794]);
    expect(beideSpannen(n)).toEqual([spanne(1100, 1170), spanne(550, 590)]);
    const e = elterngeld();
    expect(e.eligible).toBe('ja');
    expect(e.geschaetzterBetragCent).toBeUndefined();
    expect(e.betrifftPersonId).toBe('ich');
    // Die andere Variante in einem Satz
    expect(e.text).toContain('Mit ElterngeldPlus wären es zwischen 550 Euro und 590 Euro');
    expect(elterngeld({ antworten: { variante: 'plus' } }).text).toContain(
      'Mit Basiselterngeld wären es zwischen 1.100 Euro und 1.170 Euro',
    );
    // Der gerechnete Mittelwert steht nirgends in der Antwort
    expect(JSON.stringify(e)).not.toMatch(/1\.135,88|113588/);
  });

  it('TV2 Geringverdienst: 83 Prozent, ±70 Euro', () => {
    const n = { nettoVorherCent: '782.50' };
    expect(beide(n)).toEqual([56440, 28220]);
    expect(beideSpannen(n)).toEqual([spanne(490, 640), spanne(240, 320)]);
  });

  it('TV3 Teilzeit: Basis ersetzt den Unterschied, Plus hoechstens die Haelfte ohne Arbeit', () => {
    const n = { nettoVorherCent: '2102.50', wochenstunden: 20, nettoNachherCent: '1002.50' };
    expect(beide(n)).toEqual([71500, 65000]);
    expect(beideSpannen(n)).toEqual([spanne(680, 750), spanne(630, 670)]);
  });

  it('TV4 Teilzeit mit geringem Voreinkommen: Basis Mindestbetrag, Plus 166,08', () => {
    const n = { nettoVorherCent: '622.50', wochenstunden: 15, nettoNachherCent: '440' };
    expect(beide(n)).toEqual([30000, 16608]);
    expect(beideSpannen(n)).toEqual([30000, spanne(150, 240)]);
  });

  describe('TV5 Hoechstbetrag und Geschwisterbonus', () => {
    const kinder = [baby(), person('gross', '2024-03-12')];
    const n = { nettoVorherCent: '2872.50' };

    it('1.980 Basis, 990 Plus: EIN Geschwister unter 3 genuegt', () => {
      expect(beide(n, { kinder })).toEqual([198000, 99000]);
      expect(beideSpannen(n, { kinder })).toEqual([spanne(1940, 1980), spanne(970, 990)]);
    });

    it('mit Teilzeit 1.051,05 Basis, Plus bleibt am Deckel', () => {
      const teilzeit = { ...n, wochenstunden: 25, nettoNachherCent: '1402.50' };
      expect(beide(teilzeit, { kinder })).toEqual([105105, 99000]);
    });

    it('nennt, wann der Zuschlag endet und um wie viel der Betrag dann sinkt', () => {
      const { text } = elterngeld({ antworten: n, kinder });
      expect(text).toContain('im März 2027');
      expect(text).toContain('rund 180 Euro weniger');
    });

    it('endet mit dem Lebensmonat, in dem das Geschwister 3 wird (§ 2a Abs. 3, RL 2a.3)', () => {
      const am = (stichtag: string) => mitte({ antworten: n, kinder, stichtag });
      expect(am('2027-04-09')).toBe(198000);
      expect(am('2027-04-10')).toBe(180000);
    });
  });

  it('TV6 Zwillinge ohne Voreinkommen: 600 Basis, 300 Plus, sicher und ohne Geschwisterbonus', () => {
    const kinder = [baby(), person('zwilling', '2026-05-10')];
    const n = { nettoVorherCent: '0', mehrlinge: true };
    expect(beideSpannen(n, { kinder })).toEqual([60000, 30000]);
    // Kein Zwilling, aber ein zweites Kind unter 3: Bonus statt Zuschlag
    expect(beideSpannen({ ...n, mehrlinge: false }, { kinder })).toEqual([37500, 18750]);
    // Ohne Antwort wird nicht geraten
    expect(elterngeld({ antworten: { nettoVorherCent: '0' }, kinder }).eligible).toBe(
      'nicht_pruefbar',
    );
  });

  it('TV7 sehr kleines Voreinkommen: Mindestbetrag 300', () => {
    expect(mitte({ antworten: { nettoVorherCent: '352.50' } })).toBe(30000);
    expect(beideSpannen({ nettoVorherCent: '352.50' })).toEqual([
      spanne(300, 320),
      spanne(150, 160),
    ]);
  });

  it('TV8 vom Voreinkommen zaehlen hoechstens 2.770 Euro', () => {
    const n = { nettoVorherCent: '3602.50', wochenstunden: 30, nettoNachherCent: '2102.50' };
    expect(beide(n)).toEqual([50050, 50050]);
    expect(beideSpannen(n)).toEqual([spanne(470, 540), spanne(470, 540)]);
  });

  it('TV9 kein Einkommensverlust: Mindestbetrag, Status ja', () => {
    const n = { nettoVorherCent: '1102.50', wochenstunden: 25, nettoNachherCent: '1202.50' };
    expect(beideSpannen(n)).toEqual([30000, 15000]);
    expect(elterngeld({ antworten: n }).eligible).toBe('ja');
  });

  it('TV10 Mutterschaftsgeld: rechnet den normalen Monat und erklaert die ersten Wochen', () => {
    const fall = { kinder: [baby('2027-03-10')], stichtag: '2027-03-20' };
    const mit = elterngeld({ ...fall, antworten: { mutterschaftsgeld: true } });
    expect(mit.betragSpanne).toEqual(spanne(1100, 1170));
    expect(mit.text).toContain('In den ersten acht Wochen');
    expect(mit.text).toContain('ab dem dritten Lebensmonat');
    expect(mit.text).toContain('als verbraucht');
    expect(elterngeld(fall).text).not.toContain('ersten acht Wochen');
  });

  it('TV11 Ersatzrate in vollen 2-Euro-Schritten', () => {
    const { ersatzrate } = ladeKonstanten('2026-01').elterngeld;
    const rate = (e: number) => ersatzratePromille(cent(e), ersatzrate);
    expect([999, 998, 996.01, 389, 340, 339].map(rate)).toEqual([670, 671, 671, 975, 1000, 1000]);
    expect([1000, 1200, 1201.99, 1210, 1240, 5000].map(rate)).toEqual([
      670, 670, 670, 665, 650, 650,
    ]);
  });

  it('TV12 drei Kinder unter 6, und die Altersgrenze 14 bei Behinderung', () => {
    const antworten = { nettoVorherCent: '1602.50' };
    const vier = person('vier', '2022-08-01');
    const fuenf = person('fuenf', '2021-08-01');
    expect(mitte({ antworten, kinder: [baby(), vier, fuenf] })).toBe(107250);
    expect(mitte({ antworten, kinder: [baby(), vier] })).toBe(97500);
    expect(mitte({ antworten, kinder: [baby(), { ...vier, hasDisability: true }] })).toBe(107250);
    // Der Wizard fragt nicht nach einer Behinderung — dann steht es im Text
    expect(elterngeld({ antworten, kinder: [baby(), vier] }).text).toContain('Behinderung');
  });
});

describe('Elterngeld: Spanne', () => {
  it('±30 Euro ab 1.000 Euro netto, ±70 darunter', () => {
    // E = 897,50 -> 72,1 % -> 647,10; einen Cent weniger: 647,09
    expect(beideSpannen({ nettoVorherCent: '1000' })[0]).toEqual(spanne(610, 680));
    expect(beideSpannen({ nettoVorherCent: '999.99' })[0]).toEqual(spanne(570, 720));
  });

  it('±70 Euro auch, wenn erst der Verdienst waehrend des Bezugs unter 1.000 liegt', () => {
    // 2.000 − 896,50 = 1.103,50 × 65 % = 717,28
    const n = { nettoVorherCent: '2102.50', wochenstunden: 20, nettoNachherCent: '999' };
    expect(beideSpannen(n)[0]).toEqual(spanne(640, 790));
  });

  it('Punktbetrag erst ab 2.900 Euro netto; die Spanne geht nie ueber den Hoechstbetrag', () => {
    expect(beideSpannen({ nettoVorherCent: '2899.99' })).toEqual([
      spanne(1770, 1800),
      spanne(880, 900),
    ]);
    expect(beideSpannen({ nettoVorherCent: '2900' })).toEqual([180000, 90000]);
  });

  it('ohne frueheres Einkommen der Mindestbetrag als Punktbetrag', () => {
    const e = elterngeld({ antworten: { nettoVorherCent: '0' } });
    expect(e.eligible).toBe('ja');
    expect(e.geschaetzterBetragCent).toBe(30000);
    expect(e.betragSpanne).toBeUndefined();
    expect(beideSpannen({ nettoVorherCent: '0' })[1]).toBe(15000);
  });
});

describe('Elterngeld: Faelle ohne Rechnung (F8)', () => {
  const ohneBetrag = (fall: Fall) => {
    const e = elterngeld(fall);
    expect(e.geschaetzterBetragCent).toBeUndefined();
    expect(e.betragSpanne).toBeUndefined();
    return e;
  };

  it('ohne Kind: nicht pruefbar, mit dem, was man jetzt schon wissen sollte', () => {
    for (const kinder of [[], [person('alt', '2020-01-01')]]) {
      const e = ohneBetrag({ kinder, antworten: null });
      expect(e.eligible).toBe('nicht_pruefbar');
      expect(e.text).toContain('sobald dein Kind geboren');
      expect(e.text).toContain('300 Euro');
      expect(e.text).toContain('drei Lebensmonate');
    }
  });

  it('Geburt ab 01.11.2027: nicht pruefbar; am Tag davor gilt das heutige Recht', () => {
    const am = (geburt: string) =>
      elterngeld({ kinder: [baby(geburt)], stichtag: '2027-11-15', antworten: {} });
    expect(am('2027-10-31')).toMatchObject({ eligible: 'ja', betragSpanne: spanne(1100, 1170) });
    expect(am('2027-11-01').eligible).toBe('nicht_pruefbar');
    expect(am('2027-11-01').text).toContain('noch nicht beschlossen');
    // Keine Zahlen aus dem Entwurf
    expect(am('2027-11-01').text).not.toMatch(/330|1\.900|80 Prozent/);
  });

  it('Altersfenster nach Lebensmonaten', () => {
    const am = (stichtag: string, antworten: Fall['antworten'] = {}) =>
      elterngeld({ kinder: [baby('2025-05-10')], stichtag, antworten });
    expect(am('2026-07-09').eligible).toBe('ja'); // 14. Lebensmonat
    expect(am('2026-07-10').eligible).toBe('vielleicht'); // 15.
    expect(am('2026-07-10').text).toContain('rückwirkend');
    expect(am('2026-10-09').eligible).toBe('vielleicht'); // 17.
    // 18.: Der Antrag reicht noch lueckenlos bis zum 15. zurueck, aber nur fuer ElterngeldPlus
    expect(am('2026-10-10', { variante: undefined })).toMatchObject({
      eligible: 'vielleicht',
      betragSpanne: spanne(550, 590),
    });
    expect(am('2026-10-10').text).toContain('noch in diesem Lebensmonat');
    expect(am('2026-11-09').eligible).toBe('vielleicht');
    expect(am('2026-11-10').eligible).toBe('nein'); // 19.
    expect(am('2026-11-10').text).not.toContain('noch in diesem Lebensmonat');
    expect(am('2026-11-10').text).toContain('zu früh');
  });

  it('ab dem 15. Lebensmonat rechnet laufendes Elterngeld immer als ElterngeldPlus', () => {
    const am = (stichtag: string, laufend: 'ich' | 'andererElternteil') =>
      elterngeld({
        kinder: [baby('2025-05-10')],
        stichtag,
        antworten: { laufend, variante: undefined },
      });
    expect(am('2026-12-15', 'ich')).toMatchObject({
      eligible: 'ja',
      betragSpanne: spanne(550, 590),
    });
    expect(am('2026-12-15', 'ich').text).toContain('Bescheid');
    expect(am('2026-12-15', 'andererElternteil').eligible).toBe('vielleicht');
    expect(am('2028-01-09', 'ich').eligible).toBe('ja'); // 32. Lebensmonat
    expect(am('2028-01-10', 'ich').eligible).toBe('nicht_pruefbar');
  });

  it('Geburt vor dem 01.05.2025: aelteres Recht, nicht pruefbar', () => {
    const am = (geburt: string) =>
      elterngeld({
        kinder: [baby(geburt)],
        stichtag: '2026-12-15',
        antworten: { laufend: 'ich' },
      }).eligible;
    expect(am('2025-04-30')).toBe('nicht_pruefbar');
    expect(am('2025-05-01')).toBe('ja');
    expect(
      elterngeld({ kinder: [baby('2025-04-30')], stichtag: '2026-12-15', antworten: {} }).eligible,
    ).toBe('nein');
  });

  it('TV11 32 Stunden sind erlaubt, mehr nur bei Ausbildung oder Tagespflege', () => {
    const bei = (wochenstunden: number, stundenAusnahme?: boolean) =>
      elterngeld({
        antworten: { wochenstunden, nettoNachherCent: '1000', stundenAusnahme },
      }).eligible;
    expect(bei(32)).toBe('ja');
    expect(bei(32.5, false)).toBe('nein');
    expect(bei(33, false)).toBe('nein');
    expect(bei(40, true)).toBe('ja');
    expect(bei(40)).toBe('nicht_pruefbar'); // nicht gefragt heisst nicht "nein"
  });

  it('TV11 Einkommensgrenze: ja → nein, weiß nicht → vielleicht mit Betrag', () => {
    const bei = (einkommenUeberGrenze: 'ja' | 'nein' | 'unsicher') =>
      elterngeld({ antworten: { einkommenUeberGrenze } });
    expect(bei('ja').eligible).toBe('nein');
    expect(bei('ja').text).toContain('175.000 Euro');
    expect(bei('unsicher')).toMatchObject({
      eligible: 'vielleicht',
      betragSpanne: spanne(1100, 1170),
    });
    expect(bei('unsicher').text).toContain('Steuerbescheid');
  });

  it('selbststaendig: nicht pruefbar, aber mindestens 300 Euro stehen im Text', () => {
    const e = ohneBetrag({ antworten: { einkommensart: 'selbststaendig' } });
    expect(e.eligible).toBe('nicht_pruefbar');
    expect(e.text).toContain('mindestens 300 Euro');
    // Eine klare Absage geht vor
    const zuViel = { einkommensart: 'selbststaendig', wochenstunden: 40, stundenAusnahme: false };
    expect(elterngeld({ antworten: zuViel as Partial<ElterngeldAntwortenWire> }).eligible).toBe(
      'nein',
    );
  });

  it('Ausland, Aufenthalt, andere Leistungen: nicht pruefbar, ohne Versprechen bei Ausland', () => {
    const faelle: Partial<ElterngeldAntwortenWire>[] = [
      { einkommensart: 'ausland' },
      { aufenthaltGesichert: false },
      { andereLeistung: 'lohnersatz' },
      { andereLeistung: 'elterngeldAelteresKind' },
    ];
    for (const antworten of faelle) {
      expect(ohneBetrag({ antworten }).eligible).toBe('nicht_pruefbar');
    }
    for (const antworten of faelle.slice(0, 2)) {
      expect(elterngeld({ antworten }).text).not.toContain('mindestens 300 Euro');
    }
  });

  it('fehlende Antworten sind nie ein "nein"', () => {
    expect(elterngeld({ antworten: null }).eligible).toBe('nicht_pruefbar');
    for (const feld of Object.keys(ANTWORTEN).filter((f) => f !== 'personId')) {
      expect(elterngeld({ antworten: { [feld]: undefined } }).eligible, feld).toBe(
        'nicht_pruefbar',
      );
    }
    const ohneNachher = { wochenstunden: 20 };
    expect(elterngeld({ antworten: ohneNachher }).eligible).toBe('nicht_pruefbar');
  });
});

describe('Elterngeld: Hinweise und Nachbarn', () => {
  it('fuer die Partnerin oder den Partner: sagt, fuer wen das Ergebnis gilt', () => {
    const e = elterngeld({ mitPartner: true, antworten: { personId: 'partner' } });
    expect(e.betrifftPersonId).toBe('partner');
    expect(e.begruendung.erfuellteKriterien[0]).toContain('deine Partnerin oder deinen Partner');
  });

  it('Dauer: Paar bis 14 zusammen, allein nur unter Bedingungen', () => {
    expect(elterngeld({ mitPartner: true }).text).toContain('Zusammen');
    expect(elterngeld().text).toContain('alleinerziehend');
  });

  it('nimmt Elterngeld nur fuer Erwachsene im Haushalt an', () => {
    expect(() => elterngeld({ antworten: { personId: 'baby' } })).toThrow();
    expect(() => elterngeld({ antworten: { personId: 'fremd' } })).toThrow();
  });

  it('Lebensmonate: auch bei Geburt am 31. (§ 188 Abs. 2, 3 BGB)', () => {
    expect(lebensmonatAm('2026-03-10', '2026-04-09')).toBe(1);
    expect(lebensmonatAm('2026-03-10', '2026-04-10')).toBe(2);
    expect(lebensmonatAm('2026-01-31', '2026-02-28')).toBe(1);
    expect(lebensmonatAm('2026-01-31', '2026-03-01')).toBe(2);
  });
});

describe('Elterngeld als Einkommen bei den anderen Leistungen (§ 10 BEEG, Recherche F9)', () => {
  const alle = [...SYSTEM_KEYS];
  const kind = (geburtsdatum = '2026-05-10', id = 'baby') =>
    person(id, geburtsdatum, { kindergeldWirdBezogen: true });
  const rechne = (fall: Fall) =>
    berechneAusgaben(eingabeFuer({ kinder: [kind()], systeme: alle, ...fall })).ausgaben;
  const ergebnis = (system: SystemKey, fall: Fall) => {
    const e = pruefe(eingabeFuer({ kinder: [kind()], systeme: alle, ...fall })).find(
      (x) => x.system === system,
    )!;
    const { erfuellteKriterien, nichtErfuellteKriterien } = e.begruendung;
    return { ...e, text: [...erfuellteKriterien, ...nichtErfuellteKriterien].join(' ') };
  };
  /** Was die Neue Grundsicherung vom Elterngeld anrechnet */
  const inNg = (fall: Fall) =>
    rechne(fall).buergergeld!.berechnung.anrechenbaresEinkommenCent! -
    rechne({ ...fall, antworten: null, ichAnders: {} }).buergergeld!.berechnung
      .anrechenbaresEinkommenCent!;
  const ANGESTELLT = {
    lohn: '1850',
    erwerbsstatusPrimaer: 'angestellt' as const,
    isEmployed: true,
    sonderzahlungenJahrCent: '1200',
  };
  /** Nur das Einkommen: Den Betrag nimmt hier der Vorrang der Neuen Grundsicherung weg */
  const wohngeldEinkommen = (fall: Fall) =>
    rechne(fall).wohngeld!.berechnung.anrechenbaresEinkommenCent;

  it('TV6 Zwillinge ohne Voreinkommen: NG 600 − 30 = 570, Wohngeld alles frei', () => {
    const fall = {
      kinder: [kind(), kind('2026-05-10', 'baby2')],
      antworten: { nettoVorherCent: '0', mehrlinge: true },
    };
    expect(rechne(fall).elterngeld!.berechnung.betragCent).toBe(cent(600));
    expect(inNg(fall)).toBe(cent(570));
    expect(wohngeldEinkommen(fall)).toEqual(wohngeldEinkommen({ ...fall, antworten: null }));
    expect(ergebnis('buergergeld', fall).text).toContain('Es zählt ganz als Einkommen');
  });

  it('TV7 Freibetrag nach Voreinkommen: NG 300 − 250 − 30 = 20, Plus 150 − 125 = 25 unter 30', () => {
    const fall = { antworten: { nettoVorherCent: '352.5' } };
    expect(rechne(fall).elterngeld!.berechnung.betragCent).toBe(cent(300));
    expect(inNg(fall)).toBe(cent(20));
    expect(inNg({ antworten: { ...fall.antworten, variante: 'plus' } })).toBe(0);
    expect(wohngeldEinkommen(fall)).toEqual(wohngeldEinkommen({ antworten: null }));
  });

  it('TV7 Kinderzuschlag: fuer die 900 Euro zaehlen 300, als Einkommen 50 − 30 = 20', () => {
    const kiz = (partnerLohn: string) =>
      rechne({ mitPartner: true, partnerLohn, antworten: { nettoVorherCent: '352.5' } })
        .kinderzuschlag!;
    expect(kiz('599').begruendung.nichtErfuellteKriterien.join()).toContain('900 Euro');
    // Lohn 600 − (100 + 20 % von 420 + 30 % von 80 = 208) = 392
    expect(kiz('600').berechnung.anrechenbaresEinkommenCent).toBe(cent(392 + 20));
  });

  it('alter Lohn, keine Stunden: das Elterngeld ersetzt ihn, bei NG 1.135,88 − 300 − 30', () => {
    for (const laufend of ['nein', 'ich'] as const) {
      const fall = { antworten: { laufend }, ichAnders: ANGESTELLT };
      expect(inNg(fall)).toBe(cent(805.88));
      // Wohngeld: 835,88 im Monat, ohne den Abzug von 30 Prozent fuer Angestellte (§ 16 WoGG)
      expect(wohngeldEinkommen(fall)).toEqual(
        wohngeldEinkommen({ antworten: null, ichAnders: { lohn: '835.88' } }),
      );
      const { text } = ergebnis('buergergeld', fall);
      expect(text).toContain('rund 1.136 Euro');
      expect(text).toContain('300 Euro davon bleiben frei, rund 836 Euro zählen');
      expect(text).toContain('durch das Elterngeld ersetzt');
    }
  });

  it('weniger Stunden: zaehlt beides nur zusammen, wenn der neue Lohn eingetragen ist', () => {
    const antworten = { wochenstunden: 20, nettoNachherCent: '900' };
    const alt = { antworten, ichAnders: ANGESTELLT };
    expect(wohngeldEinkommen(alt)).toEqual(wohngeldEinkommen({ ...alt, antworten: null }));
    expect(ergebnis('wohngeld', alt).text).toContain('ein anderer Lohn');
    // E 1.747,50 − 797,50 = 950 × 65 % = 617,50; frei 300. Der Grundabsetzbetrag enthaelt die 30
    const neu = { antworten, ichAnders: { ...ANGESTELLT, lohn: '900' } };
    const ohne = { ...neu, antworten: null };
    expect(
      rechne(neu).buergergeld!.berechnung.anrechenbaresEinkommenCent! -
        rechne(ohne).buergergeld!.berechnung.anrechenbaresEinkommenCent!,
    ).toBe(cent(317.5));
  });

  it('die Enden der Spanne liegen auf beiden Seiten der Grenze von 600 Euro: Grenzbereich', () => {
    // E 747,50, Satz 67 + 12,6 = 79,6 %: 595,01 — knapp unter dem Mindesteinkommen
    const kiz = rechne({ antworten: { nettoVorherCent: '850' } }).kinderzuschlag!;
    expect(kiz.berechnung.imGrenzbereich).toBe(true);
    expect(kiz.begruendung.erfuellteKriterien.join()).toContain('Es ist knapp');
  });

  it('unsicher: rechnet nichts dazu, sagt es und macht daraus ein Vielleicht', () => {
    const fall = { mitPartner: true, partnerLohn: '1400' };
    const ohne = ergebnis('buergergeld', { ...fall, antworten: null });
    for (const antworten of [
      { einkommenUeberGrenze: 'unsicher' as const },
      { andereLeistung: 'lohnersatz' as const },
      { aufenthaltGesichert: false },
    ]) {
      const ng = ergebnis('buergergeld', { ...fall, antworten });
      expect(ng.text).toContain('Deshalb ist es hier nicht eingerechnet');
      expect(ng.eligible).toBe('vielleicht');
    }
    expect(ohne.eligible).toBe('ja');
  });

  it('nennt Mutterschaftsgeld, Befristung und beim WBS, dass es fehlt', () => {
    const fall = { antworten: { mutterschaftsgeld: true } };
    const { text } = ergebnis('buergergeld', fall);
    expect(text).toContain('Das gilt ab dem 3. Lebensmonat');
    expect(text).toContain('zeitlich begrenzt');
    expect(ergebnis('wbs', fall).text).toContain('Elterngeld haben wir hier nicht dazugerechnet');
    expect(ergebnis('elterngeld', fall).text).toContain('schon eingerechnet');
  });

  describe('Grundsicherung (SGB XII), Paar mit einer erwerbsfaehigen Person', () => {
    const paar = { mitPartner: true, partnerLohn: '0' };
    const krank = { partnerAnders: { erwerbsfaehigkeit: 'neinDauerhaft' as const } };
    const betraege = (fall: Fall) => {
      const a = rechne({ ...paar, ...krank, ...fall });
      return [a.grundsicherung!, a.buergergeld!].map((x) => x.berechnung.bedarfslueckeCent);
    };
    const gs = (fall: Fall) =>
      rechne({ ...paar, ...krank, ...fall }).grundsicherung!.berechnung.betragCent;

    it('Elterngeld der kranken Person: 300 − 250 = 50, ohne die 30 Euro Pauschale', () => {
      // Bedarf 506 + 750 / 3 = 756
      expect(gs({ antworten: null })).toBe(cent(756));
      const antworten = { personId: 'partner', nettoVorherCent: '352.5' };
      expect(gs({ antworten })).toBe(cent(706));
    });

    it('Elterngeld der anderen Person zaehlt nur ueber ihrem Bedarf und dem des Kindes', () => {
      // 1.135,88 − 330 = 805,88; darueber 756 selbst und 357 + 250 − 259 = 348 fuer das Kind
      expect(gs({})).toBe(cent(756));
      // 1.800 − 330 = 1.470; Ueberschuss 1.470 − 756 − 348 = 366, Rest 756 − 366
      expect(gs({ antworten: { nettoVorherCent: '3000' } })).toBe(cent(390));
      // Wie derselbe Betrag als anderes Einkommen: in jeder der beiden Rechnungen genau einmal
      const sonstiges = (netto: string) => ({
        antworten: null,
        ichAnders: {
          einkommen: {
            bruttoMonatlichCent: netto,
            nettoMonatlichCent: netto,
            arten: {
              erwerbstaetigkeitCent: '0',
              renteCent: '0',
              kapitalertraegeCent: '0',
              sonstigeCent: netto,
            },
          },
        },
      });
      expect(betraege({})).toEqual(betraege(sonstiges('835.88')));
      expect(betraege({ antworten: { nettoVorherCent: '3000' } })).toEqual(
        betraege(sonstiges('1500')),
      );
    });
  });

  describe('Unterhaltsvorschuss ab 12: 600 Euro (§ 1 Abs. 1a Satz 1 Nr. 2 UVG)', () => {
    const uvg = (nettoVorherCent: string | null) =>
      ergebnis('unterhaltsvorschuss', {
        kinder: [kind(), kind('2011-01-10', 'gross')],
        antworten: nettoVorherCent === null ? null : { nettoVorherCent },
      });

    it('1.135,88 − 300 = 835,88 reichen: 227 fuer das Baby und 394', () => {
      expect(uvg(null).geschaetzterBetragCent).toBe(cent(227));
      expect(uvg('1850')).toMatchObject({ eligible: 'ja', geschaetzterBetragCent: cent(621) });
      expect(uvg('1850').text).toContain('Bei Kindern ab 12 Jahren');
    });

    it('nur der Teil ueber dem Freibetrag zaehlt: 647,10 − 300 = 347,10 reichen nicht', () => {
      // E 897,50 × 72,1 %; das ganze Elterngeld laege ueber 600
      expect(uvg('1000').geschaetzterBetragCent).toBe(cent(227));
    });

    it('knapp: 900,25 − 300, am unteren Ende der Spanne unter 600 — Grenzbereich', () => {
      const e = uvg('1487.5');
      expect(e.eligible).toBe('vielleicht');
      expect(e.text).toContain('Es ist knapp');
    });

    it('bei kleinen Kindern aendert Elterngeld nichts, dann steht es auch nicht da', () => {
      expect(ergebnis('unterhaltsvorschuss', {}).text).not.toContain('Elterngeld');
    });
  });

  describe('BAföG (§ 1 Nr. 2 Buchst. f BAföG-EinkommensV)', () => {
    const teil = {
      bekannt: true,
      gruppe: 'angestellt',
      einkuenfteJahrCent: '0',
      steuernJahrCent: '0',
    } as const;
    const bafoeg: BafoegAntwortenWire = {
      personId: 'ich',
      ausbildungsart: 'hochschule',
      beginn: '2026-10-01',
      wohnen: 'eigene',
      krankenversicherung: 'studentisch',
      staatsangehoerigkeit: 'deutsch',
      regulaer: 'ja',
      vorherGearbeitet: 'nein',
      eltern: {
        situation: 'verheiratetZusammen',
        teile: [teil, teil],
        geschwisterInAusbildung: 0,
        geschwisterSonstige: 0,
      },
    };
    const studium = { erwerbsstatusPrimaer: 'studium' as const, isStudent: true };
    const fall = { bafoeg, ichAnders: studium };
    const wirkung = (f: Fall) => rechne({ ...fall, ...f }).bafoeg!.bafoegWirkung!;

    it('eigenes: 1.800 − 300 − 389 − 770 = 341 weniger, auch was an andere weitergeht', () => {
      const ohne = wirkung({ antworten: null });
      const hoch = { antworten: { nettoVorherCent: '3000' } };
      expect(wirkung(hoch).mindestensCent).toBe(ohne.mindestensCent - cent(341));
      expect(wirkung(hoch).hoechstensCent).toBe(ohne.hoechstensCent - cent(341));
      // NG: Wer studiert, ist ausgeschlossen; fuer das Baby zaehlt nur, was ueber dem eigenen Bedarf
      // von 563 + 202,68 + 375 = 1.140,68 liegt: 992 − 341 − 100 + 1.500 = 2.051
      const ng = (f: Fall) =>
        rechne({ ...fall, ...f }).buergergeld!.berechnung.anrechenbaresEinkommenCent!;
      expect(ng(hoch) - ng({ antworten: null })).toBe(cent(2051 - 1140.68));
      // 1.135,88 − 300 liegen unter den Freibetraegen
      expect(wirkung({})).toEqual(ohne);
    });

    it('unsicheres Elterngeld macht auch das weitergegebene BAföG unsicher', () => {
      const ohne = wirkung({ antworten: null });
      const offen = wirkung({ antworten: { andereLeistung: 'lohnersatz' } });
      expect(offen.hoechstensCent).toBe(ohne.hoechstensCent);
      // Hoechstens 1.800 + 180: 1.980 − 300 − 1.159 = 521
      expect(offen.mindestensCent).toBe(ohne.mindestensCent - cent(521));
    });

    it('BAföG fuer die eine, Elterngeld fuer die andere Person: beides zaehlt, jedes einmal', () => {
      const paar = { ...fall, mitPartner: true, partnerLohn: '0' };
      const mit = { ...paar, antworten: { personId: 'partner' } };
      expect(rechne(mit).bafoeg!.berechnung).toEqual(
        rechne({ ...paar, antworten: null }).bafoeg!.berechnung,
      );
      const ng = (f: Fall) => rechne(f).buergergeld!.berechnung.anrechenbaresEinkommenCent!;
      expect(ng(mit) - ng({ ...paar, antworten: null })).toBe(cent(805.88));
      const { text } = ergebnis('buergergeld', mit);
      expect(text).toContain('Dein BAföG ist hier mit');
      expect(text).toContain('Das Elterngeld deiner Partnerin oder deines Partners ist hier mit');
    });
  });

  it('nicht ausgewaehlt oder nicht beantwortet: die anderen sieben bleiben genau gleich', () => {
    const fall = { mitPartner: true, kinder: [kind(), kind('2024-03-12', 'gross')] };
    const andere = SYSTEM_KEYS.filter((s) => s !== 'elterngeld');
    const ohne = pruefe(eingabeFuer({ ...fall, systeme: andere, antworten: null }));
    expect(ohne).toHaveLength(7);
    expect(ohne.some((e) => e.eligible === 'ja')).toBe(true);
    expect(pruefe(eingabeFuer({ ...fall, systeme: andere }))).toEqual(ohne);
    const ohneAntwort = pruefe(eingabeFuer({ ...fall, systeme: alle, antworten: null }));
    expect(ohneAntwort.filter((e) => e.system !== 'elterngeld')).toEqual(ohne);
  });
});
