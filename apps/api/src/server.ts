import { erstelleApp } from './app.js';
import { ladeEnv } from './config/env.js';

/**
 * Startet die API. Schlaegt die Konfigurationspruefung fehl, bricht der Prozess
 * ab, statt unvollstaendig weiterzulaufen (docs/architektur.md 10.3).
 */
const env = ladeEnv();
const app = erstelleApp(env);

const server = app.listen(env.PORT, (fehler?: Error) => {
  // Express 5 reicht Fehler beim Binden (etwa EADDRINUSE) hierher — nicht als Start melden
  if (fehler) throw fehler;
  // Kein Logger: die Startmeldung darf vor der Logger-Konfiguration erscheinen
  process.stdout.write(`API laeuft auf Port ${env.PORT} (${env.NODE_ENV})\n`);
});

// Sauber beenden: offene Anfragen fertig bearbeiten, dann mit Code 0 raus
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  });
}
