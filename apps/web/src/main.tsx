import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { RouterProvider } from 'react-router';
import { KontenProvider } from './context/konten-context.js';
import { WizardProvider } from './context/wizard-context.js';
import { router } from './routes.js';
import { i18n } from './shared/i18n.js';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('rootelement #root fehlt');

createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <WizardProvider>
        <KontenProvider>
          <RouterProvider router={router} />
        </KontenProvider>
      </WizardProvider>
    </I18nextProvider>
  </StrictMode>,
);
