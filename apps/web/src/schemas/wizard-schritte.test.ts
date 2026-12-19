import { describe, expect, it } from 'vitest';
import { LEERE_EINGABEN, neuePerson, type WizardEingaben } from '../context/wizard-context.js';
import { baueHaushalt, baueSystemAnswers, feldFehler } from './wizard-schritte.js';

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

  it('schickt den Unterhalt vom anderen Elternteil nur beim Kind (§ 2 Abs. 3 UVG)', () => {
    const [ich, kind] = baueHaushalt(
      {
        personen: [
          neuePerson('ich', 'p1'),
          { ...neuePerson('kind', 'k1'), unterhaltErhalten: '120,40' },
        ],
        wohnflaeche: '',
      } as WizardEingaben,
      '2026-12-14',
    ).mitglieder;
    expect(kind?.unterhaltErhaltenCent).toBe('120,40');
    expect(ich).not.toHaveProperty('unterhaltErhaltenCent');
    // Standard bei neuen Kindern: 0
    expect(neuePerson('kind', 'k2').unterhaltErhalten).toBe('0');
  });
});

describe('Fragen zur Grundsicherung (SGB XII) je Person', () => {
  const mitglieder = (...personen: WizardEingaben['personen']) =>
    baueHaushalt({ personen, wohnflaeche: '' } as WizardEingaben, '2026-12-14').mitglieder;

  it('schickt die Erwerbsfaehigkeit je erwachsener Person, auch bei erwachsenen Kindern', () => {
    const [ich, partner, gross, klein] = mitglieder(
      { ...neuePerson('ich', 'p1'), erwerbsfaehigkeit: 'neinUngeklaert' },
      neuePerson('partner', 'p2'),
      {
        ...neuePerson('kind', 'k1'),
        geburtsdatum: '2001-05-10',
        erwerbsfaehigkeit: 'neinDauerhaft',
        merkzeichenG: true,
      },
      { ...neuePerson('kind', 'k2'), geburtsdatum: '2015-05-10' },
    );
    expect(ich?.erwerbsfaehigkeit).toBe('neinUngeklaert');
    expect(partner?.erwerbsfaehigkeit).toBe('ja');
    expect(gross).toMatchObject({ erwerbsfaehigkeit: 'neinDauerhaft', hatMerkzeichenG: true });
    expect(klein).not.toHaveProperty('erwerbsfaehigkeit');
    // Wer die Frage nicht sieht, schickt auch keine Antwort
    expect(ich).not.toHaveProperty('hatMerkzeichenG');
  });

  it('schickt Sonderzahlungen nur bei Erwachsenen mit Lohn; alte Session-Eintraege zaehlen als 0', () => {
    const mit = (erwerbsstatusPrimaer: string) => ({
      erwerbsstatusPrimaer,
      sonderzahlungenJahr: '1500',
    });
    const { sonderzahlungenJahr: _, ...altePerson } = neuePerson('ich', 'p5');
    const ergebnis = mitglieder(
      { ...neuePerson('ich', 'p1'), ...mit('angestellt') },
      { ...neuePerson('partner', 'p2'), ...mit('arbeitslos') },
      { ...neuePerson('kind', 'k1'), ...mit('ausbildung'), geburtsdatum: '2005-01-01' },
      { ...neuePerson('kind', 'k2'), ...mit('ausbildung'), geburtsdatum: '2010-01-01' },
      altePerson as WizardEingaben['personen'][number],
    );
    expect(ergebnis.map((m) => m.sonderzahlungenJahrCent)).toEqual([
      '1500',
      undefined,
      '1500',
      undefined,
      '0',
    ]);
  });

  it('schickt die Rentenangaben nur bei "In Rente", nicht bei der Waisenrente eines Kindes', () => {
    const rente = {
      erwerbsstatusPrimaer: 'rente',
      rentenart: 'altersrente',
      grundrentenzeiten33: 'unbekannt',
      zusatzrente: '160,50',
    };
    const [ich, partner, kind] = mitglieder(
      { ...neuePerson('ich', 'p1'), ...rente },
      { ...neuePerson('partner', 'p2'), ...rente, erwerbsstatusPrimaer: 'angestellt' },
      { ...neuePerson('kind', 'k1'), ...rente, geburtsdatum: '2015-05-10' },
    );
    expect(ich?.rente).toEqual({
      art: 'altersrente',
      grundrentenzeiten33: 'unbekannt',
      zusatzrenteCent: '160,50',
    });
    expect(partner).not.toHaveProperty('rente');
    expect(kind).not.toHaveProperty('rente');
  });
});

describe('gezahlter Unterhalt (Recherche Q3)', () => {
  const mitglieder = (...personen: WizardEingaben['personen']) =>
    baueHaushalt({ personen, wohnflaeche: '' } as WizardEingaben, '2026-12-14').mitglieder;

  it('schickt die Zahlung nur bei Erwachsenen mit einem Betrag ueber 0', () => {
    const [ich, kind] = mitglieder(
      {
        ...neuePerson('ich', 'p1'),
        unterhaltGezahlt: '450,50',
        unterhaltEmpfaenger: 'exPartner',
        unterhaltFestgelegt: true,
      },
      { ...neuePerson('kind', 'k1'), unterhaltGezahlt: '100' },
    );
    expect(ich?.unterhaltGezahlt).toEqual({
      betragMonatlichCent: '450,50',
      empfaenger: 'exPartner',
      festgelegt: true,
    });
    expect(kind).not.toHaveProperty('unterhaltGezahlt');
    // Standard 0: keine Zahlung, kein Empfaenger noetig
    expect(neuePerson('ich', 'p1').unterhaltGezahlt).toBe('0');
    expect(
      mitglieder({ ...neuePerson('ich', 'p1'), unterhaltGezahlt: '0,00' })[0],
    ).not.toHaveProperty('unterhaltGezahlt');
  });

  it('ohne Empfaenger steht der Fehler am Auswahlfeld der Person', () => {
    const fehler = feldFehler(
      {
        personen: [
          {
            ...neuePerson('ich', 'p1'),
            geburtsdatum: '1990-01-01',
            bruttoMonatlich: '1000',
            nettoMonatlich: '800',
            unterhaltGezahlt: '200',
          },
        ],
        plz: '24113',
        wohnort: 'Kiel',
        gemeindeschluessel: '',
        bundesland: 'SH',
        wohnverhaeltnis: 'miete',
        kaltmiete: '500',
        nebenkosten: '0',
        heizkosten: '0',
        wohnflaeche: '50',
        bafoeg: LEERE_EINGABEN.bafoeg,
        bab: LEERE_EINGABEN.bab,
        elterngeld: LEERE_EINGABEN.elterngeld,
      },
      '2026-12-14',
    );
    expect(fehler).toEqual({
      '0.unterhaltEmpfaenger': 'Bitte wähle aus, an wen du Unterhalt zahlst',
    });
  });
});

describe('baueSystemAnswers', () => {
  const antworten = (...personen: WizardEingaben['personen']) =>
    baueSystemAnswers({ personen, gemeindeschluessel: '' } as WizardEingaben)['buergergeld'];
  const ich = neuePerson('ich', 'p1');
  const partner = neuePerson('partner', 'p2');
  const kind = neuePerson('kind', 'k1');

  it('nimmt ohne Angaben den Regelfall an', () => {
    expect(antworten(ich, kind)).toEqual({
      werdendeMutterIds: [],
      hatMinderjaehrigesKindImHaushalt: false,
    });
  });

  it('Unterhaltsvorschuss: das Partner-Haekchen, ohne Angabe "nein"', () => {
    const uvg = (...personen: WizardEingaben['personen']) =>
      baueSystemAnswers({ personen, gemeindeschluessel: '' } as WizardEingaben)[
        'unterhaltsvorschuss'
      ];
    expect(uvg(ich, partner, kind)).toEqual({ partnerWederEhegatteNochElternteil: false });
    expect(uvg(ich, { ...partner, neuerPartner: true }, kind)).toEqual({
      partnerWederEhegatteNochElternteil: true,
    });
    // Nur die Partnerkarte zaehlt
    expect(uvg({ ...ich, neuerPartner: true }, kind)).toEqual({
      partnerWederEhegatteNochElternteil: false,
    });
  });

  it('meldet Schwangere mit ihrer ID und ein Kind ausserhalb des Haushalts', () => {
    expect(antworten(ich, { ...partner, schwanger: true, kindAusserhalb: true })).toMatchObject({
      werdendeMutterIds: ['p2'],
      hatMinderjaehrigesKindImHaushalt: true,
    });
  });
});
