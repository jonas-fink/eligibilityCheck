declare global {
  namespace Express {
    interface Request {
      /** Korrelations-ID fuer Logs und Fehlermeldungen (docs/architektur.md 11.1) */
      korrelationsId: string;
      /** Gesetzt von `nurAngemeldet`; auf anderen Routen nicht vorhanden */
      userId: string;
    }
  }
}

export {};
