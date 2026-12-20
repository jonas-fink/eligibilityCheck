import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiFehler, NetzwerkFehler } from '../api/api-client.js';

/** Was ein Fehler der Konto-Endpunkte auf Deutsch heisst; die Texte der API sind fuer Nutzer geschrieben. */
export function useMeldung() {
  const { t } = useTranslation();
  return (fehler: unknown): string => {
    if (fehler instanceof NetzwerkFehler) return t('konto.fehler.netz');
    // Bei 422 nennt `detail` technische Feldnamen
    if (fehler instanceof ApiFehler && fehler.status === 422)
      return fehler.felder.token ?? t('konto.fehler.angaben');
    if (fehler instanceof ApiFehler && fehler.problem.detail) return fehler.problem.detail;
    return t('konto.fehler.server');
  };
}

/**
 * Absenden eines Konto-Formulars: Feldfehler ans Feld, alles andere als Meldung.
 * `felder` nennt die sichtbaren Felder — ein Fehler an einem anderen darf nicht
 * still verschwinden.
 */
export function useFormular(felder: readonly string[], absenden: () => Promise<void>) {
  const meldungFuer = useMeldung();
  const ref = useRef<HTMLFormElement>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<Readonly<Record<string, string>>>({});
  const [meldung, setMeldung] = useState<string>();

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fehler]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (laeuft) return;
    setLaeuft(true);
    setFehler({});
    setMeldung(undefined);
    try {
      await absenden();
    } catch (grund) {
      if (grund instanceof ApiFehler && felder.some((feld) => grund.felder[feld]))
        setFehler(grund.felder);
      else setMeldung(meldungFuer(grund));
    } finally {
      setLaeuft(false);
    }
  }

  return {
    formular: { ref, onSubmit, noValidate: true, 'aria-busy': laeuft },
    fehler,
    meldung,
    setFehler,
  };
}
