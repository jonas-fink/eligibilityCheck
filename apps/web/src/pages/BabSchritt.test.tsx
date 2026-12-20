import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { PruefungRequestWire } from '@eligibilitycheck/shared';
import { WizardProvider, neuePerson, type PersonEingaben } from '../context/wizard-context.js';
import { i18n } from '../shared/i18n.js';
import { Report } from './Report.js';
import { Wizard } from './Wizard.js';

const fuehrePruefungDurch = vi.hoisted(() => vi.fn());
vi.mock('../api/pruefung.js', () => ({ fuehrePruefungDurch }));
vi.mock('../api/referenz.js', () => ({
  ladeGemeinden: () => Promise.resolve({ plz: '24113', gemeinden: [], mietstufeEindeutig: true }),
}));

const ich: PersonEingaben = {
  ...neuePerson('ich', 'p1'),
  geburtsdatum: '2005-03-01',
  erwerbsstatusPrimaer: 'ausbildung',
  bruttoMonatlich: '1000',
  nettoMonatlich: '780',
};

/** Startet im Schritt "Auswahl", wie BafoegSchritt.test.tsx — ohne `bab`, wie eine alte Session */
function zeige() {
  sessionStorage.setItem(
    'eligibilitycheck.wizard',
    JSON.stringify({
      // Schritt ohne Auswahl, wie ein Tab von vor der neuen Reihenfolge: beginnt beim Kartenbrett
      schritt: 3,
      eingaben: {
        personen: [ich],
        plz: '24113',
        wohnort: 'Kiel',
        gemeindeschluessel: '',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmiete: '400',
        nebenkosten: '50',
        heizkosten: '50',
        wohnflaeche: '30',
      },
      interessierendeSysteme: [],
    }),
  );
  render(
    <I18nextProvider i18n={i18n}>
      <WizardProvider>
        <MemoryRouter initialEntries={['/pruefung']}>
          <Routes>
            <Route path="/pruefung" element={<Wizard />} />
            <Route path="/ergebnis" element={<Report />} />
          </Routes>
        </MemoryRouter>
      </WizardProvider>
    </I18nextProvider>,
  );
  return userEvent.setup();
}

const waehle = (nutzer: UserEvent, frage: RegExp, antwort: RegExp | string) => {
  const feld = screen.getByLabelText(frage);
  const option = Array.from((feld as HTMLSelectElement).options).find((o) =>
    typeof antwort === 'string' ? o.text === antwort : antwort.test(o.text),
  );
  return nutzer.selectOptions(feld, option!);
};
const knopf = (name: string) => screen.getByRole('button', { name });
/** Von der Auswahl durch Haushalt, Einkommen und Wohnen (schon ausgefuellt) in den Zusatzschritt */
const bisZumZusatzschritt = async (nutzer: UserEvent) => {
  for (let i = 0; i < 4; i++) await nutzer.click(knopf('Weiter'));
};
const gesendet = () => fuehrePruefungDurch.mock.calls[0]![0] as PruefungRequestWire;
const ART = /Was für eine Ausbildung/;

describe('BAB-Schritt', () => {
  beforeEach(() => {
    sessionStorage.clear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue({
      ergebnisse: [],
      rechtsstandVersion: '2026-01',
      rechtsstandAktuell: true,
    });
  });

  it('erscheint nur mit BAB; schulisch: Hinweis aufs BAföG, keine weitere Frage', async () => {
    const nutzer = zeige();
    await nutzer.click(screen.getByRole('checkbox', { name: 'Berufsausbildungsbeihilfe' }));
    expect(screen.getByText('Schritt 1 von 5')).toBeInTheDocument();
    await bisZumZusatzschritt(nutzer);
    expect(screen.getByRole('heading', { name: /Ausbildung im Betrieb/ })).toBeInTheDocument();
    expect(knopf('Ergebnis anzeigen')).toBeDisabled();

    await waehle(nutzer, ART, /^Schulische Ausbildung/);
    expect(screen.getByText(/sondern BAföG/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Wo wohnst du/)).toBeNull();
    expect(knopf('Ergebnis anzeigen')).toBeEnabled();
  });

  it('fragt nur, was zaehlt, und schickt Euro statt Cent', async () => {
    const nutzer = zeige();
    await nutzer.click(screen.getByRole('checkbox', { name: 'Berufsausbildungsbeihilfe' }));
    await bisZumZusatzschritt(nutzer);
    await waehle(nutzer, ART, /^Ausbildung in einem Betrieb/);
    await waehle(nutzer, /Wo wohnst du/, 'Nicht bei meinen Eltern');
    await waehle(nutzer, /Wohnheim oder Internat/, 'Nein');
    await waehle(nutzer, /erste Berufsausbildung/, 'Ja');
    await nutzer.type(screen.getByLabelText(/Wann hat die Ausbildung begonnen/), '2026-08-01');
    await waehle(nutzer, /Staatsangehörigkeit/, 'Deutsch');
    await waehle(nutzer, /mehr als zwei Stunden/, 'Ja');
    // Ab 18: keine Fragen nach den Ausnahmen des § 60 Abs. 2
    expect(screen.queryByLabelText(/schwerwiegenden Gründen/)).toBeNull();
    expect(screen.queryByLabelText(/schon einmal verheiratet/)).toBeNull();
    await waehle(nutzer, /Weißt du, was deine Fahrten/, 'Ja');
    await nutzer.type(screen.getByLabelText(/Fahrkosten zu Betrieb/), '49');
    await nutzer.type(screen.getByLabelText(/Fahrt zu deinen Eltern und zurück/), '40,50');
    // Der Nebenjob ist freiwillig
    expect(screen.getByLabelText(/Nebenjob/)).toBeInTheDocument();
    await waehle(
      nutzer,
      /Was trifft auf deine Eltern zu/,
      'Beide sind verstorben oder unauffindbar',
    );

    await nutzer.click(knopf('Ergebnis anzeigen'));
    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    expect(gesendet().systemSpecificAnswers!.bab).toEqual({
      personId: 'p1',
      art: 'betrieblich',
      wohnen: 'eigene',
      wohnheim: false,
      ersteAusbildung: 'ja',
      beginn: '2026-08-01',
      staatsangehoerigkeit: 'deutsch',
      weitWeg: 'ja',
      fahrkosten: { bekannt: true, monatCent: '49' },
      heimfahrtCent: '40,50',
      eltern: { situation: 'keine', teile: [], geschwisterInAusbildung: 0, geschwisterSonstige: 0 },
    });
  });
});
