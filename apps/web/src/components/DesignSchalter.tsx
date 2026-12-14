import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const SCHLUESSEL = 'eligibilitycheck.design';

/**
 * Schalter zwischen dunklem (Standard) und hellem Design.
 *
 * Gespeichert wird im localStorage — anders als die Angaben im Wizard, die
 * ausschliesslich im sessionStorage liegen (architektur.md 6.1). Eine
 * Design-Vorliebe ist keine personenbezogene Angabe; sie soll den Tab ueberleben.
 *
 * Ein Umschalter mit festem Namen und `aria-pressed`: Der Screenreader sagt
 * "Helles Design, Umschalter, gedrueckt" statt eines wechselnden Labels.
 */
export function DesignSchalter() {
  const { t } = useTranslation();
  const [hell, setHell] = useState(() => document.documentElement.dataset.theme === 'light');

  function umschalten() {
    const neu = !hell;
    setHell(neu);
    if (neu) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    try {
      if (neu) localStorage.setItem(SCHLUESSEL, 'hell');
      else localStorage.removeItem(SCHLUESSEL);
    } catch {
      // Privater Modus: Das Design gilt dann eben nur fuer diesen Besuch
    }
  }

  return (
    <button
      type="button"
      aria-pressed={hell}
      onClick={umschalten}
      // Gedrueckt = gefuellt: Der Zustand ist auch ohne Screenreader sichtbar
      className={`bedienbar inline-flex items-center gap-2 rounded-full border-2 px-4 text-sm font-bold transition-colors ${
        hell
          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-surface)]'
          : 'border-[var(--color-line-field)] hover:border-[var(--color-ink)]'
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {t('app.hellesDesign')}
    </button>
  );
}
