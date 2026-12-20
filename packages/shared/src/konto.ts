import { z } from 'zod';

/**
 * Verträge der Auth-Endpunkte (docs/architektur.md 5.1, 9). Vom Menschen kennen
 * wir nur die E-Mail-Adresse (SPEC.md 7).
 */

const EmailSchema = z
  .string('E-Mail-Adresse erwartet')
  .trim()
  .toLowerCase()
  .max(254, 'Höchstens 254 Zeichen')
  .pipe(z.email('Bitte gib eine gültige E-Mail-Adresse ein'));

/** Nur die Länge zählt, keine Vorschriften zu Zeichenklassen (architektur.md 9). */
export const PASSWORT_MIN = 12;
const PASSWORT_MAX = 128;
const NeuesPasswortSchema = z
  .string('Passwort erwartet')
  .min(PASSWORT_MIN, `Mindestens ${PASSWORT_MIN} Zeichen`)
  .max(PASSWORT_MAX, `Höchstens ${PASSWORT_MAX} Zeichen`);

/** 32 Byte als base64url */
const TokenSchema = z.string('Link unvollständig').regex(/^[\w-]{43}$/, 'Link unvollständig');

export const RegistrierungSchema = z.object({
  email: EmailSchema,
  passwort: NeuesPasswortSchema,
});
export type Registrierung = z.infer<typeof RegistrierungSchema>;

export const AnmeldungSchema = z.object({
  email: EmailSchema,
  // Keine Längenregel außer der Obergrenze: Ob es passt, entscheidet der Hash
  passwort: z.string('Passwort erwartet').min(1, 'Passwort erwartet').max(PASSWORT_MAX),
  /** „Angemeldet bleiben“ — ohne Haken endet die Sitzung mit dem Browser */
  angemeldetBleiben: z.boolean().default(false),
});
export type Anmeldung = z.infer<typeof AnmeldungSchema>;

/** Ein gestohlenes Access-Token allein soll kein Konto löschen können (architektur.md 9). */
export const KontoLoeschenSchema = AnmeldungSchema.pick({ passwort: true });

/**
 * Der Link beweist nur, wem das Postfach gehört. Das Passwort beweist, dass dieselbe
 * Person das Konto angelegt hat (architektur.md 9).
 */
export const EmailBestaetigenSchema = KontoLoeschenSchema.extend({ token: TokenSchema });
export type EmailBestaetigen = z.infer<typeof EmailBestaetigenSchema>;

export const PasswortVergessenSchema = z.object({ email: EmailSchema });

export const PasswortZuruecksetzenSchema = z.object({
  token: TokenSchema,
  passwort: NeuesPasswortSchema,
});
export type PasswortZuruecksetzen = z.infer<typeof PasswortZuruecksetzenSchema>;
