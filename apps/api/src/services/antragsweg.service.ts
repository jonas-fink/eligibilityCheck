import type {
  AntragswegLink,
  AntragswegResponse,
  OertlichesSystem,
  ZustaendigeStelle,
} from '@eligibilitycheck/shared';
import {
  PvogClient,
  PvogStoerung,
  type Formular,
  type OnlineDienst,
  type Organisation,
  type PvogAbruf,
  type StelleDetail,
} from './pvog-client.js';

/**
 * Oertliche Antragswege: Online-Antrag, zustaendige Stelle, Formulare
 * (SPEC.md 6.5.6, docs/architektur.md 8.4).
 *
 * Die Kette bei PVOG: Leistung suchen (v3) → je Treffer Details mit dem ARS der
 * Gemeinde (v6) → Anschrift der gewaehlten Stelle (v5). Zeitlimit und
 * Zwischenspeicher gelten fuer die ganze Kette.
 *
 * Kommt nichts Brauchbares zurueck — kein ARS, PVOG gestoert, ungueltige Daten,
 * keine Treffer —, antwortet der Dienst mit dem Rueckfallweg (`quelle:
 * 'rueckfall'`, leere Listen), nie mit einem Fehler. Die Karte zeigt dann den
 * allgemeinen Weg aus `apps/web/src/antragswege.ts`. Das Pruefergebnis haengt nie
 * davon ab.
 */

/** Zeitlimit fuer die ganze Kette. Der Report wartet nicht darauf, die Links kommen nach. */
export const PVOG_ZEITLIMIT_MS = 4_000;
/** Erfolgreiche Antworten, auch „nichts gefunden“: Das Verzeichnis aendert sich selten. */
const CACHE_DAUER_MS = 24 * 60 * 60 * 1000;
/**
 * Stoerungen nur kurz: lang genug, dass bei einem Ausfall nicht jede Anfrage das
 * volle Zeitlimit abwartet, kurz genug, dass die Links bald wieder erscheinen.
 */
const STOERUNG_CACHE_DAUER_MS = 60 * 1000;
/** 4 Leistungen × rund 10.700 Gemeinden waeren denkbar; gebraucht wird ein Bruchteil. */
const CACHE_HOECHSTZAHL = 5_000;

/** Obergrenzen: 1…4 Leistungsbeschreibungen je Ort sind ueblich (architektur.md 8.4). */
const MAX_LEISTUNGEN = 4;
const MAX_ONLINE_ANTRAEGE = 3;
const MAX_FORMULARE = 5;

/**
 * „Online-Links“ sind nicht alle Antraege (architektur.md 8.4). Aussortiert wird
 * nur, was der Titel eindeutig als etwas anderes ausweist: Widerspruch und
 * Rechner. Infoseiten und PDFs tragen Titel wie Antraege und bleiben — lieber ein
 * Link zu viel auf eine amtliche Seite als ein Antrag zu wenig.
 */
const KEIN_ANTRAG = /widerspruch|rechner/i;
/** Antraege zuerst, danach alphabetisch. */
const IST_ANTRAG = /antrag|beantrag/i;

/**
 * Ebene einer Stelle, erkannt am Titel — PVOG liefert zur Stelle keinen
 * Regionalschluessel. Gemeinde 0, Kreis 1, Land 2; gewaehlt wird die oertlichste
 * (Saarland, Grundsicherung: Landkreis vor Ministerium). Was keins der Muster
 * trifft, gilt als Gemeinde: Stadt-, Amts- und Bezirksverwaltungen.
 */
const LANDESEBENE =
  /ministerium|senatsverwaltung|landesamt|landesverwaltungsamt|landesbetrieb|landesdirektion|regierungspräsidium|bezirksregierung/i;
const KREISEBENE =
  /landkreis|landratsamt|kreisverwaltung|regionalverband|städteregion|region hannover|^kreis\b|\bkreis\s/i;

const RUECKFALL: AntragswegResponse = {
  onlineAntraege: [],
  stelle: null,
  formulare: [],
  quelle: 'rueckfall',
};

type CacheEintrag = { antwort: AntragswegResponse; bisMs: number };

export type AntragswegOptionen = {
  /** `fetch` oder ein Fake im Test */
  abruf?: PvogAbruf | undefined;
  zeitlimitMs?: number | undefined;
  jetzt?: () => number;
  /**
   * Meldet eine Stoerung, etwa an das Log. Bekommt nur den Grund — nie System,
   * Gemeinde oder Regionalschluessel (architektur.md 8.4: Ort plus Leistung
   * ist eine Aussage ueber eine Person).
   */
  meldeStoerung?: (grund: string) => void;
};

export class AntragswegService {
  private readonly client: PvogClient;
  private readonly zeitlimitMs: number;
  private readonly jetzt: () => number;
  private readonly meldeStoerung: (grund: string) => void;
  private readonly cache = new Map<string, CacheEintrag>();

  constructor(
    private readonly arsFuerAgs: (ags: string) => string | undefined,
    optionen: AntragswegOptionen = {},
  ) {
    this.client = new PvogClient(optionen.abruf ?? fetch);
    this.zeitlimitMs = optionen.zeitlimitMs ?? PVOG_ZEITLIMIT_MS;
    this.jetzt = optionen.jetzt ?? Date.now;
    this.meldeStoerung = optionen.meldeStoerung ?? (() => {});
  }

  async antragswegFuer(system: OertlichesSystem, ags: string): Promise<AntragswegResponse> {
    // Berlin steht im Artefakt mit 110000000000 — Bezirks-ARS liefern bei PVOG nichts
    const ars = this.arsFuerAgs(ags);
    if (ars === undefined) return RUECKFALL;

    const schluessel = `${system}:${ars}`;
    const treffer = this.cache.get(schluessel);
    if (treffer && treffer.bisMs > this.jetzt()) return treffer.antwort;

    let antwort: AntragswegResponse;
    let dauerMs: number;
    try {
      antwort = await this.mitZeitlimit((signal) => this.frageAb(system, ars, signal));
      dauerMs = CACHE_DAUER_MS;
    } catch (fehler) {
      this.meldeStoerung(fehler instanceof PvogStoerung ? fehler.grund : 'unerwartet');
      antwort = RUECKFALL;
      dauerMs = STOERUNG_CACHE_DAUER_MS;
    }
    this.merke(schluessel, antwort, dauerMs);
    return antwort;
  }

  /**
   * Ein AbortController fuer die ganze Kette. Das Rennen gegen das Abbruchsignal
   * haelt das Limit auch dann, wenn ein Aufruf das Signal nicht beachtet.
   */
  private async mitZeitlimit<T>(kette: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const steuerung = new AbortController();
    const abgelaufen = new Promise<never>((_, ablehnen) => {
      steuerung.signal.addEventListener('abort', () => ablehnen(new PvogStoerung('zeitlimit')), {
        once: true,
      });
    });
    const uhr = setTimeout(() => steuerung.abort(), this.zeitlimitMs);
    try {
      return await Promise.race([kette(steuerung.signal), abgelaufen]);
    } finally {
      clearTimeout(uhr);
    }
  }

  private async frageAb(
    system: OertlichesSystem,
    ars: string,
    signal: AbortSignal,
  ): Promise<AntragswegResponse> {
    const leistungIds = (await this.client.sucheLeistungen(system, ars, signal)).slice(
      0,
      MAX_LEISTUNGEN,
    );
    if (leistungIds.length === 0) return RUECKFALL;

    const details = await Promise.all(
      leistungIds.map(async (leistungId) => ({
        leistungId,
        ...(await this.client.ladeLeistung(leistungId, ars, signal)),
      })),
    );

    const onlineAntraege = waehleOnlineAntraege(details.flatMap((d) => d.onlineServiceLinks));
    const formulare = waehleFormulare(details.flatMap((d) => d.forms));

    // Die Stelle merkt sich, aus welcher Leistung sie kam — v5 braucht die Leistungs-ID
    const gewaehlt = waehleStelle(
      details.flatMap((d) => d.organisations.map((o) => ({ ...o, leistungId: d.leistungId }))),
    );
    const stelle = gewaehlt
      ? baueStelle(
          gewaehlt,
          await this.client.ladeStelle(gewaehlt.id, ars, gewaehlt.leistungId, signal),
        )
      : null;

    if (onlineAntraege.length === 0 && stelle === null && formulare.length === 0) return RUECKFALL;
    return { onlineAntraege, stelle, formulare, quelle: 'pvog' };
  }

  private merke(schluessel: string, antwort: AntragswegResponse, dauerMs: number): void {
    const jetzt = this.jetzt();
    if (this.cache.size >= CACHE_HOECHSTZAHL) {
      for (const [alt, eintrag] of this.cache) if (eintrag.bisMs <= jetzt) this.cache.delete(alt);
    }
    if (this.cache.size >= CACHE_HOECHSTZAHL) {
      // Map haelt die Einfuegereihenfolge: der erste Schluessel ist der aelteste
      const aeltester = this.cache.keys().next().value;
      if (aeltester !== undefined) this.cache.delete(aeltester);
    }
    this.cache.delete(schluessel);
    this.cache.set(schluessel, { antwort, bisMs: jetzt + dauerMs });
  }
}

function waehleOnlineAntraege(dienste: readonly OnlineDienst[]): AntragswegLink[] {
  return sortiereUndBegrenze(
    dienste
      .filter((d) => d.isPublicDisplayAllowed !== false)
      .filter((d) => d.status === undefined || d.status === 'PRODUCTION')
      .map((d) => alsLink(d.title, d.uri))
      .filter((link): link is AntragswegLink => link !== undefined)
      .filter((link) => !KEIN_ANTRAG.test(link.titel)),
    MAX_ONLINE_ANTRAEGE,
  );
}

function waehleFormulare(formulare: readonly Formular[]): AntragswegLink[] {
  return sortiereUndBegrenze(
    formulare
      .map((f) => alsLink(f.name, f.uri))
      .filter((link): link is AntragswegLink => link !== undefined),
    MAX_FORMULARE,
  );
}

/** Doppelte Adressen raus, Antraege zuerst, dann nach Titel — deterministisch. */
function sortiereUndBegrenze(links: AntragswegLink[], hoechstens: number): AntragswegLink[] {
  const gesehen = new Set<string>();
  return links
    .filter((link) => !gesehen.has(link.url) && gesehen.add(link.url))
    .sort(
      (a, b) =>
        Number(IST_ANTRAG.test(b.titel)) - Number(IST_ANTRAG.test(a.titel)) ||
        a.titel.localeCompare(b.titel, 'de') ||
        a.url.localeCompare(b.url),
    )
    .slice(0, hoechstens);
}

type OrganisationMitLeistung = Organisation & { leistungId: string };

/**
 * Die oertlichste Stelle — aber nur, wenn sie eindeutig ist. Mehrere Stellen auf
 * derselben Ebene (Berlin: zwoelf Jugendaemter, Koeln: mehrere Wohngeldstellen)
 * haengen vom Bezirk ab, den wir nicht kennen. Eine davon zu zeigen hiesse raten;
 * dann gibt es keine Stelle, und die Karte zeigt „zustaendige Stelle finden“.
 */
function waehleStelle(
  organisationen: readonly OrganisationMitLeistung[],
): OrganisationMitLeistung | undefined {
  const sichtbar = organisationen.filter((o) => o.isPublicDisplayAllowed !== false);
  if (sichtbar.length === 0) return undefined;
  const ebene = Math.min(...sichtbar.map((o) => ebeneDerStelle(o.title)));
  const kandidaten = sichtbar.filter((o) => ebeneDerStelle(o.title) === ebene);
  return new Set(kandidaten.map((o) => o.id)).size === 1 ? kandidaten[0] : undefined;
}

function ebeneDerStelle(titel: string): number {
  if (LANDESEBENE.test(titel)) return 2;
  if (KREISEBENE.test(titel)) return 1;
  return 0;
}

function baueStelle(organisation: Organisation, detail: StelleDetail): ZustaendigeStelle {
  const stelle: ZustaendigeStelle = {
    name: alsText(detail.title) || alsText(organisation.title),
  };

  const anschriften = detail.location?.addresses ?? [];
  const anschrift =
    anschriften.find((a) => a.type === 'Hausanschrift' && a.street) ??
    anschriften.find((a) => a.street);
  if (anschrift) {
    const strasse = alsText([anschrift.street, anschrift.houseNumber].filter(Boolean).join(' '));
    const ort = alsText([anschrift.zip, anschrift.city].filter(Boolean).join(' '));
    stelle.anschrift = [strasse, ort].filter(Boolean).join(', ');
  }

  // Code 02 ist „Telefon Festnetz“ in der XZuFi-Codeliste; Fax (04) bleibt draussen
  const telefon = (detail.location?.communications ?? []).find(
    (k) => k.code === '02' || /^telefon/i.test(k.name ?? ''),
  );
  if (telefon && alsText(telefon.value)) stelle.telefon = alsText(telefon.value);

  // Behoerden-Websites sind oft nur `http` — dann faellt der Link weg, die Anschrift bleibt
  const website = detail.internetAddresses
    .map((adresse) => nurHttps(adresse.uri))
    .find((url) => url !== undefined);
  if (website) stelle.website = website;

  return stelle;
}

function alsLink(titel: string, uri: string): AntragswegLink | undefined {
  const url = nurHttps(uri);
  const text = alsText(titel);
  return url && text ? { titel: text, url } : undefined;
}

/** Nur `https`, ohne Zugangsdaten in der Adresse (SPEC.md 6.5.6). */
export function nurHttps(roh: string): string | undefined {
  try {
    const url = new URL(roh.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

const ENTITAETEN: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/**
 * PVOG-Texte sind teils HTML. Sie werden nie als HTML eingesetzt
 * (architektur.md 8.4), sondern hier zu reinem Text: Tags raus, Entitaeten
 * aufgeloest, Leerraum zusammengefasst.
 */
export function alsText(roh: string): string {
  return roh
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (ganz, name: string) => {
      if (name.startsWith('#')) {
        const code =
          name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      }
      return ENTITAETEN[name.toLowerCase()] ?? ganz;
    })
    .replace(/\s+/g, ' ')
    .trim();
}
