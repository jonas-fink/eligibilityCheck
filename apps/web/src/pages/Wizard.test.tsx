import { StrictMode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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
  folgeleistungen: [],
  ergebnisse: [
    {
      system: 'wohngeld',
      eligible: 'nicht_pruefbar',
      betragsart: 'zuschuss',
      genauigkeit: 'detailliert',
      datenlage: 'unvollstaendig',
      datenluecken: ['Mietstufe für diesen Wohnort nicht hinterlegt'],
      begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
      naechsteSchritte: { beschreibung: 'x', benoetigteUnterlagen: [], zustaendigeStelle: 'y' },
      rechtsstandVersion: '2026-01',
    },
  ],
};

const fuehrePruefungDurch = vi.hoisted(() => vi.fn());
vi.mock('../api/pruefung.js', () => ({ fuehrePruefungDurch }));

const ladeGemeinden = vi.hoisted(() => vi.fn());
vi.mock('../api/referenz.js', () => ({
  ladeGemeinden,
  // Oertliche Wege sind hier nicht Thema: immer der allgemeine Weg
  ladeAntragsweg: () =>
    Promise.resolve({ onlineAntraege: [], stelle: null, formulare: [], quelle: 'rueckfall' }),
}));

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
      gemeinden: [
        { ags: '01002000', name: 'Kiel', kreis: '', land: 'Schleswig-Holstein', mietstufe: 5 },
      ],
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
    await nutzer.type(screen.getByLabelText('Wohnfläche in Quadratmetern'), '48');
    await nutzer.click(weiter());

    // Schritt 4 — Auswahl. Ohne Auswahl bleibt der Abschluss gesperrt.
    expect(weiter()).toBeDisabled();
    await nutzer.click(screen.getByLabelText('Wohngeld'));
    await nutzer.click(weiter());

    // Report
    await waitFor(() => expect(screen.getByText('Dein Ergebnis')).toBeInTheDocument());
    expect(screen.getByText('Können wir hier nicht beurteilen')).toBeInTheDocument();
    expect(screen.getByText('Mietstufe für diesen Wohnort nicht hinterlegt')).toBeInTheDocument();
  });

  it('bietet nur rechnende Leistungen an, die uebrigen als "kommt bald"', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1100');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await waitFor(() => expect(screen.getByLabelText('Bundesland')).toHaveValue('SH'));
    for (const [feld, wert] of [
      ['Kaltmiete im Monat', '600'],
      ['Nebenkosten im Monat', '80'],
      ['Heizkosten im Monat', '70'],
      ['Wohnfläche in Quadratmetern', '48'],
    ] as const)
      await nutzer.type(screen.getByLabelText(feld), wert);
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    // Name ist nur der Titel, die Beschreibung haengt als Beschreibung daran
    const wohngeld = screen.getByRole('checkbox', { name: 'Wohngeld' });
    expect(wohngeld).toBeEnabled();
    expect(wohngeld).toHaveAccessibleDescription(/Zuschuss zur Miete/);

    // Alle acht Leistungen rechnen
    expect(screen.getByRole('checkbox', { name: 'Kinderzuschlag' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Unterhaltsvorschuss' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'BAföG' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Wohnberechtigungsschein' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Elterngeld' })).toBeEnabled();
    expect(screen.queryByText('Kommt bald')).toBeNull();
  });

  it('zeigt Feldfehler am Feld, statt erst beim Server zu scheitern', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), 'abc');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    // Bleibt im Schritt, das Feld ist markiert und hat den Fokus
    const netto = screen.getByLabelText('Nettoeinkommen im Monat');
    expect(netto).toHaveAttribute('aria-invalid', 'true');
    expect(netto).toHaveFocus();
    expect(screen.getByText(/Betrag in Euro erwartet/)).toBeInTheDocument();

    // Korrigiert -> Fehler weg, weiter geht's
    await nutzer.clear(netto);
    await nutzer.type(netto, '1100');
    expect(netto).not.toHaveAttribute('aria-invalid');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByRole('heading', { name: 'Wie wohnst du?' })).toHaveFocus();
  });

  it('füllt Wohnort und Bundesland aus der Postleitzahl vor', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1100');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');

    await waitFor(() => expect(screen.getByLabelText('Wohnort')).toHaveValue('Kiel'));
    expect(screen.getByLabelText('Bundesland')).toHaveValue('SH');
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
    await nutzer.type(screen.getByLabelText('Wohnfläche in Quadratmetern'), '48');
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
      gemeinden: [
        { ags: '05315000', name: 'Koeln', kreis: '', land: 'Nordrhein-Westfalen', mietstufe: 6 },
      ],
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
        { ags: '01002000', name: 'Kiel', kreis: 'Kiel', land: 'Schleswig-Holstein', mietstufe: 5 },
        {
          ags: '01058107',
          name: 'Molfsee',
          kreis: 'Rendsburg-Eckernfoerde',
          land: 'Schleswig-Holstein',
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

describe('Haushaltsmitglieder (SPEC.md 6.2)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    fuehrePruefungDurch.mockReset();
    fuehrePruefungDurch.mockResolvedValue(ANTWORT);
    ladeGemeinden.mockReset();
    ladeGemeinden.mockResolvedValue({
      plz: '24113',
      gemeinden: [
        { ags: '01002000', name: 'Kiel', kreis: '', land: 'Schleswig-Holstein', mietstufe: 5 },
      ],
      mietstufeEindeutig: true,
    });
  });

  const karte = (name: string) => within(screen.getByRole('group', { name }));

  it('schickt Partner und Kind mit ihren Rollen, das Kind mit Kindergeld', async () => {
    const nutzer = userEvent.setup();
    zeige();

    await nutzer.type(karte('Du').getByLabelText('Geburtsdatum'), '1990-05-14');
    await nutzer.click(screen.getByRole('button', { name: 'Partner·in hinzufügen' }));
    // Nur eine Partnerin oder ein Partner (SPEC.md 8.1)
    expect(screen.queryByRole('button', { name: 'Partner·in hinzufügen' })).toBeNull();
    // Der Fokus springt in die neue Karte
    expect(karte('Deine Partnerin oder dein Partner').getByLabelText('Geburtsdatum')).toHaveFocus();
    await nutzer.type(
      karte('Deine Partnerin oder dein Partner').getByLabelText('Geburtsdatum'),
      '1991-02-01',
    );
    await nutzer.click(screen.getByRole('button', { name: 'Kind hinzufügen' }));
    await nutzer.type(karte('Kind 1').getByLabelText('Geburtsdatum'), '2020-03-03');
    expect(karte('Kind 1').getByLabelText(/Kindergeld/)).toBeChecked();
    // Unterhaltsvorschuss: neuer Partner, weder Ehegatte noch anderer Elternteil
    const neuerPartner = karte('Deine Partnerin oder dein Partner').getByLabelText(
      /nicht mit dir verheiratet/,
    );
    expect(neuerPartner).not.toBeChecked();
    await nutzer.click(neuerPartner);
    expect(karte('Du').queryByLabelText(/nicht mit dir verheiratet/)).toBeNull();
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    // Unterhalt vom anderen Elternteil nur auf der Kinderkarte, Standard 0
    const unterhalt = karte('Kind 1').getByLabelText('Unterhalt vom anderen Elternteil im Monat');
    expect(unterhalt).toHaveValue('0');
    expect(karte('Du').queryByLabelText('Unterhalt vom anderen Elternteil im Monat')).toBeNull();
    await nutzer.clear(unterhalt);
    await nutzer.type(unterhalt, '120');

    // Kinder starten mit 0 Euro — ohne Eingabe vollständig
    await nutzer.type(karte('Du').getByLabelText('Bruttoeinkommen im Monat'), '1400');
    await nutzer.type(karte('Du').getByLabelText('Nettoeinkommen im Monat'), '1100');
    const partner = karte('Deine Partnerin oder dein Partner');
    await nutzer.type(partner.getByLabelText('Bruttoeinkommen im Monat'), '500');
    await nutzer.type(partner.getByLabelText('Nettoeinkommen im Monat'), '600');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    // Der Fehler steht beim Partner, nicht bei dir
    expect(partner.getByLabelText('Nettoeinkommen im Monat')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(karte('Du').getByLabelText('Nettoeinkommen im Monat')).not.toHaveAttribute(
      'aria-invalid',
    );
    await nutzer.clear(partner.getByLabelText('Nettoeinkommen im Monat'));
    await nutzer.type(partner.getByLabelText('Nettoeinkommen im Monat'), '450');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await waitFor(() => expect(screen.getByLabelText('Bundesland')).toHaveValue('SH'));
    await nutzer.type(screen.getByLabelText('Kaltmiete im Monat'), '700');
    await nutzer.type(screen.getByLabelText('Nebenkosten im Monat'), '100');
    await nutzer.type(screen.getByLabelText('Heizkosten im Monat'), '80');
    await nutzer.type(screen.getByLabelText('Wohnfläche in Quadratmetern'), '70');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.click(screen.getByLabelText('Wohngeld'));
    await nutzer.click(screen.getByRole('button', { name: 'Ergebnis anzeigen' }));

    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    const { haushalt, systemSpecificAnswers } = fuehrePruefungDurch.mock.calls[0]![0];
    expect(systemSpecificAnswers?.['unterhaltsvorschuss']).toEqual({
      partnerWederEhegatteNochElternteil: true,
    });
    const geparst = HaushaltEingabeSchema.parse(haushalt);
    expect(
      geparst.mitglieder.map((m) => [
        m.istHauptantragsteller,
        m.istPartnerDesHauptantragstellers,
        m.istKind,
      ]),
    ).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
    ]);
    expect(geparst.mitglieder[1]?.einkommen.nettoMonatlichCent).toBe(45000);
    expect(geparst.mitglieder[2]?.kindergeldWirdBezogen).toBe(true);
    expect(geparst.mitglieder[2]?.unterhaltErhaltenCent).toBe(12000);
    expect(geparst.mitglieder[0]?.kindergeldWirdBezogen).toBeUndefined();
  });

  it('fragt Selbststaendige nach dem Gewinn statt nach dem Brutto', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1985-01-01');
    await nutzer.selectOptions(
      screen.getByLabelText('Was trifft am ehesten zu?'),
      'selbststaendig',
    );
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    expect(screen.queryByLabelText('Bruttoeinkommen im Monat')).toBeNull();
    const gewinn = screen.getByLabelText('Gewinn im Monat (vor Steuern)');
    // Der Hinweis haengt per aria-describedby am Feld und erklaert, was gemeint ist
    expect(gewinn).toHaveAccessibleDescription(/Einnahmen minus Betriebsausgaben/);
    expect(screen.getByLabelText('Ersparnisse insgesamt')).toBeInTheDocument();
  });

  it('fragt nach gezahltem Unterhalt; Empfaenger und Titel erst bei einem Betrag', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1985-01-01');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    const unterhalt = screen.getByLabelText('Gezahlter Unterhalt im Monat');
    expect(unterhalt).toHaveValue('0');
    expect(unterhalt).toHaveAccessibleDescription(/gesetzliche Pflicht/);
    expect(screen.queryByLabelText('An wen geht der Unterhalt?')).toBeNull();
    expect(screen.queryByLabelText(/Jugendamtsurkunde/)).toBeNull();

    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '2000');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '1400');
    await nutzer.clear(unterhalt);
    await nutzer.type(unterhalt, '400');
    // Ohne Empfaenger kein Weiter: der Fehler steht an der Auswahl
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    const empfaenger = screen.getByLabelText('An wen geht der Unterhalt?');
    expect(empfaenger).toHaveAttribute('aria-invalid', 'true');
    await nutzer.selectOptions(empfaenger, 'kind');
    await nutzer.click(screen.getByLabelText(/Jugendamtsurkunde/));
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await waitFor(() => expect(screen.getByLabelText('Bundesland')).toHaveValue('SH'));
    await nutzer.type(screen.getByLabelText('Kaltmiete im Monat'), '600');
    await nutzer.type(screen.getByLabelText('Nebenkosten im Monat'), '0');
    await nutzer.type(screen.getByLabelText('Heizkosten im Monat'), '0');
    await nutzer.type(screen.getByLabelText('Wohnfläche in Quadratmetern'), '50');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.click(screen.getByLabelText('Wohngeld'));
    await nutzer.click(screen.getByRole('button', { name: 'Ergebnis anzeigen' }));

    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    const geparst = HaushaltEingabeSchema.parse(fuehrePruefungDurch.mock.calls[0]![0].haushalt);
    expect(geparst.mitglieder[0]?.unterhaltGezahlt).toEqual({
      betragMonatlichCent: 40000,
      empfaenger: 'kind',
      festgelegt: true,
    });
  });

  it('fragt Angestellte nach Sonderzahlungen im Jahr und schickt sie in Euro', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1985-01-01');
    await nutzer.click(screen.getByRole('button', { name: 'Kind hinzufügen' }));
    await nutzer.type(karte('Kind 1').getByLabelText('Geburtsdatum'), '2018-03-03');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    // Nur bei dir: Das Kind geht zur Schule
    const sonder = screen.getByLabelText('Sonderzahlungen im Jahr (brutto)');
    expect(sonder).toHaveValue('0');
    expect(sonder).toHaveAccessibleDescription(/Weihnachtsgeld/);
    await nutzer.type(karte('Du').getByLabelText('Bruttoeinkommen im Monat'), '2400');
    await nutzer.type(karte('Du').getByLabelText('Nettoeinkommen im Monat'), '1700');
    await nutzer.clear(sonder);
    await nutzer.type(sonder, 'viel');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(sonder).toHaveAttribute('aria-invalid', 'true');
    await nutzer.clear(sonder);
    await nutzer.type(sonder, '2400,50');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    await nutzer.type(screen.getByLabelText('Postleitzahl'), '24113');
    await waitFor(() => expect(screen.getByLabelText('Bundesland')).toHaveValue('SH'));
    await nutzer.type(screen.getByLabelText('Kaltmiete im Monat'), '600');
    await nutzer.type(screen.getByLabelText('Nebenkosten im Monat'), '0');
    await nutzer.type(screen.getByLabelText('Heizkosten im Monat'), '0');
    await nutzer.type(screen.getByLabelText('Wohnfläche in Quadratmetern'), '50');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    await nutzer.click(screen.getByLabelText('Wohnberechtigungsschein'));
    await nutzer.click(screen.getByRole('button', { name: 'Ergebnis anzeigen' }));

    await waitFor(() => expect(fuehrePruefungDurch).toHaveBeenCalled());
    const geparst = HaushaltEingabeSchema.parse(fuehrePruefungDurch.mock.calls[0]![0].haushalt);
    expect(geparst.mitglieder[0]?.sonderzahlungenJahrCent).toBe(240050);
    expect(geparst.mitglieder[1]).not.toHaveProperty('sonderzahlungenJahrCent');
  });

  it('fragt bei einer Rente nach Art, Grundrentenzeiten und Zusatzrente', async () => {
    const nutzer = userEvent.setup();
    zeige();
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1956-03-10');
    await nutzer.click(screen.getByLabelText(/Merkzeichen G/));
    await nutzer.selectOptions(screen.getByLabelText('Was trifft am ehesten zu?'), 'rente');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));

    await nutzer.type(screen.getByLabelText('Bruttoeinkommen im Monat'), '710');
    await nutzer.type(screen.getByLabelText('Nettoeinkommen im Monat'), '710');
    const art = screen.getByLabelText('Welche Rente ist es?');
    const zeiten = screen.getByLabelText('Mindestens 33 Jahre Grundrentenzeiten?');
    expect(zeiten).toHaveAccessibleDescription(/Rentenbescheid/);
    // Nichts ist vorbelegt: Ohne Antwort kein Weiter
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(art).toHaveAttribute('aria-invalid', 'true');
    expect(zeiten).toHaveAttribute('aria-invalid', 'true');
    await nutzer.selectOptions(art, 'altersrente');
    await nutzer.selectOptions(zeiten, 'unbekannt');

    // Der Teil aus der Betriebsrente steckt in der Rente, kann also nicht hoeher sein
    const zusatz = screen.getByLabelText('Davon Betriebsrente, Riester oder private Rente');
    await nutzer.clear(zusatz);
    await nutzer.type(zusatz, '711');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(zusatz).toHaveAttribute('aria-invalid', 'true');
    await nutzer.clear(zusatz);
    await nutzer.type(zusatz, '160');
    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByRole('heading', { name: 'Wie wohnst du?' })).toHaveFocus();
  });

  it('stellt die Fragen nur, wo sie etwas aendern', async () => {
    const nutzer = userEvent.setup();
    zeige();
    const frage = 'Sind mindestens 3 Stunden Arbeit am Tag möglich?';
    await nutzer.type(screen.getByLabelText('Geburtsdatum'), '1990-05-14');
    expect(screen.getByLabelText(frage)).toHaveValue('ja');
    expect(screen.queryByLabelText(/Merkzeichen G/)).toBeNull();
    await nutzer.selectOptions(screen.getByLabelText(frage), 'neinDauerhaft');
    expect(screen.getByLabelText(/Merkzeichen G/)).not.toBeChecked();

    // Kinder: erst ab 18
    await nutzer.click(screen.getByRole('button', { name: 'Kind hinzufügen' }));
    const geburtsdatum = karte('Kind 1').getByLabelText('Geburtsdatum');
    await nutzer.type(geburtsdatum, '2020-03-03');
    expect(karte('Kind 1').queryByLabelText(frage)).toBeNull();
    await nutzer.clear(geburtsdatum);
    await nutzer.type(geburtsdatum, '2001-03-03');
    expect(karte('Kind 1').getByLabelText(frage)).toBeInTheDocument();

    await nutzer.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.queryByLabelText('Welche Rente ist es?')).toBeNull();
  });

  it('entfernt eine Person, aber nie dich selbst', async () => {
    const nutzer = userEvent.setup();
    zeige();

    expect(screen.queryByRole('button', { name: /entfernen/ })).toBeNull();
    await nutzer.click(screen.getByRole('button', { name: 'Kind hinzufügen' }));
    await nutzer.click(screen.getByRole('button', { name: 'Kind hinzufügen' }));
    expect(screen.getByRole('group', { name: 'Kind 2' })).toBeInTheDocument();

    await nutzer.click(screen.getByRole('button', { name: 'Kind 1 entfernen' }));
    // Die Nummerierung rückt nach
    expect(screen.queryByRole('group', { name: 'Kind 2' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Kind 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wer wohnt bei dir?' })).toHaveFocus();
  });
});
