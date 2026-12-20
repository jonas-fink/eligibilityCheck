import { PROBLEM_TYPEN } from '@eligibilitycheck/shared';
import { rateLimit } from 'express-rate-limit';

/**
 * Rate-Limiting (docs/architektur.md 5.4).
 *
 * ACHTUNG bei Skalierung: Die Zaehler liegen im Arbeitsspeicher. Das setzt
 * EINE Backend-Instanz voraus (architektur.md 13.3). Wird auf mehrere Instanzen
 * skaliert, braucht es hier einen gemeinsamen Speicher — und die
 * Cronjob-Ausfuehrung aus 10.4 ist die zweite Stelle, die dann anzupassen ist.
 */
export function limit(anfragen: number, fensterMs: number) {
  return rateLimit({
    windowMs: fensterMs,
    limit: anfragen,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      type: PROBLEM_TYPEN.zuVieleAnfragen,
      title: 'Zu viele Anfragen',
      status: 429,
      detail: 'Bitte warte einen Moment und versuche es erneut.',
    },
  });
}

/** 30 Pruefungen pro Minute je IP — der Endpunkt ist unauthentifiziert und rechenintensiv. */
export const pruefungLimiter = limit(30, 60_000);
