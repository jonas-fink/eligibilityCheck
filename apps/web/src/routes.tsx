import { createBrowserRouter } from 'react-router';
import { Layout } from './layout/Layout.js';
import { Datenquellen } from './pages/Datenquellen.js';
import { Report } from './pages/Report.js';
import { Start } from './pages/Start.js';
import { Wizard } from './pages/Wizard.js';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Start /> },
      { path: '/pruefung', element: <Wizard /> },
      { path: '/ergebnis', element: <Report /> },
      { path: '/datenquellen', element: <Datenquellen /> },
    ],
  },
]);
