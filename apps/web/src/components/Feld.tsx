import { useId, type ReactNode } from 'react';

/**
 * Ein Formularfeld mit Label, Hinweis und Fehler.
 *
 * Barrierefreiheit ist Teil der Definition of Done, nicht ein spaeterer
 * Durchgang (docs/konventionen.md 7): Das Label ist mit dem Feld verknuepft,
 * die Fehlermeldung ueber `aria-describedby` ebenfalls, und ein Feld mit Fehler
 * traegt `aria-invalid`.
 */
export function Feld({
  label,
  wert,
  onChange,
  hinweis,
  fehler,
  einheit,
  typ = 'text',
  inputMode,
  autoComplete,
}: {
  label: string;
  wert: string;
  onChange: (wert: string) => void;
  hinweis?: string;
  fehler?: string | undefined;
  einheit?: ReactNode;
  typ?: 'text' | 'date' | 'email' | 'password';
  inputMode?: 'numeric' | 'decimal' | 'text';
  autoComplete?: string;
}) {
  const id = useId();
  const hinweisId = `${id}-hinweis`;
  const fehlerId = `${id}-fehler`;
  const beschriebenVon = [hinweis && hinweisId, fehler && fehlerId].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hinweis && (
        <span id={hinweisId} className="feld-hinweis">
          {hinweis}
        </span>
      )}
      <div className="feld" data-fehler={fehler ? 'true' : undefined}>
        <input
          id={id}
          type={typ}
          value={wert}
          onChange={(event) => onChange(event.target.value)}
          {...(inputMode ? { inputMode } : {})}
          {...(autoComplete ? { autoComplete } : {})}
          aria-invalid={fehler ? true : undefined}
          {...(beschriebenVon ? { 'aria-describedby': beschriebenVon } : {})}
          className="w-full bg-transparent outline-none"
        />
        {einheit && <span className="text-[var(--color-ink-soft)]">{einheit}</span>}
      </div>
      {fehler && (
        <span id={fehlerId} className="feld-fehler">
          {/* Das Wort "Fehler" nur fuer Screenreader — visuell traegt die Farbe */}
          <span className="nur-vorlesen">Fehler: </span>
          {fehler}
        </span>
      )}
    </div>
  );
}
