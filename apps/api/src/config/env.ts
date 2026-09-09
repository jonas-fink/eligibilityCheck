import { z } from 'zod';

/**
 * Umgebungsvariablen, beim Start validiert (docs/architektur.md 3, 10.3).
 *
 * Der Prozess startet nicht mit einer unvollstaendigen Konfiguration. Das ist
 * ab Modul 4 die Voraussetzung dafuer, dass die API nie unverschluesselt
 * weiterlaeuft — und schon jetzt die Stelle, an der das durchgesetzt wird.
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
});

export type Env = z.infer<typeof EnvSchema>;

export function ladeEnv(quelle: NodeJS.ProcessEnv = process.env): Env {
  const ergebnis = EnvSchema.safeParse(quelle);
  if (!ergebnis.success) {
    // Die Meldung nennt die Variablennamen, nie ihre Werte — sie koennen
    // Geheimnisse sein (architektur.md 11.2).
    const felder = ergebnis.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Konfiguration unvollstaendig oder ungueltig: ${felder}`);
  }
  return ergebnis.data;
}
