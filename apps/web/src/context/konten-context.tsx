import { createContext, useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/api-client.js';

/**
 * Kann dieser Server Konten? Ohne Datenbank und Mailversand laeuft die App ohne
 * sie (docs/architektur.md 10.3) — dann gibt es auch keine Schaltflaeche dafuer.
 * Antwortet der Server nicht, bleibt es bei `false`.
 */
export const KontenContext = createContext(false);

export function KontenProvider({ children }: { children: ReactNode }) {
  const [an, setAn] = useState(false);
  useEffect(() => {
    getJson<{ konten?: boolean }>('/gesundheit').then(
      ({ konten }) => setAn(konten === true),
      () => {},
    );
  }, []);
  return <KontenContext.Provider value={an}>{children}</KontenContext.Provider>;
}
