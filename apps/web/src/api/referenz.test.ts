import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RUECKFALL, ladeAntragsweg, vergissAntragswege } from './referenz.js';

const fetchMock = vi.fn();
const PVOG = { quelle: 'pvog', onlineAntraege: [], stelle: { name: 'Amt' }, formulare: [] };

beforeEach(() => {
  vergissAntragswege();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(PVOG) });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('ladeAntragsweg (architektur.md 8.4)', () => {
  it('fragt je Leistung und Gemeinde nur einmal, auch bei gleichzeitigen Karten', async () => {
    const [a, b] = await Promise.all([
      ladeAntragsweg('wohngeld', '05315000'),
      ladeAntragsweg('wohngeld', '05315000'),
    ]);
    await ladeAntragsweg('wohngeld', '05315000');
    expect(a).toEqual(PVOG);
    expect(b).toBe(a);
    expect(fetchMock).toHaveBeenCalledOnce();

    // Andere Leistung am selben Ort ist eine eigene Anfrage
    await ladeAntragsweg('wbs', '05315000');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('wirft nie: Serverfehler werden zum Rueckfallweg und spaeter erneut versucht', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: () => Promise.resolve({ type: '/probleme/intern', title: 'x', status: 503 }),
    });
    expect(await ladeAntragsweg('wohngeld', '05315000')).toEqual(RUECKFALL);
    expect(await ladeAntragsweg('wohngeld', '05315000')).toEqual(PVOG);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('bricht nach einem Zeitlimit ab', async () => {
    fetchMock.mockImplementation(
      (_url: string, { signal }: RequestInit) =>
        new Promise((_, ablehnen) =>
          signal?.addEventListener('abort', () => ablehnen(signal.reason)),
        ),
    );
    vi.useFakeTimers();
    try {
      const antwort = ladeAntragsweg('wohngeld', '05315000');
      await vi.advanceTimersByTimeAsync(6000);
      expect(await antwort).toEqual(RUECKFALL);
    } finally {
      vi.useRealTimers();
    }
  });
});
