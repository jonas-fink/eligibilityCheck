import {
  AnmeldungSchema,
  EmailBestaetigenSchema,
  KontoLoeschenSchema,
  PasswortVergessenSchema,
  PasswortZuruecksetzenSchema,
  RegistrierungSchema,
} from '@eligibilitycheck/shared';
import type { CookieOptions, Request, Response } from 'express';
import {
  ERNEUERUNG_MS,
  KontoFehler,
  ZUGANG_MS,
  type KontoService,
  type Sitzung,
} from '../services/konto.service.js';
import { cookie, ERNEUERUNG, ZUGANG } from './cookies.js';

/**
 * Express 5 reicht Fehler aus async-Handlern selbst an die Fehler-Middleware weiter.
 * `sicher`: Cookies nur ueber https — aus bei der Entwicklung auf http://localhost.
 */
export function authController(konto: KontoService, sicher: boolean) {
  const basis: CookieOptions = { httpOnly: true, secure: sicher, sameSite: 'lax' };
  const zugangOptionen = { ...basis, path: '/api' };
  // Geht nur an die Auth-Endpunkte, nicht bei jeder Anfrage mit
  const erneuerungOptionen = { ...basis, path: '/api/v1/auth' };

  function setzeCookies(res: Response, sitzung: Sitzung): void {
    // Ohne „Angemeldet bleiben“ kein maxAge: Das Cookie endet mit dem Browser
    const dauer = (ms: number) => (sitzung.angemeldetBleiben ? { maxAge: ms } : {});
    res.cookie(ZUGANG, sitzung.zugang, { ...zugangOptionen, ...dauer(ZUGANG_MS) });
    res.cookie(ERNEUERUNG, sitzung.erneuerung, { ...erneuerungOptionen, ...dauer(ERNEUERUNG_MS) });
  }
  function loescheCookies(res: Response): void {
    res.clearCookie(ZUGANG, zugangOptionen);
    res.clearCookie(ERNEUERUNG, erneuerungOptionen);
  }

  /** Antwortet sofort: Die Dauer verriete sonst, ob es zu der Adresse ein Konto gibt. */
  function imHintergrund(req: Request, res: Response, arbeit: Promise<void>): void {
    arbeit.catch((fehler: unknown) => {
      // Nur die Art: Die Meldung eines Mailanbieters kann die Adresse enthalten (11.2)
      const art = fehler instanceof Error ? fehler.name : 'unbekannt';
      req.log.error({ art }, 'Mail nicht verschickt');
    });
    res.status(202).json({});
  }

  return {
    registrierung(req: Request, res: Response): void {
      const angaben = RegistrierungSchema.parse(req.body);
      imHintergrund(req, res, konto.registriere(angaben));
    },
    async emailBestaetigen(req: Request, res: Response): Promise<void> {
      await konto.bestaetigeEmail(EmailBestaetigenSchema.parse(req.body));
      res.status(200).json({});
    },
    async anmeldung(req: Request, res: Response): Promise<void> {
      setzeCookies(res, await konto.meldeAn(AnmeldungSchema.parse(req.body)));
      res.status(200).json({});
    },
    async erneuern(req: Request, res: Response): Promise<void> {
      try {
        setzeCookies(res, await konto.erneuere(cookie(req, ERNEUERUNG)));
      } catch (fehler) {
        if (fehler instanceof KontoFehler) loescheCookies(res);
        throw fehler;
      }
      res.status(200).json({});
    },
    async abmeldung(req: Request, res: Response): Promise<void> {
      await konto.meldeAb(cookie(req, ERNEUERUNG));
      loescheCookies(res);
      res.status(200).json({});
    },
    passwortVergessen(req: Request, res: Response): void {
      const { email } = PasswortVergessenSchema.parse(req.body);
      imHintergrund(req, res, konto.fordereResetAn(email));
    },
    async kontoLoeschen(req: Request, res: Response): Promise<void> {
      await konto.loescheKonto(req.userId, KontoLoeschenSchema.parse(req.body).passwort);
      loescheCookies(res);
      res.status(200).json({});
    },
    async passwortZuruecksetzen(req: Request, res: Response): Promise<void> {
      await konto.setzePasswortZurueck(PasswortZuruecksetzenSchema.parse(req.body));
      loescheCookies(res);
      res.status(200).json({});
    },
  };
}
