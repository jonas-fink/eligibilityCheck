import { z } from 'zod';
import { BafoegAntwortenSchema } from './bafoeg.js';
import { ElterngeldAntwortenSchema } from './elterngeld.js';
import { EligibilityResultSchema } from './ergebnis.js';
import { HaushaltEingabeSchema } from './haushalt.js';
import { SystemKeySchema } from './system.js';

/**
 * API-Vertraege (docs/architektur.md 5.2). Fuer jeden Endpunkt ein Request- und
 * ein Response-Schema. Der Client leitet seine Typen daraus ab, der Server
 * validiert damit an der Grenze. Ein Vertrag existiert genau einmal — sonst
 * driften Client und Server auseinander, und zwar unbemerkt, weil beide Seiten
 * fuer sich kompilieren (architektur.md 3.1).
 */

export const RechtsstandVersionSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Rechtsstand im Format JJJJ-MM erwartet');
export type RechtsstandVersion = z.infer<typeof RechtsstandVersionSchema>;

/**
 * Nur BAföG und Elterngeld bringen Betraege mit und werden deshalb hier geprueft und in Cent
 * gewandelt; die uebrigen Module lesen ihre wenigen Ja/Nein-Antworten selbst.
 */
const SystemSpecificAnswersSchema = z.strictObject({
  grundsicherung: z.unknown().optional(),
  buergergeld: z.unknown().optional(),
  wohngeld: z.unknown().optional(),
  kinderzuschlag: z.unknown().optional(),
  bafoeg: BafoegAntwortenSchema.optional(),
  elterngeld: ElterngeldAntwortenSchema.optional(),
  unterhaltsvorschuss: z.unknown().optional(),
  wbs: z.unknown().optional(),
});

export const PruefungRequestSchema = z
  .object({
    haushalt: HaushaltEingabeSchema,
    /** SPEC.md 5.1 — steuert die Anzeige, nicht die Berechnung */
    interessierendeSysteme: z.array(SystemKeySchema).min(1, 'Mindestens eine Leistung auswaehlen'),
    systemSpecificAnswers: SystemSpecificAnswersSchema.optional(),
  })
  .superRefine((anfrage, ctx) => {
    const { bafoeg, elterngeld } = anfrage.systemSpecificAnswers ?? {};
    const { mitglieder } = anfrage.haushalt;
    const meldeFremdePerson = (system: 'bafoeg' | 'elterngeld', message: string) =>
      ctx.addIssue({
        code: 'custom',
        path: ['systemSpecificAnswers', system, 'personId'],
        message,
      });
    if (bafoeg && !mitglieder.some((m) => m.id === bafoeg.personId)) {
      meldeFremdePerson('bafoeg', 'Bitte wähle aus, wer die Ausbildung macht');
    }
    if (elterngeld && !mitglieder.some((m) => m.id === elterngeld.personId && !m.istKind)) {
      meldeFremdePerson('elterngeld', 'Bitte wähle aus, für wen wir Elterngeld prüfen sollen');
    }
  });
export type PruefungRequest = z.infer<typeof PruefungRequestSchema>;
/** Was der Client sendet — Betraege in Euro, siehe `HaushaltWire`. */
export type PruefungRequestWire = z.input<typeof PruefungRequestSchema>;

export const PruefungResponseSchema = z.object({
  ergebnisse: z.array(EligibilityResultSchema),
  rechtsstandVersion: RechtsstandVersionSchema,
  /** false -> UI zeigt den Veraltungs-Hinweis (docs/architektur.md 12.2) */
  rechtsstandAktuell: z.boolean(),
});
export type PruefungResponse = z.infer<typeof PruefungResponseSchema>;

/**
 * Antwort auf `GET /referenz/gemeinden?plz=` (docs/architektur.md 5.1).
 *
 * Eine PLZ kann mehrere Gemeinden treffen — 24113 trifft zwei. Nur wenn sich die
 * Mietstufe zwischen ihnen unterscheidet, muss der Wizard nachfragen; das ist bei
 * 255 von 8.159 Postleitzahlen der Fall (docs/module-specs/wohngeld.md 4.4).
 * `mietstufeEindeutig` sagt das dem Client, damit er die Rueckfrage nicht als
 * Regelschritt stellt.
 */
export const GemeindeSchema = z.object({
  /** amtlicher Gemeindeschluessel, achtstellig */
  ags: z.string(),
  name: z.string(),
  kreis: z.string(),
  land: z.string(),
  mietstufe: z.int().min(1).max(7),
});
export type Gemeinde = z.infer<typeof GemeindeSchema>;

export const GemeindenResponseSchema = z.object({
  plz: z.string(),
  gemeinden: z.array(GemeindeSchema),
  mietstufeEindeutig: z.boolean(),
});
export type GemeindenResponse = z.infer<typeof GemeindenResponseSchema>;

/**
 * Fehlerformat nach RFC 9457 (docs/architektur.md 5.3). `felder` ist die
 * Ergaenzung zum Standard und bildet Zod-Fehler auf Formularfelder ab.
 *
 * Fehlermeldungen enthalten nie Eingabewerte — "5 Ziffern erwartet", nicht
 * "'1234' ist keine gueltige PLZ". Fehlerobjekte wandern in Logs und
 * Fehler-Reports (SPEC.md 9.3).
 */
export const ProblemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  felder: z.record(z.string(), z.string()).optional(),
  /** Korrelations-ID bei unerwarteten Fehlern (architektur.md 11.1) */
  kennung: z.string().optional(),
});
export type Problem = z.infer<typeof ProblemSchema>;

export const PROBLEM_TYPEN = {
  validierung: '/probleme/validierung',
  nichtGefunden: '/probleme/nicht-gefunden',
  zuVieleAnfragen: '/probleme/zu-viele-anfragen',
  unbekannterRechtsstand: '/probleme/unbekannter-rechtsstand',
  intern: '/probleme/intern',
} as const;
