import { useEffect, useId, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { BERECHNETE_SYSTEME, SYSTEM_KEYS, type SystemKey } from '@eligibilitycheck/shared';
import { SystemBild } from './SystemBild.js';

/** CSS-Variablen fuer index.css: Platz der Karte und Zahl der Karten */
const platz = (i: number, n: number) => ({ '--i': i, '--n': n }) as CSSProperties;

// Ausgeteilt wird nur beim ersten Oeffnen, nicht beim Zurueckblaettern. Bewusst
// nur im Speicher der Seite: Nach dem Neuladen darf es noch einmal passieren.
let schonAusgeteilt = false;

/**
 * Die Auswahl der Leistungen als Kartenbrett (SPEC.md 5.3, design-system.md 7.1).
 * Nur Darstellung — Reihenfolge und Platz der Karten aendern sich beim
 * Auswaehlen nie, sonst verloere die Tastatur ihren Fokus.
 */
export function Kartenbrett({
  gewaehlt,
  umschalten,
}: {
  gewaehlt: readonly SystemKey[];
  umschalten: (system: SystemKey) => void;
}) {
  const { t } = useTranslation();
  const [beruehrt, setBeruehrt] = useState(false);
  const [austeilen] = useState(() => !schonAusgeteilt);
  useEffect(() => {
    schonAusgeteilt = true;
  }, []);
  const verfuegbar = new Set<SystemKey>(BERECHNETE_SYSTEME);
  // Was rechnet, steht oben; was noch kommt, darunter — Reihenfolge sonst wie SYSTEM_KEYS
  const sortiert = [...SYSTEM_KEYS].sort(
    (a, b) => Number(verfuegbar.has(b)) - Number(verfuegbar.has(a)),
  );

  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="nur-vorlesen">{t('wizard.schritte.auswahl')}</legend>

      <div className="kartenbrett" data-austeilen={austeilen || undefined}>
        {sortiert.map((system, i) => (
          <SystemKarte
            key={system}
            system={system}
            platzNr={i}
            verfuegbar={verfuegbar.has(system)}
            gewaehlt={gewaehlt.includes(system)}
            umschalten={() => {
              setBeruehrt(true);
              umschalten(system);
            }}
          />
        ))}
      </div>

      {beruehrt && gewaehlt.length === 0 && (
        <p className="feld-fehler">{t('wizard.mindestensEine')}</p>
      )}

      {/* SPEC.md 5.1 — die UI erklaert die Gruppenlogik in einem Satz.
          Unter den Karten, damit auf dem Telefon zuerst die Auswahl zu sehen ist */}
      <p className="hinweis hinweis-erklaerung">{t('wizard.auswahlHinweis')}</p>

      <div className="hand">
        <p role="status" className="shrink-0 font-display font-bold">
          {gewaehlt.length > 0
            ? t('wizard.ausgewaehlt', { zahl: gewaehlt.length })
            : t('wizard.nichtsAusgewaehlt')}
        </p>
        {/* Der Faecher ist Schmuck, vorgelesen wird die Zahl */}
        <div className="faecher" aria-hidden="true">
          {gewaehlt.map((system, i) => (
            <span key={system} style={platz(i, gewaehlt.length)}>
              <SystemBild system={system} />
            </span>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

/**
 * Eine Leistung als Karte. Die ganze Karte ist das Label, damit sie auf dem
 * Telefon ueberall antippbar ist. Der Name der Checkbox ist nur der Titel
 * (`aria-labelledby`), die Beschreibung haengt als `aria-describedby` daran —
 * sonst laese der Screenreader beides als einen langen Namen vor.
 *
 * Noch nicht rechnende Systeme sind sichtbar, aber gesperrt: Sie zeigen, was
 * kommt, und koennen keinen leeren Report mehr ausloesen.
 */
function SystemKarte({
  system,
  platzNr,
  verfuegbar,
  gewaehlt,
  umschalten,
}: {
  system: SystemKey;
  platzNr: number;
  verfuegbar: boolean;
  gewaehlt: boolean;
  umschalten: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();

  return (
    <label className="spielkarte" style={platz(platzNr, SYSTEM_KEYS.length)}>
      <input
        type="checkbox"
        checked={gewaehlt && verfuegbar}
        disabled={!verfuegbar}
        onChange={umschalten}
        aria-labelledby={`${id}-titel`}
        aria-describedby={`${id}-text`}
      />
      <SystemBild system={system} />
      <span className="flex flex-col gap-1 px-3 pt-3 pb-4 hyphens-auto">
        <span id={`${id}-titel`} className="font-display leading-tight font-bold tracking-tight">
          {t(`systeme.${system}`)}
        </span>
        {!verfuegbar && (
          <span className="self-start rounded-full border border-[var(--color-line-field)] px-2.5 py-0.5 text-sm text-[var(--color-ink-soft)]">
            {t('wizard.kommtBald')}
          </span>
        )}
        <span
          id={`${id}-text`}
          className="text-md leading-snug text-[var(--color-ink-soft)] [hyphenate-limit-chars:12_5_5]"
        >
          {t(`systemBeschreibung.${system}`)}
        </span>
      </span>
    </label>
  );
}
