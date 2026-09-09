import { PROBLEM_TYPEN, type Problem } from '@eligibilitycheck/shared';
import { UnbekannterRechtsstand } from '@eligibilitycheck/eligibility';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

/**
 * Die zentrale Fehler-Middleware (docs/architektur.md 11.1).
 *
 * Der einzige Ort, der HTTP-Statuscodes aus Fehlern ableitet. Services werfen
 * Fachfehler, diese Middleware bildet sie auf Statuscodes und problem+json ab.
 * Ein Service enthaelt kein `res.status()`.
 */

const CONTENT_TYPE = 'application/problem+json';

export function fehlerBehandlung(
  fehler: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) return;

  if (fehler instanceof ZodError) {
    antworte(res, validierungsProblem(fehler));
    return;
  }

  if (fehler instanceof UnbekannterRechtsstand) {
    antworte(res, {
      type: PROBLEM_TYPEN.unbekannterRechtsstand,
      title: 'Rechtsstand nicht verfuegbar',
      status: 422,
      detail: 'Fuer den angefragten Zeitraum liegt kein Konstanten-Set vor.',
    });
    return;
  }

  /**
   * Unerwartete Fehler: Der Nutzer bekommt eine Kennung, sonst nichts.
   * Stacktraces und interne Meldungen verlassen den Server nie — sie koennen
   * Feldnamen und Werte enthalten (architektur.md 11.1).
   */
  req.log?.error({ err: fehler }, 'unerwarteter Fehler');
  antworte(res, {
    type: PROBLEM_TYPEN.intern,
    title: 'Etwas ist schiefgelaufen',
    status: 500,
    detail: 'Bitte versuche es spaeter erneut.',
    kennung: req.korrelationsId,
  });
}

/**
 * Zod-Fehler werden auf Formularfelder abgebildet, damit das Frontend sie an
 * der richtigen Stelle anzeigen kann (architektur.md 5.3).
 *
 * Uebernommen wird ausschliesslich die Meldung des Schemas, nie der eingegebene
 * Wert — "5 Ziffern erwartet", nicht "'1234' ist keine gueltige PLZ".
 */
export function validierungsProblem(fehler: ZodError): Problem {
  const felder: Record<string, string> = {};
  for (const issue of fehler.issues) {
    const pfad = issue.path.join('.');
    felder[pfad] ??= issue.message;
  }
  const erstesFeld = Object.keys(felder)[0];
  return {
    type: PROBLEM_TYPEN.validierung,
    title: 'Eingabe unvollstaendig',
    status: 422,
    detail: erstesFeld ? `${erstesFeld}: ${felder[erstesFeld]}` : 'Die Eingabe ist unvollstaendig.',
    felder,
  };
}

export function nichtGefunden(_req: Request, res: Response): void {
  antworte(res, {
    type: PROBLEM_TYPEN.nichtGefunden,
    title: 'Nicht gefunden',
    status: 404,
  });
}

function antworte(res: Response, problem: Problem): void {
  res.status(problem.status).type(CONTENT_TYPE).json(problem);
}
