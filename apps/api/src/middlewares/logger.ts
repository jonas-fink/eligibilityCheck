import { pinoHttp } from 'pino-http';
import type { DestinationStream } from 'pino';

/**
 * Logging-Redaction (docs/architektur.md 11.2, SPEC.md 9.3).
 *
 * Umgesetzt an drei Stellen, weil eine nicht reicht:
 *
 *  1. Redaction-Liste ueber die Feldpfade aus SPEC.md 9.1 (hier).
 *  2. Request-Bodies werden grundsaetzlich nicht geloggt — kein Opt-out, auch
 *     nicht im Entwicklungsmodus. Was im Entwicklungsmodus erlaubt ist, landet
 *     irgendwann in Produktion.
 *  3. Fehler-Serialisierung entfernt `request.body` und `error.input`, bevor
 *     etwas an ein externes Fehler-Tracking geht.
 *
 * Ein Test haelt das fest (routes/pruefung.routes.test.ts). Ohne diesen Test
 * ist die Regel eine Absichtserklaerung.
 */

/**
 * Die Feldpfade aus SPEC.md 9.1. `*` deckt Array-Indizes ab — Haushaltsmitglieder
 * sind eine Liste, und `mitglieder[0].einkommen` waere sonst ungeschuetzt.
 */
const SENSIBLE_PFADE = [
  'req.body',
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  '*.einkommen',
  '*.vermoegenCent',
  '*.plz',
  '*.wohnort',
  '*.kaltmieteCent',
  '*.nebenkostenCent',
  '*.heizkostenCent',
  '*.geburtsdatum',
  '*.haushalt',
  '*.email',
  '*.passwort',
  '*.token',
  'haushalt',
  'body',
  'input',
];

export function erstelleLogger(niveau: string, ziel?: DestinationStream) {
  return pinoHttp(
    {
      level: niveau,
      redact: { paths: SENSIBLE_PFADE, censor: '[entfernt]' },

      /**
       * Geloggt wird: Zeitstempel, Methode, Pfad, Statuscode, Dauer,
       * Korrelations-ID. Nicht: Eingabewerte, Betraege, PLZ, IP im Klartext
       * (architektur.md 11.2).
       */
      serializers: {
        req: (req: { method: string; url: string; id?: string }) => ({
          method: req.method,
          pfad: entferneQuery(req.url),
        }),
        res: (res: { statusCode: number }) => ({ status: res.statusCode }),
        err: (err: Error & { input?: unknown; body?: unknown }) => ({
          type: err.name,
          message: err.message,
          stack: err.stack,
          // input und body werden bewusst nicht uebernommen
        }),
      },

      customProps: (req) => ({ kennung: (req as { korrelationsId?: string }).korrelationsId }),
    },
    ziel,
  );
}

/**
 * Ein Query-String kann Eingabewerte tragen. `POST /pruefung` ist genau deshalb
 * kein GET (architektur.md 5.1) — aber der Pfad wird trotzdem abgeschnitten,
 * damit kein anderer Endpunkt die Regel spaeter unterlaeuft. Gebraucht wird das
 * etwa von `GET /referenz/antragsweg?system=&ags=`: Ort plus Leistung neben einer
 * IP-Adresse ist eine Aussage ueber eine Person (architektur.md 8.4).
 */
function entferneQuery(url: string): string {
  const trenner = url.indexOf('?');
  return trenner === -1 ? url : url.slice(0, trenner);
}
