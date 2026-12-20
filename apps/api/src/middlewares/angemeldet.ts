import type { NextFunction, Request, Response } from 'express';
import { jwtVerify } from 'jose';
import { cookie, ZUGANG } from '../controllers/cookies.js';
import { UserModel } from '../models/konto.model.js';
import { KontoFehler } from '../services/konto.service.js';

/**
 * Prueft das Access-Token und setzt `req.userId` (docs/architektur.md 9). Der Blick in
 * die Datenbank sorgt dafuer, dass ein neues Passwort oder das Loeschen des Kontos
 * sofort gilt und nicht erst, wenn das Token ablaeuft.
 */
export function nurAngemeldet(jwtSecret: Uint8Array) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    let sub: string | undefined;
    let ver: unknown;
    try {
      // Algorithmus fest vorgegeben, sonst bestimmte ihn das Token selbst
      const { payload } = await jwtVerify(cookie(req, ZUGANG) ?? '', jwtSecret, {
        algorithms: ['HS256'],
        requiredClaims: ['sub', 'exp'],
      });
      ({ sub, ver } = payload);
    } catch {
      throw new KontoFehler('sitzungAbgelaufen');
    }
    const user = await UserModel.findById(sub);
    if (!user?.emailVerifiziert || user.sitzungsVersion !== ver) {
      throw new KontoFehler('sitzungAbgelaufen');
    }
    req.userId = user._id.toString();
    next();
  };
}
