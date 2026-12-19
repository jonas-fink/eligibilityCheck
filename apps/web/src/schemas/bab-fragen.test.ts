import { describe, expect, it } from 'vitest';
import { BabAntwortenSchema } from '@eligibilitycheck/shared';
import {
  LEERE_EINGABEN,
  neuePerson,
  type BabFeld,
  type BafoegFeld,
  type PersonEingaben,
  type WizardEingaben,
} from '../context/wizard-context.js';
import { babFehler, babFragen, baueBabAntworten } from './bab-fragen.js';

/** bab.md 7 — welche Frage wann kommt */

const STICHTAG = '2026-12-19';
const azubi = (geburtsdatum: string, lohn = '1000'): PersonEingaben => ({
  ...neuePerson('ich', 'p1'),
  geburtsdatum,
  erwerbsstatusPrimaer: 'ausbildung',
  bruttoMonatlich: lohn,
  nettoMonatlich: lohn,
});
function eingaben(
  bab: Partial<Record<BabFeld, string>>,
  personen: PersonEingaben[] = [azubi('2006-03-01')],
  bafoeg: Partial<Record<BafoegFeld, string>> = {},
): WizardEingaben {
  return {
    ...LEERE_EINGABEN,
    personen,
    bab: { ...LEERE_EINGABEN.bab, ...bab },
    bafoeg: { ...LEERE_EINGABEN.bafoeg, ...bafoeg },
  };
}
const fragen = (...args: Parameters<typeof eingaben>) =>
  babFragen(eingaben(...args), STICHTAG, ['bab']);

const BIS_ZUM_WEG = {
  art: 'betrieblich',
  wohnen: 'eigene',
  wohnheim: 'nein',
  erste: 'ja',
  beginn: '2026-08-01',
  staat: 'deutsch',
} as const;

describe('BAB-Fragen', () => {
  it('nach der Art nur weiter bei einer Ausbildung im Betrieb', () => {
    expect(fragen({})).toEqual(['art']);
    expect(fragen({ art: 'schulisch' })).toEqual(['art']);
    expect(fragen({ art: 'berufsvorbereitung' })).toEqual(['art']);
    // Bei den Eltern: keine BAB (§ 60 Abs. 1 Nr. 1), keine weiteren Fragen
    expect(fragen({ art: 'betrieblich', wohnen: 'beiEltern' })).toEqual(['art', 'wohnen']);
  });

  it('ein Kind im Haushalt wohnt bei den Eltern: keine Frage nach der Wohnung', () => {
    const eltern = { ...neuePerson('ich', 'p1'), geburtsdatum: '1975-01-01' };
    const kind = {
      ...neuePerson('kind', 'k1'),
      geburtsdatum: '2006-01-01',
      erwerbsstatusPrimaer: 'ausbildung',
    };
    expect(fragen({ art: 'betrieblich' }, [eltern, kind])).toEqual(['art']);
  });

  it('ab 18 mit weitem Weg: keine Ausnahmefragen, Heimfahrt und Nebenjob', () => {
    expect(fragen({ ...BIS_ZUM_WEG, weitWeg: 'ja', fahrkostenBekannt: 'ja' })).toEqual([
      'art',
      'wohnen',
      'wohnheim',
      'erste',
      'beginn',
      'staat',
      'weitWeg',
      'fahrkostenBekannt',
      'fahrkosten',
      'heimfahrt',
      'nebenjob',
      'situation',
    ]);
    // Ohne Lohn kein Nebenjob; ohne weiten Weg keine Heimfahrt
    expect(fragen({ ...BIS_ZUM_WEG, weitWeg: 'nein' }, [azubi('2006-03-01', '0')])).not.toContain(
      'nebenjob',
    );
    expect(fragen({ ...BIS_ZUM_WEG, weitWeg: 'unsicher' })).not.toContain('heimfahrt');
  });

  it('unter 18 und erreichbar: fragt die Ausnahmen; ohne Ausnahme Schluss (§ 60 Abs. 2)', () => {
    const jung = [azubi('2010-01-01', '800')];
    const offen = fragen({ ...BIS_ZUM_WEG, weitWeg: 'nein' }, jung);
    expect(offen).toContain('frueherVerheiratet');
    expect(offen).toContain('sozialeGruende');
    expect(
      fragen(
        { ...BIS_ZUM_WEG, weitWeg: 'nein', frueherVerheiratet: 'nein', sozialeGruende: 'nein' },
        jung,
      ).at(-1),
    ).toBe('sozialeGruende');
    // Weiter Weg oder ein Kind: keine Ausnahme noetig
    expect(fragen({ ...BIS_ZUM_WEG, weitWeg: 'ja' }, jung)).not.toContain('sozialeGruende');
    const mitKind = [...jung, { ...neuePerson('kind', 'k1'), geburtsdatum: '2025-01-01' }];
    expect(fragen({ ...BIS_ZUM_WEG, weitWeg: 'nein' }, mitKind)).not.toContain('sozialeGruende');
  });

  it('Eltern: ohne Weiche "vorher gearbeitet", Geschwister nur mit bekanntem Einkommen', () => {
    const ohne = fragen({
      ...BIS_ZUM_WEG,
      weitWeg: 'ja',
      situation: 'verheiratetZusammen',
      eltern1Bekannt: 'nein',
      eltern2Bekannt: 'nein',
    });
    expect(ohne).not.toContain('geschwisterInAusbildung');
    const mit = fragen({
      ...BIS_ZUM_WEG,
      weitWeg: 'ja',
      situation: 'verheiratetZusammen',
      eltern1Bekannt: 'ja',
      eltern2Bekannt: 'nein',
    });
    expect(mit).toContain('eltern1Einkuenfte');
    expect(mit.slice(-2)).toEqual(['geschwisterInAusbildung', 'geschwisterSonstige']);
  });

  it('schickt Euro wie eingegeben; der Nebenjob darf leer bleiben', () => {
    const e = eingaben({
      ...BIS_ZUM_WEG,
      weitWeg: 'ja',
      fahrkostenBekannt: 'ja',
      fahrkosten: '49',
      heimfahrt: '40,50',
      situation: 'keine',
    });
    const antworten = baueBabAntworten(e, STICHTAG, ['bab']);
    expect(antworten).toEqual({
      personId: 'p1',
      art: 'betrieblich',
      wohnen: 'eigene',
      wohnheim: false,
      ersteAusbildung: 'ja',
      beginn: '2026-08-01',
      staatsangehoerigkeit: 'deutsch',
      weitWeg: 'ja',
      sozialeGruende: undefined,
      fahrkosten: { bekannt: true, monatCent: '49' },
      heimfahrtCent: '40,50',
      eltern: { situation: 'keine', teile: [], geschwisterInAusbildung: 0, geschwisterSonstige: 0 },
    });
    expect(BabAntwortenSchema.parse(antworten).heimfahrtCent).toBe(4050);
    expect(babFehler(e, STICHTAG, ['bab'])).toEqual({});
  });

  it('Fehler stehen an der Frage', () => {
    const e = eingaben({
      ...BIS_ZUM_WEG,
      weitWeg: 'ja',
      fahrkostenBekannt: 'ja',
      fahrkosten: 'abc',
    });
    expect(babFehler(e, STICHTAG, ['bab'])).toHaveProperty('fahrkosten');
  });

  it('mit BAföG fuer dieselbe Person: was dort schon gefragt ist, kommt nicht noch einmal', () => {
    const bafoeg = {
      art: 'berufsfachschuleMitAbschluss',
      wohnen: 'eigene',
      beginn: '2026-08-01',
      versicherung: 'familie',
      staat: 'deutsch',
      gearbeitet: 'nein',
      situation: 'keine',
    } as const;
    const e = eingaben(
      { art: 'betrieblich', wohnheim: 'nein', erste: 'ja', weitWeg: 'ja' },
      undefined,
      bafoeg,
    );
    const sichtbar = babFragen(e, STICHTAG, ['bafoeg', 'bab']);
    for (const geteilt of ['wohnen', 'beginn', 'staat', 'situation'] as const) {
      expect(sichtbar).not.toContain(geteilt);
    }
    expect(sichtbar).toContain('weitWeg');
    // Die Werte kommen aus dem BAföG-Schritt
    expect(baueBabAntworten(e, STICHTAG, ['bafoeg', 'bab'])).toMatchObject({
      wohnen: 'eigene',
      beginn: '2026-08-01',
      staatsangehoerigkeit: 'deutsch',
      eltern: { situation: 'keine' },
    });
    // Ohne BAföG in der Auswahl fragt der BAB-Schritt selbst
    expect(babFragen(e, STICHTAG, ['bab'])).toContain('wohnen');
  });
});
