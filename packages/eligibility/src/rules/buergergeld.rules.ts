import { alterAmStichtag, type Haushalt, type Haushaltsmitglied } from '@eligibilitycheck/shared';
import type {
  BuergergeldKonstanten,
  Konstanten,
  RegelaltersgrenzeKonstanten,
  RegelbedarfKonstanten,
} from '../constants/typen.js';
import type { Begruendung, Berechnungseingabe, Modulausgabe, Regelmodul } from '../modul.js';
import { euroText, leseBoolean, leseIdListe } from './gemeinsam.js';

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

// ---------------------------------------------------------------------------
// Alter und Regelaltersgrenze
// ---------------------------------------------------------------------------

/**
 * § 7a SGB II — Leistungen bis zum Ablauf des Monats, in dem die Altersgrenze
 * erreicht wird. Die Grenze haengt am Geburtsjahr (§ 235 Abs. 2 SGB VI), deshalb
 * kein Fixwert 67 (grundsicherung.md 5).
 */
export function liegtUnterRegelaltersgrenze(
  geburtsdatum: string,
  stichtag: string,
  k: RegelaltersgrenzeKonstanten,
): boolean {
  const [gJahr = 0, gMonat = 0] = geburtsdatum.split('-').map(Number);
  const [sJahr = 0, sMonat = 0] = stichtag.split('-').map(Number);
  const monate = k.staffel.find((s) => gJahr <= s.bisGeburtsjahr)?.monate ?? k.regelMonate;
  // Monatsindex, in dem die Grenze erreicht wird; dieser Monat zaehlt noch mit
  const grenzMonat = gJahr * 12 + (gMonat - 1) + monate;
  return sJahr * 12 + (sMonat - 1) <= grenzMonat;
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
  if (anzahl === 0) return 0;
  const unterKleinkindgrenze = alterDerMinderjaehrigenKinder.filter(
    (a) => a < k.kleinkindUnterJahre,
  ).length;
  const unterKindgrenze = alterDerMinderjaehrigenKinder.filter((a) => a < k.kindUnterJahre).length;
  const pauschal =
    unterKleinkindgrenze >= 1 ||
    (unterKindgrenze >= k.pauschalAbKindern && unterKindgrenze <= k.pauschalBisKindern);
  return Math.max(pauschal ? k.satzPauschal : 0, Math.min(k.satzJeKind * anzahl, k.hoechstsatz));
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

function rechne(haushalt: Haushalt, antworten: unknown, konstanten: Konstanten): Rechnung {
  const k = konstanten.buergergeld;
  const alter = (m: Haushaltsmitglied) =>
    alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);
  const minderjaehrigeKinder = haushalt.mitglieder.filter(
    (m) => m.istKind && alter(m) < k.volljaehrigAbJahre,
  );
  const hatMinderjaehrigesKind =
    minderjaehrigeKinder.length > 0 || leseBoolean(antworten, 'hatMinderjaehrigesKindImHaushalt');
  const werdendeMuetter = leseIdListe(antworten, 'werdendeMutterIds');

  // Kopfteilprinzip: die Unterkunftskosten je Person — nur fuer den Restbedarf
  // des Kindes beim Kindergeld gebraucht. In voller Hoehe angesetzt, ohne
  // Angemessenheitsgrenze (SPEC.md v0.13, grundsicherung.md 5).
  const kduJePerson = haushalt.warmmieteCent / haushalt.anzahlPersonen;

  let bedarf = haushalt.warmmieteCent;
  let mehrbedarfGesamt = 0;
  let einkommen = 0;
  let kindergeldGesamt = 0;
  let kindergeldUeberschuss = 0;
  // Was von der 30-Euro-Pauschale der kindergeldberechtigten Person ungenutzt bleibt
  let restPauschaleBerechtigte = 0;

  for (const mitglied of haushalt.mitglieder) {
    const regelbedarf = regelbedarfCent(mitglied, haushalt, konstanten.regelbedarf);

    const alleinerziehendSatz =
      mitglied.istHauptantragsteller && haushalt.haushaltstyp === 'alleinerziehend'
        ? mehrbedarfAlleinerziehendSatz(
            minderjaehrigeKinder.map(alter),
            k.mehrbedarf.alleinerziehend,
          )
        : 0;
    const mehrbedarf = mehrbedarfCent(
      regelbedarf,
      alleinerziehendSatz,
      werdendeMuetter.includes(mitglied.id),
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
    const pauschale =
      alter(mitglied) >= k.volljaehrigAbJahre &&
      mitglied.einkommen.arten.erwerbstaetigkeitCent === 0
        ? k.versicherungspauschaleCent
        : 0;
    // § 11b Abs. 1 Satz 1 Nr. 7 SGB II — titulierter oder notariell vereinbarter
    // Unterhalt, den die Person tatsaechlich zahlt, hoechstens der festgelegte Betrag
    // (den kappt schon der Wizard-Hinweis). Ohne Titel kein Abzug (FW Rz. 11.162 f.).
    // Nur vom eigenen Einkommen, deshalb wie die Pauschale nicht unter 0.
    const unterhaltsabzug = unterhaltsabzugNr7Cent(mitglied);
    const rohesEinkommen =
      Math.max(0, mitglied.einkommen.nettoMonatlichCent - freibetrag) +
      (mitglied.unterhaltErhaltenCent ?? 0);
    const eigenesEinkommen = Math.max(0, rohesEinkommen - pauschale - unterhaltsabzug);
    if (mitglied.istHauptantragsteller) {
      restPauschaleBerechtigte = Math.max(0, pauschale - rohesEinkommen);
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
    const bedarfDerPerson = regelbedarf + mehrbedarf + kduJePerson;
    if (mitglied.istKind && eigenesEinkommen >= bedarfDerPerson) {
      bedarf -= kduJePerson;
      if (mitglied.kindergeldWirdBezogen === true) {
        kindergeldUeberschuss += konstanten.kindergeldMonatlichCent;
      }
      continue;
    }

    bedarf += regelbedarf + mehrbedarf;
    mehrbedarfGesamt += mehrbedarf;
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
   */
  einkommen += Math.max(0, kindergeldUeberschuss - restPauschaleBerechtigte);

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

    // § 7 Abs. 1 Nr. 1 und 2, § 8 SGB II — mindestens eine erwachsene Person der
    // Bedarfsgemeinschaft ist erwerbsfaehig und im erwerbsfaehigen Alter.
    // Ohne Antwort gilt der Regelfall: erwerbsfaehig (§ 8 Abs. 1 als Ausnahme formuliert).
    const kannArbeiten = leseBoolean(antworten, 'kannMindestens3StundenTaeglichArbeiten', true);
    const imErwerbsalter = haushalt.mitglieder
      .filter((m) => m.istHauptantragsteller || m.istPartnerDesHauptantragstellers)
      .some(
        (m) =>
          alterAmStichtag(m.geburtsdatum, stichtag) >= k.mindestalterJahre &&
          liegtUnterRegelaltersgrenze(m.geburtsdatum, stichtag, konstanten.regelaltersgrenze),
      );
    if (!kannArbeiten) {
      return keinAnspruch(
        'Die Neue Grundsicherung setzt voraus, dass du mindestens 3 Stunden täglich arbeiten kannst (§ 8 SGB II). Bei voller Erwerbsminderung kommt die Grundsicherung im Alter und bei Erwerbsminderung in Frage.',
      );
    }
    if (!imErwerbsalter) {
      return keinAnspruch(
        `Die Neue Grundsicherung gibt es ab ${k.mindestalterJahre} Jahren bis zur Regelaltersgrenze (§ 7a SGB II). Danach kommt die Grundsicherung im Alter in Frage.`,
      );
    }

    // § 12 SGB II — "uebersteigt": genau auf dem Freibetrag noch kein Ausschluss
    const freibetragCent = vermoegensfreibetragCent(haushalt, k);
    if (haushalt.vermoegenGesamtCent > freibetragCent) {
      return keinAnspruch(
        `Die Ersparnisse im Haushalt liegen über dem Freibetrag von ${euroText(freibetragCent)} (§ 12 SGB II).`,
      );
    }

    // buergergeld.md 6 — lieber ehrlich unvollstaendig als still falsch
    if (haushalt.mitglieder.some((m) => m.isSelfEmployed)) {
      return {
        berechnung: {
          system: 'buergergeld',
          berechnungsart: 'bedarfsdeckung',
          voraussetzungenErfuellt: false,
          betragCent: 0,
          imGrenzbereich: false,
          datenluecken: [DATENLUECKE_SELBSTSTAENDIG],
        },
        begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      };
    }

    const r = rechne(haushalt, antworten, konstanten);

    // buergergeld.md 3, Schritt 5
    const bedarfslueckeCent = r.bedarfCent - r.anrechenbaresEinkommenCent;
    const betragCent = Math.max(bedarfslueckeCent, 0);

    // SPEC.md 6.3.1 — knapp verfehlt: Abstand kleiner als max(50 Euro, 5 % des Bedarfs)
    const schwelle = konstanten.schwellenwertVielleicht;
    const schwelleCent = Math.max(schwelle.absolutCent, schwelle.relativZumBedarf * r.bedarfCent);
    const imGrenzbereich = betragCent === 0 && -bedarfslueckeCent < schwelleCent;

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
      begruendung: begruende(betragCent, r),
    };
  },
};

// ---------------------------------------------------------------------------

function begruende(betragCent: number, r: Rechnung): Begruendung {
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
