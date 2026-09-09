import { z } from 'zod';

/**
 * Die acht Hilfesysteme des MVP. Die Code-Keys sind in SPEC.md 3 festgelegt und
 * werden nirgends abgewandelt — auch `buergergeld` nicht, obwohl die Leistung
 * inzwischen anders heisst (docs/konventionen.md 1).
 */
export const SYSTEM_KEYS = [
  'grundsicherung',
  'buergergeld',
  'wohngeld',
  'kinderzuschlag',
  'bafoeg',
  'elterngeld',
  'unterhaltsvorschuss',
  'wbs',
] as const;

export const SystemKeySchema = z.enum(SYSTEM_KEYS);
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
  ausbildungsfoerderung: ['bafoeg'],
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
