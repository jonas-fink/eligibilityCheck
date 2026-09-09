import { createContext, useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { SystemKey } from '@eligibilitycheck/shared';

/**
 * Wizard-State im Client (docs/architektur.md 6.1).
 *
 * Persistenz ueber `sessionStorage`, NIE `localStorage`:
 *  - sessionStorage endet mit dem Tab. Finanzdaten ueberleben damit nicht das
 *    Schliessen des Browsers.
 *  - Auf einem geteilten oder oeffentlichen Rechner ist das der Unterschied
 *    zwischen "weg" und "liegt noch da".
 *
 * Der Wizard sagt das in einem Satz, statt es zu verschweigen.
 */

const SPEICHER_SCHLUESSEL = 'eligibilitycheck.wizard';

/**
 * Die Eingaben liegen als Rohtext vor, so wie sie im Formular stehen. Geparst
 * und nach Cent gewandelt wird erst an der Systemgrenze (konventionen.md 4) —
 * sonst muesste jeder Tastendruck ein gueltiger Betrag sein.
 */
export interface WizardEingaben {
  geburtsdatum: string;
  erwerbsstatusPrimaer: string;
  bruttoMonatlich: string;
  nettoMonatlich: string;
  vermoegen: string;
  plz: string;
  wohnort: string;
  /** amtlicher Gemeindeschluessel — nur noetig, wenn die PLZ mehrdeutig ist */
  gemeindeschluessel: string;
  bundesland: string;
  wohnverhaeltnis: 'miete' | 'eigentum';
  kaltmiete: string;
  nebenkosten: string;
  heizkosten: string;
  wohnflaeche: string;
}

export interface WizardState {
  schritt: number;
  eingaben: WizardEingaben;
  interessierendeSysteme: SystemKey[];
}

const LEERE_EINGABEN: WizardEingaben = {
  geburtsdatum: '',
  erwerbsstatusPrimaer: 'angestellt',
  bruttoMonatlich: '',
  nettoMonatlich: '',
  vermoegen: '0',
  plz: '',
  wohnort: '',
  gemeindeschluessel: '',
  bundesland: '',
  wohnverhaeltnis: 'miete',
  kaltmiete: '',
  nebenkosten: '',
  heizkosten: '',
  wohnflaeche: '',
};

const ANFANG: WizardState = { schritt: 0, eingaben: LEERE_EINGABEN, interessierendeSysteme: [] };

type Aktion =
  | { art: 'feldGeaendert'; feld: keyof WizardEingaben; wert: string }
  | { art: 'systemUmgeschaltet'; system: SystemKey }
  | { art: 'weiter' }
  | { art: 'zurueck' }
  | { art: 'geleert' };

function reduziere(state: WizardState, aktion: Aktion): WizardState {
  switch (aktion.art) {
    case 'feldGeaendert':
      return { ...state, eingaben: { ...state.eingaben, [aktion.feld]: aktion.wert } };
    case 'systemUmgeschaltet': {
      const gewaehlt = state.interessierendeSysteme.includes(aktion.system);
      return {
        ...state,
        interessierendeSysteme: gewaehlt
          ? state.interessierendeSysteme.filter((s) => s !== aktion.system)
          : [...state.interessierendeSysteme, aktion.system],
      };
    }
    case 'weiter':
      return { ...state, schritt: state.schritt + 1 };
    case 'zurueck':
      return { ...state, schritt: Math.max(0, state.schritt - 1) };
    case 'geleert':
      return ANFANG;
  }
}

export interface WizardKontext extends WizardState {
  setzeFeld(feld: keyof WizardEingaben, wert: string): void;
  schalteSystem(system: SystemKey): void;
  weiter(): void;
  zurueck(): void;
  leere(): void;
}

export const WizardContext = createContext<WizardKontext | undefined>(undefined);

export function WizardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduziere, undefined, ladeAusSession);

  const setzeFeld = useCallback((feld: keyof WizardEingaben, wert: string) => {
    dispatch({ art: 'feldGeaendert', feld, wert });
  }, []);
  const schalteSystem = useCallback((system: SystemKey) => {
    dispatch({ art: 'systemUmgeschaltet', system });
  }, []);
  const weiter = useCallback(() => dispatch({ art: 'weiter' }), []);
  const zurueck = useCallback(() => dispatch({ art: 'zurueck' }), []);
  const leere = useCallback(() => {
    leereSession();
    dispatch({ art: 'geleert' });
  }, []);

  // Seiteneffekt gehoert in einen Effekt, nicht in den Render-Rumpf
  useEffect(() => schreibeInSession(state), [state]);

  const wert = useMemo(
    () => ({ ...state, setzeFeld, schalteSystem, weiter, zurueck, leere }),
    [state, setzeFeld, schalteSystem, weiter, zurueck, leere],
  );

  return <WizardContext.Provider value={wert}>{children}</WizardContext.Provider>;
}

function ladeAusSession(): WizardState {
  if (typeof sessionStorage === 'undefined') return ANFANG;
  try {
    const roh = sessionStorage.getItem(SPEICHER_SCHLUESSEL);
    if (!roh) return ANFANG;
    const gelesen = JSON.parse(roh) as Partial<WizardState>;
    return {
      schritt: gelesen.schritt ?? 0,
      eingaben: { ...LEERE_EINGABEN, ...gelesen.eingaben },
      interessierendeSysteme: gelesen.interessierendeSysteme ?? [],
    };
  } catch {
    // Ein kaputter Eintrag darf den Wizard nicht blockieren
    return ANFANG;
  }
}

function schreibeInSession(state: WizardState): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(state));
  } catch {
    // Privater Modus oder voller Speicher: der Wizard laeuft ohne Persistenz weiter
  }
}

/** Beim Verlassen des Reports wird aktiv geleert (architektur.md 6.1). */
export function leereSession(): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.removeItem(SPEICHER_SCHLUESSEL);
}
