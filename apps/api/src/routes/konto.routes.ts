import { Router, type RequestHandler } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { haushaltController } from '../controllers/haushalt.controller.js';
import { nurEigeneHerkunft } from '../middlewares/herkunft.js';
import { limit } from '../middlewares/rate-limit.js';
import type { HaushaltService } from '../services/haushalt.service.js';
import type { KontoService } from '../services/konto.service.js';

const STUNDE_MS = 3_600_000;

/**
 * Alles rund um Konten (docs/architektur.md 5.1, 9, 10). Nur eingehaengt, wenn die
 * Konten konfiguriert sind.
 */
export function kontoRoutes(
  konto: KontoService,
  haushalte: HaushaltService,
  angemeldet: RequestHandler,
  herkunft: readonly string[],
): Router {
  const router = Router();
  const auth = authController(
    konto,
    herkunft.every((adresse) => adresse.startsWith('https://')),
  );
  const haushalt = haushaltController(haushalte);

  // Nur auf den eigenen Pfaden: Dahinter haengt noch die anonyme Pruefung
  router.use(['/auth', '/haushalte', '/konto'], nurEigeneHerkunft(herkunft), (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Je IP (architektur.md 5.4). Registrierung und Reset verschicken Mails an fremde Adressen
  router.post('/auth/registrierung', limit(10, STUNDE_MS), auth.registrierung);
  router.post('/auth/anmeldung', limit(20, STUNDE_MS), auth.anmeldung);
  router.post('/auth/passwort-vergessen', limit(5, STUNDE_MS), auth.passwortVergessen);
  router.post('/auth/email-bestaetigen', limit(20, STUNDE_MS), auth.emailBestaetigen);
  router.post('/auth/passwort-zuruecksetzen', limit(20, STUNDE_MS), auth.passwortZuruecksetzen);
  router.post('/auth/erneuern', auth.erneuern);
  router.post('/auth/abmeldung', auth.abmeldung);

  router.use(['/haushalte', '/konto'], angemeldet);
  router.get('/haushalte', haushalt.liste);
  router.post('/haushalte', haushalt.speichern);
  router.get('/haushalte/:id', haushalt.oeffnen);
  router.put('/haushalte/:id', haushalt.aendern);
  router.delete('/haushalte/:id', haushalt.loeschen);
  router.delete('/konto', limit(20, STUNDE_MS), auth.kontoLoeschen);
  return router;
}
