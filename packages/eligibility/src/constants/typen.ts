import type { Bundesland, Unterhaltsempfaenger } from '@eligibilitycheck/shared';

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
  readonly bafoeg: BafoegKonstanten;
  /**
   * Berufsausbildungsbeihilfe. Bedarf (§ 61 Abs. 1 SGB III), Sozialpauschale und Elternfreibetraege
   * kommen aus `bafoeg` ("jeweils geltende"), hier nur die Werte des SGB III.
   */
  readonly bab: BabKonstanten;
  readonly elterngeld: ElterngeldKonstanten;
  /** § 9 WoFG und Landesrecht — null: fuer dieses Land liegen keine belegten Werte vor */
  readonly wbs: Readonly<Record<Bundesland, WbsLandesregel | null>>;
  /** Hinweise unter den Ergebniskarten (SPEC.md 6.5.7) — docs/module-specs/folgeleistungen.md 5 */
  readonly folgeleistungen: FolgeleistungenKonstanten;
}

/** Folgeleistungen — docs/module-specs/folgeleistungen.md. Keine Rechnung, nur Hinweise. */
export interface FolgeleistungenKonstanten {
  readonly studienstarthilfe: {
    /** § 56a Abs. 1 BAföG — einmalig */
    readonly einmaligCent: number;
    /** § 56 Abs. 1 S. 1 BAföG — das 25. Lebensjahr bei Beginn noch nicht vollendet */
    readonly unterJahren: number;
    readonly link: string;
  };
  readonly bildungUndTeilhabe: {
    /**
     * § 28 Abs. 3 SGB II, § 34 Abs. 3, 3a SGB XII mit Anlage — Teilbetraege des Schulbedarfs, die
     * in diesem Rechtsstand faellig werden. Der Hinweis nennt den naechsten ueber alle Sets
     * hinweg; `bestaetigt: false` haengt an einem Vorbehalt dieses Sets.
     */
    readonly schulbedarf: readonly {
      readonly faelligAm: string;
      readonly betragCent: number;
      readonly bestaetigt: boolean;
    }[];
    /** § 28 Abs. 7 S. 1 SGB II, § 34 Abs. 7 S. 1 SGB XII — Pauschale je Monat */
    readonly teilhabeMonatlichCent: number;
    /** § 28 Abs. 1 S. 2 SGB II (Bildung), Abs. 7 S. 1 (Teilhabe) */
    readonly bildungUnterJahren: number;
    readonly teilhabeUnterJahren: number;
    /**
     * Keine Norm: Bis zu diesem Alter fragt der Hinweis bei Kindern, die nicht zur Schule gehen,
     * nach Kita oder Tagespflege (§ 28 Abs. 2 S. 2, Abs. 6 S. 1 Nr. 2 SGB II). Schulpflicht ab 6.
     */
    readonly kitaBedingungUnterJahren: number;
    /** § 6b Abs. 2a BKGG — nur fuer den BKGG-Weg */
    readonly verjaehrungMonate: number;
    readonly link: string;
  };
  readonly rundfunkbeitrag: {
    /** null: fuer diesen Rechtsstand nicht bestaetigt, der Hinweis nennt keinen Betrag */
    readonly beitrag: { readonly monatlichCent: number; readonly stand: string } | null;
    /** § 4 Abs. 4 S. 2 RBStV */
    readonly rueckwirkungJahre: number;
    readonly link: string;
  };
}

/** BAföG — docs/module-specs/bafoeg.md */
export interface BafoegKonstanten {
  /** § 12 Abs. 1 und 2 — Schulen; `ohneBerufsausbildung` jeweils Nr. 1, `zweiterBildungsweg` Nr. 2 */
  readonly bedarfSchuleCent: Readonly<
    Record<
      'ohneBerufsausbildung' | 'zweiterBildungsweg',
      { readonly beiEltern: number; readonly auswaerts: number }
    >
  >;
  /** § 13 Abs. 1 */
  readonly grundbedarfCent: { readonly fachschuleKolleg: number; readonly hochschule: number };
  /** § 13 Abs. 2 */
  readonly unterkunftCent: { readonly beiEltern: number; readonly auswaerts: number };
  /** § 13a — Kranken- und Pflegeversicherung zusammen */
  readonly versicherungCent: { readonly studentisch: number; readonly freiwillig: number };
  /** § 5 Abs. 1 Nr. 9 SGB V — ab hier keine studentische Versicherung mehr */
  readonly studentischeVersicherungUnterJahren: number;
  /** § 14b */
  readonly kinderbetreuungCent: number;
  readonly kinderbetreuungKindUnterJahren: number;
  /** § 23 Abs. 1 */
  readonly freibetragSelbstCent: number;
  readonly freibetragEigenerEhegatteCent: number;
  readonly freibetragEigenesKindCent: number;
  /** § 25 Abs. 1, 3, 4 */
  readonly freibetragElternVerheiratetCent: number;
  readonly freibetragEinzelnCent: number;
  readonly freibetragWeiteresKindCent: number;
  readonly anrechnungssatz: number;
  readonly minderungJeKind: number;
  /** § 21 Abs. 2 — Anteil der Einkuenfte, gedeckelt je Jahr */
  readonly sozialpauschale: Readonly<
    Record<
      'angestellt' | 'sonstige',
      { readonly satz: number; readonly hoechstensJahrCent: number }
    >
  >;
  /** § 29 Abs. 1 */
  readonly vermoegenUnter30Cent: number;
  readonly vermoegenAb30Cent: number;
  readonly vermoegenJeAngehoerigemCent: number;
  readonly bewilligungszeitraumMonate: number;
  /** § 11 Abs. 3 Nr. 2, § 29 Abs. 1 Nr. 1 */
  readonly elternunabhaengigAbJahren: number;
  /** § 10 Abs. 3 */
  readonly hoechstalterBeiBeginnJahre: number;
  /** § 51 Abs. 4 */
  readonly mindestbetragCent: number;
  /** § 56 Abs. 1, § 56a */
  readonly studienstarthilfeCent: number;
  readonly studienstarthilfeUnterJahren: number;
  /** nur fuer den Hinweis im Report: Erhoehung geplant, nicht beschlossen */
  readonly erhoehungGeplant: boolean;
}

/** Berufsausbildungsbeihilfe — docs/module-specs/bab.md 11 */
export interface BabKonstanten {
  /** § 64 Abs. 1 SGB III */
  readonly arbeitskleidungCent: number;
  /** § 64 Abs. 3 Satz 1 SGB III — je aufsichtsbeduerftigem Kind */
  readonly kinderbetreuungJeKindCent: number;
  /** "aufsichtsbeduerftig" ist nicht definiert — Annahme, nicht bestaetigt (bab.md 9) */
  readonly kinderbetreuungKindUnterJahren: number;
  /** § 63 Abs. 3 Satz 3 i.V.m. § 86 SGB III */
  readonly pendelfahrtenHoechstensCent: number;
  /** § 67 Abs. 2 Satz 2 Nr. 3 SGB III — nur, wenn der Betrieb von den Eltern aus nicht erreichbar ist */
  readonly freibetragVerguetungCent: number;
  readonly freibetragElternZusatzCent: number;
  /** FW 67.2 B 21.1.31 — pauschale Steuer auf die Verguetung ueber der Grenze, je Monat */
  readonly steuerpauschale: { readonly satz: number; readonly freiMonatCent: number };
  /** § 60 Abs. 2 Nr. 1 SGB III */
  readonly volljaehrigAbJahren: number;
  /** § 71 Satz 2 SGB III */
  readonly mindestbetragCent: number;
  /** § 69 Abs. 1 Satz 2 SGB III, Regelfall */
  readonly bewilligungszeitraumMonate: number;
}

/** Elterngeld — docs/module-specs/elterngeld.md. Prozentsaetze in ganzen Promille. */
export interface ElterngeldKonstanten {
  /**
   * Geburten, fuer die diese Werte gelten (§ 28 Abs. 1b, geplante Reform). Massgeblich ist das
   * Geburtsdatum, nicht der Stichtag. `geburtVor` ist der erste Tag, den wir nicht rechnen.
   */
  readonly geburtAb: string;
  readonly geburtVor: string;
  /** § 2 Abs. 1, 2 — je volle `schrittCent` ein Promille mehr oder weniger */
  readonly ersatzrate: {
    readonly grundPromille: number;
    readonly hoechstensPromille: number;
    readonly mindestensPromille: number;
    readonly erhoehungUnterCent: number;
    readonly absenkungUeberCent: number;
    readonly schrittCent: number;
  };
  /** § 2 Abs. 1 Satz 2, Abs. 4; ElterngeldPlus jeweils die Haelfte (§ 4a Abs. 2) */
  readonly hoechstbetragCent: number;
  readonly mindestbetragCent: number;
  /** § 2 Abs. 3 Satz 2 — mehr zaehlt vom frueheren Einkommen nicht */
  readonly voreinkommenHoechstensCent: number;
  /** § 2a */
  readonly geschwisterbonus: {
    readonly promille: number;
    readonly mindestensCent: number;
    /** so viele Kinder, jedes juenger als `unterJahren`; das neue Kind zaehlt mit */
    readonly stufen: readonly { readonly kinder: number; readonly unterJahren: number }[];
    readonly beiBehinderungUnterJahren: number;
  };
  readonly mehrlingszuschlagCent: number;
  /** § 10 — bleibt bei anderen Leistungen hoechstens frei; ElterngeldPlus die Haelfte */
  readonly anrechnungsfreiCent: number;
  /**
   * § 2c Abs. 1 — ein Zwoelftel des Arbeitnehmer-Pauschbetrags nach dem Stand vom 1. Januar des
   * Jahres VOR der Geburt. Deshalb nicht `arbeitnehmerPauschbetragJahrCent`: Steigt der Betrag
   * 2027, wirkt das hier erst fuer Geburten ab 2028.
   */
  readonly pauschbetragMonatCent: number;
  /** § 1 Abs. 6 */
  readonly wochenstundenHoechstens: number;
  /** § 1 Abs. 8 */
  readonly einkommensgrenzeJahrCent: number;
  /** Grenzen in Lebensmonaten: § 4 Abs. 1, § 7 Abs. 1 */
  readonly basisBisLebensmonat: number;
  readonly erstantragBisLebensmonat: number;
  readonly plusBisLebensmonat: number;
  /**
   * Unser "Netto minus Pauschbetrag" trifft das Elterngeld-Netto (§§ 2c bis 2f) nur ungefaehr.
   * Abweichung des Elterngeldes, eigene Vergleichsrechnung (Recherche F4), kein Rechtswert.
   */
  readonly naeherung: {
    readonly abweichungCent: number;
    /** unter `geringesNettoUnterCent` ist die Naeherung schlechter (Midijob) */
    readonly abweichungGeringCent: number;
    readonly geringesNettoUnterCent: number;
    /** ab diesem Netto ist der Hoechstbetrag sicher */
    readonly hoechstbetragAbNettoCent: number;
  };
}

/** Einkommensgrenze aus Grundwerten; der Kinderbetrag kommt zum Personenzuschlag HINZU */
export interface WbsGrundwerte {
  readonly p1Cent: number;
  readonly p2Cent: number;
  readonly jeWeitereCent: number;
  readonly jeKindCent: number;
}

/** Nur SH: amtliche Summen statt Grundwerten, weil die Formel nicht amtlich belegt ist */
export interface WbsSummen {
  readonly summen: readonly {
    readonly erwachsene: number;
    readonly kinder: number;
    readonly cent: number;
  }[];
}

export interface WbsStufe {
  /** steht so im Report */
  readonly name: string;
  readonly grenze: WbsGrundwerte | WbsSummen;
  /** was die Stufe ueber die Reihenfolge hinaus bedeutet */
  readonly bedeutung?: string;
  /** Der WBS gilt nur fuer einzelne gefoerderte Wohnungen: 'vielleicht' statt 'ja' */
  readonly nurBestimmteWohnungen?: true;
}

/** docs/module-specs/wbs.md 4 — alle Betraege sind JAHRESbetraege in Cent */
export interface WbsLandesregel {
  /** aufsteigend; die niedrigste eingehaltene Stufe zaehlt */
  readonly stufen: readonly WbsStufe[];
  /** § 13 Abs. 3 Satz 2 LWoFG RP — die Summe wird auf volle 100 Euro aufgerundet */
  readonly aufVolleHundertEuro?: true;
  /** ISO-Tag; davor galten andere Grenzen, die nicht hinterlegt sind. Fehlt: Datum nicht ermittelt */
  readonly gueltigAb?: string;
  /** Warum oberhalb der belegten Grenze kein "nein" moeglich ist (TH, ST, MV) */
  readonly ungeklaertDarueber?: string;
  /** ab diesem Stichtag koennen neue, hier fehlende Grenzen gelten (F7 der Recherche) */
  readonly anpassungMoeglichAb?: string;

  /** Pauschalabzug in Prozent fuer jede Art (Steuer, KV/PV, RV), die gezahlt wird */
  readonly satzProzentJeZahlungsart: 0 | 10 | 12;
  /** Werbungskostenpauschale auf erhaltenen Unterhalt */
  readonly unterhaltPauschaleCent?: number;
  /** § 14 WFNG NRW — die Ausbildungsverguetung eines Kindes zaehlt nicht */
  readonly ausbildungsverguetungKindZaehltNicht?: true;
  readonly unterhaltHoechstensCent: Readonly<Record<Unterhaltsempfaenger, number>>;
  /** BW — die Hoechstbetraege gelten auch bei einem Titel */
  readonly unterhaltDeckelAuchMitTitel?: true;

  /** Freibetraege, die sich aus den Angaben ergeben */
  readonly freibetraege: {
    readonly zweiPersonenCent?: number;
    readonly haushaltMitKindCent?: number;
    readonly jeKindCent?: number;
    readonly alleinerziehend?: {
      readonly jeKindCent: number;
      /** einmalig zusaetzlich fuer das erste Kind (BW, § 24b EStG) */
      readonly erstesKindZusaetzlichCent?: number;
      readonly unterJahren?: number;
      readonly nurErwerbstaetig?: true;
    };
    /** eigenes Einkommen eines Kindes von 16 bis 24, hoechstens */
    readonly kindeseinkommenHoechstensCent?: number;
  };

  /** Freibetraege, die der Wizard nicht abfragt: Sie machen aus "nein" ein "vielleicht" */
  readonly nichtAbgefragt: {
    /** je Person der hoechste Betrag; bei BW hebt er ab zwei Personen die Grenze */
    readonly behinderung?: {
      readonly cent: number;
      readonly wer: string;
      readonly abPersonen?: number;
    };
    readonly ehe?: {
      readonly cent: number;
      readonly wer: string;
      readonly beideUnterJahren?: number;
      /** NW — bei zwei Personen gibt es den Betrag schon ohne Ehe */
      readonly abPersonen?: number;
    };
    readonly kinderbetreuung?: { readonly jeKindCent: number; readonly unterJahren: number };
  };

  readonly selbststaendigNichtPruefbar?: string;
  /** Ab diesem Vielfachen der Grenze kann das Amt wegen des Vermoegens ablehnen */
  readonly vermoegenFaktor?: number;

  /** Auskuenfte fuer den Report — nur, wo sie belegt sind */
  readonly gueltigkeit?: string;
  readonly zeitraum?: 'vorjahr' | 'letzte12Monate';
  readonly flaeche?: {
    readonly qm: readonly [number, number, number, number, number];
    readonly jeWeitereQm: number;
    readonly alleinerziehendMitEinemKindQm?: number;
  };
  readonly einRaumJePerson?: true;
  readonly hinweise?: readonly string[];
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

  /**
   * § 11b Abs. 2b Satz 4, 5 SGB II — von BAföG mindestens abzusetzen (statt der Pauschale), wenn
   * der Grundabsetzbetrag nicht schon vom Lohn abgezogen ist
   */
  readonly bafoegAbsetzbetragCent: number;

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
