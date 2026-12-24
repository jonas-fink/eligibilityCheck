import { z } from 'zod';
import type { Schluesselbund } from '../services/verschluesselung.service.js';

/**
 * Umgebungsvariablen, beim Start validiert (docs/architektur.md 3, 10.3).
 *
 * Der Prozess startet nicht mit einer unvollstaendigen Konfiguration — die API
 * laeuft nie unverschluesselt weiter.
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  /**
   * Muss im Betrieb dieselbe registrierbare Domain wie die API sein, sonst
   * traegt SameSite=Lax nicht (architektur.md 9).
   */
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5174')
    .transform((wert) => wert.split(',').map((eintrag) => eintrag.trim())),
  /** Gebautes Frontend (apps/web/dist). Gesetzt im Container: eine Origin fuer beides. */
  CLIENT_DIR: z.string().optional(),
});

/** Was Konten brauchen: Datenbank und Schluessel (architektur.md 10). */
export interface KontenEnv extends Schluesselbund {
  datenbankUri: string;
  datenbankName: string;
  /** signiert die Access-Tokens (architektur.md 9) */
  jwtSecret: Uint8Array;
  /** fuer den Cronjob des Loeschlaufs (architektur.md 10.4); ohne ihn gibt es den Endpunkt nicht */
  loeschlaufSecret: string | undefined;
}

/** Ohne `konten` laeuft nur die anonyme Pruefung — die speichert nichts. */
export type Env = z.infer<typeof EnvSchema> & { konten: KontenEnv | undefined };

export function ladeEnv(quelle: NodeJS.ProcessEnv = process.env): Env {
  const ergebnis = EnvSchema.safeParse(quelle);
  const konten = ladeKonten(quelle);
  // Die Meldung nennt die Variablennamen, nie ihre Werte — sie koennen
  // Geheimnisse sein (architektur.md 11.2).
  const felder = [
    ...(ergebnis.error?.issues.map((issue) => issue.path.join('.')) ?? []),
    ...konten.fehler,
  ];
  if (!ergebnis.success || felder.length > 0) {
    throw new Error(`Konfiguration unvollstaendig oder ungueltig: ${felder.join(', ')}`);
  }
  return { ...ergebnis.data, konten: konten.env };
}

/**
 * Alles oder nichts: Ist die Datenbank oder ein Schluessel gesetzt, muss beides
 * vollstaendig sein. Eine Datenbank ohne Schluessel bricht den Start ab.
 */
function ladeKonten(quelle: NodeJS.ProcessEnv): { env: KontenEnv | undefined; fehler: string[] } {
  const datenbankUri = quelle['MONGODB_URI']?.trim() ?? '';
  const eintraege = Object.entries(quelle).flatMap(([name, wert]) => {
    const version = /^ENCRYPTION_KEY_V([1-9]\d*)$/.exec(name)?.[1];
    return version && wert?.trim() ? [[Number(version), wert.trim()] as const] : [];
  });
  if (!datenbankUri && eintraege.length === 0) return { env: undefined, fehler: [] };

  const fehler: string[] = [];
  if (!/^mongodb(\+srv)?:\/\/./.test(datenbankUri)) fehler.push('MONGODB_URI');

  const schluessel = new Map<number, Buffer>();
  for (const [version, wert] of eintraege) {
    const bytes = Buffer.from(wert, 'base64');
    // Node ueberliest ungueltige Zeichen still — deshalb auch der Rueckweg
    if (bytes.length !== 32 || bytes.toString('base64') !== wert) {
      fehler.push(`ENCRYPTION_KEY_V${version}`);
    }
    schluessel.set(version, bytes);
  }

  const aktuelleVersion = Number(quelle['AKTUELLE_KEY_VERSION']?.trim() || 1);
  if (!Number.isInteger(aktuelleVersion) || aktuelleVersion < 1) {
    fehler.push('AKTUELLE_KEY_VERSION');
  } else if (!schluessel.has(aktuelleVersion)) {
    fehler.push(`ENCRYPTION_KEY_V${aktuelleVersion}`);
  }

  // HS256 braucht mindestens 32 Byte (RFC 7518 3.2)
  const jwtSecret = new TextEncoder().encode(quelle['JWT_SECRET']?.trim() ?? '');
  if (jwtSecret.length < 32) fehler.push('JWT_SECRET');

  // In Produktion Pflicht: Sonst liefe der Loeschlauf nie, und niemand merkte es
  const loeschlaufSecret = quelle['LOESCHLAUF_SECRET']?.trim() || undefined;
  if (loeschlaufSecret ? loeschlaufSecret.length < 32 : quelle['NODE_ENV'] === 'production') {
    fehler.push('LOESCHLAUF_SECRET');
  }

  // Alter Name bewusst behalten: ein neuer Vorgabename liefe gegen eine leere Datenbank.
  const datenbankName = quelle['MONGODB_DB']?.trim() || 'eligibilitycheck';
  return {
    env: { datenbankUri, datenbankName, jwtSecret, loeschlaufSecret, schluessel, aktuelleVersion },
    fehler,
  };
}
