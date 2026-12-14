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

  readonly wohngeld: WohngeldKonstanten;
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

  /** § 13 WoGV — Bewirtschaftungskosten beim Lastenzuschuss, je Quadratmeter und Jahr */
  readonly bewirtschaftungJeQmJahrCent: number;
}
