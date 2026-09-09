import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'shared',
          root: './packages/shared',
          environment: 'node',
        },
      },
      {
        test: {
          name: 'eligibility',
          root: './packages/eligibility',
          environment: 'node',
        },
      },
      {
        test: {
          name: 'api',
          root: './apps/api',
          environment: 'node',
        },
      },
      // apps/web bringt seine eigene Konfiguration mit — dort haengen die
      // React- und Tailwind-Plugins dran, die die Tests zum Rendern brauchen.
      './apps/web/vite.config.ts',
    ],
  },
});
