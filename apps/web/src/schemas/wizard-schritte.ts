import {
  BUNDESLAENDER,
  HaushaltEingabeSchema,
  SYSTEM_KEYS,
  type Bundesland,
  type ErwerbsstatusPrimaer,
  type HaushaltWire,
} from '@eligibilitycheck/shared';
import type { WizardEingaben } from '../context/wizard-context.js';

/**
 * Der Wizard in vier Schritten (SPEC.md 5). Welche Felder in welchem Schritt
 * liegen, steht hier — nicht in den Komponenten, damit Fortschrittsanzeige und
 * Validierung dieselbe Quelle haben.
 *
 * MODUL 1 erhebt einen Ein-Personen-Haushalt. Weitere Haushaltsmitglieder,
 * Einkunftsarten und die systemspezifischen Zusatzfragen aus SPEC.md 5.1
 * Schritt 3 kommen mit den rechnenden Modulen dazu.
 */
export const SCHRITTE = ['haushalt', 'einkommen', 'wohnen', 'auswahl'] as const;
export type Schritt = (typeof SCHRITTE)[number];

/** Welche Eingabefelder ein Schritt braucht — Grundlage der Weiter-Sperre. */
const PFLICHTFELDER: Record<Schritt, readonly (keyof WizardEingaben)[]> = {
  haushalt: ['geburtsdatum', 'erwerbsstatusPrimaer'],
  einkommen: ['bruttoMonatlich', 'nettoMonatlich', 'vermoegen'],
  wohnen: ['plz', 'wohnort', 'bundesland', 'kaltmiete', 'nebenkosten', 'heizkosten', 'wohnflaeche'],
  auswahl: [],
};

export function schrittVollstaendig(
  schritt: Schritt,
  eingaben: WizardEingaben,
  systeme: readonly string[],
): boolean {
  if (schritt === 'auswahl') return systeme.length > 0;
  return PFLICHTFELDER[schritt].every((feld) => eingaben[feld].trim().length > 0);
}

export const BUNDESLAND_OPTIONEN = BUNDESLAENDER.map((kuerzel) => ({
  wert: kuerzel,
  text: kuerzel,
}));

export const SYSTEM_OPTIONEN = SYSTEM_KEYS;

/**
 * Die systemspezifischen Antworten aus Wizard-Schritt 3 (SPEC.md 5).
 * Fuer Wohngeld ist das derzeit nur die Gemeinde — und die auch nur dort, wo die
 * Postleitzahl mehrere Mietstufen trifft (wohngeld.md 4.4).
 */
export function baueSystemAnswers(eingaben: WizardEingaben): Record<string, unknown> {
  if (!eingaben.gemeindeschluessel) return {};
  return { wohngeld: { gemeindeschluessel: eingaben.gemeindeschluessel } };
}

/**
 * Baut aus den Rohtexten des Formulars die Anfrage an die API.
 *
 * Das Ergebnis ist das WIRE-FORMAT: Betraege bleiben Euro. Die Wandlung nach
 * Cent macht der Server beim Parsen, genau einmal an der Systemgrenze
 * (docs/konventionen.md 4, docs/architektur.md 7).
 *
 * Diese Funktion parst bewusst NICHT selbst. Die Wandlung Euro -> Cent ist nicht
 * idempotent — ein hier bereits gewandelter Betrag kaeme beim Server um den
 * Faktor 100 zu gross an.
 *
 * `pruefungsStichtag` kommt herein statt aus `new Date()`, damit derselbe
 * Wizard einen vergangenen Rechtsstand nachrechnen kann (konventionen.md 5).
 */
export function baueHaushalt(eingaben: WizardEingaben, stichtag: string): HaushaltWire {
  return {
    pruefungsStichtag: stichtag,
    mitglieder: [
      {
        id: 'p1',
        geburtsdatum: eingaben.geburtsdatum,
        istHauptantragsteller: true,
        istPartnerDesHauptantragstellers: false,
        istKind: false,
        /*
         * Der Wizard haelt Formularwerte als Strings. Die Auswahllisten werden
         * aus denselben Aufzaehlungen gespeist, gegen die der Server prueft —
         * ein leerer oder ungueltiger Wert faellt dort als Feldfehler auf und
         * wird im Formular angezeigt. Deshalb hier eine Verengung, keine
         * zweite Validierung.
         */
        erwerbsstatusPrimaer: eingaben.erwerbsstatusPrimaer as ErwerbsstatusPrimaer,
        isEmployed: eingaben.erwerbsstatusPrimaer === 'angestellt',
        isSelfEmployed: eingaben.erwerbsstatusPrimaer === 'selbststaendig',
        isStudent: eingaben.erwerbsstatusPrimaer === 'studium',
        isRetired: eingaben.erwerbsstatusPrimaer === 'rente',
        isUnemployed: eingaben.erwerbsstatusPrimaer === 'arbeitslos',
        hasDisability: false,
        einkommen: {
          bruttoMonatlichCent: eingaben.bruttoMonatlich,
          nettoMonatlichCent: eingaben.nettoMonatlich,
          arten: {
            // Modul 1 erhebt keine Aufschluesselung; das Brutto liegt auf der
            // Erwerbstaetigkeit, damit die Summenregel aus SPEC.md 8.1 aufgeht.
            erwerbstaetigkeitCent: eingaben.bruttoMonatlich,
            renteCent: '0',
            kapitalertraegeCent: '0',
            sonstigeCent: '0',
          },
        },
        vermoegenCent: eingaben.vermoegen || '0',
      },
    ],
    wohnsituation: {
      plz: eingaben.plz,
      wohnort: eingaben.wohnort,
      bundesland: eingaben.bundesland as Bundesland,
      wohnverhaeltnis: eingaben.wohnverhaeltnis,
      kaltmieteCent: eingaben.kaltmiete,
      nebenkostenCent: eingaben.nebenkosten,
      heizkostenCent: eingaben.heizkosten,
      wohnflaecheQm: Number(eingaben.wohnflaeche.replace(',', '.')),
    },
  };
}

/**
 * Dieselben Zod-Regeln wie im Server, aber nur zur Anzeige von Feldfehlern —
 * das geparste Ergebnis wird verworfen (docs/architektur.md 7).
 */
export function pruefeHaushalt(wire: HaushaltWire): Record<string, string> {
  const ergebnis = HaushaltEingabeSchema.safeParse(wire);
  if (ergebnis.success) return {};
  const felder: Record<string, string> = {};
  for (const problem of ergebnis.error.issues) {
    const pfad = problem.path.join('.');
    felder[pfad] ??= problem.message;
  }
  return felder;
}
