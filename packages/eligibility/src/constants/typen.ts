import type { Unterhaltsempfaenger } from '@eligibilitycheck/shared';

/**
 * Form eines Konstanten-Sets. Jedes versionierte Set (2026-01.ts, 2026-07.ts …)
 * erfuellt diesen Typ — fehlt beim Fortschreiben ein Wert, ist das ein
 * Compilerfehler und kein stiller `undefined` in der Rechnung.
 */
export interface Konstanten {
  readonly version: string;
  /** ISO-Kalendertag (docs/konventionen.md 5) */
  readonly gueltigVon: string;
  readonly gueltigBis: string;

  /**
   * Werte, die auf einem noch nicht verkuendeten Gesetz beruhen. Ab `pruefenAb`
   * schlaegt ein Test an (index.test.ts), bis der Eintrag nach der Pruefung
   * gegen das BGBl. geloescht ist — eine Kalendererinnerung als Build-Fehler,
   * wie der Rechtsstands-Check (architektur.md 12.3). Keine Rechenwirkung.
   */
  readonly vorbehalte?: readonly { readonly pruefenAb: string; readonly was: string }[];

  readonly schwellenwertVielleicht: {
    readonly absolutCent: number;
    readonly relativZumBedarf: number;
  };

  readonly kindergeldMonatlichCent: number;

  /**
   * § 9a Satz 1 Nr. 1 Buchst. a EStG — Werbungskosten-Pauschbetrag bei Einkuenften
   * aus nichtselbstaendiger Arbeit, Jahresbetrag. Eine EStG-Groesse, deshalb hier
   * und nicht unter `wohngeld`.
   */
  readonly arbeitnehmerPauschbetragJahrCent: number;

  /**
   * § 9a Satz 1 Nr. 3 EStG — Werbungskosten-Pauschbetrag bei Renten (wiederkehrende
   * Bezuege nach § 22 Nr. 1); fuer Versorgungsbezuege gilt nach Nr. 1 Buchst. b
   * derselbe Betrag. Jahresbetrag.
   */
  readonly rentenPauschbetragJahrCent: number;

  /**
   * § 20 Abs. 1a SGB II i.V.m. § 8 RBEG — Regelbedarfsstufen 1 bis 6. Seit 2011
   * zwischen SGB II und SGB XII vereinheitlicht, deshalb hier und nicht unter
   * `buergergeld`: Das Grundsicherungs-Modul braucht dieselben Werte.
   */
  readonly regelbedarf: RegelbedarfKonstanten;

  /**
   * § 7a SGB II i.V.m. § 235 Abs. 2 SGB VI — Regelaltersgrenze nach Geburtsjahr.
   * Ebenfalls systemuebergreifend (SGB II und SGB XII grenzen sich darueber ab).
   */
  readonly regelaltersgrenze: RegelaltersgrenzeKonstanten;

  readonly wohngeld: WohngeldKonstanten;
  readonly buergergeld: BuergergeldKonstanten;
  readonly grundsicherung: GrundsicherungKonstanten;
  readonly kinderzuschlag: KinderzuschlagKonstanten;
  readonly unterhaltsvorschuss: UnterhaltsvorschussKonstanten;
}

export interface RegelbedarfKonstanten {
  /** Alleinstehende und Alleinerziehende */
  readonly stufe1Cent: number;
  /** je Partnerin oder Partner in der Bedarfsgemeinschaft */
  readonly stufe2Cent: number;
  /** Erwachsene unter 25 im Haushalt der Eltern (§ 20 Abs. 2 Satz 2 Nr. 2 SGB II) */
  readonly stufe3Cent: number;
  /** Jugendliche vom 15. Lebensjahr bis zur Volljaehrigkeit */
  readonly stufe4Cent: number;
  /** Kinder vom 7. bis zum 14. Lebensjahr */
  readonly stufe5Cent: number;
  /** Kinder bis zur Vollendung des 6. Lebensjahres */
  readonly stufe6Cent: number;
  /**
   * § 23 Nr. 1 SGB II, § 20 Abs. 2 SGB II — Alter in vollen Jahren, ab dem die
   * naechste Stufe gilt ("unter" = noch die juengere Stufe).
   */
  readonly altersgrenzenJahre: {
    readonly stufe6Unter: number;
    readonly stufe5Unter: number;
    readonly stufe4Unter: number;
    readonly stufe3Unter: number;
  };
}

export interface RegelaltersgrenzeKonstanten {
  /** aufsteigend: Jahrgaenge bis einschliesslich `bisGeburtsjahr` erreichen die Grenze nach `monate` Lebensmonaten */
  readonly staffel: readonly { readonly bisGeburtsjahr: number; readonly monate: number }[];
  /** fuer alle spaeteren Jahrgaenge */
  readonly regelMonate: number;
}

/** docs/module-specs/buergergeld.md 4 — Neue Grundsicherung (SGB II) */
export interface BuergergeldKonstanten {
  /** SPEC.md 6.5.2 — grobes Modul, Spanne statt Punktwert */
  readonly unschaerfe: Unschaerfe;

  /** § 7 Abs. 1 Nr. 1 SGB II — Mindestalter erwerbsfaehiger Leistungsberechtigter */
  readonly mindestalterJahre: number;
  /** § 2 BGB — massgeblich fuer "minderjaehriges Kind" in § 11b Abs. 3 und § 21 Abs. 3 SGB II */
  readonly volljaehrigAbJahre: number;

  /** § 11b Abs. 2 und 3 SGB II — Erwerbstaetigenfreibetrag, bemessen am Brutto */
  readonly erwerbstaetigenfreibetrag: {
    readonly grundfreibetragCent: number;
    /** aufsteigend; jede Stufe gilt fuer den Bruttoanteil von `vonCent` bis `bisCent` */
    readonly stufen: readonly {
      readonly vonCent: number;
      readonly bisCent: number;
      readonly satz: number;
    }[];
    /** § 11b Abs. 3 Satz 3 — ersetzt `bisCent` der letzten Stufe bei minderjaehrigem Kind */
    readonly obergrenzeMitMinderjaehrigemKindCent: number;
  };

  /**
   * § 12 SGB II — altersabhaengiger Vermoegensfreibetrag je Person, aufsteigend
   * nach `abAlterJahre`. Nicht ausgeschoepfte Freibetraege kommen den uebrigen
   * Mitgliedern zugute (buergergeld.md 4.2), deshalb wird summiert.
   */
  readonly vermoegensfreibetraege: readonly {
    readonly abAlterJahre: number;
    readonly betragCent: number;
  }[];

  /**
   * § 11b Abs. 1 Satz 1 Nr. 3 SGB II i.V.m. § 6 Abs. 1 Nr. 1 GrusiGV — Pauschale fuer
   * private Versicherungen bei Volljaehrigen ohne Erwerbseinkommen (bei Erwerbstaetigen
   * im Grundfreibetrag enthalten). Abgezogen von der NG-Rechnung
   * und vom Kinderzuschlag-Modul.
   */
  readonly versicherungspauschaleCent: number;

  /** § 21 SGB II — Mehrbedarfe, als Anteil des Regelbedarfs */
  readonly mehrbedarf: {
    /** § 21 Abs. 2 — nach der 12. Schwangerschaftswoche */
    readonly werdendeMutterSatz: number;
    /** § 21 Abs. 3 */
    readonly alleinerziehend: {
      readonly satzPauschal: number;
      readonly satzJeKind: number;
      readonly hoechstsatz: number;
      /** Nr. 1: ein Kind unter diesem Alter ... */
      readonly kleinkindUnterJahre: number;
      /** ... oder zwei bis drei Kinder unter diesem Alter */
      readonly kindUnterJahre: number;
      readonly pauschalAbKindern: number;
      readonly pauschalBisKindern: number;
    };
  };
}

/**
 * docs/module-specs/grundsicherung-recherche-2026-12.md — Grundsicherung im Alter und bei
 * Erwerbsminderung (SGB XII, 4. Kapitel). Regelbedarf, Altersstaffel und die Saetze fuer
 * Alleinerziehende und Schwangere stehen schon in `regelbedarf`, `regelaltersgrenze` und
 * `buergergeld.mehrbedarf`. Deckel sind Anteile der Regelbedarfsstufe 1, keine Betraege:
 * Sie aendern sich mit ihr.
 */
export interface GrundsicherungKonstanten {
  /** SPEC.md 6.5.2 — grobes Modul, Spanne statt Punktwert */
  readonly unschaerfe: Unschaerfe;
  /** § 30 Abs. 1 SGB XII — Anteil der eigenen Regelbedarfsstufe */
  readonly merkzeichenGSatz: number;
  /** § 82 Abs. 3 Satz 1 SGB XII — vom Brutto */
  readonly erwerbsfreibetrag: { readonly satz: number; readonly deckelAnteilStufe1: number };
  /** § 82a Abs. 1 (gesetzliche Rente) und § 82 Abs. 4 SGB XII (zusaetzliche Vorsorge) */
  readonly rentenfreibetrag: {
    readonly sockelCent: number;
    readonly satz: number;
    readonly deckelAnteilStufe1: number;
  };
  /** § 43 Abs. 2 SGB XII — Kapitalertraege je Kalenderjahr */
  readonly kapitalertraegeFreiJahrCent: number;
  /** § 3 Abs. 5 VO zu § 82 SGB XII — monatlich bei Erwerbstaetigkeit */
  readonly arbeitsmittelCent: number;
  /** § 1 VO zu § 90 Abs. 2 Nr. 9 SGB XII */
  readonly vermoegensfreibetrag: {
    readonly jeErwachsenemCent: number;
    readonly jeUnterhaltenemCent: number;
  };
  /** § 94 Abs. 1a SGB XII — Jahreseinkommen je Kind oder Elternteil, nur Hinweistext */
  readonly unterhaltsgrenzeJahrCent: number;
}

/**
 * Wohnkostenanteil der Eltern, ein Wert je Kinderzahl 1 bis 10 (Index 0 = 1 Kind).
 * Anteile, keine Betraege — Dezimalzahlen (docs/konventionen.md 4).
 */
export type ProKinderzahl = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** docs/module-specs/kinderzuschlag.md 4 — Kinderzuschlag (§ 6a BKGG) */
export interface KinderzuschlagKonstanten {
  /** § 6a Abs. 2 BKGG — Hoechstbetrag je Kind einschliesslich Sofortzuschlag (Satz 4) */
  readonly hoechstbetragJeKindCent: number;
  /** § 6a Abs. 1 Satz 1 BKGG — Kinder "unter 25 Jahren" */
  readonly kindUnterJahre: number;
  /** § 6a Abs. 1 Nr. 2 BKGG — Mindesteinkommen der Eltern, brutto */
  readonly mindesteinkommenPaarCent: number;
  readonly mindesteinkommenAlleinerziehendCent: number;
  /** § 6a Abs. 3 Satz 3 BKGG — Minderung durch Einkommen des Kindes */
  readonly minderungssatzKindeseinkommen: number;
  /**
   * § 6a Abs. 6 Satz 3 BKGG — Minderung durch Erwerbseinkuenfte der Eltern ueber dem
   * Gesamtbedarf. Anderes Einkommen mindert in voller Hoehe (Satz 4) — das ist
   * Gesetzeslogik, keine Konstante.
   */
  readonly minderungssatzErwerbseinkommen: number;
  /** § 6a Abs. 3 Satz 5, Abs. 5 Satz 3 BKGG — Vermoegensfreibetrag */
  readonly vermoegensfreibetragBerechtigteCent: number;
  readonly vermoegensfreibetragJeWeiteresMitgliedCent: number;
  /** § 6a Abs. 1a Nr. 1 BKGG — der Bedarfsgemeinschaft fehlen hoechstens ... */
  readonly erweiterterZugangHoechstensFehlendCent: number;
  /** § 6a Abs. 1a Nr. 2 BKGG — Absetzbetraege nach § 11b Abs. 2 bis 3 SGB II mindestens ... */
  readonly erweiterterZugangMindestAbsetzbetragCent: number;
  /** § 6a Abs. 5 Satz 4 BKGG i.V.m. 12. Existenzminimumbericht — Wohnanteil der Eltern */
  readonly wohnanteilAlleinerziehend: ProKinderzahl;
  readonly wohnanteilPaar: ProKinderzahl;
  /**
   * 12. Existenzminimumbericht (BT-Drs. 19/5400) Uebersicht 4, Werte 2020, Kosten der
   * Unterkunft plus Heizkosten, Jahresbetraege. Aus ihnen ist die Tabelle oben
   * abgeleitet; gebraucht nur fuer mehr als zehn Kinder, wo die DA-KiZ nicht tabelliert.
   */
  readonly wohnbedarf12EmbJahrCent: {
    readonly alleinstehendCent: number;
    readonly ehepaarCent: number;
    readonly kindCent: number;
  };
}

/**
 * docs/module-specs/unterhaltsvorschuss-recherche-2026-12.md, Konstanten-Vorschlag.
 * Der Zahlbetrag ist KEINE Konstante: Er ergibt sich aus dem Mindestunterhalt minus
 * `kindergeldMonatlichCent` (§ 2 Abs. 2 UVG) und folgt damit dessen Vorbehalt.
 */
export interface UnterhaltsvorschussKonstanten {
  /** § 2 Abs. 1 UVG i.V.m. § 1612a Abs. 1 Satz 3 BGB und § 1 MinUhV — Altersstufen 1 bis 3 */
  readonly mindestunterhaltCent: {
    readonly stufe1: number;
    readonly stufe2: number;
    readonly stufe3: number;
  };
  /** § 1612a Abs. 1 Satz 3 BGB — zweite Stufe ab dem 6., dritte ab dem 12. Geburtstag */
  readonly altersstufeAbJahren: { readonly stufe2: number; readonly stufe3: number };
  /** § 1 Abs. 1 Nr. 1 UVG — ohne Zusatzvoraussetzung bis zum 12. Geburtstag */
  readonly altersgrenzeOhneZusatzUnterJahren: number;
  /** § 1 Abs. 1a Satz 1 UVG — bis zum 18. Geburtstag */
  readonly altersgrenzeUnterJahren: number;
  /** § 1 Abs. 1a Satz 1 Nr. 2 UVG — Einkommen des Elternteils, ohne § 11b SGB II, ohne Kindergeld */
  readonly mindesteinkommenElternteilAb12Cent: number;
  /** UVG-RL 2.5.1 Abs. 1 — unter 15 wird der Schulbesuch unterstellt (§ 2 Abs. 4 greift nicht) */
  readonly kindeseinkommenAbJahren: number;
  /** § 2 Abs. 4 Satz 2 Hs. 2 UVG — zusaetzlicher Abzug bei Auszubildenden */
  readonly ausbildungspauschaleCent: number;
  /** § 2 Abs. 4 Satz 3 UVG — das Kindeseinkommen mindert "zur Haelfte" */
  readonly kindeseinkommenAnrechnungsquote: number;
  /** § 9 Abs. 3 Satz 3 UVG — "Betraege unter 5 Euro werden nicht geleistet" */
  readonly mindestauszahlungCent: number;
  /** § 2 Abs. 1 Satz 3 UVG, UVG-RL 2.2.1 — Teilmonat: je Tag 1/30 */
  readonly tageJeMonat: number;
}

/**
 * SPEC.md 6.5.2 — Unschaerfe grober Module. Steht hier bereits als Vertrag,
 * weil die erste grobe Rechnung (Grundsicherung, Buergergeld, BAfoeG) sie
 * braucht; Wohngeld ist `detailliert` und hat keine.
 */
export interface Unschaerfe {
  readonly relativ: number;
  readonly absolutMinCent: number;
}

/** Ein Wert je Mietstufe I bis VII, in dieser Reihenfolge. */
export type ProMietstufe = readonly [number, number, number, number, number, number, number];

/**
 * Koeffizienten nach Anlage 2 WoGG. Keine Betraege, sondern Faktoren — sie
 * bleiben Dezimalzahlen (docs/konventionen.md 4).
 */
export interface AnlageZweiZeile {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

/** Mindestwerte nach Anlage 3 WoGG, in Cent. */
export interface AnlageDreiZeile {
  readonly mindestMCent: number;
  readonly mindestYCent: number;
}

export interface WohngeldKonstanten {
  /** § 21 Nr. 1 WoGG — darunter besteht kein Anspruch */
  /**
   * § 21 Abs. 2 WoGG n.F. (ab 2027) — erhebliches Vermoegen liegt "in der Regel"
   * vor, wenn die Summe ueber erstem Mitglied plus je weiterem liegt, gedeckelt.
   * Fehlt das Feld, kennt der Rechtsstand keine feste Grenze: Bis 2026 war
   * § 21 Nr. 3 ein unbestimmter Rechtsbegriff, und das Modul prueft dann nicht.
   */
  readonly vermoegensgrenze?: {
    readonly erstesMitgliedCent: number;
    readonly jeWeiteresCent: number;
    readonly hoechstensCent: number;
  };
  readonly bagatellgrenzeCent: number;

  /**
   * Anlage 1 WoGG — Hoechstbetraege fuer Miete und Belastung, je
   * Haushaltsgroesse 1 bis 6 und je Mietstufe. Darueber gilt `mehrbetragAbSieben`.
   */
  readonly anlage1: readonly ProMietstufe[];
  /** Anlage 1, Zeile "je weiteres" — Zuschlag je Mitglied ueber sechs */
  readonly anlage1MehrbetragCent: ProMietstufe;

  /** § 12 Abs. 6 WoGG — pauschal nach Haushaltsgroesse, nicht nach Quadratmetern */
  readonly heizkostenkomponenteCent: {
    readonly ersteCent: number;
    readonly zweiteCent: number;
    readonly jeWeitereCent: number;
  };
  /** § 12 Abs. 7 WoGG — ebenfalls pauschal, unabhaengig vom Sanierungszustand */
  readonly klimakomponenteCent: {
    readonly ersteCent: number;
    readonly zweiteCent: number;
    readonly jeWeitereCent: number;
  };

  /** Anlage 2 WoGG, Haushaltsgroesse 1 bis 12 */
  readonly anlage2: readonly AnlageZweiZeile[];
  /** Anlage 3 WoGG, Haushaltsgroesse 1 bis 12 */
  readonly anlage3: readonly AnlageDreiZeile[];

  /** § 19 Abs. 3 WoGG — je Mitglied ueber zwoelf, gedeckelt auf M */
  readonly zuschlagAbDreizehnCent: number;

  /** § 16 WoGG — pauschale Abzuege, kumulativ hoechstens 30 % */
  readonly abzugssatzJeArt: number;

  /** § 17 WoGG — Freibetraege als Jahresbetraege */
  readonly freibetraegeJahrCent: {
    readonly schwerbehinderungCent: number;
    readonly nsVerfolgungCent: number;
    readonly alleinerziehendCent: number;
    readonly kindeseinkommenHoechstensCent: number;
  };

  /**
   * § 18 Satz 1 WoGG — Abzug fuer gezahlten Unterhalt ohne Titel, hoechstens je Empfaenger
   * und Jahr. Mit Titel, notarieller Vereinbarung oder Bescheid gilt der festgelegte
   * Betrag statt des Deckels (Satz 2).
   */
  readonly unterhaltsabzugHoechstensJahrCent: Readonly<Record<Unterhaltsempfaenger, number>>;

  /** § 13 WoGV — Bewirtschaftungskosten beim Lastenzuschuss, je Quadratmeter und Jahr */
  readonly bewirtschaftungJeQmJahrCent: number;
}
