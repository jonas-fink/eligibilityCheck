import {
  alterAmStichtag,
  bafoegEinkommensjahr,
  type BabAntworten,
  type Haushaltsmitglied,
} from '@eligibilitycheck/shared';
import type {
  BabWirkung,
  BafoegAusschluss,
  Berechnungseingabe,
  Modulausgabe,
  Regelmodul,
} from '../modul.js';
import {
  anrechnungCent,
  elternanrechnung,
  elterneinkommenCent,
  type Grenzen,
} from './elterneinkommen.js';
import { euroText, mitAnrede, monatText } from './gemeinsam.js';
import { rundeAufEuro } from './kinderzuschlag.rules.js';

/**
 * Berufsausbildungsbeihilfe (§§ 56–72 SGB III). Code-Key `bab`.
 * Spec: docs/module-specs/bab.md. Berechnungstiefe: detailliert.
 *
 * Bedarf (§§ 61–64) minus Einkommen von Azubi, Ehegatte und Eltern (§ 67). Das Elterneinkommen
 * rechnet der gemeinsame Code mit dem BAföG (elterneinkommen.ts); Abweichungen stehen hier
 * (bab.md 4.1). Ist eine Angabe offen, gibt es eine Spanne — nie eine geratene Zahl.
 */

const LUECKE_ANGABEN = 'Die Angaben zur Ausbildung fehlen uns.';
const LUECKE_SELBSTSTAENDIG =
  'Bei selbstständiger Arbeit, Verlusten oder Einkommen aus dem Ausland rechnet die Agentur für Arbeit mit eigenen Regeln. Das können wir hier noch nicht abbilden.';
const LUECKE_RENTE =
  'Für Waisenrenten und andere Renten gelten bei der Berufsausbildungsbeihilfe eigene Freibeträge. Das können wir hier noch nicht abbilden.';
const LUECKE_ZWEITE =
  'Eine zweite Ausbildung oder eine nach einem Abbruch wird nur gefördert, wenn du sonst nicht dauerhaft in Arbeit kommst oder es für den Abbruch einen wichtigen Grund gab (§ 57 Abs. 2, 3 SGB III). Das prüft die Agentur für Arbeit.';
const LUECKE_WOHNHEIM =
  'Im Wohnheim oder Internat mit voller Verpflegung zählen die Kosten dort (§ 61 Abs. 2 SGB III). Die kennen wir nicht. Neue Grundsicherung gibt es dann nicht, nur einen Mehrbedarf oder in Härtefällen ein Darlehen (§ 7 Abs. 5 Satz 2, § 27 SGB II).';
const HINWEIS_BVB =
  'In einer berufsvorbereitenden Maßnahme der Agentur für Arbeit gibt es BAB auch, wenn du bei deinen Eltern wohnst. Dein Einkommen zählt dabei nicht. Frag deine Berufsberatung.';

export const babModul: Regelmodul = {
  system: 'bab',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'detailliert',

  naechsteSchritte: {
    beschreibung:
      'Stell den Antrag jetzt, am einfachsten online über arbeitsagentur.de/eservices oder unter 0800 4 5555 00. Berufsausbildungsbeihilfe gibt es frühestens ab dem Monat, in dem du sie beantragst (§ 325 Abs. 1 SGB III). Unterlagen kannst du nachreichen.',
    benoetigteUnterlagen: [
      'Ausbildungsvertrag mit der Höhe der Vergütung',
      'Einkommensteuerbescheide der Eltern aus dem vorletzten Jahr',
      'Mietvertrag oder Meldebescheinigung',
      'Nachweise über Fahrkosten',
    ],
    zustaendigeStelle: 'Agentur für Arbeit an deinem Wohnort',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    // An der API-Grenze geprueft und in Cent gewandelt (PruefungRequestSchema)
    const a = eingabe.systemSpecificAnswers['bab'] as BabAntworten | undefined;
    const person = eingabe.haushalt.mitglieder.find((m) => m.id === a?.personId);
    if (!a || !person) return nichtPruefbar([LUECKE_ANGABEN]);
    const grund = demGrunde(person, a, eingabe);
    const {
      berechnung,
      begruendung,
      bab = [0, 0],
      kinderbetreuungCent = 0,
      ...rest
    } = rechne(person, a, grund, eingabe);
    const ausschluss = ausschlussDurchAusbildung(grund, a, eingabe);
    return {
      ...rest,
      babWirkung: {
        personId: person.id,
        abBeginn: grund.art !== 'nein' && beginntSpaeter(a, eingabe.haushalt.pruefungsStichtag),
        mindestensCent: bab[0],
        hoechstensCent: bab[1],
        kinderbetreuungCent,
        ausschluss,
      },
      berechnung: { ...berechnung, betrifftPersonId: person.id },
      begruendung: mitAnrede(begruendung, person),
    };
  },
};

const beginntSpaeter = (a: BabAntworten, stichtag: string) =>
  !!a.beginn && a.beginn.slice(0, 7) > stichtag.slice(0, 7);

/**
 * "Dem Grunde nach" (bab.md 6.1): § 57 (Ausbildung) und § 60 (Personenkreis).
 * `art`: 'ja' beides erfuellt, 'nein' sicher nicht, 'offen' haengt an einer offenen Antwort.
 * `nurWeit`: § 60 Abs. 1 Nr. 2 haengt allein an der Wegezeit — dann zaehlt nur der weite Weg.
 */
interface Grund {
  readonly art: 'ja' | 'nein' | 'offen';
  readonly nurWeit: boolean;
  readonly beiEltern: boolean;
  readonly unter18OhneAusnahme: boolean;
}

function demGrunde(
  person: Haushaltsmitglied,
  a: BabAntworten,
  { haushalt, konstanten }: Berechnungseingabe,
): Grund {
  const k = konstanten.bab;
  const stichtag = haushalt.pruefungsStichtag;
  // § 60 Abs. 1 Nr. 1 — wer im Haushalt als Kind steht, wohnt bei den Eltern
  const beiEltern = person.istKind || a.wohnen === 'beiEltern';
  const nein = (unter18OhneAusnahme = false): Grund => ({
    art: 'nein',
    nurWeit: false,
    beiEltern,
    unter18OhneAusnahme,
  });
  if (a.art !== 'betrieblich' || beiEltern || a.ersteAusbildung === 'nein') return nein();
  // § 60 Abs. 2 — Alter bei Beginn oder heute, was spaeter ist
  const stand = a.beginn && a.beginn > stichtag ? a.beginn : stichtag;
  const volljaehrig = alterAmStichtag(person.geburtsdatum, stand) >= k.volljaehrigAbJahren;
  const mitKind = !person.istKind && haushalt.mitglieder.some((m) => m.istKind);
  const ausnahme =
    volljaehrig || a.verheiratet === true || a.frueherVerheiratet === true || mitKind;
  // § 60 Abs. 1 Nr. 2 mit Abs. 2. "Nein" nur, wenn alles gefragt und verneint ist; frueher
  // verheiratet fragt der Wizard nur ohne Partner, mit Partner reicht "nicht verheiratet".
  const p60 =
    ausnahme || a.weitWeg === 'ja' || a.sozialeGruende === 'ja'
      ? 'ja'
      : a.weitWeg === 'nein' &&
          a.sozialeGruende === 'nein' &&
          (a.frueherVerheiratet === false || a.verheiratet === false)
        ? 'nein'
        : 'offen';
  if (p60 === 'nein') return nein(true);
  const offen =
    p60 === 'offen' ||
    !a.wohnen ||
    a.ersteAusbildung !== 'ja' ||
    (a.staatsangehoerigkeit !== 'deutsch' && a.staatsangehoerigkeit !== 'eu');
  return {
    art: offen ? 'offen' : 'ja',
    nurWeit: !ausnahme && a.sozialeGruende !== 'ja' && a.weitWeg !== 'nein',
    beiEltern,
    unter18OhneAusnahme: false,
  };
}

/**
 * § 20 Abs. 2 Nr. 2 WoGG, § 7 Abs. 5 Satz 2 SGB II, § 22 SGB XII — je Person, unabhaengig vom
 * Betrag (bab.md 6). Leer: Die Antworten entscheiden nichts (schulisch, spaeterer Beginn).
 */
function ausschlussDurchAusbildung(
  grund: Grund,
  a: BabAntworten,
  { haushalt }: Berechnungseingabe,
): BabWirkung['ausschluss'] {
  // Schulisch ist kein BAB-Fall; was gilt, sagt das BAföG
  if (a.art === 'schulisch') return {};
  // § 20 Abs. 2 WoGG nennt § 56 insgesamt, § 22 Abs. 1 SGB XII § 51 — BvB nur als Hinweis (bab.md 2.3)
  if (a.art === 'berufsvorbereitung') {
    return { wohngeld: 'offen', buergergeld: 'nicht', grundsicherung: 'offen' };
  }
  if (grund.art === 'nein')
    return { wohngeld: 'nicht', buergergeld: 'nicht', grundsicherung: 'nicht' };
  if (beginntSpaeter(a, haushalt.pruefungsStichtag)) return {};
  const wert: BafoegAusschluss = grund.art === 'ja' ? 'ausgeschlossen' : 'offen';
  return {
    wohngeld: wert,
    // § 7 Abs. 5 Satz 2 SGB II nur mit Bedarf nach § 61 Abs. 2 (Wohnheim, Internat)
    buergergeld: a.wohnheim ? wert : 'nicht',
    grundsicherung: wert,
  };
}

/** `bab`: [mindestens, hoechstens] fuer die Anrechnung bei anderen Leistungen */
function rechne(
  person: Haushaltsmitglied,
  a: BabAntworten,
  grund: Grund,
  { haushalt, konstanten }: Berechnungseingabe,
): Modulausgabe & { bab?: Grenzen; kinderbetreuungCent?: number } {
  const k = konstanten.bab;
  const kb = konstanten.bafoeg;
  const stichtag = haushalt.pruefungsStichtag;

  // --- Klare Absagen ------------------------------------------------------------
  if (a.art === 'schulisch') {
    return keinAnspruch(
      'Für eine schulische Ausbildung, zum Beispiel an einer Berufsfachschule, gibt es keine Berufsausbildungsbeihilfe, sondern BAföG. Wähl BAföG mit aus, dann rechnen wir es dir aus.',
    );
  }
  if (a.art === 'berufsvorbereitung') return nichtPruefbar([HINWEIS_BVB]);
  if (grund.beiEltern) {
    return keinAnspruch(
      `Berufsausbildungsbeihilfe gibt es nur, wenn du nicht bei deinen Eltern wohnst (§ 60 Abs. 1 SGB III). ${HINWEIS_BVB} Mit einer Behinderung kann es auch bei den Eltern Geld geben (§ 116 SGB III).`,
    );
  }
  if (grund.unter18OhneAusnahme) {
    return keinAnspruch(
      `Unter ${k.volljaehrigAbJahren} gibt es Berufsausbildungsbeihilfe nur, wenn der Betrieb von deinen Eltern aus nicht in angemessener Zeit erreichbar ist (mehr als zwei Stunden hin und zurück), wenn du verheiratet bist oder warst, mit einem Kind lebst oder aus schwerwiegenden Gründen nicht bei deinen Eltern wohnen kannst (§ 60 SGB III). Das trifft nach deinen Angaben nicht zu.`,
    );
  }
  if (!a.wohnen || !a.ersteAusbildung || !a.weitWeg || !a.staatsangehoerigkeit) {
    return nichtPruefbar([LUECKE_ANGABEN]);
  }

  // --- Familie ------------------------------------------------------------------
  const partner = person.istHauptantragsteller
    ? haushalt.mitglieder.find((m) => m.istPartnerDesHauptantragstellers)
    : person.istPartnerDesHauptantragstellers
      ? haushalt.mitglieder.find((m) => m.istHauptantragsteller)
      : undefined;
  // § 67 Abs. 1 Nr. 2 — unverheiratete Partner zaehlen nicht
  const ehegatte = a.verheiratet ? partner : undefined;
  // ponytail: alle Kinder im Haushalt gelten als eigene, wie beim BAföG
  const kinder = person.istKind ? [] : haushalt.mitglieder.filter((m) => m.istKind);
  const kinderOhneAusbildung = kinder.filter((m) => !inAusbildung(m)).length;

  // --- Bedarf, §§ 61, 63, 64 ------------------------------------------------------
  // Weg von den Eltern: [fuer die Untergrenze, fuer die Obergrenze]. Haengt § 60 allein am Weg,
  // gibt es nur den weiten Weg — sonst gaebe es gar nichts.
  const weit: readonly [boolean, boolean] =
    a.weitWeg === 'ja' || grund.nurWeit
      ? [true, true]
      : a.weitWeg === 'nein'
        ? [false, false]
        : [false, true];
  const grundbedarf = kb.grundbedarfCent.fachschuleKolleg + kb.unterkunftCent.auswaerts; // § 61 Abs. 1
  const fahrkosten = Math.min(
    a.fahrkosten?.bekannt ? a.fahrkosten.monatCent : 0,
    k.pendelfahrtenHoechstensCent,
  );
  const heimfahrt = a.heimfahrtCent ?? 0; // § 63 Abs. 1 Nr. 2, nur bei weitem Weg
  const kinderbetreuung =
    k.kinderbetreuungJeKindCent *
    kinder.filter(
      (m) => alterAmStichtag(m.geburtsdatum, stichtag) < k.kinderbetreuungKindUnterJahren,
    ).length;
  const bedarf = (w: boolean) =>
    grundbedarf + k.arbeitskleidungCent + fahrkosten + (w ? heimfahrt : 0) + kinderbetreuung;
  const hoechstbedarf = bedarf(weit[1]);

  // --- nicht pruefbar, mit dem Bedarf als Hinweis -----------------------------------
  const vorjahre = [...(ehegatte ? [a.ehegatte] : []), ...(a.eltern?.teile ?? [])];
  const datenluecken = [
    ...(a.ersteAusbildung === 'nein' ? [LUECKE_ZWEITE] : []),
    ...(a.wohnheim ? [LUECKE_WOHNHEIM] : []),
    ...(person.isSelfEmployed || vorjahre.some((v) => v?.bekannt && v.gruppe === 'selbststaendig')
      ? [LUECKE_SELBSTSTAENDIG]
      : []),
    ...(person.einkommen.arten.renteCent > 0 ? [LUECKE_RENTE] : []),
  ];
  if (datenluecken.length > 0) {
    return {
      ...nichtPruefbar(datenluecken, [
        `Zur Orientierung: Höchstens wären es ${euroText(hoechstbedarf)} im Monat. Deine Ausbildungsvergütung und meist auch das Einkommen deiner Eltern werden davon abgezogen.`,
      ]),
      bab: [0, hoechstbedarf],
      kinderbetreuungCent: kinderbetreuung,
    };
  }

  // --- Eigenes Einkommen, § 67 Abs. 2 SGB III mit §§ 21–23 BAföG ----------------------
  const nebenjob = Math.min(a.nebenjobCent ?? 0, person.einkommen.arten.erwerbstaetigkeitCent);
  const verguetung =
    person.einkommen.arten.erwerbstaetigkeitCent -
    nebenjob +
    (person.sonderzahlungenJahrCent ?? 0) / 12;
  const sp = kb.sozialpauschale.angestellt;
  const sozialpauschale = (lohn: number) => Math.min(lohn * sp.satz, sp.hoechstensJahrCent / 12);
  // Keine Werbungskosten (§ 67 Abs. 2 S. 2 Nr. 1), Sozialpauschale "immer" (FW 67.2 B 21.1.32a),
  // pauschale Steuer (FW 67.2 B 21.1.31), 85 Euro nur bei weitem Weg (§ 67 Abs. 2 S. 2 Nr. 3)
  const verguetungAngerechnet = (w: boolean) =>
    Math.max(
      0,
      verguetung -
        sozialpauschale(verguetung) -
        k.steuerpauschale.satz * Math.max(0, verguetung - k.steuerpauschale.freiMonatCent) -
        (w ? k.freibetragVerguetungCent : 0),
    );
  // Anderes eigenes Einkommen mit dem Freibetrag nach § 23 Abs. 1 Nr. 1 BAföG (FW 67.2 B 23.1.2).
  // ANNAHME: Arbeitnehmer-Pauschbetrag beim Nebenjob, nicht bei der Verguetung (bab.md 9).
  const nebenjobNachPauschalen = Math.max(
    0,
    nebenjob - konstanten.arbeitnehmerPauschbetragJahrCent / 12,
  );
  const anderes =
    nebenjobNachPauschalen -
    sozialpauschale(nebenjobNachPauschalen) +
    person.einkommen.arten.sonstigeCent +
    person.einkommen.arten.kapitalertraegeCent;
  const anderesAngerechnet = Math.max(0, anderes - kb.freibetragSelbstCent);

  // --- Ehegatte und Eltern, gemeinsamer Code mit dem BAföG ---------------------------
  const vomEhegatten: Grenzen = !ehegatte
    ? [0, 0]
    : a.ehegatte?.bekannt
      ? beide(
          anrechnungCent(
            elterneinkommenCent(a.ehegatte, kb),
            kb.freibetragEinzelnCent,
            kinderOhneAusbildung,
            kb,
          ),
        )
      : [0, Infinity];
  // Kein § 11 Abs. 3 BAföG: Das Einkommen der Eltern zaehlt immer (bab.md 4.1)
  const vonDenEltern = (w: boolean): Grenzen =>
    a.eltern ? elternanrechnung(a.eltern, kb, w ? k.freibetragElternZusatzCent : 0) : [0, Infinity];

  /** ungerundet, kann negativ sein */
  const restCent = (w: boolean, anrechnung: number) =>
    bedarf(w) - verguetungAngerechnet(w) - anderesAngerechnet - anrechnung;
  const ausgezahlt = (rest: number) => {
    const gerundet = rundeAufEuro(Math.max(0, rest)); // § 71 S. 1
    return gerundet < k.mindestbetragCent ? 0 : gerundet; // § 71 S. 2
  };
  const hoechstens = restCent(weit[1], vomEhegatten[0] + vonDenEltern(weit[1])[0]);
  const bisCent = ausgezahlt(hoechstens);
  const vonCent = ausgezahlt(restCent(weit[0], vomEhegatten[1] + vonDenEltern(weit[0])[1]));
  const istSpanne = vonCent !== bisCent;

  // --- Ergebnis ---------------------------------------------------------------------
  const schwelle = konstanten.schwellenwertVielleicht;
  const schwelleCent = Math.max(schwelle.absolutCent, schwelle.relativZumBedarf * hoechstbedarf);
  const knappVerfehlt = bisCent === 0 && hoechstens > -schwelleCent;
  const grundOffen = grund.art === 'offen';

  const erfuellt: string[] = [];
  const nichtErfuellt: string[] = [];
  const haupt = bisCent > 0 || knappVerfehlt ? erfuellt : nichtErfuellt;
  haupt.push(
    `Dein Bedarf beträgt ${weit[0] === weit[1] ? '' : 'bis zu '}${euroText(hoechstbedarf)} im Monat: ${euroText(grundbedarf)} für Lebensunterhalt und Wohnen, ${euroText(k.arbeitskleidungCent)} für Arbeitskleidung${
      fahrkosten > 0 ? `, ${euroText(fahrkosten)} für Fahrten zu Betrieb und Berufsschule` : ''
    }${weit[1] && heimfahrt > 0 ? `, ${euroText(heimfahrt)} für eine Fahrt zu deinen Eltern` : ''}${
      kinderbetreuung > 0
        ? `, ${euroText(kinderbetreuung)} für die Betreuung deiner Kinder (§ 64 Abs. 3 SGB III; wir rechnen mit Kindern unter ${k.kinderbetreuungKindUnterJahren}, das Gesetz nennt kein Alter)`
        : ''
    }.`,
  );
  if (bisCent === 0) {
    haupt.push(
      knappVerfehlt
        ? 'Nach unserer Rechnung wird gerade nichts ausgezahlt, aber nur knapp. Unter 10 Euro im Monat zahlt die Agentur nicht aus (§ 71 SGB III). Stell den Antrag trotzdem, die Agentur rechnet genauer.'
        : `Deine Vergütung und das Einkommen, das angerechnet wird, liegen über deinem Bedarf von ${euroText(hoechstbedarf)} im Monat.`,
    );
    if (grund.art === 'ja') {
      haupt.push(
        'Wohnst du allein, gibt es trotzdem kein Wohngeld: Es reicht, dass deine Ausbildung mit Berufsausbildungsbeihilfe gefördert werden kann (§ 20 Abs. 2 WoGG).',
      );
    }
  }
  if (verguetung > 0) {
    haupt.push(
      `Von deiner Ausbildungsvergütung werden ${euroText(Math.round(verguetungAngerechnet(weit[1])))} im Monat angerechnet. Abgezogen sind die Pauschale für die Sozialversicherung${
        verguetung > k.steuerpauschale.freiMonatCent ? ', eine Pauschale für die Steuer' : ''
      }${weit[0] ? ` und ${euroText(k.freibetragVerguetungCent)}, weil du weit weg von deinen Eltern lernst` : ''}.`,
    );
  }
  if (anderesAngerechnet > 0) {
    haupt.push(
      `Von deinem übrigen Einkommen werden ${euroText(Math.round(anderesAngerechnet))} im Monat angerechnet.`,
    );
  }
  if (weit[0] !== weit[1]) {
    haupt.push(
      'Brauchst du von deinen Eltern aus mehr als zwei Stunden zum Betrieb und zurück, gibt es mehr: Fahrten zu deinen Eltern zählen zum Bedarf, und von deiner Vergütung und dem Einkommen deiner Eltern bleibt mehr frei (§ 63, § 67 Abs. 2 SGB III).',
    );
  }
  if (grund.nurWeit && a.weitWeg !== 'ja') {
    haupt.push(
      `Unter ${k.volljaehrigAbJahren} gibt es Berufsausbildungsbeihilfe nur, wenn der Betrieb von deinen Eltern aus nicht in angemessener Zeit erreichbar ist (mehr als zwei Stunden hin und zurück) oder ein anderer Grund nach § 60 SGB III vorliegt. Wir rechnen mit dem weiten Weg.`,
    );
  }
  if (a.sozialeGruende === 'unsicher') {
    haupt.push(
      'Schwerwiegende Gründe, nicht bei den Eltern zu wohnen, sind zum Beispiel Gewalt, Sucht oder Hilfe zur Erziehung (§ 60 Abs. 2 SGB III). Ob das bei dir so ist, prüft die Agentur.',
    );
  }
  if (a.fahrkosten && !a.fahrkosten.bekannt) {
    haupt.push(
      `Deine Fahrkosten zu Betrieb und Berufsschule kommen noch dazu, bis zu ${euroText(k.pendelfahrtenHoechstensCent)} im Monat (§ 63 SGB III).`,
    );
  }
  if (ehegatte) {
    haupt.push(
      a.ehegatte?.bekannt
        ? `Aus dem Einkommen deiner Partnerin oder deines Partners werden ${euroText(Math.round(vomEhegatten[0]))} im Monat angerechnet.`
        : 'Wie viel es wird, hängt auch vom Einkommen deiner Partnerin oder deines Partners ab.',
    );
  }
  const jahr = bafoegEinkommensjahr(a.beginn ?? stichtag, stichtag);
  const eltern = vonDenEltern(weit[1]);
  haupt.push(
    eltern[1] === Infinity
      ? `Wie viel es wird, hängt davon ab, was deine Eltern im Jahr ${jahr} verdient haben. Verdienen sie wenig, ist der volle Betrag möglich. Verdienen sie viel, gibt es nichts.`
      : `Aus dem Einkommen deiner Eltern im Jahr ${jahr} werden ${euroText(Math.round(eltern[0]))} im Monat angerechnet.`,
  );
  if (eltern[1] > 0) {
    haupt.push(
      'Zahlen deine Eltern dir nicht, was angerechnet wird, kann die Agentur in Vorleistung gehen (§ 68 SGB III). Haben deine Eltern dir gegenüber keine Unterhaltspflicht mehr, zählt ihr Einkommen nicht (§ 67 Abs. 5 SGB III). Das prüft die Agentur.',
    );
  }
  if (a.ersteAusbildung === 'unsicher' && bisCent > 0) {
    erfuellt.push(
      'Gefördert wird in der Regel nur die erste Berufsausbildung (§ 57 Abs. 2 SGB III). Ob das bei dir so ist, prüft die Agentur.',
    );
  }
  if (a.staatsangehoerigkeit === 'andere' && bisCent > 0) {
    erfuellt.push(
      'Ohne deutsche oder EU-Staatsangehörigkeit gibt es Berufsausbildungsbeihilfe meistens auch. Im Asylverfahren gibt es sie nicht, mit einer Duldung erst nach 15 Monaten in Deutschland (§ 60 Abs. 3 SGB III).',
    );
  }
  if (beginntSpaeter(a, stichtag) && bisCent > 0) {
    erfuellt.push(
      `Das Geld gibt es ab ${monatText(a.beginn ?? stichtag)}, wenn deine Ausbildung beginnt.`,
    );
  }
  if (bisCent > 0) {
    erfuellt.push(
      'Berufsausbildungsbeihilfe ist ein Zuschuss. Du musst nichts zurückzahlen.',
      `Bewilligt wird sie meist für ${k.bewilligungszeitraumMonate} Monate (§ 69 SGB III). Steigt deine Vergütung im zweiten Lehrjahr, kann es danach weniger werden.`,
      'Berufsausbildungsbeihilfe zählt beim Wohngeld und bei der Neuen Grundsicherung als Einkommen. Hast du eine dieser Leistungen ausgewählt und ändert sie dort etwas, steht es bei dieser Leistung.',
    );
    if (kb.erhoehungGeplant) {
      erfuellt.push(
        'Eine Erhöhung im Lauf des Jahres 2027 ist geplant, aber noch nicht beschlossen. Wir rechnen mit den heute geltenden Beträgen.',
      );
    }
  }

  return {
    berechnung: {
      ...leereBerechnung(),
      voraussetzungenErfuellt: vonCent > 0 && !grundOffen,
      betragCent: vonCent,
      bedarfCent: hoechstbedarf,
      imGrenzbereich: knappVerfehlt || (bisCent > 0 && (grundOffen || vonCent === 0)),
      teilbetraege: [{ personId: person.id, betragCent: vonCent }],
    },
    begruendung: { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt },
    bab: [grundOffen ? 0 : vonCent, bisCent],
    kinderbetreuungCent: kinderbetreuung,
    ...(istSpanne ? { spanne: { vonCent, bisCent } } : {}),
  };
}

// ---------------------------------------------------------------------------

const inAusbildung = (m: Haushaltsmitglied) =>
  m.isStudent || ['studium', 'ausbildung'].includes(m.erwerbsstatusPrimaer);

const beide = (wert: number): Grenzen => [wert, wert];

function leereBerechnung() {
  return {
    system: 'bab' as const,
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
