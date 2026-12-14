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
const themeBlock = css.slice(css.indexOf('@theme'), css.indexOf('@layer base'));
const token = (name: string): string => {
  const treffer = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(themeBlock);
  if (!treffer?.[1]) throw new Error(`Token --color-${name} fehlt in @theme`);
  return treffer[1];
};

// WCAG 2.1 relative Leuchtdichte und Kontrastverhaeltnis
const leuchtdichte = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (a: string, b: string) => {
  const [hell, dunkel] = [leuchtdichte(token(a)), leuchtdichte(token(b))].sort((x, y) => y - x);
  return (hell! + 0.05) / (dunkel! + 0.05);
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
  // Schaltflaechentext auf Pink, auch im Hover
  ['on-brand', 'brand', TEXT],
  ['on-brand', 'brand-active', TEXT],
  // Raender bedienbarer Elemente
  ['line-field', 'surface', RAND],
  ['line-field', 'card', RAND],
  // Statuspillen: Kernfarbe als Text auf ihrer Flaeche, und Grundtext darauf
  ...['ja', 'vielleicht', 'neutral', 'info'].flatMap(
    (rolle) =>
      [
        [rolle, `${rolle}-soft`, TEXT],
        ['ink', `${rolle}-soft`, TEXT],
      ] as [string, string, number][],
  ),
];

describe('Farbkontraste nach WCAG 2.1 AA (design-system.md 2.1)', () => {
  it.each(paarungen)('%s auf %s erreicht mindestens %s:1', (vorne, hinten, minimum) => {
    expect(kontrast(vorne, hinten)).toBeGreaterThanOrEqual(minimum);
  });
});
