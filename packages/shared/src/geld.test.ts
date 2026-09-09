import { describe, expect, it } from 'vitest';
import { euroZuCent, centZuEuro, EuroAlsCentSchema } from './geld.js';

describe('Geldbetraege werden in ganzzahligen Cent gefuehrt', () => {
  it('wandelt Euro mit Komma und mit Punkt gleich', () => {
    expect(euroZuCent('1234,56')).toBe(123456);
    expect(euroZuCent('1234.56')).toBe(123456);
  });

  it('fuellt fehlende Nachkommastellen auf', () => {
    expect(euroZuCent('600')).toBe(60000);
    expect(euroZuCent('600,5')).toBe(60050);
  });

  it('verliert bei 19,99 keinen Cent an IEEE-754', () => {
    // 19.99 * 100 ergibt in Gleitkomma 1998.9999999999998
    expect(euroZuCent('19,99')).toBe(1999);
    expect(euroZuCent(19.99)).toBe(1999);
  });

  it('lehnt mehr als zwei Nachkommastellen ab', () => {
    expect(() => euroZuCent('10,001')).toThrow();
  });

  it('lehnt Text ab', () => {
    expect(() => euroZuCent('viel')).toThrow();
  });

  it('rechnet zurueck nach Euro', () => {
    expect(centZuEuro(123456)).toBe(1234.56);
  });
});

describe('EuroAlsCentSchema an der Systemgrenze', () => {
  it('nimmt die Nutzereingabe in Euro entgegen und liefert Cent', () => {
    expect(EuroAlsCentSchema.parse('600,00')).toBe(60000);
  });

  it('meldet den Fehler ohne den eingegebenen Wert zu nennen', () => {
    // docs/architektur.md 5.3 — Fehlerobjekte wandern in Logs
    const ergebnis = EuroAlsCentSchema.safeParse('1234,567');
    expect(ergebnis.success).toBe(false);
    if (!ergebnis.success) {
      const meldung = ergebnis.error.issues[0]?.message ?? '';
      expect(meldung).not.toContain('1234');
    }
  });
});
