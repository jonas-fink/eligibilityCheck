import {
  BUNDESLAENDER,
  HaushaltEingabeSchema,
  SYSTEM_KEYS,
  alterAmStichtag,
  type Bundesland,
  type Erwerbsfaehigkeit,
  type ErwerbsstatusPrimaer,
  type GrundrentenzeitenAntwort,
  type HaushaltWire,
  type PruefungRequestWire,
  type Rentenart,
  type Unterhaltsempfaenger,
} from '@eligibilitycheck/shared';
import type {
  PersonEingaben,
  PersonFeld,
  SystemSchritt,
  WizardEingaben,
  WohnFeld,
} from '../context/wizard-context.js';
import { BAB_OPTIONAL, babFehler, babFragen, baueBabAntworten } from './bab-fragen.js';
import { baueBafoegAntworten, bafoegFehler, bafoegFragen } from './bafoeg-fragen.js';
import {
  baueElterngeldAntworten,
  elterngeldFehler,
  elterngeldFragen,
} from './elterngeld-fragen.js';

/**
 * Der Wizard in vier Schritten (SPEC.md 5), mit BAföG, BAB und Elterngeld je einer mehr. Welche Felder in welchem Schritt
 * liegen, steht hier — nicht in den Komponenten, damit Fortschrittsanzeige und
 * Validierung dieselbe Quelle haben.
 *
 * Haushaltsmitglieder: die antragstellende Person, höchstens ein Partner,
 * beliebig viele Kinder (SPEC.md 6.2, 8.1). Einkunftsarten und die
 * systemspezifischen Zusatzfragen aus SPEC.md 5.1 Schritt 3 kommen mit den
 * rechnenden Modulen dazu.
 */
export const SCHRITTE = ['auswahl', 'haushalt', 'einkommen', 'wohnen'] as const;
/** Kommen nur dazu, wenn die Leistung ausgewaehlt ist — und brauchen Alter und Haushalt, deshalb am Ende */
const SYSTEM_SCHRITTE = ['bafoeg', 'bab', 'elterngeld'] as const satisfies readonly SystemSchritt[];
export type Schritt = (typeof SCHRITTE)[number] | SystemSchritt;

export function schritteFuer(systeme: readonly string[]): readonly Schritt[] {
  return [...SCHRITTE, ...SYSTEM_SCHRITTE.filter((s) => systeme.includes(s))];
}

/**
 * Welche Eingabefelder ein Schritt braucht — Grundlage der Weiter-Sperre.
 * Personenfelder gelten für jede Person im Haushalt.
 */
const PERSONENFELDER: Record<Schritt, readonly PersonFeld[]> = {
  haushalt: ['geburtsdatum', 'erwerbsstatusPrimaer'],
  einkommen: [
    'bruttoMonatlich',
    'nettoMonatlich',
    'vermoegen',
    'unterhaltErhalten',
    'unterhaltGezahlt',
  ],
  wohnen: [],
  auswahl: [],
  bafoeg: [],
  bab: [],
  elterngeld: [],
};
/** Felder, die nur bei Bedarf erscheinen: keine Weiter-Sperre, aber ihr Fehler hat einen Ort */
const BEDINGTE_PERSONENFELDER: Record<Schritt, readonly PersonFeld[]> = {
  haushalt: ['erwerbsfaehigkeit'],
  einkommen: [
    'sonderzahlungenJahr',
    'unterhaltEmpfaenger',
    'rentenart',
    'grundrentenzeiten33',
    'zusatzrente',
  ],
  wohnen: [],
  auswahl: [],
  bafoeg: [],
  bab: [],
  elterngeld: [],
};
const WOHNFELDER: Record<Schritt, readonly WohnFeld[]> = {
  haushalt: [],
  einkommen: [],
  wohnen: ['plz', 'wohnort', 'bundesland', 'kaltmiete', 'nebenkosten', 'heizkosten', 'wohnflaeche'],
  auswahl: [],
  bafoeg: [],
  bab: [],
  elterngeld: [],
};

export function schrittVollstaendig(
  schritt: Schritt,
  eingaben: WizardEingaben,
  systeme: readonly string[],
): boolean {
  if (schritt === 'auswahl') return systeme.length > 0;
  const gefuellt = (wert: string | boolean) => typeof wert !== 'string' || wert.trim().length > 0;
  if (schritt === 'bafoeg') {
    return bafoegFragen(eingaben, heute()).every((feld) => gefuellt(eingaben.bafoeg[feld]));
  }
  if (schritt === 'bab') {
    return babFragen(eingaben, heute(), systeme).every(
      (feld) => BAB_OPTIONAL.includes(feld) || gefuellt(eingaben.bab[feld]),
    );
  }
  if (schritt === 'elterngeld') {
    return elterngeldFragen(eingaben, heute()).every((feld) => gefuellt(eingaben.elterngeld[feld]));
  }
  return (
    WOHNFELDER[schritt].every((feld) => gefuellt(eingaben[feld])) &&
    eingaben.personen.every((person) =>
      PERSONENFELDER[schritt].every((feld) => gefuellt(person[feld])),
    )
  );
}

/**
 * Eigennamen, keine Übersetzung — deshalb hier und nicht in de.json. Dieselben
 * Namen liefert die Referenz-API als `land`; daraus wird das Bundesland
 * vorausgefüllt.
 */
const BUNDESLAND_NAMEN: Record<Bundesland, string> = {
  BW: 'Baden-Württemberg',
  BY: 'Bayern',
  BE: 'Berlin',
  BB: 'Brandenburg',
  HB: 'Bremen',
  HH: 'Hamburg',
  HE: 'Hessen',
  MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen',
  NW: 'Nordrhein-Westfalen',
  RP: 'Rheinland-Pfalz',
  SL: 'Saarland',
  SN: 'Sachsen',
  ST: 'Sachsen-Anhalt',
  SH: 'Schleswig-Holstein',
  TH: 'Thüringen',
};

export const BUNDESLAND_OPTIONEN = BUNDESLAENDER.map((kuerzel) => ({
  wert: kuerzel,
  text: BUNDESLAND_NAMEN[kuerzel],
}));

export function bundeslandAusName(name: string): Bundesland | undefined {
  return BUNDESLAENDER.find((kuerzel) => BUNDESLAND_NAMEN[kuerzel] === name);
}

/**
 * Feldfehler je Wizard-Feld — dasselbe Schema wie im Server, nur zur Anzeige
 * (docs/architektur.md 7). Der Pfad im Request wird auf das Formularfeld
 * zurückgeführt:
 *   `wohnsituation.kaltmieteCent`             -> `kaltmiete`
 *   `mitglieder.1.einkommen.nettoMonatlichCent` -> `1.nettoMonatlich`
 * Der Index ist die Position in `personen` — `baueHaushalt` behält die Reihenfolge.
 */
export type FeldFehler = Record<string, string>;

export function fehlerSchluessel(index: number, feld: PersonFeld): string {
  return `${index}.${feld}`;
}

export function feldFehler(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[] = [],
): FeldFehler {
  const fehler: FeldFehler = {};
  const systemFehler = {
    bafoeg: bafoegFehler,
    bab: (e: WizardEingaben, tag: string) => babFehler(e, tag, systeme),
    elterngeld: elterngeldFehler,
  };
  for (const system of SYSTEM_SCHRITTE.filter((s) => systeme.includes(s))) {
    for (const [feld, meldung] of Object.entries(systemFehler[system](eingaben, stichtag))) {
      fehler[`${system}.${feld}`] = meldung;
    }
  }
  for (const [pfad, meldung] of Object.entries(pruefeHaushalt(baueHaushalt(eingaben, stichtag)))) {
    const teile = pfad.split('.');
    const letztes = teile.at(-1) ?? '';
    const feld =
      letztes === 'erwerbstaetigkeitCent' || letztes === 'renteCent'
        ? 'bruttoMonatlich'
        : teile[2] === 'unterhaltGezahlt'
          ? letztes === 'empfaenger'
            ? 'unterhaltEmpfaenger'
            : 'unterhaltGezahlt'
          : teile[2] === 'rente' && letztes === 'art'
            ? 'rentenart'
            : letztes.replace(/(Cent|Qm)$/, '');
    const schluessel = teile[0] === 'mitglieder' && teile[1] ? `${teile[1]}.${feld}` : feld;
    // Pfade ohne Formularfeld (etwa Rollenfehler auf `mitglieder`) verhindert die UI selbst
    if (schrittVonSchluessel(schluessel)) fehler[schluessel] ??= meldung;
  }
  return fehler;
}

function schrittVonSchluessel(schluessel: string): Schritt | undefined {
  const system = SYSTEM_SCHRITTE.find((s) => schluessel.startsWith(`${s}.`));
  if (system) return system;
  const feld = schluessel.split('.').at(-1) as string;
  const istPerson = schluessel.includes('.');
  return SCHRITTE.find((schritt) =>
    istPerson
      ? [...PERSONENFELDER[schritt], ...BEDINGTE_PERSONENFELDER[schritt]].includes(
          feld as PersonFeld,
        )
      : (WOHNFELDER[schritt] as readonly string[]).includes(feld),
  );
}

/** Erster sichtbarer Schritt, in dem ein Fehler steht — dorthin springt der Wizard. */
export function schrittMitFehler(fehler: FeldFehler, schritte: readonly Schritt[]): number {
  const betroffen = Object.keys(fehler).map(schrittVonSchluessel);
  return schritte.findIndex((schritt) => betroffen.includes(schritt));
}

export function fehlerImSchritt(schritt: Schritt, fehler: FeldFehler): FeldFehler {
  return Object.fromEntries(
    Object.entries(fehler).filter(([schluessel]) => schrittVonSchluessel(schluessel) === schritt),
  );
}

/**
 * Der Stichtag der Prüfung. Die einzige Stelle im Frontend, die die Uhr fragt —
 * die Fachlogik bekommt ihn hereingereicht (docs/konventionen.md 5).
 */
/** Reichen die Angaben fuer eine Prüfung, ohne dass der Wizard noch etwas fragen muss? */
export function istVollstaendig(eingaben: WizardEingaben, systeme: readonly string[]): boolean {
  return (
    schritteFuer(systeme).every((schritt) => schrittVollstaendig(schritt, eingaben, systeme)) &&
    Object.keys(feldFehler(eingaben, heute(), systeme)).length === 0
  );
}

export function heute(): string {
  return new Date().toISOString().slice(0, 10);
}

export const SYSTEM_OPTIONEN = SYSTEM_KEYS;

/**
 * Die systemspezifischen Antworten (SPEC.md 5). Fuer Wohngeld ist das derzeit nur
 * die Gemeinde — und die auch nur dort, wo die Postleitzahl mehrere Mietstufen
 * trifft (wohngeld.md 4.4). Fuer die Neue Grundsicherung die zwei Fragen von den
 * Karten der Erwachsenen (buergergeld.md 2); ob jemand 3 Stunden arbeiten kann, steht je
 * Person im Haushalt. Fuer den Unterhaltsvorschuss das Haekchen
 * auf der Partnerkarte (§ 1 Abs. 1 Nr. 2, Abs. 3 UVG). Fuer BAföG, BAB und Elterngeld der eigene
 * Schritt, und nur, wenn die Leistung ausgewaehlt ist.
 */
export function baueSystemAnswers(
  eingaben: WizardEingaben,
  systeme: readonly string[] = [],
): NonNullable<PruefungRequestWire['systemSpecificAnswers']> {
  const bafoeg = systeme.includes('bafoeg') ? baueBafoegAntworten(eingaben, heute()) : undefined;
  const bab = systeme.includes('bab') ? baueBabAntworten(eingaben, heute(), systeme) : undefined;
  const elterngeld = systeme.includes('elterngeld')
    ? baueElterngeldAntworten(eingaben, heute())
    : undefined;
  // Aeltere Session-Eintraege kennen die Felder nicht — dort gilt der Regelfall "nein"
  const erwachsene = eingaben.personen.filter((p) => p.rolle !== 'kind');
  return {
    ...(eingaben.gemeindeschluessel
      ? { wohngeld: { gemeindeschluessel: eingaben.gemeindeschluessel } }
      : {}),
    buergergeld: {
      werdendeMutterIds: erwachsene.filter((p) => p.schwanger).map((p) => p.id),
      hatMinderjaehrigesKindImHaushalt: erwachsene.some((p) => p.kindAusserhalb),
    },
    unterhaltsvorschuss: {
      partnerWederEhegatteNochElternteil: erwachsene.some(
        (p) => p.rolle === 'partner' && p.neuerPartner === true,
      ),
    },
    ...(bafoeg ? { bafoeg } : {}),
    ...(bab ? { bab } : {}),
    ...(elterngeld ? { elterngeld } : {}),
  };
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
    mitglieder: eingaben.personen.map((person) => baueMitglied(person, stichtag)),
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

function baueMitglied(
  person: PersonEingaben,
  stichtag: string,
): HaushaltWire['mitglieder'][number] {
  const istRente = person.erwerbsstatusPrimaer === 'rente';
  return {
    id: person.id,
    geburtsdatum: person.geburtsdatum,
    istHauptantragsteller: person.rolle === 'ich',
    istPartnerDesHauptantragstellers: person.rolle === 'partner',
    istKind: person.rolle === 'kind',
    /*
     * Der Wizard haelt Formularwerte als Strings. Die Auswahllisten werden
     * aus denselben Aufzaehlungen gespeist, gegen die der Server prueft —
     * ein leerer oder ungueltiger Wert faellt dort als Feldfehler auf und
     * wird im Formular angezeigt. Deshalb hier eine Verengung, keine
     * zweite Validierung.
     */
    erwerbsstatusPrimaer: person.erwerbsstatusPrimaer as ErwerbsstatusPrimaer,
    isEmployed: person.erwerbsstatusPrimaer === 'angestellt',
    isSelfEmployed: person.erwerbsstatusPrimaer === 'selbststaendig',
    isStudent: person.erwerbsstatusPrimaer === 'studium',
    isRetired: person.erwerbsstatusPrimaer === 'rente',
    isUnemployed: person.erwerbsstatusPrimaer === 'arbeitslos',
    hasDisability: false,
    /*
     * Session-Eintraege von vor den Fragen kennen die Felder nicht. Eine leere Auswahl faellt
     * im Schema als Feldfehler auf.
     */
    ...(istErwachsen(person, stichtag)
      ? { erwerbsfaehigkeit: (person.erwerbsfaehigkeit ?? 'ja') as Erwerbsfaehigkeit }
      : {}),
    ...(fragtMerkzeichenG(person, stichtag)
      ? { hatMerkzeichenG: person.merkzeichenG ?? false }
      : {}),
    ...(beziehtEigeneRente(person, stichtag)
      ? {
          rente: {
            art: (person.rentenart ?? '') as Rentenart,
            grundrentenzeiten33: (person.grundrentenzeiten33 ?? '') as GrundrentenzeitenAntwort,
            zusatzrenteCent: person.zusatzrente ?? '0',
          },
        }
      : {}),
    einkommen: {
      bruttoMonatlichCent: person.bruttoMonatlich,
      nettoMonatlichCent: person.nettoMonatlich,
      arten: {
        // Der Wizard erhebt ein Brutto je Person. Bei "In Rente" ist es die Rente
        // — sie traegt einen eigenen Werbungskosten-Pauschbetrag (§ 9a Nr. 3 EStG),
        // deshalb auf `renteCent`. Sonst liegt es auf der Erwerbstaetigkeit.
        // Beides zusammen ergibt das Brutto (Summenregel SPEC.md 8.1).
        erwerbstaetigkeitCent: istRente ? '0' : person.bruttoMonatlich,
        renteCent: istRente ? person.bruttoMonatlich : '0',
        kapitalertraegeCent: '0',
        sonstigeCent: '0',
      },
    },
    vermoegenCent: person.vermoegen || '0',
    ...(bekommtSonderzahlungen(person, stichtag)
      ? { sonderzahlungenJahrCent: person.sonderzahlungenJahr || '0' }
      : {}),
    /*
     * Kinder: Kindergeld und der Unterhalt vom anderen Elternteil (unterhaltsvorschuss.md).
     * Ob das Kind noch zur allgemeinbildenden Schule geht (§ 2 Abs. 4 UVG), leitet das
     * Modul aus dem Erwerbsstatus ab: "In der Schule" ja, alles andere nein.
     */
    ...(person.rolle === 'kind'
      ? {
          kindergeldWirdBezogen: person.kindergeld,
          // Session-Eintraege von vor dem Feld kennen es nicht
          unterhaltErhaltenCent: person.unterhaltErhalten ?? '0',
        }
      : {}),
    /*
     * Erwachsene: gezahlter Unterhalt (§ 18 WoGG, § 11b Abs. 1 Satz 1 Nr. 7 SGB II). Nur bei
     * einem Betrag ueber 0; ein leerer Empfaenger faellt im Server als Feldfehler auf.
     */
    ...(zahltUnterhalt(person)
      ? {
          unterhaltGezahlt: {
            betragMonatlichCent: person.unterhaltGezahlt,
            empfaenger: person.unterhaltEmpfaenger as Unterhaltsempfaenger,
            festgelegt: person.unterhaltFestgelegt ?? false,
          },
        }
      : {}),
  };
}

/**
 * Zahlt die Person Unterhalt? Nur fuer die Anzeige von Empfaenger und Titel-Haekchen und
 * fuer die Entscheidung, ob die Zahlung mitgeschickt wird — gerechnet wird nicht: Eine
 * Ziffer ausser 0 heisst "mehr als 0" (Format prueft der Server).
 */
export function zahltUnterhalt(person: PersonEingaben): boolean {
  return person.rolle !== 'kind' && /[1-9]/.test(person.unterhaltGezahlt ?? '');
}

/*
 * Wann eine Frage erscheint — nur Anzeige, keine Anspruchspruefung. Dieselben Funktionen
 * entscheiden, ob die Antwort mitgeschickt wird: Was niemand sieht, geht nicht an die API.
 */

/** Ab 18. Solange bei einem Kind das Geburtsdatum fehlt, gilt es als minderjaehrig. */
export function istErwachsen(person: PersonEingaben, stichtag: string): boolean {
  return person.rolle !== 'kind' || alter(person, stichtag) >= 18;
}

/**
 * Merkzeichen G zaehlt ab der Regelaltersgrenze oder bei voller Erwerbsminderung (§ 30 Abs. 1
 * SGB XII). 65 ist die niedrigste Grenze aller Jahrgaenge; genau prueft es die API.
 */
export function fragtMerkzeichenG(person: PersonEingaben, stichtag: string): boolean {
  return (
    alter(person, stichtag) >= 65 ||
    (istErwachsen(person, stichtag) && person.erwerbsfaehigkeit === 'neinDauerhaft')
  );
}

/** Die Waisenrente eines minderjaehrigen Kindes braucht die Rentenfragen nicht */
export function beziehtEigeneRente(person: PersonEingaben, stichtag: string): boolean {
  return person.erwerbsstatusPrimaer === 'rente' && istErwachsen(person, stichtag);
}

/** Nur wer Lohn bekommt, kann Weihnachts- oder Urlaubsgeld haben */
export function bekommtSonderzahlungen(person: PersonEingaben, stichtag: string): boolean {
  return (
    ['angestellt', 'ausbildung'].includes(person.erwerbsstatusPrimaer) &&
    istErwachsen(person, stichtag)
  );
}

function alter(person: PersonEingaben, stichtag: string): number {
  return /^\d{4}-\d{2}-\d{2}$/.test(person.geburtsdatum)
    ? alterAmStichtag(person.geburtsdatum, stichtag)
    : 0;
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
