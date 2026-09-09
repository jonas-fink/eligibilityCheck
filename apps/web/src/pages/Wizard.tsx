import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SYSTEM_KEYS, type SystemKey } from '@eligibilitycheck/shared';
import { Auswahl } from '../components/Auswahl.js';
import { Feld } from '../components/Feld.js';
import { useGemeinden } from '../hooks/use-gemeinden.js';
import { useWizard } from '../hooks/use-wizard.js';
import {
  BUNDESLAND_OPTIONEN,
  SCHRITTE,
  schrittVollstaendig,
  type Schritt,
} from '../schemas/wizard-schritte.js';

/**
 * Der gefuehrte Wizard (SPEC.md 5). Schritt fuer Schritt statt eines grossen
 * Formulars — die Zielgruppe nutzt die App unter finanziellem Druck und teils
 * auf kleinen Displays.
 *
 * Die Komponente enthaelt keine Fachlogik: Was gerechnet wird, kommt von der API
 * (docs/konventionen.md 7).
 */
export function Wizard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { schritt, eingaben, interessierendeSysteme, setzeFeld, schalteSystem, weiter, zurueck } =
    useWizard();

  const aktuell = SCHRITTE[Math.min(schritt, SCHRITTE.length - 1)] as Schritt;
  const vollstaendig = schrittVollstaendig(aktuell, eingaben, interessierendeSysteme);
  const letzter = schritt === SCHRITTE.length - 1;

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!vollstaendig) return;
        if (letzter) void navigate('/ergebnis');
        else weiter();
      }}
    >
      <div>
        <div className="fortschritt" role="presentation">
          {SCHRITTE.map((name, index) => (
            <span key={name} data-erledigt={index <= schritt ? 'true' : 'false'} />
          ))}
        </div>
        <p className="mt-2 text-md text-[var(--color-ink-soft)]">
          {t('wizard.schritt', { aktuell: schritt + 1, gesamt: SCHRITTE.length })}
        </p>
      </div>

      <h1 className="text-2xl">{t(`wizard.schritte.${aktuell}`)}</h1>

      {aktuell === 'haushalt' && (
        <>
          <Feld
            label={t('wizard.felder.geburtsdatum')}
            wert={eingaben.geburtsdatum}
            onChange={(wert) => setzeFeld('geburtsdatum', wert)}
            typ="date"
            autoComplete="bday"
          />
          <Auswahl
            label={t('wizard.felder.erwerbsstatus')}
            wert={eingaben.erwerbsstatusPrimaer}
            onChange={(wert) => setzeFeld('erwerbsstatusPrimaer', wert)}
            optionen={ERWERBSSTATUS.map((status) => ({
              wert: status,
              text: t(`wizard.erwerbsstatus.${status}`),
            }))}
          />
        </>
      )}

      {aktuell === 'einkommen' && (
        <>
          <Feld
            label={t('wizard.felder.bruttoMonatlich')}
            wert={eingaben.bruttoMonatlich}
            onChange={(wert) => setzeFeld('bruttoMonatlich', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.nettoMonatlich')}
            wert={eingaben.nettoMonatlich}
            onChange={(wert) => setzeFeld('nettoMonatlich', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.vermoegen')}
            wert={eingaben.vermoegen}
            onChange={(wert) => setzeFeld('vermoegen', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
        </>
      )}

      {aktuell === 'wohnen' && (
        <>
          <Feld
            label={t('wizard.felder.plz')}
            wert={eingaben.plz}
            onChange={(wert) => setzeFeld('plz', wert)}
            inputMode="numeric"
            autoComplete="postal-code"
          />
          <Feld
            label={t('wizard.felder.wohnort')}
            wert={eingaben.wohnort}
            onChange={(wert) => setzeFeld('wohnort', wert)}
            autoComplete="address-level2"
          />
          <GemeindeRueckfrage
            plz={eingaben.plz}
            gewaehlt={eingaben.gemeindeschluessel}
            waehle={(ags) => setzeFeld('gemeindeschluessel', ags)}
          />
          <Auswahl
            label={t('wizard.felder.bundesland')}
            wert={eingaben.bundesland}
            onChange={(wert) => setzeFeld('bundesland', wert)}
            optionen={BUNDESLAND_OPTIONEN}
          />
          <Auswahl
            label={t('wizard.felder.wohnverhaeltnis')}
            wert={eingaben.wohnverhaeltnis}
            onChange={(wert) => setzeFeld('wohnverhaeltnis', wert)}
            optionen={[
              { wert: 'miete', text: t('wizard.wohnverhaeltnis.miete') },
              { wert: 'eigentum', text: t('wizard.wohnverhaeltnis.eigentum') },
            ]}
          />
          <Feld
            label={t('wizard.felder.kaltmiete')}
            wert={eingaben.kaltmiete}
            onChange={(wert) => setzeFeld('kaltmiete', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.nebenkosten')}
            wert={eingaben.nebenkosten}
            onChange={(wert) => setzeFeld('nebenkosten', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.heizkosten')}
            wert={eingaben.heizkosten}
            onChange={(wert) => setzeFeld('heizkosten', wert)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.wohnflaeche')}
            wert={eingaben.wohnflaeche}
            onChange={(wert) => setzeFeld('wohnflaeche', wert)}
            einheit={t('wizard.felder.qm')}
            inputMode="decimal"
          />
        </>
      )}

      {aktuell === 'auswahl' && (
        <SystemAuswahl gewaehlt={interessierendeSysteme} umschalten={schalteSystem} />
      )}

      <p className="hinweis hinweis-erklaerung">{t('wizard.hinweisSpeicher')}</p>

      <div className="flex flex-wrap gap-3">
        {schritt > 0 && (
          <button type="button" className="btn btn-neutral" onClick={zurueck}>
            {t('wizard.zurueck')}
          </button>
        )}
        <button type="submit" className="btn btn-primaer" disabled={!vollstaendig}>
          {letzter ? t('wizard.berechnen') : t('wizard.weiter')}
        </button>
      </div>
    </form>
  );
}

function SystemAuswahl({
  gewaehlt,
  umschalten,
}: {
  gewaehlt: readonly SystemKey[];
  umschalten: (system: SystemKey) => void;
}) {
  const { t } = useTranslation();
  const [beruehrt, setBeruehrt] = useState(false);

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="nur-vorlesen">{t('wizard.schritte.auswahl')}</legend>

      {/* SPEC.md 5.1 — die UI erklaert die Gruppenlogik in einem Satz */}
      <p className="hinweis hinweis-erklaerung">{t('wizard.auswahlHinweis')}</p>

      {SYSTEM_KEYS.map((system) => (
        <label key={system} className="karte bedienbar flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={gewaehlt.includes(system)}
            onChange={() => {
              setBeruehrt(true);
              umschalten(system);
            }}
            className="size-6"
          />
          {t(`systeme.${system}`)}
        </label>
      ))}

      {beruehrt && gewaehlt.length === 0 && (
        <p className="feld-fehler">{t('wizard.mindestensEine')}</p>
      )}
    </fieldset>
  );
}

/**
 * Die Rueckfrage nach der Gemeinde (docs/module-specs/wohngeld.md 4.4).
 *
 * Sie erscheint NUR, wenn die Postleitzahl Gemeinden mit unterschiedlicher
 * Mietstufe trifft — das ist bei 255 von 8.159 Postleitzahlen der Fall. Bei den
 * uebrigen 97 Prozent genuegt die Postleitzahl, und der Wizard schweigt.
 *
 * Geraten wird nie: Die Mietstufe geht linear in den Hoechstbetrag und damit
 * unmittelbar in den Auszahlbetrag ein.
 */
function GemeindeRueckfrage({
  plz,
  gewaehlt,
  waehle,
}: {
  plz: string;
  gewaehlt: string;
  waehle: (ags: string) => void;
}) {
  const { t } = useTranslation();
  const { gemeinden, rueckfrageNoetig } = useGemeinden(plz);

  if (!rueckfrageNoetig) return null;

  return (
    <div className="flex flex-col gap-3">
      {/* Warum wir fragen — nie eine Aufforderung (docs/design-system.md 5) */}
      <p className="hinweis hinweis-erklaerung">{t('wizard.gemeindeHinweis')}</p>
      <Auswahl
        label={t('wizard.felder.gemeinde')}
        wert={gewaehlt}
        onChange={waehle}
        optionen={gemeinden.map((gemeinde) => ({
          wert: gemeinde.ags,
          text: gemeinde.kreis ? `${gemeinde.name} (${gemeinde.kreis})` : gemeinde.name,
        }))}
      />
    </div>
  );
}

const ERWERBSSTATUS = [
  'angestellt',
  'selbststaendig',
  'arbeitslos',
  'schulisch',
  'ausbildung',
  'studium',
  'rente',
  'elternzeit',
  'hausarbeitOderPflege',
  'sonstiges',
] as const;
