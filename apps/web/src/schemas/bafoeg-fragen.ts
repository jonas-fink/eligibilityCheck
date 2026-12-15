import {
  AUSBILDUNGSARTEN,
  BAFOEG_BERUFSGRUPPEN,
  BAFOEG_STAATSANGEHOERIGKEITEN,
  BAFOEG_VERSICHERUNGEN,
  BAFOEG_WOHNEN,
  BafoegAntwortenSchema,
  ELTERNSITUATIONEN,
  JA_NEIN_UNSICHER,
  alterAmStichtag,
  type BafoegAntwortenWire,
} from '@eligibilitycheck/shared';
import type { BafoegFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';

/**
 * Der BAföG-Schritt (docs/module-specs/bafoeg.md 2). `bafoegFragen` ist die einzige Quelle dafuer,
 * welche Fragen erscheinen: Anzeige, Weiter-Sperre und Anfrage an die API haengen daran. Was
 * niemand sieht, geht nicht an die API.
 */

const JA_NEIN = ['ja', 'nein'] as const;

/** Antworten der Auswahlfragen; ohne Eintrag ist es ein Eingabefeld */
export const BAFOEG_OPTIONEN: Partial<Record<BafoegFeld, readonly string[]>> = {
  art: AUSBILDUNGSARTEN,
  wohnen: BAFOEG_WOHNEN,
  versicherung: BAFOEG_VERSICHERUNGEN,
  staat: BAFOEG_STAATSANGEHOERIGKEITEN,
  regulaer: JA_NEIN_UNSICHER,
  ausnahmeAb45: JA_NEIN_UNSICHER,
  schulweg: JA_NEIN_UNSICHER,
  gearbeitet: JA_NEIN_UNSICHER,
  verheiratet: JA_NEIN,
  situation: ELTERNSITUATIONEN,
  ehegatteBekannt: JA_NEIN,
  eltern1Bekannt: JA_NEIN,
  eltern2Bekannt: JA_NEIN,
  ehegatteGruppe: BAFOEG_BERUFSGRUPPEN,
  eltern1Gruppe: BAFOEG_BERUFSGRUPPEN,
  eltern2Gruppe: BAFOEG_BERUFSGRUPPEN,
};

/** Wer eine Ausbildung machen kann: ab 15, zuerst die mit passendem Status */
export function bafoegPersonen(eingaben: WizardEingaben, stichtag: string): PersonEingaben[] {
  const ab15 = eingaben.personen.filter((p) => alter(p, stichtag) >= 15);
  const inAusbildung = ab15.filter((p) =>
    ['studium', 'schulisch', 'ausbildung'].includes(p.erwerbsstatusPrimaer),
  );
  return inAusbildung.length > 0 ? inAusbildung : ab15;
}

export function bafoegPerson(
  eingaben: WizardEingaben,
  stichtag: string,
): PersonEingaben | undefined {
  const personen = bafoegPersonen(eingaben, stichtag);
  return personen.length === 1
    ? personen[0]
    : personen.find((p) => p.id === eingaben.bafoeg.person);
}

const einkommensfragen = (
  wer: 'ehegatte' | 'eltern1' | 'eltern2',
  b: WizardEingaben['bafoeg'],
): BafoegFeld[] =>
  b[`${wer}Bekannt`] === 'ja'
    ? [`${wer}Bekannt`, `${wer}Gruppe`, `${wer}Einkuenfte`, `${wer}Steuern`]
    : [`${wer}Bekannt`];

/** Die sichtbaren Fragen, in ihrer Reihenfolge */
export function bafoegFragen(eingaben: WizardEingaben, stichtag: string): BafoegFeld[] {
  const b = eingaben.bafoeg;
  const fragen: BafoegFeld[] = [];
  if (bafoegPersonen(eingaben, stichtag).length !== 1) fragen.push('person');
  const person = bafoegPerson(eingaben, stichtag);
  if (!person) return fragen;

  fragen.push('art');
  // Klare Absagen: keine weiteren Fragen
  if (!b.art || b.art === 'teilzeit' || b.art === 'betrieblich') return fragen;
  const istKind = person.rolle === 'kind';
  if (!istKind) fragen.push('wohnen');
  if (b.art === 'schuleAllgemein' && (istKind || b.wohnen === 'beiEltern')) return fragen;

  fragen.push('beginn');
  const alterBeiBeginn = istDatum(b.beginn) ? alter(person, b.beginn) : 0;
  if (alterBeiBeginn >= 45) {
    fragen.push('ausnahmeAb45');
    if (b.ausnahmeAb45 === 'nein') return fragen;
  }
  fragen.push('versicherung', 'staat');
  if (b.staat === 'andere') return fragen;
  if (b.art === 'hochschule') fragen.push('regulaer');

  const hatPartner = !istKind && eingaben.personen.some((p) => p.rolle === 'partner');
  if (hatPartner) fragen.push('verheiratet');
  const verheiratet = hatPartner && b.verheiratet === 'ja';
  if (verheiratet) fragen.push(...einkommensfragen('ehegatte', b));
  const hatKind = !istKind && eingaben.personen.some((p) => p.rolle === 'kind');
  if (b.art === 'schuleAllgemein' && !verheiratet && !hatKind) fragen.push('schulweg');

  // § 11 Abs. 3 BAföG — ohne Blick auf die Eltern
  if (b.art === 'abendgymnasiumKolleg' || alterBeiBeginn >= 30) return fragen;
  fragen.push('gearbeitet');
  if (!b.gearbeitet || b.gearbeitet === 'ja') return fragen;
  fragen.push('situation');
  if (!b.situation || b.situation === 'keine') return fragen;
  fragen.push(...einkommensfragen('eltern1', b));
  if (b.situation !== 'nurEinElternteil') fragen.push(...einkommensfragen('eltern2', b));
  // Ohne bekanntes Einkommen aendern Geschwister nichts
  if (fragen.includes('eltern1Einkuenfte') || fragen.includes('eltern2Einkuenfte')) {
    fragen.push('geschwisterInAusbildung', 'geschwisterSonstige');
  }
  return fragen;
}

type Einkommen = NonNullable<BafoegAntwortenWire['ehegatte']>;

/** Die Antworten im Wire-Format: Betraege bleiben Euro, der Server wandelt sie. */
export function baueBafoegAntworten(
  eingaben: WizardEingaben,
  stichtag: string,
): BafoegAntwortenWire | undefined {
  const person = bafoegPerson(eingaben, stichtag);
  if (!person) return undefined;
  const sichtbar = new Set(bafoegFragen(eingaben, stichtag));
  const b = eingaben.bafoeg;
  // Leere und ungueltige Werte meldet das Schema als Feldfehler — hier nur eine Verengung
  const wert = <T>(feld: BafoegFeld) => (sichtbar.has(feld) ? (b[feld] as T) : undefined);
  const einkommen = (wer: 'ehegatte' | 'eltern1' | 'eltern2'): Einkommen =>
    b[`${wer}Bekannt`] === 'ja'
      ? {
          bekannt: true,
          gruppe: b[`${wer}Gruppe`] as (typeof BAFOEG_BERUFSGRUPPEN)[number],
          einkuenfteJahrCent: b[`${wer}Einkuenfte`],
          steuernJahrCent: b[`${wer}Steuern`],
        }
      : { bekannt: false };
  const anzahl = (feld: BafoegFeld) => (sichtbar.has(feld) ? Number(b[feld]) : 0);

  return {
    personId: person.id,
    ausbildungsart: b.art as BafoegAntwortenWire['ausbildungsart'],
    beginn: wert('beginn'),
    wohnen: wert('wohnen'),
    krankenversicherung: wert('versicherung'),
    staatsangehoerigkeit: wert('staat'),
    regulaer: wert('regulaer'),
    ausnahmeAb45: wert('ausnahmeAb45'),
    schulwegOderEheFrueher: wert('schulweg'),
    vorherGearbeitet: wert('gearbeitet'),
    ...(sichtbar.has('verheiratet') ? { verheiratet: b.verheiratet === 'ja' } : {}),
    ...(sichtbar.has('ehegatteBekannt') ? { ehegatte: einkommen('ehegatte') } : {}),
    ...(sichtbar.has('situation')
      ? {
          eltern: {
            situation: b.situation as (typeof ELTERNSITUATIONEN)[number],
            teile: (['eltern1', 'eltern2'] as const)
              .filter((wer) => sichtbar.has(`${wer}Bekannt`))
              .map(einkommen),
            geschwisterInAusbildung: anzahl('geschwisterInAusbildung'),
            geschwisterSonstige: anzahl('geschwisterSonstige'),
          },
        }
      : {}),
  };
}

const PFAD_ZU_FELD: Record<string, string> = {
  ausbildungsart: 'art',
  krankenversicherung: 'versicherung',
  staatsangehoerigkeit: 'staat',
  schulwegOderEheFrueher: 'schulweg',
  vorherGearbeitet: 'gearbeitet',
  personId: 'person',
};

/** Feldfehler je Frage, aus demselben Schema wie im Server */
export function bafoegFehler(
  eingaben: WizardEingaben,
  stichtag: string,
): Partial<Record<BafoegFeld, string>> {
  const antworten = baueBafoegAntworten(eingaben, stichtag);
  const ergebnis = BafoegAntwortenSchema.safeParse(antworten);
  if (!antworten || ergebnis.success) return {};
  const fehler: Partial<Record<BafoegFeld, string>> = {};
  for (const { path, message } of ergebnis.error.issues) {
    const letztes = String(path.at(-1)).replace(/JahrCent$/, '');
    const gross = letztes.charAt(0).toUpperCase() + letztes.slice(1);
    const feld = (
      path[0] === 'ehegatte'
        ? `ehegatte${gross}`
        : path[1] === 'teile'
          ? `eltern${Number(path[2]) + 1}${gross}`
          : (PFAD_ZU_FELD[letztes] ?? letztes)
    ) as BafoegFeld;
    fehler[feld] ??= message;
  }
  return fehler;
}

const istDatum = (wert: string) => /^\d{4}-\d{2}-\d{2}$/.test(wert);

function alter(person: PersonEingaben, stichtag: string): number {
  return istDatum(person.geburtsdatum) ? alterAmStichtag(person.geburtsdatum, stichtag) : 0;
}
