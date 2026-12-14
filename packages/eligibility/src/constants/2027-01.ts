import type { Konstanten } from './typen.js';

/**
 * Konstanten-Set fuer den Rechtsstand ab 01.01.2027.
 *
 * Grundlage: Gesetz zur Vereinfachung und Fortentwicklung des Wohngeldgesetzes
 * in der Fassung der Beschlussempfehlung des 24. Ausschusses (BT-Drs. 21/9694
 * vom 09.12.2026 zu 21/8284), Inkrafttreten 01.01.2027 (Art. 5).
 *
 * VORBEHALT: Stand 14.12.2026 ist das Gesetz noch nicht verkuendet. Nach der
 * Verkuendung im BGBl. gegenpruefen — betroffen ist allein die Bagatellgrenze.
 * Alle uebrigen Wohngeld-Werte gelten unabhaengig vom Ausgang: Ohne das Gesetz
 * gaebe es fuer 2027 ebenfalls keine neue Fortschreibungsverordnung.
 *
 * Gegenueber 2026-01 geaendert: version, gueltigVon, gueltigBis,
 * kindergeldMonatlichCent, wohngeld.bagatellgrenzeCent, neu
 * wohngeld.vermoegensgrenze. Ein Test sichert, dass
 * sich sonst nichts unterscheidet (index.test.ts).
 *
 * Jede Konstante traegt Quelle und Gueltigkeit hier im Set, nicht im Rechenweg
 * (docs/konventionen.md 6). Magic Numbers in einem Rule-Modul sind ein Fehler.
 *
 * Was hier hinein gehoert: alles, was sich zum Jahreswechsel oder bei einer
 * Reform aendern kann, ohne dass sich die Logik aendert. Aendert sich die Logik,
 * ist es ein Code-Change mit eigenen Tests (docs/architektur.md 8.2).
 */
export const set202701: Konstanten = {
  version: '2027-01',
  gueltigVon: '2027-01-01',

  /**
   * docs/architektur.md 12.2 — die Anwendung kennt ihr Verfallsdatum. Liegt der
   * Stichtag dahinter, liefert die API `rechtsstandAktuell: false`, und die
   * Oberflaeche zeigt einen Hinweis, statt still mit veralteten Zahlen
   * weiterzurechnen. Ein CI-Test schlaegt an, bevor es soweit ist.
   */
  gueltigBis: '2027-12-31',

  vorbehalte: [
    {
      pruefenAb: '2026-12-19',
      was:
        'Mietenstufen ab 01.01.2027: Das Wohngeld-Vereinfachungsgesetz ersetzt die gesamte WoGV-Anlage ' +
        '(Art. 2 Nr. 2, BT-Drs. 21/9694; ca. 520 Eintraege mit anderer Stufe, u. a. Kreis Landsberg am Lech III -> IV). ' +
        'data/ kennt nur die Fassung 2023 und hat keine Gueltigkeit. Sobald das BMWSB die Liste ' +
        '"Mietenstufen ab 1. Januar 2027" veroeffentlicht: als eigenen Datensatz einspielen (data/README.md) ' +
        'und den ReferenzdatenPort nach Rechtsstand waehlen lassen.',
    },
    {
      pruefenAb: '2026-12-19', // Bundesrat am 18.12.2026
      was:
        'Wohngeld-Vereinfachungsgesetz (BT-Drs. 21/9694) verkuendet? Ja: Bagatellgrenze 15 Euro bestaetigt. ' +
        'Nein: wohngeld.bagatellgrenzeCent auf 1000 zuruecksetzen und wohngeld.vermoegensgrenze entfernen.',
    },
    {
      pruefenAb: '2026-12-19',
      was:
        'Einkommensteuerreformgesetz 2027 verkuendet? Ja: kindergeldMonatlichCent auf 26700 und ' +
        'arbeitnehmerPauschbetragJahrCent auf 143000 setzen. Nein: beide bleiben.',
    },
  ],

  /**
   * SPEC.md 6.3.1 — ab wann ein verfehlter Anspruch als 'vielleicht' statt als
   * 'nein' gilt. Ein Modul setzt `imGrenzbereich`, wenn der Abstand zur
   * Berechtigungsgrenze kleiner ist als max(absolutCent, relativZumBedarf * bedarf).
   */
  schwellenwertVielleicht: {
    absolutCent: 5000, // 50 Euro
    relativZumBedarf: 0.05,
  },

  /**
   * SPEC.md 6.2.5 — der Betrag ist eine systemweite Konstante, der Bezug eine
   * Tatsachenfrage pro Kind. Quelle: § 66 Abs. 1 EStG in der geltenden Fassung.
   *
   * VORBEHALT: Das Einkommensteuerreformgesetz 2027 (Regierungsentwurf) sieht
   * 267 Euro ab 01.01.2027 vor; der Bundesrat beraet am 18.12.2026. Wird es
   * vor dem 01.01.2027 verkuendet, hier auf 26700 setzen — das Set gilt dann
   * noch nicht, es wird also keine Vergangenheit umgeschrieben.
   */
  kindergeldMonatlichCent: 25900, // 259 Euro

  /**
   * § 9a Satz 1 Nr. 1 Buchst. a EStG. Ab 2027 zieht das Wohngeld NUR noch diesen
   * Pauschbetrag ab, hoehere Werbungskosten zaehlen nicht (§ 14 Abs. 1 WoGG n.F.,
   * BT-Drs. 21/9694, Art. 1 Nr. 9). Das Einkommensteuerreformgesetz 2027
   * (BT-Drs. 21/8235) hebt ihn auf 1.430 Euro — siehe Vorbehalt.
   */
  arbeitnehmerPauschbetragJahrCent: 123000,

  /** § 9a Satz 1 Nr. 1 Buchst. b und Nr. 3 EStG, 102 Euro — unveraendert seit Jahren. */
  rentenPauschbetragJahrCent: 10200,

  // ---------------------------------------------------------------------------
  // Wohngeld — docs/module-specs/wohngeld.md 4
  // ---------------------------------------------------------------------------
  wohngeld: {
    /**
     * § 21 Abs. 1 Nr. 1 WoGG n.F. (BT-Drs. 21/9694, Art. 1 Nr. 12): "wenn das
     * Wohngeld weniger als 15 Euro monatlich betragen wuerde". Vorher 10 Euro.
     * Ein rechnerischer Anspruch darunter fuehrt zu Betrag 0, aber nicht zu
     * einem schlichten "nein" — `imGrenzbereich` (wohngeld.md 3).
     */
    bagatellgrenzeCent: 1500,

    /**
     * § 21 Abs. 2 WoGG n.F. (BT-Drs. 21/9694, Art. 1 Nr. 12): "60 000 Euro fuer
     * das erste zu beruecksichtigende Haushaltsmitglied zuzueglich 30 000 Euro
     * fuer jedes weitere …, hoechstens jedoch 120 000 Euro".
     */
    vermoegensgrenze: {
      erstesMitgliedCent: 6_000_000,
      jeWeiteresCent: 3_000_000,
      hoechstensCent: 12_000_000,
    },

    /**
     * Anlage 1 WoGG — Hoechstbetraege fuer Miete und Belastung (wohngeld.md 4.1).
     * Zeilen: 1 bis 6 Haushaltsmitglieder. Spalten: Mietstufe I bis VII.
     * Betraege unveraendert seit 01.01.2025: Die Fortschreibung zum 01.01.2027
     * ist ausgesetzt (§ 43 Abs. 11 WoGG n.F.); naechste nach § 43 Abs. 1 zum
     * 01.01.2029.
     *
     * Anlage 1 n.F. fuehrt nur noch Zeilen 1 bis 5 und weist Klimakomponente und
     * Gesamtbetrag mit aus. Die Zeile fuer 6 Mitglieder hier ist Zeile 5 plus
     * Mehrbetrag — identisch mit der alten Zeile 6 (etwa 694 + 82 = 776).
     */
    anlage1: [
      [36100, 40800, 45600, 51100, 56200, 61500, 67700], // 1 Mitglied
      [43700, 49300, 55100, 61900, 68000, 74500, 82000], // 2
      [52100, 58700, 65700, 73700, 80900, 88700, 97500], // 3
      [60800, 68600, 76600, 85800, 94600, 103500, 113900], // 4
      [69400, 78200, 87500, 98200, 108000, 118300, 130200], // 5
      [77600, 87600, 98100, 110100, 120900, 133200, 146500], // 6
    ],
    /** Anlage 1, Zeile "je weiteres" — wohngeld.md 4.3.1 */
    anlage1MehrbetragCent: [8200, 9400, 10600, 11900, 12900, 14900, 16300],

    /**
     * § 12 Abs. 6 WoGG — Heizkostenkomponente (wohngeld.md 4.2). Die im
     * Regierungsentwurf geplante Halbierung hat der Ausschuss gestrichen.
     * Pauschaler Zuschlag zum Hoechstbetrag, gestaffelt nach Haushaltsgroesse.
     * Die Wohnflaeche spielt keine Rolle.
     */
    heizkostenkomponenteCent: { ersteCent: 11040, zweiteCent: 14260, jeWeitereCent: 2760 },

    /**
     * Klimakomponente (wohngeld.md 4.2). Ab 2027 nicht mehr § 12 Abs. 7, sondern
     * Spalte in Anlage 1 (§ 12 Abs. 1 Satz 2 n.F.) — Betraege unveraendert:
     * 19,20 / 24,80 / je weiteres 4,80 Euro.
     * Haengt NICHT am Sanierungszustand des Gebaeudes, sondern nur an der
     * Haushaltsgroesse — sie ist ein Zuschlag fuer alle.
     */
    klimakomponenteCent: { ersteCent: 1920, zweiteCent: 2480, jeWeitereCent: 480 },

    /**
     * Anlage 2 WoGG — Koeffizienten a, b, c (wohngeld.md 4.3).
     * Fassung vom 01.01.2025 (Zweite Verordnung zur Fortschreibung des
     * Wohngeldes vom 21.10.2024). Index 0 = 1 Haushaltsmitglied. Die im
     * Regierungsentwurf geplante Aenderung von "c" hat der Ausschuss gestrichen.
     * Keine Betraege, sondern Faktoren — Dezimalzahlen (konventionen.md 4).
     */
    anlage2: [
      { a: 0.04, b: 0.0004797, c: 0.0000408 }, // 1
      { a: 0.03, b: 0.0003571, c: 0.0000304 }, // 2
      { a: 0.02, b: 0.0002917, c: 0.0000245 }, // 3
      { a: 0.01, b: 0.0002163, c: 0.0000176 }, // 4
      { a: 0, b: 0.0001907, c: 0.0000172 }, // 5
      { a: -0.01, b: 0.0001722, c: 0.0000166 }, // 6
      { a: -0.02, b: 0.0001592, c: 0.0000165 }, // 7
      { a: -0.03, b: 0.0001583, c: 0.0000165 }, // 8
      { a: -0.04, b: 0.0001376, c: 0.0000166 }, // 9
      { a: -0.06, b: 0.0001249, c: 0.0000166 }, // 10
      { a: -0.09, b: 0.0001141, c: 0.0000196 }, // 11
      { a: -0.12, b: 0.0001107, c: 0.0000221 }, // 12
    ],

    /**
     * Anlage 3 WoGG — Mindestwerte fuer M und Y (wohngeld.md 4.6).
     * Fassung 01.01.2025. Liegen M oder Y darunter, werden sie ersetzt.
     *
     * Dass M bei 5 und 6 Mitgliedern identisch ist und bei 11 und 12 stark
     * springt, ist KEIN Uebertragungsfehler — beide geprueften Quellen zeigen
     * dasselbe Muster. Vorsicht bei Nachrecherche: wohngeld.org und buzer.de
     * fuehren teils noch die veraltete Fassung von 2023 (M 52 / Y 350).
     */
    anlage3: [
      { mindestMCent: 5400, mindestYCent: 39600 }, // 1
      { mindestMCent: 6700, mindestYCent: 67900 }, // 2
      { mindestMCent: 7900, mindestYCent: 90600 }, // 3
      { mindestMCent: 9200, mindestYCent: 113200 }, // 4
      { mindestMCent: 10300, mindestYCent: 135800 }, // 5
      { mindestMCent: 10300, mindestYCent: 158500 }, // 6
      { mindestMCent: 11500, mindestYCent: 181100 }, // 7
      { mindestMCent: 12800, mindestYCent: 203700 }, // 8
      { mindestMCent: 14000, mindestYCent: 226400 }, // 9
      { mindestMCent: 15200, mindestYCent: 249000 }, // 10
      { mindestMCent: 18700, mindestYCent: 271700 }, // 11
      { mindestMCent: 29800, mindestYCent: 294300 }, // 12
    ],

    /**
     * § 19 Abs. 3 WoGG — Anlage 2 endet bei zwoelf. Fuer jedes weitere Mitglied
     * erhoeht sich das Wohngeld um 65 Euro, hoechstens bis zur Hoehe von M.
     */
    zuschlagAbDreizehnCent: 6500,

    /**
     * § 16 WoGG — pauschale Abzuege je 10 Prozent fuer Steuern, fuer Kranken- und
     * Pflegeversicherung und fuer die gesetzliche Rentenversicherung, kumulativ
     * also hoechstens 30 Prozent. Massgeblich ist, ob die Zahlung im
     * Bewilligungszeitraum erwartet wird — nicht ihre tatsaechliche Hoehe.
     */
    abzugssatzJeArt: 0.1,

    /** § 17 WoGG — Freibetraege, Jahresbetraege (wohngeld.md 4.5) */
    freibetraegeJahrCent: {
      /** je Mitglied mit GdB 100 oder geringerem GdB bei haeuslicher Pflege (§ 14 SGB XI) */
      schwerbehinderungCent: 180000,
      nsVerfolgungCent: 75000,
      /** Mitglied wohnt ausschliesslich mit Kindern, mindestens eines unter 18 mit Kindergeldbezug */
      alleinerziehendCent: 132000,
      /** je Kind unter 25 im Haushalt, in Hoehe seiner eigenen Erwerbseinkuenfte */
      kindeseinkommenHoechstensCent: 120000,
    },

    /** § 13 WoGV — Bewirtschaftungskosten beim Lastenzuschuss (wohngeld.md 4.7) */
    bewirtschaftungJeQmJahrCent: 3600,
  },
};
