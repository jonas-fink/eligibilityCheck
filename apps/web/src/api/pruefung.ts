import type { PruefungRequestWire, PruefungResponse } from '@eligibilitycheck/shared';
import { postJson } from './api-client.js';

/**
 * Der Kernendpunkt. Zustandslos: Was hier hingeht, wird auf dem Server nicht
 * gespeichert (SPEC.md 9.2). Der bewusste Uebergang "anonym -> gespeichert" ist
 * ein eigener Nutzerschritt und ein eigener Endpunkt.
 */
export function fuehrePruefungDurch(anfrage: PruefungRequestWire): Promise<PruefungResponse> {
  return postJson<PruefungResponse>('/pruefung', anfrage);
}
