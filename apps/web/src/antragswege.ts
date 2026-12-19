import {
  OERTLICHE_SYSTEME,
  type Bundesland,
  type OertlichesSystem,
  type SystemKey,
} from '@eligibilitycheck/shared';

/** `label` und `hinweis` sind Schlüssel in de.json, kein Text. */
export type Antragsweg = { url: string; label: string; hinweis?: string };

type Wege = {
  online?: Antragsweg;
  /** Statt `online`, wenn der Online-Antrag je Land ein anderer ist. */
  onlineJeLand?: Partial<Record<Bundesland, Antragsweg>>;
  stelle: Antragsweg;
};

const online = (url: string): Antragsweg => ({ url, label: 'report.wege.online' });
const stelle = (url: string): Antragsweg => ({ url, label: 'report.wege.stelle' });
/** Seite der Leistung im Bundesportal; dort wählt man den Ort und bekommt die Stelle. */
const bundesportal = (leistung: string) =>
  stelle(`https://verwaltung.bund.de/leistungsverzeichnis/de/leistung/${leistung}`);

/** Gemeinsames Portal von elf Ländern; je nach Land folgen noch Ausdruck und Post. */
const ELTERNGELD_PORTAL: Antragsweg = {
  url: 'https://www.mein-elterngeldantrag.de/',
  label: 'report.wege.onlineAusfuellen',
  hinweis: 'report.wege.ausdruckenJeNachLand',
};

/** Eigene Anträge der Länder; unterschreiben geht dort elektronisch mit Online-Ausweis. */
const elterngeldLand = (url: string): Antragsweg => ({
  url,
  label: 'report.wege.onlineAusfuellen',
  hinweis: 'report.wege.ohneAusweisAusdrucken',
});

/**
 * Antragswege je Leistung (SPEC.md 6.5.6). Nur Adressen aus amtlicher Quelle, nie
 * aus Suchmaschinen: Es gibt kommerzielle Seiten, die wie Anträge aussehen.
 * Ob alle erreichbar sind, prüft scripts/pruefe-links.js wöchentlich.
 * Geprüft am 17.12.2026 (Seitentitel und Inhalt, nicht nur der Statuscode).
 */
export const ANTRAGSWEGE: Record<SystemKey, Wege> = {
  bafoeg: {
    online: online('https://www.bafoeg-digital.de/'),
    // Zuständigkeitsfinder, auf den bafög.de selbst verweist
    stelle: stelle('https://bafoeg-digital.de/#zustaendiges-amt-suchen'),
  },
  bab: {
    // Der Online-Antrag, auf den die BAB-Seite der BA und ihre eServices-Uebersicht verweisen (19.12.2026)
    online: online('https://web.arbeitsagentur.de/babonline/ui/pd/neu'),
    // Dieselbe Suche wie beim Kinderzuschlag, ohne Einschraenkung auf die Familienkassen
    stelle: stelle('https://web.arbeitsagentur.de/portal/dienststellensuche/'),
  },
  kinderzuschlag: {
    online: online('https://www.arbeitsagentur.de/familie-und-kinder/kinderzuschlag'),
    // So verlinkt die Kinderzuschlag-Seite der BA selbst
    stelle: stelle('https://web.arbeitsagentur.de/portal/dienststellensuche/?in=familienkassen'),
  },
  buergergeld: {
    /*
     * Jobcenter.digital gilt nur für die gemeinsamen Einrichtungen von BA und Kommune,
     * nicht für die 104 rein kommunalen Jobcenter (BT-Drs. 21/7276). Deshalb der
     * Hinweis, und als Stelle das Bundesportal statt der BA-Suche: Die findet die
     * kommunalen Jobcenter nicht.
     */
    online: {
      url: 'https://www.arbeitsagentur.de/grundsicherung',
      label: 'report.wege.online',
      hinweis: 'report.wege.jobcenterKommunal',
    },
    stelle: bundesportal('99107108017000'),
  },
  elterngeld: {
    onlineJeLand: {
      BY: elterngeldLand('https://www.elterngeld.bayern.de/onlineantrag/'),
      HE: elterngeldLand('https://elterngeld.hessen.de/elterngeld-onlineantrag/default.aspx'),
      // Landesseite; der Online-Antrag folgt dort nach Eingabe des Wohnorts
      NW: elterngeldLand('https://www.familienportal.nrw/de/elterngeld'),
      SN: elterngeldLand('https://www.elterngeld.sachsen.de/Elterngeld-Onlineantrag/'),
      // Keine elektronische Unterschrift angeboten, beide Eltern unterschreiben auf Papier
      SL: {
        url: 'https://service.buergerdienste-saar.de/Elterngeld-Onlineantrag/',
        label: 'report.wege.onlineAusfuellen',
        hinweis: 'report.wege.ausdruckenUndSchicken',
      },
      BW: ELTERNGELD_PORTAL,
      BE: ELTERNGELD_PORTAL,
      BB: ELTERNGELD_PORTAL,
      HB: ELTERNGELD_PORTAL,
      HH: ELTERNGELD_PORTAL,
      MV: ELTERNGELD_PORTAL,
      NI: ELTERNGELD_PORTAL,
      RP: ELTERNGELD_PORTAL,
      ST: ELTERNGELD_PORTAL,
      SH: ELTERNGELD_PORTAL,
      TH: ELTERNGELD_PORTAL,
    },
    stelle: bundesportal('99041006017000'),
  },
  // Erstantrag; …037001 wäre nur die Weiterleistung
  wohngeld: { stelle: bundesportal('99107023037000') },
  wbs: { stelle: bundesportal('99107022012000') },
  unterhaltsvorschuss: { stelle: bundesportal('99107021017000') },
  grundsicherung: { stelle: bundesportal('99107009017000') },
};

/** `bundesland` kommt aus dem Wizard und ist dort leer, solange nichts gewählt ist. */
export function findeAntragswege(
  system: SystemKey,
  bundesland?: string,
): { online: Antragsweg | undefined; stelle: Antragsweg } {
  const wege = ANTRAGSWEGE[system];
  return {
    online: wege.online ?? wege.onlineJeLand?.[bundesland as Bundesland],
    stelle: wege.stelle,
  };
}

/** Wohngeld, WBS, Unterhaltsvorschuss, Grundsicherung: Weg je Gemeinde über PVOG (architektur.md 8.4). */
export function istOertlich(system: SystemKey): system is OertlichesSystem {
  return (OERTLICHE_SYSTEME as readonly SystemKey[]).includes(system);
}

/** Nur `https` kommt auf die Karte (SPEC.md 6.5.6), auch wenn die API schon filtert. */
export function istHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}
