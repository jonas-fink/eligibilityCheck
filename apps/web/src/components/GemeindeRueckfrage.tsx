import { useTranslation } from 'react-i18next';
import type { Gemeinde } from '@eligibilitycheck/shared';
import { Auswahl } from './Auswahl.js';

/**
 * Die Rückfrage nach der Gemeinde, wenn eine Postleitzahl mehrere trifft —
 * im Wizard wegen der Mietstufe (wohngeld.md 4.4), auf der Ergebniskarte wegen
 * der zuständigen Stelle (architektur.md 8.4). Geraten wird nie.
 *
 * `hinweis` sagt, warum wir fragen — nie eine Aufforderung (design-system.md 5).
 */
export function GemeindeRueckfrage({
  gemeinden,
  gewaehlt,
  waehle,
  hinweis,
}: {
  gemeinden: readonly Gemeinde[];
  gewaehlt: string;
  waehle: (ags: string) => void;
  hinweis: string;
}) {
  const { t } = useTranslation();

  if (gemeinden.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      <p className="hinweis hinweis-erklaerung">{hinweis}</p>
      <Auswahl
        label={t('wizard.felder.gemeinde')}
        wert={gewaehlt}
        onChange={waehle}
        optionen={gemeinden.map((gemeinde) => ({
          wert: gemeinde.ags,
          text: gemeinde.kreis ? `${gemeinde.name} (${gemeinde.kreis})` : gemeinde.name,
        }))}
      />
    </div>
  );
}
