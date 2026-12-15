import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  BERECHNETE_SYSTEME,
  ERWERBSFAEHIGKEIT,
  GRUNDRENTENZEITEN_ANTWORTEN,
  RENTENARTEN,
  SYSTEM_KEYS,
  UNTERHALTSEMPFAENGER,
  type SystemKey,
} from '@eligibilitycheck/shared';
import { BafoegSchritt } from './BafoegSchritt.js';
import { ElterngeldSchritt } from './ElterngeldSchritt.js';
import { Auswahl } from '../components/Auswahl.js';
import { Feld } from '../components/Feld.js';
import { useGemeinden } from '../hooks/use-gemeinden.js';
import { useWizard } from '../hooks/use-wizard.js';
import {
  BUNDESLAND_OPTIONEN,
  bekommtSonderzahlungen,
  beziehtEigeneRente,
  bundeslandAusName,
  fehlerImSchritt,
  feldFehler,
  fragtMerkzeichenG,
  heute,
  istErwachsen,
  schritteFuer,
  schrittMitFehler,
  schrittVollstaendig,
  fehlerSchluessel,
  zahltUnterhalt,
  type FeldFehler,
  type Schritt,
} from '../schemas/wizard-schritte.js';
import type { PersonEingaben, PersonFeld, WohnFeld } from '../context/wizard-context.js';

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
  const {
    schritt,
    eingaben,
    interessierendeSysteme,
    setzeFeld: setzeWert,
    setzeAntwort,
    setzePerson: setzePersonWert,
    fuegePersonHinzu,
    entfernePerson,
    schalteSystem,
    weiter,
    zurueck,
    springe,
  } = useWizard();
  const [fehler, setFehler] = useState<FeldFehler>({});
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  const { gemeinden, rueckfrageNoetig } = useGemeinden(eingaben.plz);

  /** Wer ein Feld ändert, sieht dessen alten Fehler nicht mehr. */
  function vergissFehler(schluessel: string) {
    if (fehler[schluessel]) setFehler(({ [schluessel]: _, ...rest }) => rest);
  }
  function setzeFeld(feld: WohnFeld, wert: string) {
    setzeWert(feld, wert);
    vergissFehler(feld);
  }
  function setzePerson(index: number, feld: PersonFeld, wert: string | boolean) {
    const person = eingaben.personen[index];
    if (!person) return;
    setzePersonWert(person.id, feld, wert);
    vergissFehler(fehlerSchluessel(index, feld));
  }

  /*
   * Kommt eine Person dazu, geht der Fokus in ihre Karte; geht eine, zurück auf
   * die Überschrift — sonst stünde der Fokus auf einem entfernten Element.
   * Fehler hängen am Index der Person und werden beim Umbau verworfen.
   */
  const anzahlPersonen = eingaben.personen.length;
  const vorherigeAnzahl = useRef(anzahlPersonen);
  useEffect(() => {
    if (anzahlPersonen > vorherigeAnzahl.current) {
      const karten = formular.current?.querySelectorAll('[data-person]');
      karten?.[karten.length - 1]?.querySelector<HTMLElement>('input, select')?.focus();
    } else if (anzahlPersonen < vorherigeAnzahl.current) {
      ueberschrift.current?.focus();
    }
    if (anzahlPersonen !== vorherigeAnzahl.current) setFehler({});
    vorherigeAnzahl.current = anzahlPersonen;
  }, [anzahlPersonen]);

  /*
   * Ein Schrittwechsel tauscht den ganzen Inhalt aus. Ohne Fokus auf der neuen
   * Überschrift bemerkt ein Screenreader davon nichts (WCAG 2.4.3).
   */
  useEffect(() => ueberschrift.current?.focus(), [schritt]);

  // Steht ein Fehler, geht der Fokus aufs erste betroffene Feld
  useEffect(() => {
    formular.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fehler]);

  /*
   * Postleitzahl -> Wohnort und Bundesland. Die Referenzdaten liegen ohnehin
   * vor; vorausgefüllt wird nur, was leer ist und eindeutig zugeordnet werden kann.
   */
  useEffect(() => {
    const namen = new Set(gemeinden.map((g) => g.name));
    const laender = new Set(gemeinden.map((g) => bundeslandAusName(g.land)));
    const [name] = namen;
    const [land] = laender;
    if (namen.size === 1 && name && !eingaben.wohnort) setzeWert('wohnort', name);
    if (laender.size === 1 && land && !eingaben.bundesland) setzeWert('bundesland', land);
  }, [gemeinden]);

  /*
   * ponytail: Zod-Standardmeldungen sind englisch ("Invalid input: …") — die
   * werden durch einen allgemeinen Satz ersetzt. Eigene Meldungen im Schema
   * (deutsch) gehen unverändert durch. Sauberer wäre eine deutsche Zod-Locale.
   */
  const meldung = (text?: string) =>
    text && (text.startsWith('Invalid') ? t('wizard.ungueltig') : text);

  const schritte = schritteFuer(interessierendeSysteme);
  const aktuell = schritte[Math.min(schritt, schritte.length - 1)] as Schritt;
  const vollstaendig = schrittVollstaendig(aktuell, eingaben, interessierendeSysteme);
  const letzter = schritt === schritte.length - 1;

  return (
    <form
      ref={formular}
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!vollstaendig) return;
        const alle = feldFehler(eingaben, heute(), interessierendeSysteme);
        const hier = fehlerImSchritt(aktuell, alle);
        if (Object.keys(hier).length > 0) return setFehler(hier);
        if (!letzter) return weiter();
        // Steht noch ein Fehler in einem früheren Schritt, dorthin statt zum Server
        const zurueckZu = schrittMitFehler(alle, schritte);
        if (zurueckZu >= 0) {
          setFehler(fehlerImSchritt(schritte[zurueckZu] as Schritt, alle));
          return springe(zurueckZu);
        }
        void navigate('/ergebnis');
      }}
    >
      <div>
        <div className="fortschritt" role="presentation">
          {schritte.map((name, index) => (
            <span key={name} data-erledigt={index <= schritt ? 'true' : 'false'} />
          ))}
        </div>
        <p className="mt-2 text-md text-[var(--color-ink-soft)]">
          {t('wizard.schritt', { aktuell: schritt + 1, gesamt: schritte.length })}
        </p>
      </div>

      <h1 ref={ueberschrift} tabIndex={-1} className="text-2xl outline-none">
        {t(`wizard.schritte.${aktuell}`)}
      </h1>

      {aktuell === 'haushalt' && (
        <>
          {eingaben.personen.map((person, index) => (
            <PersonKarte
              key={person.id}
              person={person}
              titel={personTitel(t, eingaben.personen, index)}
              {...(person.rolle === 'ich' ? {} : { entfernen: () => entfernePerson(person.id) })}
            >
              <Feld
                label={t('wizard.felder.geburtsdatum')}
                wert={person.geburtsdatum}
                onChange={(wert) => setzePerson(index, 'geburtsdatum', wert)}
                fehler={meldung(fehler[fehlerSchluessel(index, 'geburtsdatum')])}
                typ="date"
                {...(person.rolle === 'ich' ? { autoComplete: 'bday' } : {})}
              />
              <Auswahl
                label={t('wizard.felder.erwerbsstatus')}
                wert={person.erwerbsstatusPrimaer}
                onChange={(wert) => setzePerson(index, 'erwerbsstatusPrimaer', wert)}
                fehler={meldung(fehler[fehlerSchluessel(index, 'erwerbsstatusPrimaer')])}
                optionen={ERWERBSSTATUS.map((status) => ({
                  wert: status,
                  text: t(`wizard.erwerbsstatus.${status}`),
                }))}
              />
              {istErwachsen(person, heute()) && (
                <Auswahl
                  label={t('wizard.felder.erwerbsfaehigkeit')}
                  hinweis={t('wizard.felder.erwerbsfaehigkeitHinweis')}
                  // Session-Eintraege von vor der Frage haben das Feld nicht
                  wert={person.erwerbsfaehigkeit ?? 'ja'}
                  onChange={(wert) => setzePerson(index, 'erwerbsfaehigkeit', wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, 'erwerbsfaehigkeit')])}
                  optionen={ERWERBSFAEHIGKEIT.map((antwort) => ({
                    wert: antwort,
                    text: t(`wizard.erwerbsfaehigkeit.${antwort}`),
                  }))}
                />
              )}
              {[
                ...(person.rolle === 'kind'
                  ? (['kindergeld'] as const)
                  : (['schwanger', 'kindAusserhalb'] as const)),
                ...(person.rolle === 'partner' ? (['neuerPartner'] as const) : []),
                ...(fragtMerkzeichenG(person, heute()) ? (['merkzeichenG'] as const) : []),
              ].map((feld) => (
                <label key={feld} className="bedienbar flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    // Session-Eintraege von vor den Zusatzfragen haben die Felder nicht
                    checked={person[feld] ?? false}
                    onChange={(event) => setzePerson(index, feld, event.target.checked)}
                    className="size-6 shrink-0 accent-[var(--color-brand)]"
                  />
                  {t(`wizard.person.${feld}`)}
                </label>
              ))}
            </PersonKarte>
          ))}

          <div className="flex flex-wrap gap-3">
            {!eingaben.personen.some((p) => p.rolle === 'partner') && (
              <button
                type="button"
                className="btn btn-sekundaer"
                onClick={() => fuegePersonHinzu('partner')}
              >
                {t('wizard.person.partnerHinzufuegen')}
              </button>
            )}
            <button
              type="button"
              className="btn btn-sekundaer"
              onClick={() => fuegePersonHinzu('kind')}
            >
              {t('wizard.person.kindHinzufuegen')}
            </button>
          </div>
        </>
      )}

      {aktuell === 'einkommen' &&
        eingaben.personen.map((person, index) => (
          <PersonKarte
            key={person.id}
            person={person}
            titel={personTitel(t, eingaben.personen, index)}
          >
            {person.rolle === 'kind' && (
              <p className="feld-hinweis">{t('wizard.person.kindEinkommenHinweis')}</p>
            )}
            {(person.rolle === 'kind'
              ? (['bruttoMonatlich', 'nettoMonatlich', 'vermoegen', 'unterhaltErhalten'] as const)
              : (['bruttoMonatlich', 'nettoMonatlich', 'vermoegen', 'unterhaltGezahlt'] as const)
            ).map((feld) => {
              const gewinn =
                person.erwerbsstatusPrimaer === 'selbststaendig' && feld !== 'vermoegen';
              return (
                <Feld
                  key={feld}
                  /*
                   * Bei Selbststaendigen ist das Einkommen nach § 2 EStG der Gewinn —
                   * Einnahmen minus Betriebsausgaben. Gefragt wird er direkt, statt
                   * Ausgaben im Client abzuziehen: Der Client rechnet nicht mit
                   * Betraegen (docs/konventionen.md 4).
                   */
                  label={t(gewinn ? `wizard.selbststaendig.${feld}` : `wizard.felder.${feld}`)}
                  {...(gewinn ? { hinweis: t(`wizard.selbststaendig.${feld}Hinweis`) } : {})}
                  {...(feld === 'unterhaltErhalten' || feld === 'unterhaltGezahlt'
                    ? { hinweis: t(`wizard.felder.${feld}Hinweis`) }
                    : {})}
                  // Session-Eintraege von vor dem Unterhaltsfeld haben es nicht
                  wert={person[feld] ?? '0'}
                  onChange={(wert) => setzePerson(index, feld, wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, feld)])}
                  einheit={t('wizard.felder.euro')}
                  inputMode="decimal"
                />
              );
            })}
            {/* wbs.md 2 — der WBS rechnet mit dem Jahreseinkommen */}
            {bekommtSonderzahlungen(person, heute()) && (
              <Feld
                label={t('wizard.felder.sonderzahlungenJahr')}
                hinweis={t('wizard.felder.sonderzahlungenJahrHinweis')}
                // Session-Eintraege von vor dem Feld haben es nicht
                wert={person.sonderzahlungenJahr ?? '0'}
                onChange={(wert) => setzePerson(index, 'sonderzahlungenJahr', wert)}
                fehler={meldung(fehler[fehlerSchluessel(index, 'sonderzahlungenJahr')])}
                einheit={t('wizard.felder.euro')}
                inputMode="decimal"
              />
            )}
            {/* grundsicherung.md 2 — davon haengen Freibetraege und der Zugang ab */}
            {beziehtEigeneRente(person, heute()) && (
              <>
                <Auswahl
                  label={t('wizard.felder.rentenart')}
                  wert={person.rentenart ?? ''}
                  onChange={(wert) => setzePerson(index, 'rentenart', wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, 'rentenart')])}
                  optionen={RENTENARTEN.map((art) => ({
                    wert: art,
                    text: t(`wizard.rentenart.${art}`),
                  }))}
                />
                <Auswahl
                  label={t('wizard.felder.grundrentenzeiten33')}
                  hinweis={t('wizard.felder.grundrentenzeiten33Hinweis')}
                  wert={person.grundrentenzeiten33 ?? ''}
                  onChange={(wert) => setzePerson(index, 'grundrentenzeiten33', wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, 'grundrentenzeiten33')])}
                  optionen={GRUNDRENTENZEITEN_ANTWORTEN.map((antwort) => ({
                    wert: antwort,
                    text: t(`wizard.grundrentenzeiten33.${antwort}`),
                  }))}
                />
                <Feld
                  label={t('wizard.felder.zusatzrente')}
                  hinweis={t('wizard.felder.zusatzrenteHinweis')}
                  wert={person.zusatzrente ?? '0'}
                  onChange={(wert) => setzePerson(index, 'zusatzrente', wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, 'zusatzrente')])}
                  einheit={t('wizard.felder.euro')}
                  inputMode="decimal"
                />
              </>
            )}
            {/* Recherche Q3 — an wen und ob tituliert, nur wenn wirklich gezahlt wird */}
            {zahltUnterhalt(person) && (
              <>
                <Auswahl
                  label={t('wizard.felder.unterhaltEmpfaenger')}
                  wert={person.unterhaltEmpfaenger ?? ''}
                  onChange={(wert) => setzePerson(index, 'unterhaltEmpfaenger', wert)}
                  fehler={meldung(fehler[fehlerSchluessel(index, 'unterhaltEmpfaenger')])}
                  optionen={UNTERHALTSEMPFAENGER.map((empfaenger) => ({
                    wert: empfaenger,
                    text: t(`wizard.unterhaltEmpfaenger.${empfaenger}`),
                  }))}
                />
                <label className="bedienbar flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={person.unterhaltFestgelegt ?? false}
                    onChange={(event) =>
                      setzePerson(index, 'unterhaltFestgelegt', event.target.checked)
                    }
                    className="size-6 shrink-0 accent-[var(--color-brand)]"
                  />
                  {t('wizard.person.unterhaltFestgelegt')}
                </label>
              </>
            )}
          </PersonKarte>
        ))}

      {aktuell === 'wohnen' && (
        <>
          <Feld
            label={t('wizard.felder.plz')}
            wert={eingaben.plz}
            onChange={(wert) => setzeFeld('plz', wert)}
            fehler={meldung(fehler.plz)}
            inputMode="numeric"
            autoComplete="postal-code"
          />
          <Feld
            label={t('wizard.felder.wohnort')}
            wert={eingaben.wohnort}
            onChange={(wert) => setzeFeld('wohnort', wert)}
            fehler={meldung(fehler.wohnort)}
            autoComplete="address-level2"
          />
          <GemeindeRueckfrage
            gemeinden={rueckfrageNoetig ? gemeinden : []}
            gewaehlt={eingaben.gemeindeschluessel}
            waehle={(ags) => setzeFeld('gemeindeschluessel', ags)}
          />
          <Auswahl
            label={t('wizard.felder.bundesland')}
            wert={eingaben.bundesland}
            onChange={(wert) => setzeFeld('bundesland', wert)}
            fehler={meldung(fehler.bundesland)}
            optionen={BUNDESLAND_OPTIONEN}
          />
          <Auswahl
            label={t('wizard.felder.wohnverhaeltnis')}
            wert={eingaben.wohnverhaeltnis}
            onChange={(wert) => setzeFeld('wohnverhaeltnis', wert)}
            fehler={meldung(fehler.wohnverhaeltnis)}
            optionen={[
              { wert: 'miete', text: t('wizard.wohnverhaeltnis.miete') },
              { wert: 'eigentum', text: t('wizard.wohnverhaeltnis.eigentum') },
            ]}
          />
          <Feld
            label={t('wizard.felder.kaltmiete')}
            wert={eingaben.kaltmiete}
            onChange={(wert) => setzeFeld('kaltmiete', wert)}
            fehler={meldung(fehler.kaltmiete)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.nebenkosten')}
            wert={eingaben.nebenkosten}
            onChange={(wert) => setzeFeld('nebenkosten', wert)}
            fehler={meldung(fehler.nebenkosten)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.heizkosten')}
            wert={eingaben.heizkosten}
            onChange={(wert) => setzeFeld('heizkosten', wert)}
            fehler={meldung(fehler.heizkosten)}
            einheit={t('wizard.felder.euro')}
            inputMode="decimal"
          />
          <Feld
            label={t('wizard.felder.wohnflaeche')}
            wert={eingaben.wohnflaeche}
            onChange={(wert) => setzeFeld('wohnflaeche', wert)}
            fehler={meldung(fehler.wohnflaeche)}
            einheit={t('wizard.felder.qm')}
            inputMode="decimal"
          />
        </>
      )}

      {aktuell === 'auswahl' && (
        <SystemAuswahl gewaehlt={interessierendeSysteme} umschalten={schalteSystem} />
      )}

      {aktuell === 'bafoeg' && (
        <BafoegSchritt
          eingaben={eingaben}
          stichtag={heute()}
          fehler={(feld) => meldung(fehler[`bafoeg.${feld}`])}
          setze={(feld, wert) => {
            setzeAntwort('bafoeg', feld, wert);
            vergissFehler(`bafoeg.${feld}`);
          }}
          titel={(person) => personTitel(t, eingaben.personen, eingaben.personen.indexOf(person))}
        />
      )}

      {aktuell === 'elterngeld' && (
        <ElterngeldSchritt
          eingaben={eingaben}
          stichtag={heute()}
          fehler={(feld) => meldung(fehler[`elterngeld.${feld}`])}
          setze={(feld, wert) => {
            setzeAntwort('elterngeld', feld, wert);
            vergissFehler(`elterngeld.${feld}`);
          }}
          titel={(person) => personTitel(t, eingaben.personen, eingaben.personen.indexOf(person))}
        />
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

/** "Du", "Deine Partnerin oder dein Partner", "Kind 2" */
function personTitel(t: TFunction, personen: readonly PersonEingaben[], index: number): string {
  const person = personen[index] as PersonEingaben;
  const nr = personen.slice(0, index + 1).filter((p) => p.rolle === 'kind').length;
  return t(`wizard.person.${person.rolle}`, { nr });
}

/**
 * Eine Person als Gruppe. Das `fieldset` mit `legend` sagt dem Screenreader bei
 * jedem Feld, zu wem es gehört — die Labels selbst bleiben bei allen Personen gleich.
 */
function PersonKarte({
  person,
  titel,
  entfernen,
  children,
}: {
  person: PersonEingaben;
  titel: string;
  entfernen?: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <fieldset data-person={person.rolle} className="karte flex flex-col gap-4">
      <legend className="float-left w-full font-display text-lg font-semibold">{titel}</legend>
      {children}
      {entfernen && (
        <button type="button" className="btn btn-neutral self-start" onClick={entfernen}>
          {t('wizard.person.entfernen', { wer: titel })}
        </button>
      )}
    </fieldset>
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
  const verfuegbar = new Set<SystemKey>(BERECHNETE_SYSTEME);
  // Was rechnet, steht oben; was noch kommt, darunter — Reihenfolge sonst wie SYSTEM_KEYS
  const sortiert = [...SYSTEM_KEYS].sort(
    (a, b) => Number(verfuegbar.has(b)) - Number(verfuegbar.has(a)),
  );

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="nur-vorlesen">{t('wizard.schritte.auswahl')}</legend>

      {/* SPEC.md 5.1 — die UI erklaert die Gruppenlogik in einem Satz */}
      <p className="hinweis hinweis-erklaerung">{t('wizard.auswahlHinweis')}</p>

      {sortiert.map((system) => (
        <SystemKarte
          key={system}
          system={system}
          verfuegbar={verfuegbar.has(system)}
          gewaehlt={gewaehlt.includes(system)}
          umschalten={() => {
            setBeruehrt(true);
            umschalten(system);
          }}
        />
      ))}

      {beruehrt && gewaehlt.length === 0 && (
        <p className="feld-fehler">{t('wizard.mindestensEine')}</p>
      )}
    </fieldset>
  );
}

/**
 * Eine Leistung als Karte. Die ganze Karte ist das Label, damit sie auf dem
 * Telefon ueberall antippbar ist. Der Name der Checkbox ist nur der Titel
 * (`aria-labelledby`), die Beschreibung haengt als `aria-describedby` daran —
 * sonst laese der Screenreader beides als einen langen Namen vor.
 *
 * Noch nicht rechnende Systeme sind sichtbar, aber gesperrt: Sie zeigen, was
 * kommt, und koennen keinen leeren Report mehr ausloesen.
 */
function SystemKarte({
  system,
  verfuegbar,
  gewaehlt,
  umschalten,
}: {
  system: SystemKey;
  verfuegbar: boolean;
  gewaehlt: boolean;
  umschalten: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();

  return (
    <label
      className={`karte bedienbar flex items-start gap-4 ${
        verfuegbar
          ? 'cursor-pointer has-[:checked]:border-[var(--color-brand)]'
          : 'cursor-not-allowed border-dashed bg-transparent'
      }`}
    >
      <input
        type="checkbox"
        checked={gewaehlt && verfuegbar}
        disabled={!verfuegbar}
        onChange={umschalten}
        aria-labelledby={`${id}-titel`}
        aria-describedby={`${id}-text`}
        className="mt-0.5 size-6 shrink-0 accent-[var(--color-brand)]"
      />
      <span className="flex flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span id={`${id}-titel`} className="font-semibold">
            {t(`systeme.${system}`)}
          </span>
          {!verfuegbar && (
            <span className="rounded-full border border-[var(--color-line-field)] px-2.5 py-0.5 text-sm text-[var(--color-ink-soft)]">
              {t('wizard.kommtBald')}
            </span>
          )}
        </span>
        <span id={`${id}-text`} className="text-md text-[var(--color-ink-soft)]">
          {t(`systemBeschreibung.${system}`)}
        </span>
      </span>
    </label>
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
  gemeinden,
  gewaehlt,
  waehle,
}: {
  gemeinden: ReturnType<typeof useGemeinden>['gemeinden'];
  gewaehlt: string;
  waehle: (ags: string) => void;
}) {
  const { t } = useTranslation();

  if (gemeinden.length === 0) return null;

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
