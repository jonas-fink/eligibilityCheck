import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verbindeDatenbank } from './datenbank.js';
import { ladeEnv } from './env.js';

const schluessel = randomBytes(32).toString('base64');
const voll = {
  MONGODB_URI: 'mongodb://localhost:27017',
  ENCRYPTION_KEY_V1: schluessel,
  AKTUELLE_KEY_VERSION: '1',
  JWT_SECRET: 'j'.repeat(43),
};

describe('Konfiguration der Konten (architektur.md 10.3)', () => {
  it('ohne Angaben laeuft nur die anonyme Pruefung; leere Zeilen zaehlen als fehlend', () => {
    expect(ladeEnv({}).konten).toBeUndefined();
    expect(ladeEnv({ MONGODB_URI: '', ENCRYPTION_KEY_V1: '' }).konten).toBeUndefined();
  });

  it('liest Adresse, Datenbankname und alle Schluesselversionen', () => {
    const zweiter = randomBytes(32).toString('base64');
    const { konten } = ladeEnv({ ...voll, ENCRYPTION_KEY_V2: zweiter, AKTUELLE_KEY_VERSION: '2' });
    expect(konten?.datenbankName).toBe('eligibilitycheck');
    expect(konten?.aktuelleVersion).toBe(2);
    expect([...konten!.schluessel.keys()].sort()).toEqual([1, 2]);
    expect(konten?.schluessel.get(1)?.toString('base64')).toBe(schluessel);
  });

  it.each([
    ['Datenbank ohne Schluessel', { ENCRYPTION_KEY_V1: undefined }, 'ENCRYPTION_KEY_V1'],
    ['Schluessel ohne Datenbank', { MONGODB_URI: '' }, 'MONGODB_URI'],
    ['keine Datenbank-Adresse', { MONGODB_URI: 'http://geheim' }, 'MONGODB_URI'],
    ['Schluessel zu kurz', { ENCRYPTION_KEY_V1: 'Z2VoZWlt' }, 'ENCRYPTION_KEY_V1'],
    ['kein base64', { ENCRYPTION_KEY_V1: '!'.repeat(44) }, 'ENCRYPTION_KEY_V1'],
    ['Version ohne Schluessel', { AKTUELLE_KEY_VERSION: '2' }, 'ENCRYPTION_KEY_V2'],
    ['JWT_SECRET zu kurz', { JWT_SECRET: 'kurz-und-schlecht' }, 'JWT_SECRET'],
    ['Loeschlauf-Geheimnis zu kurz', { LOESCHLAUF_SECRET: 'zu-kurz' }, 'LOESCHLAUF_SECRET'],
    ['Produktion ohne Loeschlauf', { NODE_ENV: 'production' }, 'LOESCHLAUF_SECRET'],
    ['unsinnige Version', { AKTUELLE_KEY_VERSION: 'neu' }, 'AKTUELLE_KEY_VERSION'],
  ])('bricht ab: %s — nennt den Namen, nie den Wert', (_, aenderung, name) => {
    const quelle = { ...voll, ...aenderung };
    let meldung = '';
    try {
      ladeEnv(quelle);
    } catch (fehler) {
      meldung = (fehler as Error).message;
    }
    expect(meldung).toContain(name);
    for (const wert of Object.values(quelle))
      if (wert && wert.length > 3 && wert !== 'production') expect(meldung).not.toContain(wert);
  });

  it('verraet bei einer gescheiterten Verbindung keine Zugangsdaten', async () => {
    const uri = 'mongodb://nutzer:streng-geheim@127.0.0.1:1/';
    const fehler = await verbindeDatenbank(uri, 'x', 200).catch((e: unknown) => e as Error);
    expect(fehler?.message).toMatch(/Datenbank nicht erreichbar/);
    expect(`${fehler?.stack} ${String(fehler?.cause)}`).not.toMatch(/geheim|127\.0\.0\.1:1/);
  });
});
