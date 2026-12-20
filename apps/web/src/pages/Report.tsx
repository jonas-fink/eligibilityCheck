import { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { GespeicherteEingaben, PruefungResponse } from '@eligibilitycheck/shared';
import { ApiFehler, NetzwerkFehler } from '../api/api-client.js';
import { fuehrePruefungDurch } from '../api/pruefung.js';
import { KontenContext } from '../context/konten-context.js';
import { leereSession } from '../context/wizard-context.js';
import { istOertlich } from '../antragswege.js';
import { ErgebnisKarte } from '../components/ErgebnisKarte.js';
import { Folgeleistungen } from '../components/Folgeleistungen.js';
import { SpeicherKarte } from '../components/SpeicherKarte.js';
import { useWizard } from '../hooks/use-wizard.js';
import { useWohngemeinde } from '../hooks/use-wohngemeinde.js';
import { langesDatum } from './MeinePruefungen.js';
import { baueHaushalt, baueSystemAnswers, heute } from '../schemas/wizard-schritte.js';

type Zustand =
  | { art: 'laedt' }
  | { art: 'fertig'; antwort: PruefungResponse }
  | { art: 'fehler'; wiederholbar: boolean };

/**
 * Lohnt ein zweiter Versuch? Ja bei Verbindungsabbruch, Serverfehler und
 * Ratenbegrenzung — dort war nichts an den Angaben falsch. Nein bei einer
 * abgelehnten Eingabe (4xx): Dieselben Angaben scheitern ein zweites Mal genauso.
 */
function istWiederholbar(fehler: unknown): boolean {
  if (fehler instanceof NetzwerkFehler) return true;
  if (fehler instanceof ApiFehler) return fehler.status >= 500 || fehler.status === 429;
  return true;
}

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
  const { eingaben, interessierendeSysteme, gespeichert } = useWizard();
  const konten = useContext(KontenContext);
  /** Beim Betreten: aus „Meine Prüfungen“ geoeffnet. Was hier erst gespeichert wird, zaehlt nicht. */
  const geoeffnet = useRef(gespeichert).current;
  const [zustand, setZustand] = useState<Zustand>({ art: 'laedt' });

  /**
   * Die Angaben werden beim Betreten des Reports festgehalten. Sie duerfen
   * NICHT in der Abhaengigkeitsliste des Effekts stehen: Der Report leert den
   * Wizard beim Verlassen, und eine Abhaengigkeit wuerde genau dieses Leeren
   * als Aenderung lesen und die Pruefung mit leeren Angaben erneut anstossen.
   */
  const angaben = useRef({ eingaben, interessierendeSysteme });

  /** Jeder neue Versuch zaehlt hoch und stoesst den Effekt erneut an — mit denselben Angaben. */
  const [versuch, setVersuch] = useState(0);

  useEffect(() => {
    let abgebrochen = false;

    async function rechne() {
      try {
        const { eingaben: felder, interessierendeSysteme: systeme } = angaben.current;
        const antwort = await fuehrePruefungDurch({
          haushalt: baueHaushalt(felder, heute()),
          interessierendeSysteme: systeme,
          systemSpecificAnswers: baueSystemAnswers(felder, systeme),
        });
        if (!abgebrochen) setZustand({ art: 'fertig', antwort });
      } catch (fehler) {
        if (!abgebrochen) setZustand({ art: 'fehler', wiederholbar: istWiederholbar(fehler) });
      }
    }

    void rechne();
    return () => {
      abgebrochen = true;
    };
  }, [versuch]);

  /**
   * architektur.md 6.1 — beim Verlassen des Reports wird der Speicher aktiv
   * geleert. Finanzdaten sollen nicht laenger liegenbleiben als noetig.
   *
   * Geleert wird nur der sessionStorage, nicht der React-State: Der stirbt mit
   * dem Unmount ohnehin, und ein Reset waehrend der Anzeige wuerde den Report
   * unter sich selbst wegziehen.
   */
  useEffect(() => leereSession, []);

  /*
   * docs/design-system.md 8 — die Druckansicht enthaelt ALLE Ergebniskarten.
   * Ein zugeklapptes <details> druckt der Browser nicht mit; deshalb wird
   * "Auch geprueft" fuer die Dauer des Druckens aufgeklappt — auch bei Strg+P,
   * nicht nur ueber die Schaltflaeche.
   */
  const auchGeprueftBlock = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let vorher = false;
    const auf = () => {
      const block = auchGeprueftBlock.current;
      if (!block) return;
      vorher = block.open;
      block.open = true;
    };
    const zu = () => {
      if (auchGeprueftBlock.current) auchGeprueftBlock.current.open = vorher;
    };
    window.addEventListener('beforeprint', auf);
    window.addEventListener('afterprint', zu);
    return () => {
      window.removeEventListener('beforeprint', auf);
      window.removeEventListener('afterprint', zu);
    };
  }, []);

  /*
   * Oertliche Antragswege (architektur.md 8.4) kommen nach dem Report, nie
   * davor. Die Gemeinde wird nur nachgeschlagen, wenn eine Karte oertliche
   * Links zeigt — Wohngeld, WBS, Unterhaltsvorschuss, Grundsicherung mit `ja`,
   * `vielleicht` oder `nicht_pruefbar` (dort nur die Stelle).
   */
  const brauchtGemeinde =
    zustand.art === 'fertig' &&
    zustand.antwort.ergebnisse.some(
      (e) =>
        istOertlich(e.system) &&
        (e.eligible === 'ja' || e.eligible === 'vielleicht' || e.eligible === 'nicht_pruefbar'),
    );
  const wohngemeinde = useWohngemeinde(
    angaben.current.eingaben.plz,
    angaben.current.eingaben.gemeindeschluessel,
    brauchtGemeinde,
  );

  /*
   * docs/design-system.md 8 — Ladezustand. Bewusst ohne Spinner und ohne
   * Schimmer-Animation: "Nichts in dieser App muss sich bewegen, um verstanden
   * zu werden" (7). Stattdessen steht die Seite schon in ihrer spaeteren Form da:
   * gleiche Ueberschrift, je ausgewaehlter Leistung eine Platzhalterkarte mit
   * ihrem Namen. Kommt das Ergebnis, springt nichts.
   */
  if (zustand.art === 'laedt') {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <h1 className="text-3xl">{t('report.ueberschrift')}</h1>
        <p role="status" aria-live="polite" className="text-md text-[var(--color-ink-soft)]">
          {t('report.laedt')}
        </p>
        <div className="flex flex-col gap-5">
          {angaben.current.interessierendeSysteme.map((system) => (
            <article key={system} className="ergebnis gap-4" data-rolle="neutral" data-platzhalter>
              <h3 className="text-xl">{t(`systeme.${system}`)}</h3>
              {/* Form eines Ergebnisses, ohne Inhalt — fuer Screenreader stumm */}
              <div aria-hidden="true" className="flex flex-col gap-3">
                <span className="h-8 w-32 rounded-[var(--radius-control)] bg-[var(--color-muted)]" />
                <span className="h-4 w-full rounded-[var(--radius-control)] bg-[var(--color-muted)]" />
                <span className="h-4 w-2/3 rounded-[var(--radius-control)] bg-[var(--color-muted)]" />
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (zustand.art === 'fehler') {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl">{t('report.ueberschrift')}</h1>
        {/* role="alert": Der Wechsel von "Wir rechnen" zum Fehler wird vorgelesen */}
        <p role="alert" className="hinweis hinweis-fehler">
          {zustand.wiederholbar ? t('report.fehler') : t('report.fehlerAngaben')}
        </p>
        <div className="flex flex-wrap gap-3">
          {zustand.wiederholbar && (
            <button
              type="button"
              className="btn btn-primaer"
              onClick={() => {
                setZustand({ art: 'laedt' });
                setVersuch((n) => n + 1);
              }}
            >
              {t('report.nochmalVersuchen')}
            </button>
          )}
          <Link
            to="/pruefung"
            className={`btn ${zustand.wiederholbar ? 'btn-neutral' : 'btn-primaer'}`}
          >
            {t('report.nochmal')}
          </Link>
        </div>
      </div>
    );
  }

  // `folgeleistungen` fehlt bei einer API von vor SPEC.md 6.5.7 — dann gibt es den Block nicht
  const {
    ergebnisse,
    folgeleistungen = [],
    rechtsstandVersion,
    rechtsstandAktuell,
  } = zustand.antwort;
  const ausgewaehlt = new Set(interessierendeSysteme);
  // Aus den festgehaltenen Angaben, mit denen auch gerechnet wurde
  const { bundesland } = angaben.current.eingaben;

  const haupt = ergebnisse.filter(
    (e) => ausgewaehlt.has(e.system) || e.eligible === 'ja' || e.eligible === 'vielleicht',
  );
  const auchGeprueft = ergebnisse.filter((e) => !haupt.includes(e));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{t('report.ueberschrift')}</h1>
      {/* Auf Papier fehlt der Kontext des Browsers — wann und womit erstellt */}
      <p className="nur-druck text-md">
        {t('report.erstelltAm', {
          datum: new Date(`${heute()}T12:00:00`).toLocaleDateString('de-DE'),
        })}
      </p>
      <p className="text-md text-[var(--color-ink-soft)]">
        {t('report.gerechnetFuer')} {t('report.rechtsstand', { version: rechtsstandVersion })}
      </p>

      {geoeffnet && (
        <p className="hinweis hinweis-erklaerung">
          {t('report.geoeffnet', {
            name: geoeffnet.name,
            datum: langesDatum(geoeffnet.geaendertAm),
          })}
        </p>
      )}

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
            bundesland={bundesland}
            wohngemeinde={wohngemeinde}
            nichtAusgewaehlt={!ausgewaehlt.has(ergebnis.system)}
          />
        ))}
      </div>

      {auchGeprueft.length > 0 && (
        <details ref={auchGeprueftBlock} className="karte">
          {/* Die Kopfzeile traegt die Zusammenfassung, damit niemand klicken
              muss, um zu wissen, ob sich das Aufklappen lohnt (SPEC.md 5.1) */}
          <summary className="bedienbar cursor-pointer font-semibold">
            {t('report.auchGeprueft')}:{' '}
            {auchGeprueft.map((e) => t(`systeme.${e.system}`)).join(', ')}
          </summary>
          <div className="mt-4 flex flex-col gap-5">
            {auchGeprueft.map((ergebnis) => (
              <ErgebnisKarte
                key={ergebnis.system}
                ergebnis={ergebnis}
                bundesland={bundesland}
                wohngemeinde={wohngemeinde}
                nichtAusgewaehlt
              />
            ))}
          </div>
        </details>
      )}

      {/* SPEC.md 6.5.7 — unter allen Ergebniskarten, auch auf Papier; ohne Hinweise kein Block */}
      <Folgeleistungen hinweise={folgeleistungen} personen={angaben.current.eingaben.personen} />

      {konten && (
        <SpeicherKarte
          inhalt={{
            // Zod kennt die Wizard-Felder bewusst nicht (shared/gespeichert.ts)
            eingaben: angaben.current.eingaben as unknown as GespeicherteEingaben,
            interessierendeSysteme: angaben.current.interessierendeSysteme,
            ergebnis: zustand.antwort,
          }}
        />
      )}

      <div className="flex flex-wrap gap-3">
        {/* Kein Server-PDF: der Browser druckt oder speichert als PDF (design-system.md 8) */}
        <button type="button" className="btn btn-sekundaer" onClick={() => window.print()}>
          {t('report.drucken')}
        </button>
        <Link to="/pruefung" className="btn btn-neutral">
          {t('report.nochmal')}
        </Link>
      </div>
    </div>
  );
}
