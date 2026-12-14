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
}

/**
 * Die Begruendung ist Text fuer den Report, kein Rechenergebnis — deshalb liegt
 * sie neben der `ModuleCalculation` aus SPEC.md 6.3 und nicht darin.
 */
export interface Begruendung {
  readonly erfuellteKriterien: readonly string[];
  readonly nichtErfuellteKriterien: readonly string[];
}

export interface Modulausgabe {
  readonly berechnung: ModuleCalculation;
  readonly begruendung: Begruendung;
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
