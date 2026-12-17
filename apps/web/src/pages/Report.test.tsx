import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import type { EligibilityResult, PruefungResponse } from '@eligibilitycheck/shared';
import { ApiFehler, NetzwerkFehler } from '../api/api-client.js';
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
