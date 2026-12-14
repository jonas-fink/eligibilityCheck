import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DesignSchalter } from '../components/DesignSchalter.js';

/**
 * Rahmen jeder Seite. Der Skip-Link steht als erstes fokussierbares Element —
 * Tastaturbedienbarkeit ist Teil der Definition of Done (konventionen.md 7).
 *
 * Die Fusszeile verlinkt `/datenquellen` auf jeder Seite: Das ist Pflicht, nicht
 * Kuer — die Postleitzahl- und Gemeindedaten stehen unter der ODbL 1.0, die eine
 * Namensnennung verlangt, wo die Daten oeffentlich genutzt werden (SPEC.md 5.2).
 */
export function Layout() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#inhalt" className="nur-vorlesen nur-bildschirm focus:not-sr-only">
        {t('app.zumInhalt')}
      </a>

      <header className="nur-bildschirm flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-5 py-3">
        <Link to="/" className="font-display text-lg font-bold">
          {t('app.titel')}
        </Link>
        <DesignSchalter />
      </header>

      <main id="inhalt" className="mx-auto w-full max-w-2xl grow px-5 py-8">
        <Outlet />
      </main>

      <footer className="nur-bildschirm border-t border-[var(--color-line)] px-5 py-6 text-md text-[var(--color-ink-soft)]">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/datenquellen" className="underline">
            {t('fusszeile.datenquellen')}
          </Link>
          <span>{t('fusszeile.hinweis')}</span>
        </div>
      </footer>
    </div>
  );
}
