import {
  alterAmStichtag,
  type BabAntworten,
  type BafoegAntworten,
  type BildungUndTeilhabeHinweis,
  type ButKind,
  type ButRechtsweg,
  type EligibilityResult,
  type FolgeleistungHinweis,
  type HaushaltEingabe,
  type RundfunkbeitragHinweis,
  type StudienstarthilfeHinweis,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { alleRechtsstaende, ladeKonstanten, type Konstanten } from './constants/index.js';

/**
 * Folgeleistungen (SPEC.md 6.5.7, docs/module-specs/folgeleistungen.md).
 *
 * Kein Modul: Es gibt keinen Status, keinen `SystemKey` und keine Rechnung. Die Funktion liest die
 * fertigen Ergebnisse und den Haushalt und sagt, welche Leistung am Bezug einer Grundleistung
 * haengen KANN. Ob die Grundleistung bezogen wird, wissen wir nicht — deshalb liefert sie Daten
 * fuer einen Bedingungssatz und nie eine Zusage.
 *
 * Rein wie die Rule-Module (docs/konventionen.md 6): Der Stichtag kommt mit dem Haushalt herein,
 * die Werte aus dem Konstanten-Set.
 */
export interface FolgeleistungsEingabe {
  readonly ergebnisse: readonly EligibilityResult[];
  readonly haushalt: HaushaltEingabe;
  readonly systemSpecificAnswers?: Readonly<Record<string, unknown>>;
  readonly rechtsstandVersion: string;
}

export function ermittleFolgeleistungen(eingabe: FolgeleistungsEingabe): FolgeleistungHinweis[] {
  const konstanten = ladeKonstanten(eingabe.rechtsstandVersion);
  const kontext: Kontext = {
    haushalt: eingabe.haushalt,
    stichtag: eingabe.haushalt.pruefungsStichtag,
    konstanten,
    ergebnis: (system) => eingabe.ergebnisse.find((e) => e.system === system),
    bafoeg: eingabe.systemSpecificAnswers?.['bafoeg'] as BafoegAntworten | undefined,
    bab: eingabe.systemSpecificAnswers?.['bab'] as BabAntworten | undefined,
  };
  return [studienstarthilfe(kontext), bildungUndTeilhabe(kontext), rundfunkbeitrag(kontext)].filter(
    (h): h is FolgeleistungHinweis => h !== undefined,
  );
}

interface Kontext {
  readonly haushalt: HaushaltEingabe;
  readonly stichtag: string;
  readonly konstanten: Konstanten;
  readonly ergebnis: (system: SystemKey) => EligibilityResult | undefined;
  /** schon an der API-Grenze geparst (PruefungRequestSchema) */
  readonly bafoeg: BafoegAntworten | undefined;
  readonly bab: BabAntworten | undefined;
}

/**
 * SPEC.md 6.5.7 — Auslöser ist `ja` oder `vielleicht`. `nachrangig` zaehlt nicht: Die vorrangige
 * Leistung traegt den Ausloeser dann selbst.
 */
function istAusgeloest(ergebnis: EligibilityResult | undefined): ergebnis is EligibilityResult {
  return ergebnis?.eligible === 'ja' || ergebnis?.eligible === 'vielleicht';
}

// ---------------------------------------------------------------------------
// Studienstarthilfe — §§ 56–56b BAföG (folgeleistungen.md 2)
// ---------------------------------------------------------------------------

function studienstarthilfe(k: Kontext): StudienstarthilfeHinweis | undefined {
  const regel = k.konstanten.folgeleistungen.studienstarthilfe;
  const antworten = k.bafoeg;
  // Ohne BAföG-Schritt kein Beginn und keine Ausbildungsart: kein Hinweis (folgeleistungen.md 7 Nr. 4)
  if (!antworten?.beginn) return undefined;
  const { beginn } = antworten;
  const person = k.haushalt.mitglieder.find((m) => m.id === antworten.personId);
  if (!person) return undefined;

  // § 56 Abs. 1 S. 1 i.V.m. § 2 Abs. 1 S. 1 Nr. 6 — Hochschule, Vollzeit (Teilzeit ist eine eigene Art)
  if (antworten.ausbildungsart !== 'hochschule') return undefined;
  // § 56 Abs. 1 S. 1 — das 25. Lebensjahr bei Beginn des Ausbildungsabschnitts noch nicht vollendet
  if (alterAmStichtag(person.geburtsdatum, beginn) >= regel.unterJahren) return undefined;
  // § 56 Abs. 3 S. 1 — bis zum Ende des Monats, der auf den Monat des Ausbildungsbeginns folgt
  const antragBis = letzterTagDesMonats(monatPlus(beginn.slice(0, 7), 1));
  if (k.stichtag > antragBis) return undefined;

  // § 56 Abs. 1 S. 2 Nr. 1–3, 7, 8 — in der Reihenfolge der Spec (2.4). Der BAföG-Status zaehlt
  // nicht (§ 56 Abs. 2: keine Pruefung von Staatsangehoerigkeit, Einkommen und Vermoegen).
  const ausgeloestDurch = (
    ['buergergeld', 'grundsicherung', 'kinderzuschlag', 'wohngeld'] as const
  ).filter((system) => {
    const ergebnis = k.ergebnis(system);
    if (!istAusgeloest(ergebnis)) return false;
    // Nr. 7: Kinderzuschlag „selbst oder ihre Eltern fuer sie“. Ohne Teilbetraege bleibt es bei
    // der Bedingung „fuer dich“ im Text.
    if (system === 'kinderzuschlag' && ergebnis.teilbetraege) {
      return ergebnis.teilbetraege.some((t) => t.personId === person.id);
    }
    return true;
  });
  if (!isNichtLeer(ausgeloestDurch)) return undefined;

  const bezugsmonat = monatPlus(beginn.slice(0, 7), -1);
  return {
    id: 'studienstarthilfe',
    ausgeloestDurch,
    link: regel.link,
    personId: person.id,
    einmaligCent: regel.einmaligCent,
    bezugsmonat,
    bezugsmonatVorbei: bezugsmonat < k.stichtag.slice(0, 7),
    antragBis,
  };
}

// ---------------------------------------------------------------------------
// Bildung und Teilhabe — § 28 SGB II, § 6b BKGG (folgeleistungen.md 3)
// ---------------------------------------------------------------------------

/**
 * Rechtsweg, erste passende Zeile (folgeleistungen.md 3.4). `grundsicherung` (SGB XII, 4. Kapitel)
 * loest nicht aus: Kinder bekommen dort keine Grundsicherung.
 */
const BUT_AUSLOESER = [
  ['buergergeld', 'sgb2'],
  ['kinderzuschlag', 'bkggKinderzuschlag'],
  ['wohngeld', 'bkggWohngeld'],
] as const satisfies readonly (readonly [SystemKey, ButRechtsweg])[];

function bildungUndTeilhabe(k: Kontext): BildungUndTeilhabeHinweis | undefined {
  const regel = k.konstanten.folgeleistungen.bildungUndTeilhabe;
  const treffer = BUT_AUSLOESER.filter(([system]) => istAusgeloest(k.ergebnis(system)));
  const ersterTreffer = treffer[0];
  if (!ersterTreffer) return undefined;
  const rechtsweg = ersterTreffer[1];
  const bkgg = rechtsweg !== 'sgb2';

  const termine = schulbedarfUeberAlleSets();
  const naechster = termine.find((t) => t.faelligAm >= k.stichtag);

  // § 6b Abs. 1 Nr. 1 BKGG: Kinderzuschlag fuer EIN Kind genuegt — es zaehlen alle Kinder im Haushalt
  const kinder = k.haushalt.mitglieder.flatMap((kind): ButKind[] => {
    if (!kind.istKind) return [];
    const alter = alterAmStichtag(kind.geburtsdatum, k.stichtag);
    const schulisch = kind.erwerbsstatusPrimaer === 'schulisch';
    // § 28 Abs. 1 S. 2 SGB II — unter 25, Schule, keine Ausbildungsverguetung. Bei `ausbildung`
    // oder `angestellt` kein Bildungsteil (entschieden 2026-12-19, folgeleistungen.md 7 Nr. 6)
    const bildung = schulisch && alter < regel.bildungUnterJahren;
    // § 28 Abs. 7 S. 1 SGB II — unter 18
    const teilhabe = alter < regel.teilhabeUnterJahren;
    if (!bildung && !teilhabe) return [];
    return [
      {
        personId: kind.id,
        bildung,
        ...(bildung && naechster
          ? {
              schulbedarf: {
                faelligAm: naechster.faelligAm,
                betragCent: naechster.betragCent,
                bestaetigt: naechster.bestaetigt,
              },
            }
          : {}),
        ...(teilhabe ? { teilhabePauschaleCent: regel.teilhabeMonatlichCent } : {}),
        // § 28 Abs. 2 S. 2, Abs. 6 S. 1 Nr. 2 — Kita und Tagespflege; wir fragen das nicht
        kitaBedingung: !schulisch && alter < regel.kitaBedingungUnterJahren,
        // § 6b Abs. 1 BKGG verlangt den Kindergeld-ANSPRUCH; das Feld fragt den Bezug
        kindergeldBedingung: bkgg && kind.kindergeldWirdBezogen === false,
      },
    ];
  });
  if (!isNichtLeer(kinder)) return undefined;

  // § 6b Abs. 2a BKGG — der zuletzt faellig gewordene Schulbedarf verjaehrt zwoelf Monate nach
  // Ablauf seines Monats
  const letzter = termine.filter((t) => t.faelligAm < k.stichtag).at(-1);
  const bis =
    letzter &&
    letzterTagDesMonats(monatPlus(letzter.faelligAm.slice(0, 7), regel.verjaehrungMonate));
  const nachholbar =
    letzter && bis && bis >= k.stichtag && kinder.some((kind) => kind.bildung)
      ? { schulbedarf: { faelligAm: letzter.faelligAm, bis } }
      : {};

  return {
    id: 'bildungUndTeilhabe',
    ausgeloestDurch: treffer.map(([system]) => system),
    link: regel.link,
    rechtsweg,
    kinder,
    ...(bkgg ? { verjaehrung: { monate: regel.verjaehrungMonate, ...nachholbar } } : {}),
  };
}

/**
 * Die Teilbetraege aller Sets, aufsteigend. Der naechste kann schon im Set des Folgejahres stehen
 * (im Dezember 2026 ist es der vom Februar 2027).
 */
function schulbedarfUeberAlleSets() {
  return alleRechtsstaende()
    .flatMap((set) => set.folgeleistungen.bildungUndTeilhabe.schulbedarf)
    .sort((a, b) => a.faelligAm.localeCompare(b.faelligAm));
}

// ---------------------------------------------------------------------------
// Befreiung vom Rundfunkbeitrag — § 4 RBStV (folgeleistungen.md 4)
// ---------------------------------------------------------------------------

function rundfunkbeitrag(k: Kontext): RundfunkbeitragHinweis | undefined {
  const regel = k.konstanten.folgeleistungen.rundfunkbeitrag;
  const personFuer = (system: 'bafoeg' | 'bab') =>
    k.haushalt.mitglieder.find((m) => m.id === k[system]?.personId);

  // § 4 Abs. 1 Nr. 3 (vom Beitragsservice auf das Grundsicherungsgeld angewandt), Nr. 2, Nr. 5a, b.
  // Wohngeld und Kinderzuschlag befreien nicht.
  const ausgeloestDurch = (['buergergeld', 'grundsicherung', 'bafoeg', 'bab'] as const).filter(
    (system) => {
      if (!istAusgeloest(k.ergebnis(system))) return false;
      if (system !== 'bafoeg' && system !== 'bab') return true;
      // Nr. 5: nur „nicht bei den Eltern wohnende Empfaenger“. Wohnung im Eigentum der Eltern:
      // nicht bestaetigt, deshalb kein Hinweis (folgeleistungen.md 4.2, bab.md 9). Die BAB setzt
      // Wohnen ausserhalb ohnehin voraus (bab.md 6.4).
      const person = personFuer(system);
      return person !== undefined && !person.istKind && k[system]?.wohnen === 'eigene';
    },
  );
  if (!isNichtLeer(ausgeloestDurch)) return undefined;

  // § 4 Abs. 6 S. 2 — nur wenn die Grundsicherung allein im Grenzbereich liegt
  const sozialhilfe = ausgeloestDurch.filter((s) => s !== 'bafoeg' && s !== 'bab');
  const haertefall =
    sozialhilfe.length > 0 && sozialhilfe.every((s) => k.ergebnis(s)?.eligible === 'vielleicht');

  // Steht BAföG oder BAB vorn, gilt die Befreiung nur dieser Person (und Ehe-/Lebenspartner)
  const erste = ausgeloestDurch[0];
  const foerderPerson = erste === 'bafoeg' || erste === 'bab' ? personFuer(erste) : undefined;
  return {
    id: 'rundfunkbeitrag',
    ausgeloestDurch,
    link: regel.link,
    ...(foerderPerson ? { personId: foerderPerson.id } : {}),
    haertefall,
    ...(regel.beitrag ? { beitrag: regel.beitrag } : {}),
    rueckwirkungJahre: regel.rueckwirkungJahre,
  };
}

// ---------------------------------------------------------------------------
// Kalender — ohne `Date`, nur Kalenderarithmetik (konventionen.md 5)
// ---------------------------------------------------------------------------

function isNichtLeer<T>(liste: readonly T[]): liste is [T, ...T[]] {
  return liste.length > 0;
}

/** "2027-04" + 1 -> "2027-05"; "2027-01" - 1 -> "2026-12" */
export function monatPlus(monat: string, anzahl: number): string {
  const index = Number(monat.slice(0, 4)) * 12 + Number(monat.slice(5, 7)) - 1 + anzahl;
  const jahr = Math.floor(index / 12);
  return `${jahr}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** "2028-02" -> "2028-02-29" */
export function letzterTagDesMonats(monat: string): string {
  const jahr = Number(monat.slice(0, 4));
  const m = Number(monat.slice(5, 7));
  const schaltjahr = (jahr % 4 === 0 && jahr % 100 !== 0) || jahr % 400 === 0;
  const tage = m === 2 ? (schaltjahr ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
  return `${monat}-${tage}`;
}
