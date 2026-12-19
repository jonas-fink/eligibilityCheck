import { useTranslation } from 'react-i18next';
import { Auswahl } from './Auswahl.js';
import { Feld } from './Feld.js';

/**
 * Eine Frage aus einem Schritt zu einer Leistung (BAföG, BAB, Elterngeld). Die Texte liegen unter
 * `wizard.<system>.frage|hinweis|antwort.<schluessel>`; Hinweis und eigene Antworttexte sind
 * optional.
 */
export function Frage({
  system,
  schluessel,
  texte = {},
  optionen,
  typ = 'ganzzahl',
  ...feld
}: {
  system: 'bafoeg' | 'bab' | 'elterngeld';
  schluessel: string;
  /** Platzhalter in den Texten */
  texte?: Record<string, string | number>;
  /** Auswahlfrage: Werte mit Text in de.json, oder fertige Optionen (Personen) */
  optionen?: readonly (string | { wert: string; text: string })[] | undefined;
  typ?: 'ganzzahl' | 'zahl' | 'euro' | 'date';
  wert: string;
  onChange: (wert: string) => void;
  fehler: string | undefined;
}) {
  const { t, i18n } = useTranslation();
  const basis = `wizard.${system}`;
  const hinweis = `${basis}.hinweis.${schluessel}`;
  const gemeinsam = {
    ...feld,
    label: t(`${basis}.frage.${schluessel}`, texte),
    ...(i18n.exists(hinweis) ? { hinweis: t(hinweis, texte) } : {}),
  };
  if (optionen) {
    return (
      <Auswahl
        {...gemeinsam}
        optionen={optionen.map((option) =>
          typeof option === 'string'
            ? {
                wert: option,
                text: t(
                  [`${basis}.antwort.${schluessel}.${option}`, `${basis}.antwort.${option}`],
                  texte,
                ),
              }
            : option,
        )}
      />
    );
  }
  if (typ === 'date') return <Feld {...gemeinsam} typ="date" />;
  return (
    <Feld
      {...gemeinsam}
      inputMode={typ === 'ganzzahl' ? 'numeric' : 'decimal'}
      {...(typ === 'euro' ? { einheit: t('wizard.felder.euro') } : {})}
    />
  );
}
