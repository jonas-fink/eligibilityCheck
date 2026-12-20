import { createBrowserRouter, Outlet, ScrollRestoration, type RouteObject } from 'react-router';
import { Layout } from './layout/Layout.js';
import { Datenquellen } from './pages/Datenquellen.js';
import { Fehlerseite, NichtGefunden } from './pages/Fehlerseiten.js';
import { EmailBestaetigen, PasswortVergessen, PasswortZuruecksetzen } from './pages/KontoSeiten.js';
import { MeinePruefungen } from './pages/MeinePruefungen.js';
import { Report } from './pages/Report.js';
import { Start } from './pages/Start.js';
import { Wizard } from './pages/Wizard.js';

/** Exportiert, damit Tests denselben Baum mit einem Memory-Router aufbauen. */
export const routen: RouteObject[] = [
  {
    element: <Layout />,
    // Absturz irgendwo darunter: Fehlerseite, mit Rahmen
    errorElement: (
      <Layout>
        <Fehlerseite />
      </Layout>
    ),
    children: [
      { path: '/', element: <Start /> },
      { path: '/pruefung', element: <Wizard /> },
      { path: '/ergebnis', element: <Report /> },
      { path: '/pruefungen', element: <MeinePruefungen /> },
      // Ziele der Links in unseren Mails (apps/api konto.service.ts)
      { path: '/konto/email-bestaetigen', element: <EmailBestaetigen /> },
      { path: '/konto/passwort-vergessen', element: <PasswortVergessen /> },
      { path: '/konto/passwort-zuruecksetzen', element: <PasswortZuruecksetzen /> },
      { path: '/datenquellen', element: <Datenquellen /> },
      { path: '*', element: <NichtGefunden /> },
    ],
  },
];

export const router = createBrowserRouter([
  {
    // Neue Seite oben beginnen, „Zurück“ an der alten Stelle
    element: (
      <>
        <Outlet />
        <ScrollRestoration />
      </>
    ),
    children: routen,
  },
]);
