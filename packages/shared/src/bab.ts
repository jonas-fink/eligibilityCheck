import { z } from 'zod';
import {
  BAFOEG_STAATSANGEHOERIGKEITEN,
  BAFOEG_WOHNEN,
  BafoegAntwortenSchema,
  JA_NEIN_UNSICHER,
} from './bafoeg.js';
import { CentSchema, EuroAlsCentSchema } from './geld.js';

/**
 * Antworten des BAB-Schritts (docs/module-specs/bab.md 7). Wie beim BAföG in
 * `systemSpecificAnswers`, nicht am Haushalt (SPEC.md 6.2.1).
 *
 * Die Angaben, die auch der BAföG-Schritt kennt (Wohnen, Beginn, Staatsangehoerigkeit, Ehe,
 * Einkommen von Ehegatte und Eltern), haben dieselbe Form wie dort. Fragt der Wizard sie schon im
 * BAföG-Schritt fuer dieselbe Person, kommen sie von dort — gesendet werden sie hier trotzdem, damit
 * das Modul nur seine eigenen Antworten liest.
 *
 * ponytail: eine Person in Ausbildung je Pruefung, wie beim BAföG.
 */

/**
 * § 57 SGB III, § 56 Abs. 2 SGB III:
 *  - betrieblich: anerkannter Ausbildungsberuf mit Vertrag, auch ausserbetrieblich, Pflegeausbildung
 *  - berufsvorbereitung: berufsvorbereitende Bildungsmassnahme der Agentur (nur Hinweis, bab.md 2.3)
 *  - schulisch: Berufsfachschule und andere Schulen — kein BAB-Fall, sondern BAföG
 */
export const BAB_ARTEN = ['betrieblich', 'berufsvorbereitung', 'schulisch'] as const;
export type BabArt = (typeof BAB_ARTEN)[number];

const AuswahlMeldung = { error: 'Bitte wähle eine Antwort aus' };
const BafoegFelder = BafoegAntwortenSchema.shape;

/** Was fehlt, ist im Wizard nicht gefragt worden; das Modul behandelt es nie als "nein". */
export const BabAntwortenSchema = z.object({
  personId: z.string().min(1),
  art: z.enum(BAB_ARTEN, AuswahlMeldung),
  /** § 60 Abs. 1 Nr. 1 — `eigentumDerEltern` zaehlt bei der BAB als ausserhalb (FW 61.1.2) */
  wohnen: z.enum(BAFOEG_WOHNEN, AuswahlMeldung).optional(),
  /** § 61 Abs. 2 — Wohnheim oder Internat mit voller Verpflegung */
  wohnheim: z.boolean().optional(),
  /** § 57 Abs. 2 */
  ersteAusbildung: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  beginn: BafoegFelder.beginn,
  /** § 60 Abs. 3 */
  staatsangehoerigkeit: z.enum(BAFOEG_STAATSANGEHOERIGKEITEN, AuswahlMeldung).optional(),
  /** § 60 Abs. 1 Nr. 2 — mehr als zwei Stunden hin und zurueck von der Wohnung der Eltern */
  weitWeg: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** § 60 Abs. 2 Nr. 2 — mit der Partnerin oder dem Partner im Haushalt */
  verheiratet: z.boolean().optional(),
  /** § 60 Abs. 2 Nr. 2 — "ist oder war" */
  frueherVerheiratet: z.boolean().optional(),
  /** § 60 Abs. 2 Nr. 4 */
  sozialeGruende: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** § 63 Abs. 1 Nr. 1 — Pendelfahrten im Monat, oder unbekannt */
  fahrkosten: z
    .discriminatedUnion('bekannt', [
      z.object({ bekannt: z.literal(false) }),
      z.object({ bekannt: z.literal(true), monatCent: EuroAlsCentSchema.pipe(CentSchema) }),
    ])
    .optional(),
  /** § 63 Abs. 1 Nr. 2 — eine Fahrt zu den Eltern und zurueck */
  heimfahrtCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
  /** Vom Brutto aus Arbeit der Teil aus einem Nebenjob, nicht aus der Ausbildungsverguetung */
  nebenjobCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
  ehegatte: BafoegFelder.ehegatte,
  eltern: BafoegFelder.eltern,
});
export type BabAntworten = z.infer<typeof BabAntwortenSchema>;
/** Was der Client sendet — Betraege in Euro */
export type BabAntwortenWire = z.input<typeof BabAntwortenSchema>;
