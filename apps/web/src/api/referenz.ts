import {
  AntragswegResponseSchema,
  type AntragswegLink,
  type AntragswegResponse,
  type GemeindenResponse,
  type OertlichesSystem,
} from '@eligibilitycheck/shared';
import { istHttps } from '../antragswege.js';
import { getJson } from './api-client.js';

/**
 * Gemeinden zu einer Postleitzahl (docs/architektur.md 5.1).
 *
 * Die Antwort enthaelt keine Nutzerdaten und wird vom Server als cachefaehig
 * ausgewiesen — anders als die Pruefung, die nirgends zwischengespeichert wird.
 */
export function ladeGemeinden(plz: string): Promise<GemeindenResponse> {
  return getJson<GemeindenResponse>(`/referenz/gemeinden?plz=${encodeURIComponent(plz)}`);
}

/** Für diesen Ort liegt nichts vor; die Karte zeigt den allgemeinen Weg (SPEC.md 6.5.6). */
export const RUECKFALL: AntragswegResponse = {
  onlineAntraege: [],
  stelle: null,
  formulare: [],
  quelle: 'rueckfall',
};

/**
 * Etwas über dem Zeitlimit des Servers für die ganze PVOG-Kette (4 s,
 * architektur.md 8.4), damit dessen Rückfallweg noch ankommt.
 */
const ZEITLIMIT_MS = 6000;

/**
 * Eine Anfrage je Leistung und Gemeinde und Seitenaufruf: Mehrere Karten am
 * selben Ort teilen sich die laufende Anfrage. Gestörte Anfragen werden wieder
 * vergessen, damit der nächste Report es erneut versucht.
 */
const antragswege = new Map<string, Promise<AntragswegResponse>>();

/**
 * Örtlicher Antragsweg (`GET /referenz/antragsweg`, architektur.md 8.4).
 *
 * Wirft nie: Fehler, Zeitlimit und eine Antwort, die nicht zum Schema passt,
 * werden zum Rückfallweg. Der Report hängt nicht davon ab, die Links kommen nach.
 */
export function ladeAntragsweg(system: OertlichesSystem, ags: string): Promise<AntragswegResponse> {
  const schluessel = `${system}:${ags}`;
  const vorhanden = antragswege.get(schluessel);
  if (vorhanden) return vorhanden;

  const anfrage = frageAntragsweg(system, ags).catch(() => {
    antragswege.delete(schluessel);
    return RUECKFALL;
  });
  antragswege.set(schluessel, anfrage);
  return anfrage;
}

/** Nur für Tests: Jeder Test beginnt mit einem leeren Speicher. */
export function vergissAntragswege(): void {
  antragswege.clear();
}

async function frageAntragsweg(system: OertlichesSystem, ags: string): Promise<AntragswegResponse> {
  const suche = new URLSearchParams({ system, ags });
  const roh = await getJson<unknown>(
    `/referenz/antragsweg?${suche.toString()}`,
    AbortSignal.timeout(ZEITLIMIT_MS),
  );
  return nurHttps(AntragswegResponseSchema.parse(roh));
}

/**
 * Fremde Daten (architektur.md 8.4): Die API filtert schon, hier noch einmal —
 * ein `http`- oder `javascript:`-Link kommt nie auf die Karte.
 */
function nurHttps(antwort: AntragswegResponse): AntragswegResponse {
  const links = (liste: AntragswegLink[]) => liste.filter((link) => istHttps(link.url));
  const stelle = antwort.stelle && {
    name: antwort.stelle.name,
    ...(antwort.stelle.anschrift ? { anschrift: antwort.stelle.anschrift } : {}),
    ...(antwort.stelle.telefon ? { telefon: antwort.stelle.telefon } : {}),
    ...(antwort.stelle.website && istHttps(antwort.stelle.website)
      ? { website: antwort.stelle.website }
      : {}),
  };
  return {
    onlineAntraege: links(antwort.onlineAntraege),
    stelle,
    formulare: links(antwort.formulare),
    quelle: antwort.quelle,
  };
}
