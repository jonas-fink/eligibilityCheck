import { z } from 'zod';

/**
 * Die Hilfesysteme: die acht des MVP und die Berufsausbildungsbeihilfe (SPEC.md 3.1). Die Code-Keys sind in SPEC.md 3 festgelegt und
 * werden nirgends abgewandelt — auch `buergergeld` nicht, obwohl die Leistung
 * inzwischen anders heisst (docs/konventionen.md 1).
 */
export const SYSTEM_KEYS = [
  'grundsicherung',
  'buergergeld',
  'wohngeld',
  'kinderzuschlag',
  'bafoeg',
  'bab',
  'elterngeld',
  'unterhaltsvorschuss',
  'wbs',
] as const;

export const SystemKeySchema = z.enum(SYSTEM_KEYS);

/**
 * Die Systeme, fuer die es ein rechnendes Modul gibt. Der Wizard bietet nur diese
 * zur Auswahl an — die uebrigen erscheinen als "kommt bald", statt nach der
 * Auswahl einen leeren Report zu liefern. Zurzeit sind es alle. Ein Test in packages/eligibility haelt
 * die Liste deckungsgleich mit den Modulen des Orchestrators.
 */
export const BERECHNETE_SYSTEME = [
  'grundsicherung',
  'buergergeld',
  'wohngeld',
  'kinderzuschlag',
  'bafoeg',
  'bab',
  'elterngeld',
  'unterhaltsvorschuss',
  'wbs',
] as const satisfies readonly SystemKey[];
export type SystemKey = z.infer<typeof SystemKeySchema>;

/**
 * SPEC.md 5.1: Systeme innerhalb einer Gruppe beeinflussen sich gegenseitig und
 * werden immer gemeinsam berechnet — die Auswahl des Nutzers steuert die
 * Anzeige, nicht die Berechnung. Waehlt jemand nur Wohngeld, muessen trotzdem
 * die Zusatzfragen der ganzen Gruppe gestellt werden, sonst ist die
 * Vorrangpruefung des Orchestrators nicht moeglich.
 */
export const SYSTEMGRUPPEN = {
  existenzsicherungUndWohnen: [
    'grundsicherung',
    'buergergeld',
    'wohngeld',
    'kinderzuschlag',
    'unterhaltsvorschuss',
  ],
  ausbildungsfoerderung: ['bafoeg', 'bab'],
  familienleistung: ['elterngeld'],
  wohnberechtigung: ['wbs'],
} as const satisfies Record<string, readonly SystemKey[]>;

export type Systemgruppe = keyof typeof SYSTEMGRUPPEN;

/** Die Gruppe, in der ein System liegt. */
export function gruppeFuerSystem(system: SystemKey): Systemgruppe {
  for (const [gruppe, systeme] of Object.entries(SYSTEMGRUPPEN)) {
    if ((systeme as readonly SystemKey[]).includes(system)) return gruppe as Systemgruppe;
  }
  // Unerreichbar, solange SYSTEMGRUPPEN alle SYSTEM_KEYS abdeckt — das haelt ein Test fest.
  throw new Error(`System ohne Gruppe: ${system}`);
}

/**
 * Alle Systeme, die berechnet werden muessen, damit die Auswahl des Nutzers
 * korrekt beantwortet werden kann (SPEC.md 5.1).
 */
export function zuBerechnendeSysteme(ausgewaehlt: readonly SystemKey[]): SystemKey[] {
  const gruppen = new Set(ausgewaehlt.map(gruppeFuerSystem));
  return SYSTEM_KEYS.filter((system) => gruppen.has(gruppeFuerSystem(system)));
}
