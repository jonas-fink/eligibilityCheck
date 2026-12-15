import { alterAmStichtag, type Haushalt, type Haushaltsmitglied } from '@eligibilitycheck/shared';
import type { Konstanten, UnterhaltsvorschussKonstanten } from '../constants/typen.js';
import type { Berechnungseingabe, Modulausgabe, Regelmodul } from '../modul.js';
import { erwerbstaetigenfreibetragCent, regelbedarfCent } from './buergergeld.rules.js';
import { euroText, leseBoolean } from './gemeinsam.js';
import { teileNettoAuf } from './kinderzuschlag.rules.js';

/**
 * Unterhaltsvorschuss (UhVorschG). Code-Key `unterhaltsvorschuss`.
 * Spec: docs/module-specs/unterhaltsvorschuss.md, massgeblich korrigiert durch
 * docs/module-specs/unterhaltsvorschuss-recherche-2026-12.md ("Korrigierter Rechenweg").
 * Berechnungstiefe: detailliert, ein Betrag je Kind (`teilbetraege`).
 *
 * Der UVG-Betrag zaehlt bei Wohngeld, Kinderzuschlag und Neuer Grundsicherung als
 * Einkommen des Kindes. Das rechnet nicht dieses Modul, sondern der Orchestrator ueber
 * die Anrechnungsregeln (orchestrator.md 6): Er liest dafuer die `teilbetraege`.
 *
 * Eingaben aus dem Kernmodell:
 *  - `unterhaltErhaltenCent` des Kindes = Unterhalt, den der andere Elternteil regelmaessig
 *    zahlt (0 bei keinem oder unregelmaessigem Unterhalt) — § 2 Abs. 3 Nr. 1.
 *  - `einkommen.arten.renteCent` des Kindes gilt als Waisenbezug nach § 2 Abs. 3 Nr. 2
 *    (ANNAHME: Eine Rente eines minderjaehrigen Kindes ist praktisch immer eine Waisenrente).
 *  - "Besucht keine allgemeinbildende Schule mehr" (§ 2 Abs. 4) ist abgeleitet aus dem
 *    Erwerbsstatus: alles ausser `schulisch`. `ausbildung` gilt als Auszubildender.
 */

/** Ohne dieses Haekchen ist ein Partner im Haushalt Ehegatte oder anderer Elternteil. */
export const ANTWORT_PARTNER_OHNE_AUSSCHLUSS = 'partnerWederEhegatteNochElternteil';

/** Zugang eines Kindes nach § 1 Abs. 1 und 1a UVG */
type Zugang = 'ja' | 'nein' | 'abhaengigVonNg' | 'unklar';

interface KindErgebnis {
  readonly kind: Haushaltsmitglied;
  /** "Kind 2" — dieselbe Zaehlung wie im Wizard */
  readonly name: string;
  readonly betragCent: number;
  readonly zugang: Zugang;
  readonly hinweis: string;
}

/**
 * § 1612a Abs. 1 Satz 3, Abs. 3 BGB — die hoehere Altersstufe gilt ab Beginn des Monats,
 * in dem das Kind das Lebensjahr vollendet. Deshalb das Alter am Monatsende.
 */
export function mindestunterhaltCent(
  alterAmMonatsende: number,
  k: UnterhaltsvorschussKonstanten,
): number {
  if (alterAmMonatsende < k.altersstufeAbJahren.stufe2) return k.mindestunterhaltCent.stufe1;
  if (alterAmMonatsende < k.altersstufeAbJahren.stufe3) return k.mindestunterhaltCent.stufe2;
  return k.mindestunterhaltCent.stufe3;
}

/**
 * § 9 Abs. 3 Satz 2 und 3 UVG — "auf volle Euro aufzurunden"; "Betraege unter 5 Euro werden
 * nicht geleistet". Reihenfolge erst runden, dann die 5-Euro-Grenze: AUSLEGUNG nach dem
 * Wortlaut (Satz 3 nach Satz 2), nicht ausdruecklich geregelt (Recherche F3).
 */
export function rundeUvgCent(ungerundetCent: number, k: UnterhaltsvorschussKonstanten): number {
  if (ungerundetCent <= 0) return 0;
  // Auf tausendstel Cent geglaettet, damit ein Gleitkommarest (17900,0000001) nicht aufrundet
  const aufgerundet = Math.ceil(Math.round(ungerundetCent * 1000) / 100_000) * 100;
  return aufgerundet < k.mindestauszahlungCent ? 0 : aufgerundet;
}

/**
 * § 2 Abs. 4 UVG — Einkommen eines Kindes, das keine allgemeinbildende Schule mehr besucht,
 * mindert zur Haelfte: Arbeitslohn = Auszahlungsbetrag minus 1/12 Arbeitnehmer-Pauschbetrag
 * (UVG-RL 2.5.4.1), Auszubildende zusaetzlich minus 100 Euro (einmal fuer die Summe, RL 2.5.4.2).
 *
 * Vereinfachungen: Kapitalertraege unter 120 Euro im Jahr (RL 2.5.2.1) werden nicht
 * herausgenommen; `sonstigeCent` zaehlt ganz als Lohnersatz — BAfoeG oder BAB dort wuerden
 * faelschlich angerechnet (RL 2.5.2.3). Beides zu Lasten des Kindes, selten.
 */
export function kindeseinkommenAbs4Cent(
  kind: Haushaltsmitglied,
  alterStichtag: number,
  konstanten: Konstanten,
): number {
  const k = konstanten.unterhaltsvorschuss;
  // RL 2.5.1 Abs. 1 — unter 15 wird der Schulbesuch unterstellt
  if (alterStichtag < k.kindeseinkommenAbJahren) return 0;
  if (kind.erwerbsstatusPrimaer === 'schulisch') return 0;
  const { erwerbCent } = teileNettoAuf(kind.einkommen);
  const arbeitCent =
    erwerbCent > 0 ? Math.max(0, erwerbCent - konstanten.arbeitnehmerPauschbetragJahrCent / 12) : 0;
  let summeCent =
    arbeitCent + kind.einkommen.arten.kapitalertraegeCent + kind.einkommen.arten.sonstigeCent;
  if (kind.erwerbsstatusPrimaer === 'ausbildung') {
    summeCent = Math.max(0, summeCent - k.ausbildungspauschaleCent);
  }
  return summeCent * k.kindeseinkommenAnrechnungsquote;
}

/**
 * § 1 Abs. 1a Satz 1 Nr. 1 Alt. 2 UVG, Alternative B1 der Recherche (F2, UVG-RL 1.7.3): Der
 * UVG vermeidet die Hilfebeduerftigkeit des Kindes, wenn UVG, Kindergeld und das sonstige
 * Einkommen des Kindes dessen SGB-II-Bedarf decken (Regelbedarf plus Kopfteil der Miete).
 * Das Einkommen des Kindes wie in der Neuen Grundsicherung: Netto nach § 11b plus Unterhalt.
 */
function uvgVermeidetHilfebeduerftigkeit(
  kind: Haushaltsmitglied,
  uvgCent: number,
  haushalt: Haushalt,
  konstanten: Konstanten,
): boolean {
  const bedarfCent =
    regelbedarfCent(kind, haushalt, konstanten.regelbedarf) +
    haushalt.warmmieteCent / haushalt.anzahlPersonen;
  const freibetragCent = erwerbstaetigenfreibetragCent(
    kind.einkommen.arten.erwerbstaetigkeitCent,
    false,
    konstanten.buergergeld.erwerbstaetigenfreibetrag,
  );
  const eigenesCent =
    Math.max(0, kind.einkommen.nettoMonatlichCent - freibetragCent) +
    (kind.unterhaltErhaltenCent ?? 0);
  const kindergeldCent =
    kind.kindergeldWirdBezogen === true ? konstanten.kindergeldMonatlichCent : 0;
  return uvgCent + kindergeldCent + eigenesCent >= bedarfCent;
}

// ---------------------------------------------------------------------------

export const unterhaltsvorschussModul: Regelmodul = {
  system: 'unterhaltsvorschuss',
  berechnungsart: 'bedarfsdeckung',
  betragsart: 'zuschuss',
  genauigkeit: 'detailliert',

  // unterhaltsvorschuss.md 5, ergaenzt nach Recherche (Korrektur 13)
  naechsteSchritte: {
    beschreibung:
      'Unterhaltsvorschuss wird beim Jugendamt der Wohnortgemeinde beantragt. Stelle den Antrag zuerst: Jobcenter und Familienkasse verlangen ihn vor der Neuen Grundsicherung und dem Kinderzuschlag. Rückwirkend gibt es ihn höchstens für den Monat vor dem Antrag. Das Geld fordert der Staat beim anderen Elternteil zurück.',
    benoetigteUnterlagen: [
      'Geburtsurkunde des Kindes',
      'Nachweis über ausbleibende oder zu geringe Unterhaltszahlungen',
      'Kindergeldbescheid',
      'bei Kindern ab 12 Jahren: Bescheid des Jobcenters oder Nachweis über dein Einkommen',
    ],
    zustaendigeStelle: 'Jugendamt beziehungsweise Unterhaltsvorschusskasse der Wohnortgemeinde',
  },

  berechne(eingabe: Berechnungseingabe): Modulausgabe {
    const { haushalt, konstanten } = eingabe;
    const k = konstanten.unterhaltsvorschuss;
    const antworten = eingabe.systemSpecificAnswers['unterhaltsvorschuss'];
    const stichtag = haushalt.pruefungsStichtag;
    // Alter am Monatsende — wie vermoegensfreibetragCent in buergergeld.rules.ts
    const monatsende = `${stichtag.slice(0, 7)}-31`;

    const elternteil = haushalt.mitglieder.find((m) => m.istHauptantragsteller);
    const alleKinder = haushalt.mitglieder.filter((m) => m.istKind);
    const kinder = alleKinder.filter(
      (m) => alterAmStichtag(m.geburtsdatum, stichtag) < k.altersgrenzeUnterJahren,
    );
    if (!elternteil || kinder.length === 0) {
      return keinAnspruch(
        'Unterhaltsvorschuss gibt es nur für Kinder unter 18 Jahren, die bei dir wohnen (§ 1 UVG).',
      );
    }

    // § 1 Abs. 1 Nr. 2, Abs. 3 UVG — NICHT `haushaltstyp`: Ein neuer, nicht verheirateter
    // Partner im Haushalt schliesst den Anspruch nicht aus (UVG-RL 1.4, Recherche F1).
    const hatPartner = haushalt.mitglieder.some((m) => m.istPartnerDesHauptantragstellers);
    if (hatPartner && !leseBoolean(antworten, ANTWORT_PARTNER_OHNE_AUSSCHLUSS)) {
      return keinAnspruch(
        'Du lebst mit einer Partnerin oder einem Partner zusammen. Ist sie oder er mit dir verheiratet oder der andere Elternteil deiner Kinder, gibt es keinen Unterhaltsvorschuss (§ 1 Abs. 1 Nr. 2 und Abs. 3 UVG). Ein neuer Partner, mit dem du nicht verheiratet bist, schließt ihn dagegen nicht aus — dann setze auf seiner Karte das passende Häkchen.',
      );
    }

    const ergebnisse: KindErgebnis[] = kinder.map((kind) => {
      const name = `Kind ${alleKinder.indexOf(kind) + 1}`;
      const alterStichtag = alterAmStichtag(kind.geburtsdatum, stichtag);
      const alterEnde = alterAmStichtag(kind.geburtsdatum, monatsende);

      // § 2 Abs. 1 und 2 UVG — Mindestunterhalt minus volles Erstkind-Kindergeld; es kommt
      // auf den Anspruch an, nicht auf den Bezug (UVG-RL 2.3.2)
      const basisCent = mindestunterhaltCent(alterEnde, k) - konstanten.kindergeldMonatlichCent;

      // § 2 Abs. 3 UVG — Unterhalt und Waisenbezuege mindern voll
      const abs3Cent = (kind.unterhaltErhaltenCent ?? 0) + kind.einkommen.arten.renteCent;
      // § 1 Abs. 1 Nr. 3 UVG — "nicht ... mindestens in der ... Hoehe"
      if (abs3Cent >= basisCent) {
        return {
          kind,
          name,
          betragCent: 0,
          zugang: 'nein',
          hinweis: `${name}: Der Unterhalt von ${euroText(abs3Cent)} deckt den Unterhaltsvorschuss von ${euroText(basisCent)} bereits (§ 1 Abs. 1 Nr. 3 UVG).`,
        };
      }
      const abs4Cent = kindeseinkommenAbs4Cent(kind, alterStichtag, konstanten);
      let ungerundetCent = Math.max(0, basisCent - abs3Cent - abs4Cent);

      // § 2 Abs. 1 Satz 3 UVG — der Anspruch endet mit dem Tag vor dem 18. Geburtstag
      // (UVG-RL 2.2.2); im Geburtstagsmonat anteilig, je Tag 1/30 (RL 2.2.1)
      const wird18ImMonat = alterEnde >= k.altersgrenzeUnterJahren;
      if (wird18ImMonat) {
        const tage = Math.min(Number(kind.geburtsdatum.slice(8, 10)) - 1, k.tageJeMonat);
        ungerundetCent = (ungerundetCent * tage) / k.tageJeMonat;
      }

      // § 9 Abs. 3 UVG
      const betragCent = rundeUvgCent(ungerundetCent, k);
      if (betragCent === 0) {
        return {
          kind,
          name,
          betragCent: 0,
          zugang: 'nein',
          hinweis:
            ungerundetCent > 0
              ? `${name}: Es blieben weniger als ${euroText(k.mindestauszahlungCent)} übrig; solche Beträge werden nicht ausgezahlt (§ 9 Abs. 3 UVG).`
              : `${name}: Unterhalt und eigenes Einkommen decken den Unterhaltsvorschuss (§ 2 Abs. 3 und 4 UVG).`,
        };
      }
      const stufe = `${alterEnde < k.altersstufeAbJahren.stufe2 ? 1 : alterEnde < k.altersstufeAbJahren.stufe3 ? 2 : 3}. Altersstufe`;
      const anrechnung =
        abs3Cent + abs4Cent > 0 ? `, angerechnet ${euroText(Math.round(abs3Cent + abs4Cent))}` : '';
      const teilmonat = wird18ImMonat ? ', anteilig bis zum 18. Geburtstag' : '';
      const hinweis = `${name}: ${euroText(betragCent)} im Monat (${stufe}${anrechnung}${teilmonat})`;

      // § 1 Abs. 1 Nr. 1 UVG — unter 12 ohne Zusatzvoraussetzung
      if (alterStichtag < k.altersgrenzeOhneZusatzUnterJahren) {
        return { kind, name, betragCent, zugang: 'ja', hinweis };
      }
      // § 1 Abs. 1a Satz 1 UVG — ab 12 eine von drei Alternativen (Recherche F2).
      // Alt. C (Nr. 2): Einkommen des Elternteils i.S.v. § 11 Abs. 1 Satz 1 SGB II, ohne
      // Kindergeld und ohne § 11b-Abzuege; eigener (Ehegatten-)Unterhalt zaehlt mit.
      const elternEinkommenCent =
        elternteil.einkommen.bruttoMonatlichCent + (elternteil.unterhaltErhaltenCent ?? 0);
      if (
        elternEinkommenCent >= k.mindesteinkommenElternteilAb12Cent ||
        uvgVermeidetHilfebeduerftigkeit(kind, betragCent, haushalt, konstanten)
      ) {
        return { kind, name, betragCent, zugang: 'ja', hinweis };
      }
      // Alt. A (kein SGB-II-Bezug des Kindes) haengt am Ergebnis der Neuen Grundsicherung —
      // der Orchestrator reicht es im zweiten Lauf herein (orchestrator.md 6.2)
      const ng = eingabe.neueGrundsicherungFuerUvg;
      if (ng === 'keinAnspruch') return { kind, name, betragCent, zugang: 'ja', hinweis };
      if (ng === 'anspruch') {
        return {
          kind,
          name,
          betragCent: 0,
          zugang: 'nein',
          hinweis: `${name}: Ab 12 Jahren gibt es Unterhaltsvorschuss nur, wenn dein Einkommen mindestens ${euroText(k.mindesteinkommenElternteilAb12Cent)} brutto beträgt, das Kind keine Neue Grundsicherung bekommt oder der Vorschuss das vermeidet (§ 1 Abs. 1a UVG). Nach unserer Rechnung trifft keins davon zu; maßgeblich ist der Bescheid des Jobcenters.`,
        };
      }
      // ohne NG-Ergebnis (erster Lauf) vorlaeufig mitgerechnet, sonst Grenzbereich
      return {
        kind,
        name,
        betragCent,
        zugang: ng === 'unklar' ? 'unklar' : 'abhaengigVonNg',
        hinweis: `${hinweis}. Ab 12 Jahren hängt der Anspruch hier davon ab, ob das Kind Neue Grundsicherung bekommt; das entscheidet sich am Bescheid des Jobcenters (§ 1 Abs. 1a UVG).`,
      };
    });

    const mitBetrag = ergebnisse.filter((e) => e.betragCent > 0);
    const sicher = mitBetrag.filter((e) => e.zugang === 'ja');
    const betragCent = mitBetrag.reduce((summe, e) => summe + e.betragCent, 0);
    const erfuellt = mitBetrag.map((e) => e.hinweis);
    const nichtErfuellt = ergebnisse.filter((e) => e.betragCent === 0).map((e) => e.hinweis);
    if (mitBetrag.length > 0) {
      erfuellt.push(
        'Kein Anspruch besteht, wenn das Kind mindestens 40 Prozent der Zeit beim anderen Elternteil lebt (Wechselmodell), wenn du mit jemand anderem verheiratet bist und nicht getrennt lebst oder wenn du nicht dabei hilfst, den anderen Elternteil festzustellen (§ 1 UVG).',
        'Bei Wohngeld, Kinderzuschlag und Neuer Grundsicherung zählt der Unterhaltsvorschuss als Einkommen des Kindes — das haben wir dort schon eingerechnet.',
      );
    }

    return {
      berechnung: {
        system: 'unterhaltsvorschuss',
        berechnungsart: 'bedarfsdeckung',
        voraussetzungenErfuellt: sicher.length > 0,
        betragCent,
        // Nur Kinder, deren Zugang offen bleibt: dann 'vielleicht' (Recherche F7, Schritt 4)
        imGrenzbereich: sicher.length === 0 && betragCent > 0,
        datenluecken: [],
        teilbetraege: ergebnisse.map((e) => ({
          personId: e.kind.id,
          betragCent: e.betragCent,
          hinweis: e.hinweis,
        })),
      },
      begruendung: { erfuellteKriterien: erfuellt, nichtErfuellteKriterien: nichtErfuellt },
      ...(ergebnisse.some((e) => e.zugang === 'abhaengigVonNg')
        ? { zugangHaengtAnNeuerGrundsicherung: true }
        : {}),
    };
  },
};

function keinAnspruch(grund: string): Modulausgabe {
  return {
    berechnung: {
      system: 'unterhaltsvorschuss',
      berechnungsart: 'bedarfsdeckung',
      voraussetzungenErfuellt: false,
      betragCent: 0,
      imGrenzbereich: false,
      datenluecken: [],
    },
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [grund] },
  };
}
