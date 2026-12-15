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
  /** nur Kinderzuschlag */
  readonly erweiterterZugang?: ErweiterterZugang;
  /**
   * nur Unterhaltsvorschuss: Mindestens ein Kind ab 12 erfuellt weder Alternative B1 noch
   * C des § 1 Abs. 1a UVG; ueber seinen Zugang entscheidet das NG-Ergebnis (orchestrator.md 6.2).
   */
  readonly zugangHaengtAnNeuerGrundsicherung?: boolean;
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
