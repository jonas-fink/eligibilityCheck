import { describe, expect, it } from 'vitest';
import {
  aktuellerRechtsstand,
  alleRechtsstaende,
  istRechtsstandAktuell,
  ladeKonstanten,
  UnbekannterRechtsstand,
} from './index.js';

describe('Konstanten-Sets', () => {
  it('loest einen bekannten Rechtsstand auf', () => {
    expect(ladeKonstanten('2026-01').version).toBe('2026-01');
  });

  it('wirft bei einem unbekannten Rechtsstand', () => {
    // Ein fehlendes Set ist ein Programmierfehler, kein fachliches Ergebnis
    expect(() => ladeKonstanten('2019-01')).toThrow(UnbekannterRechtsstand);
  });

  it('waehlt das am Stichtag geltende Set', () => {
    expect(aktuellerRechtsstand('2026-06-15').version).toBe('2026-01');
  });

  it('wechselt zum 01.01.2027 auf das neue Set', () => {
    expect(aktuellerRechtsstand('2026-12-31').version).toBe('2026-01');
    expect(aktuellerRechtsstand('2027-01-01').version).toBe('2027-01');
  });

  it('2027-01 aendert nur die beabsichtigten Werte gegenueber 2026-01', () => {
    // Die Fortschreibung 2027 ist ausgesetzt (§ 43 Abs. 11 WoGG n.F.): Jede
    // weitere Abweichung waere ein Uebertragungsfehler beim Kopieren des Sets.
    const alt = ladeKonstanten('2026-01');
    const neu = ladeKonstanten('2027-01');
    const { vermoegensgrenze, ...neuOhneGrenze } = neu.wohngeld;
    expect(vermoegensgrenze).toBeDefined(); // § 21 Abs. 2 WoGG n.F.
    expect(alt.wohngeld.vermoegensgrenze).toBeUndefined();
    expect({ ...neuOhneGrenze, bagatellgrenzeCent: 0 }).toEqual({
      ...alt.wohngeld,
      bagatellgrenzeCent: 0,
    });
    expect(neu.schwellenwertVielleicht).toEqual(alt.schwellenwertVielleicht);
    // Neue Grundsicherung: in 2027 eingefroren (Haushaltsbegleitgesetz 2027, Vorbehalt)
    expect(neu.regelbedarf).toEqual(alt.regelbedarf);
    expect(neu.regelaltersgrenze).toEqual(alt.regelaltersgrenze);
    expect(neu.buergergeld).toEqual(alt.buergergeld);
    expect(neu.grundsicherung).toEqual(alt.grundsicherung);
    // § 6a BKGG 2027 unveraendert; Hoechstbetrag 297 Euro nur als Untergrenze (Vorbehalt)
    expect(neu.kinderzuschlag).toEqual(alt.kinderzuschlag);
    // UVG: nur der Mindestunterhalt (8. MinUhV-AendV, BGBl. 2026 I Nr. 376)
    expect({ ...neu.unterhaltsvorschuss, mindestunterhaltCent: null }).toEqual({
      ...alt.unterhaltsvorschuss,
      mindestunterhaltCent: null,
    });
    expect(neu.unterhaltsvorschuss.mindestunterhaltCent).toEqual({
      stufe1: 49700,
      stufe2: 57100,
      stufe3: 66900,
    });
    // BAföG: Betraege 2027 unveraendert; der Hinweis auf die geplante Erhoehung kommt dazu
    expect(neu.bafoeg).toEqual({ ...alt.bafoeg, erhoehungGeplant: true });
    // BAB: am 01.01.2027 aendert sich kein Wert (bab.md 10); das 30. BAföGÄndG ist nur Vorbehalt
    expect(neu.bab).toEqual(alt.bab);
    expect(neu.bab.freibetragVerguetungCent).toBe(8500); // § 67 Abs. 2 S. 2 Nr. 3 SGB III
    // Elterngeld: gilt nach dem Geburtsdatum, nicht nach dem Set
    expect(neu.elterngeld).toEqual(alt.elterngeld);
    // WBS: dieselbe Landestabelle (Vorbehalte SH, BW, SN)
    expect(neu.wbs).toBe(alt.wbs);
    // Folgeleistungen: nur die Schulbedarf-Termine 2027 (Vorbehalt HBG 2027) und der offene Rundfunkbeitrag
    expect({
      ...neu.folgeleistungen,
      bildungUndTeilhabe: { ...neu.folgeleistungen.bildungUndTeilhabe, schulbedarf: [] },
      rundfunkbeitrag: { ...neu.folgeleistungen.rundfunkbeitrag, beitrag: null },
    }).toEqual({
      ...alt.folgeleistungen,
      bildungUndTeilhabe: { ...alt.folgeleistungen.bildungUndTeilhabe, schulbedarf: [] },
      rundfunkbeitrag: { ...alt.folgeleistungen.rundfunkbeitrag, beitrag: null },
    });
    expect(neu.folgeleistungen.bildungUndTeilhabe.schulbedarf.every((s) => !s.bestaetigt)).toBe(
      true,
    );
    expect(neu.folgeleistungen.rundfunkbeitrag.beitrag).toBeNull(); // 2027 nicht bestaetigt
    expect(neu.wohngeld.bagatellgrenzeCent).toBe(1500); // § 21 Abs. 1 Nr. 1 WoGG n.F.
    expect(neu.kindergeldMonatlichCent).toBe(25900); // § 66 Abs. 1 EStG
  });

  it('meldet einen Stichtag hinter dem gueltigBis als nicht aktuell', () => {
    const set = aktuellerRechtsstand('2028-03-01');
    expect(istRechtsstandAktuell(set, '2028-03-01')).toBe(false);
  });
});

/**
 * docs/architektur.md 12.3 — der letzte Punkt des Pflegeprozesses: "Ein CI-Lauf
 * schlaegt Alarm, wenn `gueltigBis` des neuesten Sets weniger als 60 Tage in der
 * Zukunft liegt." Das macht aus einer Kalendererinnerung eine Build-Warnung.
 *
 * Bewusst hier als Test und nicht als eigenes CI-Skript: ein Werkzeug weniger,
 * und der Alarm laeuft bei jedem lokalen `npm test` mit.
 *
 * Schlaegt dieser Test fehl, ist das kein Fehler im Code — es ist die
 * Aufforderung, ein neues Konstanten-Set anzulegen (architektur.md 12.3).
 * Das bestehende Set wird dabei nicht geaendert.
 */
describe('Rechtsstands-Check (architektur.md 12.3)', () => {
  const VORLAUF_TAGE = 60;

  it('kein Vorbehalt ist ueber seinem Pruefdatum (typen.ts: vorbehalte)', () => {
    const heute = new Date().toISOString().slice(0, 10);
    const faellig = alleRechtsstaende().flatMap((set) =>
      (set.vorbehalte ?? [])
        .filter((v) => v.pruefenAb <= heute)
        .map((v) => `${set.version}: ${v.was}`),
    );
    expect(
      faellig,
      'Gegen das BGBl. pruefen, Wert ggf. anpassen, dann den Eintrag in `vorbehalte` loeschen.',
    ).toEqual([]);
  });

  it(`das neueste Konstanten-Set gilt noch mindestens ${VORLAUF_TAGE} Tage`, () => {
    const neuestes = alleRechtsstaende().at(-1);
    expect(neuestes).toBeDefined();

    const gueltigBis = Date.parse(`${neuestes!.gueltigBis}T23:59:59Z`);
    // eslint-disable-next-line no-restricted-properties -- der Check misst bewusst gegen die Wanduhr: er soll anschlagen, wenn das Set real ablaeuft
    const verbleibendeTage = Math.floor((gueltigBis - Date.now()) / 86_400_000);

    expect(
      verbleibendeTage,
      `Der neueste Rechtsstand (${neuestes!.version}) laeuft in ${verbleibendeTage} Tagen ab. ` +
        'Neues Konstanten-Set anlegen, bestehendes nicht aendern (docs/architektur.md 12.3).',
    ).toBeGreaterThanOrEqual(VORLAUF_TAGE);
  });
});
