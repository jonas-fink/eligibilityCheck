import { useTranslation } from 'react-i18next';
import { bafoegEinkommensjahr } from '@eligibilitycheck/shared';
import { Auswahl } from '../components/Auswahl.js';
import { Feld } from '../components/Feld.js';
import type { BafoegFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';
import {
  BAFOEG_OPTIONEN,
  bafoegFragen,
  bafoegPerson,
  bafoegPersonen,
} from '../schemas/bafoeg-fragen.js';

/**
 * Der Wizard-Schritt zum BAföG: erscheint nur, wenn BAföG ausgewaehlt ist. Welche Frage wann
 * kommt, entscheidet `bafoegFragen`; hier steht nur die Darstellung.
 */
export function BafoegSchritt({
  eingaben,
  stichtag,
  fehler,
  setze,
  titel,
}: {
  eingaben: WizardEingaben;
  stichtag: string;
  fehler: (feld: BafoegFeld) => string | undefined;
  setze: (feld: BafoegFeld, wert: string) => void;
  titel: (person: PersonEingaben) => string;
}) {
  const { t, i18n } = useTranslation();
  const person = bafoegPerson(eingaben, stichtag);
  const fragen = bafoegFragen(eingaben, stichtag);
  const jahr = bafoegEinkommensjahr(eingaben.bafoeg.beginn, stichtag);
  const fragtEinkommen = fragen.some((feld) => feld.endsWith('Einkuenfte'));

  return (
    <>
      {person && person.rolle !== 'ich' && (
        <p className="hinweis hinweis-erklaerung">
          {t('wizard.bafoeg.fuerWen', { wer: titel(person) })}
        </p>
      )}
      <p className="hinweis hinweis-erklaerung">{t('wizard.bafoeg.schonBafoeg')}</p>
      {fragen.map((feld) => {
        // "eltern1Einkuenfte" -> Frage "Einkuenfte" fuer "eltern1"
        const [, wer, frage] = /^(ehegatte|eltern1|eltern2)(.+)$/.exec(feld) ?? [];
        const schluessel = frage ?? feld;
        const label = t(`wizard.bafoeg.frage.${schluessel}`, {
          jahr,
          wer: wer ? t(`wizard.bafoeg.wer.${wer}`) : '',
        });
        const hinweis = i18n.exists(`wizard.bafoeg.hinweis.${schluessel}`)
          ? { hinweis: t(`wizard.bafoeg.hinweis.${schluessel}`, { jahr }) }
          : {};
        const gemeinsam = {
          label,
          ...hinweis,
          wert: eingaben.bafoeg[feld],
          onChange: (wert: string) => setze(feld, wert),
          fehler: fehler(feld),
        };
        const optionen =
          feld === 'person'
            ? bafoegPersonen(eingaben, stichtag).map((p) => ({ wert: p.id, text: titel(p) }))
            : BAFOEG_OPTIONEN[feld]?.map((wert) => ({
                wert,
                text: t(
                  [`wizard.bafoeg.antwort.${schluessel}.${wert}`, `wizard.bafoeg.antwort.${wert}`],
                  { jahr },
                ),
              }));
        if (optionen) return <Auswahl key={feld} {...gemeinsam} optionen={optionen} />;
        if (feld === 'beginn') return <Feld key={feld} {...gemeinsam} typ="date" />;
        return (
          <Feld
            key={feld}
            {...gemeinsam}
            {...(wer
              ? { einheit: t('wizard.felder.euro'), inputMode: 'decimal' }
              : { inputMode: 'numeric' })}
          />
        );
      })}
      {fragtEinkommen && (
        <p className="hinweis hinweis-erklaerung">{t('wizard.bafoeg.gemeinsamerBescheid')}</p>
      )}
    </>
  );
}
