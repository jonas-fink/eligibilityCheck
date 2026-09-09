import { useContext } from 'react';
import { WizardContext, type WizardKontext } from '../context/wizard-context.js';

/**
 * Zugriff auf den Wizard-State. Der Hook ist die einzige Schnittstelle —
 * dahinter steht heute Context mit useReducer; ein spaeterer Wechsel auf einen
 * Store waere ein Datei-Tausch, kein Umbau der Schritte.
 */
export function useWizard(): WizardKontext {
  const kontext = useContext(WizardContext);
  if (!kontext) throw new Error('useWizard ausserhalb des WizardProvider verwendet');
  return kontext;
}
