import { describe, expect, it } from 'vitest';
import { SYSTEM_KEYS, gruppeFuerSystem, zuBerechnendeSysteme } from './system.js';

describe('Systemgruppen (SPEC.md 5.1)', () => {
  it('ordnet jedes System genau einer Gruppe zu', () => {
    // Ohne diesen Test faellt eine Luecke in SYSTEMGRUPPEN erst zur Laufzeit auf
    for (const system of SYSTEM_KEYS) {
      expect(() => gruppeFuerSystem(system)).not.toThrow();
    }
  });

  it('rechnet die ganze Gruppe, auch wenn nur Wohngeld ausgewaehlt wurde', () => {
    // Eine korrekte Wohngeld-Aussage ist ohne den Buergergeld-Anspruch nicht moeglich
    const zuRechnen = zuBerechnendeSysteme(['wohngeld']);
    expect(zuRechnen).toContain('buergergeld');
    expect(zuRechnen).toContain('grundsicherung');
    expect(zuRechnen).toContain('kinderzuschlag');
    expect(zuRechnen).toContain('unterhaltsvorschuss');
    expect(zuRechnen).not.toContain('bafoeg');
    expect(zuRechnen).not.toContain('elterngeld');
    expect(zuRechnen).not.toContain('wbs');
  });

  it('zieht bei einem eigenstaendigen System nichts hinzu', () => {
    expect(zuBerechnendeSysteme(['wbs'])).toEqual(['wbs']);
  });
});
