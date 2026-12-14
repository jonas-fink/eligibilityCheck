import {
  leiteHaushaltAb,
  zuBerechnendeSysteme,
  type EligibilityResult,
  type HaushaltEingabe,
  type ModuleCalculation,
  type NachrangigGrund,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { ladeKonstanten, type Unschaerfe } from './constants/index.js';
import { berechneSpanne, toResult } from './ergebnis.js';
import type { Modulausgabe, Regelmodul } from './modul.js';
import type { ReferenzdatenPort } from './ports/referenzdaten.js';
import { buergergeldModul } from './rules/buergergeld.rules.js';
import { wohngeldModul } from './rules/wohngeld.rules.js';

/**
 * Der Orchestrator (docs/orchestrator.md).
 *
 * Er ruft die registrierten Module, loest danach Vorrang und Ausschluss
 * zwischen ihnen auf und bildet erst dann die Report-Eintraege. Nur hier wird
 * `toResult` aufgerufen: Ein Rule-Modul darf die Vorrangfelder nie selbst
 * setzen (SPEC.md 6.3.1).
 *
 * Stand Modul 3: Die Anrechnungsregeln (orchestrator.md 6) fehlen noch — es gibt
 * kein Modul, das als Einkommen eines anderen zaehlt (Unterhaltsvorschuss).
 */
const MODULE: readonly Regelmodul[] = [wohngeldModul, buergergeldModul];

export interface PruefungsEingabe {
  readonly haushalt: HaushaltEingabe;
  /** SPEC.md 5.1 — steuert die Anzeige, nicht die Berechnung */
  readonly interessierendeSysteme: readonly SystemKey[];
  readonly systemSpecificAnswers?: Readonly<Record<string, unknown>>;
  readonly referenzdaten: ReferenzdatenPort;
  readonly rechtsstandVersion: string;
}

export function pruefe(eingabe: PruefungsEingabe): EligibilityResult[] {
  const konstanten = ladeKonstanten(eingabe.rechtsstandVersion);
  const haushalt = leiteHaushaltAb(eingabe.haushalt);

  // SPEC.md 5.1 — es wird die ganze Systemgruppe gerechnet, nicht nur das
  // Ausgewaehlte. Eine korrekte Wohngeld-Aussage ist ohne Kenntnis des
  // Neue-Grundsicherung-Anspruchs nicht moeglich.
  const zuRechnen = new Set(zuBerechnendeSysteme(eingabe.interessierendeSysteme));
  const module = MODULE.filter((modul) => zuRechnen.has(modul.system));

  const ausgaben: Ausgaben = {};
  for (const modul of module) {
    ausgaben[modul.system] = modul.berechne({
      haushalt,
      konstanten,
      referenzdaten: eingabe.referenzdaten,
      systemSpecificAnswers: eingabe.systemSpecificAnswers ?? {},
    });
  }

  // SPEC.md 6.5.2 Regel 3: Erreicht die Spanne eines groben Moduls die Null, ist
  // das Ergebnis Grenzbereich — und ein Grenzbereich schliesst nie ein anderes
  // System aus (orchestrator.md 3, 4.3). Deshalb VOR der Vorrangpruefung.
  for (const modul of module) {
    const ausgabe = ausgaben[modul.system]!;
    if (reichtSpanneBisNull(ausgabe.berechnung, modul.unschaerfe?.(konstanten))) {
      ausgaben[modul.system] = {
        ...ausgabe,
        berechnung: { ...ausgabe.berechnung, imGrenzbereich: true },
      };
    }
  }

  loeseVorrangAuf(ausgaben);

  return module.map((modul) =>
    toResult(modul, ausgaben[modul.system]!, konstanten.version, modul.unschaerfe?.(konstanten)),
  );
}

// ---------------------------------------------------------------------------
// Vorrang und Ausschluss (docs/orchestrator.md 3 bis 5)
// ---------------------------------------------------------------------------

export type Ausgaben = Partial<Record<SystemKey, Modulausgabe>>;

/**
 * orchestrator.md 4, Schritte 2 bis 3b. Die Reihenfolge ist signifikant: Erst
 * muss feststehen, ob die Neue Grundsicherung ueberhaupt greift (§ 6a BKGG),
 * danach kann der davon abhaengige Wohngeld-Ausschluss (§ 7 WoGG) angewendet
 * werden. Umgekehrt fiele Wohngeld weg, bevor geklaert ist, ob es die
 * Beduerftigkeit gerade vermeidet.
 */
export function loeseVorrangAuf(ausgaben: Ausgaben): void {
  wendeVermeidungspruefungAn(ausgaben);
  wendePrecedenceRulesAn(ausgaben);
  markiereUnklarenVorrang(ausgaben);
}

/**
 * orchestrator.md 3 — die einzige zulaessige Pruefung auf "hat tatsaechlich
 * Anspruch". Bewusst streng: `imGrenzbereich` macht daraus kein true, und ein
 * Betrag ohne erfuellte Voraussetzungen auch nicht (Review-Befund A6).
 */
export function istAnspruchsberechtigt(calc?: ModuleCalculation): boolean {
  return !!calc && calc.voraussetzungenErfuellt && calc.betragCent > 0 && !calc.imGrenzbereich;
}

/** Ein positiver Betrag, dessen Unschaerfe-Spanne bei 0 beginnt, ist keine sichere Aussage. */
export function reichtSpanneBisNull(calc: ModuleCalculation, unschaerfe?: Unschaerfe): boolean {
  return (
    !!unschaerfe && calc.betragCent > 0 && berechneSpanne(calc.betragCent, unschaerfe).vonCent === 0
  );
}

/**
 * orchestrator.md 4.2 — Nachrangigkeit statt Streichung. `voraussetzungenErfuellt`
 * bleibt unveraendert (Review-Befund C1); der Grund steht fuer den Nutzer in der
 * Begruendung, damit beim Uebergang zum Report nicht verloren geht, warum.
 */
export function alsNachrangig(
  ausgabe: Modulausgabe,
  durch: SystemKey[],
  grund: NachrangigGrund,
  textFuerNutzer: string,
): Modulausgabe {
  return {
    berechnung: {
      ...ausgabe.berechnung,
      betragCent: 0,
      nachrangigDurch: durch,
      nachrangigGrund: grund,
    },
    begruendung: {
      erfuellteKriterien: ausgabe.begruendung.erfuellteKriterien,
      nichtErfuellteKriterien: [...ausgabe.begruendung.nichtErfuellteKriterien, textFuerNutzer],
    },
  };
}

/**
 * orchestrator.md 4.1 — § 6a BKGG / § 12a SGB II: Kinderzuschlag und Wohngeld
 * haben Vorrang vor der Neuen Grundsicherung, wenn sie zusammen die
 * Hilfebeduerftigkeit vermeiden. Ein Szenarienvergleich ueber drei Systeme,
 * deshalb ein benannter Schritt und keine Zeile in der Regeltabelle.
 */
export function wendeVermeidungspruefungAn(ausgaben: Ausgaben): void {
  const ng = ausgaben.buergergeld;
  const kiz = ausgaben.kinderzuschlag;
  const wg = ausgaben.wohngeld;

  // Ohne Neue Grundsicherung gibt es nichts zu vermeiden; ebenso ohne KiZ und Wohngeld
  if (!ng || ng.berechnung.berechnungsart !== 'bedarfsdeckung') return;
  if (!kiz && !wg) return;
  // NG greift ohnehin nicht (auch: Luecke bereits geschlossen, orchestrator.md 4.1 v3)
  if (!istAnspruchsberechtigt(ng.berechnung)) return;
  // Grundlage zu unsicher fuer eine Verdraengung (orchestrator.md 4.3)
  if (ng.berechnung.imGrenzbereich) return;

  // Die zu schliessende Luecke ist der ungedeckte Bedarf, NICHT der Gesamtbedarf (Befund A1)
  const zuSchliessendeLueckeCent = ng.berechnung.bedarfslueckeCent ?? 0;

  const kizBerechtigt = istAnspruchsberechtigt(kiz?.berechnung);
  const wgBerechtigt = istAnspruchsberechtigt(wg?.berechnung);
  // Kindergeld steckt bereits in der Bedarfsluecke der NG und darf hier nicht
  // noch einmal auftauchen (orchestrator.md 4.1)
  const vermeidungspaketCent =
    (kizBerechtigt ? kiz!.berechnung.betragCent : 0) +
    (wgBerechtigt ? wg!.berechnung.betragCent : 0);

  /** Nur die tatsaechlich beteiligten Systeme werden im Report genannt. */
  const verdraengende: SystemKey[] = [
    ...(kizBerechtigt ? (['kinderzuschlag'] as const) : []),
    ...(wgBerechtigt ? (['wohngeld'] as const) : []),
  ];

  // Gleichstand: das Vermeidungspaket gewinnt (`>=`), dem Zweck des Gesetzes nach
  if (verdraengende.length > 0 && vermeidungspaketCent >= zuSchliessendeLueckeCent) {
    ausgaben.buergergeld = alsNachrangig(
      ng,
      verdraengende,
      'vermeidung',
      `${verdraengende.map((s) => ANZEIGENAME[s]).join(' und ')} ${verdraengende.length > 1 ? 'decken' : 'deckt'} deinen Bedarf ab. Deshalb brauchst du keine Neue Grundsicherung.`,
    );
  } else if (kiz) {
    // Luecke bleibt offen: NG greift, KiZ tritt zurueck
    ausgaben.kinderzuschlag = alsNachrangig(
      kiz,
      ['buergergeld'],
      'vermeidung',
      'Kinderzuschlag und Wohngeld reichen nicht, um deinen Bedarf zu decken. Deshalb greift die Neue Grundsicherung.',
    );
  }
}

const ANZEIGENAME: Partial<Record<SystemKey, string>> = {
  kinderzuschlag: 'Kinderzuschlag',
  wohngeld: 'Wohngeld',
};

/** orchestrator.md 5 — harte Ausschluesse, deklarativ */
export interface PrecedenceRule {
  readonly id: string;
  /** Gesetzesverweis */
  readonly beschreibung: string;
  readonly wennBerechtigt: SystemKey;
  readonly dannNachrangig: SystemKey;
  /** Klartext fuer den Report (SPEC.md 6.5.3) */
  readonly begruendungFuerNutzer: string;
}

export const PRECEDENCE_RULES: readonly PrecedenceRule[] = [
  {
    id: 'wohngeld-ausschluss-neue-grundsicherung',
    beschreibung: '§ 7 WoGG — Bezug der Neuen Grundsicherung schließt Wohngeld aus',
    wennBerechtigt: 'buergergeld',
    dannNachrangig: 'wohngeld',
    begruendungFuerNutzer:
      'Weil die Unterkunftskosten bereits in der Neuen Grundsicherung enthalten sind, ' +
      'gibt es daneben kein Wohngeld.',
  },
  {
    id: 'wohngeld-ausschluss-grundsicherung-sgb-xii',
    beschreibung:
      '§ 7 WoGG — Bezug von Grundsicherung im Alter/bei Erwerbsminderung schließt Wohngeld aus',
    wennBerechtigt: 'grundsicherung',
    dannNachrangig: 'wohngeld',
    begruendungFuerNutzer:
      'Weil die Unterkunftskosten bereits in der Grundsicherung enthalten sind, ' +
      'gibt es daneben kein Wohngeld.',
  },
];

/**
 * orchestrator.md 5.1 — kein System darf zugleich Gewinner und Verlierer sein.
 * Unter dieser Invariante ist das Ergebnis unabhaengig von der Reihenfolge der
 * Tabelle, weil `alsNachrangig` nur Verlierer veraendert.
 */
export function validierePrecedenceRules(regeln: readonly PrecedenceRule[]): void {
  const gewinner = new Set(regeln.map((r) => r.wennBerechtigt));
  for (const regel of regeln) {
    if (gewinner.has(regel.dannNachrangig)) {
      throw new Error(
        `Vorrangregel ${regel.id}: ${regel.dannNachrangig} ist zugleich Gewinner einer anderen Regel`,
      );
    }
  }
}
// Beim Laden des Moduls, nicht erst im Test (orchestrator.md 5.1, Punkt 2)
validierePrecedenceRules(PRECEDENCE_RULES);

export function wendePrecedenceRulesAn(
  ausgaben: Ausgaben,
  regeln: readonly PrecedenceRule[] = PRECEDENCE_RULES,
): void {
  for (const regel of regeln) {
    const verlierer = ausgaben[regel.dannNachrangig];
    if (istAnspruchsberechtigt(ausgaben[regel.wennBerechtigt]?.berechnung) && verlierer) {
      ausgaben[regel.dannNachrangig] = alsNachrangig(
        verlierer,
        [regel.wennBerechtigt],
        'ausschluss',
        regel.begruendungFuerNutzer,
      );
    }
  }
}

/**
 * orchestrator.md 4.3 — kein Ausschluss auf unsicherer Grundlage. Liegt der
 * Gewinner nur im Grenzbereich, bleiben beide Ergebnisse stehen, und der
 * Verlierer bekommt den Hinweis `vorrangUnklar`.
 */
export function markiereUnklarenVorrang(
  ausgaben: Ausgaben,
  regeln: readonly PrecedenceRule[] = PRECEDENCE_RULES,
): void {
  for (const regel of regeln) {
    const gewinner = ausgaben[regel.wennBerechtigt]?.berechnung;
    const verlierer = ausgaben[regel.dannNachrangig];
    if (!gewinner || !verlierer) continue;
    if (!istAnspruchsberechtigt(gewinner) && gewinner.imGrenzbereich) {
      ausgaben[regel.dannNachrangig] = {
        ...verlierer,
        berechnung: {
          ...verlierer.berechnung,
          vorrangUnklar: [...(verlierer.berechnung.vorrangUnklar ?? []), regel.wennBerechtigt],
        },
      };
    }
  }
}
