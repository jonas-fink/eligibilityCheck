import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  BildungUndTeilhabeHinweis,
  FolgeleistungHinweis,
  RundfunkbeitragHinweis,
  StudienstarthilfeHinweis,
} from '@eligibilitycheck/shared';
import type { PersonEingaben } from '../context/wizard-context.js';
import { formatiereDatum, formatiereMonat } from '../utils/datum.js';
import { formatiereEuro, formatiereEuroRund } from '../utils/geld.js';
import { AntragsLink } from './AntragsLink.js';

/**
 * „Das kann noch dazukommen“ (SPEC.md 6.5.7): Leistungen, die am Bezug einer anderen haengen.
 *
 * Jeder Satz ist eine Bedingung („Wenn dein Wohngeld bewilligt ist, …“) — unser Ergebnis ist kein
 * Bezug. Kein Status, keine Statuspille, keine Rolle: Der Block ist kein Ergebnis. Die Frist
 * steht bei jedem Hinweis. Ohne Hinweise gibt es den Block nicht.
 */
export function Folgeleistungen({
  hinweise,
  personen,
}: {
  hinweise: readonly FolgeleistungHinweis[];
  /** fuer „Kind 2“ statt einer Kennung; dieselbe Zaehlung wie im Wizard */
  personen: readonly Pick<PersonEingaben, 'id' | 'rolle'>[];
}) {
  const { t } = useTranslation();
  if (hinweise.length === 0) return null;

  // Grammatik, keine Fachlogik: „ihr“ im Haushalt, „du“ allein
  const allein = personen.length <= 1;
  const wer = (personId: string): string | undefined => {
    const index = personen.findIndex((p) => p.id === personId);
    const person = personen[index];
    if (!person || person.rolle === 'ich') return undefined;
    const nr = personen.slice(0, index + 1).filter((p) => p.rolle === 'kind').length;
    return t(`wizard.person.${person.rolle}`, { nr });
  };

  return (
    <section aria-labelledby="folgeleistungen-titel" className="flex flex-col gap-4">
      <h2 id="folgeleistungen-titel" className="text-2xl">
        {t('folgeleistungen.ueberschrift')}
      </h2>
      <p className="text-md text-[var(--color-ink-soft)]">{t('folgeleistungen.einleitung')}</p>
      {/* role="list": Safari nimmt einer Liste ohne Aufzählungszeichen sonst die Semantik */}
      <ul role="list" className="flex flex-col gap-5">
        {hinweise.map((hinweis) => (
          <li key={hinweis.id} className="karte folgeleistung flex flex-col gap-3">
            {hinweis.id === 'studienstarthilfe' && (
              <Studienstarthilfe hinweis={hinweis} allein={allein} wer={wer} />
            )}
            {hinweis.id === 'bildungUndTeilhabe' && (
              <BildungUndTeilhabe hinweis={hinweis} allein={allein} wer={wer} />
            )}
            {hinweis.id === 'rundfunkbeitrag' && (
              <Rundfunkbeitrag hinweis={hinweis} allein={allein} wer={wer} />
            )}
            <AntragsLink
              url={hinweis.link}
              text={t(`folgeleistungen.${hinweis.id}.link`)}
              leistung={t(`folgeleistungen.${hinweis.id}.name`)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** i18next-Kontext `_allein`: „du“ statt „ihr“ */
function alsKontext(allein: boolean) {
  return allein ? { context: 'allein' as const } : {};
}

type Teil<H> = {
  hinweis: H;
  allein: boolean;
  wer: (personId: string) => string | undefined;
};

/** Die Frist steht bei jedem Hinweis (SPEC.md 6.5.7) */
function Frist({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <p>
      <span className="font-semibold">{t('folgeleistungen.frist')}</span> {children}
    </p>
  );
}

/** Wie beim BAföG: Ist es nicht die antragstellende Person, steht vorher, wer mit „du“ gemeint ist */
function FuerPerson({ name }: { name: string | undefined }) {
  const { t } = useTranslation();
  if (!name) return null;
  return (
    <p className="text-[var(--color-ink-soft)]">{t('folgeleistungen.fuerPerson', { wer: name })}</p>
  );
}

function Studienstarthilfe({ hinweis, allein, wer }: Teil<StudienstarthilfeHinweis>) {
  const { t } = useTranslation();
  const [grund] = hinweis.ausgeloestDurch;
  const betrag = formatiereEuroRund(hinweis.einmaligCent);
  const werte = {
    monat: formatiereMonat(hinweis.bezugsmonat),
    leistung: t(`folgeleistungen.studienstarthilfe.bezug.${grund}`),
    betrag,
  };
  return (
    <>
      <h3 className="text-xl">{t('folgeleistungen.studienstarthilfe.titel', { betrag })}</h3>
      <FuerPerson name={wer(hinweis.personId)} />
      <p>
        {hinweis.bezugsmonatVorbei
          ? t('folgeleistungen.studienstarthilfe.bedingungVorbei', {
              ...werte,
              ...alsKontext(allein),
            })
          : t('folgeleistungen.studienstarthilfe.bedingung', werte)}{' '}
        {t('folgeleistungen.studienstarthilfe.zuschuss')}
      </p>
      <Frist>
        {t('folgeleistungen.studienstarthilfe.frist', {
          datum: formatiereDatum(hinweis.antragBis),
        })}
      </Frist>
    </>
  );
}

function BildungUndTeilhabe({ hinweis, allein, wer }: Teil<BildungUndTeilhabeHinweis>) {
  const { t } = useTranslation();
  const [grund] = hinweis.ausgeloestDurch;
  const kontext = alsKontext(allein);
  const anzahl = hinweis.kinder.length;
  const sgb2 = hinweis.rechtsweg === 'sgb2';
  const nachholen = hinweis.verjaehrung?.schulbedarf;

  return (
    <>
      <h3 className="text-xl">
        {t('folgeleistungen.bildungUndTeilhabe.titel', { count: anzahl })}
      </h3>
      <p>
        {t('folgeleistungen.bildungUndTeilhabe.bedingung', {
          leistung: t(`folgeleistungen.bewilligt.${grund}`, kontext),
          count: anzahl,
        })}
      </p>
      <ul className="flex flex-col gap-3">
        {hinweis.kinder.map((kind) => {
          const name = wer(kind.personId) ?? t('folgeleistungen.bildungUndTeilhabe.deinKind');
          const punkte = [
            kind.schulbedarf &&
              t(
                kind.schulbedarf.bestaetigt
                  ? 'folgeleistungen.bildungUndTeilhabe.schulbedarf'
                  : 'folgeleistungen.bildungUndTeilhabe.schulbedarfVorbehalt',
                {
                  betrag: formatiereEuroRund(kind.schulbedarf.betragCent),
                  datum: formatiereDatum(kind.schulbedarf.faelligAm),
                },
              ),
            kind.bildung && t('folgeleistungen.bildungUndTeilhabe.bildung'),
            kind.teilhabePauschaleCent !== undefined &&
              t('folgeleistungen.bildungUndTeilhabe.teilhabe', {
                betrag: formatiereEuroRund(kind.teilhabePauschaleCent),
              }),
            kind.kitaBedingung && t('folgeleistungen.bildungUndTeilhabe.kita'),
          ].filter((punkt): punkt is string => typeof punkt === 'string');
          return (
            <li key={kind.personId}>
              <span className="font-semibold">{name}</span>
              <ul className="list-disc pl-5">
                {punkte.map((punkt) => (
                  <li key={punkt}>{punkt}</li>
                ))}
              </ul>
              {kind.kindergeldBedingung && (
                <p className="text-md">{t('folgeleistungen.bildungUndTeilhabe.kindergeld')}</p>
              )}
            </li>
          );
        })}
      </ul>
      {sgb2 ? (
        <>
          <p>
            {t('folgeleistungen.bildungUndTeilhabe.sgb2')}
            {hinweis.kinder.some((k) => k.bildung) &&
              ` ${t('folgeleistungen.bildungUndTeilhabe.sgb2Lernfoerderung')}`}
          </p>
          <Frist>{t('folgeleistungen.bildungUndTeilhabe.sgb2Frist')}</Frist>
        </>
      ) : (
        <>
          <p>{t('folgeleistungen.bildungUndTeilhabe.bkgg')}</p>
          <Frist>
            {t('folgeleistungen.bildungUndTeilhabe.bkggFrist', {
              monate: hinweis.verjaehrung?.monate,
            })}
            {nachholen &&
              ` ${t('folgeleistungen.bildungUndTeilhabe.bkggNachholen', {
                monat: formatiereMonat(nachholen.faelligAm),
                leistung: t(`folgeleistungen.name.${grund}`),
                datum: formatiereDatum(nachholen.bis),
                ...kontext,
              })}`}
          </Frist>
        </>
      )}
    </>
  );
}

function Rundfunkbeitrag({ hinweis, allein, wer }: Teil<RundfunkbeitragHinweis>) {
  const { t } = useTranslation();
  const [grund] = hinweis.ausgeloestDurch;
  const bafoeg = grund === 'bafoeg' || grund === 'bab';
  // § 4 Abs. 3 RBStV: Bei BAföG und BAB gilt die Befreiung nur fuer die Person und ihre Ehe- oder Lebenspartner
  const kontext = alsKontext(allein || bafoeg);
  return (
    <>
      <h3 className="text-xl">{t('folgeleistungen.rundfunkbeitrag.titel')}</h3>
      {hinweis.personId && <FuerPerson name={wer(hinweis.personId)} />}
      <p>
        {t('folgeleistungen.rundfunkbeitrag.bedingung', {
          leistung: t(`folgeleistungen.bewilligt.${grund}`, kontext),
          ...kontext,
        })}
        {hinweis.beitrag &&
          ` ${t('folgeleistungen.rundfunkbeitrag.ersparnis', {
            betrag: formatiereEuro(hinweis.beitrag.monatlichCent),
            stand: formatiereDatum(hinweis.beitrag.stand),
          })}`}
      </p>
      {bafoeg && <p>{t('folgeleistungen.rundfunkbeitrag.bafoeg')}</p>}
      <p>{t('folgeleistungen.rundfunkbeitrag.antrag')}</p>
      {hinweis.haertefall && <p>{t('folgeleistungen.rundfunkbeitrag.haertefall', kontext)}</p>}
      <Frist>
        {t('folgeleistungen.rundfunkbeitrag.frist', { jahre: hinweis.rueckwirkungJahre })}
      </Frist>
    </>
  );
}
