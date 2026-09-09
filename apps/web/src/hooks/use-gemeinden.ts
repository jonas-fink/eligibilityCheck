import { useEffect, useState } from 'react';
import type { GemeindenResponse } from '@eligibilitycheck/shared';
import { ladeGemeinden } from '../api/referenz.js';

/**
 * Loest eine Postleitzahl in ihre Gemeinden auf (docs/module-specs/wohngeld.md 4.4).
 *
 * Bei 97 Prozent der Postleitzahlen tragen alle Gemeinden dieselbe Mietstufe —
 * dann ist `rueckfrageNoetig` false und der Wizard fragt nicht. Die Rueckfrage
 * ist ein seltener Sonderfall, kein Regelschritt.
 */
export interface GemeindenZustand {
  readonly gemeinden: GemeindenResponse['gemeinden'];
  readonly rueckfrageNoetig: boolean;
  readonly laedt: boolean;
}

const LEER: GemeindenZustand = { gemeinden: [], rueckfrageNoetig: false, laedt: false };

export function useGemeinden(plz: string): GemeindenZustand {
  const [zustand, setZustand] = useState<GemeindenZustand>(LEER);

  useEffect(() => {
    if (!/^\d{5}$/.test(plz)) {
      setZustand(LEER);
      return;
    }

    let abgebrochen = false;
    setZustand((vorher) => ({ ...vorher, laedt: true }));

    ladeGemeinden(plz)
      .then((antwort) => {
        if (abgebrochen) return;
        setZustand({
          gemeinden: antwort.gemeinden,
          rueckfrageNoetig: !antwort.mietstufeEindeutig && antwort.gemeinden.length > 1,
          laedt: false,
        });
      })
      .catch(() => {
        // Faellt die Aufloesung aus, bleibt der Wizard bedienbar: Das Modul
        // meldet dann `nicht_pruefbar` statt einer geratenen Mietstufe.
        if (!abgebrochen) setZustand(LEER);
      });

    return () => {
      abgebrochen = true;
    };
  }, [plz]);

  return zustand;
}
