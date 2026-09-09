import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Gemeinde, GemeindenResponse } from '@eligibilitycheck/shared';
import type { ReferenzdatenPort } from '@eligibilitycheck/eligibility';

/**
 * Gemeinden zu einer Postleitzahl — die Rueckfrage im Wizard
 * (docs/architektur.md 5.1, docs/module-specs/wohngeld.md 4.4).
 *
 * Die Namen stehen bewusst NICHT im Laufzeit-Artefakt: Sie tragen die fachliche
 * Pruefbarkeit, nicht den Rechenweg (architektur.md 8.3). Fuer diesen Endpunkt
 * werden sie deshalb aus der Quelldatei gelesen — und zwar beim ersten Aufruf,
 * nicht beim Start: Die meisten Pruefungen brauchen die Rueckfrage nie, und
 * 1,5 MB beim Hochfahren zu parsen waere Arbeit fuer den Ausnahmefall.
 */

const HIER = dirname(fileURLToPath(import.meta.url));
const DATA = join(HIER, '..', '..', '..', '..', 'data');

interface GemeindeEintrag {
  mietstufe: number;
  name: string;
  kreis: string;
  land: string;
}

export class GemeindenService {
  private eintraege: Map<string, GemeindeEintrag> | undefined;

  constructor(private readonly referenzdaten: ReferenzdatenPort) {}

  gemeindenFuerPlz(plz: string): GemeindenResponse {
    const kandidaten = this.referenzdaten.agsFuerPlz(plz);
    const gemeinden = kandidaten
      .map((ags) => this.zuGemeinde(ags))
      .filter((g): g is Gemeinde => g !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name, 'de'));

    const stufen = new Set(gemeinden.map((g) => g.mietstufe));
    return {
      plz,
      gemeinden,
      // Bei 97 Prozent der Postleitzahlen genuegt die PLZ allein
      mietstufeEindeutig: stufen.size <= 1,
    };
  }

  private zuGemeinde(ags: string): Gemeinde | undefined {
    const mietstufe = this.referenzdaten.mietstufeFuerAgs(ags);
    if (mietstufe === undefined) return undefined;
    const eintrag = this.lade().get(ags);
    return {
      ags,
      // Fehlt der Name, ist die Berechnung trotzdem moeglich — die Stufe kommt
      // aus dem Artefakt. Der Nutzer sieht dann den Schluessel.
      name: eintrag?.name ?? ags,
      kreis: eintrag?.kreis ?? '',
      land: eintrag?.land ?? '',
      mietstufe,
    };
  }

  private lade(): Map<string, GemeindeEintrag> {
    if (this.eintraege) return this.eintraege;
    const roh = JSON.parse(readFileSync(join(DATA, 'mietstufen-lookup.json'), 'utf8')) as {
      gemeinden: Record<string, GemeindeEintrag>;
    };
    this.eintraege = new Map(Object.entries(roh.gemeinden));
    return this.eintraege;
  }
}
