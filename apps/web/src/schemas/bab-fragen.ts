import {
  BAB_ARTEN,
  BAFOEG_BERUFSGRUPPEN,
  BAFOEG_STAATSANGEHOERIGKEITEN,
  BAFOEG_WOHNEN,
  BabAntwortenSchema,
  ELTERNSITUATIONEN,
  JA_NEIN_UNSICHER,
  alterAmStichtag,
  type BabAntwortenWire,
} from '@eligibilitycheck/shared';
import type { BabFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';
import { bafoegFragen, bafoegPerson } from './bafoeg-fragen.js';

/**
 * Der BAB-Schritt (docs/module-specs/bab.md 7). `babFragen` ist die einzige Quelle dafuer, welche
 * Fragen erscheinen; was niemand sieht, geht nicht an die API.
 *
 * Felder, die der BAföG-Schritt fuer dieselbe Person schon zeigt, fragt dieser Schritt nicht noch
 * einmal: Ihr Wert kommt dann von dort (`babWert`).
 */

const JA_NEIN = ['ja', 'nein'] as const;
const VOLLJAEHRIG_AB = 18; // § 60 Abs. 2 Nr. 1 SGB III, nur fuer die Auswahl der Fragen

/** Antworten der Auswahlfragen; ohne Eintrag ist es ein Eingabefeld */
export const BAB_OPTIONEN: Partial<Record<BabFeld, readonly string[]>> = {
  art: BAB_ARTEN,
  wohnen: BAFOEG_WOHNEN,
  wohnheim: JA_NEIN,
  erste: JA_NEIN_UNSICHER,
  staat: BAFOEG_STAATSANGEHOERIGKEITEN,
  weitWeg: JA_NEIN_UNSICHER,
  verheiratet: JA_NEIN,
  frueherVerheiratet: JA_NEIN,
  sozialeGruende: JA_NEIN_UNSICHER,
  fahrkostenBekannt: JA_NEIN,
  situation: ELTERNSITUATIONEN,
  ehegatteBekannt: JA_NEIN,
  eltern1Bekannt: JA_NEIN,
  eltern2Bekannt: JA_NEIN,
  ehegatteGruppe: BAFOEG_BERUFSGRUPPEN,
  eltern1Gruppe: BAFOEG_BERUFSGRUPPEN,
  eltern2Gruppe: BAFOEG_BERUFSGRUPPEN,
};

/** Wer eine Ausbildung machen kann: ab 15, zuerst die mit Status Ausbildung */
export function babPersonen(eingaben: WizardEingaben, stichtag: string): PersonEingaben[] {
  const ab15 = eingaben.personen.filter((p) => alter(p, stichtag) >= 15);
  const inAusbildung = ab15.filter((p) => p.erwerbsstatusPrimaer === 'ausbildung');
  return inAusbildung.length > 0 ? inAusbildung : ab15;
}

export function babPerson(eingaben: WizardEingaben, stichtag: string): PersonEingaben | undefined {
  const personen = babPersonen(eingaben, stichtag);
  return personen.length === 1 ? personen[0] : personen.find((p) => p.id === eingaben.bab.person);
}

/** Felder, die der BAföG-Schritt fuer dieselbe Person schon zeigt */
function imBafoegSchritt(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): ReadonlySet<string> {
  const person = babPerson(eingaben, stichtag);
  if (!systeme.includes('bafoeg') || !person) return new Set();
  if (bafoegPerson(eingaben, stichtag)?.id !== person.id) return new Set();
  // Person und Art gehoeren jedem Schritt selbst
  return new Set(bafoegFragen(eingaben, stichtag).filter((f) => f !== 'person' && f !== 'art'));
}

/** Der Wert eines Felds: aus dem BAföG-Schritt, wenn er es fuer dieselbe Person zeigt */
export function babWert(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): (feld: BabFeld) => string {
  const geteilt = imBafoegSchritt(eingaben, stichtag, systeme);
  return (feld) =>
    geteilt.has(feld)
      ? eingaben.bafoeg[feld as keyof WizardEingaben['bafoeg']]
      : eingaben.bab[feld];
}

/** Alle Fragen, die fuer die Rechnung zaehlen — auch die, die der BAföG-Schritt schon stellt */
function babRelevant(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): BabFeld[] {
  const wert = babWert(eingaben, stichtag, systeme);
  const fragen: BabFeld[] = [];
  if (babPersonen(eingaben, stichtag).length !== 1) fragen.push('person');
  const person = babPerson(eingaben, stichtag);
  if (!person) return fragen;

  fragen.push('art');
  // Schulisch und berufsvorbereitend: nur ein Hinweis (bab.md 2.3, 5)
  if (wert('art') !== 'betrieblich') return fragen;
  const istKind = person.rolle === 'kind';
  if (istKind) return fragen; // wohnt bei den Eltern (§ 60 Abs. 1 Nr. 1)
  fragen.push('wohnen');
  if (wert('wohnen') === 'beiEltern') return fragen;

  fragen.push('wohnheim', 'erste', 'beginn', 'staat', 'weitWeg');
  const weit = wert('weitWeg');
  const hatPartner = eingaben.personen.some((p) => p.rolle === 'partner');
  if (hatPartner) fragen.push('verheiratet');
  const verheiratet = hatPartner && wert('verheiratet') === 'ja';
  const hatKind = eingaben.personen.some((p) => p.rolle === 'kind');
  const beginn = wert('beginn');
  const stand = istDatum(beginn) && beginn > stichtag ? beginn : stichtag;
  // § 60 Abs. 2 — Ausnahmen braucht nur, wer unter 18 ist und den Betrieb von den Eltern aus erreicht
  const ausnahmeGefragt = alter(person, stand) < VOLLJAEHRIG_AB && weit !== 'ja' && !hatKind;
  if (ausnahmeGefragt && !hatPartner) fragen.push('frueherVerheiratet');
  const warVerheiratet = verheiratet || wert('frueherVerheiratet') === 'ja';
  if (ausnahmeGefragt && !warVerheiratet) {
    fragen.push('sozialeGruende');
    // Erreichbar und keine Ausnahme: keine BAB (§ 60 Abs. 1 Nr. 2), keine weiteren Fragen
    if (weit === 'nein' && wert('sozialeGruende') === 'nein') return fragen;
  }

  fragen.push('fahrkostenBekannt');
  if (wert('fahrkostenBekannt') === 'ja') fragen.push('fahrkosten');
  if (weit === 'ja') fragen.push('heimfahrt');
  if (Number(person.bruttoMonatlich.replace(',', '.')) > 0) fragen.push('nebenjob');
  if (verheiratet) fragen.push(...einkommensfragen('ehegatte', wert));

  // Kein § 11 Abs. 3 BAföG: Die Eltern zaehlen immer (bab.md 4.1)
  fragen.push('situation');
  const situation = wert('situation');
  if (!situation || situation === 'keine') return fragen;
  fragen.push(...einkommensfragen('eltern1', wert));
  if (situation !== 'nurEinElternteil') fragen.push(...einkommensfragen('eltern2', wert));
  if (fragen.includes('eltern1Einkuenfte') || fragen.includes('eltern2Einkuenfte')) {
    fragen.push('geschwisterInAusbildung', 'geschwisterSonstige');
  }
  return fragen;
}

/** Die sichtbaren Fragen, in ihrer Reihenfolge */
export function babFragen(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): BabFeld[] {
  const geteilt = imBafoegSchritt(eingaben, stichtag, systeme);
  return babRelevant(eingaben, stichtag, systeme).filter((feld) => !geteilt.has(feld));
}

/** Darf leer bleiben: ohne Nebenjob gibt es nichts einzutragen */
export const BAB_OPTIONAL: readonly BabFeld[] = ['nebenjob'];

const einkommensfragen = (
  wer: 'ehegatte' | 'eltern1' | 'eltern2',
  wert: (feld: BabFeld) => string,
): BabFeld[] =>
  wert(`${wer}Bekannt`) === 'ja'
    ? [`${wer}Bekannt`, `${wer}Gruppe`, `${wer}Einkuenfte`, `${wer}Steuern`]
    : [`${wer}Bekannt`];

type Einkommen = NonNullable<BabAntwortenWire['ehegatte']>;

/** Die Antworten im Wire-Format: Betraege bleiben Euro, der Server wandelt sie. */
export function baueBabAntworten(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): BabAntwortenWire | undefined {
  const person = babPerson(eingaben, stichtag);
  if (!person) return undefined;
  const relevant = new Set(babRelevant(eingaben, stichtag, systeme));
  const roh = babWert(eingaben, stichtag, systeme);
  // Leere und ungueltige Werte meldet das Schema als Feldfehler — hier nur eine Verengung
  const wert = <T>(feld: BabFeld) => (relevant.has(feld) ? (roh(feld) as T) : undefined);
  const jaNein = (feld: BabFeld) =>
    relevant.has(feld) && roh(feld) ? roh(feld) === 'ja' : undefined;
  const einkommen = (wer: 'ehegatte' | 'eltern1' | 'eltern2'): Einkommen =>
    roh(`${wer}Bekannt`) === 'ja'
      ? {
          bekannt: true,
          gruppe: roh(`${wer}Gruppe`) as (typeof BAFOEG_BERUFSGRUPPEN)[number],
          einkuenfteJahrCent: roh(`${wer}Einkuenfte`),
          steuernJahrCent: roh(`${wer}Steuern`),
        }
      : { bekannt: false };
  const anzahl = (feld: BabFeld) => (relevant.has(feld) ? Number(roh(feld)) : 0);
  const wohnheim = jaNein('wohnheim');
  const verheiratet = jaNein('verheiratet');
  const frueherVerheiratet = jaNein('frueherVerheiratet');

  return {
    personId: person.id,
    art: roh('art') as BabAntwortenWire['art'],
    wohnen: wert('wohnen'),
    ...(wohnheim === undefined ? {} : { wohnheim }),
    ersteAusbildung: wert('erste'),
    beginn: wert('beginn'),
    staatsangehoerigkeit: wert('staat'),
    weitWeg: wert('weitWeg'),
    ...(verheiratet === undefined ? {} : { verheiratet }),
    ...(frueherVerheiratet === undefined ? {} : { frueherVerheiratet }),
    sozialeGruende: wert('sozialeGruende'),
    ...(relevant.has('fahrkostenBekannt') && roh('fahrkostenBekannt')
      ? {
          fahrkosten:
            roh('fahrkostenBekannt') === 'ja'
              ? { bekannt: true, monatCent: roh('fahrkosten') }
              : { bekannt: false },
        }
      : {}),
    heimfahrtCent: wert('heimfahrt'),
    ...(relevant.has('nebenjob') && roh('nebenjob') ? { nebenjobCent: roh('nebenjob') } : {}),
    ...(relevant.has('ehegatteBekannt') ? { ehegatte: einkommen('ehegatte') } : {}),
    ...(relevant.has('situation')
      ? {
          eltern: {
            situation: roh('situation') as (typeof ELTERNSITUATIONEN)[number],
            teile: (['eltern1', 'eltern2'] as const)
              .filter((wer) => relevant.has(`${wer}Bekannt`))
              .map(einkommen),
            geschwisterInAusbildung: anzahl('geschwisterInAusbildung'),
            geschwisterSonstige: anzahl('geschwisterSonstige'),
          },
        }
      : {}),
  };
}

const PFAD_ZU_FELD: Record<string, BabFeld> = {
  personId: 'person',
  ersteAusbildung: 'erste',
  staatsangehoerigkeit: 'staat',
  monatCent: 'fahrkosten',
  heimfahrtCent: 'heimfahrt',
  nebenjobCent: 'nebenjob',
};

/** Feldfehler je Frage, aus demselben Schema wie im Server */
export function babFehler(
  eingaben: WizardEingaben,
  stichtag: string,
  systeme: readonly string[],
): Partial<Record<BabFeld, string>> {
  const antworten = baueBabAntworten(eingaben, stichtag, systeme);
  const ergebnis = BabAntwortenSchema.safeParse(antworten);
  if (!antworten || ergebnis.success) return {};
  const fehler: Partial<Record<BabFeld, string>> = {};
  for (const { path, message } of ergebnis.error.issues) {
    const letztes = String(path.at(-1));
    const kurz = letztes.replace(/JahrCent$/, '');
    const gross = kurz.charAt(0).toUpperCase() + kurz.slice(1);
    const feld =
      path[0] === 'ehegatte'
        ? (`ehegatte${gross}` as BabFeld)
        : path[1] === 'teile'
          ? (`eltern${Number(path[2]) + 1}${gross}` as BabFeld)
          : (PFAD_ZU_FELD[letztes] ?? (letztes as BabFeld));
    fehler[feld] ??= message;
  }
  return fehler;
}

const istDatum = (wert: string) => /^\d{4}-\d{2}-\d{2}$/.test(wert);

function alter(person: PersonEingaben, stichtag: string): number {
  return istDatum(person.geburtsdatum) ? alterAmStichtag(person.geburtsdatum, stichtag) : 0;
}
