import {
  leiteHaushaltAb,
  zuBerechnendeSysteme,
  type EligibilityResult,
  type HaushaltEingabe,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { ladeKonstanten } from './constants/index.js';
import { toResult } from './ergebnis.js';
import type { Regelmodul } from './modul.js';
import type { ReferenzdatenPort } from './ports/referenzdaten.js';
import { wohngeldModul } from './rules/wohngeld.rules.js';

/**
 * Der Orchestrator (docs/orchestrator.md).
 *
 * STAND MODUL 1: Er ruft die registrierten Module und reicht die Ergebnisse
 * durch. Vorrang, Vermeidungspruefung und wechselseitige Anrechnung kommen mit
 * dem zweiten rechnenden Modul — vorher gibt es nichts zu priorisieren.
 *
 * Die Stelle ist trotzdem jetzt schon da, weil `toResult` nur hier aufgerufen
 * wird: Ein Rule-Modul darf die Vorrangfelder nie selbst setzen (SPEC.md 6.3.1).
 */
const MODULE: readonly Regelmodul[] = [wohngeldModul];

export interface PruefungsEingabe {
  readonly haushalt: HaushaltEingabe;
  /** SPEC.md 5.1 — steuert die Anzeige, nicht die Berechnung */
  readonly interessierendeSysteme: readonly SystemKey[];
  readonly systemSpecificAnswers?: Readonly<Record<string, unknown>>;
  readonly referenzdaten: ReferenzdatenPort;
  readonly rechtsstandVersion: string;
}

export function pruefe(eingabe: PruefungsEingabe): EligibilityResult[] {
  const konstanten = ladeKonstanten(eingabe.rechtsstandVersion);
  const haushalt = leiteHaushaltAb(eingabe.haushalt);

  // SPEC.md 5.1 — es wird die ganze Systemgruppe gerechnet, nicht nur das
  // Ausgewaehlte. Eine korrekte Wohngeld-Aussage ist ohne Kenntnis des
  // Neue-Grundsicherung-Anspruchs nicht moeglich.
  const zuRechnen = new Set(zuBerechnendeSysteme(eingabe.interessierendeSysteme));

  return MODULE.filter((modul) => zuRechnen.has(modul.system)).map((modul) =>
    toResult(
      modul,
      modul.berechne({
        haushalt,
        konstanten,
        referenzdaten: eingabe.referenzdaten,
        systemSpecificAnswers: eingabe.systemSpecificAnswers ?? {},
      }),
      konstanten.version,
    ),
  );
}
