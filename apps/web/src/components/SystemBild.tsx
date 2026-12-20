import type { ReactNode } from 'react';
import type { SystemKey } from '@eligibilitycheck/shared';

/**
 * Je Leistung eine Illustration fuer das Kartenbrett (docs/design-system.md 7.1).
 *
 * Flaechen (`fa`, `fb`, `fc`, `fg`) und Linien (`la` …) tragen vier Rollen statt
 * Farbwerte: Haupt-, Neben-, Akzentfarbe und Grund. Die Farben kommen aus den
 * Tokens (`.bild` in index.css) und wechseln, wenn die Karte gewaehlt ist.
 */
const MOTIVE: Record<SystemKey, ReactNode> = {
  // Sessel mit Stehlampe
  grundsicherung: (
    <>
      <path className="lb" d="M122 88V34" />
      <path className="fc" d="M108 36l7-20h14l7 20z" />
      <rect className="fb" x="44" y="26" width="48" height="46" rx="12" />
      <rect className="fa" x="34" y="48" width="14" height="34" rx="7" />
      <rect className="fa" x="88" y="48" width="14" height="34" rx="7" />
      <rect className="fa" x="42" y="62" width="52" height="20" rx="5" />
      <rect className="fc" x="57" y="42" width="22" height="20" rx="5" />
      <path className="la" d="M44 84v5M92 84v5M113 89h18" />
    </>
  ),
  // Einkaufstüte
  buergergeld: (
    <>
      <path className="lb" d="M66 44C56 30 58 18 62 14M66 44c0-16 4-24 12-28" />
      <rect
        className="fc"
        x="80"
        y="14"
        width="13"
        height="42"
        rx="6"
        transform="rotate(14 86 35)"
      />
      <circle className="fb" cx="76" cy="40" r="10" />
      <path className="fa" d="M50 42h60l-5 50H55z" />
      <path className="lg" d="M68 56c0 16 24 16 24 0" />
    </>
  ),
  // Haus mit Münze
  wohngeld: (
    <>
      <rect className="fb" x="92" y="20" width="10" height="24" />
      <path className="fa" d="M36 52L75 18l39 34z" />
      <rect className="fa" x="45" y="50" width="60" height="42" />
      <rect className="fg" x="52" y="57" width="15" height="15" rx="2" />
      <path className="fb" d="M78 92V66a7 7 0 0 1 14 0v26z" />
      <circle className="fc" cx="116" cy="76" r="17" />
      <path
        className="lg"
        style={{ strokeWidth: 3 }}
        d="M122 69.5a8.5 8.5 0 1 0 0 13M106 73.5h10M106 78.5h10"
      />
    </>
  ),
  // Groß und Klein, Hand in Hand, mit Ballon
  kinderzuschlag: (
    <>
      <path className="lb" style={{ strokeWidth: 3 }} d="M104 62c10-8 12-14 13-24" />
      <ellipse className="fc" cx="118" cy="26" rx="12" ry="14" />
      <circle className="fa" cx="62" cy="24" r="11" />
      <path className="fa" d="M45 92V56a17 17 0 0 1 34 0v36z" />
      <circle className="fb" cx="97" cy="53" r="9" />
      <path className="fb" d="M84 92V78a13 13 0 0 1 26 0v14z" />
      <path className="la" d="M74 58l14 16" />
    </>
  ),
  // Doktorhut auf Büchern
  bafoeg: (
    <>
      <rect className="fb" x="42" y="78" width="76" height="13" rx="3" />
      <rect className="fc" x="48" y="65" width="66" height="13" rx="3" />
      <path className="fa" d="M56 40h48v18c-12 9-36 9-48 0z" />
      <path className="fa" d="M80 14l46 20-46 20-46-20z" />
      <path className="lc" style={{ strokeWidth: 4 }} d="M80 34l36 7v15" />
      <circle className="fc" cx="116" cy="59" r="5" />
    </>
  ),
  // Werkzeugkasten
  bab: (
    <>
      <rect className="fb" x="50" y="16" width="9" height="36" rx="3" />
      <path className="fb" d="M42 10h30v13H42z" />
      <path className="fc" d="M98 12h10v18h-10z" />
      <path className="lb" d="M103 30v20" />
      <path className="la" d="M66 50V38h28v12" />
      <rect className="fa" x="34" y="48" width="92" height="42" rx="6" />
      <path className="lg" style={{ strokeWidth: 4 }} d="M36 64h88" />
      <rect className="fc" x="71" y="57" width="18" height="15" rx="3" />
    </>
  ),
  // Kinderwagen
  elterngeld: (
    <>
      <path className="fc" d="M76 46V14a32 32 0 0 0-32 32z" />
      <path className="fa" d="M44 46h68c0 18-13 28-34 28S44 64 44 46z" />
      <path className="la" d="M112 46l9-18h10" />
      <path className="lb" d="M62 72l-4 8M94 72l5 8" />
      <circle className="fb" cx="58" cy="83" r="9" />
      <circle className="fb" cx="100" cy="83" r="9" />
      <circle className="fg" cx="58" cy="83" r="3" />
      <circle className="fg" cx="100" cy="83" r="3" />
    </>
  ),
  // Schirm über einem Kind
  unterhaltsvorschuss: (
    <>
      <path className="lb" d="M80 18v50" />
      <path
        className="fc"
        d="M32 48a48 36 0 0 1 96 0c-8-7-16-7-24 0-8-7-16-7-24 0-8-7-16-7-24 0-8-7-16-7-24 0z"
      />
      <circle className="fa" cx="62" cy="62" r="9" />
      <path className="fa" d="M48 92V86a14 14 0 0 1 28 0v6z" />
      <path className="la" d="M70 82l10-13" />
    </>
  ),
  // Schlüssel mit Hausanhänger
  wbs: (
    <>
      <path className="la" style={{ strokeWidth: 9 }} d="M70 40h52M106 42v14M120 42v12" />
      <circle className="fa" cx="56" cy="40" r="21" />
      <circle className="fg" cx="51" cy="40" r="8" />
      <path className="lb" style={{ strokeWidth: 4 }} d="M50 43c-2 10 6 14 12 18" />
      <path className="fc" d="M46 74l20-16 20 16v18H46z" />
      <rect className="fg" x="61" y="78" width="10" height="14" />
    </>
  ),
};

/** Immer Schmuck: Der Name der Leistung steht daneben als Text. */
export function SystemBild({ system }: { system: SystemKey }) {
  return (
    <svg className="bild" viewBox="0 -5 184 112" aria-hidden="true" focusable="false">
      {MOTIVE[system]}
    </svg>
  );
}
