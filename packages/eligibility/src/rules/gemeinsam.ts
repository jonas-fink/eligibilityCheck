import type { Haushaltsmitglied } from '@eligibilitycheck/shared';
import type { Begruendung } from '../modul.js';

/**
 * Gemeinsame Bausteine der Rule-Module, die keine Rechtsregel sind: Lesen der
 * ungeparsten Wizard-Antworten (SPEC.md 6.2.1) und Textteile fuer die Begruendung.
 * Aus buergergeld.rules.ts hierher verschoben, damit der Kinderzuschlag sie nicht kopiert.
 */

export function euroText(cent: number): string {
  // "74,50 Euro", nicht "74,5 Euro"; ganze Betraege ohne Nachkommastellen
  const stellen = cent % 100 === 0 ? 0 : 2;
  return `${(cent / 100).toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: 2 })} Euro`;
}

/** "Fuer dich", "Fuer dein erwachsenes Kind" — wenn ein Ergebnis je Person gilt */
export function fuerPerson(mitglied: Haushaltsmitglied): string {
  if (mitglied.istHauptantragsteller) return 'Für dich';
  if (mitglied.istPartnerDesHauptantragstellers) return 'Für deine Partnerin oder deinen Partner';
  return mitglied.istKind ? 'Für dein erwachsenes Kind' : 'Für eine weitere Person im Haushalt';
}

/**
 * Fuer Leistungen mit eigenem Wizard-Schritt: Die Begruendung spricht mit „du“ die Person an, fuer
 * die gerechnet ist. Ist das nicht die antragstellende Person, steht es davor.
 */
export function mitAnrede(begruendung: Begruendung, person: Haushaltsmitglied): Begruendung {
  if (person.istHauptantragsteller) return begruendung;
  return {
    ...begruendung,
    erfuellteKriterien: [
      `Dieses Ergebnis gilt für ${person.istKind ? 'dein Kind' : 'deine Partnerin oder deinen Partner'}. Mit „du“ ist hier diese Person gemeint.`,
      ...begruendung.erfuellteKriterien,
    ],
  };
}

const MONATE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

/** "2027-03" oder "2027-03-12" -> "März 2027" */
export function monatText(isoDatum: string): string {
  return `${MONATE[Number(isoDatum.slice(5, 7)) - 1]} ${isoDatum.slice(0, 4)}`;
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
