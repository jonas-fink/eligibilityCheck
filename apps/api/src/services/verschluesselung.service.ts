import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/** Schluessel je Version; geschrieben wird immer mit `aktuelleVersion` (architektur.md 10.3). */
export interface Schluesselbund {
  schluessel: ReadonlyMap<number, Buffer>;
  aktuelleVersion: number;
}

/**
 * Zu welchem Dokument ein Chiffrat gehoert. Geht als Zusatzdaten (AAD) in GCM ein:
 * Wer ein Chiffrat in ein anderes Konto kopiert, kann es dort nicht entschluesseln.
 */
export interface Zugehoerigkeit {
  userId: string;
  id: string;
}

const FORMAT = 'v1';
const VERFAHREN = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Als JSON, damit ("a", "bc") und ("ab", "c") verschieden bleiben. Die
// Schluesselversion ist dabei, obwohl ein falscher Schluessel ohnehin scheitert:
// So ist das ganze Praefix gegen Veraendern geschuetzt.
const zusatzdaten = (keyVersion: number, { userId, id }: Zugehoerigkeit) =>
  Buffer.from(JSON.stringify([FORMAT, keyVersion, userId, id]));

/**
 * AES-256-GCM aus `node:crypto` (architektur.md 10.2). Ergebnis:
 * `v1:<keyVersion>:<iv>:<tag>:<chiffrat>`, die letzten drei base64.
 */
export function verschluessele(
  klartext: string,
  gehoertZu: Zugehoerigkeit,
  { schluessel, aktuelleVersion }: Schluesselbund,
): string {
  const key = schluessel.get(aktuelleVersion);
  if (!key) throw new Error('Kein Schluessel fuer die aktuelle Version');
  // Jedes Mal neu: Ein wiederverwendeter IV bricht GCM vollstaendig
  const iv = randomBytes(IV_BYTES);
  const chiffre = createCipheriv(VERFAHREN, key, iv, { authTagLength: TAG_BYTES });
  chiffre.setAAD(zusatzdaten(aktuelleVersion, gehoertZu));
  const chiffrat = Buffer.concat([chiffre.update(klartext, 'utf8'), chiffre.final()]);
  const teile = [iv, chiffre.getAuthTag(), chiffrat].map((teil) => teil.toString('base64'));
  return [FORMAT, aktuelleVersion, ...teile].join(':');
}

/**
 * Wirft, wenn Format, Schluessel, Zugehoerigkeit oder Inhalt nicht stimmen. Die
 * Meldungen nennen nie Klartext oder Chiffrat — sie landen im Log.
 */
export function entschluessele(
  gespeichert: string,
  gehoertZu: Zugehoerigkeit,
  { schluessel }: Schluesselbund,
): string {
  const [format, version, ...rest] = gespeichert.split(':');
  const [iv, tag, chiffrat] = rest.map((teil) => Buffer.from(teil, 'base64'));
  if (format !== FORMAT || rest.length !== 3 || !iv || !tag || !chiffrat) {
    throw new Error('Verschluesselter Inhalt hat ein unbekanntes Format');
  }
  const keyVersion = Number(version);
  const key = schluessel.get(keyVersion);
  if (!key) throw new Error('Kein Schluessel fuer die Version dieses Inhalts');
  try {
    // authTagLength ist Pflicht: Ohne sie naehme Node auch gekuerzte, erratbare Tags an
    const chiffre = createDecipheriv(VERFAHREN, key, iv, { authTagLength: TAG_BYTES });
    chiffre.setAAD(zusatzdaten(keyVersion, gehoertZu));
    chiffre.setAuthTag(tag);
    return Buffer.concat([chiffre.update(chiffrat), chiffre.final()]).toString('utf8');
  } catch {
    throw new Error('Verschluesselter Inhalt ist veraendert oder gehoert nicht hierher');
  }
}
