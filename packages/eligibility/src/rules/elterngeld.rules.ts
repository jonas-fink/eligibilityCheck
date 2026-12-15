import {
  juengsteKinder,
  lebensmonatAm,
  type ElterngeldAntworten,
  type ElterngeldVariante,
  type Haushaltsmitglied,
} from '@eligibilitycheck/shared';
import type { ElterngeldKonstanten } from '../constants/typen.js';
import { aufSpannenRaster } from '../ergebnis.js';
import type { Berechnungseingabe, ElterngeldWirkung, Modulausgabe, Regelmodul } from '../modul.js';
import { euroText, mitAnrede, monatText } from './gemeinsam.js';

/**
 * Elterngeld. Code-Key `elterngeld`.
 * Spec: docs/module-specs/elterngeld.md, Rechenweg und Quellen in elterngeld-recherche-2026-12.md.
 *
 * Die Formel ist exakt, die Eingabe nicht: Das Amt rechnet aus dem Brutto ein eigenes Netto
 * (§§ 2c bis 2f BEEG), wir naehern es aus dem tatsaechlichen an. Deshalb eine Spanne; einen
 * einzelnen Betrag gibt es nur, wo er sicher ist (Mindest- und Hoechstbetrag).
 *
 * Gerechnet wird ein normaler Monat. Die ersten Wochen mit Mutterschaftsgeld stehen im Text.
 */

const LUECKE_ANGABEN = 'Die Angaben zum Elterngeld fehlen uns.';
const LUECKE_KEIN_KIND =
  'Ein Kind, für das es Elterngeld gibt. Wir können rechnen, sobald dein Kind geboren und hier eingetragen ist.';
const LUECKE_REFORM =
  'Für Geburten ab November 2027 ist eine Reform geplant, aber noch nicht beschlossen. Deshalb können wir den Betrag noch nicht ausrechnen.';
const LUECKE_AELTERES_RECHT =
  'Für Kinder, die vor Mai 2025 geboren sind, gelten ältere Regeln. Die rechnen wir hier nicht. Es gilt, was im Elterngeldbescheid steht.';
const LUECKE_AUFENTHALT =
  'Ohne EU-Staatsangehörigkeit oder unbefristeten Aufenthalt hängt Elterngeld vom Aufenthaltstitel ab (§ 1 Abs. 7 BEEG). Viele bekommen es. Frag bei der Elterngeldstelle nach.';
const LUECKE_SELBSTSTAENDIG =
  'Bei selbstständiger Arbeit zählt der Gewinn aus dem Steuerbescheid, meist für das Kalenderjahr vor der Geburt. Das können wir hier noch nicht abbilden.';
const LUECKE_AUSLAND =
  'Für Einkommen aus dem Ausland gelten eigene Regeln. Die Elterngeldstelle prüft, welches Land zuständig ist und was angerechnet wird.';
const LUECKE_LOHNERSATZ =
  'Wie viel Elterngeld neben Arbeitslosengeld, Krankengeld oder einer Rente bleibt, hängt von deren Höhe ab (§ 3 BEEG). Das können wir hier noch nicht abbilden.';
const LUECKE_AELTERES_KIND =
  'Elterngeld für ein älteres Kind wird angerechnet (§ 3 BEEG). Das können wir hier noch nicht abbilden.';

const HINWEIS_ANTRAG =
  'Stell den Antrag bald nach der Geburt bei der Elterngeldstelle. Rückwirkend gibt es Elterngeld nur für die letzten drei Lebensmonate vor dem Monat, in dem der Antrag ankommt (§ 7 BEEG).';

export const elterngeldModul: Regelmodul = {
  system: 'elterngeld',
  berechnungsart: 'lohnersatz',
  betragsart: 'zuschuss',
  // Ohne `unschaerfe`: Die Spanne haengt am Einzelfall und kommt aus dem Modul
  genauigkeit: 'grob',

  naechsteSchritte: {
    beschreibung:
      'Stell den Antrag so bald wie möglich, Unterlagen kannst du nachreichen. Rückwirkend gibt es Elterngeld nur für die letzten drei Lebensmonate vor dem Lebensmonat, in dem der Antrag ankommt (§ 7 BEEG). Ein Lebensmonat beginnt immer am Geburtstag deines Kindes, nicht am Ersten.',
    benoetigteUnterlagen: [
      'Geburtsurkunde für das Elterngeld',
      'Lohnabrechnungen aus den zwölf Monaten vor der Geburt',
      'Steuerbescheid aus dem Jahr vor der Geburt',
      'Bescheinigung über Mutterschaftsgeld und den Zuschuss vom Arbeitgeber, falls du das bekommst',
      'Bescheinigung über deine Arbeitszeit, falls du während des Elterngelds arbeitest',
    ],
    zustaendigeStelle:
      'Elterngeldstelle an deinem Wohnort. Welche das ist, steht auf familienportal.de',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    // An der API-Grenze geprueft und in Cent gewandelt (PruefungRequestSchema)
    const a = eingabe.systemSpecificAnswers['elterngeld'] as ElterngeldAntworten | undefined;
    const person = eingabe.haushalt.mitglieder.find((m) => m.id === a?.personId);
    const { berechnung, begruendung, ...rest } = rechne(a, person, eingabe);
    if (!person) return { ...rest, berechnung, begruendung };
    return {
      ...rest,
      berechnung: { ...berechnung, betrifftPersonId: person.id },
      begruendung: mitAnrede(begruendung, person),
    };
  },
};

function rechne(
  a: ElterngeldAntworten | undefined,
  person: Haushaltsmitglied | undefined,
  { haushalt, konstanten }: Berechnungseingabe,
): Modulausgabe {
  const k = konstanten.elterngeld;
  const stichtag = haushalt.pruefungsStichtag;
  // ponytail: alle Kinder im Haushalt gelten als eigene; das Kernmodell kennt Stiefkinder nicht
  const kinder = haushalt.mitglieder.filter((m) => m.istKind);
  const juengste = juengsteKinder(kinder);
  const geburt = juengste[0]?.geburtsdatum;
  const mindestens = `mindestens ${euroText(k.mindestbetragCent)} im Monat`;

  // --- Welches Kind? (Recherche F8) ------------------------------------------
  const fakten = [
    `Elterngeld ersetzt einen Teil des Lohns, der wegfällt, wenn du dein Kind betreust. Auch wer vorher kein Einkommen hatte, bekommt ${mindestens}.`,
    HINWEIS_ANTRAG,
  ];
  if (!geburt) return nichtPruefbar([LUECKE_KEIN_KIND], fakten);
  if (geburt >= k.geburtVor) return nichtPruefbar([LUECKE_REFORM], [HINWEIS_ANTRAG]);
  const lebensmonat = lebensmonatAm(geburt, stichtag);
  if (lebensmonat > k.plusBisLebensmonat) {
    return nichtPruefbar(
      [LUECKE_KEIN_KIND],
      [
        `Elterngeld gibt es höchstens bis zum ${k.plusBisLebensmonat}. Lebensmonat. Die Kinder in deinem Haushalt sind dafür schon zu alt. Erwartest du ein Kind, ist das hier wichtig:`,
        ...fakten,
      ],
    );
  }

  if (!a || !person || !a.laufend) return nichtPruefbar([LUECKE_ANGABEN]);
  if (lebensmonat > k.erstantragBisLebensmonat && a.laufend === 'nein') {
    return keinAnspruch([
      `Dein Kind ist im ${lebensmonat}. Lebensmonat. Basiselterngeld gibt es nur bis zum ${k.basisBisLebensmonat}., danach nur noch ElterngeldPlus, und das muss ab dem ${k.basisBisLebensmonat + 1}. Lebensmonat ohne Lücke laufen (§ 4 BEEG). Rückwirkend zahlt die Elterngeldstelle nur drei Lebensmonate.`,
      'Kam dein Kind mindestens sechs Wochen zu früh, sind die Fristen um bis zu vier Monate länger. Frag dann bei der Elterngeldstelle nach.',
    ]);
  }

  // --- Klare Absagen ----------------------------------------------------------
  if (a.einkommenUeberGrenze === 'ja') {
    return keinAnspruch([
      `Lag das zu versteuernde Einkommen im Jahr vor der Geburt über ${euroText(k.einkommensgrenzeJahrCent)}, gibt es kein Elterngeld (§ 1 Abs. 8 BEEG). Leben beide Eltern mit dem Kind zusammen, zählt die Summe.`,
    ]);
  }
  const zuVieleStunden = (a.wochenstunden ?? 0) > k.wochenstundenHoechstens;
  if (zuVieleStunden && a.stundenAusnahme === false) {
    return keinAnspruch([
      `Elterngeld gibt es nur, wenn du im Durchschnitt höchstens ${k.wochenstundenHoechstens} Stunden pro Woche arbeitest (§ 1 Abs. 6 BEEG). Mit weniger Stunden kannst du es bekommen.`,
    ]);
  }

  // --- nicht pruefbar -----------------------------------------------------------
  const anzahlMehrlinge = a.mehrlinge ? juengste.length : 1;
  const lohnNettoCent = a.wochenstunden === 0 ? 0 : a.nettoNachherCent;
  const wirkungBasis = {
    personId: person.id,
    laeuft: a.laufend === 'ich',
    ...(lohnNettoCent === undefined ? {} : { lohnNettoCent }),
  };
  /*
   * Betrag unbekannt: alles zwischen dem halben Mindestbetrag (Plus) und dem Hoechstbetrag mit
   * Bonus ist moeglich. Frei bleibt dann nach Abs. 5 hoechstens, was das Gesetz erlaubt.
   */
  const weitere = k.mehrlingszuschlagCent * (anzahlMehrlinge - 1);
  const vonCent = (k.mindestbetragCent + weitere) / 2;
  const bisCent =
    k.hoechstbetragCent + anteilCent(k.hoechstbetragCent, k.geschwisterbonus.promille) + weitere;
  const elterngeldWirkung: ElterngeldWirkung = {
    ...wirkungBasis,
    sicher: false,
    vonCent,
    mitteCent: Math.round((vonCent + bisCent) / 2),
    bisCent,
    freiCent: k.anrechnungsfreiCent * anzahlMehrlinge,
    freiNachAbs5Cent: k.anrechnungsfreiCent,
    abLebensmonat: 1,
  };
  const betragUnbekannt = (luecken: string[], hinweise: string[]): Modulausgabe => ({
    ...nichtPruefbar(luecken, [...hinweise, anrechnungText(false, a.laufend === 'ich')]),
    elterngeldWirkung,
  });
  if (geburt < k.geburtAb) return betragUnbekannt([LUECKE_AELTERES_RECHT], []);
  if (a.aufenthaltGesichert === false) {
    return betragUnbekannt([LUECKE_AUFENTHALT], [HINWEIS_ANTRAG]);
  }
  if (a.einkommensart === 'ausland') return betragUnbekannt([LUECKE_AUSLAND], [HINWEIS_ANTRAG]);
  const anderes = [
    ...(a.einkommensart === 'selbststaendig' ? [LUECKE_SELBSTSTAENDIG] : []),
    ...(a.andereLeistung === 'lohnersatz' ? [LUECKE_LOHNERSATZ] : []),
    ...(a.andereLeistung === 'elterngeldAelteresKind' ? [LUECKE_AELTERES_KIND] : []),
  ];
  if (anderes.length > 0) {
    return betragUnbekannt(anderes, [
      // § 2 Abs. 4; der Teil bleibt auch neben anderen Leistungen frei (§ 3 Abs. 2)
      `Elterngeld steht dir nach deinen Angaben wahrscheinlich zu: ${mindestens} als Basiselterngeld oder ${euroText(k.mindestbetragCent / 2)} als ElterngeldPlus. Es kann auch deutlich mehr sein.`,
      ...(a.einkommenUeberGrenze === 'unsicher' ? [grenzeUnsicherText(k)] : []),
      HINWEIS_ANTRAG,
    ]);
  }

  // § 4 Abs. 1 Satz 4 — nach dem 14. Lebensmonat laeuft nur noch ElterngeldPlus. Im 18. reicht ein
  // neuer Antrag nur bis zum 15. zurueck (§ 7 Abs. 1 Satz 2), anders als Recherche F8.
  const letzterMonat = lebensmonat === k.erstantragBisLebensmonat && a.laufend === 'nein';
  const nurPlus = letzterMonat || (lebensmonat > k.basisBisLebensmonat && a.laufend !== 'nein');
  const variante = nurPlus ? 'plus' : a.variante;
  const arbeitet = (a.wochenstunden ?? 0) > 0;
  if (
    !a.einkommenUeberGrenze ||
    a.wochenstunden === undefined ||
    (zuVieleStunden && !a.stundenAusnahme) ||
    !a.aufenthaltGesichert ||
    !a.einkommensart ||
    !a.andereLeistung ||
    (lebensmonat <= k.basisBisLebensmonat && a.mutterschaftsgeld === undefined) ||
    (juengste.length > 1 && a.mehrlinge === undefined) ||
    a.nettoVorherCent === undefined ||
    (arbeitet && a.nettoNachherCent === undefined) ||
    !variante
  ) {
    return nichtPruefbar([LUECKE_ANGABEN]);
  }

  // --- Rechnung -------------------------------------------------------------------
  const mehrlinge = anzahlMehrlinge;
  // Schutzfrist acht, bei Mehrlingen zwoelf Wochen (§ 3 Abs. 2 MuSchG)
  const normalAb = a.mutterschaftsgeld ? (mehrlinge > 1 ? 4 : 3) : 1;
  const bonus = geschwisterbonus(
    juengste.slice(0, juengste.length - mehrlinge + 1),
    kinder,
    Math.max(lebensmonat, normalAb),
    k,
  );
  const netto = { vorherCent: a.nettoVorherCent, nachherCent: arbeitet ? a.nettoNachherCent! : 0 };
  const rechneMit = (v: ElterngeldVariante, mitBonus = bonus.ende !== undefined) =>
    betrag(v, netto, mitBonus, mehrlinge - 1, k);
  const ergebnis = rechneMit(variante);
  const istSpanne = ergebnis.vonCent !== ergebnis.bisCent;

  // --- Text -------------------------------------------------------------------------
  const nurRueckwirkend = lebensmonat > k.basisBisLebensmonat && a.laufend === 'nein';
  const weiterFuehrend = lebensmonat > k.basisBisLebensmonat && a.laufend === 'andererElternteil';
  const offen = a.einkommenUeberGrenze === 'unsicher' || nurRueckwirkend || weiterFuehrend;
  // Wer es schon bekommt, hat einen Bescheid: Dann steht der Anspruch fest
  const sicher = !offen || a.laufend === 'ich';
  const hatPartner = haushalt.mitglieder.some((m) => m.istPartnerDesHauptantragstellers);
  const text: string[] = [hoeheText(variante, netto, ergebnis, k)];
  if (mehrlinge > 1) {
    text.push(
      `Für jedes weitere Mehrlingskind kommen ${euroText(variante === 'plus' ? k.mehrlingszuschlagCent / 2 : k.mehrlingszuschlagCent)} dazu. Das ist schon eingerechnet.`,
    );
  }
  if (bonus.ende) {
    const weniger = ergebnis.mitteCent - rechneMit(variante, false).mitteCent;
    text.push(
      `Weil noch ein kleines Geschwisterkind bei dir lebt, ist ein Zuschlag eingerechnet (Geschwisterbonus). Er endet mit dem Lebensmonat, in dem das Geschwisterkind ${bonus.ende.alter} wird, also im ${monatText(bonus.ende.datum)}. Danach sind es rund ${euroText(Math.round(weniger / 100) * 100)} weniger.`,
    );
  } else if (bonus.mitBehinderung) {
    text.push(
      'Hat eines der Geschwister eine festgestellte Behinderung, gibt es einen Zuschlag von 10 Prozent, beim Basiselterngeld mindestens 75 Euro (Geschwisterbonus). Er ist hier nicht eingerechnet.',
    );
  }
  if (nurPlus) {
    text.push(
      `Ab dem ${k.basisBisLebensmonat + 1}. Lebensmonat gibt es nur noch ElterngeldPlus, und nur solange es ohne Unterbrechung läuft, höchstens bis zum ${k.plusBisLebensmonat}. Lebensmonat.`,
    );
  } else {
    text.push(
      variante === 'basis'
        ? `Mit ElterngeldPlus wären es ${betragText(rechneMit('plus'))} im Monat, dafür bis zu doppelt so lange.`
        : `Mit Basiselterngeld wären es ${betragText(rechneMit('basis'))} im Monat, dafür höchstens halb so lange.`,
    );
  }
  if (nurRueckwirkend) {
    text.push(
      `Dein Kind ist schon im ${lebensmonat}. Lebensmonat. Basiselterngeld gibt es nur bis zum ${k.basisBisLebensmonat}., und rückwirkend nur für drei Lebensmonate. Für die Zeit danach geht nur ElterngeldPlus, wenn es ab dem ${k.basisBisLebensmonat + 1}. ohne Lücke läuft. Du musst es mindestens zwei Lebensmonate bekommen. ${letzterMonat ? 'Dein Antrag muss noch in diesem Lebensmonat ankommen, danach ist es zu spät. ' : ''}Frag sofort bei der Elterngeldstelle nach.`,
    );
  }
  if (weiterFuehrend) {
    text.push(
      'Du kannst es bekommen, wenn du direkt an das Elterngeld des anderen Elternteils anschließt und noch Monate übrig sind. Das prüft die Elterngeldstelle.',
    );
  }
  if (a.laufend === 'ich') {
    text.push(
      'Du bekommst schon Elterngeld. Dann gilt, was in deinem Bescheid steht. Unser Betrag ist nur zum Vergleich.',
    );
  }
  if (a.mutterschaftsgeld) {
    text.push(
      `In den ersten acht Wochen nach der Geburt bekommst du Mutterschaftsgeld, bei Früh- und Mehrlingsgeburten in den ersten zwölf. In dieser Zeit gibt es kein oder kaum Elterngeld, und diese Lebensmonate zählen trotzdem als verbraucht. Der Betrag oben gilt für die Monate danach, ab dem ${normalAb === 3 ? 'dritten' : 'vierten'} Lebensmonat.`,
    );
  }
  if (a.einkommenUeberGrenze === 'unsicher') text.push(grenzeUnsicherText(k));
  text.push(
    dauerText(hatPartner),
    'Wir gehen davon aus, dass es dein eigenes Kind ist, es bei dir lebt und du es selbst betreust. Bei einer Adoption oder wenn du mit dem Kind nur verwandt bist, gelten andere Regeln.',
    anrechnungText(sicher),
  );
  const teiler = variante === 'plus' ? 2 : 1;

  return {
    berechnung: {
      ...leereBerechnung(),
      voraussetzungenErfuellt: !offen,
      imGrenzbereich: offen,
      betragCent: ergebnis.mitteCent,
    },
    begruendung: { erfuellteKriterien: text, nichtErfuellteKriterien: [] },
    elterngeldWirkung: {
      ...wirkungBasis,
      ...ergebnis,
      sicher,
      freiCent: (k.anrechnungsfreiCent / teiler) * mehrlinge,
      // § 10 Abs. 5 Satz 2, 3 BEEG; das Einkommen nach § 2 Abs. 1 ist nach Abzuegen gerechnet
      freiNachAbs5Cent: Math.round(
        Math.min(elterngeldNetto(netto.vorherCent, k), k.anrechnungsfreiCent) / teiler,
      ),
      abLebensmonat: normalAb,
    },
    ...(istSpanne ? { spanne: { vonCent: ergebnis.vonCent, bisCent: ergebnis.bisCent } } : {}),
  };
}

// ---------------------------------------------------------------------------
// Rechenweg
// ---------------------------------------------------------------------------

/** § 2 Abs. 1, 2 BEEG; nur volle 2-Euro-Schritte zaehlen (RL 2.2.1) */
export function ersatzratePromille(
  nettoCent: number,
  r: ElterngeldKonstanten['ersatzrate'],
): number {
  if (nettoCent < r.erhoehungUnterCent) {
    const schritte = Math.floor((r.erhoehungUnterCent - nettoCent) / r.schrittCent);
    return Math.min(r.hoechstensPromille, r.grundPromille + schritte);
  }
  const schritte = Math.floor(Math.max(0, nettoCent - r.absenkungUeberCent) / r.schrittCent);
  return Math.max(r.mindestensPromille, r.grundPromille - schritte);
}

/** RL 2.0.3.3.1 — kaufmaennisch auf volle Cent, auch bei Zwischenergebnissen */
const anteilCent = (cent: number, promille: number) => Math.round((cent * promille) / 1000);

interface Netto {
  readonly vorherCent: number;
  /** 0 ohne Arbeit waehrend des Bezugs */
  readonly nachherCent: number;
}
interface Betrag {
  readonly mitteCent: number;
  readonly vonCent: number;
  readonly bisCent: number;
}

/** §§ 2c bis 2f BEEG, angenaehert (Recherche F4) */
const elterngeldNetto = (nettoCent: number, k: ElterngeldKonstanten) =>
  Math.max(0, nettoCent - k.pauschbetragMonatCent);

function betrag(
  variante: ElterngeldVariante,
  netto: Netto,
  mitBonus: boolean,
  weitereMehrlinge: number,
  k: ElterngeldKonstanten,
): Betrag {
  const { naeherung: n, voreinkommenHoechstensCent } = k;
  const vorher = elterngeldNetto(netto.vorherCent, k);
  const satz = ersatzratePromille(vorher, k.ersatzrate);
  const gezaehlt = Math.min(vorher, voreinkommenHoechstensCent);
  const ohneArbeit = anteilCent(gezaehlt, satz);
  // § 2 Abs. 3 — der Satz richtet sich nach dem Einkommen VOR der Geburt (RL 2.2.0.2)
  const mitArbeit =
    netto.nachherCent > 0
      ? anteilCent(gezaehlt - elterngeldNetto(netto.nachherCent, k), satz)
      : undefined;

  /** §§ 2, 2a, 4a — die Ersatzbetraege vor Mindest- und Hoechstbetrag kommen herein */
  const monat = (ohne: number, mit: number | undefined): number => {
    const bonus = (cent: number, mindestens: number) =>
      mitBonus ? Math.max(anteilCent(cent, k.geschwisterbonus.promille), mindestens) : 0;
    const basis = (ersatz: number) => {
      const cent = Math.min(Math.max(ersatz, k.mindestbetragCent), k.hoechstbetragCent);
      return (
        cent +
        bonus(cent, k.geschwisterbonus.mindestensCent) +
        k.mehrlingszuschlagCent * weitereMehrlinge
      );
    };
    if (variante === 'basis') return basis(mit ?? ohne);
    // § 4a Abs. 2 — hoechstens die Haelfte des Basiselterngelds ohne Arbeit; Mindestwerte halbiert
    const deckel = Math.round(basis(ohne) / 2);
    if (mit === undefined) return deckel;
    const cent = Math.min(Math.max(mit, k.mindestbetragCent / 2), k.hoechstbetragCent);
    return Math.min(
      deckel,
      cent +
        bonus(cent, k.geschwisterbonus.mindestensCent / 2) +
        (k.mehrlingszuschlagCent / 2) * weitereMehrlinge,
    );
  };

  /*
   * Die Abweichung wirkt auf den Ersatzbetrag, Mindest- und Hoechstbetrag gelten danach. Deshalb
   * halbiert sie sich bei ElterngeldPlus ohne Arbeit, und wo beide Enden auf derselben gesetzlichen
   * Grenze liegen, bleibt ein einzelner, sicherer Betrag.
   */
  const abweichung = (cent: number) =>
    cent < n.geringesNettoUnterCent ? n.abweichungGeringCent : n.abweichungCent;
  const sicher = netto.vorherCent === 0 || netto.vorherCent >= n.hoechstbetragAbNettoCent;
  const deltaOhne = sicher ? 0 : abweichung(netto.vorherCent);
  // Mit Arbeit sind beide Nettos angenaehert; es gilt die groessere Abweichung
  const deltaMit = netto.vorherCent === 0 ? 0 : Math.max(deltaOhne, abweichung(netto.nachherCent));
  const bei = (richtung: 1 | -1) =>
    monat(
      ohneArbeit + richtung * deltaOhne,
      mitArbeit === undefined ? undefined : mitArbeit + richtung * deltaMit,
    );
  const [unten, oben] = [bei(-1), bei(1)];
  const mitteCent = monat(ohneArbeit, mitArbeit);
  if (unten === oben) return { mitteCent, vonCent: unten, bisCent: oben };

  // Gerundet auf 10 Euro, aber nie unter den gesetzlichen Mindest- oder ueber den Hoechstbetrag
  const grenze = (wert: number) => monat(wert, mitArbeit === undefined ? undefined : wert);
  const raster = aufSpannenRaster(unten, oben);
  return {
    mitteCent,
    vonCent: Math.max(raster.vonCent, grenze(-Infinity)),
    bisCent: Math.min(raster.bisCent, grenze(Infinity)),
  };
}

/**
 * § 2a Abs. 1 bis 3 — zwei Kinder unter 3 oder drei unter 6; das neue Kind zaehlt mit, weitere
 * Mehrlinge nicht. Bei Behinderung liegt die Altersgrenze bei 14. Der Bonus laeuft bis zum Ende des
 * Lebensmonats, in dem ein Geschwister zu alt wird (RL 2a.3; das Gesetz sagt "Monat").
 */
function geschwisterbonus(
  juengste: readonly Haushaltsmitglied[],
  kinder: readonly Haushaltsmitglied[],
  lebensmonat: number,
  k: ElterngeldKonstanten,
): { ende?: { datum: string; alter: number }; mitBehinderung: boolean } {
  const geburt = juengste[0]!.geburtsdatum;
  const gezaehlt = [...juengste, ...kinder.filter((m) => m.geburtsdatum !== geburt)];
  const { stufen, beiBehinderungUnterJahren } = k.geschwisterbonus;
  const spaetestesEnde = (hatBehinderung: (m: Haushaltsmitglied) => boolean) =>
    stufen
      .flatMap(({ kinder: anzahl, unterJahren }) => {
        const enden = gezaehlt
          .map((m) => {
            const alter = hatBehinderung(m) ? beiBehinderungUnterJahren : unterJahren;
            const jahr = Number(m.geburtsdatum.slice(0, 4)) + alter;
            return { datum: `${jahr}${m.geburtsdatum.slice(4)}`, alter };
          })
          .sort((x, y) => y.datum.localeCompare(x.datum));
        return enden[anzahl - 1] ?? [];
      })
      .filter(({ datum }) => lebensmonatAm(geburt, datum) >= lebensmonat)
      .sort((x, y) => y.datum.localeCompare(x.datum))[0];
  const ende = spaetestesEnde((m) => m.hasDisability);
  return {
    ...(ende ? { ende } : {}),
    mitBehinderung: !ende && spaetestesEnde(() => true) !== undefined,
  };
}

// ---------------------------------------------------------------------------
// Texte
// ---------------------------------------------------------------------------

const betragText = ({ vonCent, bisCent }: Betrag) =>
  vonCent === bisCent
    ? euroText(vonCent)
    : `zwischen ${euroText(vonCent)} und ${euroText(bisCent)}`;

function hoeheText(
  variante: ElterngeldVariante,
  netto: Netto,
  { vonCent, bisCent }: Betrag,
  k: ElterngeldKonstanten,
): string {
  const teiler = variante === 'plus' ? 2 : 1;
  const name = variante === 'plus' ? 'ElterngeldPlus' : 'Basiselterngeld';
  const mindest = `den Mindestbetrag: ${euroText(k.mindestbetragCent / teiler)} ${name} im Monat`;
  if (netto.vorherCent === 0) {
    return `Du hattest vor der Geburt kein Einkommen aus Arbeit. Dann bekommst du ${mindest}.`;
  }
  const arbeitet = netto.nachherCent > 0;
  if (vonCent === bisCent) {
    return netto.vorherCent >= k.naeherung.hoechstbetragAbNettoCent
      ? `Dein Einkommen vor der Geburt war so hoch, dass du den Höchstbetrag bekommst: ${euroText(k.hoechstbetragCent / teiler)} ${name} im Monat.`
      : `Nach deinen Angaben bekommst du ${mindest}.`;
  }
  const vorher = elterngeldNetto(netto.vorherCent, k);
  const prozent = (ersatzratePromille(vorher, k.ersatzrate) / 10).toLocaleString('de-DE');
  return [
    arbeitet
      ? `Elterngeld ersetzt bei dir rund ${prozent} Prozent von dem, was du jetzt netto weniger verdienst als vor der Geburt.`
      : `Basiselterngeld ersetzt bei dir rund ${prozent} Prozent deines Nettos vor der Geburt.`,
    ...(arbeitet && vorher > k.voreinkommenHoechstensCent
      ? [
          `Vom Netto vor der Geburt zählen dabei höchstens ${euroText(k.voreinkommenHoechstensCent)}.`,
        ]
      : []),
    ...(variante === 'plus'
      ? [
          arbeitet
            ? 'ElterngeldPlus ist aber höchstens halb so hoch wie das Basiselterngeld, das du ohne Arbeit bekämst.'
            : 'ElterngeldPlus ist die Hälfte davon.',
        ]
      : []),
    'Das Amt rechnet dein Netto mit eigenen Pauschalen aus, deshalb nennen wir eine Spanne. Hast du die Steuerklasse gewechselt oder stecken doch Sonderzahlungen in deinem Netto, kann die Abweichung größer sein.',
  ].join(' ');
}

/** § 4 Abs. 3 bis 5, § 4c — bewusst ohne feste Zahl fuer den Einzelfall */
function dauerText(hatPartner: boolean): string {
  return [
    'Wie lange es Elterngeld gibt, hängt von euren Plänen ab. Ein Elternteil kann höchstens zwölf Monate Basiselterngeld bekommen und muss mindestens zwei nehmen.',
    hatPartner
      ? 'Zusammen können es bis zu 14 Monate sein, wenn bei einem von euch für mindestens zwei Monate Einkommen wegfällt. Gleichzeitig geht Basiselterngeld meist nur in einem Monat. Wir rechnen nur für eine Person, für die andere kannst du eine zweite Prüfung machen.'
      : 'Teilst du dir die Monate mit dem anderen Elternteil oder bist du alleinerziehend, können es bis zu 14 Monate sein. Dafür muss vor allem für mindestens zwei Monate Einkommen wegfallen.',
    'Statt einem Monat Basiselterngeld kannst du zwei Monate ElterngeldPlus nehmen. Bei einer Geburt mindestens sechs Wochen vor dem Termin gibt es mehr Monate.',
  ].join(' ');
}

const anrechnungText = (sicher: boolean, laeuft = false) =>
  `Elterngeld zählt bei anderen Leistungen als Einkommen, zum Beispiel bei Wohngeld, Neuer Grundsicherung, Kinderzuschlag und BAföG. Meist bleiben bis zu 300 Euro im Monat frei. ${
    sicher
      ? 'Wo wir es in diesen Beträgen schon eingerechnet haben, steht es dabei.'
      : laeuft
        ? 'In deren Beträgen ist es hier nicht eingerechnet, außer du hast es schon beim Einkommen eingetragen.'
        : 'In deren Beträgen ist es hier nicht eingerechnet, weil es noch nicht feststeht.'
  }`;

const grenzeUnsicherText = (k: ElterngeldKonstanten) =>
  `Das gilt nur, wenn das zu versteuernde Einkommen im Jahr vor der Geburt nicht über ${euroText(k.einkommensgrenzeJahrCent)} lag. Leben beide Eltern mit dem Kind zusammen, zählt die Summe. Die Zahl steht im Steuerbescheid.`;

function leereBerechnung() {
  return {
    system: 'elterngeld' as const,
    berechnungsart: 'lohnersatz' as const,
    voraussetzungenErfuellt: false,
    betragCent: 0,
    imGrenzbereich: false,
    datenluecken: [] as string[],
  };
}

function nichtPruefbar(datenluecken: string[], hinweise: string[] = []): Modulausgabe {
  return {
    berechnung: { ...leereBerechnung(), datenluecken },
    begruendung: { erfuellteKriterien: hinweise, nichtErfuellteKriterien: [] },
  };
}

function keinAnspruch(gruende: string[]): Modulausgabe {
  return {
    berechnung: leereBerechnung(),
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: gruende },
  };
}
