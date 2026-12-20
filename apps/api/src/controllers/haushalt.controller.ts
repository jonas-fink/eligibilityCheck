import { HaushaltInhaltSchema, HaushaltSpeichernSchema } from '@eligibilitycheck/shared';
import type { Request, Response } from 'express';
import type { HaushaltService } from '../services/haushalt.service.js';

type MitId = Request<{ id: string }>;

/** Alle Handler laufen hinter `nurAngemeldet`, `req.userId` ist dort gesetzt. */
export function haushaltController(haushalte: HaushaltService) {
  return {
    async liste(req: Request, res: Response): Promise<void> {
      res.json({ haushalte: await haushalte.liste(req.userId) });
    },
    async oeffnen(req: MitId, res: Response): Promise<void> {
      res.json(await haushalte.oeffne(req.userId, req.params.id));
    },
    async speichern(req: Request, res: Response): Promise<void> {
      const { einwilligungVersion, ...inhalt } = HaushaltSpeichernSchema.parse(req.body);
      res.status(201).json(await haushalte.speichere(req.userId, inhalt, einwilligungVersion));
    },
    async aendern(req: MitId, res: Response): Promise<void> {
      const inhalt = HaushaltInhaltSchema.parse(req.body);
      res.json(await haushalte.aendere(req.userId, req.params.id, inhalt));
    },
    async loeschen(req: MitId, res: Response): Promise<void> {
      await haushalte.loesche(req.userId, req.params.id);
      res.json({});
    },
  };
}
