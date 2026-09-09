import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { DestinationStream } from 'pino';
import type { Env } from './config/env.js';
import { fehlerBehandlung, nichtGefunden } from './middlewares/fehler.js';
import { korrelationsId } from './middlewares/korrelations-id.js';
import { erstelleLogger } from './middlewares/logger.js';
import { v1Routes } from './routes/v1.routes.js';
import { GemeindenService } from './services/gemeinden.service.js';
import { PruefungService } from './services/pruefung.service.js';
import { erstelleReferenzdaten } from './services/referenzdaten.service.js';

/**
 * Die Express-App ohne `listen` — so ist sie im Test ohne offenen Port
 * ansprechbar. `logZiel` erlaubt dem Logging-Test, den Log-Strom mitzulesen
 * (docs/architektur.md 11.2).
 */
export function erstelleApp(env: Env, logZiel?: DestinationStream): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(korrelationsId);
  app.use(erstelleLogger(env.NODE_ENV === 'test' ? 'silent' : 'info', logZiel));
  app.use(express.json({ limit: '128kb' }));

  // Einmal beim Start geladen, danach ist jeder Zugriff ein Map.get()
  const referenzdaten = erstelleReferenzdaten();
  app.use(
    '/api/v1',
    v1Routes(new PruefungService(referenzdaten), new GemeindenService(referenzdaten)),
  );

  app.use(nichtGefunden);
  // Express 5 reicht Fehler aus async-Handlern selbst weiter; ein Wrapper je
  // Handler entfaellt (docs/konventionen.md 11).
  app.use(fehlerBehandlung);

  return app;
}
