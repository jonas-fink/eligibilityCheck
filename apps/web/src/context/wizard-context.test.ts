import { GespeicherteEingabenSchema } from '@eligibilitycheck/shared';
import { describe, expect, it } from 'vitest';
import { LEERE_EINGABEN, neuePerson, reduziere, type WizardState } from './wizard-context.js';

describe('Wizard-Zustand', () => {
  it('laesst sich speichern: Alle Angaben passen unveraendert in den Vertrag', () => {
    const eingaben = {
      ...LEERE_EINGABEN,
      personen: [neuePerson('ich', 'p1'), neuePerson('kind', 'p2')],
    };
    expect(GespeicherteEingabenSchema.parse(eingaben)).toEqual(eingaben);
  });

  it('vergisst die gewaehlte Gemeinde, wenn sich die Postleitzahl aendert', () => {
    const vorher: WizardState = {
      schritt: 1,
      eingaben: { ...LEERE_EINGABEN, plz: '24113', gemeindeschluessel: '01058107' },
      interessierendeSysteme: [],
    };

    const gleich = reduziere(vorher, { art: 'feldGeaendert', feld: 'plz', wert: '24113' });
    expect(gleich.eingaben.gemeindeschluessel).toBe('01058107');

    const anders = reduziere(vorher, { art: 'feldGeaendert', feld: 'plz', wert: '50667' });
    expect(anders.eingaben.gemeindeschluessel).toBe('');

    const wohnort = reduziere(vorher, { art: 'feldGeaendert', feld: 'wohnort', wert: 'Kiel' });
    expect(wohnort.eingaben.gemeindeschluessel).toBe('01058107');
  });
});
