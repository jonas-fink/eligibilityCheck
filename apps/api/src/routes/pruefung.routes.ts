import { Router } from 'express';
import { pruefungController } from '../controllers/pruefung.controller.js';
import { pruefungLimiter } from '../middlewares/rate-limit.js';
import type { PruefungService } from '../services/pruefung.service.js';

/** Route-Ebene: Pfad, Methode, Auth-Pflicht, Rate-Limit (docs/architektur.md 4). */
export function pruefungRoutes(service: PruefungService): Router {
  const router = Router();
  // Kein Auth: die anonyme Pruefung ist der Kernnutzen (SPEC.md 9.2)
  router.post('/pruefung', pruefungLimiter, pruefungController(service));
  return router;
}
