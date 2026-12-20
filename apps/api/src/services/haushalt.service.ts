import { aktuellerRechtsstand } from '@eligibilitycheck/eligibility';
import {
  HaushaltInhaltSchema,
  PruefungResponseSchema,
  type GespeicherterHaushalt,
  type HaushaltInhalt,
  type HaushaltUebersicht,
} from '@eligibilitycheck/shared';
import { Types } from 'mongoose';
import { HaushaltModel, type HaushaltDokument } from '../models/haushalt.model.js';
import { UserModel } from '../models/konto.model.js';
import { KontoFehler } from './konto.service.js';
import { entschluessele, verschluessele, type Schluesselbund } from './verschluesselung.service.js';

/** Reicht fuer Szenarien und begrenzt, was ein Konto ablegen kann. */
export const MAX_HAUSHALTE = 20;

/** Passt ein altes Ergebnis nicht mehr zum Format, bleiben wenigstens die Angaben. */
const InhaltLesenSchema = HaushaltInhaltSchema.extend({
  ergebnis: PruefungResponseSchema.nullable().catch(null),
});

/**
 * Gespeicherte Haushalte (SPEC.md 7, docs/architektur.md 10.2). Jede Abfrage traegt
 * die `userId`: Ein fremder Haushalt ist nicht verboten, sondern nicht vorhanden.
 */
export class HaushaltService {
  constructor(private readonly schluessel: Schluesselbund) {}

  async liste(userId: string): Promise<HaushaltUebersicht[]> {
    const dokumente = await HaushaltModel.find({ userId }).sort({ geaendertAm: -1 });
    return dokumente.map((dokument) => uebersicht(dokument, this.lies(dokument).name));
  }

  async oeffne(userId: string, id: string): Promise<GespeicherterHaushalt> {
    const dokument = Types.ObjectId.isValid(id)
      ? await HaushaltModel.findOne({ _id: id, userId })
      : null;
    if (!dokument) throw new KontoFehler('haushaltNichtGefunden');
    const { name, ...inhalt } = this.lies(dokument);
    return { ...uebersicht(dokument, name), ...inhalt };
  }

  async speichere(
    userId: string,
    inhalt: HaushaltInhalt,
    einwilligungVersion: string,
  ): Promise<HaushaltUebersicht> {
    // ponytail: zwei gleichzeitige Anfragen koennen die Grenze um eins ueberschreiten
    if ((await HaushaltModel.countDocuments({ userId })) >= MAX_HAUSHALTE) {
      throw new KontoFehler('zuVieleHaushalte');
    }
    // Die Kennung geht in die Verschluesselung ein, also vorher vergeben
    const _id = new Types.ObjectId();
    const jetzt = new Date();
    const dokument = await HaushaltModel.create({
      _id,
      userId,
      ...this.verschluesselt(userId, _id.toString(), inhalt),
      einwilligungAm: jetzt,
      einwilligungVersion,
      geaendertAm: jetzt,
    });
    /*
     * Ein Access-Token gilt nach dem Loeschen des Kontos noch bis zu 15 Minuten. Erst
     * nach dem Schreiben geprueft, damit auch ein gleichzeitiges Loeschen auffaellt.
     */
    if (!(await UserModel.exists({ _id: userId }))) {
      await HaushaltModel.deleteOne({ _id });
      throw new KontoFehler('sitzungAbgelaufen');
    }
    return uebersicht(dokument, inhalt.name);
  }

  async aendere(userId: string, id: string, inhalt: HaushaltInhalt): Promise<HaushaltUebersicht> {
    const dokument = Types.ObjectId.isValid(id)
      ? await HaushaltModel.findOneAndUpdate(
          { _id: id, userId },
          {
            // Einheitliche Schreibweise: Die Kennung geht in die Verschluesselung ein
            ...this.verschluesselt(userId, new Types.ObjectId(id).toString(), inhalt),
            geaendertAm: new Date(),
          },
          { returnDocument: 'after' },
        )
      : null;
    if (!dokument) throw new KontoFehler('haushaltNichtGefunden');
    return uebersicht(dokument, inhalt.name);
  }

  async loesche(userId: string, id: string): Promise<void> {
    const { deletedCount } = Types.ObjectId.isValid(id)
      ? await HaushaltModel.deleteOne({ _id: id, userId })
      : { deletedCount: 0 };
    if (deletedCount === 0) throw new KontoFehler('haushaltNichtGefunden');
  }

  private verschluesselt(userId: string, id: string, inhalt: HaushaltInhalt) {
    return {
      inhalt: verschluessele(JSON.stringify(inhalt), { userId, id }, this.schluessel),
      rechtsstandVersion: inhalt.ergebnis.rechtsstandVersion,
    };
  }

  private lies(dokument: HaushaltDokument) {
    const gehoertZu = { userId: dokument.userId.toString(), id: dokument._id.toString() };
    return InhaltLesenSchema.parse(
      JSON.parse(entschluessele(dokument.inhalt, gehoertZu, this.schluessel)),
    );
  }
}

function uebersicht(dokument: HaushaltDokument, name: string): HaushaltUebersicht {
  const heute = new Date().toISOString().slice(0, 10);
  return {
    id: dokument._id.toString(),
    name,
    rechtsstandVersion: dokument.rechtsstandVersion,
    rechtsstandVeraltet: dokument.rechtsstandVersion !== aktuellerRechtsstand(heute).version,
    geaendertAm: dokument.geaendertAm.toISOString(),
  };
}
