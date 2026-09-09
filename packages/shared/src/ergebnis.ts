import { z } from 'zod';
import { CentSchema, CentMitVorzeichenSchema } from './geld.js';
import { SystemKeySchema } from './system.js';

/**
 * Ergebnistypen (SPEC.md 6.3 und 6.5).
 *
 * `ModuleCalculation` ist das, was ein Rule-Modul liefert. `EligibilityResult`
 * ist das, was der Report zeigt. Die Abbildung dazwischen macht `toResult()` in
 * packages/eligibility — an genau einer Stelle, damit die Status-Ableitung nicht
 * in jedem Modul neu erfunden wird.
 */

// --- Status ------------------------------------------------------------------

/**
 * SPEC.md 6.5.1 — fuenf Status statt drei. In einer frueheren Fassung bedeutete
 * 'nein' drei verschiedene Dinge: Voraussetzungen nicht erfuellt, rechnerisch
 * kein Betrag, oder durch eine vorrangige Leistung ausgeschlossen. Fuer den
 * Nutzer sind das grundverschiedene Handlungsempfehlungen — im dritten Fall
 * lautet die richtige Antwort "beantrage stattdessen X".
 */
export const EligibilityStatusSchema = z.enum([
  'ja',
  'nein',
  'vielleicht',
  'nachrangig',
  'nicht_pruefbar',
]);
export type EligibilityStatus = z.infer<typeof EligibilityStatusSchema>;

export const NachrangigGrundSchema = z.enum(['ausschluss', 'vermeidung']);
export type NachrangigGrund = z.infer<typeof NachrangigGrundSchema>;

export const BerechnungsartSchema = z.enum(['bedarfsdeckung', 'lohnersatz', 'berechtigung']);
export type Berechnungsart = z.infer<typeof BerechnungsartSchema>;

/**
 * SPEC.md 6.5.4 — die Ergebniskarte liest immer zuerst `betragsart` und erst
 * danach einen Betrag. Ohne diese Regel rendert die UI beim WBS "0 Euro" —
 * fachlich falsch und fuer den Nutzer die genaue Umkehrung der Aussage.
 */
export const BetragsartSchema = z.enum(['zuschuss', 'zuschussUndDarlehen', 'keineGeldleistung']);
export type Betragsart = z.infer<typeof BetragsartSchema>;

export const GenauigkeitSchema = z.enum(['grob', 'detailliert']);
export type Genauigkeit = z.infer<typeof GenauigkeitSchema>;

export const BetragAufteilungSchema = z.object({
  zuschussCent: CentSchema,
  darlehenCent: CentSchema,
});

export const TeilbetragSchema = z.object({
  personId: z.string().min(1),
  betragCent: CentSchema,
  hinweis: z.string().optional(),
});

// --- Was ein Rule-Modul liefert ---------------------------------------------

export const ModuleCalculationSchema = z.object({
  system: SystemKeySchema,
  berechnungsart: BerechnungsartSchema,

  /** reine Ja/Nein-Pruefung, unabhaengig vom Betrag */
  voraussetzungenErfuellt: z.boolean(),
  /** errechnete monatliche Leistung, 0 wenn keine */
  betragCent: CentSchema,

  // nur bei berechnungsart === 'bedarfsdeckung':
  bedarfCent: CentSchema.optional(),
  anrechenbaresEinkommenCent: CentSchema.optional(),
  /** bedarf - anrechenbaresEinkommen; Basis der Vorrangpruefung */
  bedarfslueckeCent: CentMitVorzeichenSchema.optional(),

  /** SPEC.md 6.3.1 — Ergebnis knapp an der Berechtigungsgrenze */
  imGrenzbereich: z.boolean(),

  betragAufteilung: BetragAufteilungSchema.optional(),

  // Die folgenden vier Felder schreibt ausschliesslich der Orchestrator.
  // Ein Rule-Modul darf sie nie setzen (SPEC.md 6.3.1).
  nachrangigDurch: z.array(SystemKeySchema).optional(),
  nachrangigGrund: NachrangigGrundSchema.optional(),
  vorrangUnklar: z.array(SystemKeySchema).optional(),

  /** benannte fehlende Grundlagen, z. B. "Mietstufe fuer PLZ unbekannt" */
  datenluecken: z.array(z.string()),
  betrifftPersonId: z.string().optional(),
  teilbetraege: z.array(TeilbetragSchema).optional(),
});
export type ModuleCalculation = z.infer<typeof ModuleCalculationSchema>;

// --- Was der Report zeigt ----------------------------------------------------

export const EligibilityResultSchema = z.object({
  system: SystemKeySchema,
  eligible: EligibilityStatusSchema,

  /** gesetzt bei eligible === 'nachrangig' */
  ausgeschlossenDurch: z.array(SystemKeySchema).optional(),
  /** steuert den Report-Text (SPEC.md 6.5.3) */
  nachrangigGrund: NachrangigGrundSchema.optional(),
  /** Vorrangentscheidung nicht belastbar (docs/orchestrator.md 4.3) */
  vorrangUnklar: z.array(SystemKeySchema).optional(),

  geschaetzterBetragCent: CentSchema.optional(),
  /** bei groben Modulen statt Punktwert (SPEC.md 6.5.2) */
  betragSpanne: z.object({ vonCent: CentSchema, bisCent: CentSchema }).optional(),
  betragAufteilung: BetragAufteilungSchema.optional(),
  betragsart: BetragsartSchema,
  genauigkeit: GenauigkeitSchema,

  betrifftPersonId: z.string().optional(),
  teilbetraege: z.array(TeilbetragSchema).optional(),

  datenlage: z.enum(['vollstaendig', 'unvollstaendig']),
  datenluecken: z.array(z.string()).optional(),

  begruendung: z.object({
    erfuellteKriterien: z.array(z.string()),
    nichtErfuellteKriterien: z.array(z.string()),
  }),

  naechsteSchritte: z.object({
    beschreibung: z.string(),
    benoetigteUnterlagen: z.array(z.string()),
    zustaendigeStelle: z.string(),
  }),

  rechtsstandVersion: z.string(),
});
export type EligibilityResult = z.infer<typeof EligibilityResultSchema>;

// --- Darstellung -------------------------------------------------------------

/**
 * docs/design-system.md 2.4 — vier Rollen fuer fuenf Status. Die Rolle haengt
 * nicht allein am Status: Bei `nachrangig` entscheidet der Grund mit, denn
 * 'vermeidung' ist fuer den Nutzer eine gute Nachricht ("dein Bedarf ist bereits
 * gedeckt") und darf nicht wie eine Ablehnung aussehen.
 *
 * Steht hier und nicht im Frontend, weil auch Tests und spaetere Ausgabewege
 * (PDF, E-Mail) dieselbe Zuordnung brauchen.
 */
export type Rolle = 'ja' | 'vielleicht' | 'neutral' | 'info';

export function statusRolle(status: EligibilityStatus, grund?: NachrangigGrund): Rolle {
  switch (status) {
    case 'ja':
      return 'ja';
    case 'vielleicht':
      return 'vielleicht';
    case 'nein':
      return 'neutral';
    case 'nicht_pruefbar':
      return 'info';
    case 'nachrangig':
      return grund === 'vermeidung' ? 'ja' : 'neutral';
  }
}
