import {
  aktuellerRechtsstand,
  ermittleFolgeleistungen,
  istRechtsstandAktuell,
  pruefe,
  type ReferenzdatenPort,
} from '@eligibilitycheck/eligibility';
import type { PruefungRequest, PruefungResponse } from '@eligibilitycheck/shared';

/**
 * Der Kern-Anwendungsfall: Haushalt rein, Ergebnisse raus.
 *
 * ZUSTANDSLOS, ARCHITEKTONISCH DURCHGESETZT (docs/architektur.md 6, SPEC.md 9.2):
 * Dieser Service bekommt bewusst KEIN Repository injiziert — nur den
 * ReferenzdatenPort. Er *kann* nicht speichern, es existiert kein Pfad dorthin.
 * Das ist der Unterschied zwischen "wir speichern nichts" als Zusicherung und
 * als Eigenschaft.
 *
 * Wer hier ein Repository ergaenzt, hebt das Versprechen aus SPEC.md 9.2 auf.
 * Der bewusste Uebergang "anonym -> gespeichert" ist ein eigener Endpunkt
 * (POST /haushalte), nicht eine Erweiterung dieses Services.
 */
export class PruefungService {
  constructor(private readonly referenzdaten: ReferenzdatenPort) {}

  fuehreDurch(anfrage: PruefungRequest): PruefungResponse {
    const stichtag = anfrage.haushalt.pruefungsStichtag;
    const konstanten = aktuellerRechtsstand(stichtag);

    const antworten = anfrage.systemSpecificAnswers
      ? { systemSpecificAnswers: anfrage.systemSpecificAnswers }
      : {};
    const ergebnisse = pruefe({
      haushalt: anfrage.haushalt,
      interessierendeSysteme: anfrage.interessierendeSysteme,
      ...antworten,
      referenzdaten: this.referenzdaten,
      rechtsstandVersion: konstanten.version,
    });

    return {
      ergebnisse,
      // SPEC.md 6.5.7 — aus den fertigen Ergebnissen, ohne eigene Rechnung
      folgeleistungen: ermittleFolgeleistungen({
        ergebnisse,
        haushalt: anfrage.haushalt,
        ...antworten,
        rechtsstandVersion: konstanten.version,
      }),
      rechtsstandVersion: konstanten.version,
      // false -> die UI zeigt den Veraltungs-Hinweis (architektur.md 12.2)
      rechtsstandAktuell: istRechtsstandAktuell(konstanten, stichtag),
    };
  }
}
