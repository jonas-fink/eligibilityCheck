import { z } from 'zod';
import { PruefungResponseSchema, RechtsstandVersionSchema } from './api.js';
import { SystemKeySchema } from './system.js';

/**
 * Verträge für gespeicherte Haushalte (SPEC.md 7, docs/architektur.md 10.2).
 *
 * Gespeichert wird, was im Wizard steht — als Rohtext, nicht als Haushalt in Cent:
 * Nur so lässt er sich genau so wieder öffnen.
 */

/**
 * Bewusst nur die Form, keine Liste der Wizard-Felder: Der Server deutet die
 * Eingaben nicht, er verschlüsselt sie. Kommt im Wizard ein Feld dazu, gilt das
 * hier weiter. Beim Öffnen ergänzt der Wizard, was fehlt.
 */
const WertSchema = z.union([z.string().max(500), z.boolean()]);
const NameSchema = z.string().max(60);
const AntwortenSchema = z.record(NameSchema, WertSchema);
export const GespeicherteEingabenSchema = z
  .object({ personen: z.array(AntwortenSchema).min(1).max(30) })
  .catchall(z.union([WertSchema, AntwortenSchema]));
export type GespeicherteEingaben = z.infer<typeof GespeicherteEingabenSchema>;

/** Was verschlüsselt in der Datenbank liegt — auch der Name, er kann viel verraten. */
export const HaushaltInhaltSchema = z.object({
  name: z.string().trim().min(1, 'Bitte gib einen Namen ein').max(80, 'Höchstens 80 Zeichen'),
  eingaben: GespeicherteEingabenSchema,
  interessierendeSysteme: z.array(SystemKeySchema).min(1, 'Mindestens eine Leistung auswählen'),
  /** Nur das letzte Ergebnis, kein Verlauf (SPEC.md 7) */
  ergebnis: PruefungResponseSchema,
});
export type HaushaltInhalt = z.infer<typeof HaushaltInhaltSchema>;

/**
 * Welcher Einwilligungstext bestätigt wurde (Art. 9 Abs. 2 Buchst. a DSGVO). Ändert
 * sich der Text, bekommt er eine neue Version.
 */
export const EINWILLIGUNG_VERSION = '2026-12-24';

export const HaushaltSpeichernSchema = HaushaltInhaltSchema.extend({
  einwilligungVersion: z.literal(
    EINWILLIGUNG_VERSION,
    'Ohne deine Einwilligung können wir nichts speichern',
  ),
});

export const HaushaltUebersichtSchema = z.object({
  id: z.string(),
  name: z.string(),
  rechtsstandVersion: RechtsstandVersionSchema,
  /** true → die App bietet eine Neuberechnung an (SPEC.md 6.4) */
  rechtsstandVeraltet: z.boolean(),
  geaendertAm: z.iso.datetime(),
});
export type HaushaltUebersicht = z.infer<typeof HaushaltUebersichtSchema>;

export const HaushaltListeResponseSchema = z.object({
  haushalte: z.array(HaushaltUebersichtSchema),
});

export const GespeicherterHaushaltSchema = HaushaltUebersichtSchema.extend({
  eingaben: GespeicherteEingabenSchema,
  interessierendeSysteme: z.array(SystemKeySchema),
  /** null, wenn ein altes Ergebnis nicht mehr zum heutigen Format passt */
  ergebnis: PruefungResponseSchema.nullable(),
});
export type GespeicherterHaushalt = z.infer<typeof GespeicherterHaushaltSchema>;
