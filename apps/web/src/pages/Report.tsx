import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { PruefungResponse } from '@eligibilitycheck/shared';
import { fuehrePruefungDurch } from '../api/pruefung.js';
import { leereSession } from '../context/wizard-context.js';
import { ErgebnisKarte } from '../components/ErgebnisKarte.js';
import { useWizard } from '../hooks/use-wizard.js';
import { baueHaushalt, baueSystemAnswers } from '../schemas/wizard-schritte.js';

type Zustand = { art: 'laedt' } | { art: 'fertig'; antwort: PruefungResponse } | { art: 'fehler' };

/**
 * Der Ergebnis-Report (SPEC.md 6.5).
 *
 * Gestaffelte Anzeige nach SPEC.md 5.1: Ergebnisse nicht ausgewaehlter Systeme
 * derselben Gruppe erscheinen mit 'ja' oder 'vielleicht' in der Hauptliste
 * (der Kernzweck der App ist, dass Nutzer Ansprueche finden, von denen sie
 * nichts wussten), mit 'nein', 'nachrangig' oder 'nicht_pruefbar' im
 * eingeklappten Block "Auch geprueft".
 */
export function Report() {
  const { t } = useTranslation();
  const { eingaben, interessierendeSysteme } = useWizard();
  const [zustand, setZustand] = useState<Zustand>({ art: 'laedt' });

  /**
   * Die Angaben werden beim Betreten des Reports festgehalten. Sie duerfen
   * NICHT in der Abhaengigkeitsliste des Effekts stehen: Der Report leert den
   * Wizard beim Verlassen, und eine Abhaengigkeit wuerde genau dieses Leeren
   * als Aenderung lesen und die Pruefung mit leeren Angaben erneut anstossen.
   */
  const angaben = useRef({ eingaben, interessierendeSysteme });

  useEffect(() => {
    let abgebrochen = false;

    async function rechne() {
      try {
        const { eingaben: felder, interessierendeSysteme: systeme } = angaben.current;
        const antwort = await fuehrePruefungDurch({
          haushalt: baueHaushalt(felder, heute()),
          interessierendeSysteme: systeme,
          systemSpecificAnswers: baueSystemAnswers(felder),
        });
        if (!abgebrochen) setZustand({ art: 'fertig', antwort });
      } catch {
        if (!abgebrochen) setZustand({ art: 'fehler' });
      }
    }

    void rechne();
    return () => {
      abgebrochen = true;
    };
  }, []);

  /**
   * architektur.md 6.1 — beim Verlassen des Reports wird der Speicher aktiv
   * geleert. Finanzdaten sollen nicht laenger liegenbleiben als noetig.
   *
   * Geleert wird nur der sessionStorage, nicht der React-State: Der stirbt mit
   * dem Unmount ohnehin, und ein Reset waehrend der Anzeige wuerde den Report
   * unter sich selbst wegziehen.
   */
  useEffect(() => leereSession, []);

  if (zustand.art === 'laedt') {
    return (
      <p role="status" aria-live="polite">
        {t('report.laedt')}
      </p>
    );
  }

  if (zustand.art === 'fehler') {
    return (
      <div className="flex flex-col gap-4">
        <p className="hinweis hinweis-fehler">{t('report.fehler')}</p>
        <Link to="/pruefung" className="btn btn-neutral self-start">
          {t('report.nochmal')}
        </Link>
      </div>
    );
  }

  const { ergebnisse, rechtsstandVersion, rechtsstandAktuell } = zustand.antwort;
  const ausgewaehlt = new Set(interessierendeSysteme);

  const haupt = ergebnisse.filter(
    (e) => ausgewaehlt.has(e.system) || e.eligible === 'ja' || e.eligible === 'vielleicht',
  );
  const auchGeprueft = ergebnisse.filter((e) => !haupt.includes(e));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{t('report.ueberschrift')}</h1>
      <p className="text-md text-[var(--color-ink-soft)]">
        {t('report.gerechnetFuer')} {t('report.rechtsstand', { version: rechtsstandVersion })}
      </p>

      {/* architektur.md 12.2 — veraltete Rechtsstaende werden sichtbar */}
      {!rechtsstandAktuell && (
        <p className="hinweis hinweis-rueckfrage">
          {t('report.veraltet', { version: rechtsstandVersion })}
        </p>
      )}

      <div className="flex flex-col gap-5">
        {haupt.map((ergebnis) => (
          <ErgebnisKarte
            key={ergebnis.system}
            ergebnis={ergebnis}
            nichtAusgewaehlt={!ausgewaehlt.has(ergebnis.system)}
          />
        ))}
      </div>

      {auchGeprueft.length > 0 && (
        <details className="karte">
          {/* Die Kopfzeile traegt die Zusammenfassung, damit niemand klicken
              muss, um zu wissen, ob sich das Aufklappen lohnt (SPEC.md 5.1) */}
          <summary className="bedienbar cursor-pointer font-semibold">
            {t('report.auchGeprueft')}:{' '}
            {auchGeprueft.map((e) => t(`systeme.${e.system}`)).join(', ')}
          </summary>
          <div className="mt-4 flex flex-col gap-5">
            {auchGeprueft.map((ergebnis) => (
              <ErgebnisKarte key={ergebnis.system} ergebnis={ergebnis} nichtAusgewaehlt />
            ))}
          </div>
        </details>
      )}

      <Link to="/pruefung" className="btn btn-neutral self-start">
        {t('report.nochmal')}
      </Link>
    </div>
  );
}

/**
 * Der Stichtag der Pruefung. Die einzige Stelle im Frontend, die die Uhr fragt —
 * die Fachlogik bekommt ihn hereingereicht (docs/konventionen.md 5).
 */
function heute(): string {
  return new Date().toISOString().slice(0, 10);
}
