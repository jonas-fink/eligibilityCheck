import type { NextFunction, Request, Response } from 'express';
import { jwtVerify } from 'jose';
import { cookie, ZUGANG } from '../controllers/cookies.js';
import { KontoFehler } from '../services/konto.service.js';

/** Prueft das Access-Token und setzt `req.userId` (docs/architektur.md 9). */
export function nurAngemeldet(jwtSecret: Uint8Array) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      // Algorithmus fest vorgegeben, sonst bestimmte ihn das Token selbst
      const { payload } = await jwtVerify(cookie(req, ZUGANG) ?? '', jwtSecret, {
        algorithms: ['HS256'],
        requiredClaims: ['sub', 'exp'],
      });
      req.userId = payload.sub as string;
    } catch {
      throw new KontoFehler('sitzungAbgelaufen');
    }
    next();
  };
}
