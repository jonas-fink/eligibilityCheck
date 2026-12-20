import { model, Schema, type Types } from 'mongoose';

/**
 * Die Collections der Konten (docs/architektur.md 9.1, 10.1). Was hereinkommt, ist
 * schon mit Zod geprueft; hier stehen nur Typen und Indizes.
 *
 * TTL-Indizes raeumen verzoegert auf — der Ablauf wird zusaetzlich im Code geprueft.
 */

export interface UserDokument {
  _id: Types.ObjectId;
  /** kleingeschrieben */
  email: string;
  /** vorher keine Anmeldung (architektur.md 9.1) */
  emailVerifiziert: boolean;
  /** Argon2id, Salt und Parameter stecken im String */
  passwordHash: string;
  erstelltAm: Date;
  /** Steht in jedem Token; ein neues Passwort zaehlt hoch und beendet damit alle Sitzungen */
  sitzungsVersion: number;
  /** Grundlage der Inaktivitaetsloeschung (architektur.md 10.4) */
  zuletztAngemeldet?: Date;
  /** Die Warnung ist verschickt; jede Anmeldung nimmt sie zurueck (10.4) */
  loeschungAngekuendigtAm?: Date;
}

const UserSchema = new Schema<UserDokument>({
  email: { type: String, required: true, unique: true },
  emailVerifiziert: { type: Boolean, required: true },
  passwordHash: { type: String, required: true },
  erstelltAm: { type: Date, required: true },
  sitzungsVersion: { type: Number, default: 0 },
  zuletztAngemeldet: Date,
  loeschungAngekuendigtAm: Date,
});
export const UserModel = model('User', UserSchema, 'users');

export interface RefreshTokenDokument {
  /** SHA-256; der Wert selbst liegt nur im Cookie */
  tokenHash: string;
  /** Alle Tokens einer Anmeldung — bei Diebstahl faellt die ganze Familie */
  familieId: string;
  userId: Types.ObjectId;
  angemeldetBleiben: boolean;
  sitzungsVersion: number;
  laeuftAbAm: Date;
  /** Verbrauchte bleiben liegen, sonst waere Wiederverwendung nicht erkennbar */
  verwendetAm?: Date;
}

const RefreshTokenSchema = new Schema<RefreshTokenDokument>({
  tokenHash: { type: String, required: true, unique: true },
  familieId: { type: String, required: true, index: true },
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  angemeldetBleiben: { type: Boolean, required: true },
  sitzungsVersion: { type: Number, required: true },
  laeuftAbAm: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  verwendetAm: Date,
});
export const RefreshTokenModel = model('RefreshToken', RefreshTokenSchema, 'refreshTokens');

export interface VerifizierungsTokenDokument {
  tokenHash: string;
  userId: Types.ObjectId;
  zweck: 'email' | 'passwort';
  laeuftAbAm: Date;
}

const VerifizierungsTokenSchema = new Schema<VerifizierungsTokenDokument>({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  zweck: { type: String, required: true, enum: ['email', 'passwort'] },
  laeuftAbAm: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});
export const VerifizierungsTokenModel = model(
  'VerifizierungsToken',
  VerifizierungsTokenSchema,
  'verifizierungsTokens',
);
