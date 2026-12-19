import { useTranslation } from 'react-i18next';
import { istHttps } from '../antragswege.js';

/**
 * Ein Link auf einen Antragsweg (SPEC.md 6.5.6): ohne Herkunft (`noreferrer`),
 * ohne angehängte Angaben, nur `https`. Auf Papier ist ein Link wertlos; dort
 * steht stattdessen die Adresse ausgeschrieben.
 *
 * `text` ist fertiger Text — bei Treffern aus dem Verzeichnis der Titel der
 * Behörde. React setzt ihn als Text ein, nie als HTML.
 */
export function AntragsLink({
  url,
  text,
  leistung,
  hinweis,
  klasse = 'bedienbar inline-flex items-center underline',
}: {
  url: string;
  text: string;
  leistung: string;
  hinweis?: string | undefined;
  klasse?: string;
}) {
  const { t } = useTranslation();
  if (!istHttps(url)) return null;
  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={`nur-bildschirm self-start ${klasse}`}
      >
        {text} <span className="nur-vorlesen">{t('report.wege.zusatz', { leistung })}</span>
      </a>
      <p className="nur-druck wrap-anywhere">
        {text}: {url}
      </p>
      {hinweis && <p className="text-md">{hinweis}</p>}
    </>
  );
}
