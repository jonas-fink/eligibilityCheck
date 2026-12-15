import type {
  EligibilityResult,
  EligibilityStatus,
  ModuleCalculation,
} from '@eligibilitycheck/shared';
import type { Unschaerfe } from './constants/index.js';
import type { Modulausgabe, Regelmodul } from './modul.js';

/** SPEC.md 6.5.2, Regel 1 — Spannen in 10-Euro-Schritten, damit sie als Schaetzung lesbar sind */
const SPANNEN_RASTER_CENT = 1000;

/** SPEC.md 6.5.2, Regel 1 — Untergrenze ab-, Obergrenze aufgerundet */
export function aufSpannenRaster(
  vonCent: number,
  bisCent: number,
): { vonCent: number; bisCent: number } {
  return {
    vonCent: Math.floor(vonCent / SPANNEN_RASTER_CENT) * SPANNEN_RASTER_CENT,
    bisCent: Math.ceil(bisCent / SPANNEN_RASTER_CENT) * SPANNEN_RASTER_CENT,
  };
}

/**
 * SPEC.md 6.5.2 — Spanne um den Punktbetrag eines groben Moduls:
 * delta = max(absolutMin, betrag × relativ); Untergrenze ab-, Obergrenze aufgerundet.
 */
export function berechneSpanne(
  betragCent: number,
  u: Unschaerfe,
): { vonCent: number; bisCent: number } {
  const delta = Math.max(u.absolutMinCent, betragCent * u.relativ);
  return aufSpannenRaster(Math.max(0, betragCent - delta), betragCent + delta);
}

/**
 * Die Abbildung `ModuleCalculation` -> `EligibilityResult` (SPEC.md 6.3.1, 6.5).
 *
 * Sie steht an genau einer Stelle. Wuerde jedes Rule-Modul seinen Status selbst
 * setzen, entstuende genau der Fehler, der zur Einfuehrung der fuenf Status
 * gefuehrt hat (SPEC.md 6.5.1): ein 'nein', das drei verschiedene Dinge bedeutet.
 */

/**
 * Reihenfolge der Pruefungen — sie ist die eigentliche Regel:
 *
 *  1. Vorrang schlaegt alles. Der Orchestrator hat entschieden, dass eine andere
 *     Leistung greift; ob dieses Modul rechnerisch einen Anspruch saehe, ist
 *     fuer die Handlungsempfehlung unerheblich.
 *  2. Fehlen uns die Grundlagen, sagen wir das — statt ein 'nein' auszugeben,
 *     das der Nutzer als "kein Anspruch" liest (SPEC.md 6.5.1).
 *  3. Erst danach das Rechenergebnis.
 */
export function statusAusBerechnung(berechnung: ModuleCalculation): EligibilityStatus {
  if (berechnung.nachrangigDurch && berechnung.nachrangigDurch.length > 0) return 'nachrangig';

  // Ein Grenzbereich MIT Betrag ist gerechnet; die Luecke betrifft dann eine andere Person
  // (Grundsicherung je Person) und steht in der Begruendung.
  const gerechneterGrenzbereich = berechnung.imGrenzbereich && berechnung.betragCent > 0;
  if (
    !berechnung.voraussetzungenErfuellt &&
    berechnung.datenluecken.length > 0 &&
    !gerechneterGrenzbereich
  ) {
    return 'nicht_pruefbar';
  }

  if (berechnung.voraussetzungenErfuellt) {
    // Der WBS liefert keinen Betrag, sondern eine Berechtigung (SPEC.md 6.5.4).
    if (berechnung.berechnungsart === 'berechtigung' || berechnung.betragCent > 0) return 'ja';
  }

  // SPEC.md 6.3.1 — der Haushalt verfehlt die Berechtigung so knapp, dass die
  // Ungenauigkeit unserer Eingangsdaten das Ergebnis kippen koennte.
  if (berechnung.imGrenzbereich) return 'vielleicht';

  return 'nein';
}

export function toResult(
  modul: Regelmodul,
  ausgabe: Modulausgabe,
  rechtsstandVersion: string,
  /** SPEC.md 6.5.2 — gesetzt bei Modulen mit genauigkeit 'grob' */
  unschaerfe?: Unschaerfe,
): EligibilityResult {
  const { berechnung, begruendung } = ausgabe;
  let eligible = statusAusBerechnung(berechnung);

  // SPEC.md 6.5.2 — grobe Module geben keinen Punktbetrag aus, sondern eine Spanne.
  // Module mit eigener Spanne (BAföG, Elterngeld) kappen sie selbst an den gesetzlichen
  // Grenzen (Regel 2); bei den uebrigen groben Modulen gibt es keine.
  const spanne =
    ausgabe.spanne ??
    (unschaerfe && berechnung.betragCent > 0
      ? berechneSpanne(berechnung.betragCent, unschaerfe)
      : undefined);
  // Regel 3: Erreicht `von` die Null, ist der Status 'vielleicht', nicht 'ja' —
  // die Spanne schliesst "kein Anspruch" ein.
  if (eligible === 'ja' && spanne?.vonCent === 0) eligible = 'vielleicht';

  const ergebnis: EligibilityResult = {
    system: modul.system,
    eligible,
    betragsart: ausgabe.betragsart ?? modul.betragsart,
    genauigkeit: modul.genauigkeit,
    naechsteSchritte: modul.naechsteSchritte,
    rechtsstandVersion,
    datenlage: berechnung.datenluecken.length > 0 ? 'unvollstaendig' : 'vollstaendig',
    begruendung: {
      erfuellteKriterien: [...begruendung.erfuellteKriterien],
      nichtErfuellteKriterien: [...begruendung.nichtErfuellteKriterien],
    },
  };

  if (berechnung.datenluecken.length > 0) ergebnis.datenluecken = [...berechnung.datenluecken];

  // Die Orchestrator-Felder wandern unveraendert durch; im Report tragen sie den
  // sprechenderen Namen `ausgeschlossenDurch` (SPEC.md 6.3.1).
  if (berechnung.nachrangigDurch) ergebnis.ausgeschlossenDurch = [...berechnung.nachrangigDurch];
  if (berechnung.nachrangigGrund) ergebnis.nachrangigGrund = berechnung.nachrangigGrund;
  if (berechnung.vorrangUnklar) ergebnis.vorrangUnklar = [...berechnung.vorrangUnklar];

  if (berechnung.betrifftPersonId) ergebnis.betrifftPersonId = berechnung.betrifftPersonId;
  if (berechnung.teilbetraege) ergebnis.teilbetraege = [...berechnung.teilbetraege];

  /**
   * SPEC.md 6.5.3 und 6.5.4 — drei Betragsregeln, keine davon verhandelbar:
   *
   *  - `nicht_pruefbar` traegt nie einen Betrag. Ein Betrag neben "nicht
   *    pruefbar" ist ein Widerspruch, den der Nutzer zugunsten des Betrags
   *    aufloest.
   *  - `keineGeldleistung` (WBS) traegt nie einen Betrag. Sonst rendert die UI
   *    "0 Euro" — die genaue Umkehrung der Aussage.
   *  - `nein` und `nachrangig` tragen keinen Betrag. SPEC.md 6.5.3 gibt fuer
   *    `nein` vor: "das nicht erfuellte Kriterium benennen, sonst nichts". Ein
   *    gross gesetztes "0 Euro" ist das Gegenteil davon — es liest sich als
   *    Rechenergebnis, wo eine Auskunft stehen soll. Bei `nachrangig` waere es
   *    zusaetzlich falsch: Der Anspruch bestuende ja, er wird nur verdraengt.
   */
  const OHNE_BETRAG: readonly EligibilityStatus[] = ['nicht_pruefbar', 'nein', 'nachrangig'];
  const traegtBetrag = !OHNE_BETRAG.includes(eligible) && modul.betragsart !== 'keineGeldleistung';
  if (traegtBetrag) {
    // Ein grobes Modul nennt nie einen Punktbetrag — auch keine "0 Euro" im Grenzbereich
    if (spanne) ergebnis.betragSpanne = spanne;
    else if (!unschaerfe) ergebnis.geschaetzterBetragCent = berechnung.betragCent;
    if (berechnung.betragAufteilung) ergebnis.betragAufteilung = berechnung.betragAufteilung;
  }

  return ergebnis;
}
