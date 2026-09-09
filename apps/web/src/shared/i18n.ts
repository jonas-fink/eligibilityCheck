import i18next, { type i18n as I18nInstanz } from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './locales/de.json';

/**
 * Alle sichtbaren Texte laufen ueber i18next, auch solange es nur Deutsch gibt
 * (docs/konventionen.md 7). Kein hartkodierter Text in JSX — sonst ist die
 * spaetere zweite Sprache ein Umbau statt einer Datei.
 */
export const i18n: I18nInstanz = i18next.createInstance();

void i18n.use(initReactI18next).init({
  lng: 'de',
  fallbackLng: 'de',
  resources: { de: { translation: de } },
  interpolation: { escapeValue: false },
});
