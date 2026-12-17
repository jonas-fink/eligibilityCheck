/**
 * Prueft, ob alle Adressen aus apps/web/src/antragswege.ts erreichbar sind.
 * Laeuft woechentlich (.github/workflows/links.yml), nicht in der normalen CI:
 * Eine Stoerung beim Amt soll keinen Push blockieren.
 */
import { ANTRAGSWEGE } from '../apps/web/src/antragswege.ts';

const adressen = new Set(
  Object.values(ANTRAGSWEGE)
    .flatMap((wege) => [wege.online, ...Object.values(wege.onlineJeLand ?? {}), wege.stelle])
    .flatMap((weg) => (weg ? [weg.url] : [])),
);

/** Liefert den Grund, warum die Adresse tot ist, sonst `undefined`. */
async function pruefe(url) {
  try {
    const antwort = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    await antwort.body?.cancel();
    return antwort.ok ? undefined : `HTTP ${antwort.status}`;
  } catch (fehler) {
    return String(fehler.cause ?? fehler);
  }
}

/*
 * ponytail: Ein Verbindungs-Timeout zaehlt nur als Warnung. Manche Landesserver
 * (elterngeld.hessen.de) antworten Rechnern ausserhalb Deutschlands gar nicht, und
 * GitHub prueft aus den USA. Fehlerseiten und unbekannte Domains schlagen weiter
 * fehl. Grenze: Ein Server, der ganz abgeschaltet wird, faellt so nur als Warnung
 * auf — dann den Lauf auf einen Rechner in Deutschland verlegen.
 */
const istTimeout = (grund) => /Timeout/i.test(grund);

const tot = [];
for (const url of adressen) {
  // Ein zweiter Versuch, damit ein einzelner Aussetzer keinen Alarm ausloest
  const grund = (await pruefe(url)) && (await pruefe(url));
  if (grund && istTimeout(grund)) {
    console.log(`??? ${url} (${grund})`);
    console.log(`::warning::Keine Verbindung zu ${url} — von hier gesperrt oder abgeschaltet?`);
    continue;
  }
  console.log(`${grund ? 'TOT' : 'ok '} ${url}`);
  if (grund) tot.push(`${url} (${grund})`);
}

if (tot.length > 0) {
  console.error(
    `\n${tot.length} von ${adressen.size} Adressen nicht erreichbar:\n${tot.join('\n')}`,
  );
  process.exitCode = 1;
}
