import { centZuEuro } from '@eligibilitycheck/shared';

/**
 * Die einzige Stelle, an der aus Cent Euro wird (docs/konventionen.md 4).
 * Gerechnet, gespeichert und transportiert wird ausschliesslich in Cent; die
 * Umrechnung passiert in der Darstellungsschicht — hier.
 */

const FORMAT = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
});

const FORMAT_OHNE_CENT = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function formatiereEuro(cent: number): string {
  return FORMAT.format(centZuEuro(cent));
}

/**
 * Fuer Betraege im Report: Wohngeld ist auf volle Euro gerundet (Anlage 3 WoGG),
 * und "70 Euro" liest sich als Ergebnis, "70,00 Euro" als Kassenbon.
 */
export function formatiereEuroRund(cent: number): string {
  return FORMAT_OHNE_CENT.format(centZuEuro(cent));
}
