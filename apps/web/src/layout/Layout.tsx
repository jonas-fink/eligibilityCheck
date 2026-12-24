import { useContext, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DesignSchalter } from '../components/DesignSchalter.js';
import { Logo } from '../components/Logo.js';
import { KontenContext } from '../context/konten-context.js';

/**
 * Rahmen jeder Seite. Der Skip-Link steht als erstes fokussierbares Element —
 * Tastaturbedienbarkeit ist Teil der Definition of Done (konventionen.md 7).
 *
 * Die Fusszeile verlinkt `/datenquellen` auf jeder Seite: Das ist Pflicht, nicht
 * Kuer — die Postleitzahl- und Gemeindedaten stehen unter der ODbL 1.0, die eine
 * Namensnennung verlangt, wo die Daten oeffentlich genutzt werden (SPEC.md 5.2).
 *
 * `children` statt `<Outlet />` nur fuer die Fehlerseite: Das errorElement des
 * Routers ersetzt den Inhalt, und auch dann soll die Seite ihren Rahmen behalten.
 */
export function Layout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const konten = useContext(KontenContext);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#inhalt" className="nur-vorlesen nur-bildschirm focus:not-sr-only">
        {t('app.zumInhalt')}
      </a>

      <header className="nur-bildschirm flex items-center justify-between gap-3 border-b border-[var(--color-line)] px-5 py-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight"
        >
          <Logo />
          <span>{t('app.titel')}</span>
        </Link>
        {konten && (
          <Link
            to="/pruefungen"
            className="btn btn-neutral shrink-0 px-4 text-md whitespace-nowrap"
          >
            {t('pruefungen.ueberschrift')}
          </Link>
        )}
      </header>

      <main id="inhalt" className="mx-auto w-full max-w-2xl grow px-5 py-8">
        {/* Die Fehlerseite des Routers bekommt den Rahmen per children */}
        {children ?? <Outlet />}
      </main>

      <footer className="nur-bildschirm border-t border-[var(--color-line)] px-5 py-6 text-md text-[var(--color-ink-soft)]">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/datenquellen" className="underline">
            {t('fusszeile.datenquellen')}
          </Link>
          <span>{t('fusszeile.hinweis')}</span>
          <DesignSchalter />
        </div>
      </footer>
    </div>
  );
}
