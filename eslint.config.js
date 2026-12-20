import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importX from 'eslint-plugin-import-x';
import globals from 'globals';

/**
 * Flat Config. Drei Regeln tragen hier fachliches Gewicht — sie sind der Grund,
 * dass ESLint bereits im Fundament steht und nicht spaeter nachgereicht wird:
 *
 *  1. Reinheitsregel fuer packages/eligibility (docs/architektur.md 3.2)
 *  2. .js-Endung in relativen Importen unter NodeNext (docs/konventionen.md 3)
 *  3. keine Default-Exporte (docs/konventionen.md 3)
 */
export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/dist-types/**',
      '**/dist-types-node/**',
      '**/node_modules/**',
      'data/**',
      'docs/**',
      'Claude outputs/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: globals.node,
    },
    plugins: { 'import-x': importX },
    rules: {
      // konventionen.md 3 — benannte Exporte lassen sich zuverlaessig umbenennen und suchen
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportDefaultDeclaration',
          message: 'Keine Default-Exporte (docs/konventionen.md 3).',
        },
      ],
      // konventionen.md 3 — kein any; an Systemgrenzen kommt unknown herein und wird mit Zod geparst
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // ---------------------------------------------------------------------------
  // Die Reinheitsregel. docs/architektur.md 3.2: packages/eligibility darf nichts
  // aus der Umgebung kennen — kein Express, kein Mongoose, kein Dateisystem, keine
  // Umgebungsvariablen. Erzwungen, nicht zugesagt.
  // ---------------------------------------------------------------------------
  {
    files: ['packages/eligibility/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'express',
              message: 'packages/eligibility kennt kein HTTP (architektur.md 3.2).',
            },
            {
              name: 'mongoose',
              message: 'packages/eligibility kennt keine Datenbank (architektur.md 3.2).',
            },
            {
              name: 'mongodb',
              message: 'packages/eligibility kennt keine Datenbank (architektur.md 3.2).',
            },
            { name: 'pino', message: 'packages/eligibility loggt nicht (architektur.md 3.2).' },
          ],
          patterns: [
            {
              group: ['node:*', 'fs', 'path', 'os', 'crypto', 'child_process'],
              message:
                'packages/eligibility kennt kein Dateisystem und keine Node-Umgebung. Daten kommen ueber einen Port herein (architektur.md 3.2, 8.3).',
            },
          ],
        },
      ],
      // konventionen.md 5 — jede Berechnung bekommt ihren Stichtag hereingereicht
      'no-restricted-globals': [
        'error',
        {
          name: 'process',
          message: 'Keine Umgebungsvariablen in der Fachlogik (architektur.md 3.2).',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Date',
          property: 'now',
          message: 'Der Stichtag wird hereingereicht, nie selbst geholt (konventionen.md 5).',
        },
        {
          object: 'Math',
          property: 'random',
          message: 'Rule-Module sind rein: gleiche Eingabe, gleiches Ergebnis (konventionen.md 6).',
        },
      ],
    },
  },

  // ---------------------------------------------------------------------------
  // NodeNext-Pakete: relative Importe tragen die Endung .js (konventionen.md 3).
  // apps/web ist bewusst ausgenommen — dort bundelt Vite, es gibt keine
  // Node-ESM-Aufloesung zur Laufzeit.
  // ---------------------------------------------------------------------------
  {
    files: ['packages/**/*.ts', 'apps/api/**/*.ts'],
    rules: {
      'import-x/extensions': [
        'error',
        'ignorePackages',
        { ts: 'never', tsx: 'never', js: 'always' },
      ],
    },
  },

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },

  { files: ['**/*.test.ts', '**/*.test.tsx'], languageOptions: { globals: { ...globals.node } } },

  // Werkzeug-Konfigurationen: Vite, Vitest und ESLint lesen ausschliesslich
  // einen Default-Export. Die Regel aus konventionen.md 3 gilt fuer Quellcode,
  // nicht fuer Dateien, deren Form das Werkzeug vorgibt.
  {
    files: ['**/vite.config.ts', '**/vitest.config.ts', 'playwright.config.ts', 'eslint.config.js'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);
