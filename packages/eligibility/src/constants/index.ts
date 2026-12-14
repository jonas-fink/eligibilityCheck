import { set202601 } from './2026-01.js';
import { set202701 } from './2027-01.js';
import type { Konstanten } from './typen.js';

export type { BuergergeldKonstanten, Konstanten, Unschaerfe } from './typen.js';

/**
 * Aufloesung zur Laufzeit (docs/architektur.md 8.1).
 *
 * Statische Importe, kein dynamisches Laden aus dem Dateisystem. Damit sind
 * fehlende oder kaputte Sets ein Build-Fehler statt ein Laufzeitfehler in
 * Produktion — und packages/eligibility bleibt frei vom Dateisystem (3.2).
 */
const SETS = {
  '2026-01': set202601,
  '2027-01': set202701,
} as const satisfies Record<string, Konstanten>;

export type RechtsstandVersion = keyof typeof SETS;

/** Erwarteter Fachfehler wird zurueckgegeben, ein fehlendes Set ist ein Programmierfehler. */
export class UnbekannterRechtsstand extends Error {
  constructor(public readonly version: string) {
    super(`Unbekannter Rechtsstand: ${version}`);
    this.name = 'UnbekannterRechtsstand';
  }
}

export function ladeKonstanten(version: string): Konstanten {
  const set = SETS[version as RechtsstandVersion];
  if (!set) throw new UnbekannterRechtsstand(version);
  return set;
}

/** Alle bekannten Sets, aufsteigend nach Gueltigkeitsbeginn. */
export function alleRechtsstaende(): readonly Konstanten[] {
  return Object.values(SETS).sort((a, b) => a.gueltigVon.localeCompare(b.gueltigVon));
}

/**
 * Das Set, das am Stichtag gilt. Der Stichtag kommt herein, nie `new Date()` —
 * nur so sind Tests reproduzierbar und ein Rechtsstand aus der Vergangenheit
 * nachrechenbar (docs/konventionen.md 5).
 *
 * Liegt der Stichtag hinter dem `gueltigBis` des neuesten Sets, wird dieses
 * zurueckgegeben und `istAktuell` meldet false — die Anwendung rechnet nicht
 * still mit veralteten Zahlen weiter (architektur.md 12.2).
 */
export function aktuellerRechtsstand(stichtag: string): Konstanten {
  const sets = alleRechtsstaende();
  const passend = sets.filter((set) => set.gueltigVon <= stichtag).at(-1);
  const neuestes = sets.at(-1);
  if (!neuestes) throw new Error('Kein Konstanten-Set vorhanden');
  return passend ?? sets[0] ?? neuestes;
}

/** false -> die UI zeigt den Veraltungs-Hinweis (architektur.md 12.2). */
export function istRechtsstandAktuell(konstanten: Konstanten, stichtag: string): boolean {
  return stichtag <= konstanten.gueltigBis;
}
