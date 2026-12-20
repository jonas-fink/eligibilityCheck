import { PROBLEM_TYPEN } from '@eligibilitycheck/shared';
import type { NextFunction, Request, Response } from 'express';

/**
 * CSRF-Schutz zusaetzlich zu `SameSite=Lax` (docs/architektur.md 9). Browser setzen
 * `Origin` bei jedem POST selbst; fehlt er, kam die Anfrage nicht aus unserem Frontend.
 */
export function nurEigeneHerkunft(erlaubt: readonly string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (erlaubt.includes(req.headers.origin ?? '')) return next();
    res.status(403).type('application/problem+json').json({
      type: PROBLEM_TYPEN.fremdeHerkunft,
      title: 'Anfrage nicht erlaubt',
      status: 403,
    });
  };
}
