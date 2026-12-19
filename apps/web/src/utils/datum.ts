/**
 * Kalendertage fuer den Report. Die API liefert ISO-Strings (docs/konventionen.md 5); hier wird
 * daraus Text, ohne Zeitzone: Ein Kalendertag ist kein Zeitpunkt.
 */

/** "2027-05-31" -> "31.05.2027" */
export function formatiereDatum(isoDatum: string): string {
  const [jahr, monat, tag] = isoDatum.split('-');
  return `${tag}.${monat}.${jahr}`;
}

const MONAT = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2027-03" oder "2027-03-12" -> "März 2027" */
export function formatiereMonat(isoMonat: string): string {
  return MONAT.format(Date.UTC(Number(isoMonat.slice(0, 4)), Number(isoMonat.slice(5, 7)) - 1, 1));
}
