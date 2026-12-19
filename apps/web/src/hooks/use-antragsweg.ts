import { useEffect, useState } from 'react';
import type { AntragswegResponse, OertlichesSystem } from '@eligibilitycheck/shared';
import { ladeAntragsweg } from '../api/referenz.js';

export type AntragswegZustand =
  { art: 'ohneOrt' } | { art: 'laedt' } | { art: 'fertig'; antwort: AntragswegResponse };

/**
 * Lädt den örtlichen Antragsweg, sobald die Gemeinde feststeht. Der Zustand
 * gehört immer zur aktuellen Gemeinde: Wechselt sie, heißt es wieder „lädt“,
 * statt kurz die Stelle des vorigen Orts zu zeigen.
 */
export function useAntragsweg(
  system: OertlichesSystem,
  ags: string | undefined,
): AntragswegZustand {
  const [geladen, setGeladen] = useState<{ ags: string; antwort: AntragswegResponse }>();

  useEffect(() => {
    if (!ags) return;
    let abgebrochen = false;
    void ladeAntragsweg(system, ags).then((antwort) => {
      if (!abgebrochen) setGeladen({ ags, antwort });
    });
    return () => {
      abgebrochen = true;
    };
  }, [system, ags]);

  if (!ags) return { art: 'ohneOrt' };
  if (geladen?.ags !== ags) return { art: 'laedt' };
  return { art: 'fertig', antwort: geladen.antwort };
}
