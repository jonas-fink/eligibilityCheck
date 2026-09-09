import { Router } from 'express';
import { gemeindenController } from '../controllers/referenz.controller.js';
import type { GemeindenService } from '../services/gemeinden.service.js';

/**
 * Referenzdaten-Endpunkte (docs/architektur.md 5.1). Kein Auth, kein
 * Rate-Limit-Sonderfall: Die Antworten sind oeffentlich und cachefaehig.
 */
export function referenzRoutes(service: GemeindenService): Router {
  const router = Router();
  router.get('/referenz/gemeinden', gemeindenController(service));
  return router;
}
