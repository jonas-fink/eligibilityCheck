import {
  ELTERNGELD_ANDERE_LEISTUNGEN,
  ELTERNGELD_EINKOMMENSARTEN,
  ELTERNGELD_LAUFEND,
  ELTERNGELD_VARIANTEN,
  ElterngeldAntwortenSchema,
  JA_NEIN_UNSICHER,
  juengsteKinder,
  lebensmonatAm,
  type ElterngeldAntwortenWire,
} from '@eligibilitycheck/shared';
import type { ElterngeldFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';

/**
 * Der Elterngeld-Schritt (docs/module-specs/elterngeld.md 2). `elterngeldFragen` ist die einzige
 * Quelle dafuer, welche Fragen erscheinen: Anzeige, Weiter-Sperre und Anfrage an die API haengen
 * daran. Was niemand sieht, geht nicht an die API.
 *
 * Die Grenzen hier steuern nur die Fragen; ob ein Anspruch besteht, entscheidet die API.
 */

const JA_NEIN = ['ja', 'nein'] as const;

/** Antworten der Auswahlfragen; ohne Eintrag ist es ein Eingabefeld */
export const ELTERNGELD_OPTIONEN: Partial<Record<ElterngeldFeld, readonly string[]>> = {
  laufend: ELTERNGELD_LAUFEND,
  mehrlinge: JA_NEIN,
  einkommenUeberGrenze: JA_NEIN_UNSICHER,
  stundenAusnahme: JA_NEIN,
  aufenthaltGesichert: JA_NEIN,
  einkommensart: ELTERNGELD_EINKOMMENSARTEN,
  andereLeistung: ELTERNGELD_ANDERE_LEISTUNGEN,
  mutterschaftsgeld: JA_NEIN,
  variante: ELTERNGELD_VARIANTEN,
};

export const elterngeldPersonen = (eingaben: WizardEingaben): PersonEingaben[] =>
  eingaben.personen.filter((p) => p.rolle !== 'kind');

export function elterngeldPerson(eingaben: WizardEingaben): PersonEingaben | undefined {
  const personen = elterngeldPersonen(eingaben);
  return personen.length === 1
    ? personen[0]
    : personen.find((p) => p.id === eingaben.elterngeld.person);
}

/** Die juengsten Kinder im Haushalt, oder warum es nichts zu fragen gibt */
export function elterngeldKind(
  eingaben: WizardEingaben,
  stichtag: string,
):
  | { juengste: PersonEingaben[]; geburt: string; lebensmonat: number }
  | { ohneFragen: 'keinKind' | 'reform' } {
  const juengste = juengsteKinder(eingaben.personen.filter((p) => p.rolle === 'kind'));
  const geburt = juengste[0]?.geburtsdatum;
  if (!geburt) return { ohneFragen: 'keinKind' };
  const lebensmonat = lebensmonatAm(geburt, stichtag);
  if (geburt >= '2027-11-01') return { ohneFragen: 'reform' };
  return lebensmonat > 32 ? { ohneFragen: 'keinKind' } : { juengste, geburt, lebensmonat };
}

/** Durchschnittliche Wochenstunden; "32,5" ist erlaubt, leer ist keine 0 */
const stunden = (wert: string) => (wert.trim() ? Number(wert.replace(',', '.')) : NaN);

/** Die sichtbaren Fragen, in ihrer Reihenfolge. Nach einer klaren Absage kommt keine mehr. */
export function elterngeldFragen(eingaben: WizardEingaben, stichtag: string): ElterngeldFeld[] {
  const a = eingaben.elterngeld;
  const kind = elterngeldKind(eingaben, stichtag);
  if ('ohneFragen' in kind) return [];
  const fragen: ElterngeldFeld[] = [];
  if (elterngeldPersonen(eingaben).length > 1) fragen.push('person');
  if (!elterngeldPerson(eingaben)) return fragen;

  fragen.push('laufend');
  // Aelteres Recht rechnen wir nicht; ab dem 19. Lebensmonat ist es fuer einen neuen Antrag zu spaet
  if (!a.laufend || kind.geburt < '2025-05-01') return fragen;
  if (kind.lebensmonat > 18 && a.laufend === 'nein') return fragen;
  if (kind.juengste.length > 1) fragen.push('mehrlinge');
  fragen.push('einkommenUeberGrenze');
  if (!a.einkommenUeberGrenze || a.einkommenUeberGrenze === 'ja') return fragen;
  fragen.push('wochenstunden');
  if (stunden(a.wochenstunden) > 32) {
    fragen.push('stundenAusnahme');
    if (a.stundenAusnahme !== 'ja') return fragen;
  }
  fragen.push('aufenthaltGesichert');
  if (a.aufenthaltGesichert !== 'ja') return fragen;
  fragen.push('einkommensart');
  if (a.einkommensart !== 'nurLohn') return fragen;
  fragen.push('andereLeistung');
  if (a.andereLeistung !== 'keine') return fragen;

  if (kind.lebensmonat <= 14) fragen.push('mutterschaftsgeld');
  fragen.push('nettoVorher');
  if (stunden(a.wochenstunden) > 0) fragen.push('nettoNachher');
  // Ab dem 15. Lebensmonat laeuft nur noch ElterngeldPlus weiter, im 18. geht auch neu nur das
  if (kind.lebensmonat <= (a.laufend === 'nein' ? 17 : 14)) fragen.push('variante');
  return fragen;
}

/** Die Antworten im Wire-Format: Betraege bleiben Euro, der Server wandelt sie. */
export function baueElterngeldAntworten(
  eingaben: WizardEingaben,
  stichtag: string,
): ElterngeldAntwortenWire | undefined {
  const person = elterngeldPerson(eingaben);
  const sichtbar = new Set(elterngeldFragen(eingaben, stichtag));
  if (!person || sichtbar.size === 0) return undefined;
  const a = eingaben.elterngeld;
  // Leere und ungueltige Werte meldet das Schema als Feldfehler — hier nur eine Verengung
  const wert = <T>(feld: ElterngeldFeld) => (sichtbar.has(feld) ? (a[feld] as T) : undefined);
  const jaNein = (feld: ElterngeldFeld) => (sichtbar.has(feld) ? a[feld] === 'ja' : undefined);
  return {
    personId: person.id,
    laufend: wert('laufend'),
    mehrlinge: jaNein('mehrlinge'),
    einkommenUeberGrenze: wert('einkommenUeberGrenze'),
    wochenstunden: sichtbar.has('wochenstunden') ? stunden(a.wochenstunden) : undefined,
    stundenAusnahme: jaNein('stundenAusnahme'),
    aufenthaltGesichert: jaNein('aufenthaltGesichert'),
    einkommensart: wert('einkommensart'),
    andereLeistung: wert('andereLeistung'),
    mutterschaftsgeld: jaNein('mutterschaftsgeld'),
    nettoVorherCent: wert('nettoVorher'),
    nettoNachherCent: wert('nettoNachher'),
    variante: wert('variante'),
  };
}

/** Feldfehler je Frage, aus demselben Schema wie im Server */
export function elterngeldFehler(
  eingaben: WizardEingaben,
  stichtag: string,
): Partial<Record<ElterngeldFeld, string>> {
  const antworten = baueElterngeldAntworten(eingaben, stichtag);
  if (!antworten) {
    // Die gewaehlte Person gibt es nicht mehr: im Haushalt entfernt und neu angelegt
    return elterngeldFragen(eingaben, stichtag).includes('person')
      ? { person: 'Bitte wähle eine Antwort aus' }
      : {};
  }
  const fehler: Partial<Record<ElterngeldFeld, string>> = {};
  for (const { path, message } of ElterngeldAntwortenSchema.safeParse(antworten).error?.issues ??
    []) {
    fehler[String(path[0]).replace(/Cent$/, '') as ElterngeldFeld] ??= message;
  }
  return fehler;
}
