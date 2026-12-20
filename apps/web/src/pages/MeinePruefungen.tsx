import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { HaushaltUebersicht } from '@eligibilitycheck/shared';
import {
  istAbgemeldet,
  ladeHaushalte,
  loescheHaushalt,
  loescheKonto,
  meldeAb,
  oeffneHaushalt,
} from '../api/konto.js';
import { Dialog } from '../components/Dialog.js';
import {
  Fehlermeldung,
  KontoFormular,
  PasswortFeld,
  VergessenFormular,
} from '../components/KontoFormulare.js';
import { ergaenze } from '../context/wizard-context.js';
import { useFormular, useMeldung } from '../hooks/use-formular.js';
import { useWizard } from '../hooks/use-wizard.js';
import { istVollstaendig } from '../schemas/wizard-schritte.js';

type Zustand = 'laedt' | 'abgemeldet' | 'vergessen' | 'fehler' | HaushaltUebersicht[];

/** „Meine Prüfungen“ (SPEC.md 7): gespeicherte Haushalte und das Konto. */
export function MeinePruefungen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const meldungFuer = useMeldung();
  const { gespeichert, setzeGespeichert, oeffne, leere } = useWizard();
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  const [zustand, setZustand] = useState<Zustand>('laedt');
  const [hinweis, setHinweis] = useState<string>();
  const [fehler, setFehler] = useState<string>();
  const [loesche, setLoesche] = useState<HaushaltUebersicht | 'konto'>();

  const zeigeFehler = useCallback(
    (grund: unknown) => {
      if (istAbgemeldet(grund)) return setZustand('abgemeldet');
      setFehler(meldungFuer(grund));
    },
    [meldungFuer],
  );

  const lade = useCallback(() => {
    setFehler(undefined);
    ladeHaushalte().then(setZustand, (grund: unknown) => {
      setZustand('fehler');
      zeigeFehler(grund);
    });
  }, [zeigeFehler]);
  // Nur beim Betreten der Seite
  useEffect(lade, []);

  async function oeffneIhn(id: string) {
    setFehler(undefined);
    try {
      const haushalt = await oeffneHaushalt(id);
      const eingaben = ergaenze(haushalt.eingaben);
      oeffne(haushalt, eingaben);
      // Fragt der Wizard inzwischen mehr als beim Speichern, erst dorthin
      const bereit = istVollstaendig(eingaben, haushalt.interessierendeSysteme);
      void navigate(bereit ? '/ergebnis' : '/pruefung');
    } catch (grund) {
      zeigeFehler(grund);
    }
  }

  async function meldeMichAb() {
    try {
      await meldeAb();
      // Auf einem geteilten Geraet soll nichts Geoeffnetes zurueckbleiben
      leere();
      void navigate('/');
    } catch (grund) {
      zeigeFehler(grund);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 ref={ueberschrift} tabIndex={-1} className="text-3xl outline-none">
        {t('pruefungen.ueberschrift')}
      </h1>
      <div role="status" className="empty:-mb-6">
        {zustand === 'laedt' && <p>{t('pruefungen.laedt')}</p>}
        {hinweis && <p className="hinweis hinweis-erklaerung">{hinweis}</p>}
      </div>
      <Fehlermeldung text={fehler} />

      {zustand === 'fehler' && (
        <button type="button" className="btn btn-primaer self-start" onClick={lade}>
          {t('report.nochmalVersuchen')}
        </button>
      )}

      {zustand === 'abgemeldet' && (
        <>
          <p>{t('pruefungen.anmelden')}</p>
          <KontoFormular
            neu={false}
            onFertig={() => {
              setHinweis(undefined);
              setZustand('laedt');
              ueberschrift.current?.focus();
              lade();
            }}
            onVergessen={() => setZustand('vergessen')}
          />
        </>
      )}
      {zustand === 'vergessen' && <VergessenFormular onZurueck={() => setZustand('abgemeldet')} />}

      {Array.isArray(zustand) && (
        <>
          {zustand.length === 0 ? (
            <div className="karte flex flex-col gap-3">
              <h2 className="text-xl">{t('pruefungen.leer.titel')}</h2>
              <p>{t('pruefungen.leer.text')}</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-5">
              {zustand.map((haushalt) => (
                <li key={haushalt.id} className="karte flex flex-col gap-3">
                  <h2 className="text-xl break-words">{haushalt.name}</h2>
                  <p className="text-md text-[var(--color-ink-soft)]">
                    {t('pruefungen.gespeichertAm', { datum: langesDatum(haushalt.geaendertAm) })}
                  </p>
                  {haushalt.rechtsstandVeraltet && (
                    <p className="hinweis hinweis-rueckfrage">{t('pruefungen.veraltet')}</p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      className="btn btn-sekundaer"
                      aria-label={t('pruefungen.oeffnenName', { name: haushalt.name })}
                      onClick={() => void oeffneIhn(haushalt.id)}
                    >
                      {t('pruefungen.oeffnen')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-neutral"
                      aria-label={t('pruefungen.loeschenName', { name: haushalt.name })}
                      onClick={() => setLoesche(haushalt)}
                    >
                      {t('pruefungen.loeschen')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/pruefung" className="btn btn-primaer self-start" onClick={leere}>
            {t('pruefungen.neu')}
          </Link>

          <section className="mt-4 flex flex-col gap-4 border-t border-[var(--color-line)] pt-8">
            <h2 className="text-xl">{t('pruefungen.konto.titel')}</h2>
            <p className="text-md text-[var(--color-ink-soft)]">{t('pruefungen.konto.frist')}</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-neutral" onClick={() => void meldeMichAb()}>
                {t('pruefungen.konto.abmelden')}
              </button>
              <button type="button" className="btn btn-neutral" onClick={() => setLoesche('konto')}>
                {t('pruefungen.konto.loeschen')}
              </button>
            </div>
          </section>
        </>
      )}

      <Dialog
        offen={loesche !== undefined}
        titel={t(loesche === 'konto' ? 'pruefungen.konto.frage' : 'pruefungen.frage')}
        onSchliessen={() => setLoesche(undefined)}
      >
        {loesche && (
          <LoeschFormular
            was={loesche}
            onBehalten={() => setLoesche(undefined)}
            onAbgemeldet={() => {
              setLoesche(undefined);
              setZustand('abgemeldet');
            }}
            onGeloescht={() => {
              setLoesche(undefined);
              if (loesche === 'konto') {
                leere();
                setHinweis(t('pruefungen.konto.geloescht'));
                setZustand('abgemeldet');
              } else {
                if (gespeichert?.id === loesche.id) setzeGespeichert(undefined);
                setHinweis(t('pruefungen.geloescht', { name: loesche.name }));
                setZustand((alt) =>
                  Array.isArray(alt) ? alt.filter((h) => h.id !== loesche.id) : alt,
                );
              }
              // Die Schaltflaeche, auf der der Fokus stand, ist weg
              setTimeout(() => ueberschrift.current?.focus());
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function LoeschFormular({
  was,
  onBehalten,
  onAbgemeldet,
  onGeloescht,
}: {
  was: HaushaltUebersicht | 'konto';
  onBehalten: () => void;
  onAbgemeldet: () => void;
  onGeloescht: () => void;
}) {
  const { t } = useTranslation();
  const [passwort, setPasswort] = useState('');
  const { formular, fehler, meldung } = useFormular(['passwort'], async () => {
    try {
      await (was === 'konto' ? loescheKonto(passwort) : loescheHaushalt(was.id));
    } catch (grund) {
      if (!istAbgemeldet(grund)) throw grund;
      return onAbgemeldet();
    }
    onGeloescht();
  });

  return (
    <form {...formular} className="flex flex-col gap-5">
      <p>
        {was === 'konto'
          ? t('pruefungen.konto.frageText')
          : t('pruefungen.frageText', { name: was.name })}
      </p>
      {was === 'konto' && (
        <PasswortFeld
          label={t('pruefungen.konto.passwort')}
          wert={passwort}
          onChange={setPasswort}
          fehler={fehler.passwort}
        />
      )}
      <Fehlermeldung text={meldung} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primaer">
          {t(was === 'konto' ? 'pruefungen.konto.loeschen' : 'pruefungen.endgueltig')}
        </button>
        <button type="button" className="btn btn-neutral" onClick={onBehalten}>
          {t('pruefungen.behalten')}
        </button>
      </div>
    </form>
  );
}

export const langesDatum = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
