import { useTranslation } from 'react-i18next';
import { Frage } from '../components/Frage.js';
import type { ElterngeldFeld, PersonEingaben, WizardEingaben } from '../context/wizard-context.js';
import {
  ELTERNGELD_OPTIONEN,
  elterngeldFragen,
  elterngeldKind,
  elterngeldPerson,
  elterngeldPersonen,
} from '../schemas/elterngeld-fragen.js';

const DATUM = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' });
const MONAT = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * Der Wizard-Schritt zum Elterngeld: erscheint nur, wenn Elterngeld ausgewaehlt ist. Welche Frage
 * wann kommt, entscheidet `elterngeldFragen`; hier steht nur die Darstellung.
 */
export function ElterngeldSchritt({
  eingaben,
  stichtag,
  fehler,
  setze,
  titel,
}: {
  eingaben: WizardEingaben;
  stichtag: string;
  fehler: (feld: ElterngeldFeld) => string | undefined;
  setze: (feld: ElterngeldFeld, wert: string) => void;
  titel: (person: PersonEingaben) => string;
}) {
  const { t } = useTranslation();
  const kind = elterngeldKind(eingaben, stichtag);
  if ('ohneFragen' in kind) {
    return (
      <p className="hinweis hinweis-erklaerung">
        {t(`wizard.elterngeld.ohneFragen.${kind.ohneFragen}`)}
      </p>
    );
  }
  const person = elterngeldPerson(eingaben);
  const [jahr = 0, monat = 0] = kind.geburt.split('-').map(Number);
  const texte = {
    jahr: jahr - 1,
    // § 2b Abs. 1 — die zwoelf Kalendermonate vor dem Monat der Geburt
    von: MONAT.format(Date.UTC(jahr - 1, monat - 1)),
    bis: MONAT.format(Date.UTC(jahr, monat - 2)),
  };

  return (
    <>
      <p className="hinweis hinweis-erklaerung">
        {t('wizard.elterngeld.kind', { datum: DATUM.format(new Date(kind.geburt)) })}
      </p>
      {person && person.rolle !== 'ich' && (
        <p className="hinweis hinweis-erklaerung">
          {t('wizard.elterngeld.fuerWen', { wer: titel(person) })}
        </p>
      )}
      {elterngeldFragen(eingaben, stichtag).map((feld) => (
        <Frage
          key={feld}
          system="elterngeld"
          schluessel={feld}
          texte={texte}
          optionen={
            feld === 'person'
              ? elterngeldPersonen(eingaben).map((p) => ({ wert: p.id, text: titel(p) }))
              : ELTERNGELD_OPTIONEN[feld]
          }
          typ={feld === 'wochenstunden' ? 'zahl' : 'euro'}
          wert={eingaben.elterngeld[feld]}
          onChange={(wert) => setze(feld, wert)}
          fehler={fehler(feld)}
        />
      ))}
    </>
  );
}
