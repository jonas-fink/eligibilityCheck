import type { Konstanten } from './typen.js';
import { WBS_LAENDER } from './wbs-laender.js';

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
 * wohngeld.vermoegensgrenze, unterhaltsvorschuss.mindestunterhaltCent (8. MinUhV-AendV,
 * verkuendet), bafoeg.erhoehungGeplant (nur Hinweistext), folgeleistungen (Schulbedarf 2027 unter
 * Vorbehalt, Rundfunkbeitrag offen). Elterngeld und BAB sind identisch (Vorbehalte). Der Grundsicherungs-Block ist identisch, der WBS-Block
 * ist dieselbe Tabelle (Vorbehalte SH, BW, SN). Der Kinderzuschlag-Block ist identisch (Hoechstbetrag
 * 297 Euro als gesetzliche Untergrenze, Vorbehalt). Ein Test sichert, dass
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
      pruefenAb: '2027-07-01',
      was:
        'Elterngeld-Reform (BT-Drs. 21/9748) im BGBl. verkuendet? Ja: verkuendete Werte als zweiten Satz anlegen ' +
        'und im Modul nach dem GEBURTSDATUM verzweigen, nicht nach dem Stichtag; Uebergangsrecht (§ 27) pruefen. ' +
        'Nein: Geburten ab elterngeld.geburtVor bleiben nicht pruefbar, pruefenAb verschieben. Ist der Entwurf ' +
        'gescheitert, geburtVor entfernen.',
    },
    {
      pruefenAb: '2027-01-04', // 2025 kam die Bekanntmachung im November
      was:
        'BAföG-Freibetrag vom eigenen Einkommen 2027 (§ 23 Abs. 6 BAföG) bekannt gemacht? Im BGBl. I nach ' +
        '"Bekanntmachung ... § 23 Absatz 1 Satz 1 Nummer 1" suchen. Erwartet: 413 Euro, bei Arbeitnehmer-' +
        'Pauschbetrag 1.430 Euro (Einkommensteuerreformgesetz 2027) 400 Euro. Ja: bafoeg.freibetragSelbstCent ' +
        'ersetzen. Nein: 38900 bleibt, pruefenAb verschieben.',
    },
    {
      pruefenAb: '2027-01-18', // 2./3. Lesung im Bundestag am 14.01.2027 angesetzt
      was:
        '30. BAföGÄndG (BT-Drs. 21/8405) verkuendet? Bisher nur Entwurf mit Stufen zum 01.04.2027, 01.08.2027 ' +
        'und 01.04.2029. Ja: eigene Sets 2027-04 und 2027-08 mit den verkuendeten Werten anlegen, Uebergangsrecht ' +
        '(§ 66a) pruefen. Nein: bafoeg.erhoehungGeplant nur behalten, solange der Entwurf noch beraten wird. ' +
        'Aendert auch die BAB (Art. 5-7, § 455b SGB III: jede Stufe sofort auch fuer laufende Bewilligungen), ' +
        'siehe docs/module-specs/bab.md 10.',
    },
    {
      pruefenAb: '2027-01-11', // die Tabelle 2026 galt ab 06.01.2026
      was:
        'WBS Schleswig-Holstein: neue Einkommensgrenzen zum 01.01.2027 (§ 9 Abs. 2 SHWoFG-DVO, alle zwei Jahre)? ' +
        'Anlage 1 im Transparenzportal SH suchen. Ja: Summen fuer SH im Set 2027-01 ersetzen (eigene Zeile statt ' +
        'WBS_LAENDER) und anpassungMoeglichAb entfernen. Nein: nur anpassungMoeglichAb entfernen.',
    },
    {
      pruefenAb: '2027-01-04', // letzter Erlass 01.12.2025; fuer Dezember 2026 war keiner auffindbar
      was:
        'WBS Baden-Wuerttemberg: neuer Erlass des MLW zur Bezugsgroesse (zuletzt 71.000 Euro ab 01.12.2025)? ' +
        'Ja: Grenzen und den Zuschlag bei Schwerbehinderung (5 % der Bezugsgroesse) fuer 2027 ersetzen. ' +
        'Nein: anpassungMoeglichAb entfernen.',
    },
    {
      pruefenAb: '2027-01-04',
      was:
        'WBS Sachsen: Feststellung im Saechsischen Amtsblatt, ob die Grenzen zum 01.01.2027 fortgeschrieben werden ' +
        '(§ 3 SaechsEinkGrenzVO, nur bei mehr als 4 % Preisanstieg Oktober zu Oktober; Destatis Oktober 2026: 2,8 %). ' +
        'Erwartet: keine Aenderung.',
    },
    {
      pruefenAb: '2027-01-08', // Bundesrat 18.12.2026 ohne Vermittlungsausschuss; § 134 n.F. schreibt die Betraege vom 31.12.2026 fort
      was:
        'Haushaltsbegleitgesetz 2027 (BR-Drs. 688/26, neuer § 134 SGB XII) im BGBl. verkuendet? Ja: Regelbedarfe ' +
        '563/506/451/471/390/357 Euro bis 30.06.2028 bestaetigt (gilt fuer die Neue Grundsicherung und die ' +
        'Grundsicherung im Alter/bei Erwerbsminderung samt ihren Freibetragsdeckeln), VORBEHALT-Kommentare entfernen. ' +
        'Nein: Regelbedarfsstufen-Fortschreibungsverordnung 2027 suchen und Werte uebernehmen. ' +
        'Ausserdem § 34 Abs. 3a n.F. und § 134 Abs. 2 n.F. SGB XII: Schulbedarf Feb. 2027 65 Euro, Aug. 2027 ' +
        '130 Euro bestaetigt -> in folgeleistungen.bildungUndTeilhabe.schulbedarf `bestaetigt: true` setzen. ' +
        'Nein: Anlage zu § 34 SGB XII auf eine Zeile 2027 pruefen.',
    },
    {
      pruefenAb: '2027-04-01', // 19.12.2026: Beitrag 2027 nur aus Sekundaerquellen (Verfahren beim BVerfG)
      was:
        'Rundfunkbeitrag ab 01.01.2027 beim Beitragsservice bestaetigen (rundfunkbeitrag.de, Seite ' +
        '"Empfaenger von Sozialleistungen"). Ja: folgeleistungen.rundfunkbeitrag.beitrag mit Betrag und ' +
        'Abrufdatum setzen. Nein: pruefenAb verschieben; der Hinweis nennt bis dahin keinen Betrag.',
    },
    {
      pruefenAb: '2027-01-08', // 19.12.2026: BMWSB hat nur die Liste 2023; Anlage abgedruckt in BR-Drs. 738/26 (nur PDF)
      was:
        'Mietenstufen ab 01.01.2027: Das Wohngeld-Vereinfachungsgesetz ersetzt die gesamte WoGV-Anlage ' +
        '(Art. 2 Nr. 2, BT-Drs. 21/9694; ca. 520 Eintraege mit anderer Stufe, u. a. Kreis Landsberg am Lech III -> IV). ' +
        'data/ kennt nur die Fassung 2023 und hat keine Gueltigkeit. Sobald das BMWSB die Liste ' +
        '"Mietenstufen ab 1. Januar 2027" veroeffentlicht: als eigenen Datensatz einspielen (data/README.md) ' +
        'und den ReferenzdatenPort nach Rechtsstand waehlen lassen.',
    },
    {
      pruefenAb: '2027-01-08', // Bundesrat-Zustimmung 18.12.2026 (BR-Drs. 738/26(B)), 15 Euro im Text bestaetigt
      was:
        'Wohngeld-Vereinfachungsgesetz (BT-Drs. 21/9694, BR-Drs. 738/26) im BGBl. verkuendet? Ja: Bagatellgrenze 15 Euro bestaetigt. ' +
        'Nein: wohngeld.bagatellgrenzeCent auf 1000 zuruecksetzen und wohngeld.vermoegensgrenze entfernen.',
    },
    {
      pruefenAb: '2027-01-15', // 19.12.2026: weder im Bundestag beschlossen noch im Bundesrat (zuletzt Stellungnahme 16.10.2026)
      was:
        'Einkommensteuerreformgesetz 2027 (BR-Drs. 507/26, BT-Drs. 21/8235) verkuendet? Ja: kindergeldMonatlichCent auf 26700 und ' +
        'arbeitnehmerPauschbetragJahrCent auf 143000 setzen. Nein: beide bleiben.',
    },
    {
      pruefenAb: '2027-01-02', // § 6a Abs. 2 BKGG: der Betrag wird zu Jahresbeginn festgelegt
      was:
        'Hoechstbetrag Kinderzuschlag 2027 bei der Familienkasse/dem BMBFSFJ bestaetigen (DA-KiZ-Update, ' +
        'Merkblatt KiZ 2027). 29700 ist nur die gesetzliche Untergrenze (§ 6a Abs. 2 Satz 3 und 4); nach der ' +
        'EMB-Rechnung (16. EMB: (6.852 - 396) / 12 = 538 Euro) 297 Euro bei Kindergeld 267, aber 304 Euro ' +
        'bei Kindergeld 259. Wert in kinderzuschlag.hoechstbetragJeKindCent uebernehmen.',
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

    /**
     * § 18 Satz 1 WoGG — gezahlter Unterhalt ohne Titel, je Empfaenger und Jahr: Nr. 2 und 4
     * (Kind beim anderen Elternteil, sonstige Person) 3.000 Euro, Nr. 3 (frueherer oder
     * dauernd getrennt lebender Ehe- oder Lebenspartner) 6.000 Euro.
     * Unveraendert 2027: Das WoGG-Vereinfachungsgesetz (BT-Drs. 21/9694, Art. 1) aendert
     * § 18 nicht (offene-rechtsfragen-recherche-2026-12.md Q3a; gegen die verkuendete
     * Fassung pruefen).
     */
    unterhaltsabzugHoechstensJahrCent: {
      kind: 300000,
      exPartner: 600000,
      andere: 300000,
    },

    /** § 13 WoGV — Bewirtschaftungskosten beim Lastenzuschuss (wohngeld.md 4.7) */
    bewirtschaftungJeQmJahrCent: 3600,
  },

  // ---------------------------------------------------------------------------
  // Regelbedarfe und Regelaltersgrenze — gemeinsam fuer SGB II und SGB XII
  // ---------------------------------------------------------------------------

  /**
   * Werte von 2026 (RBSFV 2026, BGBl. 2025 I Nr. 243) uebernommen: § 134 SGB XII n.F.
   * nach dem Haushaltsbegleitgesetz 2027 (BR-Drs. 688/26) friert sie bis 30.06.2028 ein.
   * VORBEHALT: Stand 14.12.2026 noch nicht verkuendet (Bundesrat 18.12.2026). Ohne
   * das Gesetz hielte der Besitzschutz (§ 28a Abs. 5 SGB XII) dieselben Betraege.
   */
  regelbedarf: {
    stufe1Cent: 56300, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    stufe2Cent: 50600, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    stufe3Cent: 45100, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    stufe4Cent: 47100, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    stufe5Cent: 39000, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    stufe6Cent: 35700, // VORBEHALT Haushaltsbegleitgesetz 2027 (siehe vorbehalte)
    /**
     * § 23 Nr. 1 SGB II: Stufe 6 bis zur Vollendung des 6. Lebensjahres (0–5 Jahre),
     * Stufe 5 bis zur Vollendung des 14. (6–13), Stufe 4 bis zur Volljaehrigkeit
     * (14–17; § 20 Abs. 2 Satz 2 Nr. 1); § 20 Abs. 2 Satz 2 Nr. 2: Stufe 3 fuer
     * volljaehrige Kinder unter 25 in der Bedarfsgemeinschaft der Eltern.
     */
    altersgrenzenJahre: {
      stufe6Unter: 6,
      stufe5Unter: 14,
      stufe4Unter: 18,
      stufe3Unter: 25,
    },
  },

  /** § 7a SGB II, § 235 Abs. 2 SGB VI — grundsicherung.md 5 (Tabelle nach Geburtsjahr) */
  regelaltersgrenze: {
    // Geprueft gegen die Tabelle in § 7a Satz 2 SGB II: bis Jahrgang 1946 65 Jahre,
    // dann je Jahrgang +1 Monat bis 66 (1958), danach +2 Monate bis 67 (ab 1964)
    staffel: [
      { bisGeburtsjahr: 1946, monate: 780 }, // 65 Jahre
      { bisGeburtsjahr: 1947, monate: 781 },
      { bisGeburtsjahr: 1948, monate: 782 },
      { bisGeburtsjahr: 1949, monate: 783 },
      { bisGeburtsjahr: 1950, monate: 784 },
      { bisGeburtsjahr: 1951, monate: 785 },
      { bisGeburtsjahr: 1952, monate: 786 },
      { bisGeburtsjahr: 1953, monate: 787 },
      { bisGeburtsjahr: 1954, monate: 788 },
      { bisGeburtsjahr: 1955, monate: 789 },
      { bisGeburtsjahr: 1956, monate: 790 },
      { bisGeburtsjahr: 1957, monate: 791 },
      { bisGeburtsjahr: 1958, monate: 792 }, // 66 Jahre
      { bisGeburtsjahr: 1959, monate: 794 },
      { bisGeburtsjahr: 1960, monate: 796 },
      { bisGeburtsjahr: 1961, monate: 798 },
      { bisGeburtsjahr: 1962, monate: 800 },
      { bisGeburtsjahr: 1963, monate: 802 },
    ],
    regelMonate: 804, // 67 Jahre ab Jahrgang 1964 (§ 7a Satz 1 SGB II)
  },

  // ---------------------------------------------------------------------------
  // Neue Grundsicherung (SGB II) — docs/module-specs/buergergeld.md 4
  // ---------------------------------------------------------------------------
  buergergeld: {
    /** SPEC.md 6.5.2, Tabelle: relativ 0,15, mindestens 30 Euro */
    unschaerfe: {
      relativ: 0.15, // Produktentscheidung SPEC.md 6.5.2, kein Rechtswert
      absolutMinCent: 3000, // Produktentscheidung SPEC.md 6.5.2
    },
    mindestalterJahre: 15, // § 7 Abs. 1 Satz 1 Nr. 1 SGB II: "das 15. Lebensjahr vollendet"
    volljaehrigAbJahre: 18, // § 2 BGB

    /** § 11b Abs. 2 und 3 SGB II, sozialrat.org 2026 — hoechstens 348 bzw. 378 Euro */
    erwerbstaetigenfreibetrag: {
      grundfreibetragCent: 10000,
      stufen: [
        { vonCent: 10000, bisCent: 52000, satz: 0.2 },
        { vonCent: 52000, bisCent: 100000, satz: 0.3 },
        { vonCent: 100000, bisCent: 120000, satz: 0.1 },
      ],
      obergrenzeMitMinderjaehrigemKindCent: 150000,
    },

    /**
     * § 12 Abs. 2 SGB II n.F. (13. SGB-II-AendG, in Kraft 01.07.2026; keine Karenzzeit
     * mehr): 5.000 Euro bis zur Vollendung des 30. Lebensjahres, 10.000 "ab dem 31.",
     * 12.500 "ab dem 41.", 20.000 "ab dem 51. Lebensjahr" — also ab dem 30., 40. und
     * 50. Geburtstag, jeweils ab Beginn des Geburtstagsmonats (Abs. 2 Satz 2).
     *
     * Gilt hier fuer das ganze Set: Die App prueft neue Antraege, deren
     * Bewilligungszeitraum nach dem 01.07.2026 beginnt. Fuer frueher begonnene
     * Bewilligungszeitraeume gilt nach § 65a Abs. 1 das alte Recht mit Karenzzeit
     * (40.000 + 15.000 Euro) weiter — das bildet das Modul nicht ab.
     */
    vermoegensfreibetraege: [
      { abAlterJahre: 0, betragCent: 500000 },
      { abAlterJahre: 30, betragCent: 1000000 },
      { abAlterJahre: 40, betragCent: 1250000 },
      { abAlterJahre: 50, betragCent: 2000000 },
    ],

    /** § 6 Abs. 1 Nr. 1 GrusiGV (vormals Buergergeld-V), 30 Euro */
    versicherungspauschaleCent: 3000,

    /** § 11b Abs. 2b Satz 4 und 5 SGB II */
    bafoegAbsetzbetragCent: 10000,

    /** § 21 Abs. 2 und 3 SGB II, durch die Reform zum 01.07.2026 nicht geaendert */
    mehrbedarf: {
      werdendeMutterSatz: 0.17,
      alleinerziehend: {
        satzPauschal: 0.36,
        satzJeKind: 0.12,
        hoechstsatz: 0.6,
        kleinkindUnterJahre: 7,
        kindUnterJahre: 16,
        pauschalAbKindern: 2,
        pauschalBisKindern: 3,
      },
    },
  },
  // ---------------------------------------------------------------------------
  // Grundsicherung im Alter und bei Erwerbsminderung (SGB XII, 4. Kapitel) —
  // docs/module-specs/grundsicherung-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  /*
   * Gegenueber 2026 keine beschlossene Aenderung (Recherche F10). VORBEHALT nur mittelbar:
   * Alle Deckel haengen an Regelbedarfsstufe 1 (Haushaltsbegleitgesetz 2027, siehe vorbehalte).
   */
  grundsicherung: {
    /** SPEC.md 6.5.2, Tabelle: relativ 0,15, mindestens 30 Euro */
    unschaerfe: {
      relativ: 0.15, // Produktentscheidung SPEC.md 6.5.2, kein Rechtswert
      absolutMinCent: 3000, // Produktentscheidung SPEC.md 6.5.2
    },
    merkzeichenGSatz: 0.17, // § 30 Abs. 1 SGB XII
    erwerbsfreibetrag: { satz: 0.3, deckelAnteilStufe1: 0.5 }, // § 82 Abs. 3 Satz 1 SGB XII
    /** § 82a Abs. 1, § 82 Abs. 4 SGB XII: 100 Euro + 30 %, hoechstens halbe Stufe 1 (281,50) */
    rentenfreibetrag: { sockelCent: 10000, satz: 0.3, deckelAnteilStufe1: 0.5 },
    kapitalertraegeFreiJahrCent: 2600, // § 43 Abs. 2 SGB XII
    arbeitsmittelCent: 520, // § 3 Abs. 5 VO zur Durchfuehrung des § 82 SGB XII
    /** § 1 VO zur Durchfuehrung des § 90 Abs. 2 Nr. 9 SGB XII, i.d.F. vom 16.12.2022 */
    vermoegensfreibetrag: { jeErwachsenemCent: 1000000, jeUnterhaltenemCent: 50000 },
    unterhaltsgrenzeJahrCent: 10_000_000, // § 94 Abs. 1a SGB XII
  },
  // ---------------------------------------------------------------------------
  // Kinderzuschlag (§ 6a BKGG) — docs/module-specs/kinderzuschlag-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  kinderzuschlag: {
    /**
     * § 6a Abs. 2 BKGG: 272 Euro (Satz 3, mindestens Vorjahreswert) + 25 Euro
     * Sofortzuschlag (Satz 4). DA-KiZ C.2.1 Abs. 7 (Stand 20.02.2026): "Seit 01.01.2025
     * 297". Nachgerechnet mit dem 15. EMB: (6.696 − 348) / 12 − 259 = 270 < 272.
     */
    hoechstbetragJeKindCent: 29700, // VORBEHALT Hoechstbetrag 2027 (siehe vorbehalte)
    kindUnterJahre: 25, // § 6a Abs. 1 Satz 1 BKGG
    mindesteinkommenPaarCent: 90000, // § 6a Abs. 1 Nr. 2 BKGG
    mindesteinkommenAlleinerziehendCent: 60000, // § 6a Abs. 1 Nr. 2 BKGG
    minderungssatzKindeseinkommen: 0.45, // § 6a Abs. 3 Satz 3 BKGG
    minderungssatzErwerbseinkommen: 0.45, // § 6a Abs. 6 Satz 3 BKGG
    /**
     * § 6a Abs. 3 Satz 5 BKGG n.F. (Art. 10 13. SGB-II-AendG, ab 01.07.2026): 40.000 Euro
     * fuer die berechtigte Person, 15.000 Euro je weiteres Mitglied der
     * Bedarfsgemeinschaft. Bis 30.06.2026 dieselben Betraege ueber § 12 Abs. 4 SGB II
     * a.F. (DA-KiZ C.3.2.2.1). NICHT die altersgestaffelten § 12-Freibetraege.
     */
    vermoegensfreibetragBerechtigteCent: 4000000,
    vermoegensfreibetragJeWeiteresMitgliedCent: 1500000,
    erweiterterZugangHoechstensFehlendCent: 10000, // § 6a Abs. 1a Nr. 1 BKGG
    erweiterterZugangMindestAbsetzbetragCent: 10000, // § 6a Abs. 1a Nr. 2 BKGG
    /**
     * § 6a Abs. 5 Satz 4 BKGG verweist starr auf den 12. Existenzminimumbericht —
     * die Tabelle aendert sich deshalb nicht mit neuen Berichten. DA-KiZ C.3.1.2
     * Abs. 1; alle 20 Zellen aus BT-Drs. 19/5400 Uebersicht 4 nachgerechnet.
     */
    wohnanteilAlleinerziehend: [0.77, 0.63, 0.53, 0.46, 0.4, 0.36, 0.33, 0.3, 0.27, 0.25],
    wohnanteilPaar: [0.83, 0.71, 0.62, 0.55, 0.5, 0.45, 0.41, 0.38, 0.35, 0.33],
    /** 12. EMB Uebersicht 4 (2020): 3.552 + 660, 5.328 + 852, 1.068 + 180 Euro */
    wohnbedarf12EmbJahrCent: {
      alleinstehendCent: 421200,
      ehepaarCent: 618000,
      kindCent: 124800,
    },
  },
  // ---------------------------------------------------------------------------
  // Unterhaltsvorschuss (UVG) — docs/module-specs/unterhaltsvorschuss-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  unterhaltsvorschuss: {
    /**
     * § 1 MinUhV i.d.F. der 8. AendV vom 14.12.2026 (BGBl. 2026 I Nr. 376, verkuendet,
     * in Kraft 01.01.2027): 497 / 571 / 669 Euro. Kein eigener Vorbehalt — der Zahlbetrag
     * folgt ueber das Kindergeld dem Vorbehalt Einkommensteuerreformgesetz 2027.
     */
    mindestunterhaltCent: { stufe1: 49700, stufe2: 57100, stufe3: 66900 },
    altersstufeAbJahren: { stufe2: 6, stufe3: 12 }, // § 1612a Abs. 1 Satz 3 BGB
    altersgrenzeOhneZusatzUnterJahren: 12, // § 1 Abs. 1 Nr. 1 UVG
    altersgrenzeUnterJahren: 18, // § 1 Abs. 1a Satz 1 UVG
    /**
     * § 1 Abs. 1a Satz 1 Nr. 2 UVG, UVG-RL 1.7.4. Der Regierungsentwurf vom 18.11.2026
     * will 105 % der Minijob-Grenze; nicht verkuendet, kein Inkrafttreten bekannt.
     */
    mindesteinkommenElternteilAb12Cent: 60000,
    kindeseinkommenAbJahren: 15, // UVG-RL 2.5.1 Abs. 1
    ausbildungspauschaleCent: 10000, // § 2 Abs. 4 Satz 2 Hs. 2 UVG
    kindeseinkommenAnrechnungsquote: 0.5, // § 2 Abs. 4 Satz 3 UVG
    mindestauszahlungCent: 500, // § 9 Abs. 3 Satz 3 UVG
    tageJeMonat: 30, // UVG-RL 2.2.1
  },
  // ---------------------------------------------------------------------------
  // BAföG — docs/module-specs/bafoeg-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  bafoeg: {
    bedarfSchuleCent: {
      ohneBerufsausbildung: { beiEltern: 27600, auswaerts: 66600 }, // § 12 Abs. 1 Nr. 1, Abs. 2 Nr. 1
      zweiterBildungsweg: { beiEltern: 49800, auswaerts: 77500 }, // § 12 Abs. 1 Nr. 2, Abs. 2 Nr. 2
    },
    grundbedarfCent: { fachschuleKolleg: 44200, hochschule: 47500 }, // § 13 Abs. 1
    unterkunftCent: { beiEltern: 5900, auswaerts: 38000 }, // § 13 Abs. 2
    versicherungCent: { studentisch: 13700, freiwillig: 23300 }, // § 13a: 102 + 35, 185 + 48
    studentischeVersicherungUnterJahren: 30, // § 5 Abs. 1 Nr. 9 SGB V
    kinderbetreuungCent: 16000, // § 14b Abs. 1
    kinderbetreuungKindUnterJahren: 14,
    freibetragSelbstCent: 38900, // VORBEHALT § 23 Abs. 6, Betrag 2027 noch nicht bekannt gemacht (siehe vorbehalte)
    freibetragEigenerEhegatteCent: 85000, // § 23 Abs. 1 Nr. 2
    freibetragEigenesKindCent: 77000, // § 23 Abs. 1 Nr. 3
    freibetragElternVerheiratetCent: 254000, // § 25 Abs. 1 Nr. 1
    freibetragEinzelnCent: 169000, // § 25 Abs. 1 Nr. 2
    freibetragWeiteresKindCent: 77000, // § 25 Abs. 3 Nr. 2
    anrechnungssatz: 0.5, // § 25 Abs. 4 Nr. 1
    minderungJeKind: 0.05, // § 25 Abs. 4 Nr. 2
    sozialpauschale: {
      angestellt: { satz: 0.223, hoechstensJahrCent: 1720000 }, // § 21 Abs. 2 Nr. 1
      sonstige: { satz: 0.165, hoechstensJahrCent: 1020000 }, // § 21 Abs. 2 Nr. 2 und 4
    },
    vermoegenUnter30Cent: 1500000, // § 29 Abs. 1 Nr. 1
    vermoegenAb30Cent: 4500000,
    vermoegenJeAngehoerigemCent: 230000, // § 29 Abs. 1 Nr. 2, 3
    bewilligungszeitraumMonate: 12, // § 50 Abs. 3, Regelfall
    elternunabhaengigAbJahren: 30, // § 11 Abs. 3 Nr. 2
    hoechstalterBeiBeginnJahre: 45, // § 10 Abs. 3
    mindestbetragCent: 1000, // § 51 Abs. 4
    studienstarthilfeCent: 100000, // § 56a Abs. 1
    studienstarthilfeUnterJahren: 25, // § 56 Abs. 1
    erhoehungGeplant: true,
  },
  // ---------------------------------------------------------------------------
  // Berufsausbildungsbeihilfe (§§ 56–72 SGB III) — docs/module-specs/bab.md 11
  // Unveraendert gegenueber 2026-01 (bab.md 10): Am 01.01.2027 aendert sich kein BAB-Wert.
  // Werte aus dem 30. BAföGÄndG (Entwurf) bewusst NICHT, siehe vorbehalte. Alle Werte gelten seit 01.08.2024 (29. BAföGÄndG, § 455a SGB III; FW-Stand 08/2024).
  // Bedarf (§ 61 Abs. 1: bafoeg.grundbedarfCent.fachschuleKolleg + bafoeg.unterkunftCent.auswaerts),
  // Sozialpauschale und Elternfreibetraege liest das Modul aus `bafoeg` ("jeweils geltende").
  // ---------------------------------------------------------------------------
  bab: {
    arbeitskleidungCent: 1600, // § 64 Abs. 1 SGB III
    kinderbetreuungJeKindCent: 16000, // § 64 Abs. 3 S. 1 SGB III
    // ANNAHME, nicht bestaetigt: "aufsichtsbeduerftig" nennt weder Gesetz noch FW 64 mit Alter;
    // unter 14 wie § 14b BAföG (bab.md 9)
    kinderbetreuungKindUnterJahren: 14,
    pendelfahrtenHoechstensCent: 58800, // § 63 Abs. 3 S. 3 i.V.m. § 86 Nr. 1, 2 SGB III: 420 + 168
    freibetragVerguetungCent: 8500, // § 67 Abs. 2 S. 2 Nr. 3 SGB III, nur bei Nichterreichbarkeit
    freibetragElternZusatzCent: 90100, // § 67 Abs. 2 S. 2 Nr. 3 SGB III, nur bei Nichterreichbarkeit
    // FW 67.2 B 21.1.31 "fuer Bewilligungszeitraeume ab 01.08.2024": 15 % ueber 1.255 Euro im Monat.
    // NICHT BESTAETIGT, ob die BA die Grenze fuer 2026/2027 angepasst hat (bab.md 9, 13)
    steuerpauschale: { satz: 0.15, freiMonatCent: 125500 },
    volljaehrigAbJahren: 18, // § 60 Abs. 2 Nr. 1 SGB III
    mindestbetragCent: 1000, // § 71 S. 2 SGB III
    bewilligungszeitraumMonate: 18, // § 69 Abs. 1 S. 2 SGB III, Regelfall
  },
  // ---------------------------------------------------------------------------
  // Elterngeld — docs/module-specs/elterngeld-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  elterngeld: {
    geburtAb: '2025-05-01', // § 28 Abs. 1b: davor gilt die Fassung bis 30.04.2025
    geburtVor: '2027-11-01', // Reform geplant (BT-Drs. 21/9748), nicht beschlossen: keine Werte daraus
    ersatzrate: {
      grundPromille: 670, // § 2 Abs. 1 Satz 1
      hoechstensPromille: 1000, // § 2 Abs. 2 Satz 1
      mindestensPromille: 650, // § 2 Abs. 2 Satz 2
      erhoehungUnterCent: 100000,
      absenkungUeberCent: 120000,
      schrittCent: 200, // "fuer je 2 Euro"; nur volle Schritte (RL 2.2.1)
    },
    hoechstbetragCent: 180000, // § 2 Abs. 1 Satz 2
    mindestbetragCent: 30000, // § 2 Abs. 4
    voreinkommenHoechstensCent: 277000, // § 2 Abs. 3 Satz 2
    geschwisterbonus: {
      promille: 100, // § 2a Abs. 1 Satz 1
      mindestensCent: 7500,
      stufen: [
        { kinder: 2, unterJahren: 3 }, // Nr. 1
        { kinder: 3, unterJahren: 6 }, // Nr. 2
      ],
      beiBehinderungUnterJahren: 14, // § 2a Abs. 2 Satz 3
    },
    mehrlingszuschlagCent: 30000, // § 2a Abs. 4
    anrechnungsfreiCent: 30000, // § 10 Abs. 1, Abs. 5 Satz 2
    pauschbetragMonatCent: 10250, // § 2c Abs. 1: 1.230 / 12, Stand 01.01.2026
    wochenstundenHoechstens: 32, // § 1 Abs. 6
    einkommensgrenzeJahrCent: 17500000, // § 1 Abs. 8, Geburten ab 01.04.2025 (§ 28 Abs. 5)
    basisBisLebensmonat: 14, // § 4 Abs. 1 Satz 3
    erstantragBisLebensmonat: 18, // § 7 Abs. 1: drei Lebensmonate zurueck, also noch lueckenlos ab dem 15.
    plusBisLebensmonat: 32, // § 4 Abs. 1 Satz 4
    naeherung: {
      abweichungCent: 3000,
      abweichungGeringCent: 7000,
      geringesNettoUnterCent: 100000,
      hoechstbetragAbNettoCent: 290000,
    },
  },
  // ---------------------------------------------------------------------------
  // Wohnberechtigungsschein — docs/module-specs/wbs-recherche-2026-12.md
  // ---------------------------------------------------------------------------
  wbs: WBS_LAENDER, // eine Tabelle fuer beide Sets, Quellen und Gueltigkeit stehen dort
  // ---------------------------------------------------------------------------
  // Folgeleistungen (SPEC.md 6.5.7) — docs/module-specs/folgeleistungen.md 5
  // ---------------------------------------------------------------------------
  folgeleistungen: {
    studienstarthilfe: {
      einmaligCent: 100000, // § 56a Abs. 1 BAföG, unbefristet
      unterJahren: 25, // § 56 Abs. 1 S. 1 BAföG
      // Antrag nur ueber BAföG Digital (§ 56 Abs. 3 S. 2), erreichbar 19.12.2026
      link: 'https://bafoeg-digital.de/studienstarthilfe',
    },
    bildungUndTeilhabe: {
      // Die Anlage zu § 34 SGB XII hat keine Zeile 2027, eine RBSFV 2027 gibt es nicht (folgeleistungen.md 3.3)
      schulbedarf: [
        // [R], nicht ausdruecklich im Gesetz — VORBEHALT Haushaltsbegleitgesetz 2027 (pruefenAb 2027-01-08):
        // § 34 Abs. 3a n.F.: 2. Halbjahr = 50 % des 1. desselben Schuljahres (130 Euro aus 2026)
        { faelligAm: '2027-02-01', betragCent: 6500, bestaetigt: false },
        // § 134 Abs. 2 n.F.: naechste Fortschreibung erst zum 01.07.2028, also bleiben 130 Euro
        { faelligAm: '2027-08-01', betragCent: 13000, bestaetigt: false },
      ],
      teilhabeMonatlichCent: 1500, // § 28 Abs. 7 S. 1 SGB II, § 34 Abs. 7 S. 1 SGB XII, fester Betrag
      bildungUnterJahren: 25, // § 28 Abs. 1 S. 2 SGB II, ueber § 6b Abs. 2 S. 2 auch BKGG
      teilhabeUnterJahren: 18, // § 28 Abs. 7 S. 1 SGB II
      kitaBedingungUnterJahren: 7, // keine Norm, siehe typen.ts
      verjaehrungMonate: 12, // § 6b Abs. 2a BKGG
      // BMAS, Anlaufstellen Bildungspaket. Die PVOG-Kennung fuer den BKGG-Weg ist nicht ermittelt
      // (folgeleistungen.md 7 Nr. 1)
      link: 'https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Bildungspaket/Anlaufstellen/anlaufstellen.html',
    },
    rundfunkbeitrag: {
      // 2027 nicht bestaetigt (Verfahren beim BVerfG, nur Sekundaerquellen; folgeleistungen.md 7 Nr. 2).
      // Der Hinweis nennt dann keinen Betrag. Vorbehalt pruefenAb 2027-04-01.
      beitrag: null,
      rueckwirkungJahre: 3, // § 4 Abs. 4 S. 2 RBStV
      // Beitragsservice, Formular "Befreiung oder Ermaessigung beantragen", erreichbar 19.12.2026
      link: 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen',
    },
  },
};
