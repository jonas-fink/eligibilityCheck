import {
  alterAmStichtag,
  type Erwerbsfaehigkeit,
  type Haushalt,
  type Haushaltsmitglied,
} from '@eligibilitycheck/shared';
import type {
  BuergergeldKonstanten,
  Konstanten,
  RegelaltersgrenzeKonstanten,
  RegelbedarfKonstanten,
} from '../constants/typen.js';
import type {
  AusbildungsfoerderungImHaushalt,
  Begruendung,
  Berechnungseingabe,
  Modulausgabe,
  Regelmodul,
  Sgb12ImHaushalt,
} from '../modul.js';
import { euroText, fuerPerson, leseBoolean, leseIdListe } from './gemeinsam.js';

/**
 * Neue Grundsicherung (SGB II, vormals Buergergeld). Code-Key `buergergeld`.
 * Spec: docs/module-specs/buergergeld.md · Berechnungstiefe: grob
 *
 * Das Modul rechnet Bedarf und Anspruch immer unabhaengig. Ob Wohngeld oder
 * Kinderzuschlag vorgehen (§ 6a BKGG) oder Wohngeld daneben entfaellt (§ 7 WoGG),
 * entscheidet der Orchestrator (buergergeld.md 1, Punkt 5).
 */

/** buergergeld.md 6 — Selbststaendigen-Einkommen bleibt Post-MVP, wird aber nicht verschwiegen */
export const DATENLUECKE_SELBSTSTAENDIG =
  'Bei selbstständigem Einkommen rechnet das Amt mit Durchschnittswerten über mehrere Monate und zieht Betriebsausgaben ab. Das können wir hier noch nicht abbilden.';

export const DATENLUECKE_ERWERBSFAEHIGKEIT =
  'Ob es die Neue Grundsicherung gibt, hängt davon ab, ob auf absehbare Zeit mindestens 3 Stunden Arbeit am Tag möglich sind. Das müssen das Jobcenter und die Rentenversicherung klären. Stell den Antrag beim Jobcenter trotzdem.';

// ---------------------------------------------------------------------------
// Alter, Regelaltersgrenze und Erwerbsfaehigkeit
// ---------------------------------------------------------------------------

/**
 * Wie viele Kalendermonate liegen noch bis zu dem Monat, in dem die Regelaltersgrenze
 * erreicht wird? 0 = in diesem Monat, negativ = in einem frueheren. Die Grenze haengt am
 * Geburtsjahr (§ 7a SGB II, § 41 Abs. 2 SGB XII), deshalb kein Fixwert 67.
 *
 * § 187 Abs. 2 Satz 2, § 188 Abs. 2 BGB: Der Tag der Geburt zaehlt mit, das Lebensjahr endet
 * am Vortag. Wer am Ersten eines Monats geboren ist, vollendet es also schon im Vormonat.
 * Nur dieser Monat verschiebt sich; die Staffel richtet sich weiter nach dem Geburtsjahr
 * selbst, auch bei Geburt am 1. Januar. Dass die BGB-Regel auch fuer § 7a SGB II gilt
 * (§ 26 Abs. 1 SGB X), ist Auslegung (grundsicherung-recherche-2026-12.md F1 a).
 */
export function monateBisRegelaltersgrenze(
  geburtsdatum: string,
  stichtag: string,
  k: RegelaltersgrenzeKonstanten,
): number {
  const [gJahr = 0, gMonat = 0, gTag = 0] = geburtsdatum.split('-').map(Number);
  const [sJahr = 0, sMonat = 0] = stichtag.split('-').map(Number);
  const monate = k.staffel.find((s) => gJahr <= s.bisGeburtsjahr)?.monate ?? k.regelMonate;
  const grenzMonat = gJahr * 12 + gMonat + monate - (gTag === 1 ? 1 : 0);
  return grenzMonat - (sJahr * 12 + sMonat);
}

/** § 7a SGB II — Leistungen bis zum Ablauf des Monats, in dem die Grenze erreicht wird */
export function liegtUnterRegelaltersgrenze(
  geburtsdatum: string,
  stichtag: string,
  k: RegelaltersgrenzeKonstanten,
): boolean {
  return monateBisRegelaltersgrenze(geburtsdatum, stichtag, k) >= 0;
}

/**
 * Je Person gefragt. Ohne Antwort "ja" (§ 8 Abs. 1 SGB II ist als Ausnahme formuliert). Das
 * alte Wire-Format kannte nur eine Antwort fuer den ganzen Haushalt; ein "nein" dort sagt
 * nichts ueber die Dauer, deshalb "ungeklaert".
 */
export function erwerbsfaehigkeitVon(
  mitglied: Haushaltsmitglied,
  ngAntworten: unknown,
): Erwerbsfaehigkeit {
  if (mitglied.erwerbsfaehigkeit) return mitglied.erwerbsfaehigkeit;
  return leseBoolean(ngAntworten, 'kannMindestens3StundenTaeglichArbeiten', true)
    ? 'ja'
    : 'neinUngeklaert';
}

/**
 * § 7 Abs. 1 Satz 1 Nr. 1 und 2, § 8 SGB II — erwerbsfaehig und im erwerbsfaehigen Alter.
 * § 7 Abs. 4: Wer eine Rente wegen Alters bezieht, ist ausgeschlossen, auch vor der Grenze.
 */
export function istErwerbsfaehigNachSgb2(
  mitglied: Haushaltsmitglied,
  stichtag: string,
  ngAntworten: unknown,
  konstanten: Konstanten,
): boolean {
  return (
    alterAmStichtag(mitglied.geburtsdatum, stichtag) >= konstanten.buergergeld.mindestalterJahre &&
    liegtUnterRegelaltersgrenze(mitglied.geburtsdatum, stichtag, konstanten.regelaltersgrenze) &&
    erwerbsfaehigkeitVon(mitglied, ngAntworten) === 'ja' &&
    mitglied.rente?.art !== 'altersrente'
  );
}

// ---------------------------------------------------------------------------
// § 20, § 23 SGB II — Regelbedarf
// ---------------------------------------------------------------------------

/**
 * Die Stufe ist aus der Person allein nicht ableitbar: Stufe 1 oder 2 haengt am
 * Partner im Haushalt (buergergeld.md 3, Review-Befund C6).
 */
export function regelbedarfCent(
  mitglied: Haushaltsmitglied,
  haushalt: Haushalt,
  k: RegelbedarfKonstanten,
): number {
  const alter = alterAmStichtag(mitglied.geburtsdatum, haushalt.pruefungsStichtag);
  const g = k.altersgrenzenJahre;
  if (mitglied.istKind) {
    // § 23 Nr. 1 SGB II
    if (alter < g.stufe6Unter) return k.stufe6Cent;
    if (alter < g.stufe5Unter) return k.stufe5Cent;
    if (alter < g.stufe4Unter) return k.stufe4Cent;
    // § 20 Abs. 2 Satz 2 Nr. 2 SGB II — volljaehrige Kinder unter 25 in der
    // Bedarfsgemeinschaft der Eltern. ponytail: Kinder ab 25 bilden eine eigene
    // Bedarfsgemeinschaft (§ 7 Abs. 3 Nr. 4); hier vereinfachend ebenfalls Stufe 3.
    return k.stufe3Cent;
  }
  const istPaar =
    haushalt.mitglieder.some((m) => m.istHauptantragsteller) &&
    haushalt.mitglieder.some((m) => m.istPartnerDesHauptantragstellers);
  // § 20 Abs. 4 SGB II — zwei Partner je Stufe 2, sonst Stufe 1 (§ 20 Abs. 2 Satz 1)
  if (istPaar && (mitglied.istHauptantragsteller || mitglied.istPartnerDesHauptantragstellers)) {
    return k.stufe2Cent;
  }
  return k.stufe1Cent;
}

// ---------------------------------------------------------------------------
// § 21 SGB II — Mehrbedarfe (MVP: Alleinerziehung, Schwangerschaft)
// ---------------------------------------------------------------------------

/**
 * § 21 Abs. 3 SGB II — der hoehere von zwei Werten, keine Summe:
 * max(36 % bei einem Kind unter 7 oder zwei bis drei Kindern unter 16,
 *     12 % je Kind, hoechstens 60 %).
 */
export function mehrbedarfAlleinerziehendSatz(
  alterDerMinderjaehrigenKinder: readonly number[],
  k: BuergergeldKonstanten['mehrbedarf']['alleinerziehend'],
): number {
  const anzahl = alterDerMinderjaehrigenKinder.length;
  return Math.max(
    erfuelltPauschaleAlleinerziehend(alterDerMinderjaehrigenKinder, k) ? k.satzPauschal : 0,
    Math.min(k.satzJeKind * anzahl, k.hoechstsatz),
  );
}

/** § 21 Abs. 3 Nr. 1 SGB II, gleichlautend § 30 Abs. 3 Nr. 1 SGB XII */
export function erfuelltPauschaleAlleinerziehend(
  alterDerMinderjaehrigenKinder: readonly number[],
  k: BuergergeldKonstanten['mehrbedarf']['alleinerziehend'],
): boolean {
  const unterKleinkindgrenze = alterDerMinderjaehrigenKinder.filter(
    (a) => a < k.kleinkindUnterJahre,
  ).length;
  const unterKindgrenze = alterDerMinderjaehrigenKinder.filter((a) => a < k.kindUnterJahre).length;
  return (
    unterKleinkindgrenze >= 1 ||
    (unterKindgrenze >= k.pauschalAbKindern && unterKindgrenze <= k.pauschalBisKindern)
  );
}

/**
 * § 21 SGB II — laufende Mehrbedarfe einer Person (MVP: Alleinerziehung,
 * Schwangerschaft). Auch der Gesamtbedarf der Eltern beim Kinderzuschlag nimmt sie
 * (§ 6a Abs. 5 Satz 1 BKGG), deshalb hier und nicht in der NG-Rechnung.
 *
 * `alleinerziehendSatz` ist 0 fuer alle ausser der alleinerziehenden Person;
 * wer alleinerziehend ist, entscheidet der Aufrufer.
 */
export function mehrbedarfCent(
  regelbedarfDerPersonCent: number,
  alleinerziehendSatz: number,
  istWerdendeMutter: boolean,
  konstanten: Konstanten,
): number {
  // § 21 Abs. 3 SGB II — Bezugsgroesse ist der Regelbedarf nach § 20 Abs. 2 (Stufe 1)
  let mehrbedarf = alleinerziehendSatz * konstanten.regelbedarf.stufe1Cent;
  // § 21 Abs. 2 SGB II — 17 % des massgebenden Regelbedarfs
  if (istWerdendeMutter) {
    mehrbedarf += konstanten.buergergeld.mehrbedarf.werdendeMutterSatz * regelbedarfDerPersonCent;
  }
  // § 21 Abs. 8 SGB II — die Mehrbedarfe nach Abs. 2 bis 5 hoechstens in Hoehe des
  // Regelbedarfs. Warmwasser (Abs. 7) faellt nicht darunter; es ist hier ohnehin
  // nicht abgebildet.
  return Math.min(mehrbedarf, regelbedarfDerPersonCent);
}

// ---------------------------------------------------------------------------
// § 11b SGB II — Erwerbstaetigenfreibetrag
// ---------------------------------------------------------------------------

/**
 * § 11b Abs. 2 und 3 SGB II — bemessen am BRUTTO-Erwerbseinkommen (Review-Befund A2):
 * 100 Euro Grundfreibetrag, dann 20 % (100–520), 30 % (520–1.000), 10 % (1.000–1.200,
 * mit minderjaehrigem Kind bis 1.500). Ungerundet — gerundet wird erst die Summe.
 */
export function erwerbstaetigenfreibetragCent(
  bruttoErwerbCent: number,
  hatMinderjaehrigesKind: boolean,
  k: BuergergeldKonstanten['erwerbstaetigenfreibetrag'],
): number {
  let freibetrag = Math.min(bruttoErwerbCent, k.grundfreibetragCent);
  k.stufen.forEach((stufe, index) => {
    const istLetzte = index === k.stufen.length - 1;
    const bis =
      istLetzte && hatMinderjaehrigesKind ? k.obergrenzeMitMinderjaehrigemKindCent : stufe.bisCent;
    const anteil = Math.max(0, Math.min(bruttoErwerbCent, bis) - stufe.vonCent);
    freibetrag += anteil * stufe.satz;
  });
  return freibetrag;
}

/**
 * § 11b Abs. 1 Satz 1 Nr. 7 SGB II — Aufwendungen zur Erfuellung gesetzlicher
 * Unterhaltspflichten "bis zu dem in einem Unterhaltstitel oder in einer notariell
 * beurkundeten Unterhaltsvereinbarung festgelegten Betrag". Ohne Titel 0 (FW Rz. 11.162,
 * 11.163: Jugendamtsurkunde zaehlt). Auch der Kinderzuschlag nimmt den Abzug (§ 6a Abs. 5
 * Satz 1 BKGG), deshalb hier exportiert. Der Betrag ist laut Wizard-Hinweis schon die
 * tatsaechliche Zahlung, hoechstens der festgelegte Betrag, ohne Rueckstaende.
 */
export function unterhaltsabzugNr7Cent(mitglied: Haushaltsmitglied): number {
  const zahlung = mitglied.unterhaltGezahlt;
  return zahlung?.festgelegt ? zahlung.betragMonatlichCent : 0;
}

// ---------------------------------------------------------------------------
// § 12 SGB II — Vermoegen
// ---------------------------------------------------------------------------

/**
 * § 12 Abs. 2 SGB II — Summe der altersabhaengigen Freibetraege aller Mitglieder;
 * nicht ausgeschoepfte Freibetraege werden uebertragen (Satz 3). Der hoehere
 * Freibetrag gilt ab Beginn des Geburtstagsmonats (Satz 2), deshalb zaehlt das
 * Alter am Ende des Stichtagsmonats.
 */
export function vermoegensfreibetragCent(haushalt: Haushalt, k: BuergergeldKonstanten): number {
  const monatsende = `${haushalt.pruefungsStichtag.slice(0, 7)}-31`;
  let summe = 0;
  for (const mitglied of haushalt.mitglieder) {
    const alter = alterAmStichtag(mitglied.geburtsdatum, monatsende);
    const stufe = k.vermoegensfreibetraege.filter((s) => s.abAlterJahre <= alter).at(-1);
    summe += stufe?.betragCent ?? 0;
  }
  return summe;
}

// ---------------------------------------------------------------------------
// Bedarf und Einkommen
// ---------------------------------------------------------------------------

interface Rechnung {
  readonly bedarfCent: number;
  readonly anrechenbaresEinkommenCent: number;
  readonly mehrbedarfCent: number;
  readonly kindergeldAngerechnetCent: number;
}

interface PersonNachSgb2 {
  readonly mehrbedarfCent: number;
  /** Regelbedarf, Mehrbedarf und Kopfteil der Unterkunft */
  readonly bedarfCent: number;
  /** nach § 11b, aber vor Versicherungspauschale und gezahltem Unterhalt; ohne Kindergeld */
  readonly rohesEinkommenCent: number;
  readonly pauschaleCent: number;
  /** anrechenbar, ohne Kindergeld */
  readonly eigenesEinkommenCent: number;
}

/**
 * § 11b Abs. 2b Satz 4, 5 SGB II — von BAföG und BAB (§ 11a Abs. 3 Satz 2 Nr. 3, 4) gehen
 * mindestens 100 Euro ab, "wenn die Absetzung nicht bereits" beim Lohn erfolgt ist. EIGENE
 * AUSLEGUNG: Bei weniger als 100 Euro Lohn bleibt der Rest der 100 Euro fuer die Foerderung (wie in
 * § 11b Abs. 2 bei mehreren Einnahmen). Bei der BAB mit Verguetung bleibt so meist nichts (bab.md 6.2).
 */
export function bafoegAbsetzbetragCent(
  mitglied: Haushaltsmitglied,
  k: BuergergeldKonstanten,
  foerderung: readonly AusbildungsfoerderungImHaushalt[] = [],
): number {
  const einkommenCent = foerderung
    .filter((f) => f.personId === mitglied.id)
    .reduce((summe, f) => summe + f.einkommenCent, 0);
  return Math.min(
    einkommenCent,
    Math.max(0, k.bafoegAbsetzbetragCent - mitglied.einkommen.arten.erwerbstaetigkeitCent),
  );
}

/**
 * Bedarf und eigenes Einkommen EINER Person nach dem SGB II. Auch die Grundsicherung (SGB XII)
 * braucht das, wenn der Partner erwerbsfaehig ist (Vergleichsberechnung, Recherche F6).
 */
export function rechnePersonNachSgb2(
  mitglied: Haushaltsmitglied,
  haushalt: Haushalt,
  antworten: unknown,
  konstanten: Konstanten,
  bafoeg?: readonly AusbildungsfoerderungImHaushalt[],
): PersonNachSgb2 {
  const k = konstanten.buergergeld;
  const alter = (m: Haushaltsmitglied) =>
    alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);
  const minderjaehrigeKinder = haushalt.mitglieder.filter(
    (m) => m.istKind && alter(m) < k.volljaehrigAbJahre,
  );
  const hatMinderjaehrigesKind =
    minderjaehrigeKinder.length > 0 || leseBoolean(antworten, 'hatMinderjaehrigesKindImHaushalt');

  const regelbedarf = regelbedarfCent(mitglied, haushalt, konstanten.regelbedarf);
  const alleinerziehendSatz =
    mitglied.istHauptantragsteller && haushalt.haushaltstyp === 'alleinerziehend'
      ? mehrbedarfAlleinerziehendSatz(minderjaehrigeKinder.map(alter), k.mehrbedarf.alleinerziehend)
      : 0;
  const mehrbedarf = mehrbedarfCent(
    regelbedarf,
    alleinerziehendSatz,
    leseIdListe(antworten, 'werdendeMutterIds').includes(mitglied.id),
    konstanten,
  );

  // § 11b SGB II — Netto abzueglich des am Brutto bemessenen Freibetrags
  // (buergergeld.md 3, Schritt 2). Rente und Sonstiges stecken im Netto und
  // werden nicht begünstigt.
  const freibetrag = erwerbstaetigenfreibetragCent(
    mitglied.einkommen.arten.erwerbstaetigkeitCent,
    hatMinderjaehrigesKind,
    k.erwerbstaetigenfreibetrag,
  );
  // § 6 Abs. 1 Nr. 1 GrusiGV — 30 Euro Versicherungspauschale fuer Volljaehrige ohne
  // Erwerbseinkommen (bei Erwerb steckt sie im Grundfreibetrag). Nur vom eigenen
  // Einkommen absetzbar, deshalb nicht unter 0.
  // Beim BAföG tritt der hoehere Absetzbetrag an ihre Stelle.
  const pauschale = Math.max(
    alter(mitglied) >= k.volljaehrigAbJahre && mitglied.einkommen.arten.erwerbstaetigkeitCent === 0
      ? k.versicherungspauschaleCent
      : 0,
    bafoegAbsetzbetragCent(mitglied, k, bafoeg),
  );
  // § 11b Abs. 1 Satz 1 Nr. 7 SGB II — titulierter oder notariell vereinbarter
  // Unterhalt, den die Person tatsaechlich zahlt, hoechstens der festgelegte Betrag
  // (den kappt schon der Wizard-Hinweis). Ohne Titel kein Abzug (FW Rz. 11.162 f.).
  // Nur vom eigenen Einkommen, deshalb wie die Pauschale nicht unter 0.
  const unterhaltsabzug = unterhaltsabzugNr7Cent(mitglied);
  const rohesEinkommen =
    Math.max(0, mitglied.einkommen.nettoMonatlichCent - freibetrag) +
    (mitglied.unterhaltErhaltenCent ?? 0);

  return {
    mehrbedarfCent: mehrbedarf,
    // Kopfteilprinzip. In voller Hoehe angesetzt, ohne Angemessenheitsgrenze
    // (SPEC.md v0.13, grundsicherung.md 5).
    bedarfCent: regelbedarf + mehrbedarf + haushalt.warmmieteCent / haushalt.anzahlPersonen,
    rohesEinkommenCent: rohesEinkommen,
    pauschaleCent: pauschale,
    eigenesEinkommenCent: Math.max(0, rohesEinkommen - pauschale - unterhaltsabzug),
  };
}

/**
 * Fall B (grundsicherung-recherche-2026-12.md F6): Bezieht der Partner eine Altersrente, ist er
 * vom SGB II ausgeschlossen (§ 7 Abs. 4). Ueber der Altersgrenze gilt eine Rente als Altersrente:
 * Die Rente wegen Erwerbsminderung endet dort (§ 43 Abs. 2 SGB VI).
 */
function istAltersrentner(
  mitglied: Haushaltsmitglied,
  stichtag: string,
  k: RegelaltersgrenzeKonstanten,
): boolean {
  if (mitglied.rente?.art === 'altersrente') return true;
  return (
    mitglied.einkommen.arten.renteCent > 0 &&
    mitglied.rente?.art !== 'andere' &&
    !liegtUnterRegelaltersgrenze(mitglied.geburtsdatum, stichtag, k)
  );
}

/** Die Foerderung, wegen der die Person sicher ausgeschlossen ist (§ 7 Abs. 5 SGB II) */
const ausschlussWegenAusbildung = (
  m: Haushaltsmitglied,
  foerderung?: readonly AusbildungsfoerderungImHaushalt[],
) => foerderung?.find((f) => f.ausgeschlossen && f.personId === m.id);
const istWegenStudiumAusgeschlossen = (
  m: Haushaltsmitglied,
  foerderung?: readonly AusbildungsfoerderungImHaushalt[],
) => !!ausschlussWegenAusbildung(m, foerderung);

const STUDIUM_AUSGESCHLOSSEN =
  'gibt es im Studium keine Neue Grundsicherung. Das gilt auch, wenn kein BAföG gezahlt wird, weil das Einkommen zu hoch ist (§ 7 Abs. 5 SGB II). Möglich bleiben ein Mehrbedarf in der Schwangerschaft oder für Alleinerziehende und bei besonderer Härte ein Darlehen (§ 27 SGB II). Das rechnen wir hier nicht. Frag das Jobcenter.';
/** bab.md 6.2 — nur im Wohnheim oder Internat (§ 61 Abs. 2 SGB III) */
const WOHNHEIM_AUSGESCHLOSSEN =
  'gibt es während einer Ausbildung im Wohnheim oder Internat keine Neue Grundsicherung, wenn dafür Berufsausbildungsbeihilfe in Frage kommt (§ 7 Abs. 5 Satz 2 SGB II). Möglich bleiben ein Mehrbedarf in der Schwangerschaft oder für Alleinerziehende und bei besonderer Härte ein Darlehen (§ 27 SGB II). Das rechnen wir hier nicht. Frag das Jobcenter.';
const ausschlussText = (
  m: Haushaltsmitglied,
  foerderung?: readonly AusbildungsfoerderungImHaushalt[],
) =>
  `${fuerPerson(m)} ${
    ausschlussWegenAusbildung(m, foerderung)?.leistung === 'bab'
      ? WOHNHEIM_AUSGESCHLOSSEN
      : STUDIUM_AUSGESCHLOSSEN
  }`;

function rechne(
  haushalt: Haushalt,
  antworten: unknown,
  konstanten: Konstanten,
  sgb12EmpfaengerIds: readonly string[],
  bafoeg?: readonly AusbildungsfoerderungImHaushalt[],
): Rechnung {
  const kduJePerson = haushalt.warmmieteCent / haushalt.anzahlPersonen;

  let bedarf = haushalt.warmmieteCent;
  let mehrbedarfGesamt = 0;
  let einkommen = 0;
  let kindergeldGesamt = 0;
  let kindergeldUeberschuss = 0;
  // Was von der 30-Euro-Pauschale der kindergeldberechtigten Person ungenutzt bleibt
  let restPauschaleBerechtigte = 0;
  // Fall B und Studierende: Einkommen minus Bedarf der ausgeschlossenen Person, kann negativ sein
  const ausgeschlossene: { istBerechtigte: boolean; saldoCent: number }[] = [];

  for (const mitglied of haushalt.mitglieder) {
    /*
     * Fall A (grundsicherung-recherche-2026-12.md F6, BSG B 14 AS 89/20 R Rn. 22): Wer
     * tatsaechlich Grundsicherung nach dem SGB XII bekommt, bleibt mit Bedarf UND Einkommen
     * draussen — sonst wuerde sein Bedarf doppelt bezahlt. Das Kindergeld fuer ein
     * erwachsenes Kind mit SGB-XII-Leistung ist Einkommen der kindergeldberechtigten Person
     * (BSG B 8 SO 20/09 R Rn. 14).
     */
    if (sgb12EmpfaengerIds.includes(mitglied.id)) {
      bedarf -= kduJePerson;
      if (mitglied.istKind && mitglied.kindergeldWirdBezogen === true) {
        kindergeldUeberschuss += konstanten.kindergeldMonatlichCent;
      }
      continue;
    }

    const person = rechnePersonNachSgb2(mitglied, haushalt, antworten, konstanten, bafoeg);
    const { bedarfCent: bedarfDerPerson, eigenesEinkommenCent: eigenesEinkommen } = person;
    if (mitglied.istHauptantragsteller) {
      restPauschaleBerechtigte = Math.max(0, person.pauschaleCent - person.rohesEinkommenCent);
    }

    /*
     * Fall B (BSG B 4 AS 2/26 R Rn. 17): Altersrentner ohne SGB-XII-Leistung. Nur der
     * Ueberschuss ueber seinen eigenen SGB-II-Bedarf zaehlt; ein eigener Fehlbetrag wird hier
     * nicht bezahlt. Merkzeichen G erhoeht seinen Bedarf um 17 % (FW § 9, 3.3 Abs. 4 —
     * Verwaltung; vom BSG offengelassen).
     * Alle uebrigen (Fall C, z. B. dauerhaft erwerbsgemindert ohne SGB-XII-Anspruch) rechnen
     * unten normal mit (§ 19 Abs. 1 Satz 2 SGB II, BSG B 4 AS 46/17 R).
     *
     * Ebenso, wer nach § 7 Abs. 5 SGB II wegen des Studiums ausgeschlossen ist. EIGENE AUSLEGUNG:
     * Das Gesetz regelt nicht, wie sein Einkommen bei den anderen zaehlt; wir uebertragen Fall B.
     */
    if (
      istWegenStudiumAusgeschlossen(mitglied, bafoeg) ||
      (!mitglied.istKind &&
        istAltersrentner(mitglied, haushalt.pruefungsStichtag, konstanten.regelaltersgrenze))
    ) {
      const merkzeichenG =
        mitglied.hatMerkzeichenG === true
          ? konstanten.grundsicherung.merkzeichenGSatz *
            regelbedarfCent(mitglied, haushalt, konstanten.regelbedarf)
          : 0;
      bedarf -= kduJePerson;
      ausgeschlossene.push({
        istBerechtigte: mitglied.istHauptantragsteller,
        saldoCent: eigenesEinkommen - bedarfDerPerson - merkzeichenG,
      });
      continue;
    }

    /*
     * § 7 Abs. 3 Nr. 4, § 9 Abs. 2 Satz 2 SGB II — ein Kind, das seinen Bedarf (Regel-
     * bedarf, Mehrbedarf, Kopfteil der Unterkunft) schon aus eigenem Einkommen OHNE
     * Kindergeld deckt, gehoert nicht zur Bedarfsgemeinschaft. Sein Bedarf und sein
     * Einkommen bleiben draussen; ein Ueberschuss mindert die Luecke der Eltern nicht.
     * Sein Kindergeld ist dann ganz Einkommen der kindergeldberechtigten Person
     * (FW-SGB II Rz. 11.40 Abs. 3). Fuer den Mehrbedarf Alleinerziehender (§ 21 Abs. 3:
     * "zusammenleben") und den hoeheren Erwerbstaetigenfreibetrag (§ 11b Abs. 3 Satz 3:
     * "mindestens ein minderjaehriges Kind haben") zaehlt das Kind weiter mit.
     * UVG steckt hier schon im Einkommen des Kindes (Orchestrator, orchestrator.md 6).
     */
    if (mitglied.istKind && eigenesEinkommen >= bedarfDerPerson) {
      bedarf -= kduJePerson;
      if (mitglied.kindergeldWirdBezogen === true) {
        kindergeldUeberschuss += konstanten.kindergeldMonatlichCent;
      }
      continue;
    }

    bedarf += bedarfDerPerson - kduJePerson;
    mehrbedarfGesamt += person.mehrbedarfCent;
    einkommen += eigenesEinkommen;

    // § 11 Abs. 1 Satz 5 SGB II — Kindergeld ist Einkommen des Kindes, soweit es
    // dort zur Sicherung des Lebensunterhalts benoetigt wird. Den Ueberschuss rechnet
    // FW-SGB II Rz. 11.40 der kindergeldberechtigten Person zu.
    if (mitglied.istKind && mitglied.kindergeldWirdBezogen === true) {
      const restbedarf = Math.max(0, bedarfDerPerson - eigenesEinkommen);
      const beimKind = Math.min(konstanten.kindergeldMonatlichCent, restbedarf);
      kindergeldGesamt += beimKind;
      kindergeldUeberschuss += konstanten.kindergeldMonatlichCent - beimKind;
    }
  }

  /*
   * ponytail: kindergeldberechtigt ist die antragstellende Person — der Wizard fragt
   * nicht, welcher Elternteil das Kindergeld bezieht. Fuer die Summe der BG ist das
   * gleich; nur die 30-Euro-Pauschale haengt daran: Hatte sie kein eigenes Einkommen,
   * mindert die Pauschale den Ueberschuss (§ 6 Abs. 1 Nr. 1 GrusiGV).
   * Bekommt sie Grundsicherung nach dem SGB XII (Fall A), zaehlt der Ueberschuss dort.
   */
  const kindergeldDerBerechtigten = haushalt.mitglieder.some(
    (m) => m.istHauptantragsteller && sgb12EmpfaengerIds.includes(m.id),
  )
    ? 0
    : Math.max(0, kindergeldUeberschuss - restPauschaleBerechtigte);
  if (!ausgeschlossene.some((a) => a.istBerechtigte)) einkommen += kindergeldDerBerechtigten;
  for (const a of ausgeschlossene) {
    einkommen += Math.max(0, a.saldoCent + (a.istBerechtigte ? kindergeldDerBerechtigten : 0));
  }

  /*
   * Hier und nur hier wird auf volle Cent gerundet: Prozentsaetze auf Regelbedarf
   * und Brutto koennen Bruchteile eines Cents ergeben. Eine gesetzliche
   * Rundungsvorschrift gibt es dafuer nicht; Cent ist die kleinste Einheit
   * (docs/konventionen.md 4).
   */
  return {
    bedarfCent: Math.round(bedarf),
    // Kindergeld MUSS im anrechenbaren Einkommen stecken, sonst zaehlt die
    // § 6a-Vermeidungspruefung es doppelt (docs/orchestrator.md 4.1)
    anrechenbaresEinkommenCent: Math.round(einkommen + kindergeldGesamt),
    mehrbedarfCent: Math.round(mehrbedarfGesamt),
    kindergeldAngerechnetCent: Math.round(kindergeldGesamt),
  };
}

// ---------------------------------------------------------------------------
// Das Rule-Modul
// ---------------------------------------------------------------------------

export const buergergeldModul: Regelmodul = {
  system: 'buergergeld',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'grob',
  unschaerfe: (konstanten) => konstanten.buergergeld.unschaerfe,

  // buergergeld.md 5
  naechsteSchritte: {
    beschreibung: 'Die Neue Grundsicherung wird beim zuständigen Jobcenter beantragt.',
    benoetigteUnterlagen: [
      'Personalausweis',
      'Einkommensnachweise',
      'Vermögensnachweise',
      'Mietvertrag und Nebenkostenabrechnung',
      'gegebenenfalls Nachweis der Erwerbsfähigkeit',
    ],
    zustaendigeStelle: 'Jobcenter der Wohnortgemeinde',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const k = konstanten.buergergeld;
    const antworten = eingabe.systemSpecificAnswers['buergergeld'];
    const stichtag = haushalt.pruefungsStichtag;
    const sgb12EmpfaengerIds = eingabe.sgb12ImHaushalt?.empfaengerIds ?? [];
    const bafoeg = eingabe.ausbildungsfoerderungImHaushalt;
    const studierend = haushalt.mitglieder.find((m) => istWegenStudiumAusgeschlossen(m, bafoeg));
    // Bleibt niemand uebrig, dem die Leistung zustehen kann, ist das Ergebnis eine Absage
    if (
      studierend &&
      haushalt.mitglieder.every(
        (m) =>
          m === studierend ||
          sgb12EmpfaengerIds.includes(m.id) ||
          (!m.istKind && istAltersrentner(m, stichtag, konstanten.regelaltersgrenze)),
      )
    ) {
      return keinAnspruch(ausschlussText(studierend, bafoeg));
    }

    // § 7 Abs. 1 Nr. 1 und 2, § 8 SGB II — mindestens eine erwachsene Person der
    // Bedarfsgemeinschaft ist erwerbsfaehig und im erwerbsfaehigen Alter.
    const erwachsene = haushalt.mitglieder.filter(
      (m) => m.istHauptantragsteller || m.istPartnerDesHauptantragstellers,
    );
    const hatErwerbsfaehige = erwachsene.some((m) =>
      istErwerbsfaehigNachSgb2(m, stichtag, antworten, konstanten),
    );
    const imErwerbsalter = erwachsene.filter(
      (m) =>
        alterAmStichtag(m.geburtsdatum, stichtag) >= k.mindestalterJahre &&
        liegtUnterRegelaltersgrenze(m.geburtsdatum, stichtag, konstanten.regelaltersgrenze),
    );
    const ohneAltersrente = imErwerbsalter.filter((m) => m.rente?.art !== 'altersrente');
    // Nur die Antwort aus dem neuen Feld: Das alte "nein" des Haushalts blieb immer eine Absage
    const erwerbsfaehigkeitUngeklaert =
      !hatErwerbsfaehige && ohneAltersrente.some((m) => m.erwerbsfaehigkeit === 'neinUngeklaert');
    if (!hatErwerbsfaehige && imErwerbsalter.length > 0 && ohneAltersrente.length === 0) {
      return keinAnspruch(
        'Wer schon eine Altersrente bezieht, bekommt keine Neue Grundsicherung (§ 7 Abs. 4 SGB II). Reicht die Rente nicht, kann das Sozialamt bis zur Regelaltersgrenze Hilfe zum Lebensunterhalt zahlen. Frag dort nach.',
      );
    }
    if (!hatErwerbsfaehige && imErwerbsalter.length > 0 && !erwerbsfaehigkeitUngeklaert) {
      return keinAnspruch(
        'Die Neue Grundsicherung setzt voraus, dass du mindestens 3 Stunden täglich arbeiten kannst (§ 8 SGB II). Bei voller Erwerbsminderung kommt die Grundsicherung im Alter und bei Erwerbsminderung in Frage.',
      );
    }
    if (imErwerbsalter.length === 0) {
      return keinAnspruch(
        `Die Neue Grundsicherung gibt es ab ${k.mindestalterJahre} Jahren bis zur Regelaltersgrenze (§ 7a SGB II). Danach kommt die Grundsicherung im Alter in Frage.`,
      );
    }

    // § 12 SGB II — "uebersteigt": genau auf dem Freibetrag noch kein Ausschluss
    // Ein erwachsenes Kind mit SGB-XII-Leistung gehoert nicht zur Bedarfsgemeinschaft
    const bgMitglieder = haushalt.mitglieder.filter(
      (m) => !(m.istKind && sgb12EmpfaengerIds.includes(m.id)),
    );
    const freibetragCent = vermoegensfreibetragCent({ ...haushalt, mitglieder: bgMitglieder }, k);
    const vermoegenCent = bgMitglieder.reduce((summe, m) => summe + m.vermoegenCent, 0);
    if (vermoegenCent > freibetragCent) {
      return keinAnspruch(
        `Die Ersparnisse im Haushalt liegen über dem Freibetrag von ${euroText(freibetragCent)} (§ 12 SGB II).`,
      );
    }

    // buergergeld.md 6 — lieber ehrlich unvollstaendig als still falsch
    const datenluecken = [
      ...(erwerbsfaehigkeitUngeklaert ? [DATENLUECKE_ERWERBSFAEHIGKEIT] : []),
      ...(haushalt.mitglieder.some((m) => m.isSelfEmployed) ? [DATENLUECKE_SELBSTSTAENDIG] : []),
    ];
    if (datenluecken.length > 0) {
      return {
        berechnung: {
          system: 'buergergeld',
          berechnungsart: 'bedarfsdeckung',
          voraussetzungenErfuellt: false,
          betragCent: 0,
          imGrenzbereich: false,
          datenluecken,
        },
        begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      };
    }

    const r = rechne(haushalt, antworten, konstanten, sgb12EmpfaengerIds, bafoeg);

    // buergergeld.md 3, Schritt 5
    const bedarfslueckeCent = r.bedarfCent - r.anrechenbaresEinkommenCent;
    const betragCent = Math.max(bedarfslueckeCent, 0);

    // SPEC.md 6.3.1 — knapp verfehlt: Abstand kleiner als max(50 Euro, 5 % des Bedarfs)
    const schwelle = konstanten.schwellenwertVielleicht;
    const schwelleCent = Math.max(schwelle.absolutCent, schwelle.relativZumBedarf * r.bedarfCent);
    // Bedarf 0: Uebrig sind nur Kinder, die ihren Bedarf selbst decken
    const imGrenzbereich =
      betragCent === 0 && r.bedarfCent > 0 && -bedarfslueckeCent < schwelleCent;
    const begruendung = begruende(betragCent, r, haushalt, eingabe.sgb12ImHaushalt);
    const studiumText = studierend
      ? [
          ausschlussText(studierend, bafoeg),
          `Dieses Ergebnis gilt nur für die anderen im Haushalt. Vom Einkommen der ${
            ausschlussWegenAusbildung(studierend, bafoeg)?.leistung === 'bab'
              ? 'Person in Ausbildung'
              : 'studierenden Person'
          } zählt dabei nur, was über ihren eigenen Bedarf hinausgeht.`,
        ]
      : [];

    return {
      berechnung: {
        system: 'buergergeld',
        berechnungsart: 'bedarfsdeckung',
        voraussetzungenErfuellt: true,
        betragCent,
        bedarfCent: r.bedarfCent,
        anrechenbaresEinkommenCent: r.anrechenbaresEinkommenCent,
        bedarfslueckeCent,
        imGrenzbereich,
        datenluecken: [],
      },
      begruendung:
        betragCent > 0
          ? {
              ...begruendung,
              erfuellteKriterien: [...begruendung.erfuellteKriterien, ...studiumText],
            }
          : {
              ...begruendung,
              nichtErfuellteKriterien: [...begruendung.nichtErfuellteKriterien, ...studiumText],
            },
    };
  },
};

// ---------------------------------------------------------------------------

function begruende(
  betragCent: number,
  r: Rechnung,
  haushalt: Haushalt,
  sgb12?: Sgb12ImHaushalt,
): Begruendung {
  const erfuellt: string[] = [];
  const nichtErfuellt: string[] = [];
  if (betragCent > 0) {
    erfuellt.push(
      `Dein Einkommen deckt den Bedarf von ${euroText(r.bedarfCent)} im Monat nicht vollständig`,
    );
    if (r.mehrbedarfCent > 0) {
      erfuellt.push(`Darin enthalten ist ein Mehrbedarf von ${euroText(r.mehrbedarfCent)}`);
    }
    // grundsicherung.md 5 — die Miete ist in voller Hoehe angesetzt
    erfuellt.push(
      'Das Amt erkennt Unterkunftskosten nur bis zu einer örtlichen Angemessenheitsgrenze an. Liegt deine Miete darüber, kann der Betrag niedriger ausfallen.',
    );
  } else {
    nichtErfuellt.push(
      `Dein anrechenbares Einkommen von ${euroText(r.anrechenbaresEinkommenCent)} deckt den Bedarf von ${euroText(r.bedarfCent)} im Monat`,
    );
  }
  for (const empfaenger of haushalt.mitglieder.filter((m) => sgb12?.empfaengerIds.includes(m.id))) {
    (betragCent > 0 ? erfuellt : nichtErfuellt).push(
      `${fuerPerson(empfaenger)} gibt es stattdessen Grundsicherung im Alter und bei Erwerbsminderung. Bedarf und Einkommen dieser Person sind hier nicht enthalten.`,
    );
  }
  if (sgb12?.unsicher) {
    (betragCent > 0 ? erfuellt : nichtErfuellt).push(
      'Ob jemand in eurem Haushalt Grundsicherung im Alter oder bei Erwerbsminderung bekommt, steht noch nicht fest. Davon hängt auch dieses Ergebnis ab.',
    );
  }
  return { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt };
}

function keinAnspruch(grund: string): Modulausgabe {
  return {
    berechnung: {
      system: 'buergergeld',
      berechnungsart: 'bedarfsdeckung',
      voraussetzungenErfuellt: false,
      betragCent: 0,
      imGrenzbereich: false,
      datenluecken: [],
    },
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [grund] },
  };
}
