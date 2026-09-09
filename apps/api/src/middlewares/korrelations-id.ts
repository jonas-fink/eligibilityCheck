import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Eine kurze Kennung je Anfrage. Sie steht im Log und in der Fehlermeldung an
 * den Nutzer ("Etwas ist schiefgelaufen. Kennung: a3f9c1") — damit ein Problem
 * nachvollziehbar wird, ohne dass Details nach aussen gehen (architektur.md 11.1).
 */
export function korrelationsId(req: Request, res: Response, next: NextFunction): void {
  req.korrelationsId = randomUUID().slice(0, 8);
  res.setHeader('X-Kennung', req.korrelationsId);
  next();
}
