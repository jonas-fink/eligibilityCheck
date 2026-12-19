import { useEffect, useState } from 'react';
import type { Gemeinde } from '@eligibilitycheck/shared';
import { ladeGemeinden } from '../api/referenz.js';

/**
 * Die Gemeinde für den örtlichen Antragsweg (docs/architektur.md 8.4).
 *
 * Der Wizard fragt nur nach, wenn sich die Mietstufe unterscheidet
 * (wohngeld.md 4.4). Für die zuständige Stelle zählt aber jede Gemeinde:
 * Trifft die Postleitzahl mehrere und hat der Wizard nicht gefragt, fragt die
 * Karte selbst, statt zu raten. Die Antwort gilt für alle Karten des Reports.
 */
export interface Wohngemeinde {
  /** achtstelliger Gemeindeschlüssel, sobald er feststeht */
  readonly ags: string | undefined;
  readonly laedt: boolean;
  /** nur bei einer Postleitzahl mit mehreren Gemeinden, die der Wizard offen ließ */
  readonly rueckfrage:
    { readonly gemeinden: readonly Gemeinde[]; readonly waehle: (ags: string) => void } | undefined;
}

const OHNE_ORT: Wohngemeinde = { ags: undefined, laedt: false, rueckfrage: undefined };

/**
 * `aktiv` erst, wenn eine Karte örtliche Links zeigt — sonst wird gar nicht
 * nachgeschlagen. `ausWizard` ist die Gemeinde, nach der der Wizard schon
 * gefragt hat; dann bleibt es bei ihr.
 */
export function useWohngemeinde(plz: string, ausWizard: string, aktiv: boolean): Wohngemeinde {
  const [geladen, setGeladen] = useState<{ plz: string; gemeinden: readonly Gemeinde[] }>();
  const [gewaehlt, setGewaehlt] = useState('');
  const nachschlagen = aktiv && !ausWizard && /^\d{5}$/.test(plz);

  useEffect(() => {
    if (!nachschlagen) return;
    let abgebrochen = false;
    ladeGemeinden(plz)
      .then(
        (antwort) => antwort.gemeinden,
        // Ohne Gemeinde bleibt der allgemeine Weg — die Karte ist trotzdem benutzbar
        () => [],
      )
      .then((gemeinden) => {
        if (!abgebrochen) setGeladen({ plz, gemeinden });
      });
    return () => {
      abgebrochen = true;
    };
  }, [nachschlagen, plz]);

  if (ausWizard) return { ags: ausWizard, laedt: false, rueckfrage: undefined };
  if (!nachschlagen) return OHNE_ORT;
  if (geladen?.plz !== plz) return { ...OHNE_ORT, laedt: true };

  const [einzige, ...weitere] = geladen.gemeinden;
  if (!einzige) return OHNE_ORT;
  if (weitere.length === 0) return { ags: einzige.ags, laedt: false, rueckfrage: undefined };
  return {
    ags: gewaehlt || undefined,
    laedt: false,
    rueckfrage: { gemeinden: geladen.gemeinden, waehle: setGewaehlt },
  };
}
