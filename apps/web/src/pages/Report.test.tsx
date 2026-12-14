import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import type { EligibilityResult, PruefungResponse } from '@eligibilitycheck/shared';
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

vi.mock('../api/pruefung.js', () => ({ fuehrePruefungDurch: vi.fn(async () => ANTWORT) }));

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
