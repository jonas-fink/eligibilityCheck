import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

export function Start() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-8 pt-4 sm:pt-10">
      <h1 className="max-w-[14ch] text-4xl sm:text-5xl">{t('start.ueberschrift')}</h1>
      <p className="max-w-[46ch] text-lg">{t('start.einleitung')}</p>

      {/* architektur.md 6.1 — wir sagen es in einem Satz, statt es zu verschweigen */}
      <p className="hinweis hinweis-erklaerung">{t('start.datenschutz')}</p>

      <Link to="/pruefung" className="btn btn-primaer self-start">
        {t('start.starten')}
      </Link>
    </div>
  );
}
