import { describe, expect, it } from 'vitest';
import { neuePerson, type WizardEingaben } from '../context/wizard-context.js';
import { baueHaushalt } from './wizard-schritte.js';

describe('baueHaushalt', () => {
  // Nur die Personenangaben zaehlen hier; die Wohnfelder sind fuer den Test egal
  const arten = (erwerbsstatusPrimaer: string) =>
    baueHaushalt(
      {
        personen: [{ ...neuePerson('ich', 'p1'), erwerbsstatusPrimaer, bruttoMonatlich: '1200' }],
        wohnflaeche: '',
      } as WizardEingaben,
      '2026-12-14',
    ).mitglieder[0]!.einkommen.arten;

  it('legt bei "In Rente" das Brutto auf renteCent — fuer den Renten-Pauschbetrag', () => {
    expect(arten('rente')).toMatchObject({ renteCent: '1200', erwerbstaetigkeitCent: '0' });
    expect(arten('angestellt')).toMatchObject({ renteCent: '0', erwerbstaetigkeitCent: '1200' });
  });
});
