import type { EligibilityStatus } from '@eligibilitycheck/shared';

/**
 * docs/design-system.md 2.5 — Farbe traegt nie allein. Jeder Status fuehrt Icon
 * UND Textlabel: fuer Farbfehlsichtigkeit, fuer schlechte Displays, fuer grelles
 * Tageslicht auf dem Weg zum Amt.
 *
 * Inline-SVG auf 24er-Raster, Strichstaerke 1,75, nie Emoji. Der Satz ist
 * bewusst auch ohne Farbe unterscheidbar — insbesondere ist `nein` ein Minus im
 * Kreis und kein X: ein X liest sich als Fehler, hier liegt aber ein
 * Pruefergebnis vor.
 */
const PFADE: Record<EligibilityStatus, string> = {
  ja: 'M5 12.5l4.5 4.5L19 7.5',
  vielleicht: 'M12 4v16M5 8h14M7 8l-3 6a3 3 0 006 0L7 8zm10 0l-3 6a3 3 0 006 0l-3-6z',
  nein: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12h8',
  nachrangig: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 12h7m0 0l-2.5-2.5M15.5 12L13 14.5',
  nicht_pruefbar:
    'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-.9.7-1.5 1.2-1.5 2.5M12 17h.01',
};

export function StatusIcon({ status }: { status: EligibilityStatus }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d={PFADE[status]} />
    </svg>
  );
}
