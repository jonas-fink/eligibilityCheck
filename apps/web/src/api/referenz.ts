import type { GemeindenResponse } from '@eligibilitycheck/shared';
import { getJson } from './api-client.js';

/**
 * Gemeinden zu einer Postleitzahl (docs/architektur.md 5.1).
 *
 * Die Antwort enthaelt keine Nutzerdaten und wird vom Server als cachefaehig
 * ausgewiesen — anders als die Pruefung, die nirgends zwischengespeichert wird.
 */
export function ladeGemeinden(plz: string): Promise<GemeindenResponse> {
  return getJson<GemeindenResponse>(`/referenz/gemeinden?plz=${encodeURIComponent(plz)}`);
}
