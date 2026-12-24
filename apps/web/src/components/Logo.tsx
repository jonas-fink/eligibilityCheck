/**
 * Wortbildmarke fuer Zugute (BRANDING.md): Ein geometrisches Z, dessen unterer
 * Schenkel als Haken aufsteigt — die beiden 45°-Diagonalen laufen parallel.
 *
 * Farben kommen direkt aus den Design-Tokens (`--color-brand` und `--color-ink`)
 * und halten damit im dunklen wie im hellen Design WCAG 2.1 AA (kontrast.test.ts).
 * Immer Schmuck neben dem sichtbaren Titel.
 */
export function Logo({ className = 'size-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M11 14h38L12 50"
        stroke="var(--color-brand)"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 50h21l20-20"
        stroke="var(--color-ink)"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
