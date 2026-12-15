import type { Haushaltsmitglied } from '@eligibilitycheck/shared';

/**
 * Gemeinsame Bausteine der Rule-Module, die keine Rechtsregel sind: Lesen der
 * ungeparsten Wizard-Antworten (SPEC.md 6.2.1) und Textteile fuer die Begruendung.
 * Aus buergergeld.rules.ts hierher verschoben, damit der Kinderzuschlag sie nicht kopiert.
 */

export function euroText(cent: number): string {
  return `${(cent / 100).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Euro`;
}

/** "Fuer dich", "Fuer dein erwachsenes Kind" — wenn ein Ergebnis je Person gilt */
export function fuerPerson(mitglied: Haushaltsmitglied): string {
  if (mitglied.istHauptantragsteller) return 'Für dich';
  if (mitglied.istPartnerDesHauptantragstellers) return 'Für deine Partnerin oder deinen Partner';
  return mitglied.istKind ? 'Für dein erwachsenes Kind' : 'Für eine weitere Person im Haushalt';
}

export function leseBoolean(quelle: unknown, feld: string, standard = false): boolean {
  if (typeof quelle !== 'object' || quelle === null) return standard;
  const wert = (quelle as Record<string, unknown>)[feld];
  return typeof wert === 'boolean' ? wert : standard;
}

export function leseIdListe(quelle: unknown, feld: string): readonly string[] {
  if (typeof quelle !== 'object' || quelle === null) return [];
  const wert = (quelle as Record<string, unknown>)[feld];
  return Array.isArray(wert) ? wert.filter((e): e is string => typeof e === 'string') : [];
}
