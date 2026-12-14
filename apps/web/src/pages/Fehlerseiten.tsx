import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

/**
 * Die Fehlerseiten (docs/design-system.md 8). Zwei Regeln aus 1 und 5:
 * Der Fehler liegt nie beim Nutzer, und ein Fehlertext sagt, was passiert ist
 * und was jetzt geht — ohne Entschuldigung, ohne technische Details. Die
 * Fehlermeldung selbst wird nie angezeigt: Sie kann Angaben enthalten.
 */

/** Unbekannte Adresse — Catch-all-Route innerhalb des Layouts. */
export function NichtGefunden() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6 pt-4 sm:pt-10">
      <h1 className="max-w-[16ch] text-4xl">{t('fehlerseite.nichtGefunden.ueberschrift')}</h1>
      <p className="max-w-[46ch] text-lg">{t('fehlerseite.nichtGefunden.text')}</p>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="btn btn-primaer">
          {t('fehlerseite.zurStartseite')}
        </Link>
        <Link to="/pruefung" className="btn btn-neutral">
          {t('fehlerseite.nichtGefunden.zurPruefung')}
        </Link>
      </div>
    </div>
  );
}

/**
 * Absturz beim Rendern — errorElement der Wurzelroute.
 *
 * "Zur Startseite" ist hier ein echter Link statt <Link>: Ein voller Seitenaufruf
 * setzt den kaputten Zustand zurueck, eine Client-Navigation nicht unbedingt.
 * Kein Versprechen, dass die Angaben noch da sind — stuerzt der Report ab, hat
 * sein Aufraeumen den Speicher bereits geleert (Report.tsx).
 */
export function Fehlerseite() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col gap-6 pt-4 sm:pt-10">
      <h1 className="max-w-[16ch] text-4xl">{t('fehlerseite.absturz.ueberschrift')}</h1>
      <p className="max-w-[46ch] text-lg">{t('fehlerseite.absturz.text')}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primaer" onClick={() => window.location.reload()}>
          {t('fehlerseite.absturz.neuLaden')}
        </button>
        <a href="/" className="btn btn-neutral">
          {t('fehlerseite.zurStartseite')}
        </a>
      </div>
    </div>
  );
}
