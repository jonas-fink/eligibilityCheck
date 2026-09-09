import { describe, expect, it } from 'vitest';
import {
  aktuellerRechtsstand,
  alleRechtsstaende,
  istRechtsstandAktuell,
  ladeKonstanten,
  UnbekannterRechtsstand,
} from './index.js';

describe('Konstanten-Sets', () => {
  it('loest einen bekannten Rechtsstand auf', () => {
    expect(ladeKonstanten('2026-01').version).toBe('2026-01');
  });

  it('wirft bei einem unbekannten Rechtsstand', () => {
    // Ein fehlendes Set ist ein Programmierfehler, kein fachliches Ergebnis
    expect(() => ladeKonstanten('2019-01')).toThrow(UnbekannterRechtsstand);
  });

  it('waehlt das am Stichtag geltende Set', () => {
    expect(aktuellerRechtsstand('2026-06-15').version).toBe('2026-01');
  });

  it('meldet einen Stichtag hinter dem gueltigBis als nicht aktuell', () => {
    const set = aktuellerRechtsstand('2028-03-01');
    expect(istRechtsstandAktuell(set, '2028-03-01')).toBe(false);
  });
});

/**
 * docs/architektur.md 12.3 — der letzte Punkt des Pflegeprozesses: "Ein CI-Lauf
 * schlaegt Alarm, wenn `gueltigBis` des neuesten Sets weniger als 60 Tage in der
 * Zukunft liegt." Das macht aus einer Kalendererinnerung eine Build-Warnung.
 *
 * Bewusst hier als Test und nicht als eigenes CI-Skript: ein Werkzeug weniger,
 * und der Alarm laeuft bei jedem lokalen `npm test` mit.
 *
 * Schlaegt dieser Test fehl, ist das kein Fehler im Code — es ist die
 * Aufforderung, ein neues Konstanten-Set anzulegen (architektur.md 12.3).
 * Das bestehende Set wird dabei nicht geaendert.
 */
describe('Rechtsstands-Check (architektur.md 12.3)', () => {
  const VORLAUF_TAGE = 60;

  it(`das neueste Konstanten-Set gilt noch mindestens ${VORLAUF_TAGE} Tage`, () => {
    const neuestes = alleRechtsstaende().at(-1);
    expect(neuestes).toBeDefined();

    const gueltigBis = Date.parse(`${neuestes!.gueltigBis}T23:59:59Z`);
    // eslint-disable-next-line no-restricted-properties -- der Check misst bewusst gegen die Wanduhr: er soll anschlagen, wenn das Set real ablaeuft
    const verbleibendeTage = Math.floor((gueltigBis - Date.now()) / 86_400_000);

    expect(
      verbleibendeTage,
      `Der neueste Rechtsstand (${neuestes!.version}) laeuft in ${verbleibendeTage} Tagen ab. ` +
        'Neues Konstanten-Set anlegen, bestehendes nicht aendern (docs/architektur.md 12.3).',
    ).toBeGreaterThanOrEqual(VORLAUF_TAGE);
  });
});
