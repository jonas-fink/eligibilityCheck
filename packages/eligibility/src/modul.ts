import type {
  Berechnungsart,
  Betragsart,
  EligibilityResult,
  Genauigkeit,
  Haushalt,
  ModuleCalculation,
  SystemKey,
} from '@eligibilitycheck/shared';
import type { Konstanten, Unschaerfe } from './constants/index.js';
import type { ReferenzdatenPort } from './ports/referenzdaten.js';

/**
 * Was jedes Rule-Modul hereinbekommt. Alles, was eine Berechnung braucht, steht
 * hier — insbesondere der Stichtag und die Konstanten. Ein Rule-Modul greift nie
 * selbst auf Zeit, Zufall, Umgebung oder Dateisystem zu (docs/konventionen.md 6).
 */
export interface Berechnungseingabe {
  readonly haushalt: Haushalt;
  readonly konstanten: Konstanten;
  readonly referenzdaten: ReferenzdatenPort;
  /** die Antworten aus Wizard-Schritt 3, je System; ungeparst (SPEC.md 6.2.1) */
  readonly systemSpecificAnswers: Readonly<Record<string, unknown>>;
  /**
   * Nur Unterhaltsvorschuss, zweiter Lauf (orchestrator.md 6.2): das Ergebnis der Neuen
   * Grundsicherung aus dem ersten Lauf. Fehlt es, rechnet das Modul Kinder ab 12, deren
   * Zugang nach § 1 Abs. 1a Nr. 1 UVG daran haengt, vorlaeufig mit.
   */
  readonly neueGrundsicherungFuerUvg?: NeueGrundsicherungFuerUvg;
  /**
   * Nur Neue Grundsicherung: wer im selben Haushalt Grundsicherung nach dem SGB XII bekommt
   * (orchestrator.md 6.4). Fehlt es, rechnet das Modul alle Personen mit.
   */
  readonly sgb12ImHaushalt?: Sgb12ImHaushalt;
  /**
   * BAföG und Berufsausbildungsbeihilfe im Haushalt, je Leistung und Person, wenn die Fragen dazu
   * beantwortet sind (orchestrator.md 6.5)
   */
  readonly ausbildungsfoerderungImHaushalt?: readonly AusbildungsfoerderungImHaushalt[];
}

export interface AusbildungsfoerderungImHaushalt {
  readonly leistung: 'bafoeg' | 'bab';
  readonly personId: string;
  /**
   * Was davon bei DIESER Leistung als Einkommen zaehlt (BAföG ohne § 14b, mit Darlehen; BAB ohne
   * § 64 Abs. 3 bei der NG); steckt schon in `einkommen.arten.sonstigeCent` der Person. 0, wenn es
   * hier nicht zaehlt.
   */
  readonly einkommenCent: number;
  /** Die Person bekommt DIESE Leistung wegen ihrer Ausbildung sicher nicht */
  readonly ausgeschlossen: boolean;
}

/**
 * Ausschluss wegen einer Ausbildung, die dem Grunde nach mit BAföG oder BAB gefoerdert wird:
 *  - 'mitAntrag': § 7 Abs. 6 Nr. 2 SGB II — kein Ausschluss, solange BAföG beantragt ist, gezahlt
 *    wird oder nur am Einkommen oder Vermoegen scheitert
 *  - 'offen': Ob die Ausbildung gefoerdert wird, steht nach den Antworten nicht fest
 */
export type BafoegAusschluss = 'ausgeschlossen' | 'nicht' | 'mitAntrag' | 'offen';

/** Was die anderen Leistungen vom BAföG-Ergebnis wissen muessen (orchestrator.md 5.3, 6.5) */
export interface BafoegWirkung {
  readonly personId: string;
  /** Die Ausbildung beginnt erst in einem spaeteren Monat: heute zaehlt noch nichts */
  readonly abBeginn: boolean;
  /** Foerderung ohne Kinderbetreuungszuschlag (§ 14b Abs. 2 BAföG); ungleich, wenn etwas offen ist */
  readonly mindestensCent: number;
  readonly hoechstensCent: number;
  /** 1/2 an Hochschulen, sonst 1 (§ 17 BAföG) */
  readonly zuschussanteil: number;
  /** Fehlt ein System, gilt die Regel ohne BAföG-Antworten (`markiereAusbildung`) */
  readonly ausschluss: Partial<Record<SystemKey, BafoegAusschluss>>;
}

/** Was die anderen Leistungen von der Berufsausbildungsbeihilfe wissen muessen (bab.md 6) */
export interface BabWirkung {
  readonly personId: string;
  /** Die Ausbildung beginnt erst in einem spaeteren Monat: heute zaehlt noch nichts */
  readonly abBeginn: boolean;
  /** BAB mit dem Zuschlag fuer Kinderbetreuung; ungleich, wenn etwas offen ist */
  readonly mindestensCent: number;
  readonly hoechstensCent: number;
  /** § 64 Abs. 3 S. 1 SGB III — zaehlt bei der NG nicht als Einkommen (§ 11a Abs. 3 S. 2 Nr. 4 SGB II) */
  readonly kinderbetreuungCent: number;
  /** Fehlt ein System, sagen die BAB-Antworten dort nichts (`markiereAusbildung`) */
  readonly ausschluss: Partial<Record<SystemKey, BafoegAusschluss>>;
}

/** Was die anderen Leistungen vom Elterngeld-Ergebnis wissen muessen (orchestrator.md 6.6) */
export interface ElterngeldWirkung {
  readonly personId: string;
  /** Der Anspruch steht fest und der Betrag bis auf die Spanne auch; sonst wird nichts eingerechnet */
  readonly sicher: boolean;
  /** Die Person bekommt es schon: Es kann im eingetragenen Einkommen stecken */
  readonly laeuft: boolean;
  /** Wenn nicht `sicher`: was moeglich ist, vom Mindest- bis zum Hoechstbetrag */
  readonly mitteCent: number;
  readonly vonCent: number;
  readonly bisCent: number;
  /** § 10 Abs. 1, 3, 4 BEEG (Wohngeld) */
  readonly freiCent: number;
  /** § 10 Abs. 5 BEEG (SGB II, SGB XII, KiZ): haengt am Einkommen vor der Geburt, ohne Mehrlinge */
  readonly freiNachAbs5Cent: number;
  /** Netto-Lohn waehrend des Bezugs; fehlt, wenn nicht gefragt */
  readonly lohnNettoCent?: number;
  /** Der erste Lebensmonat nach dem Mutterschaftsgeld, sonst 1 */
  readonly abLebensmonat: number;
}

export interface Sgb12ImHaushalt {
  /** Personen mit einem Betrag ueber 0 — ihr Bedarf und Einkommen gehoeren nicht ins SGB II */
  readonly empfaengerIds: readonly string[];
  /** Grenzbereich: Ob jemand Grundsicherung bekommt, steht nicht fest */
  readonly unsicher: boolean;
}

/**
 * § 1 Abs. 1a Satz 1 Nr. 1 UVG — bezieht das Kind Leistungen nach dem SGB II?
 * 'unklar', wenn die Neue Grundsicherung nur im Grenzbereich liegt oder nicht pruefbar ist.
 */
export type NeueGrundsicherungFuerUvg = 'anspruch' | 'keinAnspruch' | 'unklar';

/**
 * Die Begruendung ist Text fuer den Report, kein Rechenergebnis — deshalb liegt
 * sie neben der `ModuleCalculation` aus SPEC.md 6.3 und nicht darin.
 */
export interface Begruendung {
  readonly erfuellteKriterien: readonly string[];
  readonly nichtErfuellteKriterien: readonly string[];
}

/**
 * § 6a Abs. 1a BKGG (erweiterter Zugang) — was der Orchestrator vom Kinderzuschlag
 * braucht, um ihn trotz verbleibender Hilfebeduerftigkeit nicht zu verdraengen.
 * Interne Groesse zwischen Modul und Orchestrator, kein Teil des API-Vertrags
 * (`ModuleCalculation`); die Schwellen kommen aus dem Konstanten-Set des Moduls.
 */
export interface ErweiterterZugang {
  /** Summe der Absetzbetraege nach § 11b Abs. 2 bis 3 SGB II aus Erwerb der Eltern */
  readonly erwerbsAbsetzbetraegeCent: number;
  /** Abs. 1a Nr. 1 — hoechstens so viel darf nach KiZ und Wohngeld fehlen */
  readonly hoechstensFehlendCent: number;
  /** Abs. 1a Nr. 2 — mindestens so hoch muessen die Absetzbetraege sein */
  readonly mindestAbsetzbetragCent: number;
}

export interface Modulausgabe {
  readonly berechnung: ModuleCalculation;
  readonly begruendung: Begruendung;
  /**
   * Ersetzt den Punktbetrag im Report. BAföG: Eine Angabe fehlt, von der der Betrag abhaengt
   * (Einkommen der Eltern), `betragCent` ist dann die Untergrenze. Elterngeld: Das Netto ist nur
   * angenaehert, `betragCent` ist dann der gerechnete Mittelwert.
   */
  readonly spanne?: { readonly vonCent: number; readonly bisCent: number };
  /** nur BAföG: Schulen bekommen einen reinen Zuschuss, abweichend von `Regelmodul.betragsart` */
  readonly betragsart?: Betragsart;
  /** nur BAföG */
  readonly bafoegWirkung?: BafoegWirkung;
  /** nur Berufsausbildungsbeihilfe */
  readonly babWirkung?: BabWirkung;
  /** nur Elterngeld; fehlt, solange die Fragen nicht beantwortet sind oder es keins gibt */
  readonly elterngeldWirkung?: ElterngeldWirkung;
  /** nur Kinderzuschlag */
  readonly erweiterterZugang?: ErweiterterZugang;
  /**
   * nur Unterhaltsvorschuss: Mindestens ein Kind ab 12 erfuellt weder Alternative B1 noch
   * C des § 1 Abs. 1a UVG; ueber seinen Zugang entscheidet das NG-Ergebnis (orchestrator.md 6.2).
   */
  readonly zugangHaengtAnNeuerGrundsicherung?: boolean;
  /**
   * nur Grundsicherung (SGB XII): Im Haushalt leben Personen, die weder die Leistung bekommen
   * noch Partner einer berechtigten Person sind. Nur fuer die uebrigen schliesst § 7 Abs. 1
   * Nr. 5, Abs. 2 Nr. 2 WoGG das Wohngeld aus.
   */
  readonly weitereMitgliederOhneAusschluss?: boolean;
}

/**
 * Ein Rule-Modul: unveraenderliche Angaben zur Leistung plus eine reine
 * Berechnungsfunktion. Die Angaben oben aendern sich nicht mit dem Haushalt und
 * werden deshalb nicht bei jeder Pruefung neu erzeugt.
 */
export interface Regelmodul {
  readonly system: SystemKey;
  readonly berechnungsart: Berechnungsart;
  /** SPEC.md 6.5.4 — steuert die Darstellung, nicht der Betrag */
  readonly betragsart: Betragsart;
  readonly genauigkeit: Genauigkeit;
  readonly naechsteSchritte: EligibilityResult['naechsteSchritte'];
  /** SPEC.md 6.5.2 — nur Module mit genauigkeit 'grob'; liegt im versionierten Konstanten-Set */
  readonly unschaerfe?: (konstanten: Konstanten) => Unschaerfe;

  /** rein: gleiche Eingabe, gleiches Ergebnis, keine Seiteneffekte */
  berechne(eingabe: Berechnungseingabe): Modulausgabe;
}
