import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fordereResetAn, meldeAn, registriere } from '../api/konto.js';
import { useFormular } from '../hooks/use-formular.js';
import { Feld } from './Feld.js';

export interface Zugang {
  email: string;
  passwort: string;
}

/** Meldung, die zu keinem Feld gehoert; wird vorgelesen, sobald sie erscheint. */
export function Fehlermeldung({ text }: { text: string | undefined }) {
  return text ? (
    <p role="alert" className="hinweis hinweis-fehler">
      {text}
    </p>
  ) : null;
}

/** Passwortfeld mit „Anzeigen“. `neu` nennt die Regel und laesst Passwortmanager eines vorschlagen. */
export function PasswortFeld({
  label,
  wert,
  onChange,
  fehler,
  neu = false,
}: {
  label: string;
  wert: string;
  onChange: (wert: string) => void;
  fehler: string | undefined;
  neu?: boolean;
}) {
  const { t } = useTranslation();
  const [sichtbar, setSichtbar] = useState(false);
  return (
    <Feld
      label={label}
      wert={wert}
      onChange={onChange}
      fehler={fehler}
      typ={sichtbar ? 'text' : 'password'}
      autoComplete={neu ? 'new-password' : 'current-password'}
      {...(neu ? { hinweis: t('konto.passwortRegel') } : {})}
      einheit={
        <button
          type="button"
          aria-pressed={sichtbar}
          onClick={() => setSichtbar(!sichtbar)}
          className="bedienbar cursor-pointer text-md font-bold text-[var(--color-brand)]"
        >
          {t('konto.passwortAnzeigen')}
        </button>
      }
    />
  );
}

/** Anmelden oder Konto anlegen. Die Pruefung der Eingaben macht die API. */
export function KontoFormular({
  neu,
  onFertig,
  onWechsel,
  onVergessen,
}: {
  neu: boolean;
  onFertig: (zugang: Zugang) => void;
  /** Ohne ihn gibt es nur die Anmeldung („Meine Prüfungen“) */
  onWechsel?: () => void;
  onVergessen: () => void;
}) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [angemeldetBleiben, setAngemeldetBleiben] = useState(false);
  const { formular, fehler, meldung } = useFormular(['email', 'passwort'], async () => {
    if (neu) await registriere({ email, passwort });
    else await meldeAn({ email, passwort, angemeldetBleiben });
    onFertig({ email, passwort });
  });

  return (
    <form {...formular} className="flex flex-col gap-5">
      {neu && <p>{t('konto.anlegenText')}</p>}
      <Feld
        label={t('konto.email')}
        wert={email}
        onChange={setEmail}
        fehler={fehler.email}
        typ="email"
        autoComplete="username"
      />
      <PasswortFeld
        label={t('konto.passwort')}
        wert={passwort}
        onChange={setPasswort}
        fehler={fehler.passwort}
        neu={neu}
      />
      {!neu && (
        <label className="bedienbar flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={angemeldetBleiben}
            onChange={(event) => setAngemeldetBleiben(event.target.checked)}
            className="size-6 shrink-0 accent-[var(--color-brand)]"
          />
          {t('konto.bleiben')}
        </label>
      )}
      <Fehlermeldung text={meldung} />
      <button type="submit" className="btn btn-primaer self-start max-sm:w-full">
        {t(neu ? 'konto.anlegen' : 'konto.anmelden')}
      </button>
      <div className="-mt-2 flex flex-wrap gap-x-6">
        {onWechsel && (
          <button type="button" className="textknopf" onClick={onWechsel}>
            {t(neu ? 'konto.schonEins' : 'konto.neuesAnlegen')}
          </button>
        )}
        {!neu && (
          <button type="button" className="textknopf" onClick={onVergessen}>
            {t('konto.vergessen')}
          </button>
        )}
      </div>
    </form>
  );
}

/** Link fuer ein neues Passwort. Die Antwort ist immer dieselbe, ob es das Konto gibt oder nicht. */
export function VergessenFormular({ onZurueck }: { onZurueck?: () => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [verschickt, setVerschickt] = useState(false);
  const { formular, fehler, meldung } = useFormular(['email'], async () => {
    setVerschickt(false);
    await fordereResetAn(email);
    setVerschickt(true);
  });

  return (
    <form {...formular} className="flex flex-col gap-5">
      <p>{t('konto.vergessenText')}</p>
      <Feld
        label={t('konto.email')}
        wert={email}
        onChange={setEmail}
        fehler={fehler.email}
        typ="email"
        autoComplete="username"
      />
      <Fehlermeldung text={meldung} />
      <div role="status" className="empty:-mb-5">
        {verschickt && (
          <p className="hinweis hinweis-erklaerung">{t('konto.vergessenVerschickt')}</p>
        )}
      </div>
      <button type="submit" className="btn btn-primaer self-start max-sm:w-full">
        {t('konto.linkSchicken')}
      </button>
      {onZurueck && (
        <button type="button" className="textknopf self-start" onClick={onZurueck}>
          {t('konto.zurueckZumAnmelden')}
        </button>
      )}
    </form>
  );
}
