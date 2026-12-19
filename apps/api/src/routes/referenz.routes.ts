import { Router } from 'express';
import { antragswegController, gemeindenController } from '../controllers/referenz.controller.js';
import type { AntragswegService } from '../services/antragsweg.service.js';
import type { GemeindenService } from '../services/gemeinden.service.js';

/**
 * Referenzdaten-Endpunkte (docs/architektur.md 5.1). Kein Auth, kein
 * Rate-Limit-Sonderfall: Die Antworten sind oeffentlich und cachefaehig.
 */
export function referenzRoutes(gemeinden: GemeindenService, antragsweg: AntragswegService): Router {
  const router = Router();
  router.get('/referenz/gemeinden', gemeindenController(gemeinden));
  router.get('/referenz/antragsweg', antragswegController(antragsweg));
  return router;
}
