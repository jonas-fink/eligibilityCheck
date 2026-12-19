import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import type { EligibilityResult, PruefungResponse } from '@eligibilitycheck/shared';
import { ApiFehler, NetzwerkFehler } from '../api/api-client.js';
import { vergissAntragswege } from '../api/referenz.js';
import { WizardProvider } from '../context/wizard-context.js';
import { i18n } from '../shared/i18n.js';
import { Report } from './Report.js';

const ergebnis = (
  system: EligibilityResult['system'],
  eligible: EligibilityResult['eligible'],
): EligibilityResult => ({
  system,
  eligible,
  betragsart: 'zuschuss',
  genauigkeit: 'detailliert',
  datenlage: 'vollstaendig',
  begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
  naechsteSchritte: { beschreibung: 'x', benoetigteUnterlagen: [], zustaendigeStelle: 'y' },
  rechtsstandVersion: '2026-01',
});

// Wohngeld landet in der Hauptliste ('ja'), Kinderzuschlag im eingeklappten Block ('nein')
const ANTWORT: PruefungResponse = {
  rechtsstandVersion: '2026-01',
  rechtsstandAktuell: true,
  folgeleistungen: [],
  ergebnisse: [ergebnis('wohngeld', 'ja'), ergebnis('kinderzuschlag', 'nein')],
};

const fuehrePruefungDurch = vi.hoisted(() => vi.fn());
vi.mock('../api/pruefung.js', () => ({ fuehrePruefungDurch }));

function zeige() {
  return render(
    <I18nextProvider i18n={i18n}>
      <WizardProvider>
        <MemoryRouter>
          <Report />
        </MemoryRouter>
      </WizardProvider>
    </I18nextProvider>,
  );
}

beforeEach(() => {
  fuehrePruefungDurch.mockReset();
  fuehrePruefungDurch.mockResolvedValue(ANTWORT);
  sessionStorage.clear();
});

describe('Ladezustand (design-system.md 8)', () => {
  it('zeigt je ausgewaehlter Leistung eine Platzhalterkarte, bis das Ergebnis da ist', async () => {
    // Die Auswahl kommt aus dem Wizard-State im sessionStorage
    sessionStorage.setItem(
      'eligibilitycheck.wizard',
      JSON.stringify({
        schritt: 3,
        eingaben: { personen: [{ id: 'p1', rolle: 'ich' }] },
        interessierendeSysteme: ['wohngeld'],
      }),
    );
    let antworte: (antwort: PruefungResponse) => void = () => {};
    fuehrePruefungDurch.mockReturnValue(new Promise((fertig) => (antworte = fertig)));
    zeige();

    expect(screen.getByRole('status')).toHaveTextContent('Wir rechnen');
    expect(screen.getByRole('heading', { name: 'Dein Ergebnis' }).parentElement).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Wohngeld' })).toBeInTheDocument();

    antworte(ANTWORT);
    expect(await screen.findByText('Anspruch wahrscheinlich')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Antragswege (SPEC.md 6.5.6)', () => {
  it('waehlt den Online-Antrag nach dem Bundesland aus den Angaben', async () => {
    sessionStorage.setItem(
      'eligibilitycheck.wizard',
      JSON.stringify({
        schritt: 3,
        eingaben: { personen: [{ id: 'p1', rolle: 'ich' }], bundesland: 'BE' },
        interessierendeSysteme: ['elterngeld'],
      }),
    );
    fuehrePruefungDurch.mockResolvedValue({
      ...ANTWORT,
      ergebnisse: [ergebnis('elterngeld', 'ja')],
    });
    zeige();
    expect(await screen.findByRole('link', { name: /Antrag online ausfüllen/ })).toHaveAttribute(
      'href',
      'https://www.mein-elterngeldantrag.de/',
    );
  });
});

describe('Oertlicher Antragsweg (architektur.md 8.4)', () => {
  const fetchMock = vi.fn();
  const PVOG = {
    quelle: 'pvog',
    onlineAntraege: [],
    stelle: { name: 'Amt Eidertal – Sozialamt' },
    formulare: [],
  };
  const GEMEINDEN = {
    plz: '24113',
    mietstufeEindeutig: true,
    gemeinden: [
      { ags: '01002000', name: 'Kiel', kreis: '', land: 'Schleswig-Holstein', mietstufe: 4 },
      {
        ags: '01058107',
        name: 'Molfsee',
        kreis: 'Rendsburg-Eckernförde',
        land: 'Schleswig-Holstein',
        mietstufe: 4,
      },
    ],
  };
  const json = (body: unknown) => ({ ok: true, status: 200, json: () => Promise.resolve(body) });
  const antragswegAufrufe = () =>
    fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.includes('antragsweg'));

  function wizard(eingaben: Record<string, unknown>) {
    sessionStorage.setItem(
      'eligibilitycheck.wizard',
      JSON.stringify({
        schritt: 3,
        eingaben: { personen: [{ id: 'p1', rolle: 'ich' }], bundesland: 'SH', ...eingaben },
        interessierendeSysteme: ['wohngeld', 'wbs'],
      }),
    );
  }

  beforeEach(() => {
    vergissAntragswege();
    fetchMock.mockReset();
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(json(url.includes('gemeinden') ? GEMEINDEN : PVOG)),
    );
    vi.stubGlobal('fetch', fetchMock);
    fuehrePruefungDurch.mockResolvedValue({
      ...ANTWORT,
      ergebnisse: [ergebnis('wohngeld', 'ja'), ergebnis('wbs', 'vielleicht')],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('fragt bei mehreren Gemeinden erst nach, statt zu raten — eine Antwort fuer alle Karten', async () => {
    wizard({ plz: '24113' });
    zeige();

    const fragen = await screen.findAllByLabelText('In welcher Gemeinde wohnst du?');
    expect(fragen).toHaveLength(2);
    // Bis dahin der allgemeine Weg, und noch keine Anfrage ans Verzeichnis
    expect(screen.getAllByRole('link', { name: /Zuständige Stelle finden/ })).toHaveLength(2);
    expect(antragswegAufrufe()).toEqual([]);

    await userEvent.selectOptions(fragen[0]!, '01058107');
    expect(await screen.findAllByText('Amt Eidertal – Sozialamt')).toHaveLength(2);
    expect(antragswegAufrufe()).toEqual([
      '/api/v1/referenz/antragsweg?system=wohngeld&ags=01058107',
      '/api/v1/referenz/antragsweg?system=wbs&ags=01058107',
    ]);
  });

  it('nimmt die Gemeinde aus dem Wizard, wenn er schon gefragt hat', async () => {
    wizard({ plz: '24113', gemeindeschluessel: '01002000' });
    zeige();

    expect(await screen.findAllByText('Amt Eidertal – Sozialamt')).toHaveLength(2);
    expect(screen.queryByLabelText('In welcher Gemeinde wohnst du?')).toBeNull();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('gemeinden'))).toBe(false);
  });

  it('schlaegt nichts nach, wenn keine Karte oertliche Links zeigt', async () => {
    wizard({ plz: '24113' });
    fuehrePruefungDurch.mockResolvedValue({
      ...ANTWORT,
      ergebnisse: [ergebnis('wohngeld', 'nein'), ergebnis('wbs', 'nicht_pruefbar')],
    });
    zeige();

    await screen.findAllByRole('heading', { name: 'Wohngeld' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Fehler beim Rechnen', () => {
  it('versucht es bei Verbindungsabbruch erneut — mit denselben Angaben', async () => {
    fuehrePruefungDurch.mockRejectedValueOnce(new NetzwerkFehler());
    zeige();

    expect(await screen.findByRole('alert')).toHaveTextContent(/An deinen Angaben liegt es nicht/);
    await userEvent.click(screen.getByRole('button', { name: 'Noch einmal versuchen' }));

    expect(await screen.findByText('Anspruch wahrscheinlich')).toBeInTheDocument();
    expect(fuehrePruefungDurch).toHaveBeenCalledTimes(2);
    const [erster, zweiter] = fuehrePruefungDurch.mock.calls;
    expect(zweiter![0]).toEqual(erster![0]);
  });

  it('bietet bei abgelehnten Angaben keinen sinnlosen zweiten Versuch an', async () => {
    fuehrePruefungDurch.mockRejectedValueOnce(
      new ApiFehler({ type: '/probleme/validierung', title: 'x', status: 422 }, 422),
    );
    zeige();

    expect(await screen.findByRole('alert')).toHaveTextContent(/Prüfe sie bitte noch einmal/);
    expect(screen.queryByRole('button', { name: 'Noch einmal versuchen' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Angaben ändern' })).toHaveClass('btn-primaer');
  });
});

describe('Druckansicht des Reports (design-system.md 8)', () => {
  it('druckt ueber den Browser, ohne Server-PDF', async () => {
    const drucke = vi.spyOn(window, 'print').mockImplementation(() => {});
    zeige();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Drucken oder als PDF speichern' }),
    );
    expect(drucke).toHaveBeenCalledOnce();
  });

  it('klappt "Auch geprueft" fuer den Druck auf und danach wieder zu', async () => {
    zeige();
    const block = (await screen.findByText(/Auch geprüft/)).closest('details')!;
    expect(block.open).toBe(false);

    // Auch Strg+P loest beforeprint aus — nicht nur die Schaltflaeche
    fireEvent(window, new Event('beforeprint'));
    expect(block.open).toBe(true);
    fireEvent(window, new Event('afterprint'));
    expect(block.open).toBe(false);
  });
});

describe('Folgeleistungen (SPEC.md 6.5.7)', () => {
  const RUNDFUNK = {
    id: 'rundfunkbeitrag',
    ausgeloestDurch: ['buergergeld'],
    link: 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen',
    haertefall: false,
    beitrag: { monatlichCent: 1836, stand: '2026-12-19' },
    rueckwirkungJahre: 3,
  } as const;

  it('zeigt den Block unter den Ergebniskarten, auch fuer den Druck mit ausgeschriebener Adresse', async () => {
    fuehrePruefungDurch.mockResolvedValue({
      ...ANTWORT,
      ergebnisse: [ergebnis('buergergeld', 'ja')],
      folgeleistungen: [RUNDFUNK],
    });
    zeige();

    const block = await screen.findByRole('region', { name: 'Das kann noch dazukommen' });
    const karte = screen.getByRole('heading', { level: 3, name: 'Neue Grundsicherung' });
    // Unter den Karten: Der Block folgt im Dokument der letzten Ergebniskarte
    expect(karte.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      within(block).getByRole('heading', { level: 3, name: 'Befreiung vom Rundfunkbeitrag' }),
    ).toBeVisible();
    expect(
      within(block).getByText(`Befreiung beim Beitragsservice beantragen: ${RUNDFUNK.link}`),
    ).toHaveClass('nur-druck');
  });

  it('fehlt, wenn die API keine Hinweise liefert', async () => {
    zeige();
    await screen.findByText('Anspruch wahrscheinlich');
    expect(screen.queryByRole('region', { name: 'Das kann noch dazukommen' })).toBeNull();
    expect(screen.queryByText('Das kann noch dazukommen')).toBeNull();
  });
});
