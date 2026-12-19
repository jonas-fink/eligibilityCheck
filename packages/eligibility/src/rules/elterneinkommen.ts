import type { BafoegAntworten, Vorjahreseinkommen } from '@eligibilitycheck/shared';
import type { BafoegKonstanten } from '../constants/typen.js';

/**
 * Einkommen von Ehegatte und Eltern nach dem Vierten Abschnitt des BAföG (§§ 21 bis 25) mit
 * § 11 Abs. 4 — gemeinsam fuer BAföG und Berufsausbildungsbeihilfe. § 67 Abs. 2 Satz 1 SGB III
 * verweist auf genau diese Vorschriften "entsprechend" (docs/module-specs/bab.md 4.1).
 *
 * Was nur fuer eine der beiden Leistungen gilt, bleibt im jeweiligen Modul: beim BAföG die
 * Elternunabhaengigkeit (§ 11 Abs. 3) und das Vermoegen, bei der BAB der Zusatzfreibetrag (901 Euro,
 * hier als Parameter) und die Anrechnung der Ausbildungsverguetung.
 */

/** [mindestens, hoechstens] — unbekannt heisst hoechstens unbegrenzt */
export type Grenzen = readonly [number, number];

/** § 21 BAföG — Einkuenfte minus Steuern minus Sozialpauschale, je Monat; kann negativ sein */
export function elterneinkommenCent(
  e: Extract<Vorjahreseinkommen, { bekannt: true }>,
  k: BafoegKonstanten,
): number {
  const p = k.sozialpauschale[e.gruppe === 'angestellt' ? 'angestellt' : 'sonstige'];
  const pauschale = Math.min(e.einkuenfteJahrCent * p.satz, p.hoechstensJahrCent);
  return (e.einkuenfteJahrCent - e.steuernJahrCent - pauschale) / 12;
}

/** § 25 Abs. 4 BAföG — 50 % minus 5 % je Kind mit Freibetrag */
const anrechnungssatz = (weitereKinder: number, k: BafoegKonstanten) =>
  Math.max(0, k.anrechnungssatz - k.minderungJeKind * weitereKinder);

/** § 25 Abs. 1, 3 BAföG — was ueber den Freibetraegen liegt, nie unter 0 */
const ueberFreibetrag = (
  einkommenCent: number,
  grundfreibetragCent: number,
  weitereKinder: number,
  k: BafoegKonstanten,
) =>
  Math.max(0, einkommenCent - grundfreibetragCent - weitereKinder * k.freibetragWeiteresKindCent);

/** § 25 Abs. 1, 3, 4 BAföG — `weitereKinder`: mit Freibetrag, ohne die auszubildende Person */
export function anrechnungCent(
  einkommenCent: number,
  grundfreibetragCent: number,
  weitereKinder: number,
  k: BafoegKonstanten,
): number {
  return (
    ueberFreibetrag(einkommenCent, grundfreibetragCent, weitereKinder, k) *
    anrechnungssatz(weitereKinder, k)
  );
}

/**
 * Anrechnung des Elterneinkommens, geteilt nach § 11 Abs. 4 BAföG.
 *
 * `zusatzfreibetragCent`: § 67 Abs. 2 Satz 2 Nr. 3 SGB III (BAB, Betrieb nicht erreichbar), beim
 * BAföG 0. Verheiratete Eltern bekommen ihn zum gemeinsamen Freibetrag. Bei getrennten Eltern ist es
 * EIN Betrag: Hat jeder Elternteil Einkommen ueber seinen Freibetraegen, wird er im Verhaeltnis
 * dieser Resteinkommen geteilt, sonst bekommt ihn der eine ganz (FW 67.2.4, Beispiel 800 : 550).
 * Ist ein Einkommen unbekannt, geht er fuer die Untergrenze ganz an den bekannten Elternteil.
 */
export function elternanrechnung(
  eltern: NonNullable<BafoegAntworten['eltern']>,
  k: BafoegKonstanten,
  zusatzfreibetragCent = 0,
): Grenzen {
  if (eltern.situation === 'keine') return [0, 0]; // § 11 Abs. 2a BAföG, § 67 Abs. 5 S. 1 SGB III
  const n = eltern.geschwisterSonstige;
  const anzahl = eltern.situation === 'nurEinElternteil' ? 1 : 2;
  const teile = eltern.teile.slice(0, anzahl).filter((t) => t.bekannt);
  const einkommen = teile.map((t) => elterneinkommenCent(t, k));
  let gesamt: number;
  if (eltern.situation === 'verheiratetZusammen') {
    gesamt = anrechnungCent(
      summe(einkommen),
      k.freibetragElternVerheiratetCent + zusatzfreibetragCent,
      n,
      k,
    );
  } else {
    // ponytail: voller Geschwisterfreibetrag je Elternteil statt haelftig (VwV 25.3.3)
    const rest = einkommen.map((e) => ueberFreibetrag(e, k.freibetragEinzelnCent, n, k));
    const restSumme = summe(rest);
    gesamt = summe(
      rest.map((r) => {
        const anteil = restSumme > 0 ? (zusatzfreibetragCent * r) / restSumme : 0;
        return Math.max(0, r - anteil) * anrechnungssatz(n, k);
      }),
    );
  }
  // § 11 Abs. 4 — zu gleichen Teilen auf alle Kinder in foerderungsfaehiger Ausbildung
  const anteil = gesamt / (1 + eltern.geschwisterInAusbildung);
  return [anteil, teile.length < anzahl ? Infinity : anteil];
}

export const summe = (werte: readonly number[]) => werte.reduce((a, b) => a + b, 0);
