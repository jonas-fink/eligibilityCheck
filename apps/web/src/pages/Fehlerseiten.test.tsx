import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { WizardProvider } from '../context/wizard-context.js';
import { routen } from '../routes.js';
import { i18n } from '../shared/i18n.js';

function zeige(baum: RouteObject[], pfad: string) {
  render(
    <I18nextProvider i18n={i18n}>
      <WizardProvider>
        <RouterProvider router={createMemoryRouter(baum, { initialEntries: [pfad] })} />
      </WizardProvider>
    </I18nextProvider>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe('Fehlerseiten', () => {
  it('zeigt bei einer unbekannten Adresse "gibt es nicht" — mit Rahmen und Weg zurueck', () => {
    zeige(routen, '/gibt-es-nicht');
    expect(screen.getByRole('heading', { name: 'Diese Seite gibt es nicht.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Zur Startseite' })).toHaveAttribute('href', '/');
    // Der Rahmen bleibt: Fusszeile mit Datenquellen (Pflicht, SPEC.md 5.2)
    expect(screen.getByRole('link', { name: 'Datenquellen' })).toBeInTheDocument();
  });

  it('faengt einen Absturz ab und zeigt nie die Fehlermeldung selbst', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React meldet den Wurf laut
    const [wurzel] = routen;
    const Wirft = () => {
      throw new Error('geheime Angabe 1234');
    };
    // Derselbe Rahmen und dasselbe errorElement wie in der App, nur mit einer Seite, die wirft
    zeige(
      [
        {
          element: wurzel!.element,
          errorElement: wurzel!.errorElement,
          children: [{ path: '/', element: <Wirft /> }],
        },
      ],
      '/',
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Hier ist etwas schiefgelaufen.');
    expect(screen.getByRole('button', { name: 'Seite neu laden' })).toBeInTheDocument();
    expect(screen.queryByText(/geheime Angabe/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Datenquellen' })).toBeInTheDocument();
  });
});
