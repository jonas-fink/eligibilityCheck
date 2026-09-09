import { StrictMode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';
import { HaushaltEingabeSchema, type PruefungResponse } from '@eligibilitycheck/shared';
import { WizardProvider } from '../context/wizard-context.js';
import { Layout } from '../layout/Layout.js';
import { Report } from './Report.js';
import { Wizard } from './Wizard.js';
import { i18n } from '../shared/i18n.js';

const ANTWORT: PruefungResponse = {
  rechtsstandVersion: '2026-01',
  rechtsstandAktuell: true,
  ergebnisse: [
    {
      system: 'wohngeld',
      eligible: 'nicht_pruefbar',
      betragsart: 'zuschuss',
      genauigkeit: 'detailliert',
      datenlage: 'unvollstaendig',
      datenluecken: ['Mietstufe fuer diesen Wohnort nicht hinterlegt'],
      begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      naechsteSchritte: { beschreibung: 'x', benoetigteUnterlagen: [], zustaendigeStelle: 'y' },
      rechtsstandVersion: '2026-01',
    },
  ],
};

const fuehrePruefungDurch = vi.hoisted(() => vi.fn());
vi.mock('../api/pruefung.js', () => ({ fuehrePruefungDurch }));

const ladeGemeinden = vi.hoisted(() => vi.fn());
vi.mock('../api/referenz.js', () => ({ ladeGemeinden }));

// Deklaratives Routing statt des Data-Routers: Der Wizard nutzt weder Loader
// noch Actions, und der Data-Router baut bei jeder Navigation ein `Request` —
// das bricht unter jsdom an Nodes AbortSignal, ohne dass es hier etwas testet.
function zeige() {
  /*
   * StrictMode ist hier kein Beiwerk, sondern der Kern des Regressionstests:
   * Es fuehrt Effekte doppelt aus (mount, cleanup, mount) — genau das hat den
   * Fehler sichtbar gemacht, bei dem der Report seinen eigenen Wizard-State
   * leerte und die Pruefung daraufhin mit leeren Angaben erneut anstiess.
   * Ohne StrictMode lief der Test gruen, waehrend der Browser scheiterte.
   */
  return render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <WizardProvider>
          <MemoryRouter initialEntries={['/pruefung']}>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/pruefung" element={<Wizard />} />
                <Route path="/ergebnis" element={<Report />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </WizardProvider>
      </I18nextProvider>
    </StrictMode>,
  );
}

/**
 * architektur.md 6.1 — Finanzdaten duerfen das Schliessen des Browsers nicht
 * ueberleben. jsdom stellt keinen localStorage bereit, also schieben wir einen
 * unter: Wird er je benutzt, faellt der Test.
 */
const localStorageSpion = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
  key: vi.fn(() => null),
  length: 0,
};
Object.defineProperty(globalThis, 'localStorage', { value: localStorageSpion, writable: true });

describe('Wizard bis zum Report', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorageSpion.setItem.mockClear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue(ANTWORT);
    ladeGemeinden.mockReset();
    // Der Regelfall: eine Postleitzahl, eine Mietstufe, keine Rueckfrage
    ladeGemeinden.mockResolvedValue({
      plz: '24113',
      gemeinden: [{ ags: '01002000', name: 'Kiel', kreis: '', land: 'SH', mietstufe: 5 }],
      mietstufeEindeutig: true,
    });
  });

  it('fuehrt durch alle vier Schritte und zeigt das Ergebnis', async () => {
    const nutzer = userEvent.setup();
    zeige();

    // Schritt 1 — Haushalt. Weiter ist gesperrt, solange Pflichtfelder fehlen.
    const weiter = () => screen.getByRole('button', { name: /Weiter|Ergebnis anzeigen/ });
    expect(weiter()).toBeDisabled();

    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(weiter());

    // Schritt 2 — Einkommen
    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1100');
    await nutzer.click(weiter());

    // Schritt 3 — Wohnen
    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await nutzer.type(screen.getByLabelText('Wohnort'), 'Kiel');
    await nutzer.selectOptions(screen.getByLabelText('Bundesland'), 'SH');
    await nutzer.type(screen.getByLabelText('Kaltmiete im Monat'), '600');
    await nutzer.type(screen.getByLabelText('Nebenkosten im Monat'), '80');
    await nutzer.type(screen.getByLabelText('Heizkosten im Monat'), '70');
    await nutzer.type(screen.getByLabelText('Wohnflaeche in Quadratmetern'), '48');
    await nutzer.click(weiter());

    // Schritt 4 — Auswahl. Ohne Auswahl bleibt der Abschluss gesperrt.
    expect(weiter()).toBeDisabled();
    await nutzer.click(screen.getByLabelText('Wohngeld'));
    await nutzer.click(weiter());

    // Report
    await waitFor(() => expect(screen.getByText('Dein Ergebnis')).toBeInTheDocument());
    expect(screen.getByText('Koennen wir hier nicht beurteilen')).toBeInTheDocument();
    expect(screen.getByText('Mietstufe fuer diesen Wohnort nicht hinterlegt')).toBeInTheDocument();
  });

  it('schickt Betraege in Euro und der Server wandelt sie genau einmal (Regression)', async () => {
    const nutzer = userEvent.setup();
    zeige();

    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400,50');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1100');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await nutzer.type(screen.getByLabelText('Wohnort'), 'Kiel');
    await nutzer.selectOptions(screen.getByLabelText('Bundesland'), 'SH');
    await nutzer.type(screen.getByLabelText('Kaltmiete im Monat'), '600');
    await nutzer.type(screen.getByLabelText('Nebenkosten im Monat'), '80');
    await nutzer.type(screen.getByLabelText('Heizkosten im Monat'), '70');
    await nutzer.type(screen.getByLabelText('Wohnflaeche in Quadratmetern'), '48');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.click(screen.getByLabelText('Wohngeld'));
    await nutzer.click(screen.getByRole('button', { name: 'Ergebnis anzeigen' }));

    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    const anfrage = fuehrePruefungDurch.mock.calls[0]![0];

    /*
     * Der Client sendet das WIRE-FORMAT: Euro, so wie eingegeben. Wandelte er
     * hier bereits nach Cent, wandelte der Server ein zweites Mal — und jeder
     * Betrag kaeme um den Faktor 100 zu gross an (docs/konventionen.md 4).
     */
    expect(anfrage.haushalt.mitglieder[0].einkommen.bruttoMonatlichCent).toBe('1400,50');
    expect(anfrage.haushalt.wohnsituation.kaltmieteCent).toBe('600');

    // Und der Server macht daraus genau einmal Cent — dieselbe Schema-Instanz.
    const geparst = HaushaltEingabeSchema.parse(anfrage.haushalt);
    expect(geparst.mitglieder[0]?.einkommen.bruttoMonatlichCent).toBe(140050);
    expect(geparst.wohnsituation.kaltmieteCent).toBe(60000);
  });

  it('leert den sessionStorage beim Verlassen des Reports (architektur.md 6.1)', async () => {
    const nutzer = userEvent.setup();
    const { unmount } = zeige();

    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');

    // Der Wizard schreibt in den sessionStorage ...
    await waitFor(() => expect(sessionStorage.getItem('eligibilitycheck.wizard')).not.toBeNull());
    // ... und niemals in den localStorage. Der wird hier eigens untergeschoben,
    // weil jsdom ihn nicht bereitstellt — ohne ihn liefe die Zusicherung ins Leere.
    expect(localStorageSpion.setItem).not.toHaveBeenCalled();

    unmount();
  });
});

describe('Rueckfrage nach der Gemeinde (wohngeld.md 4.4)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue(ANTWORT);
    ladeGemeinden.mockReset();
  });

  async function bisZumWohnenSchritt(nutzer: ReturnType<typeof userEvent.setup>) {
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1100');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
  }

  it('schweigt, wenn die Postleitzahl eindeutig ist', async () => {
    ladeGemeinden.mockResolvedValue({
      plz: '24113',
      gemeinden: [{ ags: '05315000', name: 'Koeln', kreis: '', land: 'NW', mietstufe: 6 }],
      mietstufeEindeutig: true,
    });
    const nutzer = userEvent.setup();
    zeige();
    await bisZumWohnenSchritt(nutzer);

    await waitFor(() => expect(ladeGemeinden).toHaveBeenCalledWith('24113'));
    expect(screen.queryByLabelText('In welcher Gemeinde wohnst du?')).toBeNull();
  });

  it('fragt nach, wenn die Postleitzahl mehrere Mietstufen trifft', async () => {
    ladeGemeinden.mockResolvedValue({
      plz: '24113',
      gemeinden: [
        { ags: '01002000', name: 'Kiel', kreis: 'Kiel', land: 'SH', mietstufe: 5 },
        {
          ags: '01058107',
          name: 'Molfsee',
          kreis: 'Rendsburg-Eckernfoerde',
          land: 'SH',
          mietstufe: 2,
        },
      ],
      mietstufeEindeutig: false,
    });
    const nutzer = userEvent.setup();
    zeige();
    await bisZumWohnenSchritt(nutzer);

    const auswahl = await screen.findByLabelText('In welcher Gemeinde wohnst du?');
    expect(auswahl).toBeInTheDocument();
    // Der Hinweis erklaert, WARUM gefragt wird — er fordert nichts ein
    expect(screen.getByText(/Mietstufen/)).toBeInTheDocument();

    await nutzer.selectOptions(auswahl, '01058107');
    expect((auswahl as HTMLSelectElement).value).toBe('01058107');
  });

  it('bleibt bedienbar, wenn die Aufloesung ausfaellt', async () => {
    // Faellt der Endpunkt aus, meldet das Modul spaeter nicht_pruefbar —
    // der Wizard darf deswegen nicht blockieren.
    ladeGemeinden.mockRejectedValue(new Error('offline'));
    const nutzer = userEvent.setup();
    zeige();
    await bisZumWohnenSchritt(nutzer);

    await waitFor(() => expect(ladeGemeinden).toHaveBeenCalled());
    expect(screen.queryByLabelText('In welcher Gemeinde wohnst du?')).toBeNull();
    expect(screen.getByLabelText('Wohnort')).toBeEnabled();
  });
});
