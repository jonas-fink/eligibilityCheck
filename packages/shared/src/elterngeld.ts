import { z } from 'zod';
import { JA_NEIN_UNSICHER } from './bafoeg.js';
import { CentSchema, EuroAlsCentSchema } from './geld.js';

/**
 * Antworten des Elterngeld-Schritts (docs/module-specs/elterngeld.md 2). Sie liegen in
 * `systemSpecificAnswers` und nicht am Haushalt: Das Netto beschreibt die Zeit vor der Geburt,
 * die Stunden und der Verdienst die Zeit danach (SPEC.md 6.2.1).
 *
 * ponytail: ein Elternteil und ein Kind (das juengste) je Pruefung. Ausbau: eine Liste dieser
 * Antworten je Elternteil samt geplanten Monaten; erst damit liesse sich die Aufteilung rechnen.
 */

export const ELTERNGELD_VARIANTEN = ['basis', 'plus'] as const;
export type ElterngeldVariante = (typeof ELTERNGELD_VARIANTEN)[number];
/** Bekommt schon jemand Elterngeld fuer DIESES Kind? Ab dem 15. Lebensmonat haengt alles daran */
export const ELTERNGELD_LAUFEND = ['nein', 'ich', 'andererElternteil'] as const;
/** § 2b Abs. 2, 3, § 2d — Gewinn und Einkommen aus dem Ausland rechnen wir nicht */
export const ELTERNGELD_EINKOMMENSARTEN = ['nurLohn', 'selbststaendig', 'ausland'] as const;
/** § 3 Abs. 1 Satz 1 Nr. 4, 5 — Mutterschaftsgeld ist eine eigene Frage */
export const ELTERNGELD_ANDERE_LEISTUNGEN = [
  'keine',
  'lohnersatz',
  'elterngeldAelteresKind',
] as const;

const AuswahlMeldung = { error: 'Bitte wähle eine Antwort aus' };
const STUNDEN_MELDUNG = 'Bitte gib eine Zahl zwischen 0 und 80 ein';

/** Was fehlt, ist im Wizard nicht gefragt worden; das Modul behandelt es nie als "nein". */
export const ElterngeldAntwortenSchema = z.object({
  personId: z.string().min(1, 'Bitte wähle eine Antwort aus'),
  laufend: z.enum(ELTERNGELD_LAUFEND, AuswahlMeldung).optional(),
  /** § 1 Abs. 8 — zu versteuerndes Einkommen im Kalenderjahr vor der Geburt */
  einkommenUeberGrenze: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** § 1 Abs. 6 — im Durchschnitt, waehrend des Bezugs */
  wochenstunden: z
    .number(STUNDEN_MELDUNG)
    .min(0, STUNDEN_MELDUNG)
    .max(80, STUNDEN_MELDUNG)
    .optional(),
  /** § 1 Abs. 6 — Berufsbildung oder Kindertagespflege; nur bei zu vielen Stunden gefragt */
  stundenAusnahme: z.boolean().optional(),
  /** § 1 Abs. 7 — EU/EWR/Schweiz oder unbefristeter Aufenthalt */
  aufenthaltGesichert: z.boolean().optional(),
  einkommensart: z.enum(ELTERNGELD_EINKOMMENSARTEN, AuswahlMeldung).optional(),
  andereLeistung: z.enum(ELTERNGELD_ANDERE_LEISTUNGEN, AuswahlMeldung).optional(),
  mutterschaftsgeld: z.boolean().optional(),
  /** nur gefragt, wenn mehrere juengste Kinder am selben Tag geboren sind */
  mehrlinge: z.boolean().optional(),
  /** Durchschnitt der zwoelf Monate vor dem Geburtsmonat, ohne Einmalzahlungen */
  nettoVorherCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
  /** waehrend des Bezugs; nur gefragt, wenn Stunden ueber 0 */
  nettoNachherCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
  variante: z.enum(ELTERNGELD_VARIANTEN, AuswahlMeldung).optional(),
});
export type ElterngeldAntworten = z.infer<typeof ElterngeldAntwortenSchema>;
/** Was der Client sendet — Betraege in Euro */
export type ElterngeldAntwortenWire = z.input<typeof ElterngeldAntwortenSchema>;

/** Das Kind, um das es geht; mehrere nur bei gleichem Geburtsdatum */
export function juengsteKinder<T extends { readonly geburtsdatum: string }>(
  kinder: readonly T[],
): T[] {
  const letztes = kinder
    .map((k) => k.geburtsdatum)
    .sort()
    .at(-1);
  return kinder.filter((k) => k.geburtsdatum === letztes);
}

/**
 * §§ 187, 188 BGB — der 1. Lebensmonat beginnt am Tag der Geburt, jeder weitere am selben Tag des
 * Folgemonats. Fehlt der Tag dort (31.), beginnt er am Ersten danach.
 */
export function lebensmonatAm(geburtsdatum: string, stichtag: string): number {
  const [gJahr = 0, gMonat = 0, gTag = 0] = geburtsdatum.split('-').map(Number);
  const [sJahr = 0, sMonat = 0, sTag = 0] = stichtag.split('-').map(Number);
  return (sJahr - gJahr) * 12 + (sMonat - gMonat) + (sTag < gTag ? 0 : 1);
}
