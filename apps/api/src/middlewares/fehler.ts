import { PROBLEM_TYPEN, type Problem } from '@eligibilitycheck/shared';
import { UnbekannterRechtsstand } from '@eligibilitycheck/eligibility';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { KontoFehler } from '../services/konto.service.js';

/**
 * Die zentrale Fehler-Middleware (docs/architektur.md 11.1).
 *
 * Der einzige Ort, der HTTP-Statuscodes aus Fehlern ableitet. Services werfen
 * Fachfehler, diese Middleware bildet sie auf Statuscodes und problem+json ab.
 * Ein Service enthaelt kein `res.status()`.
 */

const CONTENT_TYPE = 'application/problem+json';

const KONTO_PROBLEME: Record<KontoFehler['art'], Omit<Problem, 'type'>> = {
  // Nennt beide Gruende, ohne zu sagen, welcher zutrifft (architektur.md 9)
  anmeldungFehlgeschlagen: {
    title: 'Anmeldung nicht möglich',
    status: 401,
    detail:
      'E-Mail-Adresse oder Passwort stimmen nicht, oder die Adresse ist noch nicht bestätigt.',
  },
  sitzungAbgelaufen: {
    title: 'Nicht angemeldet',
    status: 401,
    detail: 'Bitte melde dich neu an.',
  },
  // 422 am Feld statt 401: Die Sitzung ist in Ordnung, nur die Eingabe nicht
  passwortFalsch: {
    title: 'Passwort falsch',
    status: 422,
    felder: { passwort: 'Das Passwort stimmt nicht' },
  },
  haushaltNichtGefunden: { title: 'Nicht gefunden', status: 404 },
  zuVieleHaushalte: {
    title: 'Kein Platz mehr',
    status: 409,
    detail: 'Du hast schon 20 Prüfungen gespeichert. Lösche eine, um eine neue zu speichern.',
  },
  linkUngueltig: {
    title: 'Link ungültig',
    status: 400,
    detail: 'Der Link ist abgelaufen oder wurde schon benutzt. Bitte fordere einen neuen an.',
  },
};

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

  if (fehler instanceof KontoFehler) {
    antworte(res, { type: PROBLEM_TYPEN[fehler.art], ...KONTO_PROBLEME[fehler.art] });
    return;
  }

  if (fehler instanceof UnbekannterRechtsstand) {
    antworte(res, {
      type: PROBLEM_TYPEN.unbekannterRechtsstand,
      title: 'Rechtsstand nicht verfuegbar',
      status: 422,
      detail: 'Für den angefragten Zeitraum liegt kein Konstanten-Set vor.',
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
    detail: 'Bitte versuche es später erneut.',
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
