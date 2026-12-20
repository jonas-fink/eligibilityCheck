import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { entschluessele, verschluessele, type Schluesselbund } from './verschluesselung.service.js';

const k1 = randomBytes(32);
const k2 = randomBytes(32);
const bund: Schluesselbund = { schluessel: new Map([[1, k1]]), aktuelleVersion: 1 };
const meins = { userId: 'u1', id: 'h1' };
const klartext = JSON.stringify({ name: 'Mit neuer Wohnung für 1.400 €', schwanger: true });

describe('Verschluesselung (architektur.md 10.2)', () => {
  it('liefert den Klartext zurueck, auch mit Umlauten und leer', () => {
    for (const text of [klartext, ''])
      expect(entschluessele(verschluessele(text, meins, bund), meins, bund)).toBe(text);
  });

  it('haelt das Speicherformat ein und verraet keinen Klartext', () => {
    const teile = verschluessele(klartext, meins, bund).split(':');
    expect(teile.slice(0, 2)).toEqual(['v1', '1']);
    expect(teile.slice(2, 4).map((t) => Buffer.from(t, 'base64').length)).toEqual([12, 16]);
    expect(Buffer.from(teile[4]!, 'base64').toString('latin1')).not.toContain('schwanger');
  });

  it('gleicher Klartext, jedes Mal ein anderer IV und ein anderes Chiffrat', () => {
    const viele = Array.from({ length: 200 }, () => verschluessele(klartext, meins, bund));
    expect(new Set(viele.map((v) => v.split(':')[2])).size).toBe(200);
    expect(new Set(viele.map((v) => v.split(':')[4])).size).toBe(200);
  });

  it('laesst sich nicht in ein anderes Konto oder einen anderen Haushalt kopieren', () => {
    const v = verschluessele(klartext, { userId: 'a', id: 'bc' }, bund);
    for (const fremd of [
      { userId: 'x', id: 'bc' },
      { userId: 'a', id: 'x' },
      { userId: 'ab', id: 'c' },
    ])
      expect(() => entschluessele(v, fremd, bund)).toThrow(/gehoert nicht hierher/);
  });

  it('bemerkt jede Veraenderung an IV, Tag und Chiffrat', () => {
    const teile = verschluessele(klartext, meins, bund).split(':');
    for (const stelle of [2, 3, 4]) {
      const bytes = Buffer.from(teile[stelle]!, 'base64');
      bytes[0]! ^= 1;
      const kaputt = teile.with(stelle, bytes.toString('base64')).join(':');
      expect(() => entschluessele(kaputt, meins, bund)).toThrow(/veraendert/);
    }
  });

  it('nimmt keinen gekuerzten Auth-Tag an', () => {
    const teile = verschluessele(klartext, meins, bund).split(':');
    const kurz = Buffer.from(teile[3]!, 'base64').subarray(0, 4).toString('base64');
    expect(() => entschluessele(teile.with(3, kurz).join(':'), meins, bund)).toThrow();
  });

  it('lehnt unbekannte Formate ab, statt sie als Klartext durchzureichen', () => {
    for (const unsinn of ['', klartext, 'v2:1:a:b:c', 'v1:1:a:b'])
      expect(() => entschluessele(unsinn, meins, bund)).toThrow();
  });

  it('Rotation: alte Inhalte bleiben lesbar, neue nutzen den neuen Schluessel', () => {
    const alt = verschluessele(klartext, meins, bund);
    const beide: Schluesselbund = {
      schluessel: new Map([
        [1, k1],
        [2, k2],
      ]),
      aktuelleVersion: 2,
    };
    expect(entschluessele(alt, meins, beide)).toBe(klartext);
    const neu = verschluessele(klartext, meins, beide);
    expect(neu).toMatch(/^v1:2:/);
    expect(entschluessele(neu, meins, beide)).toBe(klartext);
    // Wer den neuen Schluessel nicht hat, bekommt einen Fehler, keinen Datenmuell
    expect(() => entschluessele(neu, meins, bund)).toThrow(/Kein Schluessel/);
  });
});
