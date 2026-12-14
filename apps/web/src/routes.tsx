import { createBrowserRouter, type RouteObject } from 'react-router';
import { Layout } from './layout/Layout.js';
import { Datenquellen } from './pages/Datenquellen.js';
import { Fehlerseite, NichtGefunden } from './pages/Fehlerseiten.js';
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
      { path: '/datenquellen', element: <Datenquellen /> },
      { path: '*', element: <NichtGefunden /> },
    ],
  },
];

export const router = createBrowserRouter(routen);
