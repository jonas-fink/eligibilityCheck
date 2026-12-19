import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import {
  BUNDESLAENDER,
  SYSTEM_KEYS,
  type AntragswegResponse,
  type EligibilityResult,
  type OertlichesSystem,
} from '@eligibilitycheck/shared';
import { vergissAntragswege } from '../api/referenz.js';
import type { Wohngemeinde } from '../hooks/use-wohngemeinde.js';
import { i18n } from '../shared/i18n.js';
import { ErgebnisKarte } from './ErgebnisKarte.js';

function ergebnis(
  system: EligibilityResult['system'],
  eligible: EligibilityResult['eligible'],
): EligibilityResult {
  return {
    system,
    eligible,
    betragsart: 'zuschuss',
    genauigkeit: 'detailliert',
    geschaetzterBetragCent: 7000,
    datenlage: 'vollstaendig',
    ...(eligible === 'nachrangig' ? { nachrangigGrund: 'ausschluss' as const } : {}),
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
    naechsteSchritte: {
      beschreibung: 'Beantragen.',
      benoetigteUnterlagen: [],
      zustaendigeStelle: 'Wohngeldstelle',
    },
    rechtsstandVersion: '2026-01',
  };
}

const KOELN: Wohngemeinde = { ags: '05315000', laedt: false, rueckfrage: undefined };

const PVOG: AntragswegResponse = {
  quelle: 'pvog',
  onlineAntraege: [
    { titel: 'Wohngeld <b>Mietzuschuss</b> beantragen', url: 'https://online.example.de/miet' },
    { titel: 'Altes Formular', url: 'http://unsicher.example.de/form' },
  ],
  stelle: {
    name: 'Amt für Wohnungswesen',
    anschrift: 'Ottmar-Pohl-Platz 1, 51103 Köln',
    telefon: '0221 / 221-0',
    website: 'https://www.stadt-koeln.de/wohngeld',
  },
  formulare: [
    { titel: 'Antrag als PDF', url: 'https://www.stadt-koeln.de/antrag.pdf' },
    { titel: 'Böse', url: 'javascript:alert(1)' },
  ],
};

const fetchMock = vi.fn();

function antwortet(body: unknown) {
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(body) });
}

function zeige(e: EligibilityResult, wohngemeinde?: Wohngemeinde, bundesland = 'NW') {
  return render(
    <I18nextProvider i18n={i18n}>
      <ErgebnisKarte
        ergebnis={e}
        bundesland={bundesland}
        {...(wohngemeinde ? { wohngemeinde } : {})}
      />
    </I18nextProvider>,
  );
}

const ALLGEMEIN = /^https:\/\/verwaltung\.bund\.de\/leistungsverzeichnis\//;

beforeEach(() => {
  vergissAntragswege();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('Oertliche Antragswege auf der Karte (SPEC.md 6.5.6, architektur.md 8.4)', () => {
  it('fragt mit Leistung und Gemeinde, ohne weitere Angaben', async () => {
    antwortet(PVOG);
    zeige(ergebnis('wbs', 'ja'), KOELN);
    await screen.findByText('Amt für Wohnungswesen');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/v1/referenz/antragsweg?system=wbs&ags=05315000');
  });

  it('zeigt einen ruhigen Ladezustand und danach Online-Angebote, Stelle und Formulare', async () => {
    antwortet(PVOG);
    zeige(ergebnis('wohngeld', 'vielleicht'), KOELN);
    expect(screen.getByRole('status')).toHaveTextContent('Wir suchen die Stelle');

    // Titel als reiner Text, nie als HTML
    const online = await screen.findByRole('link', { name: /Wohngeld <b>Mietzuschuss<\/b>/ });
    expect(online).toHaveAttribute('href', 'https://online.example.de/miet');
    expect(online).toHaveAttribute('rel', 'noreferrer');
    expect(online).toHaveAttribute('target', '_blank');
    expect(online.querySelector('b')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();

    expect(screen.getByText('Ottmar-Pohl-Platz 1, 51103 Köln')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '0221 / 221-0' })).toHaveAttribute(
      'href',
      'tel:02212210',
    );
    expect(screen.getByRole('link', { name: /Website der Stelle/ })).toHaveAttribute(
      'href',
      'https://www.stadt-koeln.de/wohngeld',
    );
    expect(screen.getByRole('link', { name: /Antrag als PDF/ })).toHaveAttribute(
      'href',
      'https://www.stadt-koeln.de/antrag.pdf',
    );
    // Mit Stelle aus dem Verzeichnis braucht es den allgemeinen Weg nicht
    expect(screen.queryByRole('link', { name: /Zuständige Stelle finden/ })).toBeNull();
    // Auf Papier steht die Adresse ausgeschrieben
    expect(screen.getByText(/: https:\/\/online\.example\.de\/miet$/)).toHaveClass('nur-druck');
  });

  it('zeigt nur https-Links, auch wenn die API etwas anderes durchliesse', async () => {
    antwortet({
      ...PVOG,
      stelle: { ...PVOG.stelle!, website: 'http://www.stadt-koeln.de/' },
    });
    zeige(ergebnis('wohngeld', 'ja'), KOELN);
    await screen.findByText('Amt für Wohnungswesen');

    for (const link of screen.getAllByRole('link')) {
      const href = link.getAttribute('href') ?? '';
      expect(href.startsWith('https:') || href.startsWith('tel:'), href).toBe(true);
    }
    expect(screen.queryByText(/Altes Formular/)).toBeNull();
    expect(screen.queryByText(/Böse/)).toBeNull();
    expect(screen.queryByRole('link', { name: /Website der Stelle/ })).toBeNull();
    // Die Anschrift bleibt
    expect(screen.getByText('Ottmar-Pohl-Platz 1, 51103 Köln')).toBeInTheDocument();
  });

  it('bleibt ohne API benutzbar: allgemeiner Weg bei Verbindungsfehler', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    zeige(ergebnis('grundsicherung', 'ja'), KOELN);
    const link = await screen.findByRole('link', { name: /Zuständige Stelle finden/ });
    expect(link.getAttribute('href')).toMatch(ALLGEMEIN);
  });

  it('nimmt den allgemeinen Weg bei einer Antwort, die nicht zum Schema passt', async () => {
    antwortet({ quelle: 'pvog', onlineAntraege: 'kaputt' });
    zeige(ergebnis('wohngeld', 'ja'), KOELN);
    expect(await screen.findByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('nimmt den allgemeinen Weg beim Rueckfall und bei Online-Links ohne Stelle', async () => {
    antwortet({ quelle: 'rueckfall', onlineAntraege: [], stelle: null, formulare: [] });
    const { unmount } = zeige(ergebnis('unterhaltsvorschuss', 'ja'), KOELN);
    expect(await screen.findByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
    unmount();

    vergissAntragswege();
    antwortet({ ...PVOG, stelle: null, formulare: [] });
    zeige(ergebnis('unterhaltsvorschuss', 'ja'), KOELN);
    expect(await screen.findByRole('link', { name: /Mietzuschuss/ })).toBeVisible();
    expect(screen.getByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
  });

  it('zeigt ohne bekannte Gemeinde den allgemeinen Weg und laedt nichts', () => {
    zeige(ergebnis('wohngeld', 'ja'));
    expect(screen.getByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('zeigt bei "nicht_pruefbar" die oertliche Stelle, aber keine Antragslinks', async () => {
    antwortet(PVOG);
    zeige(ergebnis('wohngeld', 'nicht_pruefbar'), KOELN);
    await screen.findByText('Amt für Wohnungswesen');

    expect(screen.getByText('Ottmar-Pohl-Platz 1, 51103 Köln')).toBeInTheDocument();
    // Nur Telefon und Website der Stelle — kein Online-Antrag, kein Formular
    const ziele = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(ziele).toEqual(['tel:02212210', 'https://www.stadt-koeln.de/wohngeld']);
  });

  it('zeigt bei "nicht_pruefbar" ohne oertliche Stelle den allgemeinen Weg', async () => {
    antwortet({ ...PVOG, stelle: null });
    zeige(ergebnis('wohngeld', 'nicht_pruefbar'), KOELN);
    const link = await screen.findByRole('link', { name: /Zuständige Stelle finden/ });
    expect(link.getAttribute('href')).toMatch(ALLGEMEIN);
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('ersetzt "Zuständig ist …" aus dem Modul durch die Stelle aus PVOG', async () => {
    antwortet(PVOG);
    zeige(ergebnis('wohngeld', 'ja'), KOELN);
    // Solange geladen wird, steht der Modultext da
    expect(screen.getByText('Wohngeldstelle')).toBeInTheDocument();
    await screen.findByText('Amt für Wohnungswesen');
    expect(screen.queryByText('Wohngeldstelle')).toBeNull();
  });

  it('behaelt "Zuständig ist …" aus dem Modul, wenn PVOG keine Stelle liefert', async () => {
    antwortet({ ...PVOG, stelle: null });
    zeige(ergebnis('wohngeld', 'ja'), KOELN);
    await screen.findByRole('link', { name: /Zuständige Stelle finden/ });
    expect(screen.getByText('Wohngeldstelle')).toBeInTheDocument();
  });

  it.each(['nein', 'nachrangig'] as const)(
    'zeigt bei "%s" keinen Antragslink und laedt nichts',
    (eligible) => {
      antwortet(PVOG);
      zeige(ergebnis('wohngeld', eligible), KOELN);
      expect(screen.queryByRole('link')).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('fragt nach der Gemeinde, wenn sie offen ist, und zeigt bis dahin den allgemeinen Weg', () => {
    const offen: Wohngemeinde = {
      ags: undefined,
      laedt: false,
      rueckfrage: {
        gemeinden: [
          { ags: '01002000', name: 'Kiel', kreis: '', land: 'Schleswig-Holstein', mietstufe: 4 },
          {
            ags: '01058107',
            name: 'Molfsee',
            kreis: 'Rendsburg-Eckernförde',
            land: 'Schleswig-Holstein',
            mietstufe: 3,
          },
        ],
        waehle: () => {},
      },
    };
    zeige(ergebnis('wbs', 'ja'), offen, 'SH');
    expect(screen.getByLabelText('In welcher Gemeinde wohnst du?')).toBeVisible();
    expect(screen.getByRole('option', { name: 'Molfsee (Rendsburg-Eckernförde)' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Jede Leistung hat in jedem Land einen Weg (PROJEKT.md 8, A2 „Fertig, wenn“)', () => {
  it.each(SYSTEM_KEYS)('%s', (system) => {
    for (const land of BUNDESLAENDER) {
      const { unmount } = zeige(ergebnis(system, 'ja'), undefined, land);
      const links = screen.getAllByRole('link');
      expect(links.length, land).toBeGreaterThan(0);
      for (const link of links) expect(link.getAttribute('href')).toMatch(/^https:\/\//);
      unmount();
    }
  });

  it.each(['wohngeld', 'wbs', 'unterhaltsvorschuss', 'grundsicherung'] as OertlichesSystem[])(
    '%s auch dann, wenn das Verzeichnis gestoert ist',
    async (system) => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
      zeige(ergebnis(system, 'ja'), KOELN);
      expect(await screen.findByRole('link', { name: /Zuständige Stelle finden/ })).toBeVisible();
    },
  );
});
