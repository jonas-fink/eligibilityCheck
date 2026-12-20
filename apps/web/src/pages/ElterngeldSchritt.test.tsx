import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  geburtsdatum: '1995-03-01',
  bruttoMonatlich: '0',
  nettoMonatlich: '0',
};
const partner: PersonEingaben = { ...ich, id: 'p2', rolle: 'partner' };
const kind = (geburtsdatum: string, id = 'k1'): PersonEingaben => ({
  ...neuePerson('kind', id),
  geburtsdatum,
});

/** Startet im Schritt "Auswahl" */
function zeige(...weitere: PersonEingaben[]) {
  sessionStorage.setItem(
    'eligibilitycheck.wizard',
    JSON.stringify({
      // Schritt ohne Auswahl, wie ein Tab von vor der neuen Reihenfolge: beginnt beim Kartenbrett
      schritt: 3,
      // ohne `elterngeld`: wie eine Session von vor dem Schritt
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
        wohnflaeche: '50',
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

const waehle = (nutzer: UserEvent, frage: RegExp, antwort: RegExp) => {
  const feld = screen.getByLabelText<HTMLSelectElement>(frage);
  const option = Array.from(feld.options).find((o) => antwort.test(o.text));
  return nutzer.selectOptions(feld, option!);
};
const knopf = (name: string) => screen.getByRole('button', { name });
/** Von der Auswahl durch Haushalt, Einkommen und Wohnen (schon ausgefuellt) in den Zusatzschritt */
const bisZumZusatzschritt = async (nutzer: UserEvent) => {
  for (let i = 0; i < 4; i++) await nutzer.click(knopf('Weiter'));
};
const auswaehlen = async (nutzer: UserEvent) => {
  await nutzer.click(screen.getByRole('checkbox', { name: 'Elterngeld' }));
  await bisZumZusatzschritt(nutzer);
};
const gesendet = async () => {
  await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
  return fuehrePruefungDurch.mock.calls[0]![0] as PruefungRequestWire;
};

const PERSON = /Für wen sollen wir/;
const LAUFEND = /Bekommt schon jemand/;
const GRENZE = /über 175.000 Euro/;
const STUNDEN = /Wie viele Stunden/;
const AUSNAHME = /Kindertagespflege/;
const VORHER = /Lohn hattest du vor der Geburt/;
const NACHHER = /Lohn bekommst du netto/;
const VARIANTE = /Welches Elterngeld/;

async function bisZumLohn(nutzer: UserEvent, stunden: string) {
  await waehle(nutzer, LAUFEND, /^Nein/);
  await waehle(nutzer, GRENZE, /^Nein/);
  await nutzer.type(screen.getByLabelText(STUNDEN), stunden);
  await waehle(nutzer, /Staatsangehörigkeit/, /^Ja/);
  await waehle(nutzer, /Woher kam/, /^Nur Lohn/);
  await waehle(nutzer, /eine dieser Leistungen/, /^Nein/);
}

describe('Elterngeld-Schritt', () => {
  beforeEach(() => {
    // Welche Fragen kommen, haengt am Alter des Kindes
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T12:00:00Z') });
    sessionStorage.clear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue({
      ergebnisse: [],
      rechtsstandVersion: '2026-01',
      rechtsstandAktuell: true,
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('erscheint nur, wenn Elterngeld ausgewaehlt ist; mit BAföG kommen beide Schritte', async () => {
    const nutzer = zeige(kind('2026-05-10'));
    const elterngeld = screen.getByRole('checkbox', { name: 'Elterngeld' });
    expect(screen.getByText('Schritt 1 von 4')).toBeInTheDocument();
    await nutzer.click(elterngeld);
    expect(screen.getByText('Schritt 1 von 5')).toBeInTheDocument();
    await nutzer.click(screen.getByRole('checkbox', { name: 'BAföG' }));
    expect(screen.getByText('Schritt 1 von 6')).toBeInTheDocument();

    await nutzer.click(screen.getByRole('checkbox', { name: 'BAföG' }));
    await nutzer.click(elterngeld);
    await nutzer.click(screen.getByRole('checkbox', { name: 'Wohngeld' }));
    // Ohne Zusatzschritt endet der Wizard beim Wohnen
    for (let i = 0; i < 3; i++) await nutzer.click(knopf('Weiter'));
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect((await gesendet()).systemSpecificAnswers).not.toHaveProperty('elterngeld');
  });

  it('fragt Schritt fuer Schritt, meldet Fehler am Feld und schickt Euro statt Cent', async () => {
    const nutzer = zeige(kind('2026-05-10'));
    await auswaehlen(nutzer);
    expect(screen.getByRole('heading', { name: /Baby/ })).toHaveFocus();
    expect(screen.getByText(/geboren am 10. Mai 2026/)).toBeInTheDocument();
    // Ein Erwachsener, ein Kind: weder "fuer wen" noch "Zwillinge"
    expect(screen.queryByLabelText(PERSON)).toBeNull();
    expect(screen.queryByLabelText(/Zwillinge/)).toBeNull();
    expect(screen.queryByLabelText(GRENZE)).toBeNull();

    await bisZumLohn(nutzer, '20,5');
    expect(screen.getByLabelText(/im Jahr 2025 über/)).toBeInTheDocument();
    await waehle(nutzer, /Mutterschaftsgeld von der/, /^Nein/);
    const vorher = screen.getByLabelText(VORHER);
    expect(vorher).toHaveAccessibleDescription(/Mai 2025 bis April 2026/);
    expect(vorher).toHaveAccessibleDescription(/Weihnachtsgeld/);
    await nutzer.type(vorher, '2.102,50');
    await nutzer.type(screen.getByLabelText(NACHHER), '1002,50');
    expect(knopf('Ergebnis anzeigen')).toBeDisabled();
    await waehle(nutzer, VARIANTE, /^ElterngeldPlus/);

    // Tausenderpunkt: Fehler am Feld, nicht erst beim Server
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect(vorher).toHaveAttribute('aria-invalid', 'true');
    expect(vorher).toHaveFocus();
    await nutzer.clear(vorher);
    await nutzer.type(vorher, '2102,50');
    await nutzer.click(knopf('Ergebnis anzeigen'));

    const anfrage = await gesendet();
    expect(anfrage.systemSpecificAnswers!.elterngeld).toEqual({
      personId: 'p1',
      laufend: 'nein',
      einkommenUeberGrenze: 'nein',
      wochenstunden: 20.5,
      aufenthaltGesichert: true,
      einkommensart: 'nurLohn',
      andereLeistung: 'keine',
      mutterschaftsgeld: false,
      nettoVorherCent: '2102,50',
      nettoNachherCent: '1002,50',
      variante: 'plus',
    });
    // Der Server nimmt genau das an und wandelt einmal in Cent
    expect(PruefungRequestSchema.parse(anfrage).systemSpecificAnswers!.elterngeld).toMatchObject({
      nettoVorherCent: 210250,
      nettoNachherCent: 100250,
    });
  });

  it('Stunden: 0 ohne Frage nach dem Lohn danach, ueber 32 mit Ausnahme, Unsinn als Fehler', async () => {
    const nutzer = zeige(kind('2026-05-10'));
    await auswaehlen(nutzer);
    await bisZumLohn(nutzer, '0');
    expect(screen.getByLabelText(VORHER)).toBeInTheDocument();
    expect(screen.queryByLabelText(NACHHER)).toBeNull();

    const stunden = screen.getByLabelText(STUNDEN);
    await nutzer.clear(stunden);
    await nutzer.type(stunden, '32');
    expect(screen.queryByLabelText(AUSNAHME)).toBeNull();
    expect(screen.getByLabelText(NACHHER)).toBeInTheDocument();
    await nutzer.clear(stunden);
    await nutzer.type(stunden, '90');
    // Klare Absage: nichts weiter
    await waehle(nutzer, AUSNAHME, /^Nein/);
    expect(screen.queryByLabelText(VORHER)).toBeNull();
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect(stunden).toHaveAttribute('aria-invalid', 'true');
    expect(stunden).toHaveAccessibleDescription(/zwischen 0 und 80/);
    await nutzer.clear(stunden);
    await nutzer.type(stunden, '40');
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect((await gesendet()).systemSpecificAnswers!.elterngeld).toMatchObject({
      wochenstunden: 40,
      stundenAusnahme: false,
    });
  });

  it('Paar mit Zwillingen: fragt fuer wen und nach den Mehrlingen', async () => {
    const nutzer = zeige(partner, kind('2026-05-10'), kind('2026-05-10', 'k2'));
    await auswaehlen(nutzer);
    expect(screen.queryByLabelText(LAUFEND)).toBeNull();
    await waehle(nutzer, PERSON, /Partner/);
    expect(screen.getByText(/Die Fragen gelten für/)).toBeInTheDocument();
    await waehle(nutzer, LAUFEND, /^Nein/);
    await waehle(nutzer, /Zwillinge/, /^Ja/);
    await waehle(nutzer, GRENZE, /^Ja/);
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect((await gesendet()).systemSpecificAnswers!.elterngeld).toEqual({
      personId: 'p2',
      laufend: 'nein',
      mehrlinge: true,
      einkommenUeberGrenze: 'ja',
    });
  });

  it('ohne Kind im passenden Alter: keine Fragen, aber der Weg zum Ergebnis ist frei', async () => {
    const nutzer = zeige(kind('2020-05-10'));
    await auswaehlen(nutzer);
    expect(screen.getByText(/kein Kind eingetragen/)).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).toBeNull();
    await nutzer.click(knopf('Ergebnis anzeigen'));
    expect((await gesendet()).systemSpecificAnswers).not.toHaveProperty('elterngeld');
  });

  it('Geburt ab November 2027: erklaert, warum es keine Fragen gibt', async () => {
    vi.setSystemTime(new Date('2027-11-15T12:00:00Z'));
    const nutzer = zeige(kind('2027-11-01'));
    await auswaehlen(nutzer);
    expect(screen.getByText(/noch nicht beschlossen/)).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('aeltere Kinder: im 19. Lebensmonat entscheidet, ob schon Elterngeld laeuft', async () => {
    const nutzer = zeige(kind('2025-06-10'));
    await auswaehlen(nutzer);
    await waehle(nutzer, LAUFEND, /^Nein/);
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    expect(knopf('Ergebnis anzeigen')).toBeEnabled();
    await waehle(nutzer, LAUFEND, /^Ja, ich/);
    await waehle(nutzer, GRENZE, /^Nein/);
    await nutzer.type(screen.getByLabelText(STUNDEN), '0');
    await waehle(nutzer, /Staatsangehörigkeit/, /^Ja/);
    await waehle(nutzer, /Woher kam/, /^Nur Lohn/);
    await waehle(nutzer, /eine dieser Leistungen/, /^Nein/);
    // Nur noch ElterngeldPlus moeglich
    expect(screen.getByLabelText(VORHER)).toBeInTheDocument();
    expect(screen.queryByLabelText(VARIANTE)).toBeNull();
    expect(screen.queryByLabelText(/Mutterschaftsgeld von der/)).toBeNull();
  });

  it('im 18. Lebensmonat geht ein neuer Antrag noch, aber nur auf ElterngeldPlus', async () => {
    const nutzer = zeige(kind('2025-07-10'));
    await auswaehlen(nutzer);
    await waehle(nutzer, LAUFEND, /^Nein/);
    await waehle(nutzer, GRENZE, /^Nein/);
    await nutzer.type(screen.getByLabelText(STUNDEN), '0');
    await waehle(nutzer, /Staatsangehörigkeit/, /^Ja/);
    await waehle(nutzer, /Woher kam/, /^Nur Lohn/);
    await waehle(nutzer, /eine dieser Leistungen/, /^Nein/);
    expect(screen.getByLabelText(VORHER)).toBeInTheDocument();
    expect(screen.queryByLabelText(VARIANTE)).toBeNull();
  });
});
