import mongoose from 'mongoose';
import { HaushaltModel } from '../models/haushalt.model.js';
import { RefreshTokenModel, UserModel, VerifizierungsTokenModel } from '../models/konto.model.js';

/**
 * Verbindet beim Start. Scheitert das, startet der Prozess nicht — eine falsche
 * Adresse faellt so beim Ausrollen auf und nicht beim ersten Speichern. Faellt die
 * Datenbank spaeter aus, verbindet der Treiber selbst neu; die anonyme Pruefung
 * braucht sie nicht und laeuft weiter (architektur.md 10.1).
 */
export async function verbindeDatenbank(
  uri: string,
  dbName: string,
  zeitlimitMs = 10_000,
): Promise<void> {
  try {
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: zeitlimitMs });
    // Erst mit den Indizes ist eine E-Mail-Adresse wirklich eindeutig
    await Promise.all(
      [UserModel, RefreshTokenModel, VerifizierungsTokenModel, HaushaltModel].map((modell) =>
        modell.init(),
      ),
    );
  } catch (fehler) {
    // Nur die Art des Fehlers: Die Originalmeldung kann Adresse und Zugangsdaten enthalten
    const art = fehler instanceof Error ? fehler.name : 'unbekannt';
    throw new Error(`Datenbank nicht erreichbar (${art}). MONGODB_URI und Zugriffsliste pruefen.`);
  }
}

export async function trenneDatenbank(): Promise<void> {
  await mongoose.disconnect();
}
