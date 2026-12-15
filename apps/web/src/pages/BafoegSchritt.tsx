import { useTranslation } from 'react-i18next';
import { bafoegEinkommensjahr } from '@eligibilitycheck/shared';
import { Frage } from '../components/Frage.js';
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
  const { t } = useTranslation();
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
        return (
          <Frage
            key={feld}
            system="bafoeg"
            schluessel={frage ?? feld}
            texte={{ jahr, wer: wer ? t(`wizard.bafoeg.wer.${wer}`) : '' }}
            optionen={
              feld === 'person'
                ? bafoegPersonen(eingaben, stichtag).map((p) => ({ wert: p.id, text: titel(p) }))
                : BAFOEG_OPTIONEN[feld]
            }
            typ={feld === 'beginn' ? 'date' : wer ? 'euro' : 'ganzzahl'}
            wert={eingaben.bafoeg[feld]}
            onChange={(wert) => setze(feld, wert)}
            fehler={fehler(feld)}
          />
        );
      })}
      {fragtEinkommen && (
        <p className="hinweis hinweis-erklaerung">{t('wizard.bafoeg.gemeinsamerBescheid')}</p>
      )}
    </>
  );
}
