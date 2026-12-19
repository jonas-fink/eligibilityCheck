import {
  alterAmStichtag,
  leiteHaushaltAb,
  zuBerechnendeSysteme,
  type EligibilityResult,
  type Haushalt,
  type HaushaltEingabe,
  type Haushaltsmitglied,
  type ModuleCalculation,
  type NachrangigGrund,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { ladeKonstanten, type Konstanten, type Unschaerfe } from './constants/index.js';
import { berechneSpanne, toResult } from './ergebnis.js';
import type {
  BafoegAusschluss,
  ElterngeldWirkung,
  Modulausgabe,
  NeueGrundsicherungFuerUvg,
  Regelmodul,
  Sgb12ImHaushalt,
} from './modul.js';
import type { ReferenzdatenPort } from './ports/referenzdaten.js';
import { babModul } from './rules/bab.rules.js';
import { bafoegModul } from './rules/bafoeg.rules.js';
import { buergergeldModul } from './rules/buergergeld.rules.js';
import { elterngeldModul } from './rules/elterngeld.rules.js';
import { euroText, fuerPerson } from './rules/gemeinsam.js';
import { grundsicherungModul } from './rules/grundsicherung.rules.js';
import { kinderzuschlagModul, teileNettoAuf } from './rules/kinderzuschlag.rules.js';
import { unterhaltsvorschussModul } from './rules/unterhaltsvorschuss.rules.js';
import { wbsModul } from './rules/wbs.rules.js';
import { wohngeldModul } from './rules/wohngeld.rules.js';

/**
 * Der Orchestrator (docs/orchestrator.md).
 *
 * Er ruft die registrierten Module — Quellen einer Anrechnungsregel vor ihren Zielen
 * (orchestrator.md 6) —, loest danach Vorrang und Ausschluss zwischen ihnen auf und
 * bildet erst dann die Report-Eintraege. Nur hier wird `toResult` aufgerufen: Ein
 * Rule-Modul darf die Vorrangfelder nie selbst setzen (SPEC.md 6.3.1).
 *
 * Grundsicherung (SGB XII) steht VOR der Neuen Grundsicherung: Deren Rechnung braucht, wer im
 * Haushalt schon SGB XII bekommt (orchestrator.md 6.4).
 */
const MODULE: readonly Regelmodul[] = [
  wohngeldModul,
  grundsicherungModul,
  buergergeldModul,
  kinderzuschlagModul,
  unterhaltsvorschussModul,
  bafoegModul,
  babModul,
  elterngeldModul,
  wbsModul,
];

export interface PruefungsEingabe {
  readonly haushalt: HaushaltEingabe;
  /** SPEC.md 5.1 — steuert die Anzeige, nicht die Berechnung */
  readonly interessierendeSysteme: readonly SystemKey[];
  readonly systemSpecificAnswers?: Readonly<Record<string, unknown>>;
  readonly referenzdaten: ReferenzdatenPort;
  readonly rechtsstandVersion: string;
}

export function pruefe(eingabe: PruefungsEingabe): EligibilityResult[] {
  const { module, ausgaben, konstanten } = berechneAusgaben(eingabe);
  return module.map((modul) =>
    toResult(modul, ausgaben[modul.system]!, konstanten.version, modul.unschaerfe?.(konstanten)),
  );
}

/** Die Modulausgaben nach Anrechnung und Vorrang — `pruefe` ohne den Schritt zum Report. */
export function berechneAusgaben(eingabe: PruefungsEingabe): {
  module: readonly Regelmodul[];
  ausgaben: Ausgaben;
  konstanten: Konstanten;
} {
  const konstanten = ladeKonstanten(eingabe.rechtsstandVersion);
  const haushalt = leiteHaushaltAb(eingabe.haushalt);

  // SPEC.md 5.1 — es wird die ganze Systemgruppe gerechnet, nicht nur das
  // Ausgewaehlte. Eine korrekte Wohngeld-Aussage ist ohne Kenntnis des
  // Neue-Grundsicherung-Anspruchs nicht moeglich.
  const fuerReport = new Set(zuBerechnendeSysteme(eingabe.interessierendeSysteme));
  // BAföG steht in einer eigenen Gruppe, braucht aber den Unterhaltsvorschuss als Einkommen
  // (§ 1 Nr. 7 BAföG-EinkommensV). Dessen Gruppe rechnet dann mit, ohne im Report zu stehen.
  const zuRechnen = new Set(
    zuBerechnendeSysteme([
      ...eingabe.interessierendeSysteme,
      ...(fuerReport.has('bafoeg') ? (['unterhaltsvorschuss'] as const) : []),
    ]),
  );
  const gerechnet = MODULE.filter((modul) => zuRechnen.has(modul.system));
  const module = gerechnet.filter((modul) => fuerReport.has(modul.system));
  // Die BAB zuerst: Die Grundsicherung braucht ihren Ausschluss (§ 22 SGB XII), ohne dass die BAB
  // dort als Einkommen zaehlt (keine Anrechnungsregel, die die Reihenfolge erzwingt)
  const reihenfolge = ordneNachAnrechnung(
    [
      ...gerechnet.filter((m) => m.system === 'bab'),
      ...gerechnet.filter((m) => m.system !== 'bab'),
    ],
    ANRECHNUNGS_RULES,
  );

  /**
   * Ein Lauf ueber alle Module. `kizWegVerneint`: Der Weg ueber den Kinderzuschlag ist
   * schon im ersten Lauf (mit UVG) gescheitert; der zweite Lauf ohne UVG darf ihn nicht
   * neu oeffnen (§ 6a Abs. 3 Satz 4 BKGG, siehe unten).
   */
  const durchlauf = (
    neueGrundsicherungFuerUvg?: NeueGrundsicherungFuerUvg,
    kizWegVerneint = false,
  ): { ausgaben: Ausgaben; wahlrecht: boolean } => {
    const ausgaben: Ausgaben = {};
    for (const modul of reihenfolge) {
      const foerderungen = ausbildungsfoerderungen(ausgaben);
      const elterngeld = ANRECHNUNGS_RULES.some(
        (r) => r.quelle === 'elterngeld' && r.ziel === modul.system,
      )
        ? ausgaben.elterngeld?.elterngeldWirkung
        : undefined;
      const elterngeldBasis =
        elterngeld && zaehltElterngeld(elterngeld, haushalt) ? elterngeld.mitteCent : 0;
      /** Gerechnet wird mit dem, was mindestens sicher ist; vor Beginn der Ausbildung mit nichts */
      const basis: FoerderBetraege = Object.fromEntries(
        foerderungen.map((f) => [f.quelle, f.abBeginn ? 0 : f.mindestensCent]),
      );
      const rechneMit = (betraege: FoerderBetraege, elterngeldCent = elterngeldBasis) =>
        modul.berechne({
          // orchestrator.md 6 — Einkommen aus bereits gerechneten Quell-Leistungen
          haushalt: mitAnrechnung(
            elterngeld && elterngeldCent > 0
              ? waehrendElterngeld(haushalt, modul.system, elterngeld, elterngeldCent)
              : haushalt,
            modul.system,
            mitElterngeldBetrag(
              mitFoerderBetrag(ausgaben, modul.system, foerderungen, betraege),
              modul.system,
              elterngeldCent,
            ),
            ANRECHNUNGS_RULES,
          ),
          konstanten,
          referenzdaten: eingabe.referenzdaten,
          systemSpecificAnswers: eingabe.systemSpecificAnswers ?? {},
          ...(neueGrundsicherungFuerUvg ? { neueGrundsicherungFuerUvg } : {}),
          ...(modul.system === 'buergergeld' && ausgaben.grundsicherung
            ? { sgb12ImHaushalt: sgb12ImHaushalt(ausgaben.grundsicherung.berechnung, konstanten) }
            : {}),
          ...(foerderungen.length > 0
            ? {
                ausbildungsfoerderungImHaushalt: foerderungen.map((f) => ({
                  leistung: f.quelle,
                  personId: f.personId,
                  einkommenCent: zaehltAlsEinkommen(f.quelle, modul.system)
                    ? f.anrechenbarCent(modul.system, betraege[f.quelle] ?? 0)
                    : 0,
                  ausgeschlossen: f.ausschluss[modul.system] === 'ausgeschlossen',
                })),
              }
            : {}),
        });
      const ausgabe = rechneMit(basis);
      // Sofort, nicht erst nach der Schleife: Die NG muss erfahren, dass eine
      // Grundsicherung (SGB XII) unsicher ist
      let erklaert = markiereAusbildung(
        ausgabe,
        haushalt,
        ausgaben.grundsicherung?.berechnung,
        foerderungen,
      );
      const unscharfBisNull = (a: Modulausgabe) =>
        reichtSpanneBisNull(a.berechnung, modul.unschaerfe?.(konstanten));
      for (const f of foerderungen) {
        erklaert = erklaereFoerderung(
          erklaert,
          ausgabe,
          haushalt,
          f,
          foerderungen,
          (cent) => rechneMit({ ...basis, [f.quelle]: cent }),
          unscharfBisNull,
        );
      }
      ausgaben[modul.system] = elterngeld
        ? erklaereElterngeld(
            erklaert,
            ausgabe,
            haushalt,
            elterngeld,
            (cent) => rechneMit(basis, cent),
            unscharfBisNull,
          )
        : erklaert;
    }

    // SPEC.md 6.5.2 Regel 3: Erreicht die Spanne eines groben Moduls die Null, ist
    // das Ergebnis Grenzbereich — und ein Grenzbereich schliesst nie ein anderes
    // System aus (orchestrator.md 3, 4.3). Deshalb VOR der Vorrangpruefung.
    for (const modul of gerechnet) {
      const ausgabe = ausgaben[modul.system]!;
      if (reichtSpanneBisNull(ausgabe.berechnung, modul.unschaerfe?.(konstanten))) {
        ausgaben[modul.system] = {
          ...ausgabe,
          berechnung: { ...ausgabe.berechnung, imGrenzbereich: true },
        };
      }
    }

    // Der WBS rechnet Elterngeld nicht mit; wo es etwas aendern kann, steht das im Text
    const { wbs } = ausgaben;
    if (
      ausgaben.elterngeld?.elterngeldWirkung &&
      (wbs?.berechnung.voraussetzungenErfuellt || wbs?.berechnung.imGrenzbereich)
    ) {
      ausgaben.wbs = ergaenze(
        wbs,
        'Elterngeld haben wir hier nicht dazugerechnet. Es kann aber als Einkommen zählen. Dann kann der Anspruch wegfallen.',
      );
    }

    markiereKinderzuschlagNebenSgb12(ausgaben, haushalt);
    const wahlrecht = loeseVorrangAuf(ausgaben, kizWegVerneint);
    return { ausgaben, wahlrecht };
  };

  const erster = durchlauf();
  // orchestrator.md 6.2 — § 1 Abs. 1a UVG: Haengt der Zugang eines Kindes ab 12 am
  // NG-Bezug, entscheidet das Ergebnis des ersten Laufs. Hoechstens zwei weitere Laeufe,
  // keine Iteration: Die UVG-Entscheidung ist monoton (wer mit UVG hilfebeduerftig ist,
  // ist es ohne erst recht), und die HOEHE des UVG haengt an keiner anderen Leistung.
  if (!erster.ausgaben.unterhaltsvorschuss?.zugangHaengtAnNeuerGrundsicherung) {
    return { module, ausgaben: erster.ausgaben, konstanten };
  }

  if (erster.wahlrecht) {
    /*
     * § 6a Abs. 1a BKGG (offene-rechtsfragen-recherche-2026-12.md Q2): Der erste Lauf IST
     * der Weg ueber den Kinderzuschlag. Auf ihm bezieht niemand Neue Grundsicherung
     * (Abs. 1a Nr. 3), also hat das Kind nach § 1 Abs. 1a Satz 1 Nr. 1 Alt. 1 UVG Zugang —
     * und muss den UVG sogar beantragen (§ 6a Abs. 3 Satz 4 BKGG). Der Lauf mit 'keinAnspruch'
     * rechnet dieselben Betraege wie der erste, nur mit bestaetigtem UVG.
     * Die Alternative: Neue Grundsicherung OHNE den UVG dieser Kinder. Aus dem Lauf ohne
     * UVG zaehlt nur ihr Betrag; KiZ, Wohngeld und UVG dieses Laufs entfallen auf dem Weg.
     */
    const kizWeg = durchlauf('keinAnspruch').ausgaben;
    const ngWeg = durchlauf('anspruch', true).ausgaben.buergergeld;
    return { module, ausgaben: alsWahlrechtMitUvg(kizWeg, ngWeg), konstanten };
  }

  const ng = neueGrundsicherungFuerUvg(erster.ausgaben.buergergeld?.berechnung);
  /*
   * Greift die NG (Fall c der Recherche Q2), rechnet der zweite Lauf ohne UVG. Dort darf
   * die Vermeidungspruefung NICHT neu entscheiden: Der KiZ-Weg wurde mit UVG geprueft und
   * verneint; einen KiZ ohne den moeglichen UVG gibt es nicht (§ 6a Abs. 3 Satz 4 BKGG).
   * Ohne UVG steigt die NG-Luecke um den vollen UVG, der KiZ nur um 45 % davon — dass der
   * zweite Lauf den KiZ-Weg "oeffnet", ist selten, waere aber ein Widerspruch.
   */
  const ausgaben = durchlauf(ng, ng === 'anspruch').ausgaben;
  return { module, ausgaben, konstanten };
}

// ---------------------------------------------------------------------------
// Leistung als Einkommen einer anderen Leistung (docs/orchestrator.md 6)
// ---------------------------------------------------------------------------

/** orchestrator.md 6 — eine Kante im Anrechnungsgraphen */
export interface EinkommensanrechnungsRule {
  readonly id: string;
  /** Leistung, die als Einkommen zaehlt; ihre `teilbetraege` je `personId` */
  readonly quelle: SystemKey;
  /** Leistung, deren Berechnung sie beeinflusst */
  readonly ziel: SystemKey;
  /**
   * 1.0 = volle Anrechnung. Einen Prozentsatz, den das Zielmodul selbst anwendet (KiZ:
   * 45 % des Kindeseinkommens), traegt die Regel NICHT noch einmal (Recherche F6 b).
   */
  readonly anteil: number;
  /** Gesetzesverweis */
  readonly beschreibung: string;
}

/**
 * Der Betrag wird als Einkommen der Person (`personId`) uebergeben, nicht des Haushalts:
 * KiZ und NG rechnen je Kind, Wohngeld je Mitglied (§ 16 WoGG). Er landet beim Kind auf
 * `einkommen.arten.sonstigeCent` und im Brutto und Netto — so sehen ihn alle drei Module
 * ohne eigene Schnittstelle: als volle Einnahme ohne Erwerbsfreibetrag (§ 11b SGB II,
 * § 17 Nr. 4 WoGG), beim KiZ als anderes Einkommen des Kindes (§ 6a Abs. 3 BKGG).
 */
export const ANRECHNUNGS_RULES: readonly EinkommensanrechnungsRule[] = [
  {
    id: 'uvg-als-einkommen-wohngeld',
    quelle: 'unterhaltsvorschuss',
    ziel: 'wohngeld',
    anteil: 1,
    beschreibung:
      '§ 14 Abs. 2 Nr. 21 WoGG (ab 2027 Nr. 15 n.F.) — Einkommen des Kindes, § 16-Abzugssatz des Kindes',
  },
  {
    id: 'uvg-als-einkommen-kinderzuschlag',
    quelle: 'unterhaltsvorschuss',
    ziel: 'kinderzuschlag',
    anteil: 1,
    beschreibung:
      '§ 6a Abs. 3 Satz 1 BKGG, DA-KiZ C.2.2.1 — Einkommen des Kindes; die 45 % rechnet das KiZ-Modul',
  },
  {
    id: 'uvg-als-einkommen-neue-grundsicherung',
    quelle: 'unterhaltsvorschuss',
    ziel: 'buergergeld',
    anteil: 1,
    beschreibung: '§ 11 Abs. 1 SGB II, FW Rz. 11.44 — Einkommen des Kindes, ohne Absetzbetraege',
  },
  {
    id: 'uvg-als-einkommen-grundsicherung',
    quelle: 'unterhaltsvorschuss',
    ziel: 'grundsicherung',
    anteil: 1,
    beschreibung:
      '§ 82 Abs. 1 SGB XII — Einkommen des Kindes; wirkt nur ueber den Kindergeld-Ueberschuss',
  },
  {
    id: 'uvg-als-einkommen-bafoeg',
    quelle: 'unterhaltsvorschuss',
    ziel: 'bafoeg',
    anteil: 1,
    beschreibung:
      '§ 21 Abs. 3 Nr. 4 BAföG, § 1 Nr. 7 BAföG-EinkommensV — Einkommen der auszubildenden Person; Freibetrag rechnet das BAföG-Modul',
  },
  // BAföG immer ohne § 14b (§ 14b Abs. 2 BAföG); Grundlage der Anteile: `mitBafoegBetrag`
  {
    id: 'bafoeg-als-einkommen-wohngeld',
    quelle: 'bafoeg',
    ziel: 'wohngeld',
    anteil: 0.5,
    beschreibung:
      '§ 14 Abs. 2 Nr. 27 Buchst. a WoGG — die Haelfte des Zuschusses, nichts vom Darlehen',
  },
  {
    id: 'bafoeg-als-einkommen-neue-grundsicherung',
    quelle: 'bafoeg',
    ziel: 'buergergeld',
    anteil: 1,
    beschreibung:
      '§ 11a Abs. 3 Satz 2 Nr. 3 SGB II — voll, mit Darlehen; die 100 Euro nach § 11b Abs. 2b rechnet das NG-Modul',
  },
  {
    id: 'bafoeg-als-einkommen-kinderzuschlag',
    quelle: 'bafoeg',
    ziel: 'kinderzuschlag',
    anteil: 1,
    beschreibung:
      '§ 6a Abs. 3 Satz 1, Abs. 5 Satz 1 BKGG i.V.m. §§ 11 bis 11b SGB II — Einkommen des Kindes oder des Elternteils',
  },
  {
    id: 'bafoeg-als-einkommen-grundsicherung',
    quelle: 'bafoeg',
    ziel: 'grundsicherung',
    anteil: 1,
    beschreibung:
      '§ 82 Abs. 1 SGB XII — in der Liste der Ausnahmen fehlt BAföG; § 83 Abs. 1 (anderer Zweck) nur als Hinweis',
  },
  // BAB: Grundlage der Anteile ist `mitFoerderBetrag` (bab.md 6). Kein Kinderzuschlag (BAB setzt
  // Wohnen ausserhalb voraus, bab.md 6.4), keine Grundsicherung (dort nur § 22 SGB XII, 6.3).
  {
    id: 'bab-als-einkommen-wohngeld',
    quelle: 'bab',
    ziel: 'wohngeld',
    anteil: 0.5,
    beschreibung:
      '§ 14 Abs. 2 Nr. 27 Buchst. d WoGG — die Haelfte der als Zuschuss erbrachten Berufsausbildungsbeihilfe',
  },
  {
    id: 'bab-als-einkommen-neue-grundsicherung',
    quelle: 'bab',
    ziel: 'buergergeld',
    anteil: 1,
    beschreibung:
      '§ 11a Abs. 3 Satz 2 Nr. 4 SGB II — voll, ohne den Bedarf nach § 64 Abs. 3 Satz 1 SGB III (Kinderbetreuung)',
  },
  // Anrechenbar ist nur der Teil ueber dem Freibetrag nach § 10 BEEG: `mitElterngeldBetrag`
  {
    id: 'elterngeld-als-einkommen-wohngeld',
    quelle: 'elterngeld',
    ziel: 'wohngeld',
    anteil: 1,
    beschreibung:
      '§ 14 Abs. 2 Nr. 6 WoGG i.V.m. § 32b Abs. 1 Satz 1 Nr. 1 Buchst. j EStG; frei nach § 10 Abs. 1, 3, 4 BEEG',
  },
  {
    id: 'elterngeld-als-einkommen-neue-grundsicherung',
    quelle: 'elterngeld',
    ziel: 'buergergeld',
    anteil: 1,
    beschreibung:
      '§ 11 Abs. 1 Satz 1 SGB II; frei nach § 10 Abs. 5 BEEG, die 30 Euro nach § 6 Abs. 1 Nr. 1 GrusiGV rechnet das NG-Modul',
  },
  {
    id: 'elterngeld-als-einkommen-kinderzuschlag',
    quelle: 'elterngeld',
    ziel: 'kinderzuschlag',
    anteil: 1,
    beschreibung:
      '§ 6a Abs. 5 Satz 1, Abs. 6 Satz 4 BKGG — anderes Einkommen der Eltern; frei nach § 10 Abs. 5 BEEG, beim Mindesteinkommen nicht (DA-KiZ C.1 Abs. 2)',
  },
  {
    id: 'elterngeld-als-einkommen-grundsicherung',
    quelle: 'elterngeld',
    ziel: 'grundsicherung',
    anteil: 1,
    beschreibung: '§ 82 Abs. 1 SGB XII; frei nach § 10 Abs. 5 BEEG, keine 30 Euro Pauschale',
  },
  {
    id: 'elterngeld-als-einkommen-unterhaltsvorschuss',
    quelle: 'elterngeld',
    ziel: 'unterhaltsvorschuss',
    anteil: 1,
    beschreibung:
      '§ 1 Abs. 1a Satz 1 Nr. 2 UVG i.V.m. § 11 Abs. 1 Satz 1 SGB II — nur fuer die 600 Euro ab 12; was nach § 10 Abs. 5 BEEG frei ist, ist kein Einkommen im Sinne des SGB II',
  },
  {
    id: 'elterngeld-als-einkommen-bafoeg',
    quelle: 'elterngeld',
    ziel: 'bafoeg',
    anteil: 1,
    beschreibung:
      '§ 21 Abs. 3 Satz 1 Nr. 4 BAföG, § 1 Nr. 2 Buchst. f BAföG-EinkommensV — der Teil ueber § 10 Abs. 1, 3, 4 BEEG (BAföG fehlt in Abs. 5); Freibetraege rechnet das BAföG-Modul',
  },
];

/**
 * orchestrator.md 6 — topologische Ordnung der Module: Quellen vor Zielen, sonst die
 * Reihenfolge von `module`. Ein Zyklus wirft — beim Laden geprueft, nicht approximiert.
 * Kanten zu Modulen ausserhalb von `module` zaehlen fuer den Zyklus mit.
 */
export function ordneNachAnrechnung<T extends { readonly system: SystemKey }>(
  module: readonly T[],
  regeln: readonly EinkommensanrechnungsRule[],
): T[] {
  validiereAnrechnungsRules(regeln);
  const geordnet: T[] = [];
  const offen = [...module];
  while (offen.length > 0) {
    const index = offen.findIndex(
      (kandidat) =>
        !regeln.some((r) => r.ziel === kandidat.system && offen.some((o) => o.system === r.quelle)),
    );
    geordnet.push(offen.splice(index, 1)[0]!);
  }
  return geordnet;
}

/** Analog zu validierePrecedenceRules(): ein Zyklus ist ein Startup-Fehler (orchestrator.md 6). */
export function validiereAnrechnungsRules(regeln: readonly EinkommensanrechnungsRule[]): void {
  const besucht = new Set<SystemKey>();
  const aufPfad = new Set<SystemKey>();
  const besuche = (system: SystemKey, pfad: readonly SystemKey[]): void => {
    if (aufPfad.has(system)) {
      throw new Error(
        `Anrechnungsregeln enthalten einen Zyklus: ${[...pfad, system].join(' -> ')}`,
      );
    }
    if (besucht.has(system)) return;
    aufPfad.add(system);
    for (const regel of regeln.filter((r) => r.quelle === system)) {
      besuche(regel.ziel, [...pfad, system]);
    }
    aufPfad.delete(system);
    besucht.add(system);
  };
  for (const regel of regeln) besuche(regel.quelle, []);
}
// Beim Laden des Moduls, nicht erst im Test
validiereAnrechnungsRules(ANRECHNUNGS_RULES);

/** Der Haushalt, wie ihn das Zielmodul sieht: Quell-Leistungen beim jeweiligen Mitglied. */
export function mitAnrechnung(
  haushalt: Haushalt,
  ziel: SystemKey,
  ausgaben: Ausgaben,
  regeln: readonly EinkommensanrechnungsRule[] = ANRECHNUNGS_RULES,
): Haushalt {
  const zusaetzlich = new Map<string, number>();
  for (const regel of regeln.filter((r) => r.ziel === ziel)) {
    for (const teil of ausgaben[regel.quelle]?.berechnung.teilbetraege ?? []) {
      const cent = Math.round(teil.betragCent * regel.anteil);
      zusaetzlich.set(teil.personId, (zusaetzlich.get(teil.personId) ?? 0) + cent);
    }
  }
  if ([...zusaetzlich.values()].every((cent) => cent === 0)) return haushalt;
  return leiteHaushaltAb({
    ...haushalt,
    mitglieder: haushalt.mitglieder.map((m) => {
      const cent = zusaetzlich.get(m.id) ?? 0;
      if (cent === 0) return m;
      const e = m.einkommen;
      return {
        ...m,
        einkommen: {
          bruttoMonatlichCent: e.bruttoMonatlichCent + cent,
          nettoMonatlichCent: e.nettoMonatlichCent + cent,
          arten: { ...e.arten, sonstigeCent: e.arten.sonstigeCent + cent },
        },
      };
    }),
  });
}

/**
 * BAföG und Berufsausbildungsbeihilfe — beide wirken gleich auf die anderen Leistungen
 * (orchestrator.md 5.3, 6.5), nur der anrechenbare Teil unterscheidet sich.
 */
type Foerderquelle = 'bafoeg' | 'bab';
type FoerderBetraege = Partial<Record<Foerderquelle, number>>;

interface Ausbildungsfoerderung {
  readonly quelle: Foerderquelle;
  readonly personId: string;
  readonly abBeginn: boolean;
  /** BAföG ohne § 14b, BAB ganz */
  readonly mindestensCent: number;
  readonly hoechstensCent: number;
  readonly ausschluss: Partial<Record<SystemKey, BafoegAusschluss>>;
  /** Was von `cent` bei `ziel` vor dem Anteil der Regel als Einkommen zaehlt */
  anrechenbarCent(ziel: SystemKey, cent: number): number;
}

function ausbildungsfoerderungen(ausgaben: Ausgaben): Ausbildungsfoerderung[] {
  const bafoeg = ausgaben.bafoeg?.bafoegWirkung;
  const bab = ausgaben.bab?.babWirkung;
  return [
    ...(bafoeg
      ? [
          {
            ...bafoeg,
            quelle: 'bafoeg' as const,
            // § 14 Abs. 2 Nr. 27 Buchst. a WoGG — beim Wohngeld nur der Zuschuss
            anrechenbarCent: (ziel: SystemKey, cent: number) =>
              ziel === 'wohngeld' ? cent * bafoeg.zuschussanteil : cent,
          },
        ]
      : []),
    ...(bab
      ? [
          {
            ...bab,
            quelle: 'bab' as const,
            // § 11a Abs. 3 Satz 2 Nr. 4 SGB II — ohne den Bedarf nach § 64 Abs. 3 Satz 1 SGB III
            anrechenbarCent: (ziel: SystemKey, cent: number) =>
              ziel === 'buergergeld' ? Math.max(0, cent - bab.kinderbetreuungCent) : cent,
          },
        ]
      : []),
  ];
}

const zaehltAlsEinkommen = (quelle: Foerderquelle, ziel: SystemKey) =>
  ANRECHNUNGS_RULES.some((r) => r.quelle === quelle && r.ziel === ziel);

/**
 * Die Regeln rechnen mit `teilbetraege`. Bei BAföG und BAB steht dort, was ausgezahlt wird;
 * anrechenbar ist oft weniger (`anrechenbarCent`).
 */
function mitFoerderBetrag(
  ausgaben: Ausgaben,
  ziel: SystemKey,
  foerderungen: readonly Ausbildungsfoerderung[],
  betraege: FoerderBetraege,
): Ausgaben {
  let ergebnis = ausgaben;
  for (const f of foerderungen) {
    const quelle = ausgaben[f.quelle]!;
    const betragCent = f.anrechenbarCent(ziel, betraege[f.quelle] ?? 0);
    const teilbetraege = [{ personId: f.personId, betragCent }];
    ergebnis = {
      ...ergebnis,
      [f.quelle]: { ...quelle, berechnung: { ...quelle.berechnung, teilbetraege } },
    };
  }
  return ergebnis;
}

/**
 * orchestrator.md 6.5 — sagt bei jeder anderen Leistung, was BAföG oder BAB dort aendert. Gerechnet
 * ist sie mit dem Betrag, der mindestens sicher ist (oft 0). Ist mehr moeglich, rechnet `rechneMit`
 * das Hoechste nach: Kippt die Aussage, wird sie ein Grenzbereich, sonst steht dort der Hinweis.
 * ponytail: nur die beiden Enden; dazwischen koennte ein KiZ ueber dem Mindesteinkommen liegen.
 */
function erklaereFoerderung(
  ausgabe: Modulausgabe,
  roh: Modulausgabe,
  haushalt: Haushalt,
  f: Ausbildungsfoerderung,
  alle: readonly Ausbildungsfoerderung[],
  rechneMit: (cent: number) => Modulausgabe,
  unscharfBisNull: (a: Modulausgabe) => boolean,
): Modulausgabe {
  const { system } = roh.berechnung;
  const regel = ANRECHNUNGS_RULES.find((r) => r.quelle === f.quelle && r.ziel === system);
  if (!regel || (system === 'wohngeld' && istWohngeldAusgeschlossen(haushalt, alle))) {
    return ausgabe;
  }
  const person = haushalt.mitglieder.find((m) => m.id === f.personId)!;
  const bab = f.quelle === 'bab';
  const name = bab ? 'Berufsausbildungsbeihilfe' : 'BAföG';
  const deins = person.istHauptantragsteller
    ? bab
      ? 'Deine Berufsausbildungsbeihilfe'
      : 'Dein BAföG'
    : person.istKind
      ? `${bab ? 'Die' : 'Das'} ${name} deines Kindes`
      : `${bab ? 'Die' : 'Das'} ${name} deiner Partnerin oder deines Partners`;
  const gleich = (a: Modulausgabe, b: Modulausgabe) =>
    JSON.stringify(a.berechnung) === JSON.stringify(b.berechnung);
  const istOffen = (a: Modulausgabe) => a.berechnung.betragCent > 0 || a.berechnung.imGrenzbereich;
  const { mindestensCent, hoechstensCent } = f;

  if (f.abBeginn) {
    if (!istOffen(roh)) return ausgabe;
    return ergaenze(
      ausgabe,
      `Dieses Ergebnis gilt nur, bis die Ausbildung beginnt. Danach zählt ${name} hier als Einkommen. Der Betrag kann sich dann ändern oder ganz wegfallen.`,
    );
  }

  let ergebnis = ausgabe;
  if (mindestensCent > 0 && !gleich(roh, rechneMit(0))) {
    const eingerechnet = Math.round(regel.anteil * f.anrechenbarCent(system, mindestensCent));
    const zusatz = bab
      ? {
          wohngeld: ' Es zählt nur die Hälfte (§ 14 WoGG).',
          buergergeld:
            eingerechnet < mindestensCent
              ? ' Der Zuschlag für die Kinderbetreuung zählt nicht (§ 11a SGB II).'
              : undefined,
        }[system as string]
      : {
          wohngeld: ' Es zählt nur die Hälfte von dem, was geschenkt ist (§ 14 WoGG).',
          grundsicherung:
            ' Einen Teil davon kann das Amt frei lassen, wenn er nur für die Ausbildung gedacht ist (§ 83 SGB XII).',
        }[system as string];
    const text = `${deins} ist hier mit ${euroText(eingerechnet)} im Monat als Einkommen eingerechnet, bevor Freibeträge abgehen.${zusatz ?? ''}`;
    ergebnis = istOffen(ausgabe)
      ? ergaenze(ergebnis, text)
      : {
          ...ergebnis,
          begruendung: {
            ...ergebnis.begruendung,
            nichtErfuellteKriterien: [...ergebnis.begruendung.nichtErfuellteKriterien, text],
          },
        };
  }
  if (hoechstensCent <= mindestensCent) return ergebnis;

  const mehr = rechneMit(hoechstensCent);
  if (gleich(roh, mehr) || !(istOffen(roh) || istOffen(mehr))) return ergebnis;
  const hoechstes = `${bab ? 'Bei der höchsten möglichen' : 'Beim höchsten möglichen'} ${name} (${euroText(hoechstensCent)} im Monat)`;
  const text =
    `${deins} zählt hier als Einkommen. Wie viel es wird, steht noch nicht fest. ` +
    (mindestensCent > 0
      ? 'Gerechnet haben wir mit dem, was es mindestens gibt. '
      : 'In diesem Ergebnis ist es noch nicht eingerechnet. ') +
    (mehr.berechnung.betragCent > 0
      ? `${hoechstes} wären es hier etwa ${euroText(Math.round(mehr.berechnung.betragCent / 100) * 100)}.`
      : `${hoechstes} gäbe es hier nichts mehr.`);
  const sicher = (a: Modulausgabe) => istAnspruchsberechtigt(a.berechnung) && !unscharfBisNull(a);
  return sicher(roh) === sicher(mehr) ? ergaenze(ergebnis, text) : alsGrenzbereich(ergebnis, text);
}

// --- Elterngeld (orchestrator.md 6.6) ------------------------------------------

/**
 * So nah muessen der eingetragene Lohn und der Lohn waehrend des Elterngelds beieinander liegen, um
 * als derselbe zu gelten. Produktannahme, kein Gesetzeswert.
 */
const LOHN_GLEICH_BIS_CENT = 5000;

/**
 * Eingerechnet wird Elterngeld nur, wenn es feststeht UND klar ist, welcher Lohn daneben bleibt:
 * keiner (dann ersetzt es das eingetragene Einkommen aus Arbeit, auch wenn dort schon das
 * Elterngeld selbst steht) oder genau der eingetragene. Sonst laege der Lohn von vor der Geburt
 * neben dem Elterngeld, das ihn ersetzt.
 */
function zaehltElterngeld(e: ElterngeldWirkung, haushalt: Haushalt): boolean {
  if (!e.sicher || e.lohnNettoCent === undefined) return false;
  if (e.lohnNettoCent === 0) return true;
  const person = haushalt.mitglieder.find((m) => m.id === e.personId)!;
  const eingetragen = teileNettoAuf(person.einkommen).erwerbCent;
  return Math.abs(eingetragen - e.lohnNettoCent) <= LOHN_GLEICH_BIS_CENT;
}

/** § 10 BEEG — was vom Elterngeld bei dieser Leistung frei bleibt */
const elterngeldFreiCent = (e: ElterngeldWirkung, ziel: SystemKey, betragCent: number) =>
  Math.min(betragCent, ziel === 'wohngeld' || ziel === 'bafoeg' ? e.freiCent : e.freiNachAbs5Cent);

/**
 * Wie `mitBafoegBetrag`: Als `teilbetraege` steht nur da, was bei `ziel` als Einkommen zaehlt.
 * 0 heisst: ohne Elterngeld, der Haushalt bleibt, wie er eingetragen ist.
 */
function mitElterngeldBetrag(ausgaben: Ausgaben, ziel: SystemKey, betragCent: number): Ausgaben {
  const { elterngeld } = ausgaben;
  const e = elterngeld?.elterngeldWirkung;
  if (!elterngeld || !e || betragCent === 0) return ausgaben;
  const anrechenbarCent = betragCent - elterngeldFreiCent(e, ziel, betragCent);
  const teilbetraege = [{ personId: e.personId, betragCent: anrechenbarCent }];
  return {
    ...ausgaben,
    elterngeld: { ...elterngeld, berechnung: { ...elterngeld.berechnung, teilbetraege } },
  };
}

/**
 * Der Haushalt in den Monaten mit Elterngeld: mit dem Lohn, der dann noch da ist.
 * ponytail: Bei weniger Stunden schrumpft das Brutto im selben Verhaeltnis wie das Netto. Das
 * entscheidet nur, ob ein Ergebnis kippen kann, und wie hoch BAföG hoechstens wird.
 */
function waehrendElterngeld(
  haushalt: Haushalt,
  ziel: SystemKey,
  e: ElterngeldWirkung,
  betragCent: number,
): Haushalt {
  return leiteHaushaltAb({
    ...haushalt,
    mitglieder: haushalt.mitglieder.map((m) => {
      if (m.id !== e.personId) return m;
      const { arten, bruttoMonatlichCent, nettoMonatlichCent } = m.einkommen;
      const altNetto = teileNettoAuf(m.einkommen).erwerbCent;
      const bleibt =
        e.lohnNettoCent === undefined ||
        (e.lohnNettoCent > 0 && Math.abs(altNetto - e.lohnNettoCent) <= LOHN_GLEICH_BIS_CENT);
      const netto = bleibt ? altNetto : e.lohnNettoCent!;
      const brutto = bleibt
        ? arten.erwerbstaetigkeitCent
        : altNetto > 0
          ? Math.round((arten.erwerbstaetigkeitCent * netto) / altNetto)
          : netto;
      // DA-KiZ C.1 Abs. 2 — beim Mindesteinkommen (Brutto) zaehlt auch der freie Teil
      const freiImBrutto = ziel === 'kinderzuschlag' ? elterngeldFreiCent(e, ziel, betragCent) : 0;
      const ohneLohn = netto === 0;
      return {
        ...m,
        // § 16 WoGG — ohne Lohn gehen weder Steuern noch Beitraege ab
        ...(ohneLohn &&
        ziel === 'wohngeld' &&
        ['angestellt', 'ausbildung'].includes(m.erwerbsstatusPrimaer)
          ? { erwerbsstatusPrimaer: 'elternzeit' as const, isEmployed: false }
          : {}),
        ...(ohneLohn && m.sonderzahlungenJahrCent ? { sonderzahlungenJahrCent: 0 } : {}),
        einkommen: {
          bruttoMonatlichCent:
            bruttoMonatlichCent - arten.erwerbstaetigkeitCent + brutto + freiImBrutto,
          nettoMonatlichCent: nettoMonatlichCent - altNetto + netto,
          arten: { ...arten, erwerbstaetigkeitCent: brutto },
        },
      };
    }),
  });
}

/**
 * orchestrator.md 6.6 — sagt bei jedem Ziel, wie Elterngeld dort zaehlt. Eingerechnet ist
 * die Mitte der Spanne oder nichts (`zaehltElterngeld`). Kommt an einem anderen moeglichen Betrag
 * ein anderer Status heraus, wird das Ergebnis ein Grenzbereich.
 */
function erklaereElterngeld(
  ausgabe: Modulausgabe,
  roh: Modulausgabe,
  haushalt: Haushalt,
  e: ElterngeldWirkung,
  rechneMit: (elterngeldCent: number) => Modulausgabe,
  unscharfBisNull: (a: Modulausgabe) => boolean,
): Modulausgabe {
  if (roh.berechnung.datenluecken.length > 0) return ausgabe;
  const { system } = roh.berechnung;
  const haengtAnNg = (a: Modulausgabe) => a.zugangHaengtAnNeuerGrundsicherung === true;
  const status = (a: Modulausgabe) =>
    istAnspruchsberechtigt(a.berechnung) && !unscharfBisNull(a) && haengtAnNg(a) === haengtAnNg(roh)
      ? 'ja'
      : a.berechnung.betragCent > 0 || a.berechnung.imGrenzbereich
        ? 'vielleicht'
        : 'nein';
  const person = haushalt.mitglieder.find((m) => m.id === e.personId)!;
  const du = person.istHauptantragsteller;
  const dein = du
    ? 'Dein Elterngeld'
    : person.istKind
      ? 'Das Elterngeld deines Kindes'
      : 'Das Elterngeld deiner Partnerin oder deines Partners';
  const zaehlt = zaehltElterngeld(e, haushalt);
  const andere = (zaehlt ? [e.vonCent, e.bisCent] : [e.vonCent, e.mitteCent, e.bisCent]).map(
    rechneMit,
  );
  // Beim UVG springt der Betrag: Ab 12 gibt es ihn mit 600 Euro Einkommen ganz, darunter vielleicht gar nicht
  const springt = (a: Modulausgabe) =>
    zaehlt &&
    system === 'unterhaltsvorschuss' &&
    a.berechnung.betragCent !== roh.berechnung.betragCent;
  const kippt = andere.some((a) => status(a) !== status(roh) || springt(a));
  // Wohngeld, NG und KiZ nennen Elterngeld immer, die uebrigen nur, wo es etwas aendert
  const nenntImmer = ['wohngeld', 'buergergeld', 'kinderzuschlag'].includes(system);
  const gleich = (a: Modulausgabe) =>
    haengtAnNg(a) === haengtAnNg(roh) &&
    JSON.stringify(a.berechnung) === JSON.stringify(roh.berechnung);
  if (!nenntImmer && [rechneMit(0), ...andere].every(gleich)) return ausgabe;
  const texte: string[] = [];

  if (zaehlt) {
    const ohne = rechneMit(0);
    if ([roh, ohne, ...andere].every((a) => status(a) === 'nein')) return ausgabe;
    const ungefaehr = e.vonCent === e.bisCent ? '' : 'rund ';
    const rund = (cent: number) => `${ungefaehr}${euroText(Math.round(cent / 100) * 100)}`;
    const frei = elterngeldFreiCent(e, system, e.mitteCent);
    const norm = ['wohngeld', 'bafoeg'].includes(system) ? '§ 10 Abs. 1 BEEG' : '§ 10 Abs. 5 BEEG';
    texte.push(
      `${dein} ist hier mit ${rund(e.mitteCent)} im Monat eingerechnet${
        ungefaehr ? ', das ist die Mitte der Spanne' : ''
      }. ${
        frei >= e.mitteCent
          ? `Es bleibt ganz frei (${norm}).`
          : frei === 0
            ? `Es zählt ganz als Einkommen, weil es vor der Geburt kein anrechenbares Einkommen aus Arbeit gab (${norm}).`
            : `${euroText(frei)} davon bleiben frei, ${rund(e.mitteCent - frei)} zählen als Einkommen (${norm}).`
      }`,
    );
    if (system === 'kinderzuschlag') {
      texte.push(
        'Für das Mindesteinkommen beim Kinderzuschlag zählt das ganze Elterngeld. Die Familienkasse rechnet mit dem Durchschnitt der sechs Monate vor dem Antrag (§ 6a Abs. 8 BKGG). Läuft das Elterngeld noch nicht so lange, kann der Betrag anders sein.',
      );
    }
    if (system === 'unterhaltsvorschuss') {
      texte.push(
        'Bei Kindern ab 12 Jahren kommt es darauf an, ob dein Einkommen hoch genug ist (§ 1 Abs. 1a UVG).',
      );
    }
    if (system === 'bafoeg') {
      texte.push(
        'Davon gehen noch die Freibeträge beim BAföG ab. Das Amt verteilt das Elterngeld auf alle Monate, für die BAföG bewilligt wird. Läuft es kürzer, kann das BAföG höher sein (§ 22 BAföG).',
      );
    }
    if (e.lohnNettoCent === 0 && person.einkommen.arten.erwerbstaetigkeitCent > 0) {
      texte.push(
        `Das Einkommen, das du für ${
          du ? 'dich' : person.istKind ? 'dein Kind' : 'deine Partnerin oder deinen Partner'
        } eingetragen hast, haben wir hier durch das Elterngeld ersetzt. Denn nach deinen Angaben wird in dieser Zeit nicht gearbeitet. Ist darin noch anderes Geld enthalten, zum Beispiel Mieteinnahmen, stimmt das Ergebnis hier nicht.`,
      );
    }
    if (e.laeuft) texte.push('Steht im Elterngeldbescheid ein anderer Betrag, gilt der Bescheid.');
    if (e.abLebensmonat > 1) {
      texte.push(
        `Das gilt ab dem ${e.abLebensmonat}. Lebensmonat. In den Wochen mit Mutterschaftsgeld davor kann das Ergebnis anders sein.`,
      );
    }
    texte.push(
      `Elterngeld ist zeitlich begrenzt. Wenn es endet oder sich der Lohn ändert, rechne hier neu.${
        haushalt.mitglieder.some((m) => m.istPartnerDesHauptantragstellers)
          ? ' Elterngeld für den anderen Elternteil haben wir nicht dazugerechnet.'
          : ''
      }`,
    );
    if (kippt) {
      texte.push(
        `Es ist knapp: Elterngeld ist zwischen ${euroText(e.vonCent)} und ${euroText(e.bisCent)} möglich, und davon hängt ab, ob oder wie viel es hier gibt.`,
      );
    }
  } else {
    if ([roh, ...andere].every((a) => status(a) === 'nein')) return ausgabe;
    const lohnUnklar = e.sicher;
    texte.push(
      lohnUnklar
        ? `${dein} ist hier nicht eingerechnet. Beim Einkommen steht ein anderer Lohn als der, den es während des Elterngelds gibt. Beides zusammen wäre falsch. Wir haben deshalb nur mit dem eingetragenen Einkommen gerechnet. Damit das Ergebnis für diese Zeit stimmt, geh zurück und trag beim Einkommen nur den Lohn während des Elterngelds ein, brutto und netto. Das Elterngeld gehört dort nicht hinein, wir rechnen es dann dazu.`
        : e.laeuft
          ? `${dein} zählt hier als Einkommen. Wie hoch es ist, wissen wir nicht. Gerechnet haben wir nur mit dem eingetragenen Einkommen. Steht das Elterngeld dort schon, ist der Teil, der frei bleibt (meist bis zu 300 Euro), noch nicht abgezogen. Steht es dort nicht, fehlt es hier. Trag es dann beim Einkommen ein.`
          : `${dein} zählt hier als Einkommen, meist bleiben bis zu 300 Euro im Monat frei. Ob es Elterngeld gibt oder wie viel, steht noch nicht fest. Deshalb ist es hier nicht eingerechnet. Gerechnet haben wir nur mit dem eingetragenen Einkommen.`,
    );
    const betraege = andere.map((a) => a.berechnung.betragCent);
    texte.push(
      system === 'unterhaltsvorschuss' || Math.max(...betraege) > roh.berechnung.betragCent
        ? 'Mit Elterngeld kann es hier mehr oder weniger geben.'
        : `Mit Elterngeld ist es hier weniger${betraege.includes(0) ? ', oder es gibt gar nichts mehr' : ' oder gleich viel'}.`,
    );
  }
  const text = texte.join(' ');
  // Was BAföG an andere weitergibt, ist so unsicher wie das Elterngeld, das darin steckt
  const wirkungen = [roh, ...andere].flatMap((a) => a.bafoegWirkung ?? []);
  if (ausgabe.bafoegWirkung && (kippt || !zaehlt)) {
    ausgabe = {
      ...ausgabe,
      bafoegWirkung: {
        ...ausgabe.bafoegWirkung,
        mindestensCent: Math.min(...wirkungen.map((w) => w.mindestensCent)),
        hoechstensCent: Math.max(...wirkungen.map((w) => w.hoechstensCent)),
      },
    };
  }
  if (kippt) return alsGrenzbereich(ausgabe, text);
  if (status(roh) !== 'nein') return ergaenze(ausgabe, text);
  const { begruendung } = ausgabe;
  return {
    ...ausgabe,
    begruendung: {
      ...begruendung,
      nichtErfuellteKriterien: [...begruendung.nichtErfuellteKriterien, text],
    },
  };
}

/**
 * orchestrator.md 6.2 — was der UVG im zweiten Lauf vom NG-Ergebnis erfaehrt. Streng wie
 * `istAnspruchsberechtigt`: Grenzbereich oder Datenluecke entscheiden nichts ('unklar').
 * Ist die NG durch KiZ und Wohngeld vermieden (§ 6a BKGG), bezieht das Kind keine NG.
 */
export function neueGrundsicherungFuerUvg(ng?: ModuleCalculation): NeueGrundsicherungFuerUvg {
  if (!ng || ng.datenluecken.length > 0) return 'unklar';
  if (istAnspruchsberechtigt(ng)) return 'anspruch';
  return ng.imGrenzbereich ? 'unklar' : 'keinAnspruch';
}

/** orchestrator.md 6.4 — was die Neue Grundsicherung vom SGB-XII-Ergebnis erfaehrt */
function sgb12ImHaushalt(gs: ModuleCalculation, konstanten: Konstanten): Sgb12ImHaushalt {
  return {
    empfaengerIds: (gs.teilbetraege ?? []).filter((t) => t.betragCent > 0).map((t) => t.personId),
    unsicher:
      gs.imGrenzbereich ||
      gs.datenluecken.length > 0 ||
      reichtSpanneBisNull(gs, konstanten.grundsicherung.unschaerfe),
  };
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
export function loeseVorrangAuf(ausgaben: Ausgaben, kizWegVerneint = false): boolean {
  // Vor der Vermeidungspruefung: Ein Wohngeld, das wegen Grundsicherung (SGB XII) entfaellt,
  // kann die Neue Grundsicherung des Partners nicht verdraengen.
  const wohngeldOffen = wendeSgb12AufWohngeldAn(ausgaben);
  const ngVorher = ausgaben.buergergeld;
  const wahlrecht = kizWegVerneint
    ? stelleKinderzuschlagZurueck(ausgaben)
    : wendeVermeidungspruefungAn(ausgaben);
  // Auf ein offenes Wohngeld laesst sich keine Absage der Neuen Grundsicherung stuetzen
  const ngOffen =
    wohngeldOffen && !!ausgaben.buergergeld?.berechnung.nachrangigDurch?.includes('wohngeld');
  if (ngOffen && ngVorher) {
    ausgaben.buergergeld = ergaenze(
      ngVorher,
      'Vielleicht reicht bei euch schon das Wohngeld. Wohngeld und Neue Grundsicherung gibt es für dieselbe Person nicht zusammen. Lass dich beraten, bevor du dich festlegst.',
    );
  }
  // orchestrator.md 5.3: Ein wegen Ausbildung fragliches Wohngeld verdraengt die NG nicht. Wuerde es
  // ihre Luecke aber decken, ginge es ihr vor, falls § 20 Abs. 2 WoGG nicht greift: beide bleiben.
  const wohngeldFraglichAberGenug =
    istFraglich(ausgaben.wohngeld?.berechnung) &&
    ausgaben.wohngeld!.berechnung.betragCent >=
      (ausgaben.buergergeld?.berechnung.bedarfslueckeCent ?? 0);
  // § 6a Abs. 1a BKGG: Wer den Weg ueber den Kinderzuschlag waehlt, bezieht keine
  // Neue Grundsicherung — dann schliesst § 7 WoGG das Wohngeld auch nicht aus.
  wendePrecedenceRulesAn(
    ausgaben,
    PRECEDENCE_RULES.filter(
      (r) =>
        r.id !== REGEL_WOHNGELD_SGB12.id && // schon oben angewendet
        !(
          (wahlrecht || ngOffen || wohngeldFraglichAberGenug) &&
          r.wennBerechtigt === 'buergergeld' &&
          r.dannNachrangig === 'wohngeld'
        ),
    ),
  );
  const wg = ausgaben.wohngeld;
  if (wohngeldOffen === 'weitereMitglieder' && wg && !wg.berechnung.nachrangigDurch) {
    ausgaben.wohngeld = alsGrenzbereich(
      wg,
      'Wer Grundsicherung bekommt, zählt beim Wohngeld nicht mit, ebenso die Partnerin oder der Partner dieser Person (§ 7 WoGG). Die anderen im Haushalt können weiter Wohngeld bekommen. Der Betrag hier ist aber für den ganzen Haushalt gerechnet. Am Ende wird er wahrscheinlich niedriger sein.',
    );
  }
  markiereUnklarenVorrang(ausgaben);
  return wahlrecht;
}

/** Haengt Saetze an die Begruendung an, ohne die Rechnung zu aendern */
function ergaenze(ausgabe: Modulausgabe, ...texte: string[]): Modulausgabe {
  return {
    ...ausgabe,
    begruendung: {
      ...ausgabe.begruendung,
      erfuellteKriterien: [...ausgabe.begruendung.erfuellteKriterien, ...texte],
    },
  };
}

/** 'vielleicht' statt 'ja': Der Betrag bleibt stehen, schliesst aber nichts mehr aus. */
function alsGrenzbereich(ausgabe: Modulausgabe, text: string): Modulausgabe {
  return ergaenze(
    {
      ...ausgabe,
      berechnung: { ...ausgabe.berechnung, voraussetzungenErfuellt: false, imGrenzbereich: true },
    },
    text,
  );
}

/** Von `alsGrenzbereich` gesetzt: Der Betrag ist gerechnet, offen ist, ob es ihn gibt. */
function istFraglich(calc?: ModuleCalculation): boolean {
  return !!calc && calc.betragCent > 0 && calc.imGrenzbereich && !calc.voraussetzungenErfuellt;
}

/**
 * Darunter ist niemand in einer foerderungsfaehigen Ausbildung: Der Wizard belegt JEDES Kind mit
 * "schulisch" vor, auch Kleinkinder. Ab etwa 15 ist eine Berufsfachschule moeglich, die auch bei
 * den Eltern nach dem BAföG gefoerdert wird (§ 2 Abs. 1 Nr. 2); das allgemeinbildende Gymnasium
 * nicht (§ 2 Abs. 1a). Unterscheiden koennen wir beides nicht. Produktannahme, kein Gesetzeswert.
 */
const AUSBILDUNG_AB_JAHREN = 15;

/** Rangfolge, wenn BAföG und BAB fuer dieselbe Person etwas sagen: das Strengere gilt */
const AUSSCHLUSS_RANG: readonly BafoegAusschluss[] = [
  'nicht',
  'mitAntrag',
  'offen',
  'ausgeschlossen',
];

/** Was BAföG- und BAB-Antworten zusammen fuer diese Person bei `system` sagen */
function ausschlussFuer(
  m: Haushaltsmitglied,
  system: SystemKey,
  foerderungen: readonly Ausbildungsfoerderung[],
): BafoegAusschluss | undefined {
  const urteile = foerderungen
    .filter((f) => f.personId === m.id)
    .flatMap((f) => f.ausschluss[system] ?? []);
  if (urteile.length === 0) return undefined;
  return urteile.reduce((a, b) =>
    AUSSCHLUSS_RANG.indexOf(b) > AUSSCHLUSS_RANG.indexOf(a) ? b : a,
  );
}

/**
 * § 20 Abs. 2 WoGG verlangt, dass ALLEN im Haushalt BAföG oder BAB dem Grunde nach zusteht. Sicher
 * ist das nur, wenn die Antworten fuer jede Person "ausgeschlossen" sagen; sonst Grenzbereich.
 */
const istWohngeldAusgeschlossen = (
  haushalt: Haushalt,
  foerderungen: readonly Ausbildungsfoerderung[],
) =>
  haushalt.mitglieder.every(
    (m) => ausschlussFuer(m, 'wohngeld', foerderungen) === 'ausgeschlossen',
  );

const istImStudium = (m: Haushaltsmitglied) => m.isStudent || m.erwerbsstatusPrimaer === 'studium';

/**
 * orchestrator.md 5.3 — Ausschluss wegen einer Ausbildung, die dem Grunde nach mit BAföG oder
 * Berufsausbildungsbeihilfe gefoerdert wird. Ohne BAföG-Antworten wissen wir das nicht (Teilzeit,
 * Alter, Zweitstudium, Staatsangehoerigkeit). Deshalb dann nie eine Absage, sondern Grenzbereich,
 * der auch nichts anderes verdraengt. Mit Antworten entscheidet `bafoeg.ausschluss` fuer EINE
 * Person; die Absage bei NG und SGB XII rechnet deren Modul.
 *  - Wohngeld, § 20 Abs. 2 WoGG: nur wenn ALLE im Haushalt in Ausbildung sind.
 *  - Neue Grundsicherung, § 7 Abs. 5 SGB II: je Person. Studierende Kinder bei den Eltern sind
 *    ausgenommen (Abs. 6 Nr. 2), betriebliche Ausbildungen gar nicht erfasst.
 *  - Grundsicherung, § 22 SGB XII: je Person, ohne die Ausnahme fuer Studierende bei den Eltern.
 * § 7 Abs. 5 und § 22 stellen auf die Ausbildung ab, § 20 WoGG auch auf die Person (Alter).
 */
function markiereAusbildung(
  ausgabe: Modulausgabe,
  haushalt: Haushalt,
  gs: ModuleCalculation | undefined,
  foerderungen: readonly Ausbildungsfoerderung[],
): Modulausgabe {
  const { system } = ausgabe.berechnung;
  const { mitglieder, pruefungsStichtag } = haushalt;
  const urteil = (m: Haushaltsmitglied) => ausschlussFuer(m, system, foerderungen);
  if (system === 'wohngeld' && istWohngeldAusgeschlossen(haushalt, foerderungen)) {
    const nurBab = foerderungen.every(
      (f) => f.quelle === 'bab' || f.ausschluss.wohngeld !== 'ausgeschlossen',
    );
    return {
      berechnung: {
        system,
        berechnungsart: ausgabe.berechnung.berechnungsart,
        voraussetzungenErfuellt: false,
        betragCent: 0,
        imGrenzbereich: false,
        datenluecken: [],
      },
      begruendung: {
        erfuellteKriterien: [],
        nichtErfuellteKriterien: [
          mitglieder.length > 1
            ? 'Wenn alle im Haushalt eine Ausbildung machen, die mit BAföG oder Berufsausbildungsbeihilfe gefördert werden kann, gibt es kein Wohngeld (§ 20 Abs. 2 WoGG). Das gilt auch, wenn davon nichts gezahlt wird, weil das Einkommen zu hoch ist. Wurde euch Wohngeld schon vorher bewilligt, läuft es bis zum Ende des Bescheids weiter.'
            : nurBab
              ? 'Wer allein wohnt und eine Ausbildung macht, für die es Berufsausbildungsbeihilfe geben kann, bekommt kein Wohngeld (§ 20 Abs. 2 WoGG). Das gilt auch, wenn keine Berufsausbildungsbeihilfe gezahlt wird, weil die Vergütung oder das Einkommen der Eltern zu hoch ist. Wurde dir Wohngeld schon vorher bewilligt, läuft es bis zum Ende des Bescheids weiter.'
              : 'Wer allein wohnt und eine Ausbildung macht, die mit BAföG gefördert werden kann, bekommt kein Wohngeld (§ 20 Abs. 2 WoGG). Das gilt auch, wenn kein BAföG gezahlt wird, weil das Einkommen zu hoch ist. Wurde dir Wohngeld schon vorher bewilligt, läuft es bis zum Ende des Bescheids weiter.',
        ],
      },
    };
  }
  if (!istAnspruchsberechtigt(ausgabe.berechnung)) return ausgabe;

  if (system === 'wohngeld') {
    const alleInAusbildung = mitglieder.every(
      (m) =>
        (urteil(m) ?? 'nicht') !== 'nicht' ||
        (urteil(m) !== 'nicht' &&
          alterAmStichtag(m.geburtsdatum, pruefungsStichtag) >= AUSBILDUNG_AB_JAHREN &&
          (istImStudium(m) || ['ausbildung', 'schulisch'].includes(m.erwerbsstatusPrimaer))),
    );
    if (!alleInAusbildung) return ausgabe;
    return alsGrenzbereich(
      ausgabe,
      'Wenn alle im Haushalt studieren, eine Ausbildung machen oder zur Schule gehen, gibt es meist kein Wohngeld (§ 20 Abs. 2 WoGG). Zuerst kommt BAföG, bei einer Ausbildung im Betrieb die Berufsausbildungsbeihilfe. Das gilt auch, wenn davon nichts gezahlt wird, weil die Eltern zu viel verdienen. Wohngeld ist aber möglich, wenn jemand im Haushalt diese Förderung grundsätzlich nicht bekommen kann, zum Beispiel bei einem Studium in Teilzeit, oder wenn es sie nur als Darlehen gibt. Frag das Studierendenwerk oder die Wohngeldbehörde.',
    );
  }

  const bekommtSgb12 = (m: Haushaltsmitglied) =>
    !!gs?.teilbetraege?.some((t) => t.personId === m.id && t.betragCent > 0);
  // Wer in diesem Betrag steckt: beim SGB XII die Empfaenger, bei der NG alle uebrigen
  const enthalten = mitglieder.filter((m) =>
    system === 'grundsicherung'
      ? ausgabe.berechnung.teilbetraege?.some((t) => t.personId === m.id && t.betragCent > 0)
      : !bekommtSgb12(m) && urteil(m) !== 'ausgeschlossen',
  );
  if (system === 'buergergeld' && enthalten.some((m) => urteil(m) === 'mitAntrag')) {
    ausgabe = ergaenze(
      ausgabe,
      'Während der Ausbildung gibt es die Neue Grundsicherung hier nur, wenn auch BAföG beantragt ist, schon gezahlt wird oder nur am Einkommen oder Vermögen scheitert (§ 7 Abs. 6 SGB II). Stell den BAföG-Antrag deshalb gleich mit.',
    );
  }
  const studierende = enthalten.filter((m) => {
    const u = urteil(m);
    return u ? u === 'offen' : istImStudium(m) && (system === 'grundsicherung' || !m.istKind);
  });
  if (studierende.length === 0) return ausgabe;
  const [wann, was] = studierende.every(istImStudium)
    ? ['im Studium', 'das Studium']
    : ['während der Ausbildung', 'die Ausbildung'];
  const wer = studierende
    .map(fuerPerson)
    .map((text, i) => (i === 0 ? text : text.replace(/^F/, 'f')))
    .join(' und ');
  const andere =
    enthalten.length > studierende.length
      ? ' Ausgeschlossen ist nur, wer studiert. Die anderen im Haushalt können ihren Anspruch behalten. Der Betrag hier ist für alle zusammen gerechnet und wird deshalb wahrscheinlich niedriger.'
      : '';

  if (system === 'buergergeld') {
    return alsGrenzbereich(
      ausgabe,
      `${wer} ist die Neue Grundsicherung ${wann} meist ausgeschlossen (§ 7 Abs. 5 SGB II). Zuerst kommt BAföG. Das gilt auch, wenn es kein BAföG gibt, weil die Eltern zu viel verdienen. Es gilt nicht, wenn ${was} selbst nicht mit BAföG gefördert werden kann, zum Beispiel in Teilzeit, und meist auch nicht für Studierende, die noch bei den Eltern wohnen.${andere} Frag das Studierendenwerk oder das Jobcenter.`,
    );
  }
  if (system === 'grundsicherung') {
    return alsGrenzbereich(
      ausgabe,
      `${wer} ist die Grundsicherung ${wann} meist ausgeschlossen (§ 22 SGB XII). Zuerst kommt BAföG. Das kann auch gelten, wenn es kein BAföG gibt, etwa wegen des Einkommens der Eltern oder wegen des Alters. Es gilt nicht, wenn ${was} selbst nicht mit BAföG gefördert werden kann, zum Beispiel in Teilzeit oder als Gasthörerin oder Gasthörer.${andere} Frag das Studierendenwerk oder das Sozialamt.`,
    );
  }
  return ausgabe;
}

/**
 * orchestrator.md 5.2 — Grundsicherung (SGB XII) und Wohngeld. § 7 Abs. 1 Satz 1 Nr. 5, Abs. 2
 * Satz 1 Nr. 2 WoGG schliesst nur die Empfaenger und ihre Partner aus. Gibt zurueck, warum das
 * Wohngeld daneben stehen bleibt:
 *  - 'weitereMitglieder': Im Haushalt leben weitere Personen: Ihr Wohngeld faellt nicht weg, aber unser Betrag gilt
 *    fuer den ganzen Haushalt. ponytail: Grenzbereich mit Hinweis statt einer zweiten
 *    Wohngeldrechnung fuer den Teilhaushalt; den Grenzbereich setzt `loeseVorrangAuf` am Ende.
 *  - 'wahl': Das Wohngeld ist hoeher als die Grundsicherung(en): Man darf auf sie verzichten (§ 8 Abs. 2
 *    WoGG; BSG B 8 SO 2/20 R Rn. 12 f., dort zur Hilfe zum Lebensunterhalt).
 */
function wendeSgb12AufWohngeldAn(ausgaben: Ausgaben): 'weitereMitglieder' | 'wahl' | undefined {
  const gs = ausgaben.grundsicherung;
  const wg = ausgaben.wohngeld;
  if (!gs || !wg || !istAnspruchsberechtigt(gs.berechnung)) return undefined;

  if (istAnspruchsberechtigt(wg.berechnung)) {
    if (gs.weitereMitgliederOhneAusschluss) {
      return 'weitereMitglieder';
    }
    const ng = ausgaben.buergergeld?.berechnung;
    const ohneWohngeldCent =
      gs.berechnung.betragCent + (istAnspruchsberechtigt(ng) ? ng!.betragCent : 0);
    if (wg.berechnung.betragCent > ohneWohngeldCent) {
      ausgaben.wohngeld = ergaenze(
        wg,
        'Du kannst Wohngeld oder Grundsicherung wählen, beides zusammen gibt es nicht (§§ 7, 8 WoGG). Nach unserer Rechnung bringt das Wohngeld hier mehr.',
      );
      ausgaben.grundsicherung = ergaenze(
        gs,
        'Du kannst stattdessen Wohngeld wählen, es ist hier nach unserer Rechnung höher (§ 8 Abs. 2 WoGG). Beides zusammen gibt es nicht.',
      );
      return 'wahl';
    }
  } else if (gs.weitereMitgliederOhneAusschluss) {
    return undefined; // ohne sicheren Wohngeldanspruch bleibt dessen eigenes Ergebnis stehen
  }
  wendePrecedenceRulesAn(ausgaben, [REGEL_WOHNGELD_SGB12]);
  return undefined;
}

/**
 * Kinderzuschlag, wenn ein Elternteil oder ein Kind, fuer das er gerechnet ist, Grundsicherung
 * nach dem SGB XII bekommt: § 6a BKGG regelt das nicht ausdruecklich, eine Weisung haben wir
 * nicht gefunden (grundsicherung-recherche-2026-12.md, offene Punkte). Keine eigene Regel,
 * sondern Grenzbereich — er verdraengt dann auch nichts.
 */
function markiereKinderzuschlagNebenSgb12(ausgaben: Ausgaben, haushalt: Haushalt): void {
  const kiz = ausgaben.kinderzuschlag;
  if (!kiz || !istAnspruchsberechtigt(kiz.berechnung)) return;
  const betroffen = new Set([
    ...haushalt.mitglieder.filter((m) => !m.istKind).map((m) => m.id),
    ...(kiz.berechnung.teilbetraege ?? []).filter((t) => t.betragCent > 0).map((t) => t.personId),
  ]);
  const teile = ausgaben.grundsicherung?.berechnung.teilbetraege ?? [];
  if (!teile.some((t) => t.betragCent > 0 && betroffen.has(t.personId))) return;
  ausgaben.kinderzuschlag = alsGrenzbereich(
    kiz,
    'Jemand in eurer Familie bekommt wahrscheinlich Grundsicherung im Alter oder bei Erwerbsminderung. Ob und wie viel Kinderzuschlag es daneben gibt, ist nicht eindeutig geregelt. Frag die Familienkasse, bevor du mit dem Betrag planst.',
  );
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
/**
 * Gibt `true` zurueck, wenn § 6a Abs. 1a greift: Die Familie hat dann die Wahl
 * zwischen Kinderzuschlag mit Wohngeld und der Neuen Grundsicherung.
 */
export function wendeVermeidungspruefungAn(ausgaben: Ausgaben): boolean {
  const ng = ausgaben.buergergeld;
  const kiz = ausgaben.kinderzuschlag;
  const wg = ausgaben.wohngeld;

  // Ohne Neue Grundsicherung gibt es nichts zu vermeiden; ebenso ohne KiZ und Wohngeld
  if (!ng || ng.berechnung.berechnungsart !== 'bedarfsdeckung') return false;
  if (!kiz && !wg) return false;
  /*
   * orchestrator.md 5.3 — wegen eines Studiums fraglich: Die Luecke des ganzen Haushalts steht
   * fest, offen ist nur, ob die NG sie zahlt. Decken KiZ und Wohngeld sie, ist die NG auch dann
   * nicht noetig; decken sie sie nicht, verdraengt die fragliche NG den KiZ nicht.
   */
  const ngFraglich = istFraglich(ng.berechnung);
  // NG greift ohnehin nicht (auch: Luecke bereits geschlossen, orchestrator.md 4.1 v3) oder die
  // Grundlage ist zu unsicher fuer eine Verdraengung (Grenzbereich, orchestrator.md 4.3)
  if (!ngFraglich && !istAnspruchsberechtigt(ng.berechnung)) return false;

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
      // Entschieden, also kein Grenzbereich mehr: sonst bliebe der UVG ab 12 'unklar'
      { ...ng, berechnung: { ...ng.berechnung, imGrenzbereich: false } },
      verdraengende,
      'vermeidung',
      `${verdraengende.map((s) => ANZEIGENAME[s]).join(' und ')} ${verdraengende.length > 1 ? 'decken' : 'deckt'} deinen Bedarf ab. Deshalb brauchst du keine Neue Grundsicherung.`,
    );
  } else if (kiz && kizBerechtigt) {
    // Nur ein KiZ mit eigenem Anspruch kann zuruecktreten. Ohne die Bedingung stuende
    // jeder KiZ ohne Kinder oder unter dem Mindesteinkommen als "nachrangig" im Report.
    if (greiftErweiterterZugang(kiz, zuSchliessendeLueckeCent - vermeidungspaketCent)) {
      ausgaben.kinderzuschlag = {
        ...kiz,
        begruendung: {
          ...kiz.begruendung,
          erfuellteKriterien: [
            ...kiz.begruendung.erfuellteKriterien,
            'Kinderzuschlag und Wohngeld decken euren Bedarf fast. Weil höchstens 100 Euro fehlen und ihr aus Arbeit verdient, könnt ihr trotzdem Kinderzuschlag bekommen (§ 6a Abs. 1a BKGG) — oder stattdessen die Neue Grundsicherung beantragen.',
          ],
        },
      };
      if (wg && wgBerechtigt) {
        ausgaben.wohngeld = {
          ...wg,
          begruendung: {
            ...wg.begruendung,
            erfuellteKriterien: [
              ...wg.begruendung.erfuellteKriterien,
              'Wohngeld bekommst du zusammen mit dem Kinderzuschlag. Wählst du stattdessen die Neue Grundsicherung, entfällt es (§ 7 WoGG).',
            ],
          },
        };
      }
      return true;
    }
    // Luecke bleibt offen: NG greift, KiZ tritt zurueck. Ist die NG fraglich, bleibt er stehen —
    // aber nicht als sicheres "ja", denn § 6a Abs. 1 Nr. 3 BKGG verlangt die geschlossene Luecke
    ausgaben.kinderzuschlag = ngFraglich
      ? alsGrenzbereich(
          kiz,
          'Kinderzuschlag gibt es meist nur, wenn er zusammen mit dem Wohngeld euren Bedarf deckt. Nach unserer Rechnung reicht das nicht. Weil jemand von euch studiert, ist aber offen, ob ihr stattdessen Neue Grundsicherung bekommt. Frag die Familienkasse.',
        )
      : alsNachrangig(kiz, ['buergergeld'], 'vermeidung', KIZ_REICHT_NICHT);
  }
  return false;
}

/**
 * Zweiter UVG-Lauf, wenn der KiZ-Weg im ersten Lauf verneint wurde (orchestrator.md 6.2):
 * Die NG greift, ein KiZ mit eigenem Anspruch tritt zurueck — ohne neue Vermeidungspruefung.
 * Gibt wie `wendeVermeidungspruefungAn` zurueck, ob ein Wahlrecht besteht: nie.
 */
function stelleKinderzuschlagZurueck(ausgaben: Ausgaben): false {
  const kiz = ausgaben.kinderzuschlag;
  if (kiz && istAnspruchsberechtigt(kiz.berechnung)) {
    ausgaben.kinderzuschlag = alsNachrangig(kiz, ['buergergeld'], 'vermeidung', KIZ_REICHT_NICHT);
  }
  return false;
}

/**
 * § 6a Abs. 1a BKGG mit Unterhaltsvorschuss ab 12 (offene-rechtsfragen-recherche-2026-12.md
 * Q2): Der Report zeigt den KiZ-Weg (UVG, Kinderzuschlag, Wohngeld aus `kizWeg`) und die
 * Neue Grundsicherung als Alternative mit ihrem Betrag OHNE den UVG (`ngWeg`). Keine
 * Vorauswahl — die Familie waehlt.
 */
export function alsWahlrechtMitUvg(kizWeg: Ausgaben, ngWeg?: Modulausgabe): Ausgaben {
  const ergaenzeFalls = (ausgabe: Modulausgabe | undefined, text: string) =>
    ausgabe && ergaenze(ausgabe, text);
  const ergebnis: Ausgaben = { ...kizWeg };
  const uvg = ergaenzeFalls(
    kizWeg.unterhaltsvorschuss,
    'Den Unterhaltsvorschuss für Kinder ab 12 Jahren gibt es auf dem Weg über den Kinderzuschlag, weil dann niemand im Haushalt Neue Grundsicherung bezieht (§ 1 Abs. 1a UVG). Wählst du die Neue Grundsicherung, entfällt er — auch, wenn ihr sie später ergänzend beantragt, ab der nächsten Überprüfung.',
  );
  if (uvg) ergebnis.unterhaltsvorschuss = uvg;
  const kiz = ergaenzeFalls(
    kizWeg.kinderzuschlag,
    'Dabei haben wir den Unterhaltsvorschuss schon als Einkommen deines Kindes eingerechnet. Wie die Familienkasse einen Vorschuss ansetzt, über den noch nicht entschieden ist, ist nicht geregelt.',
  );
  if (kiz) ergebnis.kinderzuschlag = kiz;
  const ng = ergaenzeFalls(
    ngWeg,
    'Du kannst stattdessen die Neue Grundsicherung wählen. Dann gibt es keinen Kinderzuschlag, kein Wohngeld (§ 7 WoGG) und für Kinder ab 12 keinen Unterhaltsvorschuss (§ 1 Abs. 1a UVG); der Betrag hier ist schon ohne den Vorschuss gerechnet.',
  );
  if (ng) ergebnis.buergergeld = ng;
  return ergebnis;
}

const KIZ_REICHT_NICHT =
  'Kinderzuschlag und Wohngeld reichen nicht, um deinen Bedarf zu decken. Deshalb greift die Neue Grundsicherung.';

/**
 * § 6a Abs. 1a BKGG — erweiterter Zugang: Kinderzuschlag trotz verbleibender
 * Hilfebeduerftigkeit, wenn (1) nach Einkommen, KiZ und Wohngeld hoechstens 100 Euro
 * fehlen und (2) die Absetzbetraege aus Erwerb nach § 11b Abs. 2 bis 3 SGB II mindestens
 * 100 Euro betragen. Nr. 3 (kein Mitglied bezieht oder beantragt SGB-II-/SGB-XII-
 * Leistungen) gilt fuer eine Vorabpruefung als erfuellt — die Familie waehlt erst noch.
 */
export function greiftErweiterterZugang(kiz: Modulausgabe, fehlbetragCent: number): boolean {
  const zugang = kiz.erweiterterZugang;
  return (
    !!zugang &&
    fehlbetragCent <= zugang.hoechstensFehlendCent &&
    zugang.erwerbsAbsetzbetraegeCent >= zugang.mindestAbsetzbetragCent
  );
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

/** Greift nicht pauschal, sondern nach `wendeSgb12AufWohngeldAn` */
const REGEL_WOHNGELD_SGB12: PrecedenceRule = {
  id: 'wohngeld-ausschluss-grundsicherung-sgb-xii',
  beschreibung:
    '§ 7 Abs. 1 Satz 1 Nr. 5, Abs. 2 Satz 1 Nr. 2 WoGG — Bezug von Grundsicherung im Alter/bei Erwerbsminderung schließt Wohngeld für Empfänger und Partner aus',
  wennBerechtigt: 'grundsicherung',
  dannNachrangig: 'wohngeld',
  begruendungFuerNutzer:
    'Weil die Unterkunftskosten bereits in der Grundsicherung enthalten sind, ' +
    'gibt es daneben kein Wohngeld.',
};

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
  REGEL_WOHNGELD_SGB12,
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
