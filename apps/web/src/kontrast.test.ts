// @vitest-environment node
// Ohne DOM: Der Test liest nur eine Datei. In jsdom ist import.meta.url keine
// file-URL, und Vitest ersetzt CSS-Importe (auch ?raw) durch einen Leerstring.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

/**
 * docs/design-system.md 2.1 und 6 — Kontraste sind gerechnet, nicht geschaetzt.
 * Dieser Test liest die Farb-Tokens direkt aus index.css und prueft jede Paarung
 * gegen WCAG 2.1 AA. Wer eine Farbe aendert, sieht hier sofort, ob sie traegt.
 */
const block = (start: string, ende: string) => css.slice(css.indexOf(start), css.indexOf(ende));
const PALETTEN = {
  dunkel: [block('@theme', ":root[data-theme='light']")],
  // Das helle Design ueberschreibt nur Farben; was fehlt, kommt aus @theme
  hell: [
    block(":root[data-theme='light']", '@layer base'),
    block('@theme', ":root[data-theme='light']"),
  ],
};
type Palette = keyof typeof PALETTEN;
const token = (palette: Palette, name: string): string => {
  for (const quelle of PALETTEN[palette]) {
    const treffer = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(quelle);
    if (treffer?.[1]) return treffer[1];
  }
  throw new Error(`Token --color-${name} fehlt (${palette})`);
};

// WCAG 2.1 relative Leuchtdichte und Kontrastverhaeltnis
const leuchtdichte = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (palette: Palette, a: string, b: string) => {
  const [l1, l2] = [leuchtdichte(token(palette, a)), leuchtdichte(token(palette, b))].sort(
    (x, y) => y - x,
  );
  return (l1! + 0.05) / (l2! + 0.05);
};

const TEXT = 4.5; // 1.4.3
const RAND = 3; // 1.4.11

const paarungen: [vordergrund: string, hintergrund: string, minimum: number][] = [
  // Textfarben auf beiden Flaechen
  ...['ink', 'ink-soft', 'brand', 'error', 'ja', 'vielleicht', 'neutral', 'info'].flatMap(
    (farbe) =>
      [
        [farbe, 'surface', TEXT],
        [farbe, 'card', TEXT],
      ] as [string, string, number][],
  ),
  ['ink', 'muted', TEXT],
  ['ink-soft', 'muted', TEXT],
  ['brand', 'muted', TEXT],
  // Schaltflaechentext auf Pink, auch im Hover
  ['on-brand', 'brand', TEXT],
  ['on-brand', 'brand-active', TEXT],
  // Raender bedienbarer Elemente
  ['line-field', 'surface', RAND],
  ['line-field', 'card', RAND],
  // Kartenbrett: Illustration auf ihrem Grund, Rand der Checkbox auf der
  // gewaehlten Karte (Hauptfarbe auf Pink ist 'on-brand' auf 'brand', oben)
  ['line-field', 'muted', RAND],
  ['card', 'brand', RAND],
  // Statuspillen: Kernfarbe als Text auf ihrer Flaeche, und Grundtext darauf
  ...['ja', 'vielleicht', 'neutral', 'info'].flatMap(
    (rolle) =>
      [
        [rolle, `${rolle}-soft`, TEXT],
        ['ink', `${rolle}-soft`, TEXT],
      ] as [string, string, number][],
  ),
];

describe.each(Object.keys(PALETTEN) as Palette[])(
  'Farbkontraste nach WCAG 2.1 AA, %s (design-system.md 2.1)',
  (palette) => {
    it.each(paarungen)('%s auf %s erreicht mindestens %s:1', (vorne, hinten, minimum) => {
      expect(kontrast(palette, vorne, hinten)).toBeGreaterThanOrEqual(minimum);
    });
  },
);
