import { useTranslation } from 'react-i18next';
import { statusRolle, type EligibilityResult } from '@eligibilitycheck/shared';
import { findeAntragswege, type Antragsweg } from '../antragswege.js';
import { formatiereEuro, formatiereEuroRund } from '../utils/geld.js';
import { StatusPille } from './StatusPille.js';

/**
 * Eine Ergebniskarte je Hilfesystem (SPEC.md 6.5.3, 6.5.4).
 *
 * Die Karte liest IMMER ZUERST `betragsart` und erst danach einen Betrag. Ohne
 * diese Regel rendert die UI beim WBS "0 Euro" — fachlich falsch und fuer den
 * Nutzer die genaue Umkehrung der Aussage (SPEC.md 6.5.4).
 */
export function ErgebnisKarte({
  ergebnis,
  bundesland,
  nichtAusgewaehlt = false,
}: {
  ergebnis: EligibilityResult;
  bundesland?: string;
  nichtAusgewaehlt?: boolean;
}) {
  const { t } = useTranslation();
  const rolle = statusRolle(ergebnis.eligible, ergebnis.nachrangigGrund);

  return (
    <article className="ergebnis gap-4" data-rolle={rolle}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl">{t(`systeme.${ergebnis.system}`)}</h3>
        <StatusPille
          status={ergebnis.eligible}
          {...(ergebnis.nachrangigGrund ? { grund: ergebnis.nachrangigGrund } : {})}
        />
      </header>

      {nichtAusgewaehlt && (
        <p className="text-md text-[var(--color-ink-soft)]">{t('report.nichtAusgewaehlt')}</p>
      )}

      <Betrag ergebnis={ergebnis} />

      {ergebnis.begruendung.erfuellteKriterien.length > 0 && (
        <ul className="list-disc pl-5">
          {ergebnis.begruendung.erfuellteKriterien.map((kriterium) => (
            <li key={kriterium}>{kriterium}</li>
          ))}
        </ul>
      )}

      {ergebnis.begruendung.nichtErfuellteKriterien.length > 0 && (
        <ul className="list-disc pl-5 text-[var(--color-ink-soft)]">
          {ergebnis.begruendung.nichtErfuellteKriterien.map((kriterium) => (
            <li key={kriterium}>{kriterium}</li>
          ))}
        </ul>
      )}

      {/*
        SPEC.md 6.5.3 — `nicht_pruefbar` wird nie als Versaeumnis des Nutzers
        formuliert, und die Eintraege erscheinen in Klartext, nicht als
        technische Bezeichner.
      */}
      {ergebnis.eligible === 'nicht_pruefbar' && ergebnis.datenluecken && (
        <div className="hinweis hinweis-erklaerung">
          <div>
            <p className="font-semibold">{t('report.fehltUns')}</p>
            <ul className="list-disc pl-5">
              {ergebnis.datenluecken.map((luecke) => (
                <li key={luecke}>{luecke}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <NaechsteSchritte ergebnis={ergebnis} bundesland={bundesland} />

      {/* SPEC.md 6.5.5 — Pflichtbestandteil JEDER Ergebnisanzeige, nicht nur der Seite */}
      <p className="ergebnis-fussnote">{t('report.disclaimer')}</p>
    </article>
  );
}

/** Halbe Euro bleiben sichtbar, sonst ergaeben die Teile nicht die Summe (637 = 318,50 + 318,50) */
const teilbetrag = (cent: number) =>
  cent % 100 === 0 ? formatiereEuroRund(cent) : formatiereEuro(cent);

function Betrag({ ergebnis }: { ergebnis: EligibilityResult }) {
  const { t } = useTranslation();

  // Zuerst die Betragsart (SPEC.md 6.5.4), erst danach ein Betrag.
  if (ergebnis.betragsart === 'keineGeldleistung') return null;

  // Der halbe Mindestbetrag mit Zuschlag ist 187,50 Euro; die anderen Systeme zeigen volle Euro
  const zeige = ergebnis.system === 'elterngeld' ? teilbetrag : formatiereEuroRund;

  // Ein Betrag neben "nicht pruefbar" ist ein Widerspruch, den der Nutzer
  // zugunsten des Betrags aufloest (SPEC.md 6.5.3).
  if (ergebnis.eligible === 'nicht_pruefbar') return null;

  if (ergebnis.betragSpanne) {
    return (
      <p className="betrag text-3xl">
        {zeige(ergebnis.betragSpanne.vonCent)} – {zeige(ergebnis.betragSpanne.bisCent)}{' '}
        <span className="text-base font-normal">{t('report.monatlich')}</span>
      </p>
    );
  }

  if (ergebnis.geschaetzterBetragCent === undefined) return null;

  return (
    <p className="betrag text-3xl">
      {zeige(ergebnis.geschaetzterBetragCent)}{' '}
      <span className="text-base font-normal">{t('report.monatlich')}</span>
      {ergebnis.betragAufteilung && ergebnis.geschaetzterBetragCent > 0 && (
        <span className="block text-base font-normal">
          {/* Schulen bekommen einen reinen Zuschuss */}
          {ergebnis.betragAufteilung.darlehenCent === 0
            ? t('report.nurZuschuss')
            : t('report.aufteilung', {
                zuschuss: teilbetrag(ergebnis.betragAufteilung.zuschussCent),
                darlehen: teilbetrag(ergebnis.betragAufteilung.darlehenCent),
              })}
        </span>
      )}
    </p>
  );
}

/**
 * SPEC.md 6.5.3 — jeder Status hat einen festen Handlungsempfehlungs-Slot. Bei
 * `nachrangig` gibt es KEINEN eigenen Antragsweg: Dort stuende sonst eine
 * Antragsanleitung fuer genau die Leistung, die gerade ausgeschlossen wurde.
 * `nicht_pruefbar` nennt nur, wo man es klaeren kann (6.5.6).
 */
function NaechsteSchritte({
  ergebnis,
  bundesland,
}: {
  ergebnis: EligibilityResult;
  bundesland: string | undefined;
}) {
  const { t } = useTranslation();
  if (ergebnis.eligible === 'nachrangig' || ergebnis.eligible === 'nein') return null;

  const { online, stelle } = findeAntragswege(ergebnis.system, bundesland);
  const leistung = t(`systeme.${ergebnis.system}`);

  if (ergebnis.eligible === 'nicht_pruefbar') {
    return (
      <div className="naechster-schritt">
        <span className="titel">{t('report.klaeren')}</span>
        <AntragsLink weg={stelle} leistung={leistung} />
      </div>
    );
  }

  return (
    <div className="naechster-schritt">
      <span className="titel">{t('report.naechsterSchritt')}</span>
      <p>{ergebnis.naechsteSchritte.beschreibung}</p>
      {ergebnis.naechsteSchritte.benoetigteUnterlagen.length > 0 && (
        <>
          <span className="titel">{t('report.unterlagen')}</span>
          <ul className="list-disc pl-5">
            {ergebnis.naechsteSchritte.benoetigteUnterlagen.map((unterlage) => (
              <li key={unterlage}>{unterlage}</li>
            ))}
          </ul>
        </>
      )}
      <p>
        <span className="titel">{t('report.zustaendig')}</span>{' '}
        {ergebnis.naechsteSchritte.zustaendigeStelle}
      </p>
      {online && <AntragsLink weg={online} leistung={leistung} klasse="btn btn-sekundaer" />}
      <AntragsLink weg={stelle} leistung={leistung} />
    </div>
  );
}

/**
 * Auf Papier ist ein Link wertlos; dort steht stattdessen die Adresse
 * ausgeschrieben (SPEC.md 6.5.6).
 */
function AntragsLink({
  weg,
  leistung,
  klasse = 'bedienbar inline-flex items-center underline',
}: {
  weg: Antragsweg;
  leistung: string;
  klasse?: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      <a
        href={weg.url}
        target="_blank"
        rel="noreferrer"
        className={`nur-bildschirm self-start ${klasse}`}
      >
        {t(weg.label)} <span className="nur-vorlesen">{t('report.wege.zusatz', { leistung })}</span>
      </a>
      <p className="nur-druck wrap-anywhere">
        {t(weg.label)}: {weg.url}
      </p>
      {weg.hinweis && <p className="text-md">{t(weg.hinweis)}</p>}
    </>
  );
}
