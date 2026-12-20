import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import mongoose from 'mongoose';

/**
 * Pruefung ausfuellen → Ergebnis → Konto → speichern → wieder oeffnen → loeschen.
 * Braucht wie die Konten-Tests der API eine MongoDB in MONGODB_TEST_URI; ohne sie
 * wird lokal uebersprungen, in der CI nie.
 */
const uri = process.env['MONGODB_TEST_URI'];
const datenbank = `e2e-${randomUUID()}`;
const EMAIL = 'mia@example.org';
const PASSWORT = 'korrekt pferd batterie';
const NEUES_PASSWORT = 'ein ganz neues passwort';

let api: ChildProcess;
let ausgabe = '';

test.skip(!uri && !process.env['CI'], 'MONGODB_TEST_URI fehlt');

test.beforeAll(async () => {
  expect(uri, 'MONGODB_TEST_URI').toBeTruthy();
  const schluessel = randomBytes(32).toString('base64');
  api = spawn('node', ['apps/api/dist/server.js'], {
    env: {
      PATH: process.env['PATH'],
      PORT: '8199',
      CORS_ORIGIN: 'http://localhost:5199',
      MONGODB_URI: uri,
      MONGODB_DB: datenbank,
      ENCRYPTION_KEY_V1: schluessel,
      JWT_SECRET: schluessel,
    },
  });
  api.stdout?.on('data', (text) => (ausgabe += text));
  api.stderr?.on('data', (text) => (ausgabe += text));
  await expect
    .poll(() =>
      fetch('http://localhost:8199/api/v1/gesundheit').then(
        (a) => a.ok,
        () => false,
      ),
    )
    .toBe(true);
});

test.afterAll(async () => {
  api?.kill();
  if (!uri) return;
  await mongoose.connect(uri, { dbName: datenbank });
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

/** Der Link aus der neuesten Mail zu dieser Seite; die Entwicklungs-API schreibt Mails ins Terminal. */
async function linkAusMail(seite: string): Promise<string> {
  const muster = new RegExp(`/konto/${seite}#[\\w-]{43}`, 'g');
  await expect.poll(() => ausgabe.match(muster)?.at(-1)).toBeTruthy();
  return ausgabe.match(muster)!.at(-1)!;
}

const knopf = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const weiter = (page: Page) => knopf(page, 'Weiter').click();

async function passtInDieBreite(page: Page) {
  const ueber = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(ueber).toBe(0);
}

test('von der ersten Frage bis zum geloeschten Konto', async ({ page, browser }) => {
  const abstuerze: string[] = [];
  page.on('pageerror', (fehler) => abstuerze.push(fehler.message));
  // Das Verwaltungsverzeichnis ist ein fremder Dienst und hier nicht Thema
  await page.route('**/referenz/antragsweg*', (route) => route.abort());

  await test.step('Pruefung ausfuellen', async () => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Prüfung starten' }).click();
    // Die Illustration liegt ueber dem Kaestchen; getippt wird auf die Karte
    await page.getByRole('checkbox', { name: 'Wohngeld' }).press('Space');
    await weiter(page);
    await page.getByLabel('Geburtsdatum').fill('1990-05-14');
    await weiter(page);
    await page.getByLabel('Bruttoeinkommen im Monat').fill('1900');
    await page.getByLabel('Nettoeinkommen im Monat').fill('1400');
    await weiter(page);
    await page.getByLabel('Postleitzahl').fill('50667');
    await expect(page.getByLabel('Wohnort')).toHaveValue(/^Köln/);
    await page.getByLabel('Kaltmiete im Monat').fill('500');
    await page.getByLabel('Nebenkosten im Monat').fill('80');
    await page.getByLabel('Heizkosten im Monat').fill('60');
    await page.getByLabel('Wohnfläche in Quadratmetern').fill('48');
    await page.locator('form button[type=submit]').click();
    await expect(page.getByRole('heading', { name: 'Wohngeld', exact: true })).toBeVisible();
    await passtInDieBreite(page);
  });

  const dialog = page.getByRole('dialog');
  await test.step('Konto anlegen und bestaetigen', async () => {
    await knopf(page, 'Speichern und später weitermachen').click();
    await dialog.getByLabel('E-Mail-Adresse').fill(EMAIL);
    await dialog.getByLabel('Passwort').fill(PASSWORT);
    await knopf(page, 'Konto anlegen').click();
    await knopf(page, 'Ich habe bestätigt, jetzt speichern').click();
    await expect(dialog.getByText('Öffne zuerst den Link')).toBeVisible();

    const mailTab = await page.context().newPage();
    await mailTab.goto(await linkAusMail('email-bestaetigen'));
    await mailTab.getByLabel('Passwort').fill(PASSWORT);
    await knopf(mailTab, 'Adresse bestätigen').click();
    await expect(mailTab.getByText('Deine Adresse ist bestätigt')).toBeVisible();
    await mailTab.close();
    await knopf(page, 'Ich habe bestätigt, jetzt speichern').click();
  });

  await test.step('nur mit Einwilligung speichern', async () => {
    await dialog.getByLabel('Name der Prüfung').fill('Köln "&" <b>');
    await knopf(page, 'Speichern').click();
    await expect(dialog.getByText('Ohne deine Einwilligung')).toBeVisible();
    await dialog.getByRole('checkbox', { name: /Ich willige ein/ }).check();
    await knopf(page, 'Speichern').click();
    await expect(page.getByRole('heading', { name: 'Gespeichert' })).toBeFocused();
  });

  await test.step('in zwei Tabs mit abgelaufenem Zugang weiterarbeiten', async () => {
    await page.context().clearCookies({ name: 'zugang' });
    const zweiter = await page.context().newPage();
    await Promise.all([page.goto('/pruefungen'), zweiter.goto('/pruefungen')]);
    for (const tab of [page, zweiter])
      await expect(tab.getByRole('heading', { name: 'Köln "&" <b>' })).toBeVisible();
    await zweiter.close();
  });

  await test.step('abmelden laesst nichts zurueck', async () => {
    await knopf(page, 'Abmelden').click();
    await expect(page).toHaveURL('/');
    const rest = await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }));
    expect(rest).not.toMatch(/1990-05-14|50667/);
    expect(await page.context().cookies()).toEqual([]);
  });

  await test.step('auf einem anderen Geraet oeffnen, aendern, ersetzen', async () => {
    const geraet = await browser.newContext({ baseURL: 'http://localhost:5199' });
    const tab = await geraet.newPage();
    await tab.route('**/referenz/antragsweg*', (route) => route.abort());
    await tab.goto('/pruefungen');
    await tab.getByLabel('E-Mail-Adresse').fill(EMAIL);
    await tab.getByLabel('Passwort').fill(PASSWORT);
    await knopf(tab, 'Anmelden').click();
    const oeffnen = async () => {
      await knopf(tab, 'Köln "&" <b> öffnen').click();
      await tab.getByRole('link', { name: 'Angaben ändern' }).click();
      await weiter(tab);
    };
    await oeffnen();
    await expect(tab.getByLabel('Geburtsdatum')).toHaveValue('1990-05-14');
    await weiter(tab);
    await tab.getByLabel('Nettoeinkommen im Monat').fill('1500');
    await weiter(tab);
    await tab.locator('form button[type=submit]').click();
    await knopf(tab, /ersetzen$/).click();
    await tab.getByRole('link', { name: 'Zu meinen Prüfungen' }).click();
    await oeffnen();
    await weiter(tab);
    await expect(tab.getByLabel('Nettoeinkommen im Monat')).toHaveValue('1500');

    // Das neue Passwort unten muss auch dieses Geraet abmelden
    await page.goto('/konto/passwort-vergessen');
    await page.getByLabel('E-Mail-Adresse').fill(EMAIL);
    await knopf(page, 'Link schicken').click();
    await page.goto(await linkAusMail('passwort-zuruecksetzen'));
    await page.getByLabel('Neues Passwort').fill(NEUES_PASSWORT);
    await knopf(page, 'Passwort speichern').click();
    await expect(page.getByText('Dein neues Passwort gilt')).toBeVisible();
    await tab.goto('/pruefungen');
    await expect(knopf(tab, 'Anmelden')).toBeVisible();
    await geraet.close();
  });

  await test.step('Konto loeschen', async () => {
    await page.getByRole('link', { name: 'Anmelden' }).click();
    await page.getByLabel('E-Mail-Adresse').fill(EMAIL);
    await page.getByLabel('Passwort').fill(NEUES_PASSWORT);
    await knopf(page, 'Anmelden').click();
    await passtInDieBreite(page);
    await knopf(page, 'Konto löschen').click();
    await dialog.getByLabel('Passwort').fill(NEUES_PASSWORT);
    await dialog.getByRole('button', { name: 'Konto löschen' }).click();
    await expect(page.getByText('sind gelöscht')).toBeVisible();
  });

  expect(abstuerze).toEqual([]);
});
