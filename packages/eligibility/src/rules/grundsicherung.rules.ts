import { alterAmStichtag, type Haushalt, type Haushaltsmitglied } from '@eligibilitycheck/shared';
import type {
  GrundsicherungKonstanten,
  Konstanten,
  RegelbedarfKonstanten,
} from '../constants/typen.js';
import type {
  AusbildungsfoerderungImHaushalt,
  Berechnungseingabe,
  Modulausgabe,
  Regelmodul,
} from '../modul.js';
import {
  DATENLUECKE_SELBSTSTAENDIG,
  erfuelltPauschaleAlleinerziehend,
  erwerbsfaehigkeitVon,
  istErwerbsfaehigNachSgb2,
  mehrbedarfCent,
  monateBisRegelaltersgrenze,
  rechnePersonNachSgb2,
  vermoegensfreibetragCent,
} from './buergergeld.rules.js';
import { euroText, fuerPerson, leseIdListe } from './gemeinsam.js';

/**
 * Grundsicherung im Alter und bei Erwerbsminderung (SGB XII, 4. Kapitel).
 * Spec: docs/module-specs/grundsicherung.md, Rechtsquellen und Testvektoren:
 * docs/module-specs/grundsicherung-recherche-2026-12.md · Berechnungstiefe: grob
 *
 * Gerechnet wird je Person (§ 43 Abs. 1 Satz 2, § 43a SGB XII): eigener Bedarf, eigenes
 * Einkommen, dann nur der Ueberschuss des Partners. Eine Bedarfsgemeinschaft gibt es nicht;
 * Einkommen und Vermoegen von Eltern, Kindern und Mitbewohnern zaehlen nie (§ 43 Abs. 5).
 *
 * Nicht abgebildet (die Begruendung sagt es): Werkstattlohn (§ 82 Abs. 3 Satz 2), § 82 Abs. 6,
 * Warmwasser und Ernaehrung (§ 30 Abs. 5, 7), eigene Versicherungsbeitraege (§§ 32, 82 Abs. 2),
 * Fahrtkosten, § 42b, besondere Wohnformen.
 */

export const DATENLUECKE_ERWERBSMINDERUNG =
  'Vor der Regelaltersgrenze gibt es die Grundsicherung nur, wenn feststeht, dass du dauerhaft weniger als 3 Stunden am Tag arbeiten kannst. Das prüft die Rentenversicherung. Stell den Antrag beim Sozialamt trotzdem, es leitet die Prüfung ein.';

/** § 82a Abs. 1, § 82 Abs. 4 SGB XII — 100 Euro und 30 % des Rests, hoechstens halbe Stufe 1 */
export function rentenfreibetragCent(
  bruttoCent: number,
  k: GrundsicherungKonstanten['rentenfreibetrag'],
  regelbedarf: RegelbedarfKonstanten,
): number {
  if (bruttoCent <= k.sockelCent) return bruttoCent;
  return Math.min(
    k.sockelCent + k.satz * (bruttoCent - k.sockelCent),
    k.deckelAnteilStufe1 * regelbedarf.stufe1Cent,
  );
}

// ---------------------------------------------------------------------------
// § 41 SGB XII — wer ist leistungsberechtigt?
// ---------------------------------------------------------------------------

type Zugang = 'berechtigt' | 'ungeklaert' | 'nein';

const istElternteil = (m: Haushaltsmitglied) =>
  m.istHauptantragsteller || m.istPartnerDesHauptantragstellers;

/**
 * § 41 Abs. 2 SGB XII — Altersgrenze erreicht. Im Grenzmonat selbst laeuft die Neue
 * Grundsicherung noch (§ 7a SGB II, § 44 Abs. 3 Satz 3 SGB XII); wer schon Altersrente bezieht,
 * ist dort ausgeschlossen und deshalb ab diesem Monat hier richtig (§ 44 Abs. 2 Satz 1).
 */
function hatAltersgrenzeErreicht(m: Haushaltsmitglied, stichtag: string, k: Konstanten): boolean {
  const monate = monateBisRegelaltersgrenze(m.geburtsdatum, stichtag, k.regelaltersgrenze);
  return monate < 0 || (monate === 0 && m.rente?.art === 'altersrente');
}

function zugang(
  m: Haushaltsmitglied,
  stichtag: string,
  ngAntworten: unknown,
  k: Konstanten,
): Zugang {
  if (alterAmStichtag(m.geburtsdatum, stichtag) < k.buergergeld.volljaehrigAbJahre) return 'nein';
  if (hatAltersgrenzeErreicht(m, stichtag, k)) return 'berechtigt';
  // Die alte Antwort fuer den ganzen Haushalt galt nur den Erwachsenen, nicht ihren Kindern
  const faehigkeit = istElternteil(m)
    ? erwerbsfaehigkeitVon(m, ngAntworten)
    : (m.erwerbsfaehigkeit ?? 'ja');
  // § 41 Abs. 3 — dauerhaft voll erwerbsgemindert und festgestellt; eine Rente ist nicht noetig
  if (faehigkeit === 'neinDauerhaft') return 'berechtigt';
  return faehigkeit === 'neinUngeklaert' ? 'ungeklaert' : 'nein';
}

// ---------------------------------------------------------------------------
// Bedarf und Einkommen je Person
// ---------------------------------------------------------------------------

interface PersonErgebnis {
  readonly mitglied: Haushaltsmitglied;
  readonly bedarfCent: number;
  readonly einkommenCent: number;
  readonly partnerueberschussCent: number;
  /** kann negativ sein */
  readonly fehlbetragCent: number;
  readonly anspruchCent: number;
}

interface Kontext {
  readonly haushalt: Haushalt;
  readonly ngAntworten: unknown;
  readonly konstanten: Konstanten;
  readonly bafoeg?: readonly AusbildungsfoerderungImHaushalt[];
}

function bedarfCent(m: Haushaltsmitglied, { haushalt, ngAntworten, konstanten }: Kontext): number {
  const stichtag = haushalt.pruefungsStichtag;
  const r = konstanten.regelbedarf;
  // Anlage zu § 28 SGB XII — Stufe 2 nur mit Partner in der Wohnung, sonst Stufe 1, auch fuer
  // erwachsene Kinder bei den Eltern (im SGB II waere das Stufe 3)
  const istPaar = haushalt.mitglieder.some((p) => p.istPartnerDesHauptantragstellers);
  const stufe = istPaar && istElternteil(m) ? r.stufe2Cent : r.stufe1Cent;

  // § 30 Abs. 3 SGB XII — die 12 % je Kind gelten nur, "wenn die Voraussetzungen nach Nummer 1
  // nicht vorliegen"; anders als im SGB II also nicht der hoehere der beiden Saetze
  const alleinerziehend = konstanten.buergergeld.mehrbedarf.alleinerziehend;
  const kinderalter = haushalt.mitglieder
    .filter((p) => p.istKind)
    .map((p) => alterAmStichtag(p.geburtsdatum, stichtag))
    .filter((alter) => alter < konstanten.buergergeld.volljaehrigAbJahre);
  const alleinerziehendSatz =
    !m.istHauptantragsteller || haushalt.haushaltstyp !== 'alleinerziehend'
      ? 0
      : erfuelltPauschaleAlleinerziehend(kinderalter, alleinerziehend)
        ? alleinerziehend.satzPauschal
        : Math.min(alleinerziehend.satzJeKind * kinderalter.length, alleinerziehend.hoechstsatz);
  // § 30 Abs. 1 — nur mit Altersgrenze oder voller Erwerbsminderung
  const merkzeichenG =
    m.hatMerkzeichenG === true && zugang(m, stichtag, ngAntworten, konstanten) === 'berechtigt'
      ? konstanten.grundsicherung.merkzeichenGSatz * stufe
      : 0;
  const weitere = mehrbedarfCent(
    stufe,
    alleinerziehendSatz,
    leseIdListe(ngAntworten, 'werdendeMutterIds').includes(m.id),
    konstanten,
  );
  // § 30 Abs. 6 — alle Mehrbedarfe zusammen hoechstens in Hoehe der eigenen Stufe
  return stufe + Math.min(stufe, merkzeichenG + weitere) + unterkunftCent(m, haushalt);
}

/**
 * Kopfteil fuer die antragstellende Person und ihren Partner, in voller Hoehe ohne
 * Angemessenheitsgrenze (SPEC.md v0.13). Wer bei Eltern, Kindern oder Geschwistern wohnt, dem
 * rechnet § 42a Abs. 3 SGB XII die Differenz zweier oertlicher Angemessenheitswerte zu; die
 * fehlen uns. Dann 0 — der Betrag ist ausdruecklich ein Mindestbetrag.
 */
function unterkunftCent(m: Haushaltsmitglied, haushalt: Haushalt): number {
  return istElternteil(m) ? haushalt.warmmieteCent / haushalt.anzahlPersonen : 0;
}

/** § 82, § 82a, § 43 Abs. 2 SGB XII — anrechenbares Einkommen, ohne Kindergeld */
function einkommenCent(
  m: Haushaltsmitglied,
  konstanten: Konstanten,
  unbekannteZeitenGelten: boolean,
): number {
  const k = konstanten.grundsicherung;
  const { erwerbstaetigkeitCent, renteCent, kapitalertraegeCent } = m.einkommen.arten;
  const zusatzrente = m.rente?.zusatzrenteCent ?? 0;

  // § 82 Abs. 3 Satz 1 — 30 % vom Brutto, hoechstens halbe Stufe 1; dazu die
  // Arbeitsmittelpauschale (§ 3 Abs. 5 VO zu § 82)
  const erwerb = Math.min(
    erwerbstaetigkeitCent,
    k.arbeitsmittelCent +
      Math.min(
        k.erwerbsfreibetrag.satz * erwerbstaetigkeitCent,
        k.erwerbsfreibetrag.deckelAnteilStufe1 * konstanten.regelbedarf.stufe1Cent,
      ),
  );
  // § 82a — nur die gesetzliche Rente, brutto
  const zeiten = m.rente?.grundrentenzeiten33 ?? 'unbekannt';
  const grundrente =
    zeiten === 'ja' || (zeiten === 'unbekannt' && unbekannteZeitenGelten)
      ? rentenfreibetragCent(renteCent - zusatzrente, k.rentenfreibetrag, konstanten.regelbedarf)
      : 0;
  // § 82 Abs. 4, 5 — zusaetzliche Altersvorsorge, eigener Freibetrag neben § 82a
  const zusatz = rentenfreibetragCent(zusatzrente, k.rentenfreibetrag, konstanten.regelbedarf);
  // § 43 Abs. 2 — 26 Euro im Kalenderjahr; ponytail: auf zwoelf Monate verteilt
  const kapital = Math.min(kapitalertraegeCent, k.kapitalertraegeFreiJahrCent / 12);

  return (
    Math.max(0, m.einkommen.nettoMonatlichCent - erwerb - grundrente - zusatz - kapital) +
    (m.unterhaltErhaltenCent ?? 0)
  );
}

/**
 * Rechnet alle Berechtigten durch. Grundrentenzeiten "weiss nicht": einmal ohne und einmal mit
 * Freibetrag, der Aufrufer vergleicht.
 */
function rechne(
  berechtigte: readonly Haushaltsmitglied[],
  kontext: Kontext,
  unbekannteZeitenGelten: boolean,
): PersonErgebnis[] {
  const { haushalt, ngAntworten, konstanten } = kontext;
  const stichtag = haushalt.pruefungsStichtag;
  const einkommen = (m: Haushaltsmitglied) => einkommenCent(m, konstanten, unbekannteZeitenGelten);
  const fertig = (
    mitglied: Haushaltsmitglied,
    eigenes: number,
    partnerueberschuss: number,
  ): PersonErgebnis => {
    const bedarf = bedarfCent(mitglied, kontext);
    const fehlbetrag = bedarf - eigenes - partnerueberschuss;
    return {
      mitglied,
      bedarfCent: Math.round(bedarf),
      einkommenCent: Math.round(eigenes),
      partnerueberschussCent: Math.round(partnerueberschuss),
      fehlbetragCent: Math.round(fehlbetrag),
      // Nur hier wird auf volle Cent gerundet; der Haushaltsbetrag ist die Summe dieser Werte
      anspruchCent: Math.max(0, Math.round(fehlbetrag)),
    };
  };

  // 1. Erwachsene Kinder und andere: haengen an niemandem sonst
  const uebrige = berechtigte
    .filter((m) => !istElternteil(m))
    .map((m) => fertig(m, einkommen(m), 0));
  const empfaengerKinder = new Set(
    uebrige.filter((e) => e.anspruchCent > 0).map((e) => e.mitglied.id),
  );

  // 2. Kinder: Kindergeld-Ueberschuss (§ 82 Abs. 1 Satz 3 SGB XII) und ungedeckter Bedarf
  const eltern = haushalt.mitglieder.filter(istElternteil);
  const erwerbsfaehig = (m: Haushaltsmitglied) =>
    istErwerbsfaehigNachSgb2(m, stichtag, ngAntworten, konstanten);
  const hatNeueGrundsicherung = eltern.some(erwerbsfaehig);
  let kindergeldUeberschuss = 0;
  let offenerBedarfKinder = 0;
  for (const kind of haushalt.mitglieder.filter((m) => m.istKind)) {
    const kindergeld = kind.kindergeldWirdBezogen === true ? konstanten.kindergeldMonatlichCent : 0;
    const istErwachsen =
      alterAmStichtag(kind.geburtsdatum, stichtag) >= konstanten.buergergeld.volljaehrigAbJahre;
    // Fuer ein erwachsenes Kind ist Kindergeld Einkommen des Elternteils (BSG B 8 SO 20/09 R
    // Rn. 14) — ausser das Kind steckt in der Neuen Grundsicherung (§ 11 Abs. 1 Satz 5 SGB II)
    if (istErwachsen && (!hatNeueGrundsicherung || empfaengerKinder.has(kind.id))) {
      kindergeldUeberschuss += kindergeld;
      continue;
    }
    const k = rechnePersonNachSgb2(kind, haushalt, ngAntworten, konstanten, kontext.bafoeg);
    const offen = Math.max(0, k.bedarfCent - k.eigenesEinkommenCent);
    kindergeldUeberschuss += Math.max(0, kindergeld - offen);
    offenerBedarfKinder += Math.max(0, offen - kindergeld);
  }
  // ponytail: kindergeldberechtigt ist die antragstellende Person, wie in der NG-Rechnung
  const kindergeldVon = (m: Haushaltsmitglied) =>
    m.istHauptantragsteller ? kindergeldUeberschuss : 0;

  // 3. § 43 Abs. 1 Satz 2 — vom Partner zaehlt nur, was seinen eigenen Bedarf uebersteigt
  const ueberschussVon = (partner: Haushaltsmitglied | undefined): number => {
    if (!partner) return 0;
    const nachSgb12 = Math.max(
      0,
      einkommen(partner) + kindergeldVon(partner) - bedarfCent(partner, kontext),
    );
    if (!erwerbsfaehig(partner)) return nachSgb12;
    /*
     * Partner in der Neuen Grundsicherung. Einkommen, das das SGB II schonen will, darf nicht
     * fuer den SGB-XII-Partner verbraucht werden, und der Ueberschuss geht zuerst an die Kinder
     * in der Neuen Grundsicherung (BSG B 8 SO 20/09 R Rn. 20, 23, 24; § 82 Abs. 3 Satz 3).
     * EIGENE AUSLEGUNG: Das BSG verlangt die Vergleichsberechnung, nennt aber keine Formel. Das
     * Minimum der beiden Ueberschuesse ist unsere Umsetzung (Recherche F6, TV 6c).
     */
    const p = rechnePersonNachSgb2(partner, haushalt, ngAntworten, konstanten, kontext.bafoeg);
    const nachSgb2 =
      p.eigenesEinkommenCent +
      Math.max(0, kindergeldVon(partner) - Math.max(0, p.pauschaleCent - p.rohesEinkommenCent)) -
      p.bedarfCent;
    return Math.max(0, Math.min(nachSgb12, nachSgb2) - offenerBedarfKinder);
  };

  const paar = berechtigte
    .filter(istElternteil)
    .map((m) =>
      fertig(m, einkommen(m) + kindergeldVon(m), ueberschussVon(eltern.find((p) => p.id !== m.id))),
    );
  return [...paar, ...uebrige];
}

// ---------------------------------------------------------------------------
// § 90 SGB XII — Vermoegen
// ---------------------------------------------------------------------------

/**
 * § 1 VO zu § 90 Abs. 2 Nr. 9 — 10.000 Euro je Erwachsenem (der Partner zaehlt immer) und 500
 * Euro je unterhaltener Person. Es zaehlt nur das Vermoegen der Person und ihres Partners.
 *
 * `obergrenzeCent`: Steckt der Partner in der Neuen Grundsicherung, hat er dort eigene
 * Freibetraege (§ 12 SGB II); welcher Weg gilt, ist nicht gesichert (Recherche F7). Ebenso
 * offen ist, ob ein erwachsenes Kind ueberwiegend unterhalten wird. Dazwischen keine Absage.
 */
function vermoegenspruefung(
  m: Haushaltsmitglied,
  { haushalt, ngAntworten, konstanten }: Kontext,
): { vermoegenCent: number; freibetragCent: number; obergrenzeCent: number } {
  const k = konstanten.grundsicherung.vermoegensfreibetrag;
  if (!istElternteil(m)) {
    return {
      vermoegenCent: m.vermoegenCent,
      freibetragCent: k.jeErwachsenemCent,
      obergrenzeCent: k.jeErwachsenemCent,
    };
  }
  const stichtag = haushalt.pruefungsStichtag;
  const partner = haushalt.mitglieder.find((p) => istElternteil(p) && p.id !== m.id);
  const kinder = haushalt.mitglieder.filter((p) => p.istKind);
  const minderjaehrige = kinder.filter(
    (p) => alterAmStichtag(p.geburtsdatum, stichtag) < konstanten.buergergeld.volljaehrigAbJahre,
  ).length;
  const partnerFreibetrag = partner ? k.jeErwachsenemCent : 0;
  const partnerNachSgb2 =
    partner && istErwerbsfaehigNachSgb2(partner, stichtag, ngAntworten, konstanten)
      ? vermoegensfreibetragCent({ ...haushalt, mitglieder: [partner] }, konstanten.buergergeld)
      : 0;
  return {
    vermoegenCent: m.vermoegenCent + (partner?.vermoegenCent ?? 0),
    freibetragCent:
      k.jeErwachsenemCent + partnerFreibetrag + minderjaehrige * k.jeUnterhaltenemCent,
    obergrenzeCent:
      k.jeErwachsenemCent +
      Math.max(partnerFreibetrag, partnerNachSgb2) +
      kinder.length * k.jeUnterhaltenemCent,
  };
}

// ---------------------------------------------------------------------------
// Das Rule-Modul
// ---------------------------------------------------------------------------

export const grundsicherungModul: Regelmodul = {
  system: 'grundsicherung',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'grob',
  unschaerfe: (konstanten) => konstanten.grundsicherung.unschaerfe,

  naechsteSchritte: {
    beschreibung:
      'Die Grundsicherung wird beim Sozialamt beantragt. Sie wird rückwirkend ab dem Ersten des Antragsmonats gezahlt, nicht früher. Stell den Antrag deshalb bald, Unterlagen kannst du nachreichen.',
    benoetigteUnterlagen: [
      'Personalausweis',
      'Rentenbescheid und letzte Rentenanpassung',
      'Nachweise über anderes Einkommen',
      'Kontoauszüge und Vermögensnachweise',
      'Mietvertrag und Nebenkostenabrechnung',
      'gegebenenfalls Schwerbehindertenausweis oder Bescheid über die Erwerbsminderung',
    ],
    zustaendigeStelle: 'Sozialamt der Wohnortgemeinde oder des Landkreises',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const ngAntworten = eingabe.systemSpecificAnswers['buergergeld'];
    const bafoeg = eingabe.ausbildungsfoerderungImHaushalt;
    const kontext: Kontext = { haushalt, ngAntworten, konstanten, ...(bafoeg ? { bafoeg } : {}) };
    const stichtag = haushalt.pruefungsStichtag;
    const erfuellt: string[] = [];
    const nichtErfuellt: string[] = [];
    // § 22 Abs. 1 SGB XII — in einer BAföG-faehigen Ausbildung, auch bei 0 Euro BAföG
    // § 22 Abs. 1 SGB XII nennt auch §§ 51, 57, 58 SGB III (bab.md 6.3)
    const wegen = (m: Haushaltsmitglied) =>
      bafoeg?.find((f) => f.ausgeschlossen && f.personId === m.id);
    const ausgeschlossen = haushalt.mitglieder.find(
      (m) => wegen(m) && zugang(m, stichtag, ngAntworten, konstanten) !== 'nein',
    );
    if (ausgeschlossen) {
      nichtErfuellt.push(
        wegen(ausgeschlossen)?.leistung === 'bab'
          ? `${fuerPerson(ausgeschlossen)} gibt es in einer Ausbildung, für die es Berufsausbildungsbeihilfe geben kann, keine Grundsicherung. Das gilt auch, wenn keine Berufsausbildungsbeihilfe gezahlt wird, weil das Einkommen zu hoch ist (§ 22 SGB XII). In besonderen Härtefällen kann das Sozialamt trotzdem helfen. Frag dort nach.`
          : `${fuerPerson(ausgeschlossen)} gibt es in einer Ausbildung, die mit BAföG gefördert werden kann, keine Grundsicherung. Das gilt auch, wenn kein BAföG gezahlt wird, weil das Einkommen zu hoch ist (§ 22 SGB XII). In besonderen Härtefällen kann das Sozialamt trotzdem helfen. Frag dort nach.`,
      );
    }
    const zugangVon = (m: Haushaltsmitglied): Zugang =>
      m === ausgeschlossen ? 'nein' : zugang(m, stichtag, ngAntworten, konstanten);
    const luecken: { mitglied: Haushaltsmitglied; text: string }[] = haushalt.mitglieder
      .filter((m) => zugangVon(m) === 'ungeklaert')
      .map((mitglied) => ({ mitglied, text: DATENLUECKE_ERWERBSMINDERUNG }));

    const berechtigte = haushalt.mitglieder.filter((m) => zugangVon(m) === 'berechtigt');
    const rechenbar: Haushaltsmitglied[] = [];
    const vermoegenUnklar: Haushaltsmitglied[] = [];
    for (const m of berechtigte) {
      const v = vermoegenspruefung(m, kontext);
      // "uebersteigt": genau auf dem Freibetrag ist unschaedlich
      if (v.vermoegenCent > v.obergrenzeCent) {
        nichtErfuellt.push(
          `${fuerPerson(m)} liegen die Ersparnisse über dem Freibetrag von ${euroText(v.freibetragCent)} (§ 90 SGB XII). Nicht mitzählen: ein selbst bewohntes angemessenes Haus, ein Auto bis etwa 7.500 Euro Wert und Riester-Guthaben. Hast du so etwas mit angegeben, rechne bitte noch einmal ohne.`,
        );
        continue;
      }
      // Durchschnittswerte eines Jahres (§ 4 VO zu § 82) bilden wir nicht ab. Bei Kindern und
      // Mitbewohnern zaehlt nur das eigene Einkommen, beim Paar auch das des Partners.
      const einbezogen = istElternteil(m) ? haushalt.mitglieder.filter(istElternteil) : [m];
      if (einbezogen.some((p) => p.isSelfEmployed)) {
        luecken.push({ mitglied: m, text: DATENLUECKE_SELBSTSTAENDIG });
        continue;
      }
      (v.vermoegenCent > v.freibetragCent ? vermoegenUnklar : rechenbar).push(m);
    }

    const ergebnisse = rechne(rechenbar, kontext, false);
    const mitFreibetrag = rechne(rechenbar, kontext, true);
    const summe = (liste: readonly PersonErgebnis[]) =>
      liste.reduce((s, e) => s + e.anspruchCent, 0);
    const betragCent = summe(ergebnisse);
    const hoechstensCent = summe(mitFreibetrag);

    // SPEC.md 6.3.1 — knapp verfehlt; bei fehlendem Unterkunftsanteil (§ 42a Abs. 3) ist der
    // Kopfteil die Grenze, bis zu der die Miete das Ergebnis drehen koennte
    const schwelle = konstanten.schwellenwertVielleicht;
    const istKnapp = (e: PersonErgebnis) =>
      -e.fehlbetragCent <
      Math.max(
        schwelle.absolutCent,
        schwelle.relativZumBedarf * e.bedarfCent,
        istElternteil(e.mitglied) ? 0 : haushalt.warmmieteCent / haushalt.anzahlPersonen,
      );
    const imGrenzbereich =
      betragCent === 0 &&
      (hoechstensCent > 0 || vermoegenUnklar.length > 0 || ergebnisse.some(istKnapp));

    // --- Begruendung -------------------------------------------------------

    for (const e of ergebnisse) beschreibePerson(e, erfuellt, nichtErfuellt);
    const haupt = betragCent > 0 ? erfuellt : nichtErfuellt;

    if (hoechstensCent > betragCent) {
      haupt.push(
        betragCent > 0
          ? `Wer mindestens 33 Jahre Grundrentenzeiten hat, darf mehr von der Rente behalten (§ 82a SGB XII). Dann wäre der Betrag bis zu ${euroText(hoechstensCent - betragCent)} höher. Ob das zutrifft, steht im Rentenbescheid oder sagt dir die Rentenversicherung.`
          : `Wer mindestens 33 Jahre Grundrentenzeiten hat, darf mehr von der Rente behalten (§ 82a SGB XII). Dann gäbe es etwa ${euroText(hoechstensCent)} im Monat. Ob das zutrifft, steht im Rentenbescheid oder sagt dir die Rentenversicherung.`,
      );
    }
    for (const m of vermoegenUnklar) {
      const v = vermoegenspruefung(m, kontext);
      haupt.push(
        `${fuerPerson(m)} liegen die Ersparnisse über ${euroText(v.freibetragCent)}. Bis ${euroText(v.obergrenzeCent)} können sie trotzdem erlaubt sein, weil nicht eindeutig geregelt ist, welche Freibeträge für alle im Haushalt gelten. Stell den Antrag und lass das Sozialamt entscheiden.`,
      );
    }
    if (ergebnisse.some((e) => !istElternteil(e.mitglied))) {
      haupt.push(
        'Für eine erwachsene Person, die bei Angehörigen wohnt, fehlt uns der Anteil an der Miete. Das Amt berechnet ihn aus örtlichen Werten (§ 42a Abs. 3 SGB XII). Was hier steht, ist deshalb ein Mindestbetrag. Einkommen und Ersparnisse der Eltern zählen nicht.',
      );
    }
    for (const m of haushalt.mitglieder.filter((p) => istElternteil(p) && p !== ausgeschlossen)) {
      const hinweis = hinweisVorAltersgrenze(m, zugangVon(m), stichtag, konstanten);
      if (hinweis) haupt.push(hinweis);
    }
    if (
      berechtigte.some(
        (m) =>
          hatAltersgrenzeErreicht(m, stichtag, konstanten) &&
          m.einkommen.arten.erwerbstaetigkeitCent > 0 &&
          m.einkommen.arten.renteCent === 0,
      )
    ) {
      haupt.push(
        'Wir haben das Einkommen als Arbeitslohn gerechnet. Ist es ganz oder zum Teil eine Rente, wähle bei der Beschäftigung „In Rente“, denn für Renten gelten andere Freibeträge.',
      );
    }

    if (betragCent > 0 || imGrenzbereich) {
      const hatMinderjaehrige = haushalt.mitglieder.some(
        (m) =>
          m.istKind &&
          alterAmStichtag(m.geburtsdatum, stichtag) < konstanten.buergergeld.volljaehrigAbJahre,
      );
      if (hatMinderjaehrige) {
        haupt.push(
          haushalt.mitglieder.some(
            (m) =>
              istElternteil(m) && istErwerbsfaehigNachSgb2(m, stichtag, ngAntworten, konstanten),
          )
            ? 'Der Betrag gilt nur für Erwachsene. Kinder unter 18 gehören bei euch zur Neuen Grundsicherung.'
            : 'Der Betrag gilt nur für Erwachsene. Für Kinder unter 18 kann das Sozialamt zusätzlich Hilfe zum Lebensunterhalt zahlen. Das rechnen wir hier nicht.',
        );
      }
      if ([...rechenbar, ...vermoegenUnklar].some(istElternteil)) {
        // § 35 Abs. 1 Satz 2, 7 SGB XII (seit 1.7.2026)
        haupt.push(
          'Die Miete ist voll angesetzt. Im ersten Jahr erkennt das Amt sie meist an, höchstens aber das Anderthalbfache der örtlichen Grenze. Danach zählt nur die örtliche Grenze, dann kann der Betrag niedriger ausfallen.',
        );
      }
      haupt.push(
        'Mehr kann es geben, wenn du deine Krankenversicherung selbst zahlst, Wasser mit Strom oder Boiler erwärmst, eine teurere Ernährung brauchst, Haftpflicht oder Hausrat versichert hast, Unterhalt zahlst, Fahrtkosten zur Arbeit hast, in einer Werkstatt arbeitest oder neben der Rente Lohn bekommst. Wohnst du in einem Heim oder einer besonderen Wohnform, rechnet das Amt anders. All das ist hier nicht enthalten.',
        `Kinder und Eltern müssen für die Grundsicherung in der Regel nichts zahlen. Erst wenn jemand von ihnen mehr als ${euroText(konstanten.grundsicherung.unterhaltsgrenzeJahrCent)} im Jahr verdient, kann das Amt Unterhalt verlangen (§ 94 Abs. 1a SGB XII).`,
      );
    }

    // Eine Datenluecke verdeckt den rechenbaren Anspruch einer anderen Person nicht. Die Karte
    // zeigt `datenluecken` nur bei 'nicht_pruefbar', deshalb steht sie sonst hier.
    if (betragCent > 0) {
      for (const l of luecken)
        erfuellt.push(`${fuerPerson(l.mitglied)} fehlt uns noch etwas: ${l.text}`);
    }
    if (berechtigte.length === 0 && luecken.length === 0 && nichtErfuellt.length === 0) {
      nichtErfuellt.push(
        'Die Grundsicherung gibt es ab der Regelaltersgrenze oder ab 18 Jahren bei dauerhafter voller Erwerbsminderung (§ 41 SGB XII). Wer arbeiten kann, für den kommt die Neue Grundsicherung in Frage.',
      );
    }

    const anspruchVon = new Map(ergebnisse.map((e) => [e.mitglied.id, e.anspruchCent]));
    const empfaenger = haushalt.mitglieder.filter((m) => (anspruchVon.get(m.id) ?? 0) > 0);
    const paarBetroffen = empfaenger.some(istElternteil);
    return {
      berechnung: {
        system: 'grundsicherung',
        berechnungsart: 'bedarfsdeckung',
        voraussetzungenErfuellt: betragCent > 0 || (rechenbar.length > 0 && luecken.length === 0),
        betragCent,
        imGrenzbereich,
        datenluecken: [...new Set(luecken.map((l) => l.text))],
        teilbetraege: haushalt.mitglieder
          .filter((m) => anspruchVon.has(m.id))
          .map((m) => ({ personId: m.id, betragCent: anspruchVon.get(m.id)! })),
      },
      begruendung: { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt },
      weitereMitgliederOhneAusschluss: haushalt.mitglieder.some(
        (m) => !empfaenger.includes(m) && !(paarBetroffen && istElternteil(m)),
      ),
    };
  },
};

// ---------------------------------------------------------------------------

function beschreibePerson(e: PersonErgebnis, erfuellt: string[], nichtErfuellt: string[]): void {
  const partner =
    e.partnerueberschussCent > 0
      ? ` Dazu kommen ${euroText(e.partnerueberschussCent)}, die im Einkommen der anderen Person über deren eigenen Bedarf hinausgehen.`
      : '';
  const anfang = `${fuerPerson(e.mitglied)} rechnen wir mit einem Bedarf von ${euroText(e.bedarfCent)} im Monat. Angerechnet werden ${euroText(e.einkommenCent)} eigenes Einkommen.${partner}`;
  if (e.anspruchCent > 0) erfuellt.push(`${anfang} Das reicht nicht aus.`);
  else nichtErfuellt.push(`${anfang} Das deckt den Bedarf.`);
}

/** Hinweise fuer Personen kurz vor der Altersgrenze, die hier (noch) nicht berechtigt sind */
function hinweisVorAltersgrenze(
  m: Haushaltsmitglied,
  z: Zugang,
  stichtag: string,
  konstanten: Konstanten,
): string | undefined {
  if (z !== 'nein') return undefined;
  // § 7 Abs. 4 SGB II schliesst sie dort aus, § 41 SGB XII greift noch nicht
  if (m.rente?.art === 'altersrente') {
    return `${fuerPerson(m)} gibt es die Grundsicherung erst ab der Regelaltersgrenze, auch wenn schon eine Altersrente gezahlt wird. Bis dahin kann das Sozialamt Hilfe zum Lebensunterhalt zahlen. Frag dort nach.`;
  }
  // Die Frage nach den 3 Stunden ist mit "Ja" vorbelegt; bei einer EM-Rente leicht zu uebersehen
  if (m.rente?.art === 'erwerbsminderung') {
    return `${fuerPerson(m)} ist eine Rente wegen Erwerbsminderung angegeben, aber auch, dass 3 Stunden Arbeit am Tag möglich sind. Ist die Rente unbefristet und wegen voller Erwerbsminderung, ändere die Angabe zur Arbeit. Dann prüfen wir die Grundsicherung.`;
  }
  if (monateBisRegelaltersgrenze(m.geburtsdatum, stichtag, konstanten.regelaltersgrenze) === 0) {
    return `${fuerPerson(m)} wird die Regelaltersgrenze in diesem Monat erreicht. Bis zum Monatsende ist die Neue Grundsicherung zuständig, ab dem nächsten Ersten die Grundsicherung im Alter. Stell den Antrag beim Sozialamt schon jetzt, damit keine Lücke entsteht.`;
  }
  return undefined;
}
