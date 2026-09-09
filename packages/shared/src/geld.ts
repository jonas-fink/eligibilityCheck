import { z } from 'zod';

/**
 * Geld. docs/konventionen.md 4: gespeichert, transportiert und summiert wird in
 * ganzzahligen Cent. Kein Euro-`number` mit Nachkommastellen in Schemata,
 * Datenbankfeldern, API-Vertraegen oder Zwischensummen.
 *
 * Der Grund ist nicht Pedanterie: 0.1 + 0.2 ergibt in IEEE-754 nicht 0.3. Bei
 * einer Kette aus Anrechnungen, Freibetraegen und Abschmelzung summieren sich
 * diese Abweichungen — und ein Ergebnis, das um einen Cent neben der
 * Bagatellgrenze des § 21 WoGG liegt, kippt von "Anspruch" auf "kein Anspruch".
 *
 * Die Umrechnung nach Euro passiert ausschliesslich in der Darstellungsschicht
 * (apps/web/src/utils/geld.ts).
 */

/** Betrag in ganzzahligen Cent, nie negativ. Der Regelfall im Datenmodell. */
export const CentSchema = z
  .number()
  .int('Betrag muss in ganzen Cent angegeben werden')
  .nonnegative('Betrag darf nicht negativ sein');

/** Betrag in ganzzahligen Cent, Vorzeichen erlaubt (Salden, Differenzen). */
export const CentMitVorzeichenSchema = z
  .number()
  .int('Betrag muss in ganzen Cent angegeben werden');

const EURO_EINGABE = /^-?\d{1,9}(?:[.,]\d{1,2})?$/;

/**
 * Wandelt eine Euro-Eingabe in ganzzahlige Cent. Akzeptiert Zahl oder String,
 * Komma wie Punkt als Dezimaltrenner, maximal zwei Nachkommastellen.
 *
 * Bewusst ueber String statt `Math.round(euro * 100)`: 19.99 * 100 ergibt in
 * IEEE-754 1998.9999999999998. Ein `Math.round` faengt das hier zwar ab, aber
 * die Regel soll an der einen Stelle stehen, an der sie nachvollziehbar ist.
 */
export function euroZuCent(eingabe: string | number): number {
  const roh = typeof eingabe === 'number' ? eingabe.toFixed(2) : eingabe.trim().replace(/\s/g, '');
  if (!EURO_EINGABE.test(roh)) throw new RangeError('Betrag nicht lesbar');

  const negativ = roh.startsWith('-');
  const [euro = '0', cent = ''] = roh.replace('-', '').split(/[.,]/);
  const betrag = Number(euro) * 100 + Number(cent.padEnd(2, '0'));
  return negativ ? -betrag : betrag;
}

/** Cent nach Euro — nur fuer die Darstellungsschicht und fuer Tests. */
export function centZuEuro(cent: number): number {
  return cent / 100;
}

/**
 * Systemgrenze: Der Nutzer gibt Euro ein, gespeichert wird Cent. Die Wandlung
 * passiert genau einmal, hier beim Parsen (docs/konventionen.md 4).
 */
export const EuroAlsCentSchema = z.union([z.string(), z.number()]).transform((wert, ctx) => {
  try {
    return euroZuCent(wert);
  } catch {
    // Die Meldung enthaelt bewusst nicht den eingegebenen Wert — Fehlerobjekte
    // wandern in Logs und Fehler-Reports (docs/architektur.md 5.3).
    ctx.addIssue({
      code: 'custom',
      message: 'Betrag in Euro erwartet, hoechstens zwei Nachkommastellen',
    });
    return z.NEVER;
  }
});
