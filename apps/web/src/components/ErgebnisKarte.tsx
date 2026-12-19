import { useTranslation } from 'react-i18next';
import { statusRolle, type EligibilityResult } from '@eligibilitycheck/shared';
import { findeAntragswege, istOertlich } from '../antragswege.js';
import type { Wohngemeinde } from '../hooks/use-wohngemeinde.js';
import { formatiereEuro, formatiereEuroRund } from '../utils/geld.js';
import { AntragsLink } from './AntragsLink.js';
import { OertlicheWege } from './OertlicheWege.js';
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
  wohngemeinde = OHNE_GEMEINDE,
  nichtAusgewaehlt = false,
}: {
  ergebnis: EligibilityResult;
  bundesland?: string;
  /** Für den örtlichen Antragsweg; ohne sie zeigt die Karte den allgemeinen Weg. */
  wohngemeinde?: Wohngemeinde;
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

      <NaechsteSchritte ergebnis={ergebnis} bundesland={bundesland} wohngemeinde={wohngemeinde} />

      {/* SPEC.md 6.5.5 — Pflichtbestandteil JEDER Ergebnisanzeige, nicht nur der Seite */}
      <p className="ergebnis-fussnote">{t('report.disclaimer')}</p>
    </article>
  );
}

const OHNE_GEMEINDE: Wohngemeinde = { ags: undefined, laedt: false, rueckfrage: undefined };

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
 * `nicht_pruefbar` nennt nur, wo man es klaeren kann (6.5.6): bei oertlichen
 * Leistungen die Stelle aus PVOG ohne Antragslinks, sonst den allgemeinen Weg.
 */
function NaechsteSchritte({
  ergebnis,
  bundesland,
  wohngemeinde,
}: {
  ergebnis: EligibilityResult;
  bundesland: string | undefined;
  wohngemeinde: Wohngemeinde;
}) {
  const { t } = useTranslation();
  if (ergebnis.eligible === 'nachrangig' || ergebnis.eligible === 'nein') return null;

  const { online, stelle } = findeAntragswege(ergebnis.system, bundesland);
  const leistung = t(`systeme.${ergebnis.system}`);
  const zustaendig = (
    <p>
      <span className="titel">{t('report.zustaendig')}</span>{' '}
      {ergebnis.naechsteSchritte.zustaendigeStelle}
    </p>
  );

  if (ergebnis.eligible === 'nicht_pruefbar') {
    return (
      <div className="naechster-schritt">
        <span className="titel">{t('report.klaeren')}</span>
        {istOertlich(ergebnis.system) ? (
          <OertlicheWege
            system={ergebnis.system}
            wohngemeinde={wohngemeinde}
            leistung={leistung}
            nurStelle
          />
        ) : (
          <AntragsLink url={stelle.url} text={t(stelle.label)} leistung={leistung} />
        )}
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
      {istOertlich(ergebnis.system) ? (
        <OertlicheWege
          system={ergebnis.system}
          wohngemeinde={wohngemeinde}
          leistung={leistung}
          modulStelle={zustaendig}
        />
      ) : (
        <>
          {zustaendig}
          {online && (
            <AntragsLink
              url={online.url}
              text={t(online.label)}
              hinweis={online.hinweis && t(online.hinweis)}
              leistung={leistung}
              klasse="btn btn-sekundaer"
            />
          )}
          <AntragsLink
            url={stelle.url}
            text={t(stelle.label)}
            hinweis={stelle.hinweis && t(stelle.hinweis)}
            leistung={leistung}
          />
        </>
      )}
    </div>
  );
}
