import type { Konstanten, WbsGrundwerte, WbsLandesregel, WbsSummen } from './typen.js';

/**
 * Wohnberechtigungsschein: Einkommensgrenzen und Einkommensregeln je Land.
 *
 * EINE Tabelle fuer die Sets 2026-01 und 2027-01 — die Werte sind gleich. Aendert ein Land
 * seine Grenzen, ueberschreibt das neue Set nur diese Zeile:
 * `wbs: { ...WBS_LAENDER, SH: { … } }`. Anstehende Pruefungen: `vorbehalte` in 2027-01.ts.
 *
 * Quellen mit Adressen: docs/module-specs/wbs-recherche-2026-12.md. Status der Werte:
 *   [P] Primaerquelle gelesen · [N] aus amtlicher Tabelle nachgerechnet
 *   [A] Normtext nur auf einem nichtamtlichen Spiegel gelesen
 * Werte, die nur aus Sekundaerquellen stammen ([S]), stehen NICHT hier.
 *
 * Alles JAHRESbetraege in Cent.
 */

/** § 9 Abs. 2 WoFG [P] — darauf rechnen BE, HB, MV und ST ihre Prozentsaetze */
const BUND: WbsGrundwerte = {
  p1Cent: 1200000,
  p2Cent: 1800000,
  jeWeitereCent: 410000,
  jeKindCent: 50000,
};

/** § 8 HmbWoFG: 12.000/18.000 [P]; Zuschlaege 4.100/1.000 [A], nachgerechnet [N] */
const HAMBURG: WbsGrundwerte = { ...BUND, jeKindCent: 100000 };

/** § 13 WFNG NRW, NRW.BANK [P] — 01.01.2025 bis 31.12.2027 */
const NRW: WbsGrundwerte = {
  p1Cent: 2354000,
  p2Cent: 2835000,
  jeWeitereCent: 653000,
  jeKindCent: 86000,
};

/** § 22 Abs. 2 bis 4 BbgWoFG [P] — ab 01.01.2024, naechste Anpassung 01.01.2028 */
const BRANDENBURG: WbsGrundwerte = {
  p1Cent: 1850000,
  p2Cent: 2600000,
  jeWeitereCent: 580000,
  jeKindCent: 200000,
};

/** § 3 Abs. 2 NWoFG [A] — Spiegel, Stand 21.07.2026; im Landesportal gegenlesen */
const NIEDERSACHSEN: WbsGrundwerte = {
  p1Cent: 2125000,
  p2Cent: 2875000,
  jeWeitereCent: 375000,
  jeKindCent: 375000,
};

/** § 13 Abs. 2, 3 LWoFG, MinBl. 2025 S. 609 [P] — ab 01.01.2026, naechste 01.01.2029 */
const RHEINLAND_PFALZ: WbsGrundwerte = {
  p1Cent: 1999891,
  p2Cent: 2866510,
  jeWeitereCent: 666631,
  jeKindCent: 133325,
};

/**
 * SHWoFG-DVO Anlage 1 [P] — ab 06.01.2026. Nur die amtlichen Summen: Die Formel dahinter
 * ist nicht amtlich belegt. Was hier fehlt (z. B. 1 Erwachsener + 3 Kinder), rechnet das
 * Modul ueber den naechstkleineren belegten Haushalt; darueber gibt es kein "nein".
 */
const SCHLESWIG_HOLSTEIN: WbsSummen = {
  summen: [
    { erwachsene: 1, kinder: 0, cent: 2300000 },
    { erwachsene: 2, kinder: 0, cent: 3200000 },
    { erwachsene: 1, kinder: 1, cent: 3280000 },
    { erwachsene: 2, kinder: 1, cent: 3770000 },
    { erwachsene: 1, kinder: 2, cent: 3860000 },
    { erwachsene: 2, kinder: 2, cent: 4550000 },
    { erwachsene: 2, kinder: 3, cent: 5320000 },
  ],
};

function mal<G extends WbsGrundwerte | WbsSummen>(grenze: G, prozent: number): G {
  const teil = (cent: number) => Math.round((cent * prozent) / 100);
  if ('summen' in grenze) {
    return { ...grenze, summen: grenze.summen.map((s) => ({ ...s, cent: teil(s.cent) })) };
  }
  return {
    ...grenze,
    p1Cent: teil(grenze.p1Cent),
    p2Cent: teil(grenze.p2Cent),
    jeWeitereCent: teil(grenze.jeWeitereCent),
    jeKindCent: teil(grenze.jeKindCent),
  };
}

const REGEL = 'Einkommensgrenze';
const unterhalt = (kind: number, exPartner: number, andere: number) => ({
  kind: kind * 100,
  exPartner: exPartner * 100,
  andere: andere * 100,
});

/**
 * §§ 20 bis 24 WoFG [P] — gilt in BE, HB, MV, SN und ST. § 24 Abs. 1: Nr. 1/2 Behinderung
 * (hoechster Betrag 4.500 Euro), Nr. 3 junge Ehepaare bis Ende des 5. Kalenderjahres, Nr. 4
 * Alleinerziehende, Nr. 5 eigenes Einkommen eines Kindes. § 24 Abs. 2: Unterhalt. § 27 Abs. 2:
 * ein Jahr gueltig.
 */
const BUNDESRECHT = {
  satzProzentJeZahlungsart: 10,
  unterhaltHoechstensCent: unterhalt(3000, 6000, 3000),
  freibetraege: {
    alleinerziehend: { jeKindCent: 60000, unterJahren: 12, nurErwerbstaetig: true },
    kindeseinkommenHoechstensCent: 60000,
  },
  nichtAbgefragt: {
    behinderung: {
      cent: 450000,
      wer: 'bei einem Grad der Behinderung von 100, ab 80 mit Pflegebedarf zu Hause (darunter mit Pflegebedarf bis 2.100 Euro)',
    },
    ehe: {
      cent: 400000,
      wer: 'wenn ihr beide unter 40 seid und seit höchstens 5 Jahren verheiratet oder verpartnert',
      beideUnterJahren: 40,
    },
  },
  gueltigkeit: 'ein Jahr',
} as const satisfies Partial<WbsLandesregel>;

const GDB_50 = 'ab einem Grad der Behinderung von 50';
const GDB_50_ODER_PFLEGE = `${GDB_50} oder bei Pflegebedürftigkeit (ab Pflegegrad 2)`;

export const WBS_LAENDER: Konstanten['wbs'] = {
  /**
   * § 10 Abs. 3 LWoFG, Erlass MLW v. 01.12.2025 [P]: Bezugsgroesse 71.000 Euro − 15 %, ab der
   * 3. Person +9.000. Je schwerbehinderter Person ab zwei Personen 5 Punkte weniger Abzug.
   * Einkommen: § 12 LWoFG, Hinweise MLW v. 26.06.2023 [P] — Brutto nach Werbungskosten, KEIN
   * Pauschalabzug; Entlastungsbetrag nach § 24b EStG (heute 4.260 + 240 Euro je weiterem Kind);
   * Unterhalt an andere Personen als Kind oder Ex-Partner regeln die Hinweise nicht.
   * Vermoegen: Hinweise S. 79, Ablehnung ab dem 2,5-Fachen der Grenze.
   */
  BW: {
    stufen: [
      {
        name: REGEL,
        grenze: { p1Cent: 6035000, p2Cent: 6035000, jeWeitereCent: 900000, jeKindCent: 0 },
      },
    ],
    gueltigAb: '2025-12-01',
    anpassungMoeglichAb: '2027-01-01',
    satzProzentJeZahlungsart: 0,
    unterhaltHoechstensCent: unterhalt(3000, 6000, 0),
    unterhaltDeckelAuchMitTitel: true,
    freibetraege: { alleinerziehend: { jeKindCent: 24000, erstesKindZusaetzlichCent: 402000 } },
    nichtAbgefragt: {
      behinderung: {
        cent: 355000,
        wer: 'bei anerkannter Schwerbehinderung und besonderem Wohnbedarf',
        abPersonen: 2,
      },
    },
    vermoegenFaktor: 2.5,
    flaeche: { qm: [45, 60, 75, 90, 105], jeWeitereQm: 15 }, // DH 2010 [P]
  },

  /**
   * Art. 11, 14 Abs. 3 BayWoFG [P], ab 01.05.2018. Einkommen Art. 5 bis 7, § 2 DVWoR [P].
   * § 2a DVWoR: Fuer aeltere Wohnungen gelten je nach Foerderentscheidung niedrigere Grenzen.
   */
  BY: {
    stufen: [
      {
        name: 'Grenze für den allgemeinen WBS',
        grenze: { p1Cent: 2830000, p2Cent: 4320000, jeWeitereCent: 1070000, jeKindCent: 320000 },
      },
    ],
    gueltigAb: '2018-05-01',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(4000, 6000, 4000),
    freibetraege: {},
    nichtAbgefragt: {
      behinderung: { cent: 400000, wer: GDB_50 },
      ehe: {
        cent: 500000,
        wer: 'wenn ihr seit höchstens 7 Jahren verheiratet oder verpartnert seid',
      },
    },
    zeitraum: 'letzte12Monate',
    hinweise: [
      'In Bayern gelten für manche geförderten Wohnungen niedrigere Grenzen, zum Beispiel für ältere. In Städten mit großer Wohnungsnot schlägt das Amt dich für eine Wohnung vor, statt dass du frei suchst.',
    ],
  },

  /** § 9 Abs. 2 WoFG + 40 %, § 1 der Berliner VO v. 10.03.2020, zuletzt 3. AendV v. 07.01.2025 [P] */
  BE: {
    ...BUNDESRECHT,
    stufen: [100, 140, 160, 180, 220].map((p) => ({ name: `WBS ${p}`, grenze: mal(BUND, p) })),
    gueltigAb: '2025-01-07',
    einRaumJePerson: true, // berlin.de, Wohnberechtigungsschein [P]
  },

  /**
   * Regelstufe § 22 BbgWoFG; je Foerderbestimmung bis +100 % (§ 1 BbgWoFEGV) [P].
   * Einkommen §§ 23 bis 26: wie Wohngeld, letzte 12 Monate. § 25: Bei Selbststaendigen zaehlt
   * der Durchschnitt der letzten zwei Wirtschaftsjahre — das fragt der Wizard nicht.
   */
  BB: {
    stufen: [
      { name: REGEL, grenze: BRANDENBURG },
      {
        name: 'erhöhte Grenze (bis 100 % darüber)',
        grenze: mal(BRANDENBURG, 200),
        nurBestimmteWohnungen: true,
      },
    ],
    gueltigAb: '2024-01-01',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(3000, 6000, 3000),
    freibetraege: { alleinerziehend: { jeKindCent: 60000, nurErwerbstaetig: true } },
    nichtAbgefragt: { behinderung: { cent: 450000, wer: GDB_50 } },
    selbststaendigNichtPruefbar:
      'In Brandenburg zählt bei Selbstständigen der Durchschnittsgewinn der letzten zwei Wirtschaftsjahre. Den fragen wir nicht ab',
    gueltigkeit: 'ein Jahr, in Einzelfällen zwei Jahre', // § 14 BbgWoFG
    zeitraum: 'letzte12Monate',
  },

  /**
   * § 9 Abs. 2, 3 WoFG, § 1 VO v. 18.05.2009 i.d.F. v. 07.10.2026 (Brem.GBl. Nr. 104): +70 % ab
   * 14.10.2026 [P]. "Uneingeschraenkt" bis +10 %: Erlaeuterung Stand Juli 2023 [P], uebertragen.
   */
  HB: {
    ...BUNDESRECHT,
    stufen: [
      { name: 'uneingeschränkter WBS', grenze: mal(BUND, 110) },
      {
        name: 'WBS für Neubau- und Modernisierungswohnungen',
        grenze: mal(BUND, 170),
        bedeutung:
          'Damit kommen nur geförderte Neubau- und Modernisierungswohnungen infrage, nicht alle Sozialwohnungen.',
      },
    ],
    gueltigAb: '2026-10-14',
    flaeche: { qm: [50, 60, 75, 85, 95], jeWeitereQm: 10, alleinerziehendMitEinemKindQm: 70 },
  },

  /**
   * § 8 HmbWoFG mit +60/+100/+140 %, hamburg.de [P] und Bruttotabelle [N]; Datum der
   * +60-%-Verordnung nicht ermittelt, deshalb kein gueltigAb. Einkommen § 13 HmbWoFG (wie
   * Wohngeld), Freibetraege § 12: [A], Spiegel Stand 2013. Vermoegen: Fachanweisung 4.7.1.
   */
  HH: {
    stufen: [
      { name: '1. Förderweg', grenze: mal(HAMBURG, 160) },
      { name: '2. Förderweg', grenze: mal(HAMBURG, 200) },
      { name: '3. Förderweg', grenze: mal(HAMBURG, 240) },
    ],
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(4000, 6000, 4000),
    freibetraege: {},
    nichtAbgefragt: { behinderung: { cent: 400000, wer: GDB_50 } },
    vermoegenFaktor: 10,
    gueltigkeit: 'zwei Jahre',
    zeitraum: 'letzte12Monate',
    flaeche: { qm: [50, 60, 75, 90, 105], jeWeitereQm: 15 },
  },

  /**
   * § 5 Abs. 1 Nr. 1 HWoFG, Richtlinie 2026 Nr. 4.1 [P]; mittlere Einkommen § 5 Abs. 5 [P].
   * Einkommen §§ 6, 7: eigener Katalog, 200 Euro Pauschale auf Unterhalt, 4.000 Euro je
   * Haushalt mit Kind, bis 3.000 Euro eigenes Einkommen eines Kindes von 16 bis 24.
   */
  HE: {
    stufen: [
      {
        name: REGEL,
        grenze: { p1Cent: 2014600, p2Cent: 3056500, jeWeitereCent: 694800, jeKindCent: 92400 },
      },
      {
        name: 'Grenze für mittlere Einkommen',
        grenze: { p1Cent: 2417500, p2Cent: 3667800, jeWeitereCent: 833800, jeKindCent: 92400 },
        nurBestimmteWohnungen: true,
      },
    ],
    gueltigAb: '2026-01-01',
    satzProzentJeZahlungsart: 10,
    unterhaltPauschaleCent: 20000,
    unterhaltHoechstensCent: unterhalt(4000, 8000, 4000),
    freibetraege: {
      haushaltMitKindCent: 400000,
      alleinerziehend: { jeKindCent: 100000, unterJahren: 12, nurErwerbstaetig: true },
      kindeseinkommenHoechstensCent: 300000,
    },
    nichtAbgefragt: { behinderung: { cent: 400000, wer: GDB_50 } },
    gueltigkeit: 'ein Jahr, bei gleichbleibendem Einkommen zwei Jahre', // § 17 HWoFG
    zeitraum: 'vorjahr',
  },

  /**
   * Bis Juli 2026: § 9 WoFG + 40 % (Landtags-Drs. 8/3443 [P], EinkGrenzVO [A]). Die Verordnung
   * vom Juli 2026 ist nicht gelesen; die alten Werte sind deshalb nur die sichere Untergrenze.
   */
  MV: {
    ...BUNDESRECHT,
    stufen: [{ name: REGEL, grenze: mal(BUND, 140) }],
    ungeklaertDarueber:
      'Mecklenburg-Vorpommern hat die Grenzen im Juli 2026 geändert. Die neuen, vermutlich höheren Werte liegen uns noch nicht vor.',
  },

  /**
   * Stufen +20/+60 % je Foerderentscheidung: § 4 DVO-NWoFG [P]. Einkommen §§ 2, 3 DVO-NWoFG v.
   * 30.07.2025 [P]: Katalog des Wohngeldgesetzes, Prognose der naechsten 12 Monate.
   */
  NI: {
    stufen: [
      { name: REGEL, grenze: NIEDERSACHSEN },
      {
        name: 'erhöhte Grenze (bis 60 % darüber)',
        grenze: mal(NIEDERSACHSEN, 160),
        nurBestimmteWohnungen: true,
      },
    ],
    gueltigAb: '2025-09-01',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(4000, 6000, 4000),
    freibetraege: { alleinerziehend: { jeKindCent: 100000, unterJahren: 18 } },
    nichtAbgefragt: { behinderung: { cent: 400000, wer: GDB_50_ODER_PFLEGE } },
  },

  /**
   * Gruppe B = +40 %. Einkommen §§ 14, 15 WFNG NRW [P]: 12 % je Zahlungsart, 102 Euro Pauschale
   * auf Unterhalt, 4.000 Euro fuer jeden Zwei-Personen-Haushalt und fuer Ehepaare; Behinderung
   * und Pflege 330 bis 5.830 Euro; Kinderbetreuung wie § 10 Abs. 1 Nr. 5 EStG.
   */
  NW: {
    stufen: [
      { name: 'Einkommensgruppe A', grenze: NRW },
      { name: 'Einkommensgruppe B', grenze: mal(NRW, 140), nurBestimmteWohnungen: true },
    ],
    gueltigAb: '2025-01-01',
    satzProzentJeZahlungsart: 12,
    unterhaltPauschaleCent: 10200,
    ausbildungsverguetungKindZaehltNicht: true,
    unterhaltHoechstensCent: unterhalt(4000, 8000, 4000),
    freibetraege: { zweiPersonenCent: 400000 },
    nichtAbgefragt: {
      behinderung: {
        cent: 583000,
        wer: 'gestaffelt nach Grad der Behinderung und Pflegegrad',
      },
      ehe: { cent: 400000, wer: 'wenn ihr verheiratet oder verpartnert seid', abPersonen: 3 },
      kinderbetreuung: { jeKindCent: 480000, unterJahren: 14 },
    },
    gueltigkeit: 'ein Jahr', // § 18 WFNG NRW
    zeitraum: 'vorjahr',
  },

  /**
   * Foerderung bis +60 % (VV Mietwohnraumfoerderung Nr. 6.1) [P]. Einkommen § 14 LWoFG (wie
   * Wohngeld), Freibetraege § 15: [A], Spiegel Stand 13.06.2023.
   */
  RP: {
    stufen: [
      { name: REGEL, grenze: RHEINLAND_PFALZ },
      {
        name: 'erhöhte Grenze (bis 60 % darüber)',
        grenze: mal(RHEINLAND_PFALZ, 160),
        nurBestimmteWohnungen: true,
      },
    ],
    aufVolleHundertEuro: true,
    gueltigAb: '2026-01-01',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(4000, 6000, 4000),
    freibetraege: {},
    nichtAbgefragt: {
      behinderung: { cent: 450000, wer: `${GDB_50} oder bei Pflegebedürftigkeit` },
    },
    gueltigkeit: 'ein Jahr', // § 17 LWoFG [A]
    hinweise: [
      // § 14 Abs. 4 LWoFG [A]
      'In Rheinland-Pfalz gilt die Einkommensgrenze als eingehalten, wenn alle im Haushalt Wohngeld, Neue Grundsicherung oder Grundsicherung im Alter und bei Erwerbsminderung bekommen. Dann hast du unabhängig von dieser Rechnung gute Chancen.',
    ],
  },

  /** WoFG SL v. 12.06.2024: Betraege nur in Suchauszuegen gesehen [S], Regeln ungelesen */
  SL: null,

  /** SaechsEinkGrenzVO v. 02.12.2025 [P], ab 01.01.2026; Einkommen nach Bundesrecht */
  SN: {
    ...BUNDESRECHT,
    stufen: [
      {
        name: REGEL,
        grenze: { p1Cent: 2052000, p2Cent: 3078000, jeWeitereCent: 701100, jeKindCent: 85500 },
      },
      {
        name: 'zweite, höhere Grenze',
        grenze: { p1Cent: 2364000, p2Cent: 3546000, jeWeitereCent: 807700, jeKindCent: 98500 },
        nurBestimmteWohnungen: true,
      },
    ],
    gueltigAb: '2026-01-01',
  },

  /**
   * Sicher sind nur die Bundeswerte [P]. VO v. 23.05.2005 [A]: bis +50 %, aber offen, ob das
   * fuer den allgemeinen WBS gilt.
   */
  ST: {
    ...BUNDESRECHT,
    stufen: [{ name: REGEL, grenze: BUND }],
    ungeklaertDarueber:
      'In Sachsen-Anhalt können je nach Wohnung und Amt deutlich höhere Grenzen gelten. Welche für dich zählt, konnten wir nicht sicher klären.',
  },

  /** Summen +20 % (2. Foerderweg) und +40 % (3.) [P]. Einkommen §§ 4 bis 9 SHWoFG-DVO [P] */
  SH: {
    stufen: [
      { name: '1. Förderweg', grenze: SCHLESWIG_HOLSTEIN },
      {
        name: '2. Förderweg',
        grenze: mal(SCHLESWIG_HOLSTEIN, 120),
        nurBestimmteWohnungen: true,
      },
      {
        name: '3. Förderweg',
        grenze: mal(SCHLESWIG_HOLSTEIN, 140),
        nurBestimmteWohnungen: true,
      },
    ],
    gueltigAb: '2026-01-06',
    anpassungMoeglichAb: '2027-01-01',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(4000, 6000, 4000),
    freibetraege: { jeKindCent: 100000 },
    nichtAbgefragt: { behinderung: { cent: 450000, wer: GDB_50_ODER_PFLEGE } },
    zeitraum: 'letzte12Monate',
  },

  /**
   * § 10 ThuerWoFG 14.400/21.600/5.000/1.000: aus der amtlichen Bruttotabelle der TAB 2026
   * nachgerechnet [N], Normtext und Einkommensregeln ungelesen. Deshalb keine Freibetraege
   * und 10 % je Zahlungsart wie in der Tabelle; Unterhalt mit den niedrigsten Hoechstbetraegen.
   */
  TH: {
    stufen: [
      {
        name: REGEL,
        grenze: { p1Cent: 1440000, p2Cent: 2160000, jeWeitereCent: 500000, jeKindCent: 100000 },
      },
    ],
    ungeklaertDarueber:
      'In Thüringen werden oft bis zu 40 % höhere Grenzen angewendet. Ob das für jeden WBS gilt, konnten wir nicht sicher klären.',
    satzProzentJeZahlungsart: 10,
    unterhaltHoechstensCent: unterhalt(3000, 6000, 3000),
    freibetraege: {},
    nichtAbgefragt: {},
  },
};
