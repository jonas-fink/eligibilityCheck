import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import type { KontoService } from '../services/konto.service.js';

const sha256 = (wert: string) => createHash('sha256').update(wert).digest();

/**
 * Der taegliche Loeschlauf, gerufen vom Cronjob des Hosters (docs/architektur.md 10.4).
 * Ohne das richtige Geheimnis gibt es den Endpunkt nicht: 404 wie jeder unbekannte Pfad.
 */
export function internRoutes(konto: KontoService, geheimnis: string): Router {
  const router = Router();
  const erwartet = sha256(`Bearer ${geheimnis}`);

  router.post('/intern/loeschlauf', async (req, res, next) => {
    // Gehasht, weil timingSafeEqual gleiche Laengen braucht
    if (!timingSafeEqual(sha256(req.get('authorization') ?? ''), erwartet)) return next();

    const { geloescht, angekuendigt, fehler } = await konto.loescheInaktive();
    // Nur die Art: Die Meldung eines Mailanbieters kann die Adresse enthalten (11.2)
    for (const einer of fehler) {
      const art = einer instanceof Error ? einer.name : 'unbekannt';
      req.log.error({ art }, 'Loeschlauf: ein Konto uebersprungen');
    }
    // 500, damit der Cronjob als gescheitert gilt und jemand nachsieht
    res
      .status(fehler.length > 0 ? 500 : 200)
      .json({ geloescht, angekuendigt, fehlgeschlagen: fehler.length });
  });
  return router;
}
