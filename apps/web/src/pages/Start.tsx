import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

export function Start() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{t('start.ueberschrift')}</h1>
      <p>{t('start.einleitung')}</p>

      {/* architektur.md 6.1 — wir sagen es in einem Satz, statt es zu verschweigen */}
      <p className="hinweis hinweis-erklaerung">{t('start.datenschutz')}</p>

      <Link to="/pruefung" className="btn btn-primaer self-start">
        {t('start.starten')}
      </Link>
    </div>
  );
}
