import { model, Schema, type Types } from 'mongoose';

/**
 * Ein gespeicherter Haushalt (docs/architektur.md 10.2). Alles ueber den Menschen
 * steckt verschluesselt in `inhalt`. Wer hier ein Feld im Klartext ergaenzt, legt
 * es offen in die Datenbank.
 */
export interface HaushaltDokument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  inhalt: string;
  rechtsstandVersion: string;
  einwilligungAm: Date;
  einwilligungVersion: string;
  geaendertAm: Date;
}

const HaushaltSchema = new Schema<HaushaltDokument>({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  inhalt: { type: String, required: true },
  rechtsstandVersion: { type: String, required: true },
  einwilligungAm: { type: Date, required: true },
  einwilligungVersion: { type: String, required: true },
  geaendertAm: { type: Date, required: true },
});
export const HaushaltModel = model('Haushalt', HaushaltSchema, 'haushalte');
