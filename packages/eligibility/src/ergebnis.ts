import type {
  EligibilityResult,
  EligibilityStatus,
  ModuleCalculation,
} from '@eligibilitycheck/shared';
import type { Modulausgabe, Regelmodul } from './modul.js';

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

  if (!berechnung.voraussetzungenErfuellt && berechnung.datenluecken.length > 0) {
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
): EligibilityResult {
  const { berechnung, begruendung } = ausgabe;
  const eligible = statusAusBerechnung(berechnung);

  const ergebnis: EligibilityResult = {
    system: modul.system,
    eligible,
    betragsart: modul.betragsart,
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
    ergebnis.geschaetzterBetragCent = berechnung.betragCent;
    if (berechnung.betragAufteilung) ergebnis.betragAufteilung = berechnung.betragAufteilung;
  }

  // ponytail: `betragSpanne` fuer Module mit genauigkeit 'grob' (SPEC.md 6.5.2)
  // fehlt hier noch — es gibt bis Modul 3 kein grobes Modul und damit keine
  // `Unschaerfe` im Konstanten-Set. Kommt mit dem ersten groben Modul dazu,
  // zusammen mit der Regel "erreicht `von` die Null, ist der Status
  // 'vielleicht', nicht 'ja'".

  return ergebnis;
}
