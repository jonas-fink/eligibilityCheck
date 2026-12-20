import type { Problem } from '@eligibilitycheck/shared';

/**
 * Eigener API-Client statt TanStack Query (docs/konventionen.md 11): Es gibt
 * genau eine cachefaehige Ressource, und Cache und Retry dafuer sind wenige
 * Zeilen — die Bibliothek waere die groessere Abhaengigkeit.
 */

const BASIS = '/api/v1';

/** Ein Fehler, den die API als problem+json beschrieben hat (architektur.md 5.3). */
export class ApiFehler extends Error {
  constructor(
    readonly problem: Problem,
    readonly status: number,
  ) {
    super(problem.title);
    this.name = 'ApiFehler';
  }

  /** Feldfehler zum Anzeigen am richtigen Formularfeld. */
  get felder(): Readonly<Record<string, string>> {
    return this.problem.felder ?? {};
  }
}

/** Netzwerk weg, Server nicht erreichbar — kein problem+json vorhanden. */
export class NetzwerkFehler extends Error {
  constructor() {
    super('Verbindung zum Server nicht moeglich');
    this.name = 'NetzwerkFehler';
  }
}

export async function getJson<T>(pfad: string, signal?: AbortSignal): Promise<T> {
  return rufe<T>(pfad, { method: 'GET', ...(signal ? { signal } : {}) });
}

export async function postJson<T>(pfad: string, nutzlast: unknown): Promise<T> {
  return anfrage<T>(pfad, 'POST', nutzlast);
}

export async function anfrage<T>(
  pfad: string,
  method: 'POST' | 'PUT' | 'DELETE',
  nutzlast: unknown = {},
): Promise<T> {
  return rufe<T>(pfad, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(nutzlast),
  });
}

async function rufe<T>(pfad: string, optionen: RequestInit): Promise<T> {
  let antwort: Response;
  try {
    // Cookies fuer die Konto-Endpunkte (architektur.md 9)
    antwort = await fetch(`${BASIS}${pfad}`, { credentials: 'same-origin', ...optionen });
  } catch {
    throw new NetzwerkFehler();
  }

  if (!antwort.ok) {
    throw new ApiFehler(await leseProblem(antwort), antwort.status);
  }

  return (await antwort.json()) as T;
}

async function leseProblem(antwort: Response): Promise<Problem> {
  try {
    return (await antwort.json()) as Problem;
  } catch {
    // Auch ein kaputter Fehlerkoerper darf die Anzeige nicht verschlucken
    return { type: '/probleme/intern', title: 'Etwas ist schiefgelaufen', status: antwort.status };
  }
}
