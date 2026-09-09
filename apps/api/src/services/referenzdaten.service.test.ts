import { describe, expect, it } from 'vitest';
import { erstelleReferenzdaten, referenzdatenKennzahlen } from './referenzdaten.service.js';
import { GemeindenService } from './gemeinden.service.js';

/**
 * Konsistenzpruefungen der Referenzdaten (docs/architektur.md 14).
 *
 * Diese Tests laufen gegen die ECHTEN Artefakte, nicht gegen ein Fake — das ist
 * die eine Stelle, an der das richtig ist: Sie fangen Datenfehler beim Einspielen
 * statt in Produktion. Die Rule-Module testen weiterhin gegen ein Fake mit einer
 * Handvoll Eintraege (docs/konventionen.md 8).
 */

const referenzdaten = erstelleReferenzdaten();
const gemeinden = new GemeindenService(referenzdaten);

describe('Artefakte sind vollstaendig', () => {
  it('deckt alle 10.712 Gemeinden und 8.159 Postleitzahlen ab', () => {
    // Die Zahlen stehen in docs/module-specs/wohngeld.md 4.4. Weichen sie ab, ist
    // ein Datensatz neu eingespielt worden und die Abdeckung neu zu pruefen.
    const kennzahlen = referenzdatenKennzahlen();
    expect(kennzahlen.gemeinden).toBe(10_712);
    expect(kennzahlen.postleitzahlen).toBe(8_159);
  });

  it('liefert fuer eine unbekannte Postleitzahl eine leere Liste, nicht undefined', () => {
    expect(referenzdaten.agsFuerPlz('00000')).toEqual([]);
  });

  it('liefert fuer einen unbekannten Gemeindeschluessel undefined', () => {
    // Der Compiler zwingt den Aufrufer damit, die Luecke zu behandeln
    // (noUncheckedIndexedAccess, docs/konventionen.md 3)
    expect(referenzdaten.mietstufeFuerAgs('99999999')).toBeUndefined();
  });
});

/**
 * docs/module-specs/wohngeld.md 4.4 — die dort ausgewiesene Stichprobenpruefung,
 * als Test uebernommen. Eine falsche Mietstufe geht linear in den Hoechstbetrag
 * und damit unmittelbar in den Auszahlbetrag ein.
 */
describe('Stichprobe der Mietstufen (wohngeld.md 4.4)', () => {
  const proben = [
    { ort: 'Kassel', plz: '34117', mietstufe: 3 },
    { ort: 'Muenchen', plz: '80331', mietstufe: 7 },
    { ort: 'Berlin', plz: '10115', mietstufe: 4 },
    { ort: 'Hamburg', plz: '20095', mietstufe: 6 },
    { ort: 'Stuttgart', plz: '70173', mietstufe: 6 },
    { ort: 'Koeln', plz: '50667', mietstufe: 6 },
    { ort: 'Frankfurt am Main', plz: '60311', mietstufe: 6 },
  ] as const;

  for (const probe of proben) {
    it(`${probe.ort} (${probe.plz}) hat Mietstufe ${probe.mietstufe}`, () => {
      const treffer = referenzdaten
        .agsFuerPlz(probe.plz)
        .map((ags) => referenzdaten.mietstufeFuerAgs(ags));
      expect(treffer).toContain(probe.mietstufe);
    });
  }

  /**
   * Regressionstest fuer die Namensnormalisierung (docs/architektur.md 14).
   * Werden geografische Zusaetze wie Statuszusaetze behandelt, verschmelzen die
   * beiden Weingarten stillschweigend zu einem Eintrag — und eine der beiden
   * Gemeinden bekommt die falsche Mietstufe.
   */
  it('haelt die beiden Weingarten in Baden-Wuerttemberg auseinander', () => {
    const oberschwaben = gemeinden.gemeindenFuerPlz('88250');
    const baden = gemeinden.gemeindenFuerPlz('76356');

    expect(oberschwaben.gemeinden.map((g) => g.mietstufe)).toContain(5);
    expect(baden.gemeinden.map((g) => g.mietstufe)).toContain(3);
    expect(oberschwaben.gemeinden[0]?.ags).not.toBe(baden.gemeinden[0]?.ags);
  });

  /**
   * Die Inselregel ist keine Randnotiz (wohngeld.md 4.4): Ohne sie erben die
   * ostfriesischen Inseln den laendlichen Kreiswert — Mietstufe I statt V.
   * Vier Stufen Unterschied schlagen beim Hoechstbetrag voll durch.
   */
  it('gibt Inseln ohne Festlandanschluss Mietstufe V', () => {
    for (const plz of ['26757', '26571', '25938']) {
      const treffer = referenzdaten
        .agsFuerPlz(plz)
        .map((ags) => referenzdaten.mietstufeFuerAgs(ags));
      expect(treffer, `PLZ ${plz}`).toContain(5);
    }
  });
});

describe('Gemeinden zu einer Postleitzahl (architektur.md 5.1)', () => {
  it('meldet eine eindeutige Postleitzahl als eindeutig', () => {
    const antwort = gemeinden.gemeindenFuerPlz('50667');
    expect(antwort.mietstufeEindeutig).toBe(true);
    expect(antwort.gemeinden).toHaveLength(1);
    expect(antwort.gemeinden[0]?.name).toContain('Köln');
    expect(antwort.gemeinden[0]?.mietstufe).toBe(6);
  });

  it('meldet 24113 als mehrdeutig — der Beispielfall aus der Spec', () => {
    // Kiel und Molfsee liegen beide auf 24113 und haben verschiedene Stufen.
    // Genau hier muss der Wizard nachfragen, statt zu raten (wohngeld.md 4.4).
    const antwort = gemeinden.gemeindenFuerPlz('24113');
    expect(antwort.gemeinden.length).toBeGreaterThan(1);
    expect(antwort.mietstufeEindeutig).toBe(false);
    expect(new Set(antwort.gemeinden.map((g) => g.mietstufe)).size).toBeGreaterThan(1);
  });

  it('liefert fuer eine unbekannte Postleitzahl eine leere Liste', () => {
    const antwort = gemeinden.gemeindenFuerPlz('00000');
    expect(antwort.gemeinden).toEqual([]);
    // Ohne Gemeinde gibt es nichts zu entscheiden — die Rueckfrage entfaellt
    expect(antwort.mietstufeEindeutig).toBe(true);
  });

  it('sortiert die Gemeinden nach Namen', () => {
    const namen = gemeinden.gemeindenFuerPlz('24113').gemeinden.map((g) => g.name);
    expect([...namen].sort((a, b) => a.localeCompare(b, 'de'))).toEqual(namen);
  });
});
