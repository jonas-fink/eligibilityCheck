import { z } from 'zod';
import { CentSchema } from './geld.js';
import { IsoDatumSchema } from './haushalt.js';
import { SystemKeySchema } from './system.js';

/**
 * Folgeleistungen (SPEC.md 6.5.7, docs/module-specs/folgeleistungen.md): Leistungen, die am
 * BEZUG einer anderen haengen. Kein Status, kein `SystemKey`, kein geschaetzter Monatsbetrag —
 * ein Hinweis mit den Angaben, aus denen der Report einen Bedingungssatz baut („Wenn dein
 * Wohngeld bewilligt ist, …“). Unser Ergebnis ist kein Bezug; die Texte stehen deshalb im
 * Client, die Daten hier.
 */
export const FOLGELEISTUNGEN = [
  'studienstarthilfe',
  'bildungUndTeilhabe',
  'rundfunkbeitrag',
] as const;
export const FolgeleistungIdSchema = z.enum(FOLGELEISTUNGEN);
export type FolgeleistungId = z.infer<typeof FolgeleistungIdSchema>;

/** Nur amtliche Seiten, nur `https` (SPEC.md 6.5.6) */
const HttpsLinkSchema = z.string().regex(/^https:\/\/[^\s]+$/, 'Nur https-Links');
const MonatSchema = z.string().regex(/^\d{4}-\d{2}$/, 'Monat im Format JJJJ-MM erwartet');

const Gemeinsam = {
  /**
   * Die Grundleistungen mit `ja` oder `vielleicht`, die den Hinweis ausloesen, in der Reihenfolge
   * der Spec. Der Text nennt die erste.
   */
  ausgeloestDurch: z.array(SystemKeySchema).min(1),
  link: HttpsLinkSchema,
};

/** § 56 BAföG — einmalig zum Studienstart */
export const StudienstarthilfeHinweisSchema = z.object({
  id: z.literal('studienstarthilfe'),
  ...Gemeinsam,
  /** wer studiert; mit „du“ ist im Text diese Person gemeint */
  personId: z.string().min(1),
  /** § 56a Abs. 1 BAföG — einmalig, kein Monatsbetrag */
  einmaligCent: CentSchema,
  /** § 56 Abs. 1 S. 2 — der Monat vor Ausbildungsbeginn, in dem die Leistung bezogen sein muss */
  bezugsmonat: MonatSchema,
  /** liegt vor dem Monat des Stichtags: „bezogen habt“, sonst „bewilligt ist“ */
  bezugsmonatVorbei: z.boolean(),
  /** § 56 Abs. 3 S. 1 — Ende des Monats nach dem Beginnmonat */
  antragBis: IsoDatumSchema,
});
export type StudienstarthilfeHinweis = z.infer<typeof StudienstarthilfeHinweisSchema>;

export const BUT_RECHTSWEGE = ['sgb2', 'bkggKinderzuschlag', 'bkggWohngeld'] as const;
export type ButRechtsweg = (typeof BUT_RECHTSWEGE)[number];

/** Was ein Kind bekommen kann, wenn die Grundleistung bewilligt ist (folgeleistungen.md 3.4) */
export const ButKindSchema = z.object({
  personId: z.string().min(1),
  /** Ausfluege, Klassenfahrten, Schuelerbefoerderung, Lernfoerderung, Mittagessen (§ 28 Abs. 2, 4–6 SGB II) */
  bildung: z.boolean(),
  /** § 28 Abs. 3 SGB II — der naechste Teilbetrag; fehlt ohne Bildung oder ohne bekannten Betrag */
  schulbedarf: z
    .object({
      faelligAm: IsoDatumSchema,
      betragCent: CentSchema,
      /** false: haengt noch an einem nicht verkuendeten Gesetz (Haushaltsbegleitgesetz 2027) */
      bestaetigt: z.boolean(),
    })
    .optional(),
  /** § 28 Abs. 7 SGB II — gesetzliche Pauschale fuer Verein, Musikschule, Freizeiten; nur unter 18 */
  teilhabePauschaleCent: CentSchema.optional(),
  /** Unter Schulalter: nur als Bedingung „Geht dein Kind in die Kita …“ */
  kitaBedingung: z.boolean(),
  /** BKGG-Weg und kein Kindergeld angegeben: Bedingung „wenn Kindergeld zusteht“ */
  kindergeldBedingung: z.boolean(),
});
export type ButKind = z.infer<typeof ButKindSchema>;

/** § 28 SGB II, § 6b BKGG */
export const BildungUndTeilhabeHinweisSchema = z.object({
  id: z.literal('bildungUndTeilhabe'),
  ...Gemeinsam,
  rechtsweg: z.enum(BUT_RECHTSWEGE),
  kinder: z.array(ButKindSchema).min(1),
  /**
   * Nur BKGG-Weg: § 6b Abs. 2a — Verjaehrung zwoelf Monate nach dem Entstehungsmonat. Beim
   * SGB-II-Weg gilt stattdessen § 37 Abs. 2: nichts fuer die Zeit vor dem Antrag.
   */
  verjaehrung: z
    .object({
      monate: z.int().positive(),
      /** der letzte faellige Schulbedarf und bis wann er nachgeholt werden kann */
      schulbedarf: z.object({ faelligAm: IsoDatumSchema, bis: IsoDatumSchema }).optional(),
    })
    .optional(),
});
export type BildungUndTeilhabeHinweis = z.infer<typeof BildungUndTeilhabeHinweisSchema>;

/** § 4 RBStV */
export const RundfunkbeitragHinweisSchema = z.object({
  id: z.literal('rundfunkbeitrag'),
  ...Gemeinsam,
  /** nur bei BAföG und BAB: wer es bekommt (§ 4 Abs. 1 Nr. 5, Abs. 3 — sie und Ehe-/Lebenspartner) */
  personId: z.string().min(1).optional(),
  /** § 4 Abs. 6 S. 2 — die Grundleistung liegt nur im Grenzbereich */
  haertefall: z.boolean(),
  /** fehlt, solange der Beitrag fuer den Rechtsstand nicht bestaetigt ist */
  beitrag: z.object({ monatlichCent: CentSchema, stand: IsoDatumSchema }).optional(),
  /** § 4 Abs. 4 S. 2 */
  rueckwirkungJahre: z.int().positive(),
});
export type RundfunkbeitragHinweis = z.infer<typeof RundfunkbeitragHinweisSchema>;

export const FolgeleistungHinweisSchema = z.discriminatedUnion('id', [
  StudienstarthilfeHinweisSchema,
  BildungUndTeilhabeHinweisSchema,
  RundfunkbeitragHinweisSchema,
]);
export type FolgeleistungHinweis = z.infer<typeof FolgeleistungHinweisSchema>;
