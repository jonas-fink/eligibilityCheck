import { describe, expect, it } from 'vitest';
import { BUNDESLAENDER, SYSTEM_KEYS } from '@eligibilitycheck/shared';
import { ANTRAGSWEGE, findeAntragswege } from './antragswege.js';
import de from './shared/locales/de.json';

describe('Antragswege (SPEC.md 6.5.6)', () => {
  it.each(SYSTEM_KEYS)(
    '%s hat in jedem Land und ohne Land einen Weg, nur ueber https',
    (system) => {
      for (const land of [...BUNDESLAENDER, '', undefined]) {
        const { online, stelle } = findeAntragswege(system, land);
        for (const weg of online ? [online, stelle] : [stelle]) {
          expect(new URL(weg.url).protocol).toBe('https:');
        }
      }
    },
  );

  it('kennt den Online-Antrag fuers Elterngeld nur mit passendem Land', () => {
    expect(findeAntragswege('elterngeld', 'BE').online?.url).toBe(
      'https://www.mein-elterngeldantrag.de/',
    );
    // Bayern hat ein eigenes Portal; das gemeinsame waere dort der falsche Weg
    expect(findeAntragswege('elterngeld', 'BY').online?.url).toBe(
      'https://www.elterngeld.bayern.de/onlineantrag/',
    );
    expect(findeAntragswege('elterngeld', '').online).toBeUndefined();
  });

  it('hat fuers Elterngeld in allen 16 Laendern einen Online-Antrag', () => {
    for (const land of BUNDESLAENDER) {
      expect(findeAntragswege('elterngeld', land).online, land).toBeDefined();
    }
  });

  it('hat fuer jedes Label und jeden Hinweis einen Text', () => {
    const wege = Object.values(ANTRAGSWEGE).flatMap((w) => [
      w.online,
      w.stelle,
      ...Object.values(w.onlineJeLand ?? {}),
    ]);
    for (const weg of wege) {
      for (const schluessel of [weg?.label, weg?.hinweis]) {
        if (!schluessel) continue;
        const text = schluessel
          .split('.')
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], de);
        expect(typeof text, schluessel).toBe('string');
      }
    }
  });
});
