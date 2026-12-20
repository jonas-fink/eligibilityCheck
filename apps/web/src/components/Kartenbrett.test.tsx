import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { SYSTEM_KEYS, type SystemKey } from '@eligibilitycheck/shared';
import { Kartenbrett } from './Kartenbrett.js';
import { i18n } from '../shared/i18n.js';

function Brett() {
  const [gewaehlt, setGewaehlt] = useState<SystemKey[]>([]);
  return (
    <I18nextProvider i18n={i18n}>
      <Kartenbrett
        gewaehlt={gewaehlt}
        umschalten={(s) =>
          setGewaehlt((alt) => (alt.includes(s) ? alt.filter((x) => x !== s) : [...alt, s]))
        }
      />
    </I18nextProvider>
  );
}

it('laesst sich per Tastatur bedienen; Platz und Fokus bleiben, die Zahl wird vorgelesen', async () => {
  const nutzer = userEvent.setup();
  const { container } = render(<Brett />);
  const namen = () => screen.getAllByRole('checkbox').map((k) => k.getAttribute('aria-labelledby'));
  const vorher = namen();
  expect(vorher).toHaveLength(SYSTEM_KEYS.length);
  expect(screen.getByRole('status')).toHaveTextContent('Noch nichts ausgewählt');

  await nutzer.tab();
  await nutzer.keyboard(' ');
  await nutzer.tab();
  await nutzer.keyboard(' ');
  expect(screen.getByRole('status')).toHaveTextContent('2 ausgewählt');
  expect(container.querySelectorAll('.faecher > span')).toHaveLength(2);
  expect(screen.getAllByRole('checkbox')[1]).toHaveFocus();
  expect(namen()).toEqual(vorher);

  await nutzer.keyboard(' ');
  expect(screen.getByRole('status')).toHaveTextContent('1 ausgewählt');
});

it('teilt die Karten nur beim ersten Oeffnen aus, nicht beim Zurueckblaettern', async () => {
  // Eigenes Modul, damit der Merker nicht vom Test darueber abhaengt
  vi.resetModules();
  const { Kartenbrett: Frisch } = await import('./Kartenbrett.js');
  const zeige = () => render(<Frisch gewaehlt={[]} umschalten={() => {}} />);
  const erst = zeige();
  expect(erst.container.querySelector('[data-austeilen]')).not.toBeNull();
  erst.unmount();
  expect(zeige().container.querySelector('[data-austeilen]')).toBeNull();
});
