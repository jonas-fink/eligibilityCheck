import { useTranslation } from 'react-i18next';

/**
 * SPEC.md 5.2 — Pflichtseite, aus dem Footer jeder Seite verlinkt.
 *
 * Zwei Gruende: Die ODbL 1.0 verlangt die Namensnennung dort, wo die Daten
 * oeffentlich genutzt werden. Und fachlich ist die Mietstufe die eine Zahl, bei
 * der Nutzer am ehesten widersprechen werden ("meine Stadt ist doch teurer") —
 * eine nachvollziehbare Quelle ist dort die einzige belastbare Antwort.
 *
 * Der woertliche Hinweistext steht in data/LIZENZ.md 4.
 */
const DATENSAETZE = [
  {
    datensatz: 'Mietenstufen der Gemeinden',
    herausgeber: 'Bundesministerium fuer Wohnen, Stadtentwicklung und Bauwesen (BMWSB)',
    stand: 'gueltig ab 01.01.2023, Anlage zur Wohngeldverordnung (WoGV)',
    lizenz: 'amtliches Werk',
  },
  {
    datensatz: 'Postleitzahlen, Gemeinden und Gemeindeschluessel',
    herausgeber: 'OpenPLZ API (openpotato)',
    stand: 'vierteljaehrlich fortgeschrieben',
    lizenz: 'ODbL 1.0 — Namensnennung und Share-alike',
  },
  {
    datensatz: 'Amtliches Gemeindeverzeichnis GV-ISys',
    herausgeber: 'Statistisches Bundesamt (Destatis)',
    stand: 'laufend',
    lizenz: 'Datenlizenz Deutschland — Namensnennung 2.0',
  },
];

export function Datenquellen() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{t('datenquellen.ueberschrift')}</h1>
      <p>{t('datenquellen.einleitung')}</p>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--color-line)]">
              <th className="py-2 pr-4">{t('datenquellen.spalte.datensatz')}</th>
              <th className="py-2 pr-4">{t('datenquellen.spalte.herausgeber')}</th>
              <th className="py-2 pr-4">{t('datenquellen.spalte.stand')}</th>
              <th className="py-2">{t('datenquellen.spalte.lizenz')}</th>
            </tr>
          </thead>
          <tbody>
            {DATENSAETZE.map((eintrag) => (
              <tr key={eintrag.datensatz} className="border-b border-[var(--color-line)] align-top">
                <td className="py-3 pr-4 font-semibold">{eintrag.datensatz}</td>
                <td className="py-3 pr-4">{eintrag.herausgeber}</td>
                <td className="py-3 pr-4">{eintrag.stand}</td>
                <td className="py-3">{eintrag.lizenz}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
