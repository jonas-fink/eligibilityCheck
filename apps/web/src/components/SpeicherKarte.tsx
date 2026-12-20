import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { HaushaltInhalt, HaushaltUebersicht } from '@eligibilitycheck/shared';
import { ApiFehler } from '../api/api-client.js';
import {
  ersetzeHaushalt,
  istAbgemeldet,
  ladeHaushalte,
  meldeAn,
  registriere,
  speichereHaushalt,
} from '../api/konto.js';
import { useFormular, useMeldung } from '../hooks/use-formular.js';
import { useWizard } from '../hooks/use-wizard.js';
import { Dialog } from './Dialog.js';
import { Feld } from './Feld.js';
import { Fehlermeldung, KontoFormular, VergessenFormular, type Zugang } from './KontoFormulare.js';

type Inhalt = Omit<HaushaltInhalt, 'name'>;
type Schritt = 'anlegen' | 'anmelden' | 'mail' | 'vergessen' | 'einwilligung';

/**
 * „Speichern und später weitermachen“ (SPEC.md 7). Alles laeuft im Dialog auf dem
 * Report: Ein Seitenwechsel wuerde loeschen, was gespeichert werden soll.
 */
export function SpeicherKarte({ inhalt }: { inhalt: Inhalt }) {
  const { t } = useTranslation();
  const meldungFuer = useMeldung();
  const { gespeichert, setzeGespeichert } = useWizard();
  const titelId = useId();
  const titel = useRef<HTMLHeadingElement>(null);
  const [schritt, setSchritt] = useState<Schritt>();
  /** Registriert, aber noch nicht bestaetigt: fuer die Anmeldung danach, nur im Arbeitsspeicher */
  const [zugang, setZugang] = useState<Zugang>();
  const [ersetzen, setErsetzen] = useState(false);
  const [fertig, setFertig] = useState(false);
  const [meldung, setMeldung] = useState<string>();

  // Die Schaltflaeche, die den Dialog geoeffnet hat, gibt es jetzt nicht mehr
  useEffect(() => {
    if (fertig) titel.current?.focus();
  }, [fertig]);

  function abgeschlossen(haushalt: HaushaltUebersicht) {
    setzeGespeichert({
      id: haushalt.id,
      name: haushalt.name,
      geaendertAm: haushalt.geaendertAm,
    });
    setSchritt(undefined);
    setFertig(true);
  }

  async function ersetze() {
    if (!gespeichert) return;
    try {
      abgeschlossen(await ersetzeHaushalt(gespeichert.id, { ...inhalt, name: gespeichert.name }));
    } catch (fehler) {
      if (!(fehler instanceof ApiFehler && fehler.status === 404)) throw fehler;
      // Inzwischen geloescht, oder mit einem anderen Konto angemeldet
      setzeGespeichert(undefined);
      setSchritt(undefined);
      setMeldung(t('speichern.gibtEsNichtMehr'));
    }
  }

  async function beginne(soErsetzen: boolean) {
    setMeldung(undefined);
    setErsetzen(soErsetzen);
    // Den Dialog waehrend des Wartens auf die Mail geschlossen: dort weiter
    if (zugang) return setSchritt('mail');
    try {
      if (soErsetzen) return await ersetze();
      await ladeHaushalte();
      setSchritt('einwilligung');
    } catch (fehler) {
      // Wer schon etwas gespeichert hat, hat ein Konto
      if (istAbgemeldet(fehler)) setSchritt(gespeichert ? 'anmelden' : 'anlegen');
      else setMeldung(meldungFuer(fehler));
    }
  }

  async function angemeldet() {
    setZugang(undefined);
    if (!ersetzen) return setSchritt('einwilligung');
    try {
      await ersetze();
    } catch (fehler) {
      setSchritt(undefined);
      setMeldung(meldungFuer(fehler));
    }
  }

  const art = fertig ? 'fertig' : gespeichert ? 'geaendert' : 'neu';
  return (
    <section
      aria-labelledby={titelId}
      className="karte nur-bildschirm flex flex-col gap-4 border-2 border-[var(--color-brand)]"
    >
      <h2 id={titelId} ref={titel} tabIndex={-1} className="text-xl outline-none">
        {t(`speichern.${art}.titel`)}
      </h2>
      <p>{t(`speichern.${art}.text`)}</p>
      <Fehlermeldung text={meldung} />
      <div className="flex flex-wrap gap-3">
        {art === 'fertig' && (
          <Link to="/pruefungen" className="btn btn-sekundaer">
            {t('speichern.zuMeinen')}
          </Link>
        )}
        {art === 'geaendert' && (
          <button type="button" className="btn btn-primaer" onClick={() => void beginne(true)}>
            {t('speichern.ersetzen', { name: gespeichert?.name })}
          </button>
        )}
        {art !== 'fertig' && (
          <button
            type="button"
            className={`btn ${art === 'neu' ? 'btn-primaer' : 'btn-sekundaer'}`}
            onClick={() => void beginne(false)}
          >
            {t(`speichern.${art}.knopf`)}
          </button>
        )}
      </div>

      <Dialog
        offen={schritt !== undefined}
        titel={schritt ? t(`speichern.schritte.${schritt}`) : ''}
        onSchliessen={() => setSchritt(undefined)}
      >
        {(schritt === 'anlegen' || schritt === 'anmelden') && (
          <KontoFormular
            key={schritt}
            neu={schritt === 'anlegen'}
            onWechsel={() => setSchritt(schritt === 'anlegen' ? 'anmelden' : 'anlegen')}
            onVergessen={() => setSchritt('vergessen')}
            onFertig={(eingegeben) => {
              if (schritt === 'anmelden') return void angemeldet();
              setZugang(eingegeben);
              setSchritt('mail');
            }}
          />
        )}
        {schritt === 'vergessen' && <VergessenFormular onZurueck={() => setSchritt('anmelden')} />}
        {schritt === 'mail' && zugang && (
          <MailSchritt
            zugang={zugang}
            onAngemeldet={angemeldet}
            onAndere={(ziel) => {
              setZugang(undefined);
              setSchritt(ziel);
            }}
          />
        )}
        {schritt === 'einwilligung' && (
          <EinwilligungSchritt
            inhalt={inhalt}
            onGespeichert={abgeschlossen}
            onAbgemeldet={() => setSchritt('anmelden')}
          />
        )}
      </Dialog>
    </section>
  );
}

function MailSchritt({
  zugang,
  onAngemeldet,
  onAndere,
}: {
  zugang: Zugang;
  onAngemeldet: () => Promise<void>;
  onAndere: (ziel: 'anlegen' | 'anmelden') => void;
}) {
  const { t } = useTranslation();
  const meldungFuer = useMeldung();
  const [nochmal, setNochmal] = useState<string>();
  const { formular, meldung } = useFormular([], async () => {
    setNochmal(undefined);
    try {
      await meldeAn({ ...zugang, angemeldetBleiben: false });
    } catch (fehler) {
      // Dieselbe Antwort wie bei falschem Passwort; hier ist der Grund fast immer dieser
      if (fehler instanceof ApiFehler && fehler.status === 401)
        return setNochmal(t('speichern.mail.nochNicht'));
      throw fehler;
    }
    await onAngemeldet();
  });

  return (
    <form {...formular} className="flex flex-col gap-5">
      <p>{t('speichern.mail.text', { email: zugang.email.trim() })}</p>
      <p className="hinweis hinweis-rueckfrage">{t('speichern.mail.tabOffen')}</p>
      <Fehlermeldung text={meldung} />
      <p role="status" className={nochmal ? 'font-bold' : 'nur-vorlesen'}>
        {nochmal}
      </p>
      <button type="submit" className="btn btn-primaer self-start max-sm:w-full">
        {t('speichern.mail.bestaetigt')}
      </button>
      <p className="feld-hinweis">{t('speichern.mail.keineMail')}</p>
      <div className="-mt-2 flex flex-wrap gap-x-6">
        <button
          type="button"
          className="textknopf"
          onClick={() => {
            registriere(zugang).then(
              () => setNochmal(t('speichern.mail.verschickt')),
              (fehler: unknown) => setNochmal(meldungFuer(fehler)),
            );
          }}
        >
          {t('speichern.mail.nochmal')}
        </button>
        <button type="button" className="textknopf" onClick={() => onAndere('anmelden')}>
          {t('konto.anmelden')}
        </button>
        <button type="button" className="textknopf" onClick={() => onAndere('anlegen')}>
          {t('speichern.mail.andereAdresse')}
        </button>
      </div>
    </form>
  );
}

function EinwilligungSchritt({
  inhalt,
  onGespeichert,
  onAbgemeldet,
}: {
  inhalt: Inhalt;
  onGespeichert: (haushalt: HaushaltUebersicht) => void;
  onAbgemeldet: () => void;
}) {
  const { t } = useTranslation();
  const fehlerId = useId();
  const [name, setName] = useState(() =>
    t('speichern.namensvorschlag', { datum: new Date().toLocaleDateString('de-DE') }),
  );
  const [ja, setJa] = useState(false);
  const { formular, fehler, meldung, setFehler } = useFormular(['name'], async () => {
    if (!ja) return setFehler({ einwilligung: t('speichern.einwilligungFehlt') });
    try {
      onGespeichert(await speichereHaushalt({ ...inhalt, name }));
    } catch (grund) {
      if (!istAbgemeldet(grund)) throw grund;
      onAbgemeldet();
    }
  });

  return (
    <form {...formular} className="flex flex-col gap-5">
      <Feld
        label={t('speichern.name')}
        hinweis={t('speichern.nameHinweis')}
        wert={name}
        onChange={setName}
        fehler={fehler.name}
      />
      <div className="naechster-schritt">
        <h3 className="text-lg">{t('einwilligung.titel')}</h3>
        <ul className="list-disc pl-5">
          <li>{t('einwilligung.antworten')}</li>
          <li>{t('einwilligung.gesundheit')}</li>
          <li>{t('einwilligung.andere')}</li>
        </ul>
        <p>{t('einwilligung.schutz')}</p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="bedienbar flex cursor-pointer items-start gap-3">
          {/* Nie vorausgewaehlt (Art. 9 Abs. 2 Buchst. a DSGVO, SPEC.md 7) */}
          <input
            type="checkbox"
            checked={ja}
            onChange={(event) => setJa(event.target.checked)}
            aria-invalid={fehler.einwilligung ? true : undefined}
            aria-describedby={fehler.einwilligung ? fehlerId : undefined}
            className="mt-0.5 size-6 shrink-0 accent-[var(--color-brand)]"
          />
          {t('einwilligung.zustimmung')}
        </label>
        {fehler.einwilligung && (
          <span id={fehlerId} className="feld-fehler">
            {fehler.einwilligung}
          </span>
        )}
      </div>
      <Fehlermeldung text={meldung} />
      <button type="submit" className="btn btn-primaer self-start max-sm:w-full">
        {t('speichern.speichern')}
      </button>
    </form>
  );
}
