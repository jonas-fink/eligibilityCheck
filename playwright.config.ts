import { defineConfig, devices } from '@playwright/test';

/**
 * Ein End-to-End-Pfad (docs/architektur.md 14) gegen die gebaute App. Vorher
 * `npm run build`. Die API startet der Test selbst, er liest ihre Mails mit.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    // Das installierte Chrome; auf den GitHub-Rechnern ist es vorhanden
    channel: 'chrome',
    baseURL: 'http://localhost:5199',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx vite preview --port 5199 --strictPort',
    cwd: 'apps/web',
    env: { VITE_API_ZIEL: 'http://localhost:8199' },
    url: 'http://localhost:5199',
  },
});
