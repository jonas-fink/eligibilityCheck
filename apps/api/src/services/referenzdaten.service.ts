import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Ags, Mietstufe, ReferenzdatenPort } from '@eligibilitycheck/eligibility';

/**
 * Versorgung des ReferenzdatenPort (docs/architektur.md 8.3).
 *
 * `packages/eligibility` darf die Daten nicht selbst laden — es kennt kein
 * Dateisystem (3.2). Hier, in der Anwendungsschicht, ist das erlaubt: Die
 * Artefakte werden EINMAL beim Start in zwei Maps gelesen, danach ist jeder
 * Zugriff ein `Map.get()`.
 *
 * Geladen werden die mageren Artefakte aus `data/artefakte/`, nicht die
 * Quelldateien: Die tragen Namen, Kreis und Quellenangabe fuer die fachliche
 * Pruefbarkeit, aber nicht fuer den Rechenweg — 353 KB statt 1,8 MB.
 * Erzeugt und im CI verifiziert von `data/scripts/build-artefakte.py`.
 */

const HIER = dirname(fileURLToPath(import.meta.url));

/**
 * Vom Quellverzeichnis (`src/services/`) wie vom Build (`dist/services/`) sind es
 * dieselben vier Ebenen bis zum Repo-Wurzelverzeichnis.
 */
const ARTEFAKTE = join(HIER, '..', '..', '..', '..', 'data', 'artefakte');

export class ReferenzdatenFehlen extends Error {
  constructor(pfad: string) {
    super(
      `Referenzdaten-Artefakt fehlt: ${pfad}. Erzeugen mit: python3 data/scripts/build-artefakte.py`,
    );
    this.name = 'ReferenzdatenFehlen';
  }
}

function ladeJson<T>(datei: string): T {
  const pfad = join(ARTEFAKTE, datei);
  try {
    return JSON.parse(readFileSync(pfad, 'utf8')) as T;
  } catch {
    // Der Prozess startet lieber gar nicht, als jede Wohngeld-Pruefung still
    // auf `nicht_pruefbar` laufen zu lassen (docs/architektur.md 10.3).
    throw new ReferenzdatenFehlen(pfad);
  }
}

export function erstelleReferenzdaten(): ReferenzdatenPort {
  const agsZuMietstufe = new Map<Ags, Mietstufe>(
    Object.entries(ladeJson<Record<string, number>>('ags-mietstufe.json')).map(([ags, stufe]) => [
      ags,
      stufe as Mietstufe,
    ]),
  );
  const plzZuAgs = new Map<string, readonly Ags[]>(
    Object.entries(ladeJson<Record<string, string[]>>('plz-ags.json')),
  );

  return {
    agsFuerPlz: (plz) => plzZuAgs.get(plz) ?? [],
    mietstufeFuerAgs: (ags) => agsZuMietstufe.get(ags),
  };
}

/**
 * Gemeindeschluessel (AGS, 8 Stellen) → Regionalschluessel (ARS, 12 Stellen) fuer
 * die PVOG-Abfrage (docs/architektur.md 8.4, data/README.md). Kein Teil des
 * ReferenzdatenPort: Die Fachlogik braucht den ARS nie, nur der Antragsweg.
 * Fuer 7 Gemeinden fehlt er — dann `undefined` und der Rueckfallweg.
 */
export function erstelleArsZuordnung(): (ags: string) => string | undefined {
  const agsZuArs = new Map(Object.entries(ladeJson<Record<string, string>>('ags-ars.json')));
  return (ags) => agsZuArs.get(ags);
}

/** Kennzahlen fuer die Startmeldung — belegt, dass die Artefakte vollstaendig sind. */
export function referenzdatenKennzahlen(): { gemeinden: number; postleitzahlen: number } {
  return {
    gemeinden: Object.keys(ladeJson<Record<string, number>>('ags-mietstufe.json')).length,
    postleitzahlen: Object.keys(ladeJson<Record<string, string[]>>('plz-ags.json')).length,
  };
}
