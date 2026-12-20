import { Router } from 'express';
import { pruefungRoutes } from './pruefung.routes.js';
import { referenzRoutes } from './referenz.routes.js';
import type { AntragswegService } from '../services/antragsweg.service.js';
import type { GemeindenService } from '../services/gemeinden.service.js';
import type { PruefungService } from '../services/pruefung.service.js';

/**
 * Basis-Pfad /api/v1 (docs/architektur.md 5). Die Version steht von Anfang an im
 * Pfad — sie kostet nichts und erspart spaeter den unangenehmen Moment, in dem
 * sich ein Vertrag aendern muss, waehrend Clients im Feld sind.
 */
export function v1Routes(
  pruefung: PruefungService,
  gemeinden: GemeindenService,
  antragsweg: AntragswegService,
  konten: boolean,
): Router {
  const router = Router();
  router.get('/gesundheit', (_req, res) => {
    // `konten`: ob das Frontend „Speichern“ anbieten kann
    res.json({ status: 'ok', konten });
  });
  router.use(referenzRoutes(gemeinden, antragsweg));
  router.use(pruefungRoutes(pruefung));
  return router;
}
