import {
  alterAmStichtag,
  bafoegEinkommensjahr,
  type Ausbildungsart,
  type BafoegAntworten,
  type Haushaltsmitglied,
  type Vorjahreseinkommen,
} from '@eligibilitycheck/shared';
import type { BafoegKonstanten, Konstanten } from '../constants/typen.js';
import type {
  BafoegAusschluss,
  BafoegWirkung,
  Berechnungseingabe,
  Modulausgabe,
  Regelmodul,
} from '../modul.js';
import { euroText } from './gemeinsam.js';
import { rundeAufEuro } from './kinderzuschlag.rules.js';

/**
 * BAföG. Code-Key `bafoeg`.
 * Spec: docs/module-specs/bafoeg.md, Rechenweg und Quellen in bafoeg-recherche-2026-12.md.
 * Berechnungstiefe: detailliert.
 *
 * Reihenfolge nach § 11 Abs. 2: Bedarf, davon eigenes Einkommen und Vermoegen, dann Ehegatte,
 * dann Eltern. Ist eine Angabe offen, rechnet das Modul die untere und die obere Grenze und
 * zeigt eine Spanne — nie eine einzelne geratene Zahl.
 */

const LUECKE_ANGABEN = 'Die Angaben zur Schule oder zum Studium fehlen uns.';
const LUECKE_SELBSTSTAENDIG =
  'Bei selbstständiger Arbeit, Verlusten oder Einkommen aus dem Ausland rechnet das Amt mit eigenen Regeln. Das können wir hier noch nicht abbilden.';
const LUECKE_RENTE =
  'Für Waisenrenten und andere Renten gelten beim BAföG eigene Freibeträge. Das können wir hier noch nicht abbilden.';
const LUECKE_STAATSANGEHOERIGKEIT =
  'Ohne deutsche oder EU-Staatsangehörigkeit hängt BAföG vom Aufenthaltstitel, von der Zeit in Deutschland oder von der Arbeit der Eltern ab (§ 8 BAföG). Viele bekommen es. Frag beim Amt für Ausbildungsförderung nach.';
const LUECKE_AB_45 =
  'Wer bei Beginn der Ausbildung 45 oder älter ist, bekommt BAföG nur in bestimmten Fällen (§ 10 Abs. 3 BAföG), zum Beispiel nach dem zweiten Bildungsweg, beim Studium ohne Abitur, bei einem Master direkt nach dem Bachelor oder wenn Krankheit oder Kinder dich vorher gehindert haben. Das muss das Amt prüfen.';
const LUECKE_NICHT_REGULAER =
  'Bei einer zweiten Ausbildung, einem späten Fachwechsel oder nach der Regelstudienzeit gibt es BAföG nur aus bestimmten Gründen (§§ 7 und 15 BAföG), zum Beispiel wegen Krankheit, Schwangerschaft oder Kindern. Ein zusätzliches Semester gibt es einmal auch ohne Begründung. Das muss das Amt prüfen.';
const LUECKE_SCHULE_AUSWAERTS =
  'An dieser Schule gibt es BAföG nur, wenn du nicht bei deinen Eltern wohnst und der Weg von dort zu weit wäre, wenn du verheiratet bist oder warst oder wenn du mit einem eigenen Kind zusammenlebst (§ 2 Abs. 1a BAföG). Nach deinen Angaben steht das nicht fest.';

/** § 17 Abs. 2 — je zur Haelfte Zuschuss und Darlehen; alle anderen Arten sind Vollzuschuss */
const istHochschule = (art: Ausbildungsart) => art === 'hochschule';

/** §§ 12, 13 — ohne Zuschlag fuer die Versicherung */
function bedarfCent(art: Ausbildungsart, beiEltern: boolean, k: BafoegKonstanten): number {
  const wo = beiEltern ? 'beiEltern' : 'auswaerts';
  switch (art) {
    case 'hochschule':
      return k.grundbedarfCent.hochschule + k.unterkunftCent[wo];
    case 'abendgymnasiumKolleg':
    case 'fachschuleNachAusbildung':
      return k.grundbedarfCent.fachschuleKolleg + k.unterkunftCent[wo];
    case 'zweiterBildungsweg':
      return k.bedarfSchuleCent.zweiterBildungsweg[wo];
    default:
      return k.bedarfSchuleCent.ohneBerufsausbildung[wo];
  }
}

/** § 13a — [mindestens, hoechstens]; privat werden die eigenen Kosten bis zum Satz uebernommen */
function versicherungCent(
  antwort: NonNullable<BafoegAntworten['krankenversicherung']>,
  alter: number,
  k: BafoegKonstanten,
): readonly [number, number] {
  const { studentisch, freiwillig } = k.versicherungCent;
  switch (antwort) {
    case 'familie':
      return [0, 0];
    case 'studentisch':
      return [studentisch, studentisch];
    case 'freiwillig':
      return [freiwillig, freiwillig];
    case 'privat':
      return [0, alter < k.studentischeVersicherungUnterJahren ? studentisch : freiwillig];
  }
}

/** § 21 — Einkuenfte minus Steuern minus Sozialpauschale, je Monat; kann negativ sein */
function elterneinkommenCent(
  e: Extract<Vorjahreseinkommen, { bekannt: true }>,
  k: BafoegKonstanten,
): number {
  const p = k.sozialpauschale[e.gruppe === 'angestellt' ? 'angestellt' : 'sonstige'];
  const pauschale = Math.min(e.einkuenfteJahrCent * p.satz, p.hoechstensJahrCent);
  return (e.einkuenfteJahrCent - e.steuernJahrCent - pauschale) / 12;
}

/** § 25 Abs. 1, 3, 4 — `weitereKinder`: mit Freibetrag, ohne die auszubildende Person */
function anrechnungCent(
  einkommenCent: number,
  grundfreibetragCent: number,
  weitereKinder: number,
  k: BafoegKonstanten,
): number {
  const ueber = einkommenCent - grundfreibetragCent - weitereKinder * k.freibetragWeiteresKindCent;
  const satz = Math.max(0, k.anrechnungssatz - k.minderungJeKind * weitereKinder);
  return Math.max(0, ueber) * satz;
}

/** [mindestens, hoechstens] — unbekannt heisst hoechstens unbegrenzt */
type Grenzen = readonly [number, number];

function elternanrechnung(
  eltern: NonNullable<BafoegAntworten['eltern']>,
  k: BafoegKonstanten,
): Grenzen {
  if (eltern.situation === 'keine') return [0, 0]; // § 11 Abs. 2a
  const n = eltern.geschwisterSonstige;
  const anzahl = eltern.situation === 'nurEinElternteil' ? 1 : 2;
  const teile = eltern.teile.slice(0, anzahl).filter((t) => t.bekannt);
  const einkommen = teile.map((t) => elterneinkommenCent(t, k));
  const gesamt =
    eltern.situation === 'verheiratetZusammen'
      ? anrechnungCent(summe(einkommen), k.freibetragElternVerheiratetCent, n, k)
      : // ponytail: voller Geschwisterfreibetrag je Elternteil statt haelftig (VwV 25.3.3)
        summe(einkommen.map((e) => anrechnungCent(e, k.freibetragEinzelnCent, n, k)));
  // § 11 Abs. 4 — zu gleichen Teilen auf alle Kinder in foerderungsfaehiger Ausbildung
  const anteil = gesamt / (1 + eltern.geschwisterInAusbildung);
  return [anteil, teile.length < anzahl ? Infinity : anteil];
}

export const bafoegModul: Regelmodul = {
  system: 'bafoeg',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschussUndDarlehen',
  genauigkeit: 'detailliert',

  naechsteSchritte: {
    beschreibung:
      'Stell den Antrag jetzt, am einfachsten über bafoeg-digital.de. BAföG gibt es frühestens ab dem Monat, in dem du den Antrag stellst (§ 15 Abs. 1 BAföG). Unterlagen kannst du nachreichen.',
    benoetigteUnterlagen: [
      'Immatrikulations- oder Schulbescheinigung',
      'Einkommensteuerbescheide der Eltern aus dem vorletzten Jahr',
      'Nachweise über eigenes Einkommen und Vermögen',
      'Mietvertrag oder Meldebescheinigung',
      'Nachweis der Krankenversicherung',
    ],
    zustaendigeStelle:
      'Amt für Ausbildungsförderung: im Studium beim Studierendenwerk, für Schulen bei der Stadt oder dem Landkreis (meist am Wohnort der Eltern)',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    // An der API-Grenze geprueft und in Cent gewandelt (PruefungRequestSchema)
    const a = eingabe.systemSpecificAnswers['bafoeg'] as BafoegAntworten | undefined;
    const person = eingabe.haushalt.mitglieder.find((m) => m.id === a?.personId);
    if (!a || !person) return nichtPruefbar([LUECKE_ANGABEN]);
    const { berechnung, begruendung, foerderung = [0, 0], ...rest } = rechne(person, a, eingabe);
    const ausschluss = ausschlussDurchAusbildung(person, a, berechnung.datenluecken, eingabe);
    return {
      ...rest,
      bafoegWirkung: {
        personId: person.id,
        // Ohne moegliches BAföG (Teilzeit, Betrieb, Schule bei den Eltern) aendert der Beginn nichts
        abBeginn:
          a.ausbildungsart !== 'betrieblich' &&
          !ausschluss.wohngeld &&
          beginntSpaeter(a, eingabe.haushalt.pruefungsStichtag),
        mindestensCent: foerderung[0],
        hoechstensCent: foerderung[1],
        zuschussanteil: istHochschule(a.ausbildungsart) ? 0.5 : 1,
        ausschluss,
      },
      berechnung: { ...berechnung, betrifftPersonId: person.id },
      begruendung: person.istHauptantragsteller
        ? begruendung
        : {
            ...begruendung,
            erfuellteKriterien: [
              `Dieses Ergebnis gilt für ${person.istKind ? 'dein Kind' : 'deine Partnerin oder deinen Partner'}. Mit „du“ ist hier diese Person gemeint.`,
              ...begruendung.erfuellteKriterien,
            ],
          },
    };
  },
};

const beginntSpaeter = (a: BafoegAntworten, stichtag: string) =>
  !!a.beginn && a.beginn.slice(0, 7) > stichtag.slice(0, 7);

/** Mit einer dieser Luecken steht nicht fest, ob die Ausbildung dem Grunde nach gefoerdert wird */
const ZUGANG_OFFEN: readonly string[] = [
  LUECKE_ANGABEN,
  LUECKE_STAATSANGEHOERIGKEIT,
  LUECKE_AB_45,
  LUECKE_NICHT_REGULAER,
  LUECKE_SCHULE_AUSWAERTS,
];

/**
 * § 20 Abs. 2 WoGG, § 7 Abs. 5 und 6 SGB II, § 22 SGB XII — je Person, unabhaengig vom Betrag.
 * Leer: Die Antworten entscheiden nichts (betriebliche Ausbildung, spaeterer Beginn).
 */
function ausschlussDurchAusbildung(
  person: Haushaltsmitglied,
  a: BafoegAntworten,
  datenluecken: readonly string[],
  { haushalt, konstanten }: Berechnungseingabe,
): BafoegWirkung['ausschluss'] {
  const art = a.ausbildungsart;
  const ueberall = (wert: BafoegAusschluss) => ({
    wohngeld: wert,
    buergergeld: wert,
    grundsicherung: wert,
  });
  const eigeneWohnung = !person.istKind && a.wohnen === 'eigene';
  if (art === 'betrieblich') return {};
  // § 2 Abs. 5 BAföG; § 2 Abs. 1a BAföG mit § 7 Abs. 6 Nr. 1 SGB II, § 22 Abs. 2 Nr. 1 SGB XII
  if (
    art === 'teilzeit' ||
    (art === 'schuleAllgemein' && (person.istKind || a.wohnen === 'beiEltern'))
  ) {
    return ueberall('nicht');
  }
  if (beginntSpaeter(a, haushalt.pruefungsStichtag)) return {};
  if (
    datenluecken.some((l) => ZUGANG_OFFEN.includes(l)) ||
    a.staatsangehoerigkeit !== 'deutsch' ||
    (istHochschule(art) && a.regulaer !== 'ja')
  ) {
    return ueberall('offen');
  }
  if (
    a.beginn &&
    alterAmStichtag(person.geburtsdatum, a.beginn) >= konstanten.bafoeg.hoechstalterBeiBeginnJahre
  ) {
    // § 20 WoGG fragt nach der Person. § 7 Abs. 5 SGB II und § 22 SGB XII fragen nach der
    // Ausbildung, das Alter hilft dort nur bei Abendschulen (Abs. 6 Nr. 3, Abs. 2 Nr. 3).
    return { wohngeld: 'nicht', buergergeld: 'offen', grundsicherung: 'offen' };
  }
  return {
    wohngeld: 'ausgeschlossen',
    // § 7 Abs. 6 Nr. 2 nimmt alles aus ausser § 13 Abs. 1 Nr. 2 mit Abs. 2 Nr. 2: Hochschule, eigene Wohnung
    buergergeld: istHochschule(art) && eigeneWohnung ? 'ausgeschlossen' : 'mitAntrag',
    // § 22 Abs. 2 Nr. 2 nimmt nur § 12 Abs. 1 Nr. 1 aus: Berufsfachschule, bei den Eltern
    grundsicherung:
      art === 'berufsfachschuleMitAbschluss' && !eigeneWohnung ? 'nicht' : 'ausgeschlossen',
  };
}

/** `foerderung`: [mindestens, hoechstens] ohne § 14b, fuer die Anrechnung bei anderen Leistungen */
function rechne(
  person: Haushaltsmitglied,
  a: BafoegAntworten,
  { haushalt, konstanten }: Berechnungseingabe,
): Modulausgabe & { foerderung?: Grenzen } {
  const k = konstanten.bafoeg;
  const stichtag = haushalt.pruefungsStichtag;
  const art = a.ausbildungsart;

  // --- Klare Absagen (Recherche F1) ---------------------------------------
  if (art === 'betrieblich') {
    return keinAnspruch(
      'Für eine Ausbildung im Betrieb gibt es kein BAföG. Dafür gibt es die Berufsausbildungsbeihilfe (§ 56 SGB III). Frag bei der Agentur für Arbeit nach.',
    );
  }
  if (art === 'teilzeit') {
    return keinAnspruch(
      'BAföG gibt es nur, wenn die Ausbildung deine volle Arbeitszeit braucht (§ 2 Abs. 5 BAföG). In Teilzeit geht es deshalb nicht.',
    );
  }
  // Wer im Haushalt als Kind steht, wohnt bei den Eltern
  const wohnen = person.istKind ? 'beiEltern' : a.wohnen;
  if (art === 'schuleAllgemein' && wohnen === 'beiEltern') {
    return keinAnspruch(
      'An dieser Schule gibt es kein BAföG, solange du bei deinen Eltern wohnst (§ 2 Abs. 1a BAföG).',
    );
  }
  const alterBeiBeginn = a.beginn ? alterAmStichtag(person.geburtsdatum, a.beginn) : undefined;
  const zuAlt = (alterBeiBeginn ?? 0) >= k.hoechstalterBeiBeginnJahre;
  if (zuAlt && a.ausnahmeAb45 === 'nein') {
    return keinAnspruch(
      `Wer bei Beginn der Ausbildung schon ${k.hoechstalterBeiBeginnJahre} ist, bekommt kein BAföG (§ 10 Abs. 3 BAföG). Eine der Ausnahmen trifft nach deinen Angaben nicht zu.`,
    );
  }
  if (
    !a.beginn ||
    alterBeiBeginn === undefined ||
    !wohnen ||
    !a.krankenversicherung ||
    !a.staatsangehoerigkeit
  ) {
    return nichtPruefbar([LUECKE_ANGABEN]);
  }

  // --- Familie der auszubildenden Person ------------------------------------
  const partner = person.istHauptantragsteller
    ? haushalt.mitglieder.find((m) => m.istPartnerDesHauptantragstellers)
    : person.istPartnerDesHauptantragstellers
      ? haushalt.mitglieder.find((m) => m.istHauptantragsteller)
      : undefined;
  // § 11 Abs. 2 Satz 2 — ohne Ehe oder Lebenspartnerschaft zaehlt das Einkommen nicht
  const ehegatte = a.verheiratet ? partner : undefined;
  // ponytail: alle Kinder im Haushalt gelten als eigene; das Kernmodell kennt Stiefkinder nicht
  const kinder = person.istKind ? [] : haushalt.mitglieder.filter((m) => m.istKind);
  const kinderOhneAusbildung = kinder.filter((m) => !inAusbildung(m)).length;

  // --- Bedarf ---------------------------------------------------------------
  const beiEltern = wohnen !== 'eigene';
  const grundCent = bedarfCent(art, beiEltern, k);
  const alterHeute = alterAmStichtag(person.geburtsdatum, stichtag);
  const [kvMin, kvMax] = versicherungCent(a.krankenversicherung, alterHeute, k);
  const kinderbetreuung =
    k.kinderbetreuungCent *
    kinder.filter(
      (m) => alterAmStichtag(m.geburtsdatum, stichtag) < k.kinderbetreuungKindUnterJahren,
    ).length;
  const hoechstbedarf = grundCent + kvMax + kinderbetreuung;

  const starthilfe = studienstarthilfeText(a.beginn, stichtag, alterBeiBeginn, art, k);

  // --- nicht pruefbar, mit dem Bedarf als Hinweis -----------------------------
  const elternunabhaengig =
    art === 'abendgymnasiumKolleg' ||
    alterBeiBeginn >= k.elternunabhaengigAbJahren ||
    a.vorherGearbeitet === 'ja';
  const vorjahre = [
    ...(ehegatte ? [a.ehegatte] : []),
    ...(elternunabhaengig ? [] : (a.eltern?.teile ?? [])),
  ];
  const schuleOffen =
    art === 'schuleAllgemein' &&
    (wohnen === 'eigentumDerEltern' ||
      !(ehegatte || kinder.length > 0 || a.schulwegOderEheFrueher === 'ja'));
  const datenluecken = [
    ...(a.staatsangehoerigkeit === 'andere' ? [LUECKE_STAATSANGEHOERIGKEIT] : []),
    ...(zuAlt ? [LUECKE_AB_45] : []),
    ...(istHochschule(art) && a.regulaer === 'nein' ? [LUECKE_NICHT_REGULAER] : []),
    ...(schuleOffen ? [LUECKE_SCHULE_AUSWAERTS] : []),
    ...(person.isSelfEmployed || vorjahre.some((v) => v?.bekannt && v.gruppe === 'selbststaendig')
      ? [LUECKE_SELBSTSTAENDIG]
      : []),
    ...(person.einkommen.arten.renteCent > 0 ? [LUECKE_RENTE] : []),
  ];
  if (datenluecken.length > 0) {
    return {
      ...nichtPruefbar(datenluecken, [
        `Zur Orientierung: Höchstens wären es ${euroText(hoechstbedarf)} im Monat. Eigenes Einkommen und Vermögen und meist auch das Einkommen der Eltern werden davon abgezogen.`,
        ...starthilfe,
      ]),
      foerderung: [0, hoechstbedarf - kinderbetreuung],
    };
  }

  // --- Anrechnung, § 11 Abs. 2 -----------------------------------------------
  const freibetraege =
    k.freibetragSelbstCent +
    ehegattenfreibetragCent(ehegatte, k) +
    k.freibetragEigenesKindCent * kinderOhneAusbildung;
  const eigenes = eigenesEinkommenCent(person, konstanten);
  const eigenesAngerechnet = Math.round(Math.max(0, eigenes - freibetraege));

  // §§ 29, 30 — Ueberschuss, verteilt auf den Bewilligungszeitraum
  const vermoegensfreibetrag =
    (alterHeute < k.elternunabhaengigAbJahren ? k.vermoegenUnter30Cent : k.vermoegenAb30Cent) +
    k.vermoegenJeAngehoerigemCent * ((ehegatte ? 1 : 0) + kinder.length);
  const vermoegen = Math.round(
    Math.max(0, person.vermoegenCent - vermoegensfreibetrag) / k.bewilligungszeitraumMonate,
  );

  const vomEhegatten: Grenzen = !ehegatte
    ? [0, 0]
    : a.ehegatte?.bekannt
      ? beide(
          anrechnungCent(
            elterneinkommenCent(a.ehegatte, k),
            k.freibetragEinzelnCent,
            kinderOhneAusbildung,
            k,
          ),
        )
      : [0, Infinity];
  const vonDenEltern: Grenzen = elternunabhaengig
    ? [0, 0]
    : a.eltern
      ? elternanrechnung(a.eltern, k)
      : [0, Infinity];
  // "weiss nicht" bei der Elternunabhaengigkeit: auch der Weg ohne Anrechnung bleibt offen
  const elternMin = a.vorherGearbeitet === 'nein' ? vonDenEltern[0] : 0;

  const fest = eigenesAngerechnet + vermoegen;
  /** ungerundet, kann negativ sein */
  const restCent = (kv: number, anrechnung: number) =>
    grundCent + kv + kinderbetreuung - Math.round(fest + anrechnung);
  const ausgezahlt = (rest: number) => {
    const gerundet = rundeAufEuro(Math.max(0, rest)); // § 51 Abs. 3
    return gerundet < k.mindestbetragCent ? 0 : gerundet; // § 51 Abs. 4
  };
  const hoechstens = restCent(kvMax, vomEhegatten[0] + elternMin);
  const bisCent = ausgezahlt(hoechstens);
  const vonCent = ausgezahlt(restCent(kvMin, vomEhegatten[1] + vonDenEltern[1]));
  const istSpanne = vonCent !== bisCent;

  // --- Ergebnis --------------------------------------------------------------
  const schwelle = konstanten.schwellenwertVielleicht;
  const schwelleCent = Math.max(
    schwelle.absolutCent,
    schwelle.relativZumBedarf * (grundCent + kvMax),
  );
  // Lohnsteuer kennt das Modul nicht; ihr Hoechstwert (Brutto − Netto) darf keine Absage drehen
  const steuerHoechstens = Math.min(
    eigenesAngerechnet,
    person.einkommen.bruttoMonatlichCent - person.einkommen.nettoMonatlichCent,
  );
  const knappVerfehlt = bisCent === 0 && hoechstens + steuerHoechstens > -schwelleCent;
  const zugangOffen =
    a.staatsangehoerigkeit === 'eu' || (istHochschule(art) && a.regulaer !== 'ja');
  const ohneKinderbetreuung = (cent: number) => Math.max(0, cent - kinderbetreuung);
  const darlehen = istHochschule(art) ? ohneKinderbetreuung(vonCent) / 2 : 0;

  const erfuellt: string[] = [];
  const nichtErfuellt: string[] = [];
  if (bisCent > 0 || knappVerfehlt) {
    erfuellt.push(
      `Dein Bedarf beträgt ${
        kvMin === kvMax ? '' : 'bis zu '
      }${euroText(hoechstbedarf)} im Monat: ${euroText(grundCent)} für Ausbildung und Wohnen${
        kvMax > 0 ? `, ${euroText(kvMax)} für die Krankenversicherung` : ''
      }${kinderbetreuung > 0 ? `, ${euroText(kinderbetreuung)} für die Betreuung deiner Kinder (§ 14b BAföG)` : ''}.`,
    );
  }
  const haupt = bisCent > 0 || knappVerfehlt ? erfuellt : nichtErfuellt;
  const jahr = bafoegEinkommensjahr(a.beginn, stichtag);
  if (bisCent === 0) {
    haupt.push(
      knappVerfehlt
        ? 'Nach unserer Rechnung wird gerade nichts ausgezahlt, aber nur knapp. Unter 10 Euro im Monat zahlt das Amt nicht aus (§ 51 Abs. 4 BAföG). Stell den Antrag trotzdem, das Amt rechnet genauer.'
        : `Das Einkommen und Vermögen, das angerechnet wird, liegt über deinem Bedarf von ${euroText(hoechstbedarf)} im Monat.`,
    );
  }
  if (eigenesAngerechnet > 0) {
    haupt.push(
      `Von deinem eigenen Einkommen werden ${euroText(eigenesAngerechnet)} im Monat angerechnet. ${euroText(freibetraege)} bleiben nach Abzug der Pauschalen frei (§ 23 BAföG).`,
    );
  }
  if (person.einkommen.arten.erwerbstaetigkeitCent > 0) {
    haupt.push(
      'Zahlst du Lohnsteuer, kann das BAföG etwas höher sein. Ist dein Lohn die Vergütung aus einem Pflichtpraktikum oder dualen Studium, gilt der Freibetrag nicht und es gibt weniger (§ 23 Abs. 3 BAföG).',
      'Steckt in dem Einkommen, das du eingetragen hast, schon BAföG? Dann nimm es dort heraus. Sonst zählt es doppelt, auch bei den anderen Leistungen.',
    );
  }
  if (vermoegen > 0) {
    haupt.push(
      `Dein Vermögen liegt über dem Freibetrag von ${euroText(vermoegensfreibetrag)}. Deshalb werden ${euroText(vermoegen)} im Monat angerechnet. Steckt es in deiner eigenen Wohnung oder in einem nötigen Auto, kann das Amt mehr freilassen (§ 29 Abs. 3 BAföG).`,
    );
  }
  if (ehegatte) {
    haupt.push(
      a.ehegatte?.bekannt
        ? `Aus dem Einkommen deiner Partnerin oder deines Partners im Jahr ${jahr} werden ${euroText(Math.round(vomEhegatten[0]))} im Monat angerechnet.`
        : `Wie viel es wird, hängt davon ab, was deine Partnerin oder dein Partner im Jahr ${jahr} verdient hat.`,
    );
  }
  if (!elternunabhaengig) {
    if (a.vorherGearbeitet !== 'nein') {
      haupt.push(
        'Wer vorher lange genug gearbeitet und davon gelebt hat, bekommt BAföG ohne Blick auf das Einkommen der Eltern (§ 11 Abs. 3 BAföG). Ob das bei dir so ist, klärt das Amt.',
      );
    }
    haupt.push(
      vonDenEltern[1] === Infinity
        ? `Wie viel es wird, hängt davon ab, was deine Eltern im Jahr ${jahr} verdient haben. Verdienen sie wenig, ist der volle Betrag möglich. Verdienen sie viel, gibt es nichts.`
        : `Aus dem Einkommen deiner Eltern im Jahr ${jahr} werden ${euroText(Math.round(vonDenEltern[0]))} im Monat angerechnet. Bei Stiefeltern, getrennten Eltern mit mehreren Kindern oder Geschwistern mit eigenem Einkommen rechnet das Amt genauer.`,
    );
    if (vonDenEltern[1] > 0) {
      haupt.push(
        'Verdienen deine Eltern inzwischen deutlich weniger, kannst du beantragen, dass ihr heutiges Einkommen zählt (§ 24 Abs. 3 BAföG). Zahlen sie dir nicht, was angerechnet wird, kann das Amt in Vorleistung gehen (§ 36 BAföG).',
      );
    }
  } else if (bisCent > 0) {
    erfuellt.push('Das Einkommen deiner Eltern zählt bei dir nicht (§ 11 Abs. 3 BAföG).');
  }
  if (a.staatsangehoerigkeit === 'eu' && bisCent > 0) {
    erfuellt.push(
      'Mit EU-Staatsangehörigkeit brauchst du zum Beispiel ein Daueraufenthaltsrecht oder eine Arbeit in Deutschland (§ 8 BAföG). Das prüft das Amt.',
    );
  }
  if (istHochschule(art) && a.regulaer !== 'ja' && bisCent > 0) {
    erfuellt.push(
      'Ob dein Studium gefördert wird, steht noch nicht fest. Es kommt darauf an, ob es deine erste Ausbildung ist, ob du das Fach gewechselt hast und ob du in der Regelstudienzeit bist (§§ 7 und 15 BAföG).',
    );
  }
  if (beginntSpaeter(a, stichtag) && bisCent > 0) {
    erfuellt.push('Das Geld gibt es ab dem Monat, in dem deine Ausbildung beginnt.');
  }
  if (bisCent > 0) {
    erfuellt.push(
      istHochschule(art)
        ? `Die Hälfte ist geschenkt, die andere Hälfte ein zinsloses Darlehen${kinderbetreuung > 0 ? ' (der Zuschlag für Kinder ist ganz geschenkt)' : ''}. Zurückzahlen musst du erst fünf Jahre nach dem Ende der Förderungshöchstdauer, mindestens 130 Euro im Monat. Nach 77 Raten wird der Rest erlassen (§ 18 BAföG).`
        : 'An dieser Schule ist BAföG ein reiner Zuschuss. Du musst nichts zurückzahlen (§ 17 BAföG).',
      'BAföG zählt beim Wohngeld, bei der Neuen Grundsicherung, beim Kinderzuschlag und bei der Grundsicherung als Einkommen. Hast du eine dieser Leistungen ausgewählt und ändert BAföG dort etwas, steht es bei dieser Leistung.',
    );
    if (k.erhoehungGeplant) {
      erfuellt.push(
        'Eine Erhöhung des BAföG im Lauf des Jahres 2027 ist geplant, aber noch nicht beschlossen. Wir rechnen mit den heute geltenden Beträgen.',
      );
    }
  }
  haupt.push(...starthilfe);

  return {
    berechnung: {
      ...leereBerechnung(),
      voraussetzungenErfuellt: vonCent > 0 && !zugangOffen,
      betragCent: vonCent,
      bedarfCent: hoechstbedarf,
      imGrenzbereich: knappVerfehlt || (bisCent > 0 && (zugangOffen || vonCent === 0)),
      ...(istSpanne
        ? {}
        : { betragAufteilung: { zuschussCent: vonCent - darlehen, darlehenCent: darlehen } }),
      teilbetraege: [{ personId: person.id, betragCent: vonCent }],
    },
    begruendung: { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt },
    foerderung: [zugangOffen ? 0 : ohneKinderbetreuung(vonCent), ohneKinderbetreuung(bisCent)],
    ...(istSpanne ? { spanne: { vonCent, bisCent } } : {}),
    ...(istHochschule(art) ? {} : { betragsart: 'zuschuss' as const }),
  };
}

// ---------------------------------------------------------------------------

const inAusbildung = (m: Haushaltsmitglied) =>
  m.isStudent || ['studium', 'ausbildung'].includes(m.erwerbsstatusPrimaer);

const beide = (wert: number): Grenzen => [wert, wert];

/**
 * §§ 21, 22 — Lohn nach Werbungskosten- und Sozialpauschale, ohne Steuer (unbekannt, benannt).
 * Anderes Einkommen zaehlt ohne Sozialpauschale (VwV 21.3.1): Der Unterhaltsvorschuss steckt hier
 * schon drin, der Orchestrator legt ihn auf `sonstigeCent`.
 */
function eigenesEinkommenCent(m: Haushaltsmitglied, konstanten: Konstanten): number {
  const { arten } = m.einkommen;
  const lohn = Math.max(
    0,
    arten.erwerbstaetigkeitCent +
      ((m.sonderzahlungenJahrCent ?? 0) - konstanten.arbeitnehmerPauschbetragJahrCent) / 12,
  );
  const p = konstanten.bafoeg.sozialpauschale.angestellt;
  const pauschale = Math.min(lohn * p.satz, p.hoechstensJahrCent / 12);
  return lohn - pauschale + arten.sonstigeCent + arten.kapitalertraegeCent;
}

/**
 * § 23 Abs. 1 Nr. 2, Abs. 2 — sinkt um das eigene Einkommen des Ehegatten, entfaellt in Ausbildung.
 * ponytail: Netto statt der Berechnung nach § 21; wirkt nur, wenn beide wenig verdienen.
 */
function ehegattenfreibetragCent(
  ehegatte: Haushaltsmitglied | undefined,
  k: BafoegKonstanten,
): number {
  if (!ehegatte || inAusbildung(ehegatte)) return 0;
  return Math.max(0, k.freibetragEigenerEhegatteCent - ehegatte.einkommen.nettoMonatlichCent);
}

const MONATE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

/** §§ 56 bis 56b — Hinweis mit Frist (Ende des Monats nach dem Beginn), keine Rechnung */
function studienstarthilfeText(
  beginn: string,
  stichtag: string,
  alterBeiBeginn: number,
  art: Ausbildungsart,
  k: BafoegKonstanten,
): string[] {
  const jahr = Number(beginn.slice(0, 4));
  const folgemonat = Number(beginn.slice(5, 7)) + 1; // 13 = Januar des naechsten Jahres
  const frist =
    folgemonat > 12 ? `${jahr + 1}-01` : `${jahr}-${String(folgemonat).padStart(2, '0')}`;
  if (
    !istHochschule(art) ||
    alterBeiBeginn >= k.studienstarthilfeUnterJahren ||
    stichtag.slice(0, 7) > frist
  ) {
    return [];
  }
  const monat = `${MONATE[Number(frist.slice(5)) - 1]} ${frist.slice(0, 4)}`;
  return [
    `Zusätzlich möglich: ${euroText(k.studienstarthilfeCent)} Studienstarthilfe, einmalig und geschenkt. Sie gibt es beim ersten Studium, wenn du oder deine Familie für dich im Monat vor dem Beginn Neue Grundsicherung, Sozialhilfe, Grundsicherung, Kinderzuschlag, Wohngeld oder Asylbewerberleistungen bekommen habt. Das Einkommen der Eltern zählt dabei nicht. Beantrage sie bis Ende ${monat} über BAföG Digital (§ 56 BAföG).`,
  ];
}

const summe = (werte: readonly number[]) => werte.reduce((a, b) => a + b, 0);

function leereBerechnung() {
  return {
    system: 'bafoeg' as const,
    berechnungsart: 'bedarfsdeckung' as const,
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

function keinAnspruch(grund: string): Modulausgabe {
  return {
    berechnung: leereBerechnung(),
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [grund] },
  };
}
