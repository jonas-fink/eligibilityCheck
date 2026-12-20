import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, useRoutes } from 'react-router';
import { EINWILLIGUNG_VERSION } from '@eligibilitycheck/shared';
import { KontenContext } from '../context/konten-context.js';
import { WizardProvider } from '../context/wizard-context.js';
import { routen } from '../routes.js';
import { i18n } from '../shared/i18n.js';
import de from '../shared/locales/de.json' with { type: 'json' };

/** Ein kleiner Server: Antworten je „METHODE /pfad“, in Reihenfolge; die letzte bleibt stehen. */
type Antwort = [status: number, koerper?: object];
let antworten: Record<string, Antwort[]>;
let rufe: { ziel: string; koerper: Record<string, unknown> }[];

const ABGEMELDET: Antwort = [401, { type: '/probleme/sitzung-abgelaufen', title: 'x' }];
const FALSCH: Antwort = [401, { type: '/probleme/anmeldung-fehlgeschlagen', title: 'x' }];
const PRUEFUNG = {
  ergebnisse: [],
  folgeleistungen: [],
  rechtsstandVersion: '2026-07',
  rechtsstandAktuell: true,
};
const EINTRAG = {
  id: 'h1',
  name: 'Mit neuer Wohnung',
  rechtsstandVersion: '2026-01',
  rechtsstandVeraltet: true,
  geaendertAm: '2026-01-12T10:00:00.000Z',
};
const ZWEITER = { ...EINTRAG, id: 'h2', name: 'Nach der Geburt', rechtsstandVeraltet: false };

beforeEach(() => {
  sessionStorage.clear();
  rufe = [];
  antworten = { 'POST /pruefung': [[200, PRUEFUNG]] };
  vi.stubGlobal('fetch', (url: string, { method = 'GET', body }: RequestInit) => {
    const ziel = `${method} ${url.replace('/api/v1', '')}`;
    rufe.push({ ziel, koerper: body ? JSON.parse(body as string) : {} });
    const liste = antworten[ziel] ?? [[404, { type: '/probleme/nicht-gefunden', title: 'x' }]];
    const [status, koerper = {}] = (liste.length > 1 ? liste.shift() : liste[0]) as Antwort;
    return Promise.resolve(new Response(JSON.stringify(koerper), { status }));
  });
});
afterEach(() => vi.unstubAllGlobals());

const ziele = () => rufe.map((ruf) => ruf.ziel);
const koerper = (ziel: string) => rufe.findLast((ruf) => ruf.ziel === ziel)?.koerper;

// Kein createMemoryRouter: Dessen Navigation vertraegt sich nicht mit dem AbortSignal von jsdom
const Seiten = () => useRoutes(routen);

function zeige(pfad: string, konten = true) {
  render(
    <I18nextProvider i18n={i18n}>
      <WizardProvider>
        <KontenContext.Provider value={konten}>
          <MemoryRouter initialEntries={[pfad]}>
            <Seiten />
          </MemoryRouter>
        </KontenContext.Provider>
      </WizardProvider>
    </I18nextProvider>,
  );
  return { nutzer: userEvent.setup() };
}

function mitAngaben(mehr: object = {}) {
  sessionStorage.setItem(
    'eligibilitycheck.wizard',
    JSON.stringify({
      schritt: 3,
      eingaben: { personen: [{ id: 'p1', rolle: 'ich', nettoMonatlich: '1100' }], plz: '50667' },
      interessierendeSysteme: ['wohngeld'],
      ...mehr,
    }),
  );
}

const knopf = (name: string | RegExp) => screen.findByRole('button', { name });

describe('Ergebnis speichern (SPEC.md 7)', () => {
  it('ohne Konten auf dem Server gibt es weder Karte noch Link', async () => {
    mitAngaben();
    zeige('/ergebnis', false);
    await knopf('Drucken oder als PDF speichern');
    expect(screen.queryByText('Später weitermachen?')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Meine Prüfungen' })).toBeNull();
  });

  it('Konto anlegen, bestaetigen, einwilligen, speichern', async () => {
    mitAngaben();
    antworten = {
      ...antworten,
      'GET /haushalte': [ABGEMELDET],
      'POST /auth/erneuern': [ABGEMELDET],
      'POST /auth/registrierung': [
        [422, { title: 'x', felder: { passwort: 'Mindestens 12 Zeichen' } }],
        [202],
      ],
      'POST /auth/anmeldung': [FALSCH, [200]],
      'POST /haushalte': [[201, EINTRAG]],
    };
    const { nutzer } = zeige('/ergebnis');
    await nutzer.click(await knopf('Speichern und später weitermachen'));

    const dialog = await screen.findByRole('dialog', { name: 'Konto anlegen' });
    await nutzer.type(within(dialog).getByLabelText('E-Mail-Adresse'), 'mia@example.org');
    await nutzer.type(within(dialog).getByLabelText('Passwort'), 'kurz');
    await nutzer.click(within(dialog).getByRole('button', { name: 'Konto anlegen' }));
    const passwort = within(dialog).getByLabelText('Passwort');
    await waitFor(() => expect(passwort).toHaveFocus());
    expect(passwort).toHaveAccessibleDescription(/Fehler: ?Mindestens 12 Zeichen/);
    await nutzer.type(passwort, ' aber jetzt lang');
    await nutzer.click(within(dialog).getByRole('button', { name: 'Konto anlegen' }));

    expect(await screen.findByRole('heading', { name: 'Schau in dein Postfach' })).toHaveFocus();
    // Aus Versehen geschlossen: Es geht bei der Mail weiter, nicht von vorn
    await nutzer.click(await knopf('Schließen'));
    await nutzer.click(await knopf('Speichern und später weitermachen'));
    await nutzer.click(await knopf('Ich habe bestätigt, jetzt speichern'));
    expect(await screen.findByText(/Öffne zuerst den Link/)).toBeInTheDocument();
    await nutzer.click(await knopf('Ich habe bestätigt, jetzt speichern'));

    const ja = await screen.findByRole('checkbox', { name: /Ich willige ein/ });
    expect(ja).not.toBeChecked();
    await nutzer.click(await knopf('Speichern'));
    await waitFor(() => expect(ja).toHaveFocus());
    expect(ja).toHaveAccessibleDescription(/Ohne deine Einwilligung/);
    expect(ziele()).not.toContain('POST /haushalte');

    await nutzer.click(ja);
    await nutzer.click(await knopf('Speichern'));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeichert' })).toHaveFocus());
    expect(koerper('POST /haushalte')).toMatchObject({
      einwilligungVersion: EINWILLIGUNG_VERSION,
      interessierendeSysteme: ['wohngeld'],
      eingaben: { plz: '50667', personen: [{ nettoMonatlich: '1100' }] },
      ergebnis: PRUEFUNG,
    });
    // Das Passwort liegt nur im Arbeitsspeicher
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('jetzt lang');
  });

  it('ersetzt die geoeffnete Pruefung; gibt es sie nicht mehr, wird neu gespeichert', async () => {
    mitAngaben({ gespeichert: EINTRAG });
    antworten['GET /haushalte'] = [[200, { haushalte: [] }]];
    const { nutzer } = zeige('/ergebnis');
    expect(await screen.findByText(/gespeichert am 12. Januar 2026/)).toBeInTheDocument();
    await nutzer.click(await knopf('„Mit neuer Wohnung“ ersetzen'));
    expect(koerper('PUT /haushalte/h1')).toMatchObject({ name: 'Mit neuer Wohnung' });
    expect(await screen.findByText(/gibt es in deinem Konto nicht mehr/)).toBeInTheDocument();
    await nutzer.click(await knopf('Speichern und später weitermachen'));
    expect(await screen.findByRole('dialog', { name: 'Prüfung speichern' })).toBeInTheDocument();
  });

  it('der Einwilligungstext gehoert zu seiner Version', () => {
    // Aendert sich der Text, braucht EINWILLIGUNG_VERSION (packages/shared) einen neuen Wert
    expect([EINWILLIGUNG_VERSION, ...Object.values(de.einwilligung)]).toEqual([
      '2026-12',
      'Was wir speichern',
      'deine Antworten und das letzte Ergebnis',
      'auch Angaben zur Gesundheit, etwa Schwangerschaft oder Behinderung',
      'auch Angaben zu anderen, etwa Partner, Kinder oder Eltern',
      'Alles liegt verschlüsselt. Du kannst es jederzeit löschen.',
      'Ich willige ein, dass EligibilityCheck diese Angaben speichert, auch die zur Gesundheit, damit ich später weitermachen kann. Ich kann das jederzeit widerrufen, indem ich die Prüfung oder mein Konto lösche.',
    ]);
  });
});

describe('Meine Prüfungen', () => {
  it('erneuert eine abgelaufene Sitzung einmal und wiederholt die Anfrage', async () => {
    antworten['GET /haushalte'] = [ABGEMELDET, [200, { haushalte: [EINTRAG, ZWEITER] }]];
    antworten['POST /auth/erneuern'] = [[200]];
    zeige('/pruefungen');
    expect(await screen.findByRole('heading', { name: 'Nach der Geburt' })).toBeInTheDocument();
    expect(ziele()).toEqual(['GET /haushalte', 'POST /auth/erneuern', 'GET /haushalte']);
    // Nur die alte traegt den Hinweis
    expect(screen.getAllByText(/haben sich Regelsätze geändert/)).toHaveLength(1);
  });

  it('abgemeldet: anmelden, dann die Liste', async () => {
    antworten['GET /haushalte'] = [ABGEMELDET, [200, { haushalte: [] }]];
    antworten['POST /auth/erneuern'] = [ABGEMELDET];
    antworten['POST /auth/anmeldung'] = [[200]];
    const { nutzer } = zeige('/pruefungen');
    await nutzer.type(await screen.findByLabelText('E-Mail-Adresse'), 'mia@example.org');
    await nutzer.type(screen.getByLabelText('Passwort'), 'x');
    await nutzer.click(await knopf('Anmelden'));
    expect(await screen.findByText('Noch nichts gespeichert')).toBeInTheDocument();
    expect(koerper('POST /auth/anmeldung')).toMatchObject({ angemeldetBleiben: false });
  });

  it('oeffnet direkt das Ergebnis, wenn alles da ist — sonst den ausgefuellten Wizard', async () => {
    const person = {
      id: 'p1',
      rolle: 'ich',
      geburtsdatum: '1990-05-14',
      erwerbsstatusPrimaer: 'angestellt',
      bruttoMonatlich: '1400',
      nettoMonatlich: '1100',
    };
    const eingaben = {
      personen: [person],
      plz: '50667',
      wohnort: 'Köln',
      bundesland: 'NW',
      wohnverhaeltnis: 'miete',
      kaltmiete: '600',
      nebenkosten: '100',
      heizkosten: '80',
      wohnflaeche: '48',
    };
    const voll = { ...ZWEITER, eingaben, interessierendeSysteme: ['wohngeld'], ergebnis: null };
    antworten['GET /haushalte'] = [[200, { haushalte: [ZWEITER] }]];
    antworten['GET /haushalte/h2'] = [
      [200, voll],
      [200, { ...voll, eingaben: { ...eingaben, personen: [{ ...person, geburtsdatum: '' }] } }],
    ];
    const { nutzer } = zeige('/pruefungen');
    await nutzer.click(await knopf('Nach der Geburt öffnen'));
    expect(await screen.findByText(/„Nach der Geburt“, gespeichert am/)).toBeInTheDocument();
    expect(koerper('POST /pruefung')).toMatchObject({
      haushalt: { wohnsituation: { plz: '50667' } },
    });

    await nutzer.click(screen.getByRole('link', { name: 'Meine Prüfungen' }));
    await nutzer.click(await knopf('Nach der Geburt öffnen'));
    expect(await screen.findByText('Schritt 1 von 4')).toBeInTheDocument();
  });

  it('loescht nach Rueckfrage; das Konto nur mit Passwort', async () => {
    antworten['GET /haushalte'] = [[200, { haushalte: [EINTRAG, ZWEITER] }]];
    antworten['DELETE /haushalte/h1'] = [[200]];
    antworten['DELETE /konto'] = [
      [422, { title: 'x', felder: { passwort: 'Das Passwort stimmt nicht' } }],
      [200],
    ];
    const { nutzer } = zeige('/pruefungen');
    await nutzer.click(await knopf('Mit neuer Wohnung löschen'));
    expect(ziele()).not.toContain('DELETE /haushalte/h1');
    await nutzer.click(await knopf('Endgültig löschen'));
    expect(await screen.findByText('„Mit neuer Wohnung“ ist gelöscht.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mit neuer Wohnung' })).toBeNull();

    await nutzer.click(await knopf('Konto löschen'));
    const dialog = await screen.findByRole('dialog', { name: 'Konto löschen?' });
    const los = within(dialog).getByRole('button', { name: 'Konto löschen' });
    await nutzer.type(within(dialog).getByLabelText('Passwort zur Bestätigung'), 'x');
    await nutzer.click(los);
    expect(await within(dialog).findByText('Das Passwort stimmt nicht')).toBeInTheDocument();
    await nutzer.click(los);
    expect(await screen.findByText(/Dein Konto und alle .* sind gelöscht/)).toBeInTheDocument();
  });
});

describe('Seiten hinter den Mail-Links', () => {
  it('bestaetigt mit Passwort und dem Token hinter #', async () => {
    antworten['POST /auth/email-bestaetigen'] = [[200]];
    const { nutzer } = zeige('/konto/email-bestaetigen#abc');
    expect(rufe).toEqual([]);
    await nutzer.type(await screen.findByLabelText('Passwort'), 'geheim');
    await nutzer.click(await knopf('Adresse bestätigen'));
    expect(await screen.findByText(/Deine Adresse ist bestätigt/)).toBeInTheDocument();
    expect(koerper('POST /auth/email-bestaetigen')).toEqual({ token: 'abc', passwort: 'geheim' });
  });

  it('neues Passwort: Ein ungueltiger Link bietet einen neuen an', async () => {
    antworten['POST /auth/passwort-zuruecksetzen'] = [
      [422, { title: 'x', detail: 'Link unvollständig', felder: { token: 'Link unvollständig' } }],
      [200],
    ];
    const { nutzer } = zeige('/konto/passwort-zuruecksetzen#abc');
    await nutzer.type(await screen.findByLabelText('Neues Passwort'), 'ein neues passwort');
    await nutzer.click(await knopf('Passwort speichern'));
    expect(await screen.findByRole('link', { name: 'Neuen Link anfordern' })).toHaveAttribute(
      'href',
      '/konto/passwort-vergessen',
    );
    await nutzer.click(await knopf('Passwort speichern'));
    expect(await screen.findByText(/Dein neues Passwort gilt/)).toBeInTheDocument();
  });
});
