import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../shared/i18n.js';
import { DesignSchalter } from './DesignSchalter.js';

// jsdom bringt keinen localStorage mit — ein Spion reicht hier
const speicher = { setItem: vi.fn(), removeItem: vi.fn(), getItem: vi.fn() };
Object.defineProperty(globalThis, 'localStorage', { value: speicher, writable: true });

afterEach(() => {
  delete document.documentElement.dataset.theme;
  vi.clearAllMocks();
});

describe('DesignSchalter', () => {
  it('wechselt ins helle Design und zurueck und merkt sich die Wahl', async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <DesignSchalter />
      </I18nextProvider>,
    );
    const schalter = screen.getByRole('button', { name: 'Helles Design' });
    // Dunkel ist der Standard
    expect(schalter).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(schalter);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(schalter).toHaveAttribute('aria-pressed', 'true');
    expect(speicher.setItem).toHaveBeenCalledWith('eligibilitycheck.design', 'hell');

    await userEvent.click(schalter);
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(speicher.removeItem).toHaveBeenCalledWith('eligibilitycheck.design');
  });
});
