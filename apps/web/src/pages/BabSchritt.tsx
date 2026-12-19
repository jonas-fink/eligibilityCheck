import { useTranslation } from 'react-i18next';
import { bafoegEinkommensjahr } from '@eligibilitycheck/shared';
import { Frage } from '../components/Frage.js';
import type { BabFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';
import { BAB_OPTIONEN, babFragen, babPerson, babPersonen, babWert } from '../schemas/bab-fragen.js';

/**
 * Der Wizard-Schritt zur Berufsausbildungsbeihilfe: erscheint nur, wenn sie ausgewaehlt ist. Welche
 * Frage wann kommt, entscheidet `babFragen`; hier steht nur die Darstellung.
 */
export function BabSchritt({
  eingaben,
  stichtag,
  systeme,
  fehler,
  setze,
  titel,
}: {
  eingaben: WizardEingaben;
  stichtag: string;
  systeme: readonly string[];
  fehler: (feld: BabFeld) => string | undefined;
  setze: (feld: BabFeld, wert: string) => void;
  titel: (person: PersonEingaben) => string;
}) {
  const { t } = useTranslation();
  const person = babPerson(eingaben, stichtag);
  const fragen = babFragen(eingaben, stichtag, systeme);
  const jahr = bafoegEinkommensjahr(babWert(eingaben, stichtag, systeme)('beginn'), stichtag);
  const art = babWert(eingaben, stichtag, systeme)('art');

  return (
    <>
      {person && person.rolle !== 'ich' && (
        <p className="hinweis hinweis-erklaerung">
          {t('wizard.bab.fuerWen', { wer: titel(person) })}
        </p>
      )}
      {fragen.map((feld) => {
        // "eltern1Einkuenfte" -> Frage "Einkuenfte" fuer "eltern1"; die Texte teilt der Schritt mit
        // dem BAföG
        const [, wer, frage] = /^(ehegatte|eltern1|eltern2)(.+)$/.exec(feld) ?? [];
        return (
          <Frage
            key={feld}
            system={wer ? 'bafoeg' : 'bab'}
            schluessel={frage ?? feld}
            texte={{ jahr, wer: wer ? t(`wizard.bafoeg.wer.${wer}`) : '' }}
            optionen={
              feld === 'person'
                ? babPersonen(eingaben, stichtag).map((p) => ({ wert: p.id, text: titel(p) }))
                : BAB_OPTIONEN[feld]
            }
            typ={
              feld === 'beginn'
                ? 'date'
                : wer || ['fahrkosten', 'heimfahrt', 'nebenjob'].includes(feld)
                  ? 'euro'
                  : 'ganzzahl'
            }
            wert={eingaben.bab[feld]}
            onChange={(wert) => setze(feld, wert)}
            fehler={fehler(feld)}
          />
        );
      })}
      {art === 'berufsvorbereitung' && (
        <p className="hinweis hinweis-erklaerung">{t('wizard.bab.berufsvorbereitung')}</p>
      )}
      {art === 'schulisch' && (
        <p className="hinweis hinweis-erklaerung">{t('wizard.bab.schulisch')}</p>
      )}
    </>
  );
}
