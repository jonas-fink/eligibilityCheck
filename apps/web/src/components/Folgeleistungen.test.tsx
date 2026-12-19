import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import type { FolgeleistungHinweis } from '@eligibilitycheck/shared';
import { i18n } from '../shared/i18n.js';
import de from '../shared/locales/de.json';
import { Folgeleistungen } from './Folgeleistungen.js';

/** Hinweise in der Form, wie sie die API fuer die Testvektoren der Spec liefert (S1, B1, R1) */
const STUDIENSTARTHILFE: FolgeleistungHinweis = {
  id: 'studienstarthilfe',
  ausgeloestDurch: ['kinderzuschlag'],
  link: 'https://bafoeg-digital.de/studienstarthilfe',
  personId: 'L',
  einmaligCent: 100000,
  bezugsmonat: '2027-03',
  bezugsmonatVorbei: false,
  antragBis: '2027-05-31',
};
const BILDUNG: FolgeleistungHinweis = {
  id: 'bildungUndTeilhabe',
  ausgeloestDurch: ['kinderzuschlag'],
  link: 'https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Bildungspaket/Anlaufstellen/anlaufstellen.html',
  rechtsweg: 'bkggKinderzuschlag',
  kinder: [
    {
      personId: 'A',
      bildung: true,
      schulbedarf: { faelligAm: '2027-02-01', betragCent: 6500, bestaetigt: false },
      teilhabePauschaleCent: 1500,
      kitaBedingung: false,
      kindergeldBedingung: false,
    },
    {
      personId: 'B',
      bildung: false,
      teilhabePauschaleCent: 1500,
      kitaBedingung: true,
      kindergeldBedingung: true,
    },
  ],
  verjaehrung: { monate: 12, schulbedarf: { faelligAm: '2026-08-01', bis: '2027-08-31' } },
};
const RUNDFUNK: FolgeleistungHinweis = {
  id: 'rundfunkbeitrag',
  ausgeloestDurch: ['buergergeld'],
  link: 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen',
  haertefall: true,
  beitrag: { monatlichCent: 1836, stand: '2026-12-19' },
  rueckwirkungJahre: 3,
};
const ALLE = [STUDIENSTARTHILFE, BILDUNG, RUNDFUNK];

const PERSONEN = [
  { id: 'ich', rolle: 'ich' as const },
  { id: 'partner', rolle: 'partner' as const },
  { id: 'A', rolle: 'kind' as const },
  { id: 'B', rolle: 'kind' as const },
  { id: 'L', rolle: 'kind' as const },
];

function zeige(hinweise: readonly FolgeleistungHinweis[], personen = PERSONEN) {
  return render(
    <I18nextProvider i18n={i18n}>
      <Folgeleistungen hinweise={hinweise} personen={personen} />
    </I18nextProvider>,
  );
}

describe('Folgeleistungen (SPEC.md 6.5.7)', () => {
  it('fehlt ganz, wenn es keine Hinweise gibt', () => {
    const { container } = zeige([]);
    expect(container).toBeEmptyDOMElement();
  });

  it('zeigt den Block mit Ueberschrift zweiter Ebene und je Hinweis einen Listeneintrag', () => {
    zeige(ALLE);
    const block = screen.getByRole('region', { name: 'Das kann noch dazukommen' });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Das kann noch dazukommen' }),
    ).toBeVisible();
    const liste = within(block).getAllByRole('list')[0]!;
    expect(within(liste).getAllByRole('heading', { level: 3 })).toHaveLength(3);
  });

  it('Studienstarthilfe: Bedingung, Betrag, Person und Frist', () => {
    zeige([STUDIENSTARTHILFE]);
    expect(
      screen.getByRole('heading', { name: /Studienstarthilfe: 1\.000\s€ einmalig/ }),
    ).toBeVisible();
    expect(screen.getByText(/Das betrifft: Kind 3\./)).toBeVisible();
    expect(
      screen.getByText(/^Wenn im März 2027 Kinderzuschlag für dich bewilligt ist und du dich/),
    ).toBeVisible();
    expect(screen.getByText(/31\.05\.2027\. Antrag nur online/)).toBeVisible();
  });

  it('Studienstarthilfe in der Vergangenheit: „bezogen hast“, wenn jemand allein lebt', () => {
    zeige(
      [{ ...STUDIENSTARTHILFE, personId: 'ich', bezugsmonat: '2026-10', bezugsmonatVorbei: true }],
      [{ id: 'ich', rolle: 'ich' }],
    );
    expect(
      screen.getByText(/^Wenn du im Oktober 2026 Kinderzuschlag für dich bezogen hast/),
    ).toBeVisible();
    // Die antragstellende Person braucht keinen Hinweis, wer mit „du“ gemeint ist
    expect(screen.queryByText(/Das betrifft/)).toBeNull();
  });

  it('Bildung und Teilhabe: je Kind eine Liste, Vorbehalt beim Schulbedarf, Verjaehrung', () => {
    zeige([BILDUNG]);
    expect(
      screen.getByText(
        'Wenn dein Kinderzuschlag bewilligt ist, gibt es für deine Kinder zusätzlich:',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(/^65\s€ Schulbedarf zum 01\.02\.2027 — so steht es in einem Gesetz/),
    ).toBeVisible();
    expect(screen.getAllByText(/^15\s€ im Monat für Sportverein/)).toHaveLength(2);
    expect(screen.getByText(/^Geht dein Kind in die Kita/)).toBeVisible();
    expect(screen.getByText('Das gilt, wenn für dieses Kind Kindergeld zusteht.')).toBeVisible();
    expect(screen.getByText(/nicht bei der Familienkasse/)).toBeVisible();
    expect(
      screen.getByText(
        /12 Monate nach dem Monat, in dem sie entstanden sind\. Habt ihr im August 2026 schon Kinderzuschlag bezogen, könnt ihr den Schulbedarf von damals noch bis 31\.08\.2027 beantragen\./,
      ),
    ).toBeVisible();
  });

  it('Bildung und Teilhabe ueber die Neue Grundsicherung: schon beantragt, Frist ab Antrag', () => {
    zeige([
      {
        ...BILDUNG,
        ausgeloestDurch: ['buergergeld'],
        rechtsweg: 'sgb2',
        kinder: [BILDUNG.kinder[0]!],
        verjaehrung: undefined,
      } as FolgeleistungHinweis,
    ]);
    expect(screen.getByText(/^Wenn eure Neue Grundsicherung bewilligt ist/)).toBeVisible();
    expect(screen.getByText(/schon beantragt\. Nur Nachhilfe \(Lernförderung\)/)).toBeVisible();
    expect(
      screen.getByText(/Für die Zeit vor dem Antrag auf Neue Grundsicherung gibt es nichts/),
    ).toBeVisible();
  });

  it('Rundfunkbeitrag: Bedingung, Stand des Beitrags, Haertefall und Rueckwirkung', () => {
    zeige([RUNDFUNK]);
    expect(
      screen.getByText(
        'Wenn eure Neue Grundsicherung bewilligt ist, könnt ihr euch vom Rundfunkbeitrag befreien lassen. Das spart 18,36 € im Monat (Stand 19.12.2026).',
        { normalizer: (s) => s.replace(/\s+/g, ' ') },
      ),
    ).toBeVisible();
    expect(screen.getByText(/als Härtefall beantragen/)).toBeVisible();
    expect(screen.getByText(/höchstens 3 Jahre rückwirkend/)).toBeVisible();
  });

  it('Rundfunkbeitrag ohne bestaetigten Beitrag nennt keinen Betrag (2027)', () => {
    const { beitrag: _, ...ohne } = RUNDFUNK as Extract<
      FolgeleistungHinweis,
      { id: 'rundfunkbeitrag' }
    >;
    zeige([{ ...ohne, haertefall: false }]);
    expect(screen.queryByText(/€/)).toBeNull();
    expect(screen.queryByText(/Härtefall/)).toBeNull();
  });

  it('Rundfunkbeitrag beim BAföG: nur fuer die Person, nicht bei den Eltern', () => {
    zeige([{ ...RUNDFUNK, ausgeloestDurch: ['bafoeg'], personId: 'partner', haertefall: false }]);
    expect(screen.getByText(/Das betrifft: Deine Partnerin oder dein Partner\./)).toBeVisible();
    expect(screen.getByText(/^Wenn dein BAföG bewilligt ist, kannst du dich/)).toBeVisible();
    expect(screen.getByText(/nicht für Mitbewohner·innen/)).toBeVisible();
  });

  it('Links oeffnen ohne Herkunft im neuen Tab; die Druckansicht schreibt die Adresse aus', () => {
    zeige(ALLE);
    for (const hinweis of ALLE) {
      const link = screen.getAllByRole('link').find((a) => a.getAttribute('href') === hinweis.link);
      expect(link).toHaveAttribute('rel', 'noreferrer');
      expect(link).toHaveAttribute('target', '_blank');
      const gedruckt = screen.getByText(
        (_, el) => el?.tagName === 'P' && el.textContent?.endsWith(`: ${hinweis.link}`) === true,
      );
      expect(gedruckt).toHaveClass('nur-druck');
    }
  });

  it('zeigt keinen Link, der nicht https ist', () => {
    zeige([{ ...RUNDFUNK, link: 'http://example.org' }]);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('kein Text behauptet einen Bezug (PROJEKT.md 8 B)', () => {
    const texte: string[] = [];
    const sammle = (wert: unknown) => {
      if (typeof wert === 'string') texte.push(wert);
      else if (wert && typeof wert === 'object') Object.values(wert).forEach(sammle);
    };
    sammle(de.folgeleistungen);
    for (const text of texte) {
      expect(text).not.toMatch(/du bekommst|du bist befreit|ihr seid befreit|Wohngeld befreit/i);
    }
    // Jeder Hauptsatz ist eine Bedingung
    const bedingungen = [
      de.folgeleistungen.studienstarthilfe.bedingung,
      de.folgeleistungen.studienstarthilfe.bedingungVorbei,
      de.folgeleistungen.studienstarthilfe.bedingungVorbei_allein,
      de.folgeleistungen.bildungUndTeilhabe.bedingung_one,
      de.folgeleistungen.bildungUndTeilhabe.bedingung_other,
      de.folgeleistungen.rundfunkbeitrag.bedingung,
      de.folgeleistungen.rundfunkbeitrag.bedingung_allein,
    ];
    for (const satz of bedingungen) {
      expect(satz).toMatch(/^Wenn .*(bewilligt ist|bezogen habt|bezogen hast)/);
    }
  });
});
