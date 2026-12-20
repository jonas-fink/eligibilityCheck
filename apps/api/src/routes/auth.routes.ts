import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { nurEigeneHerkunft } from '../middlewares/herkunft.js';
import { limit } from '../middlewares/rate-limit.js';
import type { KontoService } from '../services/konto.service.js';

const STUNDE_MS = 3_600_000;

/** Konten (docs/architektur.md 5.1, 9). Nur eingehaengt, wenn die Konten konfiguriert sind. */
export function authRoutes(konto: KontoService, herkunft: readonly string[]): Router {
  const router = Router();
  const sicher = herkunft.every((adresse) => adresse.startsWith('https://'));
  const auth = authController(konto, sicher);

  router.use(nurEigeneHerkunft(herkunft));
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  // Je IP (architektur.md 5.4). Registrierung und Reset verschicken Mails an fremde Adressen
  router.post('/registrierung', limit(10, STUNDE_MS), auth.registrierung);
  router.post('/anmeldung', limit(20, STUNDE_MS), auth.anmeldung);
  router.post('/passwort-vergessen', limit(5, STUNDE_MS), auth.passwortVergessen);
  router.post('/email-bestaetigen', limit(20, STUNDE_MS), auth.emailBestaetigen);
  router.post('/passwort-zuruecksetzen', limit(20, STUNDE_MS), auth.passwortZuruecksetzen);
  router.post('/erneuern', auth.erneuern);
  router.post('/abmeldung', auth.abmeldung);
  return router;
}
