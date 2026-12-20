import {
  EINWILLIGUNG_VERSION,
  PROBLEM_TYPEN,
  type Anmeldung,
  type GespeicherterHaushalt,
  type HaushaltInhalt,
  type HaushaltUebersicht,
  type Registrierung,
} from '@eligibilitycheck/shared';
import { ApiFehler, anfrage, getJson, postJson } from './api-client.js';

/** Konten und gespeicherte Haushalte (docs/architektur.md 5.1, 9, 10.2). */

export const registriere = (angaben: Registrierung) => postJson('/auth/registrierung', angaben);
export const meldeAn = (angaben: Anmeldung) => postJson('/auth/anmeldung', angaben);
export const meldeAb = () => postJson('/auth/abmeldung', {});
export const bestaetigeEmail = (token: string, passwort: string) =>
  postJson('/auth/email-bestaetigen', { token, passwort });
export const fordereResetAn = (email: string) => postJson('/auth/passwort-vergessen', { email });
export const setzePasswort = (token: string, passwort: string) =>
  postJson('/auth/passwort-zuruecksetzen', { token, passwort });

export const istAbgemeldet = (fehler: unknown) =>
  fehler instanceof ApiFehler && fehler.problem.type === PROBLEM_TYPEN.sitzungAbgelaufen;

/**
 * Das Access-Token gilt 15 Minuten. Ist es abgelaufen, wird einmal erneuert und
 * wiederholt. Die Erneuerung laeuft ueber alle Tabs hinweg nacheinander: Zwei
 * gleichzeitige saehen auf dem Server wie ein gestohlenes Token aus, und beide
 * Tabs waeren abgemeldet (architektur.md 9).
 */
async function mitSitzung<T>(rufe: () => Promise<T>): Promise<T> {
  try {
    return await rufe();
  } catch (fehler) {
    if (!istAbgemeldet(fehler)) throw fehler;
    const erneuere = () => postJson('/auth/erneuern', {});
    // `locks` fehlt ohne https und in alten Browsern
    const locks = navigator.locks as LockManager | undefined;
    await (locks ? locks.request('eligibilitycheck.erneuern', erneuere) : erneuere());
    return rufe();
  }
}

export const ladeHaushalte = () =>
  mitSitzung(() => getJson<{ haushalte: HaushaltUebersicht[] }>('/haushalte')).then(
    (antwort) => antwort.haushalte,
  );
export const oeffneHaushalt = (id: string) =>
  mitSitzung(() => getJson<GespeicherterHaushalt>(`/haushalte/${id}`));
export const speichereHaushalt = (inhalt: HaushaltInhalt) =>
  mitSitzung(() =>
    postJson<HaushaltUebersicht>('/haushalte', {
      ...inhalt,
      einwilligungVersion: EINWILLIGUNG_VERSION,
    }),
  );
export const ersetzeHaushalt = (id: string, inhalt: HaushaltInhalt) =>
  mitSitzung(() => anfrage<HaushaltUebersicht>(`/haushalte/${id}`, 'PUT', inhalt));
export const loescheHaushalt = (id: string) =>
  mitSitzung(() => anfrage(`/haushalte/${id}`, 'DELETE'));
export const loescheKonto = (passwort: string) =>
  mitSitzung(() => anfrage('/konto', 'DELETE', { passwort }));
