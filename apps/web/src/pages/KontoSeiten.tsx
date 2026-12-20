import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { bestaetigeEmail, setzePasswort } from '../api/konto.js';
import { Fehlermeldung, PasswortFeld, VergessenFormular } from '../components/KontoFormulare.js';
import { useFormular } from '../hooks/use-formular.js';

/**
 * Die Seiten hinter den Links in unseren Mails. Das Token steht hinter `#`, damit
 * es in keinem Server-Log landet (docs/architektur.md 9).
 */
const useToken = () => useLocation().hash.slice(1);

/**
 * Verlangt das Passwort: Sonst bestaetigte ein Klick auch ein Konto, das jemand
 * anderes mit dieser Adresse angelegt hat (docs/architektur.md 9). Passt es nicht,
 * hilft ein neues Passwort — das bestaetigt die Adresse gleich mit.
 */
export function EmailBestaetigen() {
  const { t } = useTranslation();
  const token = useToken();
  const [passwort, setPasswort] = useState('');
  const [fertig, setFertig] = useState(false);
  const { formular, fehler, meldung } = useFormular(['passwort'], async () => {
    await bestaetigeEmail(token, passwort);
    setFertig(true);
  });
  return (
    <Seite titel={t('kontoSeiten.bestaetigen.titel')}>
      <div role="status" className="empty:-mb-6">
        {fertig && (
          <p className="hinweis hinweis-erklaerung">{t('kontoSeiten.bestaetigen.fertig')}</p>
        )}
      </div>
      {!fertig && (
        <form {...formular} className="flex flex-col gap-5">
          <p>{t('kontoSeiten.bestaetigen.text')}</p>
          <PasswortFeld
            label={t('konto.passwort')}
            wert={passwort}
            onChange={setPasswort}
            fehler={fehler.passwort}
          />
          <Fehlermeldung text={meldung} />
          <button type="submit" className="btn btn-primaer self-start">
            {t('kontoSeiten.bestaetigen.knopf')}
          </button>
          <Link to="/konto/passwort-vergessen" className="textknopf self-start">
            {t('konto.vergessen')}
          </Link>
        </form>
      )}
    </Seite>
  );
}

export function PasswortVergessen() {
  const { t } = useTranslation();
  return (
    <Seite titel={t('konto.vergessenTitel')}>
      <VergessenFormular />
    </Seite>
  );
}

export function PasswortZuruecksetzen() {
  const { t } = useTranslation();
  const token = useToken();
  const [passwort, setWert] = useState('');
  const [fertig, setFertig] = useState(false);
  const { formular, fehler, meldung } = useFormular(['passwort'], async () => {
    await setzePasswort(token, passwort);
    setFertig(true);
  });
  return (
    <Seite titel={t('konto.vergessenTitel')}>
      <div role="status" className="empty:-mb-6">
        {fertig && (
          <p className="hinweis hinweis-erklaerung">{t('kontoSeiten.zuruecksetzen.fertig')}</p>
        )}
      </div>
      {fertig ? (
        <Link to="/pruefungen" className="btn btn-primaer self-start">
          {t('konto.anmelden')}
        </Link>
      ) : (
        <form {...formular} className="flex flex-col gap-5">
          <PasswortFeld
            label={t('kontoSeiten.zuruecksetzen.feld')}
            wert={passwort}
            onChange={setWert}
            fehler={fehler.passwort}
            neu
          />
          <Fehlermeldung text={meldung} />
          {meldung && (
            <Link to="/konto/passwort-vergessen" className="textknopf self-start">
              {t('kontoSeiten.zuruecksetzen.neuerLink')}
            </Link>
          )}
          <button type="submit" className="btn btn-primaer self-start">
            {t('kontoSeiten.zuruecksetzen.knopf')}
          </button>
        </form>
      )}
    </Seite>
  );
}

function Seite({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{titel}</h1>
      {children}
    </div>
  );
}
