import {
  alterAmStichtag,
  type Haushalt,
  type Haushaltsmitglied,
  type ModuleCalculation,
} from '@eligibilitycheck/shared';
import type { Konstanten } from '../constants/index.js';
import type { WbsLandesregel, WbsStufe } from '../constants/typen.js';
import type { Begruendung, Berechnungseingabe, Modulausgabe, Regelmodul } from '../modul.js';
import { euroText } from './gemeinsam.js';
import { jahreseinkommenCent, unterhaltsabzugJahrCent, zahlungsarten } from './wohngeld.rules.js';

/**
 * Wohnberechtigungsschein — Berechtigung ohne Geldbetrag, 16 Landesregeln.
 * Spec: docs/module-specs/wbs.md · Werte: constants/wbs-laender.ts
 *
 * Gerechnet wird mit ZWEI Einkommen, weil der Wizard nicht nach Behinderung, Ehedatum oder
 * Kinderbetreuung fragt: `einkommenCent` nimmt nur Freibetraege, die sich aus den Angaben
 * ergeben — wer damit unter der Grenze liegt, bekommt "ja". `mindestensCent` zieht zusaetzlich
 * ab, was fuer diesen Haushalt realistisch moeglich ist — erst wer auch damit darueber liegt,
 * bekommt "nein". Dazwischen: "vielleicht", mit den Freibetraegen im Klartext.
 */

const ANDERES_LAND =
  'Ein WBS gilt oft nur in dem Bundesland, das ihn ausstellt. Willst du in ein anderes Land ziehen, stell den Antrag dort; dann gelten dessen Grenzen.';

export const DATENLUECKE_SAARLAND =
  'Für das Saarland liegen uns die geltenden Einkommensgrenzen nicht verlässlich vor. Frag beim Wohnungsamt deiner Stadt oder Gemeinde nach. Dass wir es nicht ausrechnen können, heißt nicht, dass du keinen Anspruch hast';

/** Ein Abzug, nach dem der Wizard nicht fragt und der das Ergebnis kippen kann */
interface MoeglicherAbzug {
  readonly cent: number;
  readonly text: string;
}

export interface WbsRechnung {
  /** nach Werbungskosten, Pauschalabzuegen und den bekannten Freibetraegen, im Jahr */
  readonly einkommenCent: number;
  readonly mindestensCent: number;
  readonly moeglicheAbzuege: readonly MoeglicherAbzug[];
  /** Unterhaltsvorschuss zaehlt ueberall mit; hier der Betrag, der dazukommen koennte */
  readonly moeglicherUnterhaltsvorschussCent: number;
  readonly stufen: readonly (WbsStufe & { readonly grenzeCent: number })[];
  /** SH — die Grenze dieses Haushalts steht nicht in der amtlichen Tabelle */
  readonly grenzeNurUntergrenze: boolean;
}

/** exportiert fuer die Testvektoren: deren Betraege sind von Hand gerechnet */
export function berechneWbs(
  haushalt: Haushalt,
  regel: WbsLandesregel,
  konstanten: Konstanten,
  wohngeldAntworten?: unknown,
): WbsRechnung {
  const moeglich: MoeglicherAbzug[] = [];
  const kinder = haushalt.mitglieder.filter((m) => istKindNachEstg(m, haushalt));

  // --- Einkommen je Person. In hundertstel Cent, damit die Prozentsaetze exakt bleiben. ---
  let summeHundertstel = 0;
  let zweifelhaftCent = 0;
  let mehrPauschaleRenteCent = 0;
  let mehrPauschaleVorsorgeCent = 0;

  for (const m of haushalt.mitglieder) {
    const basisCent = jahresbasisCent(m, kinder.includes(m), regel, konstanten);
    const gezahlt = zahlungsarten(m.erwerbsstatusPrimaer, m.id, wohngeldAntworten);
    const arten = Object.values(gezahlt).filter(Boolean).length;
    const einkommenHundertstel = basisCent * (100 - regel.satzProzentJeZahlungsart * arten);
    const einkommenCent = einkommenHundertstel / 100;
    summeHundertstel += einkommenHundertstel;

    // § 24 Abs. 1 Nr. 5 WoFG, § 7 HWoFG — eigenes Einkommen eines Kindes von 16 bis 24
    const alter = alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);
    if (m.istKind && alter >= 16 && alter < 25 && m.einkommen.arten.erwerbstaetigkeitCent > 0) {
      const hoechstens = regel.freibetraege.kindeseinkommenHoechstensCent ?? 0;
      summeHundertstel -= Math.min(hoechstens * 100, einkommenHundertstel);
    }

    if (istHerkunftUnklar(m)) {
      zweifelhaftCent += einkommenCent;
      continue;
    }
    // Kapitalertraege und Sonstiges zaehlen nicht in jedem Land
    zweifelhaftCent += Math.min(
      einkommenCent,
      (m.einkommen.arten.kapitalertraegeCent + m.einkommen.arten.sonstigeCent) * 12,
    );
    // Rentner zahlen hoechstens Steuer und KV/PV; alle anderen koennen alle drei Arten zahlen
    const nurRente = m.erwerbsstatusPrimaer === 'rente' && !m.isEmployed;
    const mehr =
      (basisCent * regel.satzProzentJeZahlungsart * Math.max(0, (nurRente ? 2 : 3) - arten)) / 100;
    if (nurRente) mehrPauschaleRenteCent += mehr;
    else mehrPauschaleVorsorgeCent += mehr;
  }

  const satz = regel.satzProzentJeZahlungsart;
  merke(
    moeglich,
    zweifelhaftCent,
    'Einnahmen, die kein Lohn und keine Rente sind (zum Beispiel Arbeitslosengeld, Elterngeld oder BAföG): Je nach Leistung und Land zählen sie ganz, zum Teil oder gar nicht.',
  );
  merke(
    moeglich,
    mehrPauschaleRenteCent,
    `Steuern auf die Rente: Wer Einkommensteuer zahlt, bekommt pauschal weitere ${satz} % abgezogen.`,
  );
  merke(
    moeglich,
    mehrPauschaleVorsorgeCent,
    `Steuern, Kranken- und Rentenversicherung oder Altersvorsorge: Für jede Art, die gezahlt wird, gehen pauschal ${satz} % ab. Wir haben hier weniger angesetzt als möglich.`,
  );

  const bekannt = bekannteFreibetraegeCent(haushalt, kinder, regel);
  const einkommenCent = Math.max(0, Math.ceil(summeHundertstel / 100) - bekannt);

  const { grenzen, grenzeNurUntergrenze } = berechneGrenzen(haushalt, kinder.length, regel);
  merkeNichtAbgefragte(moeglich, haushalt, regel);
  if (haushalt.mitglieder.some((m) => m.isEmployed)) {
    /*
     * Ueberall zaehlen die Einkuenfte nach den TATSAECHLICHEN Werbungskosten, wenn sie ueber dem
     * Pauschbetrag liegen. Wie hoch, wissen wir nicht: angesetzt ist der Grenzbereich aus SPEC.md
     * 6.3.1, hier bezogen auf die Einkommensgrenze.
     */
    const grenzeCent = Math.max(
      0,
      ...grenzen.filter((s) => !s.nurBestimmteWohnungen).map((s) => s.grenzeCent),
    );
    merke(
      moeglich,
      Math.round(grenzeCent * konstanten.schwellenwertVielleicht.relativZumBedarf),
      `Werbungskosten: Wer im Jahr mehr als ${euroText(konstanten.arbeitnehmerPauschbetragJahrCent)} für die Arbeit ausgibt, etwa für einen langen Arbeitsweg, kann den tatsächlichen Betrag abziehen.`,
    );
  }

  return {
    einkommenCent,
    mindestensCent: Math.max(
      0,
      Math.floor(einkommenCent - moeglich.reduce((summe, abzug) => summe + abzug.cent, 0)),
    ),
    moeglicheAbzuege: moeglich,
    moeglicherUnterhaltsvorschussCent: moeglicherUnterhaltsvorschussCent(haushalt, konstanten),
    stufen: grenzen,
    grenzeNurUntergrenze,
  };
}

function merke(liste: MoeglicherAbzug[], cent: number, text: string): void {
  if (cent > 0) liste.push({ cent, text });
}

/**
 * Jahreseinkommen nach Werbungskosten, vor den Pauschalabzuegen (§ 21 WoFG und die
 * Landesregeln). Lohn, Rente, Gewinn und Unterhalt wie beim Wohngeld; dazu die
 * Sonderzahlungen, die zum Jahreslohn gehoeren.
 *
 * ponytail: Der Arbeitnehmer-Pauschbetrag ist schon auf den Monatslohn gedeckelt. Nur wer
 * unter 102,50 Euro im Monat verdient und Sonderzahlungen bekommt, steht hier zu hoch.
 */
function jahresbasisCent(
  m: Haushaltsmitglied,
  istKind: boolean,
  regel: WbsLandesregel,
  konstanten: Konstanten,
): number {
  const unterhaltCent = (m.unterhaltErhaltenCent ?? 0) * 12;
  const unterhaltPauschaleCent = Math.min(unterhaltCent, regel.unterhaltPauschaleCent ?? 0);

  // § 14 WFNG NRW — die Ausbildungsverguetung eines Kindes zaehlt nicht
  if (
    regel.ausbildungsverguetungKindZaehltNicht &&
    istKind &&
    m.erwerbsstatusPrimaer === 'ausbildung'
  ) {
    return unterhaltCent - unterhaltPauschaleCent;
  }
  return (
    jahreseinkommenCent(m, {
      arbeitnehmerJahrCent: konstanten.arbeitnehmerPauschbetragJahrCent,
      renteJahrCent: konstanten.rentenPauschbetragJahrCent,
    }) +
    (m.sonderzahlungenJahrCent ?? 0) -
    unterhaltPauschaleCent
  );
}

/**
 * Der Wizard fragt nach einem Betrag je Person, nicht nach seiner Herkunft. Wer weder
 * arbeitet noch Rente bekommt, hat Arbeitslosengeld, Elterngeld, BAfoeG, einen Nebenjob …
 * Das zaehlt je Land verschieden: im "ja" voll, im "nein" gar nicht.
 */
function istHerkunftUnklar(m: Haushaltsmitglied): boolean {
  return (
    !m.isEmployed &&
    !m.isSelfEmployed &&
    m.erwerbsstatusPrimaer !== 'ausbildung' &&
    m.erwerbsstatusPrimaer !== 'rente'
  );
}

/**
 * § 32 Abs. 1 bis 5 EStG — nur diese Kinder erhoehen die Grenze: minderjaehrige, und
 * volljaehrige, fuer die es noch Kindergeld gibt (Ausbildung bis 25, Behinderung).
 */
function istKindNachEstg(m: Haushaltsmitglied, haushalt: Haushalt): boolean {
  if (!m.istKind) return false;
  const alter = alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);
  if (alter < 18) return true;
  return (
    m.kindergeldWirdBezogen === true && (alter < 25 || m.erwerbsfaehigkeit === 'neinDauerhaft')
  );
}

/** Frei- und Abzugsbetraege, die sich ohne Rueckfrage aus den Angaben ergeben */
function bekannteFreibetraegeCent(
  haushalt: Haushalt,
  kinder: readonly Haushaltsmitglied[],
  regel: WbsLandesregel,
): number {
  const f = regel.freibetraege;
  let summe = unterhaltsabzugCent(haushalt, regel);

  if (haushalt.anzahlPersonen === 2) summe += f.zweiPersonenCent ?? 0;
  if (kinder.length > 0) summe += f.haushaltMitKindCent ?? 0;
  summe += kinder.length * (f.jeKindCent ?? 0);

  const allein = f.alleinerziehend;
  if (allein && haushalt.haushaltstyp === 'alleinerziehend') {
    const elternteil = haushalt.mitglieder.find((m) => m.istHauptantragsteller);
    const arbeitet =
      elternteil?.isEmployed === true ||
      elternteil?.isSelfEmployed === true ||
      elternteil?.erwerbsstatusPrimaer === 'ausbildung';
    const zaehlend = kinder.filter(
      (kind) =>
        kind.kindergeldWirdBezogen === true &&
        alterAmStichtag(kind.geburtsdatum, haushalt.pruefungsStichtag) <
          (allein.unterJahren ?? Infinity),
    ).length;
    if (zaehlend > 0 && (arbeitet || !allein.nurErwerbstaetig)) {
      summe += zaehlend * allein.jeKindCent + (allein.erstesKindZusaetzlichCent ?? 0);
    }
  }
  return summe;
}

function unterhaltsabzugCent(haushalt: Haushalt, regel: WbsLandesregel): number {
  // BW — die Hoechstbetraege gelten auch bei einem Titel (Hinweise MLW zu § 12 Abs. 3a)
  const gerechnet = regel.unterhaltDeckelAuchMitTitel
    ? {
        ...haushalt,
        mitglieder: haushalt.mitglieder.map((m) =>
          m.unterhaltGezahlt
            ? { ...m, unterhaltGezahlt: { ...m.unterhaltGezahlt, festgelegt: false } }
            : m,
        ),
      }
    : haushalt;
  return unterhaltsabzugJahrCent(gerechnet, {
    unterhaltsabzugHoechstensJahrCent: regel.unterhaltHoechstensCent,
  });
}

/** Freibetraege, die es in diesem Land gibt und die fuer diesen Haushalt infrage kommen */
function merkeNichtAbgefragte(
  moeglich: MoeglicherAbzug[],
  haushalt: Haushalt,
  regel: WbsLandesregel,
): void {
  const { behinderung, ehe, kinderbetreuung } = regel.nichtAbgefragt;
  const n = haushalt.anzahlPersonen;
  const alter = (m: Haushaltsmitglied) =>
    alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);

  /*
   * BW hebt bei Schwerbehinderung die Grenze, statt das Einkommen zu senken. Fuer den
   * Vergleich ist beides dasselbe.
   * ponytail: hoechstens zwei Personen mit Behinderung; das "nein" sagt das dazu. Ausbau:
   * GdB und Pflegegrad je Person abfragen.
   */
  if (behinderung && n >= (behinderung.abPersonen ?? 1)) {
    merke(
      moeglich,
      behinderung.cent * Math.min(2, n),
      `Behinderung oder Pflegebedarf: bis zu ${euroText(behinderung.cent)} im Jahr je Person, ${behinderung.wer}.`,
    );
  }

  const paar = haushalt.mitglieder.filter(
    (m) => m.istHauptantragsteller || m.istPartnerDesHauptantragstellers,
  );
  if (
    ehe &&
    paar.length === 2 &&
    n >= (ehe.abPersonen ?? 2) &&
    paar.every((m) => alter(m) < (ehe.beideUnterJahren ?? Infinity))
  ) {
    merke(moeglich, ehe.cent, `Ehe: ${euroText(ehe.cent)} im Jahr, ${ehe.wer}.`);
  }

  if (kinderbetreuung) {
    const betreut = haushalt.mitglieder.filter(
      (m) => m.istKind && alter(m) < kinderbetreuung.unterJahren,
    ).length;
    merke(
      moeglich,
      betreut * kinderbetreuung.jeKindCent,
      `Kosten für Kinderbetreuung: 80 % davon, höchstens ${euroText(kinderbetreuung.jeKindCent)} im Jahr je Kind unter ${kinderbetreuung.unterJahren}.`,
    );
  }

  // BW — Unterhalt an andere als Kind oder Ex-Partner·in: in den Hinweisen nicht geregelt
  const ungeregelt = haushalt.mitglieder.reduce((summe, m) => {
    const zahlung = m.unterhaltGezahlt;
    return zahlung && regel.unterhaltHoechstensCent[zahlung.empfaenger] === 0
      ? summe + zahlung.betragMonatlichCent * 12
      : summe;
  }, 0);
  merke(
    moeglich,
    ungeregelt,
    'Gezahlter Unterhalt an diese Person: Ob er abgezogen wird, entscheidet das Amt.',
  );
}

/**
 * Wer allein mit Kindern lebt und keinen oder wenig Unterhalt bekommt, hat oft Anspruch auf
 * Unterhaltsvorschuss — und der zaehlt in allen Laendern als Einkommen des Kindes. Der Wizard
 * fragt ihn nicht ab. Hier der hoechste Betrag: Mindestunterhalt minus Kindergeld (§ 2 UVG).
 *
 * ponytail: nur Alleinerziehende; mit neuer Partnerin oder neuem Partner im Haushalt (§ 1
 * Abs. 3 UVG) fehlt der Hinweis. Die 200 (HE) und 102 Euro (NW) Pauschale bleiben aussen vor.
 */
function moeglicherUnterhaltsvorschussCent(haushalt: Haushalt, konstanten: Konstanten): number {
  if (haushalt.haushaltstyp !== 'alleinerziehend') return 0;
  const uvg = konstanten.unterhaltsvorschuss;
  let summe = 0;
  for (const m of haushalt.mitglieder) {
    const alter = alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);
    if (!m.istKind || alter >= uvg.altersgrenzeUnterJahren) continue;
    const { stufe1, stufe2, stufe3 } = uvg.mindestunterhaltCent;
    const mindestunterhalt =
      alter >= uvg.altersstufeAbJahren.stufe3
        ? stufe3
        : alter >= uvg.altersstufeAbJahren.stufe2
          ? stufe2
          : stufe1;
    summe += Math.max(
      0,
      mindestunterhalt - konstanten.kindergeldMonatlichCent - (m.unterhaltErhaltenCent ?? 0),
    );
  }
  return summe * 12;
}

// ---------------------------------------------------------------------------
// Einkommensgrenze
// ---------------------------------------------------------------------------

function berechneGrenzen(
  haushalt: Haushalt,
  anzahlKinder: number,
  regel: WbsLandesregel,
): { grenzen: WbsRechnung['stufen']; grenzeNurUntergrenze: boolean } {
  const n = haushalt.anzahlPersonen;
  let grenzeNurUntergrenze = false;

  const grenzen = regel.stufen.map((stufe) => {
    const g = stufe.grenze;
    let grenzeCent: number;
    if ('summen' in g) {
      const erwachsene = n - anzahlKinder;
      const exakt = g.summen.find((s) => s.erwachsene === erwachsene && s.kinder === anzahlKinder);
      grenzeNurUntergrenze = exakt === undefined;
      // Mehr Personen und mehr Kinder heben die Grenze: Der groesste kleinere Haushalt ist sicher
      grenzeCent =
        exakt?.cent ??
        Math.max(
          ...g.summen
            .filter((s) => s.erwachsene + s.kinder <= n && s.kinder <= anzahlKinder)
            .map((s) => s.cent),
        );
    } else {
      // § 9 Abs. 2 WoFG — der Kinderbetrag kommt auch beim Zwei-Personen-Haushalt dazu
      grenzeCent =
        (n === 1 ? g.p1Cent : g.p2Cent + g.jeWeitereCent * (n - 2)) + g.jeKindCent * anzahlKinder;
    }
    if (regel.aufVolleHundertEuro) grenzeCent = Math.ceil(grenzeCent / 10000) * 10000;
    return { ...stufe, grenzeCent };
  });

  return { grenzen, grenzeNurUntergrenze };
}

// ---------------------------------------------------------------------------
// Das Rule-Modul
// ---------------------------------------------------------------------------

export const wbsModul: Regelmodul = {
  system: 'wbs',
  berechnungsart: 'berechtigung',
  betragsart: 'keineGeldleistung',
  genauigkeit: 'detailliert',

  naechsteSchritte: {
    beschreibung: `Den WBS beantragst du beim Wohnungsamt. Erst mit dem WBS kannst du eine geförderte Wohnung mieten. Wie groß sie sein darf, steht auf dem Schein. Bist du schwanger, sag das beim Antrag: Das Kind zählt oft schon mit. ${ANDERES_LAND}`,
    benoetigteUnterlagen: [
      'Ausweis oder Aufenthaltstitel',
      'Meldebescheinigung aller Personen im Haushalt',
      'Einkommensnachweise aller Personen, oft für die letzten 12 Monate',
      'wenn vorhanden: Schwerbehindertenausweis, Bescheid über den Pflegegrad, Heiratsurkunde',
      'wenn du Unterhalt zahlst: Nachweis darüber',
    ],
    zustaendigeStelle: 'Wohnungsamt oder Bürgeramt deiner Stadt oder Gemeinde',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const regel = konstanten.wbs[haushalt.wohnsituation.bundesland];
    if (!regel) return keineAussage(DATENLUECKE_SAARLAND);
    if (regel.gueltigAb && haushalt.pruefungsStichtag < regel.gueltigAb) {
      return keineAussage(
        'Für diesen Tag liegen uns die Einkommensgrenzen deines Landes nicht vor',
      );
    }
    if (regel.selbststaendigNichtPruefbar && haushalt.mitglieder.some((m) => m.isSelfEmployed)) {
      return keineAussage(regel.selbststaendigNichtPruefbar);
    }

    const r = berechneWbs(haushalt, regel, konstanten, eingabe.systemSpecificAnswers['wohngeld']);
    return werteAus(haushalt, regel, r);
  },
};

function werteAus(haushalt: Haushalt, regel: WbsLandesregel, r: WbsRechnung): Modulausgabe {
  const regulaer = r.stufen.filter((s) => !s.nurBestimmteWohnungen);
  const hoechsteRegulaere = regulaer.at(-1);
  if (!hoechsteRegulaere) throw new Error('WBS-Landesregel ohne regulaere Stufe');

  // Die NIEDRIGSTE eingehaltene Stufe: Mit ihr stehen alle hoeheren ebenfalls offen
  const stufe = regulaer.find((s) => r.einkommenCent <= s.grenzeCent);
  const uvgCent = r.moeglicherUnterhaltsvorschussCent;
  const uvgKippt = stufe !== undefined && r.einkommenCent + uvgCent > hoechsteRegulaere.grenzeCent;
  const vermoegenZuHoch =
    stufe !== undefined &&
    regel.vermoegenFaktor !== undefined &&
    haushalt.vermoegenGesamtCent >= regel.vermoegenFaktor * stufe.grenzeCent;

  // Auf volle Euro auf: So steht ein Cent ueber der Grenze nie als "gleich hoch" im Report
  const einkommenText = euroText(Math.ceil(r.einkommenCent / 100) * 100);
  const vergleich = `Das anrechenbare Einkommen deines Haushalts liegt bei ${einkommenText} im Jahr. Die ${regulaer.length > 1 ? 'höchste Grenze' : 'Grenze'} für deinen Haushalt liegt bei ${euroText(hoechsteRegulaere.grenzeCent)}.`;
  const annahmen = begruendeAnnahmen(haushalt, regel);
  const hinweise = regel.hinweise ?? [];

  if (stufe) {
    const erfuellt = [
      `Das anrechenbare Einkommen deines Haushalts liegt bei ${einkommenText} im Jahr und damit nicht über der Grenze von ${euroText(stufe.grenzeCent)}.`,
      ...(regulaer.length > 1
        ? [
            `Deine Stufe: ${stufe.name}. Je niedriger die Stufe, desto mehr geförderte Wohnungen kommen infrage.`,
          ]
        : []),
      ...(stufe.bedeutung ? [stufe.bedeutung] : []),
      ...(!uvgKippt && r.einkommenCent + uvgCent > stufe.grenzeCent
        ? [
            'Bekommst du für ein Kind Unterhaltsvorschuss, zählt er mit. Dann kann es eine höhere Stufe werden.',
          ]
        : []),
      ...flaecheUndDauer(haushalt, regel),
      ...annahmen,
      ...hinweise,
    ];
    const offen = [
      ...(uvgKippt
        ? [
            `Bekommst du für ein Kind Unterhaltsvorschuss, zählt er als Einkommen: bis zu ${euroText(uvgCent)} im Jahr. Damit könntet ihr über der Grenze liegen.`,
          ]
        : []),
      ...(vermoegenZuHoch
        ? [
            `Eure Ersparnisse sind im Verhältnis zur Grenze hoch. Das Amt kann den WBS deshalb ablehnen, obwohl das Einkommen passt.`,
          ]
        : []),
    ];
    return ergebnis(offen.length > 0 ? 'vielleicht' : 'ja', erfuellt, offen);
  }

  // Ueber der Regelgrenze: Was koennte sie doch noch einhalten lassen?
  const bestimmte = r.stufen.filter((s) => s.nurBestimmteWohnungen);
  const bestimmteStufe = bestimmte.find((s) => r.einkommenCent <= s.grenzeCent);
  const hoechste = bestimmte.at(-1) ?? hoechsteRegulaere;
  const ungeklaert =
    regel.ungeklaertDarueber ??
    (r.grenzeNurUntergrenze
      ? 'Für einen Haushalt wie deinen nennt die amtliche Tabelle keinen Wert. Sicher ist nur die hier genannte Grenze eines kleineren Haushalts; eure liegt höher.'
      : undefined);
  const mitAbzuegenRegulaer = r.mindestensCent <= hoechsteRegulaere.grenzeCent;
  const mitAbzuegenIrgendeine = r.mindestensCent <= hoechste.grenzeCent;

  if (bestimmteStufe || mitAbzuegenIrgendeine || ungeklaert) {
    const zeigeAbzuege = mitAbzuegenRegulaer || (mitAbzuegenIrgendeine && !bestimmteStufe);
    return ergebnis(
      'vielleicht',
      [],
      [
        vergleich,
        ...(ungeklaert ? [ungeklaert] : []),
        ...(bestimmteStufe
          ? [
              `Für bestimmte geförderte Wohnungen gilt eine höhere Grenze: ${bestimmteStufe.name}, für dich ${euroText(bestimmteStufe.grenzeCent)}. Die hältst du ein. Frag beim Wohnungsamt, ob es solche Wohnungen gibt.`,
            ]
          : []),
        ...(zeigeAbzuege && r.moeglicheAbzuege.length > 0
          ? [
              'Es kann auch reichen, wenn etwas davon auf deinen Haushalt zutrifft. Danach fragen wir hier nicht:',
              ...r.moeglicheAbzuege.map((abzug) => abzug.text),
            ]
          : []),
        ...annahmen,
        ...hinweise,
      ],
    );
  }

  return ergebnis(
    'nein',
    [],
    [
      vergleich,
      ...(bestimmte.length > 0
        ? [
            `Auch die höhere Grenze für bestimmte geförderte Wohnungen (${euroText(hoechste.grenzeCent)}) ist überschritten.`,
          ]
        : []),
      'Das gilt auch dann noch, wenn wir Freibeträge abziehen, nach denen wir nicht fragen. Frag trotzdem beim Wohnungsamt nach, wenn du sehr hohe Werbungskosten hast (zum Beispiel einen langen Arbeitsweg), wenn mehr als zwei von euch eine Behinderung haben oder wenn ihr ein Kind erwartet.',
      ...(regel.anpassungMoeglichAb && haushalt.pruefungsStichtag >= regel.anpassungMoeglichAb
        ? [
            'Dein Land kann die Grenzen für dieses Jahr erhöht haben. Wir rechnen mit den bisherigen.',
          ]
        : []),
      ...annahmen,
      ...hinweise,
      ANDERES_LAND,
    ],
  );
}

/** Womit gerechnet wurde, soweit es das Ergebnis verschieben kann */
function begruendeAnnahmen(haushalt: Haushalt, regel: WbsLandesregel): string[] {
  const texte: string[] = [];
  const zeitraum =
    regel.zeitraum === 'vorjahr'
      ? ' Das Amt schaut meist auf das vorige Kalenderjahr.'
      : regel.zeitraum === 'letzte12Monate'
        ? ' Das Amt schaut meist auf die letzten 12 Monate.'
        : '';
  const pauschale =
    regel.satzProzentJeZahlungsart > 0 && haushalt.mitglieder.some((m) => m.isEmployed)
      ? ' Beim Lohn sind pauschale Abzüge für Steuern, Kranken- und Rentenversicherung drin. Wer nicht alle drei zahlt, etwa mit Minijob oder als Beamtin oder Beamter, hat ein höheres anrechenbares Einkommen.'
      : '';
  texte.push(`Gerechnet haben wir mit den heutigen Monatsbeträgen mal 12.${zeitraum}${pauschale}`);

  if (haushalt.mitglieder.some((m) => m.isSelfEmployed)) {
    texte.push(
      'Bei Selbstständigen zählt oft der Gewinn eines abgeschlossenen Jahres. Weicht er von deiner Angabe ab, kann sich das Ergebnis ändern.',
    );
  }
  if (
    haushalt.mitglieder.some(
      (m) => !m.istKind && istHerkunftUnklar(m) && m.einkommen.bruttoMonatlichCent === 0,
    )
  ) {
    texte.push(
      'Hast du Leistungen wie Arbeitslosengeld oder Elterngeld nicht angegeben? In vielen Ländern zählen sie als Einkommen.',
    );
  }
  return texte;
}

/** Nur, wo die Werte fuer den WBS selbst belegt sind (nicht bloss als Foerderflaeche) */
function flaecheUndDauer(haushalt: Haushalt, regel: WbsLandesregel): string[] {
  const n = haushalt.anzahlPersonen;
  const texte: string[] = [];
  if (regel.flaeche) {
    const { qm, jeWeitereQm, alleinerziehendMitEinemKindQm } = regel.flaeche;
    const flaeche =
      n === 2 && haushalt.haushaltstyp === 'alleinerziehend' && alleinerziehendMitEinemKindQm
        ? alleinerziehendMitEinemKindQm
        : (qm[Math.min(n, 5) - 1] ?? 0) + jeWeitereQm * Math.max(0, n - 5);
    texte.push(`Die Wohnung darf in der Regel bis zu ${flaeche} Quadratmeter groß sein.`);
  }
  if (regel.einRaumJePerson) {
    texte.push(
      n === 1
        ? 'Für dich allein ist in der Regel ein Zimmer oder eine Wohnung bis 50 Quadratmeter vorgesehen.'
        : `Für deinen Haushalt sind in der Regel bis zu ${n} Zimmer vorgesehen, eins je Person.`,
    );
  }
  if (regel.gueltigkeit) texte.push(`Der WBS gilt ${regel.gueltigkeit}.`);
  return texte;
}

function ergebnis(
  status: 'ja' | 'vielleicht' | 'nein',
  erfuellteKriterien: string[],
  nichtErfuellteKriterien: string[],
): Modulausgabe {
  return {
    berechnung: {
      system: 'wbs',
      berechnungsart: 'berechtigung',
      voraussetzungenErfuellt: status === 'ja',
      // Der WBS ist keine Geldleistung; die Karte zeigt ueber `betragsart` keinen Betrag
      betragCent: 0,
      imGrenzbereich: status === 'vielleicht',
      datenluecken: [],
    } satisfies ModuleCalculation,
    begruendung: { erfuellteKriterien, nichtErfuellteKriterien } satisfies Begruendung,
  };
}

function keineAussage(luecke: string): Modulausgabe {
  return {
    berechnung: {
      system: 'wbs',
      berechnungsart: 'berechtigung',
      voraussetzungenErfuellt: false,
      betragCent: 0,
      imGrenzbereich: false,
      datenluecken: [luecke],
    } satisfies ModuleCalculation,
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
  };
}
