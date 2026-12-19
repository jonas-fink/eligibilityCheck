import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PvogAbruf } from '../pvog-client.js';

/**
 * PVOG im Test: echte, gekuerzte Antworten vom 19.12.2026 unter `pvog/` und ein
 * Fake fuer `fetch`. Tests gehen nie ins Netz.
 *
 * Gekuerzt heisst: Beschreibungstexte, Suchbegriffe und Geodaten entfernt, Form
 * und die verwendeten Felder unveraendert. Abgerufen mit
 *  - v3/servicedescriptions/leikaid?leikaIds=<LeiKa>&ars=<ARS>
 *  - v6/servicedescriptions/<id>/detail?ars=<ARS>
 *  - v5/organisationunits/detail?q=<oeId>&ars=<ARS>&lbId=<id>
 * fuer Koeln (WBS), Muenchen (WBS), Beckingen im Saarland (Grundsicherung) und
 * Stuttgart (WBS, ohne Treffer).
 */

const HIER = dirname(fileURLToPath(import.meta.url));

export function ladeFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(HIER, 'pvog', `${name}.json`), 'utf8'));
}

/** Antwort je Endpunkt: JSON, ein Statuscode, ein Rohtext oder ein Fehler. */
export type FakeAntwort = unknown | { status: number } | { roh: string } | { wirft: true };

export type FakeAbruf = PvogAbruf & { aufrufe: URL[] };

/**
 * Ordnet jede Anfrage ueber den Pfadanfang (`v3/`, `v6/`, `v5/`) einer Antwort zu.
 * Eine Funktion als Antwort bekommt die URL, etwa um je Stelle zu unterscheiden.
 */
export function erstelleFakeAbruf(
  antworten: Record<'v3' | 'v6' | 'v5', FakeAntwort | ((url: URL) => FakeAntwort)>,
): FakeAbruf {
  const aufrufe: URL[] = [];
  const abruf = async (url: string): Promise<Response> => {
    const ziel = new URL(url);
    aufrufe.push(ziel);
    const version = ziel.pathname.match(/\/api\/(v\d)\//)?.[1] as 'v3' | 'v6' | 'v5' | undefined;
    const eintrag = version ? antworten[version] : { status: 404 };
    const antwort = typeof eintrag === 'function' ? eintrag(ziel) : eintrag;

    if (istObjekt(antwort) && 'wirft' in antwort) throw new TypeError('fetch failed');
    if (istObjekt(antwort) && 'status' in antwort && typeof antwort.status === 'number') {
      return new Response('{}', { status: antwort.status });
    }
    if (istObjekt(antwort) && 'roh' in antwort && typeof antwort.roh === 'string') {
      return new Response(antwort.roh, { status: 200 });
    }
    return new Response(JSON.stringify(antwort), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  return Object.assign(abruf, { aufrufe });
}

/** Ein PVOG, das nie antwortet und auch das Abbruchsignal ignoriert. */
export function haengenderAbruf(): FakeAbruf {
  const aufrufe: URL[] = [];
  const abruf = (url: string): Promise<Response> => {
    aufrufe.push(new URL(url));
    return new Promise<Response>(() => {});
  };
  return Object.assign(abruf, { aufrufe });
}

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null;
}
