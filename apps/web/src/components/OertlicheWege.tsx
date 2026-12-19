import { useTranslation } from 'react-i18next';
import type { AntragswegLink, OertlichesSystem } from '@eligibilitycheck/shared';
import { findeAntragswege } from '../antragswege.js';
import { useAntragsweg } from '../hooks/use-antragsweg.js';
import type { Wohngemeinde } from '../hooks/use-wohngemeinde.js';
import { AntragsLink } from './AntragsLink.js';
import { GemeindeRueckfrage } from './GemeindeRueckfrage.js';

/**
 * Örtlicher Antragsweg auf der Ergebniskarte (SPEC.md 6.5.6, architektur.md 8.4)
 * — nur bei `ja` und `vielleicht`; die Karte rendert die Komponente sonst gar
 * nicht, dann wird auch nichts geladen.
 *
 * Reihenfolge: Online-Angebote, zuständige Stelle, Formulare. Fehlt die Stelle
 * (kein Treffer, PVOG gestört, Gemeinde offen), steht dort der allgemeine Weg
 * aus `antragswege.ts`. Die Karte behauptet nie, es gebe keinen Online-Antrag.
 */
export function OertlicheWege({
  system,
  wohngemeinde,
  leistung,
}: {
  system: OertlichesSystem;
  wohngemeinde: Wohngemeinde;
  leistung: string;
}) {
  const { t } = useTranslation();
  const zustand = useAntragsweg(system, wohngemeinde.ags);
  const allgemein = findeAntragswege(system).stelle;

  const rueckfrage = wohngemeinde.rueckfrage && (
    <div className="nur-bildschirm">
      <GemeindeRueckfrage
        gemeinden={wohngemeinde.rueckfrage.gemeinden}
        gewaehlt={wohngemeinde.ags ?? ''}
        waehle={wohngemeinde.rueckfrage.waehle}
        hinweis={t('report.wege.gemeindeHinweis')}
      />
    </div>
  );

  /*
   * Ruhiger Ladezustand ohne Animation (design-system.md 7): eine Zeile an der
   * Stelle der Links. Der allgemeine Link steht hier bewusst nicht — er
   * verschwände sonst unter dem Finger, wenn die örtlichen Links kommen.
   */
  if (wohngemeinde.laedt || zustand.art === 'laedt') {
    return (
      <>
        {rueckfrage}
        <p role="status" className="text-md text-[var(--color-ink-soft)]">
          {t('report.wege.ortLaedt')}
        </p>
      </>
    );
  }

  const antwort = zustand.art === 'fertig' ? zustand.antwort : undefined;
  const onlineAntraege = antwort?.onlineAntraege ?? [];
  const formulare = antwort?.formulare ?? [];
  const stelle = antwort?.stelle;

  return (
    <>
      {rueckfrage}

      {onlineAntraege.length > 0 && (
        <>
          <span className="titel">{t('report.wege.onlineOrt')}</span>
          {/* Die Titel kommen von der Behörde; ob es ein vollständiger Online-Antrag ist, wissen wir nicht */}
          <p className="text-md">{t('report.wege.onlineOrtHinweis')}</p>
          <LinkListe links={onlineAntraege} leistung={leistung} />
        </>
      )}

      {stelle ? (
        <>
          <span className="titel">{t('report.wege.stelleOrt')}</span>
          <address className="flex flex-col not-italic">
            <span className="font-semibold">{stelle.name}</span>
            {stelle.anschrift && <span>{stelle.anschrift}</span>}
            {stelle.telefon && <Telefon nummer={stelle.telefon} />}
          </address>
          {stelle.website && (
            <AntragsLink url={stelle.website} text={t('report.wege.website')} leistung={leistung} />
          )}
        </>
      ) : (
        <AntragsLink url={allgemein.url} text={t(allgemein.label)} leistung={leistung} />
      )}

      {formulare.length > 0 && (
        <>
          <span className="titel">{t('report.wege.formulare')}</span>
          <LinkListe links={formulare} leistung={leistung} />
        </>
      )}

      {antwort?.quelle === 'pvog' &&
        (onlineAntraege.length > 0 || stelle || formulare.length > 0) && (
          <p className="text-md text-[var(--color-ink-soft)]">{t('report.wege.quellePvog')}</p>
        )}
    </>
  );
}

function LinkListe({ links, leistung }: { links: readonly AntragswegLink[]; leistung: string }) {
  return (
    <div className="flex flex-col gap-1">
      {links.map((link, index) => (
        <AntragsLink
          key={`${index}-${link.url}`}
          url={link.url}
          text={link.titel.trim() || link.url}
          leistung={leistung}
        />
      ))}
    </div>
  );
}

/** Wählbar auf dem Telefon; auf Papier steht die Nummer ohnehin als Text. */
function Telefon({ nummer }: { nummer: string }) {
  const { t } = useTranslation();
  const waehlbar = nummer.replace(/[^\d+]/g, '');
  return (
    <span>
      {t('report.wege.telefon')}:{' '}
      {waehlbar.length >= 3 ? (
        <a href={`tel:${waehlbar}`} className="underline">
          {nummer}
        </a>
      ) : (
        nummer
      )}
    </span>
  );
}
