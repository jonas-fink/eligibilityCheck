import { z } from 'zod';
import { CentSchema, EuroAlsCentSchema } from './geld.js';
import { IsoDatumSchema } from './haushalt.js';

/**
 * Antworten des BAföG-Schritts (docs/module-specs/bafoeg.md 2). Sie liegen in
 * `systemSpecificAnswers` und nicht am Haushalt: Das Einkommen der Eltern beschreibt das
 * vorletzte Kalenderjahr, und die Eltern wohnen meist woanders (SPEC.md 6.2.1).
 *
 * ponytail: eine Person in Ausbildung je Pruefung. Ausbau: eine Liste dieser Antworten und
 * Teilbetraege je Person.
 */

/**
 * Nach den Zeilen der §§ 12, 13 BAföG:
 *  - hochschule: Hochschule, Akademie, Hoehere Fachschule (§ 13 Abs. 1 Nr. 2)
 *  - abendgymnasiumKolleg, fachschuleNachAusbildung (§ 13 Abs. 1 Nr. 1)
 *  - zweiterBildungsweg: Abendhaupt-, Abendreal-, Berufsaufbauschule, Fachoberschule mit
 *    vorausgesetzter Berufsausbildung (§ 12 Abs. 1 Nr. 2, Abs. 2 Nr. 2)
 *  - berufsfachschuleMitAbschluss: mindestens zwei Jahre, mit Berufsabschluss (§ 2 Abs. 1 Nr. 2)
 *  - schuleAllgemein: Gymnasium, Fachoberschule, Berufsfachschule ohne Abschluss (§ 2 Abs. 1 Nr. 1)
 *  - teilzeit, betrieblich: kein BAföG (§ 2 Abs. 5, § 56 SGB III)
 */
export const AUSBILDUNGSARTEN = [
  'hochschule',
  'abendgymnasiumKolleg',
  'fachschuleNachAusbildung',
  'zweiterBildungsweg',
  'berufsfachschuleMitAbschluss',
  'schuleAllgemein',
  'teilzeit',
  'betrieblich',
] as const;
export type Ausbildungsart = (typeof AUSBILDUNGSARTEN)[number];

/** Eine Wohnung im Eigentum der Eltern zaehlt als "bei den Eltern" (§ 12 Abs. 3a, § 13 Abs. 3a) */
export const BAFOEG_WOHNEN = ['eigene', 'beiEltern', 'eigentumDerEltern'] as const;
/** § 13a BAföG */
export const BAFOEG_VERSICHERUNGEN = ['familie', 'studentisch', 'freiwillig', 'privat'] as const;
/** § 8 BAföG */
export const BAFOEG_STAATSANGEHOERIGKEITEN = ['deutsch', 'eu', 'andere'] as const;
export const JA_NEIN_UNSICHER = ['ja', 'nein', 'unsicher'] as const;
export type JaNeinUnsicher = (typeof JA_NEIN_UNSICHER)[number];
/** § 25 Abs. 1, § 11 Abs. 2a BAföG */
export const ELTERNSITUATIONEN = [
  'verheiratetZusammen',
  'nichtVerheiratetOderGetrennt',
  'nurEinElternteil',
  'keine',
] as const;
/** § 21 Abs. 2 BAföG — davon haengt die Sozialpauschale ab */
export const BAFOEG_BERUFSGRUPPEN = [
  'angestellt',
  'beamtet',
  'rente',
  'nichtErwerbstaetig',
  'selbststaendig',
] as const;
export type BafoegBerufsgruppe = (typeof BAFOEG_BERUFSGRUPPEN)[number];

const AuswahlMeldung = { error: 'Bitte wähle eine Antwort aus' };

/** Einkuenfte im vorletzten Kalenderjahr, wie im Einkommensteuerbescheid — oder unbekannt */
const VorjahreseinkommenSchema = z.discriminatedUnion('bekannt', [
  z.object({ bekannt: z.literal(false) }),
  z.object({
    bekannt: z.literal(true),
    gruppe: z.enum(BAFOEG_BERUFSGRUPPEN, AuswahlMeldung),
    /** Summe der Einkuenfte, nach Werbungskosten */
    einkuenfteJahrCent: EuroAlsCentSchema.pipe(CentSchema),
    /** Einkommen- und Kirchensteuer */
    steuernJahrCent: EuroAlsCentSchema.pipe(CentSchema),
  }),
]);
export type Vorjahreseinkommen = z.infer<typeof VorjahreseinkommenSchema>;

const GeschwisterSchema = z.int('Bitte gib eine ganze Zahl ein').min(0).max(20);

/** Was fehlt, ist im Wizard nicht gefragt worden; das Modul behandelt es nie als "nein". */
export const BafoegAntwortenSchema = z.object({
  personId: z.string().min(1),
  ausbildungsart: z.enum(AUSBILDUNGSARTEN, AuswahlMeldung),
  beginn: IsoDatumSchema.refine((d) => d >= '2000-01-01', {
    message: 'Der Beginn liegt zu weit zurück',
  }).optional(),
  wohnen: z.enum(BAFOEG_WOHNEN, AuswahlMeldung).optional(),
  krankenversicherung: z.enum(BAFOEG_VERSICHERUNGEN, AuswahlMeldung).optional(),
  staatsangehoerigkeit: z.enum(BAFOEG_STAATSANGEHOERIGKEITEN, AuswahlMeldung).optional(),
  /** Hochschule: erste Ausbildung oder Master, in der Regelstudienzeit, Fach nicht spaet gewechselt */
  regulaer: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** § 10 Abs. 3 — nur ab 45 bei Beginn */
  ausnahmeAb45: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** § 2 Abs. 1a Nr. 1 oder frueher verheiratet — nur `schuleAllgemein` */
  schulwegOderEheFrueher: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  /** mit der Partnerin oder dem Partner im Haushalt */
  verheiratet: z.boolean().optional(),
  ehegatte: VorjahreseinkommenSchema.optional(),
  /** § 11 Abs. 3 Nr. 3, 4 */
  vorherGearbeitet: z.enum(JA_NEIN_UNSICHER, AuswahlMeldung).optional(),
  eltern: z
    .object({
      situation: z.enum(ELTERNSITUATIONEN, AuswahlMeldung),
      teile: z.array(VorjahreseinkommenSchema).max(2),
      /** § 11 Abs. 4 — in einer mit BAföG oder BAB foerderungsfaehigen Ausbildung */
      geschwisterInAusbildung: GeschwisterSchema,
      /** § 25 Abs. 3 Nr. 2 — von den Eltern unterhalten, nicht in solcher Ausbildung */
      geschwisterSonstige: GeschwisterSchema,
    })
    .optional(),
});
export type BafoegAntworten = z.infer<typeof BafoegAntwortenSchema>;
/** Was der Client sendet — Betraege in Euro */
export type BafoegAntwortenWire = z.input<typeof BafoegAntwortenSchema>;

/**
 * § 24 Abs. 1 BAföG — das vorletzte Kalenderjahr vor Beginn des Bewilligungszeitraums. Der
 * beginnt fruehestens im Antragsmonat (§ 15 Abs. 1): also heute oder, wenn die Ausbildung
 * spaeter beginnt, mit ihr.
 */
export function bafoegEinkommensjahr(beginn: string, stichtag: string): number {
  return Number((beginn > stichtag ? beginn : stichtag).slice(0, 4)) - 2;
}
