import { alterAmStichtag, type Einkommen, type Haushaltsmitglied } from '@eligibilitycheck/shared';
import type { Konstanten, KinderzuschlagKonstanten } from '../constants/typen.js';
import type {
  AusbildungsfoerderungImHaushalt,
  Berechnungseingabe,
  Modulausgabe,
  Regelmodul,
} from '../modul.js';
import {
  bafoegAbsetzbetragCent,
  DATENLUECKE_SELBSTSTAENDIG,
  erwerbstaetigenfreibetragCent,
  mehrbedarfAlleinerziehendSatz,
  mehrbedarfCent,
  regelbedarfCent,
  unterhaltsabzugNr7Cent,
} from './buergergeld.rules.js';
import { euroText, leseBoolean, leseIdListe } from './gemeinsam.js';

/**
 * Kinderzuschlag (§ 6a BKGG). Code-Key `kinderzuschlag`.
 * Spec: docs/module-specs/kinderzuschlag.md, massgeblich korrigiert durch
 * docs/module-specs/kinderzuschlag-recherche-2026-12.md ("Korrigierter Rechenweg").
 * Berechnungstiefe: detailliert.
 *
 * Das Modul rechnet den vollen, unkorrigierten Anspruch. Ob die Hilfebeduerftigkeit
 * mit KiZ und Wohngeld vermieden wird (§ 6a Abs. 1 Nr. 3) und ob der erweiterte
 * Zugang greift (Abs. 1a), entscheidet der Orchestrator; dafuer liefert das Modul
 * `erweiterterZugang` mit.
 *
 * Alle Betraege in Cent und bis zum Endergebnis ungerundet; gerundet wird nur der
 * Gesamtkinderzuschlag nach § 11 Abs. 2 BKGG.
 */

/**
 * Netto-Aufteilung nach Erwerb und anderem Einkommen — PRODUKTANNAHME, keine Normregel
 * (Recherche F6). Das Kernmodell kennt Netto nur als Summe, § 6a Abs. 6 BKGG braucht
 * aber beide Teile getrennt (45 % auf Erwerb, 100 % auf anderes Einkommen).
 *
 *  - Anderes Einkommen = Rente + Kapitalertraege + Sonstiges, als ausgezahlt angenommen.
 *    Bei Renten mit KV/PV-Abzug ueberschaetzt das den Teil leicht (zu Lasten des KiZ).
 *  - Erwerb = Netto minus anderes Einkommen, nicht unter 0. Die Klammer ist noetig:
 *    Der Wizard legt bei Rentnern das BRUTTO auf `renteCent`, das Netto liegt darunter.
 */
export function teileNettoAuf(einkommen: Einkommen): { erwerbCent: number; anderesCent: number } {
  const a = einkommen.arten;
  const anderesCent = a.renteCent + a.kapitalertraegeCent + a.sonstigeCent;
  return { anderesCent, erwerbCent: Math.max(0, einkommen.nettoMonatlichCent - anderesCent) };
}

/**
 * § 6a Abs. 5 Satz 4 BKGG — Wohnanteil der Eltern nach dem 12. Existenzminimumbericht,
 * nach Haushaltstyp und Zahl der Kinder mit Kindergeld. Bis zehn Kinder die Tabelle der
 * DA-KiZ C.3.1.2; darueber aus den Bedarfen des Berichts abgeleitet (nicht amtlich
 * tabelliert), auf ganze Prozent gerundet wie die Tabelle.
 */
export function wohnanteilEltern(
  anzahlKinder: number,
  alleinerziehend: boolean,
  k: KinderzuschlagKonstanten,
): number {
  if (anzahlKinder <= 0) return 1;
  const tabelle = alleinerziehend ? k.wohnanteilAlleinerziehend : k.wohnanteilPaar;
  const tabelliert = tabelle[anzahlKinder - 1];
  if (tabelliert !== undefined) return tabelliert;
  const emb = k.wohnbedarf12EmbJahrCent;
  const eltern = alleinerziehend ? emb.alleinstehendCent : emb.ehepaarCent;
  return Math.round((eltern / (eltern + anzahlKinder * emb.kindCent)) * 100) / 100;
}

/**
 * § 11 Abs. 2 BKGG — "Auszuzahlende Betraege sind auf Euro abzurunden, und zwar unter
 * 50 Cent nach unten, sonst nach oben." Gerundet wird der Gesamtkinderzuschlag nach
 * allen Minderungen (DA-KiZ E.5 Abs. 2); 0,01 bis 0,49 Euro ergeben 0.
 */
export function rundeAufEuro(cent: number): number {
  return Math.round(cent / 100) * 100;
}

// ---------------------------------------------------------------------------

interface KindErgebnis {
  readonly mitglied: Haushaltsmitglied;
  /** Kind deckt seinen Bedarf selbst und faellt aus der KiZ-Bedarfsgemeinschaft */
  readonly decktBedarf: boolean;
  /** Einzel-KiZ nach § 6a Abs. 3 vor der Minderung durch Elterneinkommen */
  readonly kizCent: number;
}

export const kinderzuschlagModul: Regelmodul = {
  system: 'kinderzuschlag',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'detailliert',

  // kinderzuschlag.md 5
  naechsteSchritte: {
    beschreibung:
      'Kinderzuschlag wird zusammen mit oder zusätzlich zum Kindergeld bei der Familienkasse beantragt.',
    benoetigteUnterlagen: [
      'Kindergeldbescheid',
      'Einkommensnachweise der Eltern',
      'Nachweis über Unterhalt oder Unterhaltsvorschuss (falls zutreffend)',
      'Mietvertrag und Nebenkostenabrechnung',
    ],
    zustaendigeStelle: 'Familienkasse der Bundesagentur für Arbeit',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const k = konstanten.kinderzuschlag;
    // Schwangerschaft und Kind ausserhalb des Haushalts fragt der Wizard einmal fuer die
    // ganze Systemgruppe; die Antworten liegen unter dem NG-Schluessel (SPEC.md 5.1).
    const ngAntworten = eingabe.systemSpecificAnswers['buergergeld'];
    const alter = (m: Haushaltsmitglied) =>
      alterAmStichtag(m.geburtsdatum, haushalt.pruefungsStichtag);

    // 0. Personenkreis — § 6a Abs. 1 Satz 1, Abs. 5 Satz 2 BKGG
    const eltern = haushalt.mitglieder.filter(
      (m) => m.istHauptantragsteller || m.istPartnerDesHauptantragstellers,
    );
    // "unverheiratet" erfasst das Kernmodell nicht — angenommen
    const kinder = haushalt.mitglieder.filter((m) => m.istKind && alter(m) < k.kindUnterJahre);
    // DA-KiZ B.1.1: der Bezug des Kindergeldes entscheidet
    const kizKinder = kinder.filter((m) => m.kindergeldWirdBezogen === true);
    if (kizKinder.length === 0) {
      return keinAnspruch(
        'Kinderzuschlag gibt es nur für Kinder unter 25 Jahren im Haushalt, für die Kindergeld bezogen wird (§ 6a Abs. 1 Nr. 1 BKGG).',
      );
    }
    // Alleinerziehend ist, wer ohne Partner mit den Kindern lebt. Nicht `haushaltstyp`:
    // Der zaehlt jeden zweiten Erwachsenen (z. B. die Grossmutter) als Paar.
    const alleinerziehend = eltern.length === 1;

    // 1. Mindesteinkommen — § 6a Abs. 1 Nr. 2 BKGG: brutto, alle Einkunftsarten, ohne
    // § 11b-Abzuege. Unterhalt der Eltern zaehlt (Ehegattenunterhalt), Kindesunterhalt
    // nicht — der liegt im Kernmodell beim Kind (DA-KiZ C.1 Abs. 2). Gezahlter Unterhalt
    // mindert hier nicht: Er ist ein Betrag nach § 11b Abs. 1 Satz 1 Nr. 7 SGB II.
    const mindestBruttoCent = summe(
      eltern.map((m) => m.einkommen.bruttoMonatlichCent + (m.unterhaltErhaltenCent ?? 0)),
    );
    const mindestgrenzeCent = alleinerziehend
      ? k.mindesteinkommenAlleinerziehendCent
      : k.mindesteinkommenPaarCent;
    if (mindestBruttoCent < mindestgrenzeCent) {
      return keinAnspruch(
        `Kinderzuschlag setzt ein Bruttoeinkommen der Eltern von mindestens ${euroText(mindestgrenzeCent)} im Monat voraus (§ 6a Abs. 1 Nr. 2 BKGG). Bei geringerem Einkommen kommt die Neue Grundsicherung in Frage.`,
      );
    }

    // wie buergergeld.md 6 — lieber ehrlich unvollstaendig als still falsch
    if (eltern.some((m) => m.isSelfEmployed)) {
      return {
        berechnung: {
          ...leereBerechnung(),
          datenluecken: [DATENLUECKE_SELBSTSTAENDIG],
        },
        begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      };
    }

    const minderjaehrigeKinder = haushalt.mitglieder.filter(
      (m) => m.istKind && alter(m) < konstanten.buergergeld.volljaehrigAbJahre,
    );
    // § 11b Abs. 3 Satz 3 SGB II — 1.500 statt 1.200 Euro nur mit minderjaehrigem Kind
    const hatMinderjaehrigesKind =
      minderjaehrigeKinder.length > 0 ||
      leseBoolean(ngAntworten, 'hatMinderjaehrigesKindImHaushalt');

    // 2. Kindeseinkommen und Einzel-KiZ — § 6a Abs. 3 BKGG
    // Kopfteil der Miete nur fuer die Pruefung, ob das Kind seinen Bedarf selbst deckt
    // (SGB-II-Logik, DA-KiZ B.3 Abs. 2)
    const kopfteilCent = haushalt.warmmieteCent / haushalt.anzahlPersonen;
    let kindergeldUeberschussCent = 0;
    const kindErgebnisse: KindErgebnis[] = kizKinder.map((kind) => {
      const anrechnungCent =
        kindeseinkommenCent(kind, konstanten, eingabe.ausbildungsfoerderungImHaushalt) *
        k.minderungssatzKindeseinkommen;
      const bedarfKindCent = regelbedarfCent(kind, haushalt, konstanten.regelbedarf) + kopfteilCent;
      // DA-KiZ B.3 Abs. 2 Satz 5–8 (Stand 20.02.2026): reichen 45 % des Kindeseinkommens
      // und das Kindergeld fuer den Bedarf, gehoert das Kind nicht zur KiZ-BG; der nicht
      // benoetigte Teil des Kindergeldes wird Einkommen der Eltern (C.3.2.1.1 Abs. 3
      // Satz 3–5). Das volle Einkommen (§ 7 Abs. 3 Nr. 4 SGB II) gilt nur fuer die
      // Hilfebeduerftigkeitspruefung — die rechnet das NG-Modul (B.3 Abs. 2 Satz 13).
      if (anrechnungCent + konstanten.kindergeldMonatlichCent >= bedarfKindCent) {
        kindergeldUeberschussCent += Math.max(
          0,
          konstanten.kindergeldMonatlichCent - Math.max(0, bedarfKindCent - anrechnungCent),
        );
        return { mitglied: kind, decktBedarf: true, kizCent: 0 };
      }
      return {
        mitglied: kind,
        decktBedarf: false,
        kizCent: Math.max(0, k.hoechstbetragJeKindCent - anrechnungCent),
      };
    });
    const bgKinder = kindErgebnisse.filter((e) => !e.decktBedarf);
    if (bgKinder.length === 0) {
      return keinAnspruch(
        'Deine Kinder decken ihren Bedarf mit eigenem Einkommen und Kindergeld selbst. Dann gibt es für sie keinen Kinderzuschlag (§ 6a Abs. 3 BKGG).',
      );
    }
    // § 6a Abs. 4 BKGG — Gesamtkinderzuschlag
    const gesamtKizCent = summe(bgKinder.map((e) => e.kizCent));

    // 3. Gesamtbedarf der Eltern — § 6a Abs. 5 BKGG
    let elternbedarfCent = 0;
    for (const elternteil of eltern) {
      const regelbedarf = regelbedarfCent(elternteil, haushalt, konstanten.regelbedarf);
      const alleinerziehendSatz =
        alleinerziehend && elternteil.istHauptantragsteller
          ? mehrbedarfAlleinerziehendSatz(
              minderjaehrigeKinder.map(alter),
              konstanten.buergergeld.mehrbedarf.alleinerziehend,
            )
          : 0;
      elternbedarfCent +=
        regelbedarf +
        mehrbedarfCent(
          regelbedarf,
          alleinerziehendSatz,
          leseIdListe(ngAntworten, 'werdendeMutterIds').includes(elternteil.id),
          konstanten,
        );
    }
    // DA-KiZ C.3.1.2 Abs. 2 und 4: Wer nicht zur Bedarfsgemeinschaft gehoert (Kinder ab
    // 25, andere Erwachsene, Kinder, die ihren Bedarf selbst decken), wird vorab mit
    // seinem Kopfteil abgezogen. Im Prozentsatz zaehlen die Kinder der BG mit Kindergeld.
    const ausserhalbBg = haushalt.anzahlPersonen - eltern.length - bgKinder.length;
    const wohnkostenCent = haushalt.warmmieteCent - ausserhalbBg * kopfteilCent;
    // Tatsaechliche Kosten, keine Angemessenheitspruefung (DA-KiZ C.3.1.2.1 Abs. 1)
    elternbedarfCent += wohnkostenCent * wohnanteilEltern(bgKinder.length, alleinerziehend, k);

    // 4. Elterneinkommen nach §§ 11–11b SGB II, getrennt nach Erwerb und Anderem
    let erwerbCent = 0;
    let anderesCent = 0;
    let absetzbetraegeErwerbCent = 0;
    for (const elternteil of eltern) {
      const bruttoErwerbCent = elternteil.einkommen.arten.erwerbstaetigkeitCent;
      // § 11b Abs. 2 und 3 SGB II — Grundabsetzbetrag plus Erwerbstaetigenfreibetrag
      const freibetragCent = erwerbstaetigenfreibetragCent(
        bruttoErwerbCent,
        hatMinderjaehrigesKind,
        konstanten.buergergeld.erwerbstaetigenfreibetrag,
      );
      absetzbetraegeErwerbCent += freibetragCent;
      const netto = teileNettoAuf(elternteil.einkommen);
      const eigenerErwerbCent = Math.max(0, netto.erwerbCent - freibetragCent);
      // § 6 Abs. 1 Nr. 1 GrusiGV — 30 Euro nur ohne Erwerbseinkommen (sonst im
      // Grundabsetzbetrag enthalten). Nur vom eigenen Einkommen absetzbar, deshalb je
      // Person nicht unter 0.
      const pauschaleCent = Math.max(
        bruttoErwerbCent > 0 ? 0 : konstanten.buergergeld.versicherungspauschaleCent,
        bafoegAbsetzbetragCent(
          elternteil,
          konstanten.buergergeld,
          eingabe.ausbildungsfoerderungImHaushalt,
        ),
      );
      const eigenesAnderesCent = Math.max(
        0,
        netto.anderesCent + (elternteil.unterhaltErhaltenCent ?? 0) - pauschaleCent,
      );
      // § 6a Abs. 5 Satz 1 BKGG i.V.m. § 11b Abs. 1 Satz 1 Nr. 7 SGB II — titulierter
      // Unterhalt, den der Elternteil zahlt (DA-KiZ C.3.2.1.1 Abs. 11 Satz 3). Von welchem
      // Teil er abgeht, regeln weder Gesetz noch DA. ANNAHME (Recherche Q3c): zuerst vom
      // Erwerb, der Rest vom anderen Einkommen — so faellt der KiZ nie hoeher aus als bei
      // jeder anderen Aufteilung. Nur vom eigenen Einkommen, nicht unter 0.
      const unterhaltsabzugCent = unterhaltsabzugNr7Cent(elternteil);
      erwerbCent += Math.max(0, eigenerErwerbCent - unterhaltsabzugCent);
      anderesCent += Math.max(
        0,
        eigenesAnderesCent - Math.max(0, unterhaltsabzugCent - eigenerErwerbCent),
      );
    }
    anderesCent += kindergeldUeberschussCent;

    // 5. Minderung durch Elterneinkommen — § 6a Abs. 6 BKGG. Reihenfolge nach Satz 2:
    // Uebersteigt das andere Einkommen fuer sich den Bedarf nicht, gilt die ganze
    // Ueberschreitung als durch Erwerb verursacht (45 %); sonst mindert der Teil des
    // anderen Einkommens ueber dem Bedarf voll (Satz 4) und der Erwerb zu 45 %.
    const minderungCent =
      anderesCent <= elternbedarfCent
        ? k.minderungssatzErwerbseinkommen *
          Math.max(0, erwerbCent + anderesCent - elternbedarfCent)
        : anderesCent - elternbedarfCent + k.minderungssatzErwerbseinkommen * erwerbCent;
    const kizUngerundetCent = Math.max(0, gesamtKizCent - minderungCent);

    // 7. Rundung — § 11 Abs. 2 BKGG
    let betragCent = rundeAufEuro(kizUngerundetCent);

    // 6. Vermoegen — § 6a Abs. 3 Satz 5–7, Abs. 5 Satz 3, Abs. 6 Satz 5 BKGG.
    // Vereinfachung: Vermoegen der ganzen BG gegen den Freibetrag der ganzen BG
    // (nicht ausgeschoepfte Freibetraege werden ohnehin uebertragen, DA-KiZ C.3.2.2.3).
    const bgMitglieder = [...eltern, ...bgKinder.map((e) => e.mitglied)];
    const vermoegensfreibetragCent =
      k.vermoegensfreibetragBerechtigteCent +
      (bgMitglieder.length - 1) * k.vermoegensfreibetragJeWeiteresMitgliedCent;
    const vermoegenUeberschussCent = Math.max(
      0,
      summe(bgMitglieder.map((m) => m.vermoegenCent)) - vermoegensfreibetragCent,
    );
    const erfuellt: string[] = [];
    const nichtErfuellt: string[] = [];
    const vermoegensabbruch = betragCent > 0 && vermoegenUeberschussCent > betragCent;
    if (vermoegensabbruch) {
      // Satz 6 — ist der Ueberschuss "hoeher als" der Monatsanspruch, entfaellt der Anspruch;
      // genau gleich hoch faellt unter Satz 7 (erster Monat 0, danach voll)
      nichtErfuellt.push(
        `Eure Ersparnisse liegen um ${euroText(vermoegenUeberschussCent)} über dem Freibetrag von ${euroText(vermoegensfreibetragCent)}. Das ist mehr als der Kinderzuschlag eines Monats; erst wenn ihr die Ersparnisse verbraucht habt, lohnt sich ein neuer Antrag (§ 6a Abs. 3 BKGG).`,
      );
      betragCent = 0;
    } else if (betragCent > 0 && vermoegenUeberschussCent > 0) {
      // Satz 7 — sonst mindert der Ueberschuss nur den ersten Monat
      erfuellt.push(
        `Eure Ersparnisse liegen um ${euroText(vermoegenUeberschussCent)} über dem Freibetrag. Im ersten Monat sinkt der Kinderzuschlag deshalb auf ${euroText(betragCent - vermoegenUeberschussCent)}, danach gilt der volle Betrag.`,
      );
    }

    // SPEC.md 6.3.1 — knapp verfehlt, wenn das Einkommen den KiZ nur knapp aufzehrt
    const schwelle = konstanten.schwellenwertVielleicht;
    const schwelleCent = Math.max(
      schwelle.absolutCent,
      schwelle.relativZumBedarf * elternbedarfCent,
    );
    const imGrenzbereich =
      betragCent === 0 && !vermoegensabbruch && minderungCent - gesamtKizCent < schwelleCent;

    begruende(erfuellt, nichtErfuellt, {
      betragCent,
      gesamtKizCent,
      elternbedarfCent,
      vermoegensabbruch,
      kindHatErwerb: kizKinder.some((m) => m.einkommen.arten.erwerbstaetigkeitCent > 0),
      kindDecktBedarf: kindErgebnisse.some((e) => e.decktBedarf),
    });

    return {
      berechnung: {
        ...leereBerechnung(),
        voraussetzungenErfuellt: true,
        betragCent,
        bedarfCent: Math.round(elternbedarfCent),
        anrechenbaresEinkommenCent: Math.round(erwerbCent + anderesCent),
        imGrenzbereich,
        teilbetraege: teileAuf(kindErgebnisse, betragCent),
      },
      begruendung: { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt },
      erweiterterZugang: {
        erwerbsAbsetzbetraegeCent: Math.round(absetzbetraegeErwerbCent),
        hoechstensFehlendCent: k.erweiterterZugangHoechstensFehlendCent,
        mindestAbsetzbetragCent: k.erweiterterZugangMindestAbsetzbetragCent,
      },
    };
  },
};

// ---------------------------------------------------------------------------

/**
 * § 6a Abs. 3 Satz 1–2 BKGG i.V.m. §§ 11–11b SGB II — Einkommen des Kindes ohne
 * Kindergeld, Wohngeld und KiZ: Unterhalt/Unterhaltsvorschuss ohne Abzuege, anderes
 * Einkommen (Waisenrente) wie bei den Eltern aufgeteilt, Erwerb nach § 11b.
 *
 * Unterhaltsvorschuss steckt hier bereits drin: Der Orchestrator legt ihn als Einkommen
 * des Kindes auf `sonstigeCent` (orchestrator.md 6), ungekuerzt — die 45 % kommen nur hier.
 * § 6a Abs. 3 Satz 4 BKGG (kein KiZ fuer ein Kind, dessen moeglicher UVG nicht geltend
 * gemacht wird) ist damit erfuellt: Wir unterstellen, dass ein UVG, den das UVG-Modul
 * bejaht, auch beantragt wird.
 *
 * Vereinfachung zu Lasten des Kindes: Fuer Schueler und Auszubildende unter 25 gilt
 * eigentlich der hoehere Absetzbetrag nach § 11b Abs. 2b SGB II (2026: 603 Euro), und
 * Ferienjobs von Schuelern bleiben frei. Beides bildet das Modul nicht ab — der KiZ
 * faellt hier eher zu niedrig aus; die Begruendung weist darauf hin.
 */
function kindeseinkommenCent(
  kind: Haushaltsmitglied,
  konstanten: Konstanten,
  bafoeg?: readonly AusbildungsfoerderungImHaushalt[],
): number {
  const netto = teileNettoAuf(kind.einkommen);
  const freibetragCent = erwerbstaetigenfreibetragCent(
    kind.einkommen.arten.erwerbstaetigkeitCent,
    false,
    konstanten.buergergeld.erwerbstaetigenfreibetrag,
  );
  return (
    (kind.unterhaltErhaltenCent ?? 0) +
    netto.anderesCent -
    bafoegAbsetzbetragCent(kind, konstanten.buergergeld, bafoeg) +
    Math.max(0, netto.erwerbCent - freibetragCent)
  );
}

/**
 * kinderzuschlag.md 3 — Anzeige je Kind: der Gesamtbetrag proportional zu den
 * Einzel-KiZ (Patchwork-Schluessel DA-KiZ C.3.2.1.3 Abs. 6). Nur Darstellung; der
 * Rest aus der Cent-Rundung geht an das letzte Kind, damit die Summe stimmt.
 */
function teileAuf(kinder: readonly KindErgebnis[], betragCent: number) {
  const basis = summe(kinder.map((e) => e.kizCent));
  let verteilt = 0;
  const letztesMitAnteil = kinder.map((e) => e.kizCent > 0).lastIndexOf(true);
  return kinder.map((e, index) => {
    const anteil =
      basis === 0
        ? 0
        : index === letztesMitAnteil
          ? betragCent - verteilt
          : Math.round((betragCent * e.kizCent) / basis);
    verteilt += anteil;
    return {
      personId: e.mitglied.id,
      betragCent: anteil,
      ...(e.decktBedarf
        ? { hinweis: 'Deckt den eigenen Bedarf mit eigenem Einkommen und Kindergeld.' }
        : {}),
    };
  });
}

function begruende(
  erfuellt: string[],
  nichtErfuellt: string[],
  r: {
    betragCent: number;
    gesamtKizCent: number;
    elternbedarfCent: number;
    vermoegensabbruch: boolean;
    kindHatErwerb: boolean;
    kindDecktBedarf: boolean;
  },
): void {
  if (r.betragCent > 0) {
    erfuellt.unshift(
      `Euer Einkommen reicht für euch als Eltern (Bedarf ${euroText(Math.round(r.elternbedarfCent))} im Monat), aber nicht für die ganze Familie`,
    );
    // Recherche F8 — die Eingabe ist eine Naeherung des Sechs-Monats-Durchschnitts
    erfuellt.push(
      'Maßgeblich ist das durchschnittliche Einkommen der sechs Monate vor dem Antrag; bewilligt wird für sechs Monate (§ 6a Abs. 7 und 8 BKGG).',
    );
    // § 6a Abs. 3 Satz 4 BKGG
    erfuellt.push(
      'Unterhalt oder Unterhaltsvorschuss für die Kinder müsst ihr vorrangig geltend machen.',
    );
  } else if (!r.vermoegensabbruch) {
    nichtErfuellt.push(
      `Euer Einkommen liegt so weit über eurem Bedarf als Eltern (${euroText(Math.round(r.elternbedarfCent))} im Monat), dass der Kinderzuschlag von ${euroText(Math.round(r.gesamtKizCent))} vollständig aufgezehrt wird (§ 6a Abs. 6 BKGG)`,
    );
  }
  if (r.kindDecktBedarf) {
    erfuellt.push(
      'Mindestens ein Kind deckt seinen Bedarf selbst. Für dieses Kind gibt es keinen Kinderzuschlag; das nicht benötigte Kindergeld zählt als Einkommen der Eltern.',
    );
  }
  if (r.kindHatErwerb) {
    erfuellt.push(
      'Für Schüler und Auszubildende gelten beim eigenen Verdienst höhere Freibeträge, als wir hier ansetzen. Der Kinderzuschlag kann deshalb höher ausfallen.',
    );
  }
}

function leereBerechnung() {
  return {
    system: 'kinderzuschlag' as const,
    berechnungsart: 'bedarfsdeckung' as const,
    voraussetzungenErfuellt: false,
    betragCent: 0,
    imGrenzbereich: false,
    datenluecken: [] as string[],
  };
}

function keinAnspruch(grund: string): Modulausgabe {
  return {
    berechnung: leereBerechnung(),
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [grund] },
  };
}

function summe(werte: readonly number[]): number {
  return werte.reduce((a, b) => a + b, 0);
}
