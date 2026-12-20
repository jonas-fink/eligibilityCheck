export interface Mail {
  an: string;
  betreff: string;
  text: string;
}
export type Mailversand = (mail: Mail) => Promise<void>;

/**
 * Nur fuer die Entwicklung: Die Mail landet im Terminal statt im Postfach. Sie
 * enthaelt Adresse und Link, darf also nie in Produktion laufen — server.ts
 * verhindert das. Der echte Versand kommt, sobald ein Anbieter mit EU-Verarbeitung
 * und AVV feststeht (docs/architektur.md 15).
 */
export const mailInsTerminal: Mailversand = (mail) => {
  process.stdout.write(`\n--- Mail an ${mail.an}: ${mail.betreff}\n${mail.text}\n---\n`);
  return Promise.resolve();
};

const GRUSS = 'EligibilityCheck';

export const mailBestaetigen = (an: string, link: string): Mail => ({
  an,
  betreff: 'Bitte bestätige deine E-Mail-Adresse',
  text: `Hallo,

mit diesem Link bestätigst du deine Adresse. Dort gibst du noch einmal das Passwort ein, das du gewählt hast:

${link}

Der Link gilt 24 Stunden. Du hast dich nicht registriert? Dann ignoriere diese Mail und klicke nicht auf den Link.

${GRUSS}`,
});

export const mailSchonRegistriert = (an: string, link: string): Mail => ({
  an,
  betreff: 'Du hast schon ein Konto',
  text: `Hallo,

jemand wollte sich mit deiner Adresse registrieren. Du hast aber schon ein Konto und kannst dich einfach anmelden.

Passwort vergessen? Hier kannst du ein neues anfordern:

${link}

Du warst das nicht? Dann musst du nichts tun, an deinem Konto hat sich nichts geändert.

${GRUSS}`,
});

export const mailPasswortReset = (an: string, link: string): Mail => ({
  an,
  betreff: 'Neues Passwort setzen',
  text: `Hallo,

mit diesem Link setzt du ein neues Passwort:

${link}

Der Link gilt eine Stunde und nur einmal. Du hast das nicht angefordert? Dann ignoriere diese Mail, dein altes Passwort gilt weiter.

${GRUSS}`,
});

export const mailLoeschungAngekuendigt = (an: string, datum: string, link: string): Mail => ({
  an,
  betreff: 'Wir löschen bald dein Konto',
  text: `Hallo,

du hast dich fast zwei Jahre nicht bei EligibilityCheck angemeldet. Damit wir deine Angaben nicht länger als nötig aufbewahren, löschen wir dein Konto und alle gespeicherten Prüfungen ab dem ${datum}.

Willst du sie behalten? Dann melde dich vorher einmal an:

${link}

Brauchst du sie nicht mehr, musst du nichts tun.

${GRUSS}`,
});
