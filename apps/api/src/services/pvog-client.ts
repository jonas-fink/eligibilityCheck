import { z } from 'zod';
import type { OertlichesSystem } from '@eligibilitycheck/shared';

/**
 * Zugriff auf den Suchdienst des Portalverbunds (PVOG), docs/architektur.md 8.4.
 *
 * Hier stehen nur die drei Aufrufe und die Pruefung ihrer Antworten. Was davon
 * beim Nutzer ankommt (Auswahl, Reihenfolge, Zeitlimit, Zwischenspeicher),
 * entscheidet `antragsweg.service.ts`.
 *
 * Uebertragen werden ausschliesslich Leistungskennung (LeiKa), Regionalschluessel
 * und die IDs, die PVOG selbst geliefert hat — nie etwas vom Nutzer.
 */

export const PVOG_BASIS = 'https://pvog.fitko.net/suchdienst/api/';

/** Leistungskennungen, gemessen am 19.12.2026 (architektur.md 8.4). */
export const LEIKA: Record<OertlichesSystem, string> = {
  wohngeld: '99107023037000', // Wohngeld-Erstantrag
  wbs: '99107022012000',
  unterhaltsvorschuss: '99107021017000',
  grundsicherung: '99107009017000', // SGB XII
};

/** Warum eine Abfrage scheiterte — landet im Log, ohne System und Ort. */
export type PvogStoerungsgrund = 'zeitlimit' | 'netz' | 'http' | 'daten';

export class PvogStoerung extends Error {
  constructor(readonly grund: PvogStoerungsgrund) {
    super(`PVOG-Abfrage gescheitert: ${grund}`);
    this.name = 'PvogStoerung';
  }
}

/**
 * Fremde Daten werden nachsichtig geprueft: Unbekannte Felder stoeren nicht, aber
 * was wir verwenden, muss den richtigen Typ haben. Ein einzelner kaputter Eintrag
 * in einer Liste faellt weg, statt die ganze Antwort zu verwerfen; fehlt die
 * Liste, ist sie leer. Hat die Liste selbst den falschen Typ, scheitert die Antwort.
 */
function nurGueltige<T extends z.ZodType>(element: T) {
  return z
    .array(z.unknown())
    .default([])
    .transform((liste) =>
      liste.flatMap((eintrag) => {
        const ergebnis = element.safeParse(eintrag);
        return ergebnis.success ? [ergebnis.data] : [];
      }),
    );
}

/** v3/servicedescriptions/leikaid — findet die Leistungsbeschreibungen. */
const SuchergebnisSchema = z.object({
  content: nurGueltige(z.object({ id: z.string().min(1) })),
});

const OnlineDienstSchema = z.object({
  title: z.string(),
  uri: z.string(),
  isPublicDisplayAllowed: z.boolean().optional(),
  status: z.string().optional(),
});

const FormularSchema = z.object({ name: z.string(), uri: z.string() });

const OrganisationSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  isPublicDisplayAllowed: z.boolean().optional(),
});

/** v6/servicedescriptions/{id}/detail — Online-Dienste, Formulare, Stellen (nur ID und Titel). */
const LeistungDetailSchema = z.object({
  onlineServiceLinks: nurGueltige(OnlineDienstSchema),
  forms: nurGueltige(FormularSchema),
  organisations: nurGueltige(OrganisationSchema),
});

const AnschriftSchema = z.object({
  type: z.string().optional(),
  street: z.string().optional(),
  houseNumber: z.string().optional(),
  zip: z.string().optional(),
  city: z.string().optional(),
});

const KommunikationSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  value: z.string(),
});

/** v5/organisationunits/detail — Anschrift, Telefon, Website der Stelle. */
const StelleDetailSchema = z.object({
  title: z.string(),
  internetAddresses: nurGueltige(z.object({ uri: z.string() })),
  location: z
    .object({
      addresses: nurGueltige(AnschriftSchema),
      communications: nurGueltige(KommunikationSchema),
    })
    .optional(),
});

export type OnlineDienst = z.infer<typeof OnlineDienstSchema>;
export type Formular = z.infer<typeof FormularSchema>;
export type Organisation = z.infer<typeof OrganisationSchema>;
export type LeistungDetail = z.infer<typeof LeistungDetailSchema>;
export type StelleDetail = z.infer<typeof StelleDetailSchema>;

/** Nur so viel von `fetch`, wie wir brauchen — Tests reichen ein Fake herein. */
export type PvogAbruf = (url: string, init: RequestInit) => Promise<Response>;

export class PvogClient {
  constructor(
    private readonly abruf: PvogAbruf,
    private readonly basis: string = PVOG_BASIS,
  ) {}

  /** Liefert die IDs der Leistungsbeschreibungen zu Leistung und Ort. */
  async sucheLeistungen(
    system: OertlichesSystem,
    ars: string,
    signal: AbortSignal,
  ): Promise<string[]> {
    const ergebnis = await this.hole(
      'v3/servicedescriptions/leikaid',
      { leikaIds: LEIKA[system], ars },
      SuchergebnisSchema,
      signal,
    );
    return ergebnis.content.map((leistung) => leistung.id);
  }

  /** Details einer Leistung, mit dem ARS der Gemeinde — sonst fehlen die oertlichen Angaben. */
  ladeLeistung(leistungId: string, ars: string, signal: AbortSignal): Promise<LeistungDetail> {
    return this.hole(
      `v6/servicedescriptions/${encodeURIComponent(leistungId)}/detail`,
      { ars },
      LeistungDetailSchema,
      signal,
    );
  }

  ladeStelle(
    organisationId: string,
    ars: string,
    leistungId: string,
    signal: AbortSignal,
  ): Promise<StelleDetail> {
    return this.hole(
      'v5/organisationunits/detail',
      { q: organisationId, ars, lbId: leistungId },
      StelleDetailSchema,
      signal,
    );
  }

  private async hole<T extends z.ZodType>(
    pfad: string,
    parameter: Record<string, string>,
    schema: T,
    signal: AbortSignal,
  ): Promise<z.output<T>> {
    const url = new URL(pfad, this.basis);
    for (const [name, wert] of Object.entries(parameter)) url.searchParams.set(name, wert);

    let antwort: Response;
    try {
      antwort = await this.abruf(url.href, { signal, headers: { accept: 'application/json' } });
    } catch {
      // Die Meldung des Fehlers wird nicht weitergereicht: Sie kann die URL und
      // damit den Regionalschluessel enthalten.
      throw new PvogStoerung(signal.aborted ? 'zeitlimit' : 'netz');
    }
    if (!antwort.ok) throw new PvogStoerung('http');

    let roh: unknown;
    try {
      roh = await antwort.json();
    } catch {
      throw new PvogStoerung(signal.aborted ? 'zeitlimit' : 'daten');
    }
    const ergebnis = schema.safeParse(roh);
    if (!ergebnis.success) throw new PvogStoerung('daten');
    return ergebnis.data;
  }
}
