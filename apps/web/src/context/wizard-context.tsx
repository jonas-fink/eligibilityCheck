import { createContext, useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type {
  GespeicherteEingaben,
  GespeicherterHaushalt,
  SystemKey,
} from '@eligibilitycheck/shared';

/**
 * Wizard-State im Client (docs/architektur.md 6.1).
 *
 * Persistenz ueber `sessionStorage`, NIE `localStorage`:
 *  - sessionStorage endet mit dem Tab. Finanzdaten ueberleben damit nicht das
 *    Schliessen des Browsers.
 *  - Auf einem geteilten oder oeffentlichen Rechner ist das der Unterschied
 *    zwischen "weg" und "liegt noch da".
 *
 * Der Wizard sagt das in einem Satz, statt es zu verschweigen.
 */

const SPEICHER_SCHLUESSEL = 'eligibilitycheck.wizard';

/**
 * Die Eingaben liegen als Rohtext vor, so wie sie im Formular stehen. Geparst
 * und nach Cent gewandelt wird erst an der Systemgrenze (konventionen.md 4) —
 * sonst muesste jeder Tastendruck ein gueltiger Betrag sein.
 */
/** Rolle im Haushalt — die drei Rollen-Flags aus SPEC.md 6.2, als eine Auswahl. */
export type Rolle = 'ich' | 'partner' | 'kind';

/**
 * Eine Person im Haushalt. Einkommen und Vermögen sind personenbezogen
 * (SPEC.md 6.2.3) und werden deshalb je Person erhoben, nicht als Summe.
 */
export interface PersonEingaben {
  id: string;
  rolle: Rolle;
  geburtsdatum: string;
  erwerbsstatusPrimaer: string;
  bruttoMonatlich: string;
  nettoMonatlich: string;
  vermoegen: string;
  /**
   * Nur bei Erwachsenen mit Lohn (angestellt, Ausbildung) — Weihnachts-, Urlaubsgeld und
   * Ähnliches, brutto im Jahr (Euro, Rohtext). Zählt beim WBS (wbs.md 2).
   */
  sonderzahlungenJahr: string;
  /** nur bei Kindern (SPEC.md 6.2.5) */
  kindergeld: boolean;
  /**
   * Ab 18, auch bei erwachsenen Kindern — `Erwerbsfaehigkeit` (§ 8 SGB II, § 41 Abs. 3
   * SGB XII). Vorbelegt mit dem Regelfall "ja".
   */
  erwerbsfaehigkeit: string;
  /** § 30 Abs. 1 SGB XII — nur gefragt im Rentenalter oder bei dauerhafter Erwerbsminderung */
  merkzeichenG: boolean;
  /*
   * Nur bei "In Rente" (grundsicherung.md 2): Art, Grundrentenzeiten und der Teil der Rente
   * aus zusätzlicher Vorsorge (Euro, Rohtext).
   */
  rentenart: string;
  grundrentenzeiten33: string;
  zusatzrente: string;
  /*
   * Nur bei Erwachsenen — die Zusatzfragen der Neuen Grundsicherung
   * (buergergeld.md 2). Der Regelfall ist jeweils "nein".
   */
  /** § 21 Abs. 2 SGB II — schwanger nach der 12. Woche */
  schwanger: boolean;
  /** § 11b Abs. 3 SGB II — minderjähriges Kind außerhalb des Haushalts */
  kindAusserhalb: boolean;
  /**
   * Nur bei Kindern — Unterhalt, den der andere Elternteil regelmäßig zahlt (Euro, Rohtext).
   * Grundlage des Unterhaltsvorschusses (§ 2 Abs. 3 UVG); 0 bei keinem oder unregelmäßigem.
   */
  unterhaltErhalten: string;
  /**
   * Nur beim Partner — § 1 Abs. 1 Nr. 2, Abs. 3 UVG: weder mit dir verheiratet noch der
   * andere Elternteil deiner Kinder. Ohne Häkchen gibt es keinen Unterhaltsvorschuss.
   */
  neuerPartner: boolean;
  /*
   * Nur bei Erwachsenen — Unterhalt, den die Person zahlt (Recherche Q3): Betrag (Euro,
   * Rohtext), an wen (`Unterhaltsempfaenger` oder leer) und ob er tituliert ist.
   */
  unterhaltGezahlt: string;
  unterhaltEmpfaenger: string;
  unterhaltFestgelegt: boolean;
}

export type PersonFeld = Exclude<keyof PersonEingaben, 'id' | 'rolle'>;

/** Fragen des BAföG-Schritts, alle als Rohtext (schemas/bafoeg-fragen.ts) */
const BAFOEG_FELDER = [
  'person',
  'art',
  'wohnen',
  'beginn',
  'ausnahmeAb45',
  'versicherung',
  'staat',
  'regulaer',
  'verheiratet',
  'ehegatteBekannt',
  'ehegatteGruppe',
  'ehegatteEinkuenfte',
  'ehegatteSteuern',
  'schulweg',
  'gearbeitet',
  'situation',
  'eltern1Bekannt',
  'eltern1Gruppe',
  'eltern1Einkuenfte',
  'eltern1Steuern',
  'eltern2Bekannt',
  'eltern2Gruppe',
  'eltern2Einkuenfte',
  'eltern2Steuern',
  'geschwisterInAusbildung',
  'geschwisterSonstige',
] as const;
export type BafoegFeld = (typeof BAFOEG_FELDER)[number];

/**
 * Fragen des BAB-Schritts, alle als Rohtext (schemas/bab-fragen.ts). Die Felder mit dem Namen eines
 * BAföG-Felds bedeuten dasselbe; zeigt der BAföG-Schritt sie fuer dieselbe Person, gilt die Antwort dort.
 */
const BAB_FELDER = [
  'person',
  'art',
  'wohnen',
  'wohnheim',
  'erste',
  'beginn',
  'staat',
  'weitWeg',
  'verheiratet',
  'frueherVerheiratet',
  'sozialeGruende',
  'fahrkostenBekannt',
  'fahrkosten',
  'heimfahrt',
  'nebenjob',
  'ehegatteBekannt',
  'ehegatteGruppe',
  'ehegatteEinkuenfte',
  'ehegatteSteuern',
  'situation',
  'eltern1Bekannt',
  'eltern1Gruppe',
  'eltern1Einkuenfte',
  'eltern1Steuern',
  'eltern2Bekannt',
  'eltern2Gruppe',
  'eltern2Einkuenfte',
  'eltern2Steuern',
  'geschwisterInAusbildung',
  'geschwisterSonstige',
] as const;
export type BabFeld = (typeof BAB_FELDER)[number];

/** Fragen des Elterngeld-Schritts, alle als Rohtext (schemas/elterngeld-fragen.ts) */
const ELTERNGELD_FELDER = [
  'person',
  'laufend',
  'mehrlinge',
  'einkommenUeberGrenze',
  'wochenstunden',
  'stundenAusnahme',
  'aufenthaltGesichert',
  'einkommensart',
  'andereLeistung',
  'mutterschaftsgeld',
  'nettoVorher',
  'nettoNachher',
  'variante',
] as const;
export type ElterngeldFeld = (typeof ELTERNGELD_FELDER)[number];

export interface WizardEingaben {
  /** immer mit genau einer Person der Rolle 'ich' an erster Stelle */
  personen: PersonEingaben[];
  plz: string;
  wohnort: string;
  /** amtlicher Gemeindeschluessel — nur noetig, wenn die PLZ mehrdeutig ist */
  gemeindeschluessel: string;
  bundesland: string;
  wohnverhaeltnis: 'miete' | 'eigentum';
  kaltmiete: string;
  nebenkosten: string;
  heizkosten: string;
  wohnflaeche: string;
  bafoeg: Record<BafoegFeld, string>;
  bab: Record<BabFeld, string>;
  elterngeld: Record<ElterngeldFeld, string>;
}

export interface WizardState {
  schritt: number;
  eingaben: WizardEingaben;
  interessierendeSysteme: SystemKey[];
  /** Gesetzt, wenn diese Angaben zu einer gespeicherten Prüfung gehoeren (SPEC.md 7) */
  gespeichert?: Gespeichert | undefined;
}

export type Gespeichert = Pick<GespeicherterHaushalt, 'id' | 'name' | 'geaendertAm'>;

/**
 * Kinder starten mit 0 Euro Einkommen und Kindergeld — der Regelfall. Wer davon
 * abweicht, ändert es; alle anderen tippen für ein Kind nur das Geburtsdatum.
 */
export function neuePerson(rolle: Rolle, id: string): PersonEingaben {
  const kind = rolle === 'kind';
  return {
    id,
    rolle,
    geburtsdatum: '',
    erwerbsstatusPrimaer: kind ? 'schulisch' : 'angestellt',
    bruttoMonatlich: kind ? '0' : '',
    nettoMonatlich: kind ? '0' : '',
    vermoegen: '0',
    sonderzahlungenJahr: '0',
    kindergeld: kind,
    erwerbsfaehigkeit: 'ja',
    merkzeichenG: false,
    rentenart: '',
    grundrentenzeiten33: '',
    zusatzrente: '0',
    schwanger: false,
    kindAusserhalb: false,
    // Für alle Personen gesetzt, damit die Weiter-Sperre nicht an Erwachsenen hängt
    unterhaltErhalten: '0',
    neuerPartner: false,
    unterhaltGezahlt: '0',
    unterhaltEmpfaenger: '',
    unterhaltFestgelegt: false,
  };
}

const leer = <F extends string>(felder: readonly F[]) =>
  Object.fromEntries(felder.map((feld) => [feld, ''])) as Record<F, string>;

export const LEERE_EINGABEN: WizardEingaben = {
  personen: [neuePerson('ich', 'p1')],
  plz: '',
  wohnort: '',
  gemeindeschluessel: '',
  bundesland: '',
  wohnverhaeltnis: 'miete',
  kaltmiete: '',
  nebenkosten: '',
  heizkosten: '',
  wohnflaeche: '',
  bafoeg: leer(BAFOEG_FELDER),
  bab: leer(BAB_FELDER),
  elterngeld: leer(ELTERNGELD_FELDER),
};

const ANFANG: WizardState = { schritt: 0, eingaben: LEERE_EINGABEN, interessierendeSysteme: [] };

/** Leistungen mit eigenem Schritt */
export type SystemSchritt = 'bafoeg' | 'bab' | 'elterngeld';

type Aktion =
  | { art: 'feldGeaendert'; feld: WohnFeld; wert: string }
  | { art: 'antwortGeaendert'; system: SystemSchritt; feld: string; wert: string }
  | { art: 'personGeaendert'; id: string; feld: PersonFeld; wert: string | boolean }
  | { art: 'personHinzugefuegt'; rolle: Rolle; id: string }
  | { art: 'personEntfernt'; id: string }
  | { art: 'systemUmgeschaltet'; system: SystemKey }
  | { art: 'weiter' }
  | { art: 'zurueck' }
  | { art: 'gesprungen'; schritt: number }
  | { art: 'geoeffnet'; state: WizardState }
  | { art: 'gespeichert'; gespeichert: Gespeichert | undefined }
  | { art: 'geleert' };

export function reduziere(state: WizardState, aktion: Aktion): WizardState {
  switch (aktion.art) {
    case 'feldGeaendert': {
      const eingaben = { ...state.eingaben, [aktion.feld]: aktion.wert };
      // Die Gemeinde gehoert zur Postleitzahl: eine alte Wahl wuerde sonst still
      // Mietstufe und zustaendige Stelle des vorigen Orts liefern
      if (aktion.feld === 'plz' && aktion.wert !== state.eingaben.plz)
        eingaben.gemeindeschluessel = '';
      return { ...state, eingaben };
    }
    case 'antwortGeaendert':
      return {
        ...state,
        eingaben: {
          ...state.eingaben,
          [aktion.system]: { ...state.eingaben[aktion.system], [aktion.feld]: aktion.wert },
        },
      };
    case 'personGeaendert':
      return mitPersonen(state, (personen) =>
        personen.map((p) => (p.id === aktion.id ? { ...p, [aktion.feld]: aktion.wert } : p)),
      );
    case 'personHinzugefuegt':
      // SPEC.md 8.1 — höchstens eine Partnerin oder ein Partner
      if (aktion.rolle === 'ich') return state;
      if (aktion.rolle === 'partner' && state.eingaben.personen.some((p) => p.rolle === 'partner'))
        return state;
      return mitPersonen(state, (personen) => [...personen, neuePerson(aktion.rolle, aktion.id)]);
    case 'personEntfernt':
      // Die antragstellende Person bleibt immer
      return mitPersonen(state, (personen) =>
        personen.filter((p) => p.id !== aktion.id || p.rolle === 'ich'),
      );
    case 'systemUmgeschaltet': {
      const gewaehlt = state.interessierendeSysteme.includes(aktion.system);
      return {
        ...state,
        interessierendeSysteme: gewaehlt
          ? state.interessierendeSysteme.filter((s) => s !== aktion.system)
          : [...state.interessierendeSysteme, aktion.system],
      };
    }
    case 'weiter':
      return { ...state, schritt: state.schritt + 1 };
    case 'zurueck':
      return { ...state, schritt: Math.max(0, state.schritt - 1) };
    case 'gesprungen':
      return { ...state, schritt: aktion.schritt };
    case 'geoeffnet':
      return aktion.state;
    case 'gespeichert':
      return { ...state, gespeichert: aktion.gespeichert };
    case 'geleert':
      return ANFANG;
  }
}

function mitPersonen(
  state: WizardState,
  aendere: (personen: PersonEingaben[]) => PersonEingaben[],
): WizardState {
  return { ...state, eingaben: { ...state.eingaben, personen: aendere(state.eingaben.personen) } };
}

export type WohnFeld = Exclude<keyof WizardEingaben, 'personen' | SystemSchritt>;

export interface WizardKontext extends WizardState {
  setzeFeld(feld: WohnFeld, wert: string): void;
  setzeAntwort<S extends SystemSchritt>(
    system: S,
    feld: keyof WizardEingaben[S] & string,
    wert: string,
  ): void;
  setzePerson(id: string, feld: PersonFeld, wert: string | boolean): void;
  fuegePersonHinzu(rolle: 'partner' | 'kind'): void;
  entfernePerson(id: string): void;
  schalteSystem(system: SystemKey): void;
  weiter(): void;
  zurueck(): void;
  springe(schritt: number): void;
  oeffne(haushalt: GespeicherterHaushalt, eingaben: WizardEingaben): void;
  setzeGespeichert(gespeichert: Gespeichert | undefined): void;
  leere(): void;
}

export const WizardContext = createContext<WizardKontext | undefined>(undefined);

export function WizardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduziere, undefined, ladeAusSession);

  const setzeFeld = useCallback((feld: WohnFeld, wert: string) => {
    dispatch({ art: 'feldGeaendert', feld, wert });
  }, []);
  const setzeAntwort = useCallback((system: SystemSchritt, feld: string, wert: string) => {
    dispatch({ art: 'antwortGeaendert', system, feld, wert });
  }, []);
  const setzePerson = useCallback((id: string, feld: PersonFeld, wert: string | boolean) => {
    dispatch({ art: 'personGeaendert', id, feld, wert });
  }, []);
  const fuegePersonHinzu = useCallback((rolle: 'partner' | 'kind') => {
    dispatch({ art: 'personHinzugefuegt', rolle, id: crypto.randomUUID() });
  }, []);
  const entfernePerson = useCallback((id: string) => dispatch({ art: 'personEntfernt', id }), []);
  const schalteSystem = useCallback((system: SystemKey) => {
    dispatch({ art: 'systemUmgeschaltet', system });
  }, []);
  const weiter = useCallback(() => dispatch({ art: 'weiter' }), []);
  const zurueck = useCallback(() => dispatch({ art: 'zurueck' }), []);
  const springe = useCallback((schritt: number) => dispatch({ art: 'gesprungen', schritt }), []);
  const oeffne = useCallback((haushalt: GespeicherterHaushalt, eingaben: WizardEingaben) => {
    const { id, name, geaendertAm, interessierendeSysteme } = haushalt;
    dispatch({
      art: 'geoeffnet',
      state: {
        schritt: 0,
        eingaben,
        interessierendeSysteme,
        gespeichert: { id, name, geaendertAm },
      },
    });
  }, []);
  const setzeGespeichert = useCallback((gespeichert: Gespeichert | undefined) => {
    dispatch({ art: 'gespeichert', gespeichert });
  }, []);
  const leere = useCallback(() => {
    leereSession();
    dispatch({ art: 'geleert' });
  }, []);

  // Seiteneffekt gehoert in einen Effekt, nicht in den Render-Rumpf
  useEffect(() => schreibeInSession(state), [state]);

  const wert = useMemo(
    () => ({
      ...state,
      setzeFeld,
      setzeAntwort,
      setzePerson,
      fuegePersonHinzu,
      entfernePerson,
      schalteSystem,
      weiter,
      zurueck,
      springe,
      oeffne,
      setzeGespeichert,
      leere,
    }),
    [
      state,
      setzeFeld,
      setzeAntwort,
      setzePerson,
      fuegePersonHinzu,
      entfernePerson,
      schalteSystem,
      weiter,
      zurueck,
      springe,
      oeffne,
      setzeGespeichert,
      leere,
    ],
  );

  return <WizardContext.Provider value={wert}>{children}</WizardContext.Provider>;
}

/** Aeltere Angaben kennen neuere Felder nicht — die bekommen ihren Anfangswert. */
export function ergaenze(alt: Partial<WizardEingaben> | GespeicherteEingaben): WizardEingaben {
  const eingaben = { ...LEERE_EINGABEN, ...(alt as Partial<WizardEingaben>) };
  return {
    ...eingaben,
    personen: eingaben.personen.map((p) => ({ ...neuePerson(p.rolle, p.id), ...p })),
    bafoeg: { ...LEERE_EINGABEN.bafoeg, ...eingaben.bafoeg },
    bab: { ...LEERE_EINGABEN.bab, ...eingaben.bab },
    elterngeld: { ...LEERE_EINGABEN.elterngeld, ...eingaben.elterngeld },
  };
}

function ladeAusSession(): WizardState {
  if (typeof sessionStorage === 'undefined') return ANFANG;
  try {
    const roh = sessionStorage.getItem(SPEICHER_SCHLUESSEL);
    if (!roh) return ANFANG;
    const gelesen = JSON.parse(roh) as Partial<WizardState>;
    // Ältere Einträge ohne `personen` (vor den Haushaltsmitgliedern) passen nicht mehr — neu anfangen
    if (!gelesen.eingaben?.personen?.length) return ANFANG;
    const interessierendeSysteme = gelesen.interessierendeSysteme ?? [];
    return {
      // Die Auswahl ist der erste Schritt: Ohne sie ginge es am Ende mit leerer Auswahl zum Report
      schritt: interessierendeSysteme.length > 0 ? (gelesen.schritt ?? 0) : 0,
      eingaben: ergaenze(gelesen.eingaben),
      interessierendeSysteme,
      gespeichert: gelesen.gespeichert,
    };
  } catch {
    // Ein kaputter Eintrag darf den Wizard nicht blockieren
    return ANFANG;
  }
}

function schreibeInSession(state: WizardState): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(state));
  } catch {
    // Privater Modus oder voller Speicher: der Wizard laeuft ohne Persistenz weiter
  }
}

/** Beim Verlassen des Reports wird aktiv geleert (architektur.md 6.1). */
export function leereSession(): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.removeItem(SPEICHER_SCHLUESSEL);
}
