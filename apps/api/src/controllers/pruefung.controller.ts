import { PruefungRequestSchema } from '@eligibilitycheck/shared';
import type { NextFunction, Request, Response } from 'express';
import type { PruefungService } from '../services/pruefung.service.js';

/**
 * Controller: Eingabe validieren, Service rufen, Statuscode waehlen
 * (docs/architektur.md 4). Keine if-Kaskade ueber Fachregeln, kein Mongoose.
 */
export function pruefungController(service: PruefungService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // An der Systemgrenze kommt `unknown` herein und wird mit Zod geparst
    // (docs/konventionen.md 3). Fehler gehen an die Fehler-Middleware, die als
    // einzige Stelle Statuscodes ableitet.
    const anfrage = PruefungRequestSchema.safeParse(req.body);
    if (!anfrage.success) {
      next(anfrage.error);
      return;
    }

    try {
      const antwort = service.fuehreDurch(anfrage.data);
      /**
       * architektur.md 5.1 — der Endpunkt ist bewusst kein GET, und die Antwort
       * wird nirgends zwischengespeichert. Sie enthaelt zwar keine Eingaben,
       * aber Ergebnisse, die auf sie schliessen lassen.
       */
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(antwort);
    } catch (fehler) {
      next(fehler);
    }
  };
}
