import { useId } from 'react';

/** Eine Auswahlliste mit demselben Aufbau wie `Feld` (Label verknuepft, 48px hoch). */
export function Auswahl({
  label,
  wert,
  onChange,
  optionen,
  fehler,
}: {
  label: string;
  wert: string;
  onChange: (wert: string) => void;
  optionen: readonly { wert: string; text: string }[];
  fehler?: string | undefined;
}) {
  const id = useId();
  const fehlerId = `${id}-fehler`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="feld" data-fehler={fehler ? 'true' : undefined}>
        <select
          id={id}
          value={wert}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={fehler ? true : undefined}
          {...(fehler ? { 'aria-describedby': fehlerId } : {})}
          className="w-full bg-transparent outline-none"
        >
          <option value="">–</option>
          {optionen.map((option) => (
            <option key={option.wert} value={option.wert}>
              {option.text}
            </option>
          ))}
        </select>
      </div>
      {fehler && (
        <span id={fehlerId} className="feld-fehler">
          <span className="nur-vorlesen">Fehler: </span>
          {fehler}
        </span>
      )}
    </div>
  );
}
