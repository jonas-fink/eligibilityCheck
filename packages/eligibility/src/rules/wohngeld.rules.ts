import { Decimal } from 'decimal.js';
import {
  alterAmStichtag,
  type Haushalt,
  type Haushaltsmitglied,
  type ModuleCalculation,
} from '@eligibilitycheck/shared';
import type { WohngeldKonstanten } from '../constants/typen.js';
import type { Mietstufe } from '../ports/referenzdaten.js';
import type { Begruendung, Berechnungseingabe, Modulausgabe, Regelmodul } from '../modul.js';

/**
 * Wohngeld — Miet- bzw. Lastenzuschuss.
 * Spec: docs/module-specs/wohngeld.md · Berechnungstiefe: detailliert
 *
 * Der Vorrang gegenueber der Neuen Grundsicherung (§ 7 WoGG) wird hier bewusst
 * NICHT geprueft — das Modul berechnet seinen Anspruch immer unabhaengig, der
 * Orchestrator setzt ihn danach ggf. auf 0 (wohngeld.md 1, Punkt 2).
 */

// ---------------------------------------------------------------------------
// Anlage 1 und § 12 Abs. 6/7 — der Hoechstbetrag
// ---------------------------------------------------------------------------

/**
 * Hoechstbetrag fuer Miete und Belastung: Anlage 1 zuzueglich Heizkosten- und
 * Klimakomponente (wohngeld.md 4.1, 4.2, 4.3.1).
 *
 * Beide Komponenten sind pauschale Zuschlaege nach Haushaltsgroesse — die
 * Wohnflaeche spielt keine Rolle, und die Klimakomponente haengt nicht am
 * Sanierungszustand des Gebaeudes.
 */
export function berechneHoechstbetragCent(
  anzahlMitglieder: number,
  mietstufe: number,
  k: WohngeldKonstanten,
): number {
  const spalte = mietstufe - 1;
  const grundbetrag = grundbetragCent(anzahlMitglieder, spalte, k);
  return (
    grundbetrag +
    staffelCent(anzahlMitglieder, k.heizkostenkomponenteCent) +
    staffelCent(anzahlMitglieder, k.klimakomponenteCent)
  );
}

function grundbetragCent(anzahlMitglieder: number, spalte: number, k: WohngeldKonstanten): number {
  const zeile = k.anlage1[Math.min(anzahlMitglieder, 6) - 1];
  const wert = zeile?.[spalte];
  const mehrbetrag = k.anlage1MehrbetragCent[spalte];
  if (wert === undefined || mehrbetrag === undefined) {
    // Mietstufe ausserhalb I bis VII — ein Programmierfehler, kein Fachergebnis
    throw new Error(`Unbekannte Mietstufe: ${spalte + 1}`);
  }
  // wohngeld.md 4.3.1 — Anlage 1 endet bei sechs, darueber der Mehrbetrag je Person
  if (anzahlMitglieder <= 6) return wert;
  return wert + mehrbetrag * (anzahlMitglieder - 6);
}

/** § 12 Abs. 6 und 7 WoGG — erste, zweite, dann linear je weiterem Mitglied. */
function staffelCent(
  anzahlMitglieder: number,
  staffel: { ersteCent: number; zweiteCent: number; jeWeitereCent: number },
): number {
  if (anzahlMitglieder <= 1) return staffel.ersteCent;
  return staffel.zweiteCent + staffel.jeWeitereCent * (anzahlMitglieder - 2);
}

// ---------------------------------------------------------------------------
// §§ 13 bis 18 — das bereinigte Gesamteinkommen Y
// ---------------------------------------------------------------------------

/**
 * § 14 Abs. 1 WoGG — Jahreseinkommen sind die positiven Einkuenfte nach § 2 EStG.
 * Bei nichtselbstaendiger Arbeit sind das die Einnahmen abzueglich Werbungskosten,
 * mindestens des Pauschbetrags nach § 9a EStG; ab 2027 NUR des Pauschbetrags
 * (§ 14 Abs. 1 n.F.). Der Pauschbetrag macht die Einkuenfte nicht negativ.
 *
 * Wer nichtselbstaendig arbeitet, steht im Erwerbsstatus: angestellt, in
 * Ausbildung oder mit `isEmployed` (Werkstudent, Rentner mit Minijob).
 * Renten tragen ihren eigenen Pauschbetrag (§ 9a Nr. 3 EStG) auf `arten.renteCent`.
 *
 * Bei Selbststaendigen sind die Einkuenfte der Gewinn (Einnahmen minus
 * Betriebsausgaben); einen Pauschbetrag gibt es nicht. Der Wizard fragt bei
 * "Selbststaendig" deshalb direkt nach dem Gewinn, und `bruttoMonatlichCent`
 * IST dann der Gewinn — hier wird nichts mehr abgezogen.
 */
export function jahreseinkommenCent(
  mitglied: Haushaltsmitglied,
  pauschbetraege: { arbeitnehmerJahrCent: number; renteJahrCent: number },
): number {
  // § 15 Abs. 3 WoGG — Sonderzuwendungen zaehlen zu je einem Zwoelftel, also im Jahr voll
  const sonderzahlungenCent = mitglied.sonderzahlungenJahrCent ?? 0;
  const jahresbruttoCent = mitglied.einkommen.bruttoMonatlichCent * 12 + sonderzahlungenCent;
  const nichtselbststaendig = mitglied.isEmployed || mitglied.erwerbsstatusPrimaer === 'ausbildung';
  const arbeitslohnCent = mitglied.einkommen.arten.erwerbstaetigkeitCent * 12 + sonderzahlungenCent;
  const renteCent = mitglied.einkommen.arten.renteCent * 12;
  /*
   * § 14 Abs. 2 Nr. 19 WoGG — Unterhalt, den die Empfaengerin nach § 22 Nr. 1 Satz 2
   * EStG nicht versteuert (Kindesunterhalt vom anderen Elternteil), zaehlt voll: Die
   * 480 Euro nach Buchst. b gelten nur fuer Geber, die NICHT vorrangig gesetzlich
   * unterhaltsverpflichtet sind. Trennungsunterhalt: Nr. 20a. Kein Pauschbetrag,
   * kein Freibetrag nach § 17 Nr. 4 (keine Erwerbstaetigkeit).
   */
  const unterhaltCent = (mitglied.unterhaltErhaltenCent ?? 0) * 12;
  return (
    jahresbruttoCent +
    unterhaltCent -
    (nichtselbststaendig ? Math.min(pauschbetraege.arbeitnehmerJahrCent, arbeitslohnCent) : 0) -
    Math.min(pauschbetraege.renteJahrCent, renteCent)
  );
}

export interface EinkommenJeMitglied {
  /** nach § 14, also nach Werbungskosten — die Grundlage fuer § 16 */
  readonly jahreseinkommenCent: number;
  /** § 16 WoGG — massgeblich ist die im Bewilligungszeitraum ERWARTETE Zahlung */
  readonly zahltSteuern: boolean;
  readonly zahltKrankenversicherung: boolean;
  readonly zahltRentenversicherung: boolean;
}

/**
 * § 16 WoGG (pauschale Abzuege) und § 17 WoGG (Freibetraege), wohngeld.md 4.5.
 *
 * Je zehn Prozent fuer Steuern, fuer Kranken- und Pflegeversicherung und fuer die
 * gesetzliche Rentenversicherung, kumulativ also hoechstens dreissig Prozent.
 * Massgeblich ist nicht die tatsaechliche Hoehe der Zahlung, sondern ob sie
 * erwartet wird.
 */
export function bereinigtesEinkommenJahrCent(
  mitglieder: readonly EinkommenJeMitglied[],
  freibetraegeJahrCent: number,
  k: WohngeldKonstanten,
): number {
  let summe = 0;
  for (const mitglied of mitglieder) {
    const arten =
      (mitglied.zahltSteuern ? 1 : 0) +
      (mitglied.zahltKrankenversicherung ? 1 : 0) +
      (mitglied.zahltRentenversicherung ? 1 : 0);
    const abzugssatz = k.abzugssatzJeArt * arten;
    summe += Math.round(mitglied.jahreseinkommenCent * (1 - abzugssatz));
  }
  return Math.max(0, summe - freibetraegeJahrCent);
}

// ---------------------------------------------------------------------------
// Anlage 3 und § 19 — die Formel
// ---------------------------------------------------------------------------

export interface Anlage3Ergebnis {
  /** auf volle Euro gerundet, in Cent — das Ergebnis der Norm */
  readonly betragCent: number;
  /** der ungerundete Zwischenwert, nur fuer Tests und Nachvollziehbarkeit */
  readonly ungerundetEuro: Decimal;
}

/**
 * § 19 WoGG i.V.m. Anlage 3: Wohngeld = 1,15 × (M − (a + b·M + c·Y) × Y)
 *
 * Anlage 3 heisst "Rechenschritte und Rundungen" und schreibt beides verbindlich
 * vor (wohngeld.md 4.6): die Reihenfolge der vier Schritte, Festkommazahlen mit
 * ZEHN Nachkommastellen, und die kaufmaennische Rundung erst ganz am Ende.
 *
 * Hier — und nur hier — verlaesst das Modul die Cent-Ganzzahlen. Anlage 3 rechnet
 * in Euro mit zehn Nachkommastellen; das ist mit Cent-Ganzzahlen nicht
 * darstellbar und mit `number` nicht sicher, weil ein Ergebnis knapp an der
 * 0,50-Grenze in den falschen Euro kippen kann (docs/konventionen.md 4).
 * Was die Funktion verlaesst, ist wieder ganzzahliger Cent.
 */
export function berechneNachAnlage3(
  anzahlMitglieder: number,
  mCent: number,
  yCent: number,
  k: WohngeldKonstanten,
): Anlage3Ergebnis {
  // Anlage 2 und 3 sind fuer 1 bis 12 Mitglieder definiert. Darueber wird mit den
  // Werten fuer 12 gerechnet und § 19 Abs. 3 schlaegt den Rest auf (4.3, 4.6).
  const zeile = Math.min(anzahlMitglieder, 12) - 1;
  const koeffizienten = k.anlage2[zeile];
  const mindestwerte = k.anlage3[zeile];
  if (!koeffizienten || !mindestwerte) {
    throw new Error(`Anlage 2 oder 3 ohne Zeile fuer ${anzahlMitglieder} Mitglieder`);
  }

  // Mindestwerte nach Anlage 3: liegen M oder Y darunter, gilt der Tabellenwert
  const m = new Decimal(Math.max(mCent, mindestwerte.mindestMCent)).div(100);
  const y = new Decimal(Math.max(yCent, mindestwerte.mindestYCent)).div(100);

  const NACHKOMMASTELLEN = 10;
  const fest = (wert: Decimal) => wert.toDecimalPlaces(NACHKOMMASTELLEN, Decimal.ROUND_HALF_UP);

  // Die vier Rechenschritte in der von Anlage 3 vorgeschriebenen Reihenfolge
  const z1 = fest(
    new Decimal(koeffizienten.a)
      .plus(new Decimal(koeffizienten.b).times(m))
      .plus(new Decimal(koeffizienten.c).times(y)),
  );
  const z2 = fest(z1.times(y));
  const z3 = fest(m.minus(z2));
  const z4 = fest(z3.times(1.15));

  // Rundung: bis unter 0,50 Euro ab-, ab 0,50 Euro aufrunden
  let volleEuro = z4.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  if (volleEuro.isNegative()) volleEuro = new Decimal(0);

  // § 19 Abs. 3 WoGG — je Mitglied ueber zwoelf 65 Euro mehr, hoechstens bis M
  if (anzahlMitglieder > 12) {
    const zuschlag = new Decimal(k.zuschlagAbDreizehnCent).div(100).times(anzahlMitglieder - 12);
    volleEuro = Decimal.min(volleEuro.plus(zuschlag), m);
  }

  return {
    betragCent: volleEuro.times(100).toNumber(),
    ungerundetEuro: z4,
  };
}

// ---------------------------------------------------------------------------
// § 21 Abs. 2 WoGG n.F. — erhebliches Vermoegen
// ---------------------------------------------------------------------------

/**
 * Die Vermoegensgrenze fuer den Haushalt: erstes Mitglied plus je weiteres,
 * hoechstens der Deckel. "Uebersteigt" heisst: genau auf der Grenze ist noch kein
 * erhebliches Vermoegen.
 */
export function vermoegensgrenzeCent(
  anzahlMitglieder: number,
  grenze: NonNullable<WohngeldKonstanten['vermoegensgrenze']>,
): number {
  return Math.min(
    grenze.erstesMitgliedCent + grenze.jeWeiteresCent * Math.max(0, anzahlMitglieder - 1),
    grenze.hoechstensCent,
  );
}

// ---------------------------------------------------------------------------
// Das Rule-Modul
// ---------------------------------------------------------------------------

export const wohngeldModul: Regelmodul = {
  system: 'wohngeld',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  // exakte Formel nach § 19 WoGG, deshalb Punktbetrag statt Spanne
  genauigkeit: 'detailliert',

  // wohngeld.md 7
  naechsteSchritte: {
    beschreibung:
      'Wohngeld wird bei der Wohngeldstelle der Wohnortgemeinde beantragt. Hinweis: Bezug der Neuen Grundsicherung oder von Grundsicherung im Alter oder bei Erwerbsminderung schließt Wohngeld in der Regel aus.',
    benoetigteUnterlagen: [
      'Mietvertrag',
      'aktuelle Nebenkostenabrechnung',
      'Einkommensnachweise aller Haushaltsmitglieder',
      'bei Eigentum: Nachweis der Belastung (Zins und Tilgung)',
    ],
    zustaendigeStelle: 'Wohngeldstelle beziehungsweise Wohngeldbehörde der Wohnortgemeinde',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const k = konstanten.wohngeld;
    const antworten = eingabe.systemSpecificAnswers['wohngeld'];

    // § 21 Abs. 2 WoGG n.F. — vor der Mietstufe: Liegt das Vermoegen ueber der
    // Grenze, ist die Antwort "nein", auch wo die Mietstufe fehlt.
    if (k.vermoegensgrenze) {
      const grenzeCent = vermoegensgrenzeCent(haushalt.anzahlPersonen, k.vermoegensgrenze);
      if (haushalt.vermoegenGesamtCent > grenzeCent) return keinAnspruchWegenVermoegen(grenzeCent);
    }

    // wohngeld.md 3 — Datenluecke zuerst. Ohne Mietstufe ist keine Aussage
    // moeglich; der Report zeigt 'nicht_pruefbar', nicht 'nein' (SPEC.md 6.5.1).
    const mietstufe = ermittleMietstufe(eingabe, antworten);
    if (mietstufe === undefined) {
      return keineAussage('Mietstufe für diesen Wohnort nicht hinterlegt');
    }

    const anzahl = haushalt.anzahlPersonen;
    const hoechstbetragCent = berechneHoechstbetragCent(anzahl, mietstufe, k);

    // § 10 WoGG bei Eigentum, sonst die Bruttokaltmiete (§ 11)
    const belastung = ermittleBelastungCent(haushalt, antworten, hoechstbetragCent, k);
    if (belastung.datenluecke) return keineAussage(belastung.datenluecke);

    // § 11, § 12 WoGG — M ist gedeckelt am Hoechstbetrag
    const mCent = Math.min(belastung.betragCent, hoechstbetragCent);

    // §§ 13 bis 18 WoGG
    const yJahrCent = bereinigtesEinkommenJahrCent(
      haushalt.mitglieder.map((mitglied) => ({
        jahreseinkommenCent: jahreseinkommenCent(mitglied, {
          arbeitnehmerJahrCent: konstanten.arbeitnehmerPauschbetragJahrCent,
          renteJahrCent: konstanten.rentenPauschbetragJahrCent,
        }),
        ...zahlungsarten(mitglied.erwerbsstatusPrimaer, mitglied.id, antworten),
      })),
      // § 13 Abs. 1 WoGG — abzueglich der Freibetraege (§ 17) und der Abzugsbetraege fuer
      // Unterhaltsleistungen (§ 18)
      freibetraegeJahrCent(haushalt, antworten, k) + unterhaltsabzugJahrCent(haushalt, k),
      k,
    );
    const yCent = Math.round(yJahrCent / 12);

    const { betragCent } = berechneNachAnlage3(anzahl, mCent, yCent, k);

    // § 21 Nr. 1 WoGG — Bagatellgrenze
    const ueberBagatellgrenze = betragCent >= k.bagatellgrenzeCent;
    const auszahlbetragCent = ueberBagatellgrenze ? betragCent : 0;

    return {
      berechnung: {
        system: 'wohngeld',
        berechnungsart: 'bedarfsdeckung',
        voraussetzungenErfuellt: auszahlbetragCent > 0,
        betragCent: auszahlbetragCent,
        bedarfCent: mCent,
        anrechenbaresEinkommenCent: yCent,
        bedarfslueckeCent: auszahlbetragCent,
        /**
         * Ein rechnerischer Anspruch unter der Bagatellgrenze (2026: 10 Euro,
         * ab 2027: 15 Euro) fuehrt zu Betrag 0,
         * aber nicht zu einem schlichten "nein": Der Haushalt liegt an der
         * Anspruchsgrenze — genau der Fall, fuer den `imGrenzbereich` da ist
         * (SPEC.md 6.3.1, wohngeld.md 3).
         */
        imGrenzbereich: !ueberBagatellgrenze && betragCent > 0,
        datenluecken: belastung.hinweise,
      },
      begruendung: begruendeErgebnis(auszahlbetragCent, betragCent, mCent, hoechstbetragCent, k),
    };
  },
};

// ---------------------------------------------------------------------------
// Eingaben aus dem Wizard
// ---------------------------------------------------------------------------

/**
 * Nachschlagereihenfolge nach wohngeld.md 4.4. Die eigentliche Zuordnung
 * (Insel, Override, Gemeinde, Kreis) ist bereits im Referenzdatensatz
 * aufgeloest — der Port liefert das Ergebnis, nicht den Weg dorthin.
 *
 * Geraten wird nie: Ist die Gemeinde nicht aufloesbar oder trifft die PLZ
 * mehrere Gemeinden mit unterschiedlicher Stufe, entscheidet der Nutzer
 * (wohngeld.md 4.4, Schritt 4).
 */
function ermittleMietstufe(eingabe: Berechnungseingabe, antworten: unknown): Mietstufe | undefined {
  const gemeindeschluessel = leseString(antworten, 'gemeindeschluessel');
  if (gemeindeschluessel) {
    const stufe = eingabe.referenzdaten.mietstufeFuerAgs(gemeindeschluessel);
    if (stufe !== undefined) return stufe;
  }

  // Fallback aus der Nutzereingabe (wohngeld.md 2)
  const angegeben = leseZahl(antworten, 'mietstufe');
  if (angegeben !== undefined && angegeben >= 1 && angegeben <= 7) return angegeben as Mietstufe;

  // Eindeutige PLZ: alle Gemeinden dahinter tragen dieselbe Stufe, dann ist die
  // Rueckfrage nach der Gemeinde unnoetig (bei 97 Prozent der Postleitzahlen).
  const kandidaten = eingabe.referenzdaten.agsFuerPlz(eingabe.haushalt.wohnsituation.plz);
  const stufen = new Set(
    kandidaten
      .map((ags) => eingabe.referenzdaten.mietstufeFuerAgs(ags))
      .filter((s) => s !== undefined),
  );
  if (stufen.size === 1 && stufen.size === kandidaten.length) return [...stufen][0];

  return undefined;
}

/**
 * § 10 WoGG, §§ 11 bis 14 WoGV — beim Lastenzuschuss tritt die Belastung an die
 * Stelle der Miete (wohngeld.md 4.7). Ab dem Hoechstbetragsvergleich ist die
 * Rechnung identisch.
 */
function ermittleBelastungCent(
  haushalt: Haushalt,
  antworten: unknown,
  hoechstbetragCent: number,
  k: WohngeldKonstanten,
): { betragCent: number; datenluecke?: string; hinweise: string[] } {
  const { wohnsituation } = haushalt;

  if (wohnsituation.wohnverhaeltnis === 'miete') {
    // Bruttokaltmiete = Kaltmiete + kalte Nebenkosten. Heizkosten bleiben aussen
    // vor — sie sind ueber die Heizkostenkomponente pauschal abgegolten.
    return {
      betragCent: wohnsituation.kaltmieteCent + wohnsituation.nebenkostenCent,
      hinweise: [],
    };
  }

  const zinsenUndTilgung = leseZahl(antworten, 'zinsenUndTilgungMonatlichCent');
  if (zinsenUndTilgung === undefined) {
    return {
      betragCent: 0,
      datenluecke: 'Zins und Tilgung für die Immobilie fehlen',
      hinweise: [],
    };
  }

  // Die Abkuerzung fuer den Regelfall (wohngeld.md 4.7): Erreichen Zins und
  // Tilgung allein bereits den Hoechstbetrag, kann die vollstaendige
  // Lastenberechnung entfallen — M ist dann ohnehin der Hoechstbetrag.
  if (zinsenUndTilgung >= hoechstbetragCent) {
    return { betragCent: zinsenUndTilgung, hinweise: [] };
  }

  const grundsteuer = leseZahl(antworten, 'grundsteuerJaehrlichCent');
  if (grundsteuer === undefined) {
    return {
      betragCent: 0,
      // wohngeld.md 4.7, Punkt 3: fehlt eine Groesse -> nicht_pruefbar, nicht 'vielleicht'
      datenluecke: 'Grundsteuer für die vollständige Lastenberechnung fehlt',
      hinweise: [],
    };
  }
  const verwaltungskosten = leseZahl(antworten, 'verwaltungskostenAnDritteJaehrlichCent') ?? 0;

  // § 13 WoGV — Bewirtschaftungskosten: 36 Euro je Quadratmeter und Jahr,
  // dazu Grundsteuer und tatsaechlich an Dritte gezahlte Verwaltungskosten.
  const bewirtschaftungCent = Math.round(
    (wohnsituation.wohnflaecheQm * k.bewirtschaftungJeQmJahrCent +
      grundsteuer +
      verwaltungskosten) /
      12,
  );

  return { betragCent: zinsenUndTilgung + bewirtschaftungCent, hinweise: [] };
}

/**
 * § 17 WoGG — Freibetraege als Jahresbetraege (wohngeld.md 4.5).
 * Der Alleinerziehenden-Freibetrag wird aus `haushaltstyp` abgeleitet
 * (SPEC.md 6.2.4), nicht separat erhoben.
 */
function freibetraegeJahrCent(
  haushalt: Haushalt,
  antworten: unknown,
  k: WohngeldKonstanten,
): number {
  const f = k.freibetraegeJahrCent;
  let summe = 0;

  summe += leseIdListe(antworten, 'schwerbehindertGdB100').length * f.schwerbehinderungCent;
  summe += leseIdListe(antworten, 'opferNsVerfolgung').length * f.nsVerfolgungCent;

  if (haushalt.haushaltstyp === 'alleinerziehend') {
    const hatKindUnterAchtzehnMitKindergeld = haushalt.mitglieder.some(
      (m) =>
        m.istKind &&
        m.kindergeldWirdBezogen === true &&
        alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag) < 18,
    );
    if (hatKindUnterAchtzehnMitKindergeld) summe += f.alleinerziehendCent;
  }

  // § 17 Nr. 4 WoGG — je Kind unter 25 "in Hoehe der eigenen EINNAHMEN aus
  // Erwerbstaetigkeit", hoechstens 1.200 Euro im Jahr. Einnahmen sind brutto,
  // also VOR dem Arbeitnehmer-Pauschbetrag — anders als das Jahreseinkommen
  // nach § 14, das von den Einkuenften ausgeht. Kein Versehen, nicht angleichen.
  for (const mitglied of haushalt.mitglieder) {
    if (!mitglied.istKind) continue;
    if (alterAmStichtag(mitglied.geburtsdatum, haushalt.pruefungsStichtag) >= 25) continue;
    const jahresErwerbseinkommen = mitglied.einkommen.arten.erwerbstaetigkeitCent * 12;
    summe += Math.min(jahresErwerbseinkommen, f.kindeseinkommenHoechstensCent);
  }

  return summe;
}

/**
 * § 18 WoGG — Aufwendungen zur Erfuellung gesetzlicher Unterhaltspflichten, als
 * Jahresbetrag (offene-rechtsfragen-recherche-2026-12.md Q3a). Ohne Titel die zu
 * erwartende Zahlung, gedeckelt je Empfaenger (Satz 1 Nr. 2 bis 4). Mit notarieller
 * Vereinbarung, Unterhaltstitel oder Bescheid "bis zu dem darin festgelegten Betrag"
 * (Satz 2) — der Deckel aus Satz 1 gilt dann nicht. Der eingegebene Betrag ist laut
 * Wizard-Hinweis schon hoechstens der festgelegte; deshalb genuegt 12 × Monatsbetrag.
 * Nr. 1 (auswaerts wohnendes Haushaltsmitglied in Ausbildung) bildet das Modell nicht ab.
 */
export function unterhaltsabzugJahrCent(
  haushalt: Haushalt,
  k: Pick<WohngeldKonstanten, 'unterhaltsabzugHoechstensJahrCent'>,
): number {
  let summe = 0;
  for (const mitglied of haushalt.mitglieder) {
    const zahlung = mitglied.unterhaltGezahlt;
    if (!zahlung) continue;
    const jahrCent = zahlung.betragMonatlichCent * 12;
    summe += zahlung.festgelegt
      ? jahrCent
      : Math.min(jahrCent, k.unterhaltsabzugHoechstensJahrCent[zahlung.empfaenger]);
  }
  return summe;
}

/**
 * § 16 WoGG — welche Zahlungen im Bewilligungszeitraum erwartet werden.
 *
 * ponytail: abgeleitet aus `erwerbsstatusPrimaer`, weil der Wizard die drei
 * Fragen sonst je Person stellen muesste. Die Ableitung deckt den Regelfall ab —
 * Angestellte zahlen Lohnsteuer, KV/PV und RV, Rentner keine RV, Empfaenger von
 * Buergergeld nichts davon. Sie liegt bei Grenzfaellen daneben (Minijob ohne
 * Steuer, privat Versicherte, Beamte ohne RV). Uebersteuerbar ueber
 * `systemSpecificAnswers.wohngeld`; wird der Fehler messbar, wandern die drei
 * Fragen in den Wizard.
 */
const ZAHLUNGSARTEN_NACH_STATUS: Record<
  string,
  { zahltSteuern: boolean; zahltKrankenversicherung: boolean; zahltRentenversicherung: boolean }
> = {
  angestellt: { zahltSteuern: true, zahltKrankenversicherung: true, zahltRentenversicherung: true },
  selbststaendig: {
    zahltSteuern: true,
    zahltKrankenversicherung: true,
    zahltRentenversicherung: false,
  },
  rente: { zahltSteuern: false, zahltKrankenversicherung: true, zahltRentenversicherung: false },
  ausbildung: {
    zahltSteuern: false,
    zahltKrankenversicherung: true,
    zahltRentenversicherung: true,
  },
  arbeitslos: {
    zahltSteuern: false,
    zahltKrankenversicherung: false,
    zahltRentenversicherung: false,
  },
  schulisch: {
    zahltSteuern: false,
    zahltKrankenversicherung: false,
    zahltRentenversicherung: false,
  },
  studium: { zahltSteuern: false, zahltKrankenversicherung: false, zahltRentenversicherung: false },
  elternzeit: {
    zahltSteuern: false,
    zahltKrankenversicherung: false,
    zahltRentenversicherung: false,
  },
  hausarbeitOderPflege: {
    zahltSteuern: false,
    zahltKrankenversicherung: false,
    zahltRentenversicherung: false,
  },
  sonstiges: {
    zahltSteuern: false,
    zahltKrankenversicherung: false,
    zahltRentenversicherung: false,
  },
};

export function zahlungsarten(
  status: string,
  personId: string,
  antworten: unknown,
): { zahltSteuern: boolean; zahltKrankenversicherung: boolean; zahltRentenversicherung: boolean } {
  const abgeleitet = ZAHLUNGSARTEN_NACH_STATUS[status] ?? ZAHLUNGSARTEN_NACH_STATUS['sonstiges']!;
  return {
    zahltSteuern:
      leseIdListe(antworten, 'zahltSteuern').includes(personId) || abgeleitet.zahltSteuern,
    zahltKrankenversicherung:
      leseIdListe(antworten, 'zahltKrankenversicherung').includes(personId) ||
      abgeleitet.zahltKrankenversicherung,
    zahltRentenversicherung:
      leseIdListe(antworten, 'zahltRentenversicherung').includes(personId) ||
      abgeleitet.zahltRentenversicherung,
  };
}

// ---------------------------------------------------------------------------

function begruendeErgebnis(
  auszahlbetragCent: number,
  gerechneterBetragCent: number,
  mCent: number,
  hoechstbetragCent: number,
  k: WohngeldKonstanten,
): Begruendung {
  const erfuellt: string[] = [];
  const nichtErfuellt: string[] = [];

  if (auszahlbetragCent > 0) {
    erfuellt.push('Miete, Einkommen und Haushaltsgröße ergeben einen Wohngeldanspruch');
    if (mCent >= hoechstbetragCent) {
      erfuellt.push(
        `Die Miete liegt über dem Höchstbetrag; gerechnet wurde mit ${euroText(hoechstbetragCent)}`,
      );
    }
  } else if (gerechneterBetragCent > 0) {
    nichtErfuellt.push(
      `Rechnerisch bestünde ein Anspruch, er liegt aber unter dem gesetzlichen Mindestbetrag von ${euroText(k.bagatellgrenzeCent)} (§ 21 WoGG)`,
    );
  } else {
    nichtErfuellt.push(
      'Das Einkommen ist im Verhältnis zur Miete zu hoch für einen Wohngeldanspruch',
    );
  }

  return { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt };
}

function euroText(cent: number): string {
  return `${(cent / 100).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Euro`;
}

/**
 * "In der Regel" — die Behoerde kann im Einzelfall abweichen. Deshalb sagt der
 * Text, woran es liegt, statt nur "kein Anspruch".
 */
function keinAnspruchWegenVermoegen(grenzeCent: number): Modulausgabe {
  return {
    berechnung: {
      system: 'wohngeld',
      berechnungsart: 'bedarfsdeckung',
      voraussetzungenErfuellt: false,
      betragCent: 0,
      imGrenzbereich: false,
      // Keine Luecke: Die Aussage steht, sie haengt nicht an fehlenden Daten
      datenluecken: [],
    } satisfies ModuleCalculation,
    begruendung: {
      erfuellteKriterien: [],
      nichtErfuellteKriterien: [
        `Die Ersparnisse im Haushalt liegen über ${euroText(grenzeCent)}. Ab dieser Grenze gibt es in der Regel kein Wohngeld (§ 21 WoGG).`,
      ],
    },
  };
}

function keineAussage(luecke: string): Modulausgabe {
  return {
    berechnung: {
      system: 'wohngeld',
      berechnungsart: 'bedarfsdeckung',
      voraussetzungenErfuellt: false,
      betragCent: 0,
      imGrenzbereich: false,
      datenluecken: [luecke],
    } satisfies ModuleCalculation,
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
  };
}

function leseString(quelle: unknown, feld: string): string | undefined {
  if (typeof quelle !== 'object' || quelle === null) return undefined;
  const wert = (quelle as Record<string, unknown>)[feld];
  return typeof wert === 'string' && wert.length > 0 ? wert : undefined;
}

function leseZahl(quelle: unknown, feld: string): number | undefined {
  if (typeof quelle !== 'object' || quelle === null) return undefined;
  const wert = (quelle as Record<string, unknown>)[feld];
  return typeof wert === 'number' && Number.isFinite(wert) ? wert : undefined;
}

function leseIdListe(quelle: unknown, feld: string): readonly string[] {
  if (typeof quelle !== 'object' || quelle === null) return [];
  const wert = (quelle as Record<string, unknown>)[feld];
  return Array.isArray(wert) ? wert.filter((e): e is string => typeof e === 'string') : [];
}
