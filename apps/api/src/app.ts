import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { DestinationStream } from 'pino';
import type { Env } from './config/env.js';
import { fehlerBehandlung, nichtGefunden } from './middlewares/fehler.js';
import { korrelationsId } from './middlewares/korrelations-id.js';
import { erstelleLogger } from './middlewares/logger.js';
import { nurAngemeldet } from './middlewares/angemeldet.js';
import { internRoutes } from './routes/intern.routes.js';
import { kontoRoutes } from './routes/konto.routes.js';
import { v1Routes } from './routes/v1.routes.js';
import { AntragswegService } from './services/antragsweg.service.js';
import { GemeindenService } from './services/gemeinden.service.js';
import { HaushaltService } from './services/haushalt.service.js';
import { KontoService } from './services/konto.service.js';
import { mailInsTerminal, type Mailversand } from './services/mail.service.js';
import { PruefungService } from './services/pruefung.service.js';
import type { PvogAbruf } from './services/pvog-client.js';
import { erstelleArsZuordnung, erstelleReferenzdaten } from './services/referenzdaten.service.js';

/** Fuer Tests: PVOG wird nie wirklich gefragt, sondern ueber ein Fake. */
export type AppOptionen = { pvogAbruf?: PvogAbruf; pvogZeitlimitMs?: number; mail?: Mailversand };

/**
 * Die Express-App ohne `listen` — so ist sie im Test ohne offenen Port
 * ansprechbar. `logZiel` erlaubt dem Logging-Test, den Log-Strom mitzulesen
 * (docs/architektur.md 11.2).
 */
export function erstelleApp(
  env: Env,
  logZiel?: DestinationStream,
  optionen: AppOptionen = {},
): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(korrelationsId);
  const logger = erstelleLogger(env.NODE_ENV === 'test' ? 'silent' : 'info', logZiel);
  app.use(logger);
  app.use(express.json({ limit: '128kb' }));

  // Einmal beim Start geladen, danach ist jeder Zugriff ein Map.get()
  const referenzdaten = erstelleReferenzdaten();
  const antragsweg = new AntragswegService(erstelleArsZuordnung(), {
    abruf: optionen.pvogAbruf,
    zeitlimitMs: optionen.pvogZeitlimitMs,
    // Nur der Grund, nie System oder Ort (architektur.md 8.4)
    meldeStoerung: (grund) =>
      logger.logger.warn({ pvog: grund }, 'PVOG nicht nutzbar, Rueckfallweg'),
  });
  if (env.konten) {
    const [appUrl = ''] = env.CORS_ORIGIN;
    const konto = new KontoService(env.konten.jwtSecret, appUrl, optionen.mail ?? mailInsTerminal);
    app.use(
      '/api/v1',
      kontoRoutes(
        konto,
        new HaushaltService(env.konten),
        nurAngemeldet(env.konten.jwtSecret),
        env.CORS_ORIGIN,
      ),
    );
    if (env.konten.loeschlaufSecret) {
      app.use('/api/v1', internRoutes(konto, env.konten.loeschlaufSecret));
    }
  }
  app.use(
    '/api/v1',
    v1Routes(
      new PruefungService(referenzdaten),
      new GemeindenService(referenzdaten),
      antragsweg,
      env.konten !== undefined,
    ),
  );

  if (env.CLIENT_DIR) {
    const root = env.CLIENT_DIR;
    app.use(express.static(root));
    // SPA: jede andere Seite bekommt index.html, den Rest erledigt der Router
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
      res.sendFile('index.html', { root });
    });
  }

  app.use(nichtGefunden);
  // Express 5 reicht Fehler aus async-Handlern selbst weiter; ein Wrapper je
  // Handler entfaellt (docs/konventionen.md 11).
  app.use(fehlerBehandlung);

  return app;
}
