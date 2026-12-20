import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PruefungRequestSchema, type PruefungRequestWire } from '@eligibilitycheck/shared';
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
  erwerbsstatusPrimaer: 'studium',
  bruttoMonatlich: '0',
  nettoMonatlich: '0',
};

/** Startet im Schritt "Auswahl"; die Schritte davor pruefen die Tests in Wizard.test.tsx */
function zeige(...weitere: PersonEingaben[]) {
  sessionStorage.setItem(
    'eligibilitycheck.wizard',
    JSON.stringify({
      // Schritt ohne Auswahl, wie ein Tab von vor der neuen Reihenfolge: beginnt beim Kartenbrett
      schritt: 3,
      // ohne `bafoeg`: wie eine Session von vor dem Schritt
      eingaben: {
        personen: [ich, ...weitere],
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
const bafoegAuswaehlen = async (nutzer: UserEvent) => {
  await nutzer.click(screen.getByRole('checkbox', { name: 'BAföG' }));
  await bisZumZusatzschritt(nutzer);
};
const gesendet = () => fuehrePruefungDurch.mock.calls[0]![0] as PruefungRequestWire;

const ART = /Welche Schule oder Hochschule/;
const BEGINN = /Wann hat die Ausbildung begonnen/;

async function bisZuDenEltern(nutzer: UserEvent) {
  await waehle(nutzer, ART, /^Universität/);
  await waehle(nutzer, /Wo wohnst du/, 'Nicht bei meinen Eltern');
  await nutzer.type(screen.getByLabelText(BEGINN), '2024-10-01');
  await waehle(nutzer, /krankenversichert/, /Studierende/);
  await waehle(nutzer, /Staatsangehörigkeit/, 'Deutsch');
  await waehle(nutzer, /dein erstes Studium/, 'Ja');
  await waehle(nutzer, /mehrere Jahre gearbeitet/, 'Nein');
}

describe('BAföG-Schritt', () => {
  beforeEach(() => {
    sessionStorage.clear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue({
      ergebnisse: [],
      rechtsstandVersion: '2026-01',
      rechtsstandAktuell: true,
    });
  });

  it('erscheint nur, wenn BAföG ausgewaehlt ist; sonst gehen keine Antworten mit', async () => {
    const nutzer = zeige();
    expect(screen.getByText('Schritt 1 von 4')).toBeInTheDocument();
    await nutzer.click(screen.getByRole('checkbox', { name: 'BAföG' }));
    expect(screen.getByText('Schritt 1 von 5')).toBeInTheDocument();
    expect(knopf('Weiter')).toBeEnabled();

    await nutzer.click(screen.getByRole('checkbox', { name: 'BAföG' }));
    await nutzer.click(screen.getByRole('checkbox', { name: 'Wohngeld' }));
    // Ohne Zusatzschritt endet der Wizard beim Wohnen
    for (let i = 0; i < 3; i++) await nutzer.click(knopf('Weiter'));
    await nutzer.click(knopf('Ergebnis anzeigen'));
    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    expect(gesendet().systemSpecificAnswers).not.toHaveProperty('bafoeg');
  });

  it('fragt nur, was zaehlt, und schickt Euro statt Cent', async () => {
    const nutzer = zeige();
    await bafoegAuswaehlen(nutzer);
    expect(screen.getByRole('heading', { name: /Schule oder dem Studium/ })).toHaveFocus();
    // Eine Person: keine Frage nach dem Wer; ohne Schulart keine weiteren Fragen
    expect(screen.queryByLabelText(/Wer geht zur Schule/)).toBeNull();
    expect(screen.queryByLabelText(BEGINN)).toBeNull();
    expect(knopf('Ergebnis anzeigen')).toBeDisabled();

    await bisZuDenEltern(nutzer);
    await waehle(nutzer, /auf deine Eltern/, 'Sie sind verheiratet und leben zusammen');
    expect(screen.queryByLabelText(/Geschwister studieren/)).toBeNull();
    await waehle(nutzer, /Elternteil 1: Kennst du/, 'Ja');
    expect(screen.getByLabelText(/Elternteil 1: Kennst du/)).toHaveAccessibleDescription(
      /Einkommensteuerbescheid/,
    );
    await waehle(nutzer, /Elternteil 1: Was war/, 'Angestellt');
    const einkuenfte = screen.getByLabelText(/Elternteil 1: Summe der Einkünfte/);
    await nutzer.type(einkuenfte, '45.000');
    await nutzer.type(screen.getByLabelText(/Elternteil 1: Einkommensteuer/), '4200,50');
    await waehle(nutzer, /Elternteil 2: Kennst du/, 'Weiß ich nicht');
    await nutzer.type(screen.getByLabelText(/Geschwister studieren/), '1');
    await nutzer.type(screen.getByLabelText(/weitere Geschwister/), '0');

    // Tausenderpunkt: Fehler am Feld, nicht erst beim Server
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect(einkuenfte).toHaveAttribute('aria-invalid', 'true');
    expect(einkuenfte).toHaveFocus();
    await nutzer.clear(einkuenfte);
    await nutzer.type(einkuenfte, '45000');
    await nutzer.click(knopf('Ergebnis anzeigen'));

    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    expect(gesendet().systemSpecificAnswers!.bafoeg).toMatchObject({
      personId: 'p1',
      ausbildungsart: 'hochschule',
      wohnen: 'eigene',
      eltern: {
        situation: 'verheiratetZusammen',
        teile: [
          { bekannt: true, einkuenfteJahrCent: '45000', steuernJahrCent: '4200,50' },
          { bekannt: false },
        ],
        geschwisterInAusbildung: 1,
        geschwisterSonstige: 0,
      },
    });
    // Der Server nimmt genau das an und wandelt einmal in Cent
    const { eltern } = PruefungRequestSchema.parse(gesendet()).systemSpecificAnswers!.bafoeg!;
    expect(eltern!.teile[0]).toMatchObject({
      einkuenfteJahrCent: 4500000,
      steuernJahrCent: 420050,
    });
  });

  it('klare Absage: nach "Teilzeit" keine weitere Frage', async () => {
    const nutzer = zeige();
    await bafoegAuswaehlen(nutzer);
    await waehle(nutzer, ART, /Teilzeit/);
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    await nutzer.click(knopf('Ergebnis anzeigen'));
    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    expect(PruefungRequestSchema.safeParse(gesendet()).success).toBe(true);
  });

  it('mehrere in Ausbildung: fragt fuer wen; ein Kind im Haushalt nicht nach der Wohnung', async () => {
    const nutzer = zeige({ ...neuePerson('kind', 'k1'), geburtsdatum: '2010-01-01' });
    await bafoegAuswaehlen(nutzer);
    expect(screen.queryByLabelText(ART)).toBeNull();
    await waehle(nutzer, /Wer geht zur Schule/, 'Kind 1');
    expect(screen.getByText(/Die Fragen gelten für: Kind 1/)).toBeInTheDocument();
    await waehle(nutzer, ART, /^Berufsfachschule mit Berufsabschluss/);
    expect(screen.queryByLabelText(/Wo wohnst du/)).toBeNull();
    expect(screen.queryByLabelText(/dein erstes Studium/)).toBeNull();
  });

  it('ab 30 bei Beginn keine Fragen nach den Eltern, ab 45 nach den Ausnahmen', async () => {
    const nutzer = zeige();
    await bafoegAuswaehlen(nutzer);
    await waehle(nutzer, ART, /^Universität/);
    const beginn = screen.getByLabelText(BEGINN);
    await nutzer.type(beginn, '2035-03-01');
    expect(screen.queryByLabelText(/mehrere Jahre gearbeitet/)).toBeNull();
    await nutzer.clear(beginn);
    await nutzer.type(beginn, '2050-03-01');
    expect(screen.getByLabelText(/eine dieser Ausnahmen/)).toBeInTheDocument();
  });
});
