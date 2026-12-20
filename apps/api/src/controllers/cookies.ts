import type { Request } from 'express';

export const ZUGANG = 'zugang';
export const ERNEUERUNG = 'erneuerung';

/** Unsere Werte sind base64url, also ohne Sonderzeichen — kein Dekodieren noetig. */
export function cookie(req: Request, name: string): string | undefined {
  const paar = req.headers.cookie?.split('; ').find((eintrag) => eintrag.startsWith(`${name}=`));
  return paar?.slice(name.length + 1);
}
