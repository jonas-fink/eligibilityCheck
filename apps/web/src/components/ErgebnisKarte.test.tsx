import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import type { EligibilityResult } from '@eligibilitycheck/shared';
import { ErgebnisKarte } from './ErgebnisKarte.js';
import { i18n } from '../shared/i18n.js';

function ergebnis(ueberschreibung: Partial<EligibilityResult> = {}): EligibilityResult {
  return {
    system: 'wohngeld',
    eligible: 'ja',
    betragsart: 'zuschuss',
    genauigkeit: 'detailliert',
    geschaetzterBetragCent: 7000,
    datenlage: 'vollstaendig',
    begruendung: { erfuellteKriterien: [], nichtErfuellteKriterien: [] },
    naechsteSchritte: {
      beschreibung: 'Bei der Wohngeldstelle beantragen.',
      benoetigteUnterlagen: ['Mietvertrag'],
      zustaendigeStelle: 'Wohngeldstelle',
    },
    rechtsstandVersion: '2026-01',
    ...ueberschreibung,
  };
}

function zeige(e: EligibilityResult, bundesland = '') {
  return render(
    <I18nextProvider i18n={i18n}>
      <ErgebnisKarte ergebnis={e} bundesland={bundesland} />
    </I18nextProvider>,
  );
}

describe('ErgebnisKarte', () => {
  it('zeigt Betrag, Status-Label und Handlungsempfehlung bei "ja"', () => {
    zeige(ergebnis());
    expect(screen.getByText('70 €')).toBeInTheDocument();
    expect(screen.getByText('Anspruch wahrscheinlich')).toBeInTheDocument();
    expect(screen.getByText('Bei der Wohngeldstelle beantragen.')).toBeInTheDocument();
  });

  it('zeigt beim Elterngeld halbe Euro, statt aufzurunden (187,50)', () => {
    const betrag = { geschaetzterBetragCent: 18750 };
    zeige(ergebnis({ ...betrag, system: 'elterngeld' }));
    expect(screen.getByText('187,50 €')).toBeInTheDocument();
    // Die anderen Leistungen zeigen weiter volle Euro
    zeige(ergebnis(betrag));
    expect(screen.getByText('188 €')).toBeInTheDocument();
  });

  it('traegt bei "nicht_pruefbar" keinen Betrag (SPEC.md 6.5.3)', () => {
    // Ein Betrag neben "nicht pruefbar" ist ein Widerspruch, den der Nutzer
    // zugunsten des Betrags aufloest
    const { container } = zeige(
      ergebnis({
        eligible: 'nicht_pruefbar',
        datenlage: 'unvollstaendig',
        datenluecken: ['Mietstufe für diesen Wohnort nicht hinterlegt'],
      }),
    );
    expect(container.querySelector('.betrag')).toBeNull();
    expect(screen.getByText('Können wir hier nicht beurteilen')).toBeInTheDocument();
    expect(screen.getByText('Mietstufe für diesen Wohnort nicht hinterlegt')).toBeInTheDocument();
  });

  it('zeigt bei betragsart "keineGeldleistung" keinen Betrag (SPEC.md 6.5.4)', () => {
    // Sonst rendert die UI beim WBS "0 Euro" — die Umkehrung der Aussage
    const { container } = zeige(
      ergebnis({ system: 'wbs', betragsart: 'keineGeldleistung', geschaetzterBetragCent: 0 }),
    );
    expect(container.querySelector('.betrag')).toBeNull();
    expect(screen.queryByText('0 €')).toBeNull();
  });

  it('zeigt bei "nachrangig" keinen eigenen Antragsweg (SPEC.md 6.5.3)', () => {
    zeige(ergebnis({ eligible: 'nachrangig', nachrangigGrund: 'ausschluss' }));
    expect(screen.queryByText('Bei der Wohngeldstelle beantragen.')).toBeNull();
  });

  it('gibt "nachrangig" wegen Vermeidung die Rolle "ja" (design-system.md 2.4)', () => {
    // Fuer den Nutzer eine gute Nachricht — darf nicht wie eine Ablehnung aussehen
    const { container } = zeige(
      ergebnis({ eligible: 'nachrangig', nachrangigGrund: 'vermeidung' }),
    );
    expect(container.querySelector('.ergebnis')?.getAttribute('data-rolle')).toBe('ja');
  });

  it('gibt "nachrangig" wegen Ausschluss die Rolle "neutral"', () => {
    const { container } = zeige(
      ergebnis({ eligible: 'nachrangig', nachrangigGrund: 'ausschluss' }),
    );
    expect(container.querySelector('.ergebnis')?.getAttribute('data-rolle')).toBe('neutral');
  });

  it('fuehrt jeden Status mit Icon UND Textlabel (design-system.md 2.5)', () => {
    // Farbe traegt nie allein
    for (const status of ['ja', 'vielleicht', 'nein', 'nicht_pruefbar'] as const) {
      const { container, unmount } = zeige(ergebnis({ eligible: status }));
      const pille = container.querySelector('.status-pille');
      expect(pille?.querySelector('svg')).not.toBeNull();
      expect(pille?.textContent?.trim().length).toBeGreaterThan(0);
      unmount();
    }
  });

  it.each(['ja', 'vielleicht'] as const)(
    'verlinkt bei "%s" Online-Antrag und Stelle, ohne Herkunft preiszugeben (SPEC.md 6.5.6)',
    (eligible) => {
      zeige(ergebnis({ system: 'bafoeg', eligible }));
      const links = screen.getAllByRole('link', { name: /BAföG, öffnet in neuem Tab/ });
      expect(links.map((link) => link.textContent)).toEqual([
        expect.stringContaining('Online beantragen'),
        expect.stringContaining('Zuständige Stelle finden'),
      ]);
      expect(links[0]).toHaveAttribute('href', 'https://www.bafoeg-digital.de/');
      for (const link of links) {
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noreferrer');
      }
      // Auf Papier steht die Adresse ausgeschrieben
      expect(screen.getByText(/: https:\/\/www\.bafoeg-digital\.de\/$/)).toHaveClass('nur-druck');
    },
  );

  it('verlinkt bei "nicht_pruefbar" nur die Stelle, nicht den Antrag (SPEC.md 6.5.6)', () => {
    zeige(ergebnis({ system: 'bafoeg', eligible: 'nicht_pruefbar' }));
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Zuständige Stelle finden/ })).toBeInTheDocument();
  });

  it.each(['nein', 'nachrangig'] as const)('zeigt bei "%s" keinen Link', (eligible) => {
    zeige(ergebnis({ system: 'bafoeg', eligible }));
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText(/https:/)).toBeNull();
  });

  it('sagt beim Elterngeld, dass je nach Land noch Ausdruck und Post folgen', () => {
    zeige(ergebnis({ system: 'elterngeld' }), 'BE');
    expect(screen.getByRole('link', { name: /Antrag online ausfüllen/ })).toBeInTheDocument();
    expect(screen.getByText(/ausdrucken, unterschreiben und per Post/)).toBeInTheDocument();
  });

  it('Berufsausbildungsbeihilfe: Name, Betrag, Online-Antrag der Agentur und Stelle', () => {
    zeige(
      ergebnis({
        system: 'bab',
        geschaetzterBetragCent: 23500,
        naechsteSchritte: {
          beschreibung:
            'Berufsausbildungsbeihilfe gibt es frühestens ab dem Monat, in dem du sie beantragst (§ 325 Abs. 1 SGB III).',
          benoetigteUnterlagen: ['Ausbildungsvertrag mit der Höhe der Vergütung'],
          zustaendigeStelle: 'Agentur für Arbeit an deinem Wohnort',
        },
      }),
    );
    expect(screen.getByRole('heading', { name: /Berufsausbildungsbeihilfe/ })).toBeInTheDocument();
    expect(screen.getByText('235 €')).toBeInTheDocument();
    expect(screen.getByText(/§ 325 Abs\. 1 SGB III/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Online beantragen/ })).toHaveAttribute(
      'href',
      'https://web.arbeitsagentur.de/babonline/ui/pd/neu',
    );
    expect(screen.getByRole('link', { name: /Zuständige Stelle finden/ })).toHaveAttribute(
      'href',
      'https://web.arbeitsagentur.de/portal/dienststellensuche/',
    );
  });

  it('traegt den Disclaimer auf jeder Karte (SPEC.md 6.5.5)', () => {
    zeige(ergebnis());
    expect(screen.getByText(/keine Rechtsberatung/i)).toBeInTheDocument();
  });
});
