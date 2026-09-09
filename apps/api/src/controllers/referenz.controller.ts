import { z } from 'zod';
import type { NextFunction, Request, Response } from 'express';
import type { GemeindenService } from '../services/gemeinden.service.js';

const AnfrageSchema = z.object({
  plz: z.string().regex(/^\d{5}$/, '5 Ziffern erwartet'),
});

export function gemeindenController(service: GemeindenService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const anfrage = AnfrageSchema.safeParse(req.query);
    if (!anfrage.success) {
      next(anfrage.error);
      return;
    }

    try {
      /**
       * Referenzdaten sind oeffentlich und aendern sich nur mit einem Deploy.
       * Eine PLZ allein ist kein personenbezogenes Datum — anders als die
       * Pruefungs-Nutzlast darf diese Antwort deshalb zwischengespeichert werden.
       */
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).json(service.gemeindenFuerPlz(anfrage.data.plz));
    } catch (fehler) {
      next(fehler);
    }
  };
}
