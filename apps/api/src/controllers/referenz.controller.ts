import { z } from 'zod';
import { AntragswegAnfrageSchema } from '@eligibilitycheck/shared';
import type { NextFunction, Request, Response } from 'express';
import type { AntragswegService } from '../services/antragsweg.service.js';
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

/**
 * `GET /referenz/antragsweg?system=&ags=` (docs/architektur.md 8.4).
 *
 * Ein ungueltiges Format ist ein Eingabefehler (422 mit Feldliste, wie bei allen
 * Endpunkten, architektur.md 5.3). Eine gueltige Gemeinde ohne Treffer dagegen
 * nicht: Sie bekommt 200 mit dem Rueckfallweg.
 *
 * Die Query wird nicht geloggt — der Logger schneidet sie fuer alle Pfade ab
 * (middlewares/logger.ts), ein Test haelt das fuer diesen Endpunkt fest.
 */
export function antragswegController(service: AntragswegService) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const anfrage = AntragswegAnfrageSchema.safeParse(req.query);
    if (!anfrage.success) {
      next(anfrage.error);
      return;
    }

    const antwort = await service.antragswegFuer(anfrage.data.system, anfrage.data.ags);
    /*
     * Nur im Browser zwischenspeichern, nicht in geteilten Caches: Ort plus Leistung
     * sagt etwas ueber eine Person. Der Rueckfallweg gar nicht — er kann eine
     * kurze Stoerung sein, und die Links sollen danach erscheinen.
     */
    res.setHeader(
      'Cache-Control',
      antwort.quelle === 'pvog' ? 'private, max-age=86400' : 'no-store',
    );
    res.status(200).json(antwort);
  };
}
