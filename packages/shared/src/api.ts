import { z } from 'zod';
import { BabAntwortenSchema } from './bab.js';
import { BafoegAntwortenSchema } from './bafoeg.js';
import { ElterngeldAntwortenSchema } from './elterngeld.js';
import { EligibilityResultSchema } from './ergebnis.js';
import { FolgeleistungHinweisSchema } from './folgeleistungen.js';
import { HaushaltEingabeSchema } from './haushalt.js';
import { SystemKeySchema, type SystemKey } from './system.js';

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
 * Nur BAföG, BAB und Elterngeld bringen Betraege mit und werden deshalb hier geprueft und in Cent
 * gewandelt; die uebrigen Module lesen ihre wenigen Ja/Nein-Antworten selbst.
 */
const SystemSpecificAnswersSchema = z.strictObject({
  grundsicherung: z.unknown().optional(),
  buergergeld: z.unknown().optional(),
  wohngeld: z.unknown().optional(),
  kinderzuschlag: z.unknown().optional(),
  bafoeg: BafoegAntwortenSchema.optional(),
  bab: BabAntwortenSchema.optional(),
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
    const { bafoeg, bab, elterngeld } = anfrage.systemSpecificAnswers ?? {};
    const { mitglieder } = anfrage.haushalt;
    const meldeFremdePerson = (system: 'bafoeg' | 'bab' | 'elterngeld', message: string) =>
      ctx.addIssue({
        code: 'custom',
        path: ['systemSpecificAnswers', system, 'personId'],
        message,
      });
    if (bafoeg && !mitglieder.some((m) => m.id === bafoeg.personId)) {
      meldeFremdePerson('bafoeg', 'Bitte wähle aus, wer die Ausbildung macht');
    }
    if (bab && !mitglieder.some((m) => m.id === bab.personId)) {
      meldeFremdePerson('bab', 'Bitte wähle aus, wer die Ausbildung macht');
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
  /** SPEC.md 6.5.7 — Hinweise unter den Ergebniskarten; leer, wenn nichts ausgeloest ist */
  folgeleistungen: z.array(FolgeleistungHinweisSchema),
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
 * Leistungen mit örtlich zuständiger Stelle, deren Antragsweg der PVOG-Suchdienst
 * liefert (SPEC.md 6.5.6, docs/architektur.md 8.4). Die übrigen Systeme haben
 * bundesweite Wege in `apps/web/src/antragswege.ts`.
 */
export const OERTLICHE_SYSTEME = [
  'wohngeld',
  'wbs',
  'unterhaltsvorschuss',
  'grundsicherung',
] as const satisfies readonly SystemKey[];
export const OertlichesSystemSchema = z.enum(OERTLICHE_SYSTEME, {
  message: 'Leistung ohne örtlichen Antragsweg',
});
export type OertlichesSystem = z.infer<typeof OertlichesSystemSchema>;

/** Anfrage an `GET /referenz/antragsweg?system=&ags=` (docs/architektur.md 8.4). */
export const AntragswegAnfrageSchema = z.object({
  system: OertlichesSystemSchema,
  /** amtlicher Gemeindeschluessel, achtstellig */
  ags: z.string().regex(/^\d{8}$/, '8 Ziffern erwartet'),
});
export type AntragswegAnfrage = z.infer<typeof AntragswegAnfrageSchema>;

/** Ein Link aus dem Verzeichnis. Nur `https`, Titel als reiner Text, nie HTML. */
export const AntragswegLinkSchema = z.object({
  titel: z.string(),
  url: z.string(),
});
export type AntragswegLink = z.infer<typeof AntragswegLinkSchema>;

export const ZustaendigeStelleSchema = z.object({
  name: z.string(),
  /** einzeilig, etwa „Ottmar-Pohl-Platz 1, 51103 Köln“ */
  anschrift: z.string().optional(),
  telefon: z.string().optional(),
  /** nur `https`; eine `http`-Adresse fällt weg, die Anschrift bleibt */
  website: z.string().optional(),
});
export type ZustaendigeStelle = z.infer<typeof ZustaendigeStelleSchema>;

/**
 * Antwort auf `GET /referenz/antragsweg`. `quelle: 'rueckfall'` heißt: Für diesen
 * Ort liegt nichts vor (kein Regionalschlüssel, PVOG gestört oder ohne Treffer) —
 * die Listen sind leer und die Karte zeigt den allgemeinen Weg (SPEC.md 6.5.6).
 * Das ist kein Fehler und keine Aussage, dass es keinen Online-Antrag gibt.
 */
export const AntragswegResponseSchema = z.object({
  onlineAntraege: z.array(AntragswegLinkSchema),
  stelle: ZustaendigeStelleSchema.nullable(),
  formulare: z.array(AntragswegLinkSchema),
  quelle: z.enum(['pvog', 'rueckfall']),
});
export type AntragswegResponse = z.infer<typeof AntragswegResponseSchema>;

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
  anmeldungFehlgeschlagen: '/probleme/anmeldung-fehlgeschlagen',
  sitzungAbgelaufen: '/probleme/sitzung-abgelaufen',
  linkUngueltig: '/probleme/link-ungueltig',
  passwortFalsch: '/probleme/passwort-falsch',
  haushaltNichtGefunden: '/probleme/haushalt-nicht-gefunden',
  zuVieleHaushalte: '/probleme/zu-viele-haushalte',
  fremdeHerkunft: '/probleme/fremde-herkunft',
  intern: '/probleme/intern',
} as const;
