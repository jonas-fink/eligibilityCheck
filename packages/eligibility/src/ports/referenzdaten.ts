/**
 * Der Weg der Referenzdaten in die Fachlogik (docs/architektur.md 8.3).
 *
 * packages/eligibility darf die Mietstufen- und PLZ-Daten nicht selbst laden —
 * es kennt kein Dateisystem (architektur.md 3.2). Der Weg hinein ist deshalb
 * ein Vertrag: apps/api laedt die Artefakte einmal beim Start in zwei Maps und
 * reicht eine Implementierung herein. Tests injizieren ein Fake mit einer
 * Handvoll Eintraege.
 */

/** Amtlicher Gemeindeschluessel, achtstellig, z. B. "01002000" fuer Kiel. */
export type Ags = string;

/** Mietstufe I bis VII (docs/module-specs/wohngeld.md 4.4). */
export type Mietstufe = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ReferenzdatenPort {
  /**
   * Eine PLZ kann mehrere Gemeinden treffen — 24113 trifft zwei. Deshalb eine
   * Liste: Welche Gemeinde gemeint ist, entscheidet der Nutzer in der UI. Die
   * Fachlogik raet nicht (architektur.md 8.3).
   */
  agsFuerPlz(plz: string): readonly Ags[];

  /** `undefined`, wenn die Gemeinde nicht hinterlegt ist -> nicht_pruefbar. */
  mietstufeFuerAgs(ags: Ags): Mietstufe | undefined;
}

/**
 * Ein Port ohne Daten. Modul 1 injiziert diesen, weil das Build-Artefakt aus
 * architektur.md 8.3 noch nicht erzeugt wird — jede Pruefung endet damit
 * ehrlich in `nicht_pruefbar` statt in einer geratenen Zahl.
 *
 * ponytail: bewusst leer, nicht kaputt. Modul 2 ersetzt ihn durch die
 * Map-Implementierung in apps/api, ohne dass sich der Vertrag aendert.
 */
export const LEERER_REFERENZDATEN_PORT: ReferenzdatenPort = {
  agsFuerPlz: () => [],
  mietstufeFuerAgs: () => undefined,
};
