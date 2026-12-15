import { describe, expect, it } from 'vitest';
import {
  BUNDESLAENDER,
  HaushaltEingabeSchema,
  leiteHaushaltAb,
  type Bundesland,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from '../constants/index.js';
import { toResult } from '../ergebnis.js';
import { pruefe } from '../orchestrator.js';
import { LEERER_REFERENZDATEN_PORT } from '../ports/referenzdaten.js';
import { berechneWbs, wbsModul } from './wbs.rules.js';

/*
 * TV 1 bis TV 11 aus docs/module-specs/wbs-recherche-2026-12.md, dort von Hand gerechnet.
 * Stichtag 15.12.2026, Konstanten 2026-01. Betraege in den Erwartungen: Euro.
 */
const k = ladeKonstanten('2026-01');

type PersonWire = HaushaltWire['mitglieder'][number];

/** id 'a' = antragstellend, 'b' = Partner, 'k…' = Kind mit Kindergeld */
function person(id: string, geburtsdatum: string, mehr: Partial<PersonWire> = {}): PersonWire {
  return {
    id,
    geburtsdatum,
    istHauptantragsteller: id === 'a',
    istPartnerDesHauptantragstellers: id === 'b',
    istKind: id.startsWith('k'),
    erwerbsstatusPrimaer: 'sonstiges',
    isEmployed: false,
    isSelfEmployed: false,
    isStudent: false,
    isRetired: false,
    isUnemployed: false,
    hasDisability: false,
    einkommen: einkommen(0),
    vermoegenCent: '0',
    ...(id.startsWith('k') ? { kindergeldWirdBezogen: true } : {}),
    ...mehr,
  };
}

function einkommen(
  brutto: number,
  art: 'erwerbstaetigkeitCent' | 'renteCent' = 'erwerbstaetigkeitCent',
) {
  return {
    bruttoMonatlichCent: String(brutto),
    nettoMonatlichCent: String(brutto),
    arten: {
      erwerbstaetigkeitCent: '0',
      renteCent: '0',
      kapitalertraegeCent: '0',
      sonstigeCent: '0',
      [art]: String(brutto),
    },
  };
}

const lohn = (brutto: number, sonderzahlungen = 0): Partial<PersonWire> => ({
  erwerbsstatusPrimaer: 'angestellt',
  isEmployed: true,
  einkommen: einkommen(brutto),
  sonderzahlungenJahrCent: String(sonderzahlungen),
});
const rente = (brutto: number): Partial<PersonWire> => ({
  erwerbsstatusPrimaer: 'rente',
  isRetired: true,
  einkommen: einkommen(brutto, 'renteCent'),
});
const gewinn = (brutto: number): Partial<PersonWire> => ({
  erwerbsstatusPrimaer: 'selbststaendig',
  isSelfEmployed: true,
  einkommen: einkommen(brutto),
});

const ich = (mehr: Partial<PersonWire> = {}, geburtsdatum = '1980-05-14') =>
  person('a', geburtsdatum, mehr);
const partner = (mehr: Partial<PersonWire> = {}, geburtsdatum = '1980-08-20') =>
  person('b', geburtsdatum, mehr);
const kind = (id: string, geburtsdatum = '2018-03-01', mehr: Partial<PersonWire> = {}) =>
  person(id, geburtsdatum, { erwerbsstatusPrimaer: 'schulisch', ...mehr });

function haushaltsEingabe(bundesland: Bundesland, mitglieder: PersonWire[], stichtag: string) {
  return HaushaltEingabeSchema.parse({
    pruefungsStichtag: stichtag,
    mitglieder,
    wohnsituation: {
      plz: '12345',
      wohnort: 'Musterstadt',
      bundesland,
      wohnverhaeltnis: 'miete',
      kaltmieteCent: '600',
      nebenkostenCent: '100',
      heizkostenCent: '80',
      wohnflaecheQm: 60,
    },
  } satisfies HaushaltWire);
}

function berechne(
  bundesland: Bundesland,
  mitglieder: PersonWire[],
  o: { stichtag?: string; version?: string } = {},
) {
  const konstanten = ladeKonstanten(o.version ?? '2026-01');
  const haushalt = leiteHaushaltAb(
    haushaltsEingabe(bundesland, mitglieder, o.stichtag ?? '2026-12-15'),
  );
  const ausgabe = wbsModul.berechne({
    haushalt,
    konstanten,
    referenzdaten: LEERER_REFERENZDATEN_PORT,
    systemSpecificAnswers: {},
  });
  const ergebnis = toResult(wbsModul, ausgabe, konstanten.version);
  const regel = konstanten.wbs[bundesland];
  const rechnung = regel ? berechneWbs(haushalt, regel, konstanten) : undefined;
  return {
    status: ergebnis.eligible,
    ergebnis,
    einkommen: rechnung && rechnung.einkommenCent / 100,
    mindestens: rechnung && rechnung.mindestensCent / 100,
    grenzen: rechnung?.stufen.map((s) => s.grenzeCent / 100),
    text: [
      ...ergebnis.begruendung.erfuellteKriterien,
      ...ergebnis.begruendung.nichtErfuellteKriterien,
    ].join(' | '),
  };
}

describe('Testvektoren der Recherche', () => {
  it('TV 1: Berlin, allein, 2.400 Euro -> WBS 180, nicht 160', () => {
    const r = berechne('BE', [ich(lohn(2400))]);
    expect(r.einkommen).toBe(19299);
    expect(r.grenzen).toEqual([12000, 16800, 19200, 21600, 26400]);
    expect(r.status).toBe('ja');
    expect(r.text).toContain('Deine Stufe: WBS 180');
  });

  it('TV 2: NRW, Paar mit zwei Kindern -> nur Gruppe B, also "vielleicht"', () => {
    const r = berechne('NW', [ich(lohn(5000)), partner(lohn(1500)), kind('k1'), kind('k2')]);
    // Die 4.000 Euro fuer Ehepaare sind bei vier Personen nicht bekannt, nur moeglich
    expect(r.einkommen).toBe(48345.6);
    expect(r.einkommen! - 4000).toBeCloseTo(44345.6, 2);
    expect(r.grenzen).toEqual([43130, 60382]);
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('Einkommensgruppe B');
    expect(r.text).toContain('Ehe: 4.000 Euro');
    expect(r.text).toContain('Kinderbetreuung');
  });

  it('TV 3: Hessen, alleinerziehend -> mittlere Einkommen, also "vielleicht"', () => {
    const mitKind = (brutto: number) =>
      berechne('HE', [
        ich(lohn(brutto)),
        kind('k1', '2018-03-01', { unterhaltErhaltenCent: '299' }),
      ]);
    const r = mitKind(4200);
    expect(r.einkommen).toBe(32807);
    expect(r.grenzen).toEqual([31489, 37602]);
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('Grenze für mittlere Einkommen');

    const variante = mitKind(3100);
    expect(variante.einkommen).toBe(23567);
    expect(variante.status).toBe('ja');
  });

  it('TV 4: Sachsen, Rente -> nur 10 % Pauschalabzug, nicht 30', () => {
    const r = berechne('SN', [ich(rente(1900), '1950-01-01')]);
    expect(r.einkommen).toBe(20428.2);
    expect(r.grenzen?.[0]).toBe(20520);
    expect(r.status).toBe('ja');
  });

  it('TV 5: Hamburg, der Kinderbetrag gilt nur fuer Kinder', () => {
    const mitKind = berechne('HH', [ich(lohn(4400)), partner(), kind('k1')]);
    expect(mitKind.einkommen).toBe(36099);
    expect(mitKind.grenzen?.[0]).toBe(36960);
    expect(mitKind.status).toBe('ja');
    expect(mitKind.text).toContain('1. Förderweg');

    // Volljaehrig, ohne Kindergeld: eine Person mehr, aber kein Kind (§ 32 EStG)
    const dreiErwachsene = berechne('HH', [
      ich(lohn(4400)),
      partner(),
      kind('k1', '1998-01-01', { kindergeldWirdBezogen: false, erwerbsstatusPrimaer: 'sonstiges' }),
    ]);
    expect(dreiErwachsene.grenzen?.slice(0, 2)).toEqual([35360, 44200]);
    expect(dreiErwachsene.status).toBe('ja');
    expect(dreiErwachsene.text).toContain('2. Förderweg');
  });

  it('TV 6: Bayern, Paar -> "vielleicht", weil das Ehedatum fehlt', () => {
    const r = berechne('BY', [ich(lohn(3400)), partner(lohn(2000))]);
    expect(r.einkommen).toBe(43638);
    expect(r.grenzen).toEqual([43200]);
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('Ehe: 5.000 Euro');
    expect(r.text).toContain('7 Jahren');
  });

  it('TV 7: Baden-Wuerttemberg ohne Pauschalabzug', () => {
    const r = berechne('BW', [ich(lohn(3000)), partner(lohn(2400))]);
    expect(r.einkommen).toBe(62340);
    expect(r.grenzen).toEqual([60350]);
    // Recherche: "nein; mit Schwerbehinderung ja" (Grenze 63.900). Nicht abgefragt -> vielleicht
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('3.550 Euro');

    const allein = berechne('BW', [ich(lohn(5000))]);
    expect(allein.einkommen).toBe(58770);
    expect(allein.status).toBe('ja');
  });

  it('TV 8: Rheinland-Pfalz rundet die Grenze auf volle 100 Euro auf', () => {
    const r = berechne('RP', [ich(lohn(4470)), partner(), kind('k1')]);
    expect(r.einkommen).toBe(36687);
    expect(r.grenzen?.[0]).toBe(36700);
    expect(r.status).toBe('ja');
    expect(r.text).toContain('wenn alle im Haushalt Wohngeld');
  });

  it('TV 9: Bremen seit 14.10.2026 mit +70 %; davor keine Aussage', () => {
    const haushalt = [ich(lohn(2450))];
    const neu = berechne('HB', haushalt, { stichtag: '2026-10-14' });
    expect(neu.einkommen).toBe(19719);
    expect(neu.grenzen).toEqual([13200, 20400]);
    expect(neu.status).toBe('ja');
    expect(neu.text).toContain('nur geförderte Neubau- und Modernisierungswohnungen');
    // Die alten Grenzen (+60 %) sind nicht hinterlegt: lieber keine Aussage als die falsche
    expect(berechne('HB', haushalt, { stichtag: '2026-10-13' }).status).toBe('nicht_pruefbar');
  });

  it('TV 10: Schleswig-Holstein, amtliche Summe und 1.000 Euro je Kind', () => {
    const r = berechne('SH', [ich(lohn(5700)), partner(), kind('k1'), kind('k2')]);
    expect(r.einkommen).toBe(45019);
    expect(r.grenzen?.[0]).toBe(45500);
    expect(r.status).toBe('ja');
  });

  it('TV 11: Mecklenburg-Vorpommern, darunter "ja", darueber "vielleicht"', () => {
    const unter = berechne('MV', [ich(lohn(2100))]);
    expect(unter.einkommen).toBe(16779);
    expect(unter.grenzen).toEqual([16800]);
    expect(unter.status).toBe('ja');
    const ueber = berechne('MV', [ich(lohn(2200))]);
    expect(ueber.einkommen).toBe(17619);
    expect(ueber.status).toBe('vielleicht');
  });
});

describe('Grenze und Stufen', () => {
  it('genau auf der Grenze ist noch "ja", ein Cent darueber nicht mehr', () => {
    // BW ohne Pauschalabzug: 60.350 + 1.230 Werbungskosten = 61.580 Jahresbrutto
    const bw = (sonder: string) =>
      berechne('BW', [ich({ ...lohn(5000), sonderzahlungenJahrCent: sonder })]);
    expect(bw('1580').einkommen).toBe(60350);
    expect(bw('1580').status).toBe('ja');
    expect(bw('1580,01').einkommen).toBe(60350.01);
    // Nur hoehere Werbungskosten koennten noch helfen; dafuer gelten 5 % der Grenze
    expect(bw('1580,01').status).toBe('vielleicht');
    expect(bw('1580,01').text).toContain('Werbungskosten');
    expect(bw('4597,50').status).toBe('vielleicht');
    expect(bw('4597,51').status).toBe('nein');
  });

  it('nennt die niedrigste Stufe', () => {
    // (18.000 − 1.230) × 0,7 = 11.739 <= 12.000
    expect(berechne('BE', [ich(lohn(1500))]).text).toContain('Deine Stufe: WBS 100');
  });

  it('Sonderzahlungen zaehlen zum Jahreslohn und heben die Stufe', () => {
    // (28.800 + 4.800 − 1.230) × 0,7 = 22.659 -> ueber 21.600
    const r = berechne('BE', [ich(lohn(2400, 4800))]);
    expect(r.einkommen).toBe(22659);
    expect(r.text).toContain('Deine Stufe: WBS 220');
  });

  it('weit ueber jeder Grenze: "nein", ohne Betrag und mit dem Hinweis auf andere Laender', () => {
    const r = berechne('NW', [ich(lohn(9000))]);
    expect(r.status).toBe('nein');
    expect(r.ergebnis.geschaetzterBetragCent).toBeUndefined();
    expect(r.ergebnis.betragSpanne).toBeUndefined();
    expect(r.text).toContain('anderes Land');
  });

  it('SH: eine nicht belegte Zusammensetzung ergibt nie "nein"', () => {
    const mitDrei = (brutto: number) =>
      berechne('SH', [ich(lohn(brutto)), kind('k1'), kind('k2'), kind('k3')]);
    // sicher: die Grenze fuer 2 Erwachsene + 2 Kinder
    expect(mitDrei(4000).grenzen?.[0]).toBe(45500);
    expect(mitDrei(4000).status).toBe('ja');
    const ueber = mitDrei(12000);
    expect(ueber.status).toBe('vielleicht');
    expect(ueber.text).toContain('amtliche Tabelle keinen Wert');
  });

  it.each(['TH', 'ST', 'MV'] as const)('%s: nie "nein", auch bei hohem Einkommen', (land) => {
    expect(berechne(land, [ich(lohn(1500))]).status).toBe('ja');
    expect(berechne(land, [ich(lohn(9000))]).status).toBe('vielleicht');
  });

  it('Saarland: nicht pruefbar, mit Erklaerung', () => {
    const r = berechne('SL', [ich(lohn(1000))]);
    expect(r.status).toBe('nicht_pruefbar');
    expect(r.ergebnis.datenluecken?.[0]).toContain('Wohnungsamt');
  });

  it('jedes Land liefert eine Aussage und ohne Einkommen nie ein "nein"', () => {
    for (const land of BUNDESLAENDER) {
      expect(berechne(land, [ich()]).status, land).toBe(land === 'SL' ? 'nicht_pruefbar' : 'ja');
    }
  });
});

describe('Abzuege und Freibetraege', () => {
  it('Rente knapp ueber der Grenze: "vielleicht", weil gezahlte Steuer weitere 10 % bringt', () => {
    const r = berechne('BY', [ich(rente(2700), '1950-01-01')]);
    expect(r.einkommen).toBe(29068.2); // (32.400 − 102) × 0,9
    expect(r.mindestens).toBe(21838.4); // × 0,8 = 25.838,40 − 4.000 Behinderung
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('Einkommensteuer');
  });

  it('NRW: 4.000 Euro fuer jeden Zwei-Personen-Haushalt, auch allein mit Kind', () => {
    // (36.000 − 1.230) × 0,64 = 22.252,80
    expect(berechne('NW', [ich(lohn(3000)), kind('k1')]).einkommen).toBe(18252.8);
  });

  it('NRW: die Ausbildungsverguetung eines Kindes zaehlt nicht, in Hamburg schon', () => {
    const azubi = kind('k1', '2008-03-01', {
      erwerbsstatusPrimaer: 'ausbildung',
      einkommen: einkommen(1000),
    });
    expect(berechne('NW', [ich(), azubi]).einkommen).toBe(0);
    // (12.000 − 1.230) × 0,8
    expect(berechne('HH', [ich(), azubi]).einkommen).toBe(8616);
    // Hessen: bis 3.000 Euro frei, dazu 4.000 je Haushalt mit Kind
    expect(berechne('HE', [ich(), azubi]).einkommen).toBe(1616);
  });

  it('gezahlter Unterhalt: ohne Titel gedeckelt, mit Titel voll; BW deckelt immer', () => {
    const zahlt = (festgelegt: boolean): Partial<PersonWire> => ({
      ...lohn(3000),
      unterhaltGezahlt: { betragMonatlichCent: '500', empfaenger: 'kind', festgelegt },
    });
    // (36.000 − 1.230) × 0,7 = 24.339
    expect(berechne('BE', [ich(zahlt(false))]).einkommen).toBe(21339);
    expect(berechne('BE', [ich(zahlt(true))]).einkommen).toBe(18339);
    expect(berechne('BW', [ich(zahlt(true))]).einkommen).toBe(31770);
  });

  it('BW: Entlastungsbetrag fuer Alleinerziehende, 4.260 plus 240 je weiterem Kind', () => {
    expect(berechne('BW', [ich(lohn(3000)), kind('k1')]).einkommen).toBe(30510);
    expect(berechne('BW', [ich(lohn(3000)), kind('k1'), kind('k2')]).einkommen).toBe(30270);
  });

  it('Einnahmen unklarer Herkunft: im "ja" voll, im "nein" gar nicht', () => {
    const r = berechne('NW', [
      ich({ erwerbsstatusPrimaer: 'elternzeit', einkommen: einkommen(5000) }),
    ]);
    expect(r.einkommen).toBe(60000);
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('Elterngeld');
  });

  it('Studierende sind nicht ausgeschlossen', () => {
    const r = berechne('BE', [
      ich(
        { erwerbsstatusPrimaer: 'studium', isStudent: true, einkommen: einkommen(900) },
        '2003-01-01',
      ),
    ]);
    expect(r.status).toBe('ja');
  });

  it('kippt moeglicher Unterhaltsvorschuss das Ergebnis, ist es "vielleicht"', () => {
    // BY, 1 + 1: Grenze 46.400; (67.200 − 1.230) × 0,7 = 46.179; UVG 299 × 12 = 3.588
    const r = berechne('BY', [ich(lohn(5600)), kind('k1')]);
    expect(r.einkommen).toBe(46179);
    expect(r.status).toBe('vielleicht');
    expect(r.text).toContain('3.588 Euro');
  });

  it('Selbststaendige: in Brandenburg nicht pruefbar, sonst mit dem Gewinn', () => {
    expect(berechne('BB', [ich(gewinn(1000))]).status).toBe('nicht_pruefbar');
    const r = berechne('BE', [ich(gewinn(1500))]);
    expect(r.einkommen).toBe(14400); // 18.000 × 0,8, kein Pauschbetrag
    expect(r.text).toContain('Gewinn eines abgeschlossenen Jahres');
  });

  it('hohe Ersparnisse machen in Baden-Wuerttemberg aus "ja" ein "vielleicht"', () => {
    const mit = (vermoegenCent: string) =>
      berechne('BW', [ich({ ...lohn(2000), vermoegenCent })]).status;
    expect(mit('150874')).toBe('ja');
    expect(mit('150875')).toBe('vielleicht');
  });
});

describe('Auskuenfte', () => {
  it('nennt Groesse und Dauer nur, wo sie belegt sind', () => {
    const hb = berechne('HB', [ich(lohn(1500)), kind('k1')]).text;
    expect(hb).toContain('70 Quadratmeter'); // allein mit einem Kind
    expect(hb).toContain('gilt ein Jahr');
    expect(berechne('HH', [ich(lohn(1500))]).text).toContain('gilt zwei Jahre');
    const by = berechne('BY', [ich(lohn(1500))]).text;
    expect(by).not.toContain('Quadratmeter');
    expect(by).not.toContain('Der WBS gilt');
  });

  it('2027: weist in SH bei "nein" auf moegliche neue Grenzen hin', () => {
    const r = berechne('SH', [ich(lohn(9000))], { stichtag: '2027-01-02', version: '2027-01' });
    expect(r.status).toBe('nein');
    expect(r.text).toContain('bisherigen');
  });

  it('laeuft im Orchestrator in eigener Gruppe, ohne Betrag', () => {
    const ergebnisse = pruefe({
      haushalt: haushaltsEingabe('BE', [ich(lohn(2400))], '2026-12-15'),
      interessierendeSysteme: ['wbs'],
      referenzdaten: LEERER_REFERENZDATEN_PORT,
      rechtsstandVersion: k.version,
    });
    expect(ergebnisse.map((e) => [e.system, e.eligible])).toEqual([['wbs', 'ja']]);
    expect(ergebnisse[0]).not.toHaveProperty('geschaetzterBetragCent');
  });
});
