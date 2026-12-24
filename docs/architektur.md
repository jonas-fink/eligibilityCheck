# Systemarchitektur & System Design

Teil von: [SPEC.md](../SPEC.md) — vertieft Abschnitt 6.1 (Architekturprinzip), 7 (Accounts), 9 (nicht-funktionale Anforderungen) und 10 (Stack)
Stand: v1 (2026-09-07)
Schwestern-Dokumente: [orchestrator.md](orchestrator.md) für die Cross-Modul-Logik, [data/README.md](../data/README.md) für die Referenzdaten

## 1. Randbedingungen

Diese Entscheidungen fallen anders aus als in einem Lernprojekt, weil drei Bedingungen gelten:

**Es ist ein echtes Produkt für echte Nutzer.** Die App verarbeitet Einkommen, Vermögen, Mietkosten und Haushaltszusammensetzung — nach Art. 4 DSGVO durchweg personenbezogene, teils besonders schutzwürdige Daten. Die Zielgruppe nutzt sie unter finanziellem Druck. Ein falsches Ergebnis kostet einen Antrag oder verschwiegenes Geld; ein Datenleck kostet mehr.

**Die Rechtsgrundlagen ändern sich jährlich.** Regelsätze, Freibeträge, Höchstbeträge und Mietstufen werden fortgeschrieben, teils mitten im Jahr (die SGB-II-Reform zum 01.07.2026). Eine Anwendung, die das nicht aktiv behandelt, rechnet irgendwann still mit veralteten Werten weiter — das ist das größte Betriebsrisiko dieses Produkts, größer als jedes technische.

**Die Wartung liegt bei sehr wenigen Personen.** Jede Entscheidung, die dauerhaften Pflegeaufwand erzeugt, muss diesen Aufwand rechtfertigen. Das spricht gegen exotische Infrastruktur und für wenige, gut verstandene Bausteine.

Daraus folgen drei Leitlinien, auf die sich der Rest dieses Dokuments beruft:

1. **Wenige bewegliche Teile.** Kein Redis, kein Message Broker, keine Microservices. Was mit einer Datenbank und einem Prozess geht, wird so gebaut.
2. **Datensparsamkeit als Architektur, nicht als Vorsatz.** Die anonyme Prüfung kann gar nichts speichern, weil kein Pfad dorthin existiert — nicht, weil wir es unterlassen.
3. **Die Anwendung kennt ihr eigenes Verfallsdatum.** Veraltete Rechtsstände werden sichtbar, nicht stillschweigend weitergerechnet (siehe 12.2).

## 2. Systemüberblick

```
┌──────────────────────────────┐
│  Browser (React SPA)         │   Wizard-State im Client, kein Server-State
│  · Wizard  · Report  · Konto │
└───────────┬──────────────────┘
            │ HTTPS, httpOnly-Cookie (nur bei Login)
┌───────────▼──────────────────┐
│  API (Express + TypeScript)  │
│  ┌────────────────────────┐  │
│  │ Routen / Controller    │  │  HTTP, Auth, Rate-Limit, Fehlerformat
│  ├────────────────────────┤  │
│  │ Services               │  │  Anwendungsfälle, Persistenz
│  ├────────────────────────┤  │
│  │ packages/eligibility   │  │  reine Fachlogik, kennt weder HTTP noch DB
│  └────────────────────────┘  │
└─────┬──────────────────┬─────┘
      │                  │
┌─────▼────────┐  ┌──────▼──────────────────┐
│ MongoDB Atlas│  │ Referenzdaten (Repo)    │
│ Frankfurt    │  │ Konstanten-Sets,        │
│ User,        │  │ Mietstufen, PLZ-Index   │
│ Haushalte    │  │ — statisch, versioniert │
└──────────────┘  └─────────────────────────┘
```

Die Referenzdaten liegen **im Repo**, nicht in der Datenbank. Sie sind Teil des Codestands und ändern sich nur mit einem Deploy — genau wie die Rule-Module, die sie verwenden. Damit ist ein Prüfergebnis allein aus Codestand plus Eingaben reproduzierbar, ohne Datenbankzustand.

## 3. Repo- und Ordnerstruktur

**Monorepo mit npm workspaces.** Ein Repository, ein `package-lock.json`, vier Pakete.

```
EligibilityCheck/
├── apps/
│   ├── web/                     React + Vite + Tailwind
│   │   └── src/
│   │       ├── api/             api-client, ein Modul je Endpunkt
│   │       ├── components/      wiederverwendbare UI-Bausteine (Design System)
│   │       ├── context/         Wizard-State (Context + useReducer)
│   │       ├── hooks/           useWizard und Verwandtes
│   │       ├── layout/          Seitenrahmen, Kopf, Fußzeile
│   │       ├── pages/           eine Datei je Route
│   │       ├── schemas/         nur route-lokale Schemata (Verträge: packages/shared)
│   │       ├── shared/          i18n und Sprachdateien
│   │       ├── types/           lokale Typen (geteilte: packages/shared)
│   │       └── utils/           Formatierung, Statusrolle
│   └── api/                     Express 5 + TypeScript (ESM)
│       └── src/
│           ├── routes/          HTTP-Ebene: Pfade, Middleware
│           ├── controllers/     Request → Service → Response
│           ├── services/        Anwendungsfälle, Persistenz
│           ├── models/          Mongoose-Schemata (ab Modul 4)
│           ├── middlewares/     Auth, Fehler, Rate-Limit, Redaction, Logging
│           ├── schemas/         nur API-lokale Schemata (Verträge: packages/shared)
│           ├── types/           Express-Erweiterungen
│           └── config/          Umgebungsvariablen, validiert beim Start
├── packages/
│   ├── shared/                  Zod-Schemata + daraus abgeleitete Typen
│   │   └── src/
│   │       ├── haushalt.ts      Kernmodell (SPEC 6.2)
│   │       ├── ergebnis.ts      EligibilityResult (SPEC 6.5)
│   │       └── api.ts           Request-/Response-Verträge
│   └── eligibility/             die gesamte Fachlogik
│       └── src/
│           ├── rules/           je System eine Datei: wohngeld.rules.ts …
│           ├── orchestrator.ts  Vorrang, Vermeidungsprüfung, Anrechnung
│           ├── constants/       versionierte Sets: 2026-01.ts, 2026-07.ts …
│           └── ports/           Schnittstellen nach außen (ReferenzdatenPort) — Verträge, keine Daten
├── data/                        Referenzdaten, Aufbereitungs- und Build-Skripte
├── docs/                        Architektur, Orchestrator, Modul-Specs, Design System, Konventionen
├── SPEC.md                      Produktwahrheit
├── PROJEKT.md                   Einstieg: Wegweiser, Repo-Karte, Stand, Werkzeugkette
└── SESSIONS.md                  Kurzlog der Arbeitssessions
```

Wie in diesen Dateien geschrieben wird — Benennung, Geldbeträge, Commits, Definition of Done — steht in [konventionen.md](konventionen.md).

**Zum Schnitt im Frontend (geändert mit Modul 1):** Die frühere Fassung sah `features/`, `lib/` und `routes/` vor. Umgesetzt ist stattdessen ein flacher Schnitt nach Art des Bausteins. Für vier Routen und eine Handvoll Komponenten trägt ein Feature-Ordner nichts — er verschiebt nur die Frage, wohin Gemeinsames gehört. Kommt ein zweiter, unabhängiger Bereich hinzu (etwa `konto/`), ist der Wechsel auf Feature-Ordner ein Verschieben von Dateien und keine Umschreibung.

**Die lokalen `schemas/`- und `types/`-Ordner sind ausdrücklich nicht die zweite Wahrheit.** Jeder Vertrag, den Client und Server teilen, steht in `packages/shared` und nirgends sonst (3.1). Lokal liegt nur, was eine Seite allein betrifft — etwa die Feldaufteilung der Wizard-Schritte.

### 3.1 Warum ein Monorepo

Zwei Dinge müssen zwingend zwischen Frontend und Backend geteilt werden: die **Zod-Schemata** (SPEC 8 verlangt identische Validierung auf beiden Seiten) und die **Ergebnistypen**. Werden sie kopiert, driften sie auseinander — und zwar unbemerkt, weil beide Seiten für sich kompilieren. Ein Workspace-Paket macht die Abweichung zu einem Compilerfehler.

Zwei getrennte Repositories plus ein publiziertes npm-Paket wären die Alternative. Für eine Person Wartung ist der Versionierungs- und Release-Aufwand dafür nicht zu rechtfertigen.

### 3.2 Warum `packages/eligibility` ein eigenes Paket ist

Das Paket enthält die gesamte Fachlogik und darf **nichts** aus der Umgebung kennen: kein Express, kein Mongoose, keine Umgebungsvariablen, kein Dateisystem zur Laufzeit. Es bekommt Daten herein und gibt Ergebnisse heraus.

Drei Gründe, die diesen Schnitt tragen:

- **Testbarkeit.** Die Rule-Module sind der Teil, bei dem ein Fehler Geld kostet. Sie müssen ohne laufenden Server und ohne Datenbank testbar sein — sonst werden die Tests langsam und dann selten ausgeführt.
- **Prüfbarkeit.** Eine fachliche Prüfung der Berechnung soll den Rechtsstand und die Formeln ansehen können, ohne sich durch HTTP-Handling zu arbeiten.
- **Optionalität.** Läge die Berechnung eines Tages im Client, wäre das ein Import statt einer Portierung. Das ist kein Ziel für den MVP, aber der Schnitt kostet nichts und hält die Tür offen (siehe 6.3).

Erzwungen wird die Reinheit durch eine ESLint-Regel (`no-restricted-imports` für `express`, `mongoose`, `node:fs`) — nicht durch Disziplin.

## 4. Schichtung im Backend

Vier Ebenen, Abhängigkeiten nur nach unten:

| Ebene         | Kennt                 | Kennt **nicht** | Verantwortung                                        |
| ------------- | --------------------- | --------------- | ---------------------------------------------------- |
| Route         | Express, Middleware   | Fachlogik       | Pfad, Methode, Auth-Pflicht, Rate-Limit              |
| Controller    | Request/Response, Zod | Mongoose        | Eingabe validieren, Service rufen, Statuscode wählen |
| Service       | Models, `eligibility` | Express         | Anwendungsfall, Transaktionen, Persistenz            |
| `eligibility` | nichts davon          | alles davon     | Berechnung                                           |

Ein Controller enthält keine `if`-Kaskade über Fachregeln, ein Service kein `res.status()`. Wo diese Trennung unbequem wird, ist das ein Hinweis, dass ein Anwendungsfall falsch geschnitten ist — nicht ein Grund, sie aufzuweichen.

## 5. API-Design

**Basis-Pfad `/api/v1`.** Die Version steht von Anfang an im Pfad. Sie kostet nichts und erspart später den unangenehmen Moment, in dem sich ein Vertrag ändern muss, während Clients im Feld sind.

### 5.1 Endpunkte

| Methode  | Pfad                                  | Auth   | Zweck                                                                               |
| -------- | ------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| `POST`   | `/api/v1/pruefung`                    | nein   | **Der Kernendpunkt.** Haushalt rein, Ergebnisse raus. Zustandslos, speichert nichts |
| `GET`    | `/api/v1/referenz/gemeinden?plz=`     | nein   | Gemeinden zu einer PLZ, für die Mietstufen-Rückfrage im Wizard                      |
| `GET`    | `/api/v1/referenz/antragsweg`         | nein   | `?system=&ags=`, örtlicher Antragsweg aus PVOG (8.4), Query wird nicht geloggt      |
| `GET`    | `/api/v1/referenz/rechtsstaende`      | nein   | verfügbare Konstanten-Sets mit Gültigkeit                                           |
| `POST`   | `/api/v1/auth/registrierung`          | nein   | Konto anlegen, E-Mail-Verifizierung anstoßen                                        |
| `POST`   | `/api/v1/auth/anmeldung`              | nein   | Anmelden, setzt Cookies                                                             |
| `POST`   | `/api/v1/auth/email-bestaetigen`      | Token  | E-Mail-Adresse bestätigen; erst danach ist Speichern möglich                        |
| `POST`   | `/api/v1/auth/abmeldung`              | Cookie | Token-Familie widerrufen, Cookies löschen; geht auch mit abgelaufenem Access-Token  |
| `POST`   | `/api/v1/auth/erneuern`               | Cookie | Access-Token erneuern (Refresh-Rotation)                                            |
| `POST`   | `/api/v1/auth/passwort-vergessen`     | nein   | Reset anstoßen                                                                      |
| `POST`   | `/api/v1/auth/passwort-zuruecksetzen` | Token  | Reset abschließen                                                                   |
| `GET`    | `/api/v1/haushalte`                   | ja     | gespeicherte Haushalte des Kontos                                                   |
| `POST`   | `/api/v1/haushalte`                   | ja     | Haushalt speichern (der Einwilligungsschritt)                                       |
| `GET`    | `/api/v1/haushalte/:id`               | ja     | einzelner Haushalt samt letztem Ergebnis                                            |
| `PUT`    | `/api/v1/haushalte/:id`               | ja     | ändern                                                                              |
| `DELETE` | `/api/v1/haushalte/:id`               | ja     | löschen, sofort und endgültig                                                       |
| `DELETE` | `/api/v1/konto`                       | ja     | Konto und alle Haushalte löschen, verlangt das Passwort im Körper                   |

**`POST /pruefung` ist bewusst kein `GET`.** Ein `GET` mit Einkommensdaten im Query-String landet in Server-Logs, Proxy-Caches und der Browser-History. Der Endpunkt antwortet zusätzlich mit `Cache-Control: no-store`.

### 5.2 Verträge liegen in `packages/shared`

Für jeden Endpunkt ein Request- und ein Response-Schema in Zod. Der Client leitet seine Typen daraus ab (`z.infer`), der Server validiert damit an der Grenze. Ein Vertrag existiert genau einmal.

```ts
// packages/shared/src/api.ts
export const PruefungRequest = z.object({
  haushalt: HaushaltSchema,
  interessierendeSysteme: z.array(SystemKeySchema).min(1),
  systemSpecificAnswers: z.record(SystemKeySchema, z.unknown()).optional(),
});
export const PruefungResponse = z.object({
  ergebnisse: z.array(EligibilityResultSchema),
  rechtsstandVersion: z.string(),
  rechtsstandAktuell: z.boolean(), // false → UI zeigt Veraltungs-Hinweis (12.2)
});
```

### 5.3 Fehlerformat

Einheitlich `application/problem+json` nach RFC 9457:

```json
{
  "type": "/probleme/validierung",
  "title": "Eingabe unvollständig",
  "status": 422,
  "detail": "wohnsituation.plz: 5 Ziffern erwartet",
  "felder": { "wohnsituation.plz": "5 Ziffern erwartet" }
}
```

`felder` ist die Ergänzung zum Standard und bildet Zod-Fehler auf Formularfelder ab, damit das Frontend sie an der richtigen Stelle anzeigen kann.

**Der Schlüssel ist der vollständige Pfad im Request-Körper**, bei `POST /pruefung` also `haushalt.wohnsituation.plz` — das Beispiel oben kürzt ihn nur der Lesbarkeit halber. Das Präfix abzuschneiden wäre Magie, die bricht, sobald ein anderer Zweig des Vertrags (`interessierendeSysteme`) einen Feldfehler trägt.

**Fehlermeldungen enthalten nie Eingabewerte.** „5 Ziffern erwartet", nicht „'1234' ist keine gültige PLZ" — Fehlerobjekte wandern in Logs und Fehler-Reports (SPEC 9.3).

### 5.4 Rate-Limiting

`POST /pruefung` ist unauthentifiziert und rechenintensiv. Grenzen pro IP: 30 Prüfungen pro Minute, 20 Anmeldeversuche pro Stunde, 10 Registrierungen pro Stunde, 5 Passwort-Reset-Anforderungen pro Stunde. Umgesetzt mit `express-rate-limit` im Arbeitsspeicher — bei einer Instanz ausreichend, bei mehreren Instanzen wäre ein gemeinsamer Speicher nötig (siehe 13.3).

## 6. Zustandslosigkeit der anonymen Prüfung

SPEC 9.2 verspricht: ohne Login wird nichts gespeichert. Architektonisch durchgesetzt statt zugesichert:

1. **Kein Persistenzpfad.** Der `PruefungService` bekommt kein Repository injiziert. Er _kann_ nicht speichern.
2. **Kein Session-Speicher.** Es gibt keinen serverseitigen Sitzungszustand für nicht angemeldete Nutzer — auch kein Redis, auch keine In-Memory-Map.
3. **Kein Logging der Nutzlast.** Die Redaction-Middleware (siehe 11.2) entfernt die Feldliste aus SPEC 9.1, bevor irgendetwas geschrieben wird. Request-Bodies werden grundsätzlich nicht geloggt.
4. **Wizard-State im Client.** Zwischen den Schritten hält der Browser die Daten, nicht der Server (siehe 6.2).

**Der Übergang „anonym → gespeichert"** ist ein eigener, bewusster Nutzerschritt: `POST /haushalte` mit dem vollständigen Haushalt aus dem Client-State, nach expliziter Einwilligung. Es gibt keinen Weg, bei dem eine anonyme Prüfung „nachträglich" gespeichert wird.

### 6.1 Wizard-State im Client

Ein Zustand-Store (SPEC 10) hält Fortschritt und Eingaben. Persistenz zwischen Reloads über `sessionStorage`, nicht `localStorage`:

- `sessionStorage` endet mit dem Tab. Finanzdaten überleben damit nicht das Schließen des Browsers.
- Auf einem geteilten oder öffentlichen Rechner ist das der Unterschied zwischen „weg" und „liegt noch da".
- Beim Erreichen des Reports wird der Speicher aktiv geleert, sobald der Nutzer die Seite verlässt. Im Arbeitsspeicher bleiben die Angaben bis zum Schließen des Tabs, damit „Angaben ändern“ geht. Abmelden, Konto löschen und „Neue Prüfung starten“ leeren beides.

Ein Hinweis im Wizard sagt das in einem Satz, statt es zu verschweigen.

### 6.2 Warum die Berechnung im MVP auf dem Server läuft

Die Alternative wäre, `packages/eligibility` in den Client zu bündeln — dann verließen die Finanzdaten das Gerät nie. Das ist datenschutzrechtlich klar besser und der Schnitt aus 3.2 hält die Tür dafür offen.

Gegen den MVP spricht vor allem eines: **Jede Fehlberechnung wäre erst nach einem Client-Deploy behoben** — und selbst dann erst, wenn der Nutzer neu lädt. Serverseitig wirkt ein Hotfix sofort für alle. Bei einer Anwendung, deren Zahlen sich noch setzen müssen und in der bereits fünf Rechenfehler gefunden wurden, wiegt das schwer.

Das Größenargument, das hier in früheren Fassungen stand („rund 5 MB Referenzdaten"), ist mit dem Build-Artefakt aus 8.3 hinfällig: Auszuliefern wären rund 360 KB, gzip etwa 120 KB. Es spricht also nur noch die Fehlerkorrektur gegen den Client — nicht mehr das Gewicht der Daten.

**Festlegung**: MVP serverseitig. Der clientseitige Betrieb bleibt als Option dokumentiert; die Voraussetzung dafür (reines Fachlogik-Paket) ist bereits geschaffen. Der Preis ist eine ehrliche Zeile in der Datenschutzerklärung — die Daten gehen an den Server, werden dort aber nicht gespeichert.

## 7. Validierung — ein Schema, drei Verwendungen

SPEC 8 verlangt geteilte Zod-Schemata. Konkret:

```
packages/shared/src/haushalt.ts   ← die einzige Definition
        │
        ├─→ apps/web    React Hook Form via zodResolver → Feldfehler im Formular
        ├─→ apps/api    Controller validiert an der Grenze → 422 mit Feldliste
        └─→ apps/api    Mongoose-Schema wird daraus abgeleitet, nicht parallel gepflegt
```

Der dritte Punkt ist der, den man leicht auslässt. Ein handgeschriebenes Mongoose-Schema neben einem Zod-Schema ist eine zweite Wahrheit über dieselben Daten. Stattdessen: Das Mongoose-Schema wird aus dem Zod-Schema generiert oder minimal gehalten (nur was Mongoose für Indizes und Verschlüsselung braucht), die inhaltliche Validierung passiert ausschließlich über Zod vor dem Schreiben.

**Harte Regeln und Plausibilitätswarnungen sind getrennt.** SPEC 8.1 sind Zod-Constraints und führen zu 422. SPEC 8.2 sind _keine_ Zod-Regeln — sie dürfen die Eingabe nicht ablehnen. Sie leben als eigene Funktion `pruefePlausibilitaet(haushalt): Warnung[]`, laufen im Client und erzeugen Rückfragen im Wizard. Würde man sie in Zod abbilden, wären auffällige aber reale Konstellationen nicht mehr eingebbar — und das sind gerade die Fälle, für die die App existiert.

## 8. Konstanten-Sets und Referenzdaten

### 8.1 Auflösung zur Laufzeit

```ts
// packages/eligibility/src/constants/index.ts
const SETS = { '2026-01': set202601, '2026-07': set202607 } as const;

export function ladeKonstanten(version: RechtsstandVersion): Konstanten {
  const s = SETS[version];
  if (!s) throw new UnbekannterRechtsstand(version);
  return s;
}
export function aktuellerRechtsstand(stichtag: Date): RechtsstandVersion { … }
```

Statische Imports, kein dynamisches Laden aus dem Dateisystem. Damit sind fehlende oder kaputte Sets ein Build-Fehler statt ein Laufzeitfehler in Produktion.

### 8.2 Was in ein Konstanten-Set gehört — und was nicht

| gehört hinein                                                | bleibt draußen                  |
| ------------------------------------------------------------ | ------------------------------- |
| Regelsätze, Freibeträge, Höchstbeträge                       | Formeln und Rechenwege          |
| Anlage 1, 2, 3 WoGG                                          | Struktur der Rule-Module        |
| `SCHWELLENWERT_VIELLEICHT`, `Unschaerfe` (SPEC 6.3.1, 6.5.2) | Vorrangregeln des Orchestrators |
| Bagatellgrenze, Kindergeld, Altersgrenzen                    |                                 |

Faustregel: Alles, was sich zum Jahreswechsel oder bei einer Reform ändern kann, ohne dass sich die Logik ändert. Ändert sich die Logik, ist es ein Code-Change mit eigenen Tests.

Die **Mietstufen-Tabelle** gehört ebenfalls dazu (`data/mietstufen-lookup.json`), auch wenn sie nicht jährlich fortgeschrieben wird — sie wird periodisch neu festgesetzt, und eine gespeicherte Prüfung darf danach nicht stillschweigend anders rechnen.

### 8.3 Referenzdaten zur Laufzeit — Injektion statt Zugriff

Die Mietstufen- und PLZ-Daten liegen als JSON unter `data/`. `packages/eligibility` darf sie **nicht selbst laden** — es kennt kein Dateisystem (3.2). Der Weg hinein ist deshalb ein Vertrag:

```ts
// packages/eligibility/src/ports/referenzdaten.ts
export interface ReferenzdatenPort {
  agsFuerPlz(plz: string): readonly Ags[]; // mehrdeutig: eine PLZ kann mehrere Gemeinden treffen
  mietstufeFuerAgs(ags: Ags): Mietstufe | undefined;
}
```

`apps/api` lädt die Artefakte einmal beim Start in zwei `Map`s und reicht eine Implementierung herein. Tests injizieren ein Fake mit einer Handvoll Einträge.

**Versorgt wird der Port aus einem Build-Artefakt, nicht aus den Quelldateien.** Ein Skript unter `data/scripts/` erzeugt aus `mietstufen-lookup.json` und `plz-index.json` zwei magere Nachschlagetabellen — reproduzierbar, im CI verifiziert:

| Quelle                                                                      | Größe  | abgeleitetes Artefakt         |
| --------------------------------------------------------------------------- | ------ | ----------------------------- |
| `mietstufen-lookup.json` (10.712 Gemeinden, mit Namen, Kreis, Land, Quelle) | 1,5 MB | `ags → mietstufe`, **139 KB** |
| `plz-index.json` (8.159 PLZ)                                                | 302 KB | `plz → ags[]`, **223 KB**     |

Die Quelldateien behalten Namen, Kreis und Quellenangabe — die tragen die fachliche Prüfbarkeit und gehören ins Repository, aber nicht in den Rechenweg.

Vier Wege waren möglich; die Wahl fiel aus drei Gründen auf diesen:

- **Verfügbarkeit.** Referenzdaten aus MongoDB zu holen, hieße einen Netzwerk-Roundtrip und einen zusätzlichen Ausfallgrund pro Prüfung — für Daten, die sich alle paar Jahre ändern.
- **Testgeschwindigkeit.** Ein direkter Import zöge 1,2 MB in jede Testdatei, auch in die, die nur eine Formel prüft. Bei dicht getesteten Rule-Modulen ist das der Unterschied zwischen einer Testsuite, die läuft, und einer, die übersprungen wird.
- **Die offene Tür aus 6.3.** Läge die Berechnung eines Tages im Client, wären 1,2 MB nicht auslieferbar, 360 KB (≈ 120 KB gzip) schon.

Laufzeitunterschiede gibt es zwischen den Varianten nicht: Sobald die Daten im Prozess sind, ist jeder Zugriff ein `Map.get()`.

**Mehrdeutige Postleitzahlen** fallen dabei sichtbar an — PLZ 24113 trifft zwei Gemeinden. `agsFuerPlz` gibt deshalb eine Liste zurück. Welche Gemeinde gemeint ist, entscheidet der Nutzer in der UI; die Fachlogik rät nicht.

### 8.4 Örtliche Antragswege über den Portalverbund (geplant 2026-12-17, gemessen 2026-12-19)

Für örtlich zuständige Leistungen (SPEC 6.5.6) fragt **unsere API** den PVOG-Suchdienst, nicht der Browser. So sieht der Betreiber keine IP-Adressen unserer Nutzer. Übertragen werden nur Leistungskennung und Regionalschlüssel.

- **Endpunkt bei uns**: `GET /api/v1/referenz/antragsweg?system=&ags=`, ohne Anmeldung. Antwort: Online-Anträge, zuständige Stelle, Formulare. Die Query wird nicht geloggt, denn Ort plus Leistung neben einer IP-Adresse ist eine Aussage über eine Person.
- **Quelle**: `https://pvog.fitko.net/suchdienst/api/` — `v3/servicedescriptions/leikaid?leikaIds=&ars=` findet die Leistungsbeschreibung (meist auf Landesebene, z. B. ARS `050000000000`), `v6/servicedescriptions/{id}/detail?ars=` liefert mit dem ARS der Gemeinde Online-Dienste, Formulare und die zuständige Stelle — die Stelle aber **nur mit ID, Titel und Rolle**. Anschrift, Telefon und E-Mail kommen erst aus `v5/organisationunits/detail?q=<oeId>&ars=&lbId=`. Eine Abfrage kostet also 1 + 1…4 + n Aufrufe; Zeitlimit und Zwischenspeicher gelten für die ganze Kette. Versionen fallen nach etwa sechs Monaten weg. Header `Deprecation`/`Sunset` kamen am 19.12.2026 bei keinem Aufruf; maßgeblich ist die OpenAPI-Spezifikation `v3/api-docs` (damals 11.20.2), dort sind abgekündigte Endpunkte markiert. Die optionale Client-ID beantragen: Dann meldet sich der Betreiber vor Änderungen.
- **Leistungskennungen (LeiKa)**: Wohngeld `99107023037000`, WBS `99107022012000`, Unterhaltsvorschuss `99107021017000`, Grundsicherung SGB XII `99107009017000`. Alternativkennungen füllten in der Messung keine Lücke.
- **Abdeckung** (Messung 19.12.2026, 56 Gemeinden aus allen 16 Ländern, je Land Großstadt, Mittelstadt, zwei kleine Gemeinden): mindestens eine Stelle mit Anschrift oder ein Online-Link bei Wohngeld 98 %, Unterhaltsvorschuss 98 %, Grundsicherung 96 %, WBS 86 %. Online-Links: Wohngeld 50, UVG 48, Grundsicherung 23, WBS 18 von 56. Lücken sind echt (auch die Volltextsuche findet nichts), z. B. WBS Stuttgart und Bautzen, Wohngeld Tübingen — der Rückfallweg bleibt Pflicht.
- **Was zurückkommt, muss gefiltert werden**: Mehrere Links je Leistung sind die Regel (41 von 56 beim Wohngeld, etwa Miet- und Lastenzuschuss nebeneinander) und tragen nur einen Titel, keine Art — Auswahl über den Titel. Ein Teil der „Online-Links“ sind Infoseiten, PDFs, Rechner oder Widerspruchsdienste. Als zuständige Stelle kommen teils Land und Kreis zugleich (Saarland, Grundsicherung) in wechselnder Reihenfolge, in Köln mehrere Bezirksstellen. Online-Dienste waren alle `https`, 23 Behörden-Websites nur `http`.
- **Berlin** immer mit `110000000000` abfragen: Bezirks-ARS liefern bei allen vier Leistungen nichts.
- **Gebaut (A2.3, 2026-12-19)**: `apps/api/src/services/antragsweg.service.ts`. Zeitlimit 4 s für die ganze Kette, Treffer 24 h im Speicher, Störungen 60 s. Die Stelle wird nur gezeigt, wenn auf der örtlichsten Ebene genau eine in Frage kommt (Ebene am Titel erkannt, PVOG liefert zur Stelle keinen ARS) — bei mehreren (Berlin: Jugendämter je Bezirk, Köln: mehrere Wohngeldstellen) keine, statt eine zu raten. Ungültiges Format → 422 wie bei allen Endpunkten (5.3), gültige Gemeinde ohne Treffer → 200 mit `quelle: 'rueckfall'`.
- **Karte (A2.4, 2026-12-19)**: `apps/web/src/components/OertlicheWege.tsx`. Lädt erst nach dem Report und nur bei `ja`/`vielleicht` (bei `nicht_pruefbar` nur die Stelle, ohne Antragslinks); eine Anfrage je Leistung und Gemeinde. Offene Gemeinde bei mehrdeutiger Postleitzahl: Die Karte fragt, eine Antwort gilt für alle Karten. Ohne Stelle (Rückfall, Störung, mehrere Stellen) steht „Zuständige Stelle finden“ aus der A1-Tabelle da. Die Wizard-Gemeinde wird beim Ändern der Postleitzahl verworfen.
- **Warum zur Laufzeit**, obwohl Referenzdaten sonst im Repo liegen (8.3): Es geht um Links, nicht um Rechengrößen. Ein Abzug wären rund 10.700 Gemeinden mal vier Leistungen, und er wäre schnell veraltet. Das Ergebnis der Prüfung hängt nie davon ab.
- **Ausfall**: kurzes Zeitlimit, Zwischenspeicher im Prozess für 24 Stunden, sonst der Rückfallweg aus SPEC 6.5.6. Der Report wartet nicht darauf, die Links kommen nach.
- **Schlüssel**: PVOG erwartet den 12-stelligen Regionalschlüssel (ARS), unsere Daten führen den 8-stelligen Gemeindeschlüssel (AGS). Dazwischen fehlt der vierstellige Verbandsteil (Molfsee: AGS 01058107, ARS 010585896107). Die Zuordnung kommt als Artefakt in `data/`, gebaut aus dem amtlichen Gemeindeverzeichnis von Destatis — **nicht** über die Namenssuche `v3/locations`: Die lieferte in der Messung teils den falschen Ort (Kottmar → Herrnhut, Ilmtal-Weinstraße → Weimar).
- **Mehrere Gemeinden je Postleitzahl**: 1.465 von 8.159 Postleitzahlen. Der Wizard fragt heute nur bei uneindeutiger Mietstufe nach. Ist die Gemeinde offen, fragt die Karte erst beim Antragsweg „In welcher Gemeinde wohnst du?“, statt zu raten.
- **Fremde Daten**: Antwort mit Zod prüfen, nur `https`-Links übernehmen, Texte nie als HTML einsetzen.

## 9. Auth und Sessions

SPEC 7 nennt „JWT-Sessions". Das wird hier präzisiert, weil die naheliegende Umsetzung ein Sicherheitsproblem wäre.

**Kein Token im `localStorage`.** Ein JWT im `localStorage` ist über jede XSS-Lücke auslesbar. Bei einer Anwendung mit Einkommens- und Vermögensdaten ist das kein akzeptables Restrisiko.

**Festlegung:**

| Element          | Umsetzung                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Access-Token     | JWT, 15 Minuten gültig, in einem `httpOnly`-Cookie                                                                         |
| Refresh-Token    | undurchsichtiger Zufallswert (32 Byte), **gehasht** in MongoDB, 30 Tage, in einem `httpOnly`-Cookie                        |
| Cookie-Attribute | `httpOnly`, `Secure`, `SameSite=Lax`; Access-Token `Path=/api`, Refresh-Token nur `Path=/api/v1/auth`                       |
| Rotation         | Jede Erneuerung gibt ein neues Refresh-Token aus und entwertet das alte                                                    |
| Wiederverwendung | Ein bereits benutztes Refresh-Token entwertet die **gesamte Kette** — das ist die Standard-Erkennung für gestohlene Tokens |
| Abmeldung        | Ganze Token-Familie in der DB löschen, Cookies leeren                                                                      |

**`SameSite=Lax` setzt voraus, dass Frontend und API dieselbe registrierbare Domain teilen** — etwa `app.beispiel.de` und `api.beispiel.de`. Das ist der Grund, die API auf einer Subdomain zu betreiben statt auf einer fremden Hoster-URL. Andernfalls bräuchte es `SameSite=None`, das den CSRF-Schutz aufgibt.

Damit ist kein Redis nötig: Der einzige serverseitige Zustand ist die Refresh-Token-Tabelle in MongoDB, und die braucht keine eigene Infrastruktur.

**Präzisierungen für die Umsetzung (2026-12-17)** — im Backend gebaut 2026-12-20 (`konto.service.ts`, `konto.routes.ts`), die Oberfläche ebenso (`apps/web/src/api/konto.ts`, `SpeicherKarte.tsx`, `MeinePruefungen.tsx`, `KontoSeiten.tsx`):

- **Hashing und Salting**: Argon2id erzeugt je Passwort ein eigenes zufälliges Salt und legt es samt Parametern im Hash-String ab. Es gibt also **kein** eigenes Salt-Feld und keine selbst gebaute Salt-Logik. Startwerte: 19 MiB Speicher, 2 Durchläufe, Parallelität 1. Paket `argon2`, weil `crypto.argon2` in Node erst ab 24.7 existiert und dort als experimentell geführt wird; die CI läuft auf Node 22.
- **Passwortregel**: mindestens 12 Zeichen, höchstens 128, keine Zeichenklassen-Vorschriften. Einfügen aus dem Passwortmanager bleibt erlaubt.
- **Refresh-Token**: SHA-256 ohne Salt genügt. Der Wert ist zufällig und 32 Byte lang, Erraten über Wörterlisten ist ausgeschlossen.
- **Verbrauchte Tokens bleiben bis zum Ablauf liegen**, markiert mit `verwendetAm`. Würden sie bei der Rotation gelöscht, wäre Wiederverwendung nicht von einem unbekannten Token zu unterscheiden, und die Diebstahlerkennung liefe leer. Schema: `{ tokenHash, familieId, userId, laeuftAbAm, verwendetAm? }`.
- **Rotation in einem Schritt**: `findOneAndUpdate` mit der Bedingung `verwendetAm` nicht gesetzt. Lesen und danach Schreiben ließe zwei gleichzeitige Anfragen durch.
- **Zwei offene Tabs** erneuern gleichzeitig, das sähe wie Diebstahl aus. Der Client erneuert deshalb unter `navigator.locks`, über alle Tabs hinweg nacheinander.
- **Ablauf immer im Code prüfen**, nicht nur per TTL-Index: MongoDB räumt verzögert auf.
- **JWT**: HS256, Algorithmus beim Prüfen fest vorgegeben, Inhalt nur `sub`, `ver`, `iat`, `exp`. Keine E-Mail-Adresse im Token. Paket `jose`.
- **Nach der Abmeldung** bleibt ein kopiertes Access-Token bis zu 15 Minuten gültig. Das ist der bekannte Preis von JWT und wird hingenommen. Konto löschen und Passwort ändern prüfen deshalb zusätzlich das Passwort.
- **„Angemeldet bleiben“** ist ein Haken, standardmäßig aus. Ohne ihn ist das Refresh-Cookie ein Sitzungs-Cookie; auf geteilten Geräten ist das die sichere Voreinstellung.
- **CSRF**: Zusätzlich zu `SameSite=Lax` prüfen alle schreibenden Endpunkte den `Origin`-Header gegen `CORS_ORIGIN`.
- **Keine Nutzerliste**: Auch die Registrierung antwortet immer gleich. Bei einer bekannten Adresse geht eine Mail „Du hast schon ein Konto“ raus. Die Anmeldung rechnet bei unbekannter Adresse gegen einen Platzhalter-Hash, damit die Antwortzeit nichts verrät. Registrierung und Reset antworten aus demselben Grund, bevor sie arbeiten.
- **Anmelden erst nach der Bestätigung** (geändert 2026-12-20). Vorher stand hier „Login möglich, Speichern nicht“. Das verriete, ob es ein Konto gibt: fremde Adresse registrieren, dann anmelden — klappt es, war sie neu. Unbestätigt, unbekannt und falsches Passwort geben deshalb dieselbe Antwort. Nebenbei kann niemand ohne bestätigte Adresse speichern.
- **Unbestätigte Konten werden bei erneuter Registrierung übernommen** (neues Passwort, alter Link ungültig). Wer eine fremde Adresse vorab registriert, kommt so nicht ins spätere Konto.
- **Bestätigen verlangt das Passwort** (Sicherheitsprüfung 2026-12-20). Der Link beweist nur, wem das Postfach gehört. Registriert jemand die Adresse erneut, bevor die Inhaberin bestätigt, gälte sonst dessen Passwort. Passt es nicht, setzt sie ein neues; das bestätigt die Adresse gleich mit.
- **`sitzungsVersion`** am Konto steht in jedem Access- und Refresh-Token (`ver`). Ein neues Passwort zählt hoch und beendet alle Sitzungen sofort, ebenso das Löschen des Kontos. Dafür liest jede Konto-Anfrage einmal den Nutzer; nur die Abmeldung lässt ein Access-Token noch bis zu 15 Minuten gelten.
- **Ob es Konten gibt**, sagt `GET /gesundheit` (`konten`). Ohne Konten-Konfiguration zeigt das Frontend weder „Speichern“ noch „Meine Prüfungen“.
- **Nach dem Registrieren** bleiben Adresse und Passwort bis zur Anmeldung im Arbeitsspeicher des Tabs, nie im `sessionStorage`.
- **Links in Mails** tragen das Token hinter `#`. Der Browser schickt es nicht mit, es landet in keinem Log.
- **Passwörter und Tokens** kommen auf die Redaction-Liste aus 11.2, samt `Cookie`- und `Set-Cookie`-Header.

**Pflichttests**: Rotation; Wiederverwendung entwertet die Familie; zwei gleichzeitige Erneuerungen, genau eine gewinnt; abgelaufenes Token; fremder Haushalt liefert 404; Speichern ohne bestätigte E-Mail oder ohne Einwilligung wird abgelehnt; Kontolöschung hinterlässt keine Dokumente.

**Google-Anmeldung — entschieden (2026-12-17): nicht zum Start.** Sie teilt einem Dritten mit, dass jemand eine App für Sozialleistungen nutzt, und bringt fünf Fehlerfälle mit (9.1). Das Schema lässt sie später zu.

### 9.1 `User`-Schema, ausdetailliert

Der offene Punkt aus SPEC 7:

```ts
interface User {
  id: string;
  email: string; // eindeutig, kleingeschrieben normalisiert
  emailVerifiziert: boolean; // bis dahin keine Anmeldung, siehe oben
  passwordHash?: string; // Argon2id, siehe unten
  oauthProvider?: 'google';
  oauthId?: string; // eindeutig je Provider
  erstelltAm: Date;
  sitzungsVersion: number; // siehe oben
  zuletztAngemeldet?: Date; // Grundlage der Inaktivitätslöschung (10.3)
  loeschungAngekuendigtAm?: Date;
}
```

**Argon2id statt bcrypt.** SPEC 10 nennt bcrypt; das ist nicht falsch, aber Argon2id ist seit Jahren die Empfehlung von OWASP und BSI und begrenzt zusätzlich den Speicherbedarf eines Angreifers. Der Wechsel kostet eine Zeile Konfiguration.

**E-Mail-Verifizierung**: Token als 32-Byte-Zufallswert, gehasht gespeichert, 24 Stunden gültig. Ohne Verifizierung ist die App voll nutzbar — nur Anmelden und damit **Speichern** sind gesperrt. Begründung: Der Kernnutzen soll nicht hinter einer E-Mail-Hürde liegen, aber personenbezogene Daten sollen nicht unter einer Adresse landen, die dem Nutzer nicht gehört.

**Passwort-Reset**: 32-Byte-Token, gehasht, 1 Stunde gültig, einmal verwendbar. Die Antwort auf „Passwort vergessen" ist **immer** dieselbe, ob die Adresse existiert oder nicht — sonst wird der Endpunkt zur Nutzerliste. Ein erfolgreicher Reset widerruft alle Refresh-Tokens.

**OAuth-Fehlerfälle** — die Stelle, an der solche Systeme üblicherweise kaputtgehen:

| Fall                                                      | Verhalten                                                                                                                                                                                                 |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google-Login, E-Mail existiert bereits mit Passwort       | **Nicht** automatisch verknüpfen. Nutzer anmelden lassen und die Verknüpfung im Konto bestätigen. Sonst kann eine fremde Person mit einem Google-Konto derselben Adresse ein bestehendes Konto übernehmen |
| Google liefert keine E-Mail-Adresse                       | Anmeldung ablehnen, verständlich erklären                                                                                                                                                                 |
| Google-E-Mail nicht verifiziert (`email_verified: false`) | Anmeldung ablehnen                                                                                                                                                                                        |
| Nutzer widerruft den Zugriff bei Google                   | Beim nächsten Login normal neu autorisieren; bestehendes Konto bleibt                                                                                                                                     |
| Nur OAuth, kein Passwort, will Passwort setzen            | Über den Reset-Fluss an die verifizierte Adresse                                                                                                                                                          |

## 10. Datenhaltung

### 10.1 Collections

| Collection             | Inhalt                            | Besonderheit                                                       |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------ |
| `users`                | Konten                            | eindeutiger Index auf `email` und `(oauthProvider, oauthId)`       |
| `haushalte`            | gespeicherte Haushalte            | Index auf `userId`; sensible Felder verschlüsselt                  |
| `pruefungen`           | Ergebnisverläufe je Haushalt      | Index auf `(haushaltId, erstelltAm)`; enthält `rechtsstandVersion` |
| `refreshTokens`        | gehashte Refresh-Tokens           | TTL-Index auf `laeuftAbAm` — MongoDB räumt selbst auf              |
| `verifizierungsTokens` | E-Mail- und Reset-Tokens, gehasht | TTL-Index                                                          |

Prüfergebnisse werden **gespeichert, nicht neu berechnet**. Ein Verlauf soll zeigen, was damals herauskam — mit dem damaligen Rechtsstand. Eine Neuberechnung ist ein bewusster Nutzerschritt (SPEC 6.4).

### 10.2 Field-Level Encryption

Der offene Punkt aus SPEC 9.1. Drei Optionen standen zur Wahl:

| Option                                        | Bewertung                                                                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MongoDB CSFLE / Queryable Encryption          | Technisch die stärkste Lösung, Schlüssel verlassen den Client nie. Bindet aber an bestimmte Atlas-Tarife und Treiberversionen und erhöht die Betriebskomplexität deutlich |
| `mongoose-field-encryption`                   | Schnell eingebaut. Eine Krypto-Abhängigkeit von Dritten, deren Pflege man nicht kontrolliert — bei einer Anwendung, die Jahre laufen soll, ein reales Risiko              |
| **Eigenes Mongoose-Plugin mit `node:crypto`** | **Gewählt**                                                                                                                                                               |

**Begründung**: Die Feldliste ist klein und fest (SPEC 9.1). Auf diesen Feldern muss nie gesucht, sortiert oder aggregiert werden — sie werden immer nur als Ganzes gelesen. Damit entfällt der einzige echte Vorteil von Queryable Encryption. Was bleibt, sind rund achtzig Zeilen gegen die Node-Standardbibliothek, die vollständig im eigenen Test liegen.

**Das ist ausdrücklich kein eigenes Kryptoverfahren**, sondern die Anwendung von AES-256-GCM aus der Standardbibliothek. Die Fallstricke sind bekannt und werden benannt:

- **Ein eigener Initialisierungsvektor je Verschlüsselung**, 12 Byte aus `randomBytes`. Ein wiederverwendeter IV bricht GCM vollständig.
- **Der Auth-Tag wird mitgespeichert** und beim Entschlüsseln geprüft. Ohne ihn ist GCM nur Verschlüsselung ohne Integritätsschutz.
- **Speicherformat**: `v1:<keyVersion>:<iv-base64>:<tag-base64>:<ciphertext-base64>` — die Präfixe machen Format- und Schlüsselwechsel möglich, ohne alle Dokumente auf einmal migrieren zu müssen.
- **Kein deterministisches Verfahren.** Gleiche Einkommen ergeben unterschiedliche Chiffrate. Das verhindert, dass sich aus der Datenbank ablesen lässt, welche Haushalte gleich viel verdienen.

**Geändert (2026-12-17): ein verschlüsselter Block statt einer Feldliste.** Seit der Festlegung oben sind Felder dazugekommen, die auf keiner Liste stehen: Schwangerschaft, Behinderung, Merkzeichen G, Erwerbsfähigkeit, Staatsangehörigkeit, Geburtsdaten und das Einkommen der Eltern. Eine Feldliste versagt still, sobald jemand ein Feld ergänzt. Deshalb:

```ts
interface GespeicherterHaushalt {
  id: string;
  userId: string;
  inhalt: string; // AES-256-GCM über JSON: Name, Eingaben, Auswahl, letztes Ergebnis
  rechtsstandVersion: string; // Klartext, für den Veraltungs-Hinweis
  einwilligungAm: Date;
  einwilligungVersion: string; // welcher Text bestätigt wurde
  geaendertAm: Date;
}
```

- Das ist **weniger Code**: zwei Funktionen `verschluessele`/`entschluessele` statt eines Mongoose-Plugins mit Feldkonfiguration. IV, Auth-Tag und Speicherformat gelten wie oben.
- `userId` und `id` gehen als Zusatzdaten (AAD) in GCM ein. Ein Chiffrat, das in ein anderes Konto kopiert wird, lässt sich dann nicht entschlüsseln.
- Beim Lesen läuft der Inhalt durch das Zod-Schema. Passt ein alter Stand nicht mehr, übernimmt der Wizard, was passt, und fragt den Rest neu ab.
- Die Collection `pruefungen` (10.1) **entfällt**: Gespeichert wird nur das letzte Ergebnis (entschieden 2026-12-17, SPEC 7).

**Gebaut 2026-12-20** (`haushalt.service.ts`, `packages/shared/src/gespeichert.ts`):

- Gespeichert wird der **Rohtext des Wizards**, nicht der Haushalt in Cent. Der Server prüft Form und Größe, nicht die einzelnen Felder: Er deutet sie nicht, und ein neues Feld im Wizard braucht hier keine Änderung
- Passt ein altes Ergebnis nicht mehr zum Format, kommt der Haushalt mit `ergebnis: null` zurück, die Angaben bleiben
- Ohne `einwilligungVersion` mit der aktuellen Fassung (`EINWILLIGUNG_VERSION`) wird nichts gespeichert. Ändert sich der Einwilligungstext, bekommt er eine neue Version
- Höchstens 20 Haushalte je Konto
- Ein fremder Haushalt liefert 404, nicht 403
- Nach dem Löschen eines Kontos wird ein noch nicht abgelaufenes Access-Token abgelehnt, weil jede Anfrage prüft, ob es das Konto noch gibt

### 10.3 Schlüsselverwaltung

| Frage                   | Festlegung                                                                                                                                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wo liegt der Schlüssel? | Umgebungsvariable beim Hoster (Render Secrets), nie im Repo, nie in der Datenbank                                                                                                            |
| Format                  | 32 Byte, base64, aus `crypto.randomBytes(32)`                                                                                                                                                |
| Start ohne Schlüssel    | Der Prozess startet **nicht**. Die Konfigurationsprüfung beim Start bricht ab, statt unverschlüsselt weiterzulaufen                                                                          |
| Rotation                | Neue Version als `ENCRYPTION_KEY_V2` ergänzen, `AKTUELLE_KEY_VERSION=2` setzen. Neue Schreibvorgänge nutzen v2, alte Dokumente bleiben mit v1 lesbar. Ein Hintergrundlauf schreibt sie nach und nach um |
| Verlust                 | Die Daten sind unwiederbringlich. Der Schlüssel gehört in denselben Notfallplan wie die Datenbank-Zugangsdaten                                                                               |

Ein dedizierter Secret-Manager (AWS KMS, HashiCorp Vault) wäre die nächste Stufe. Für den Umfang dieses Produkts ist er zusätzliche Infrastruktur ohne Sicherheitsgewinn, solange der Hoster die Secrets verschlüsselt vorhält und der Zugriff auf wenige Personen begrenzt ist. Bei Wachstum ist der Wechsel durch das `keyVersion`-Präfix vorbereitet.

**Gebaut 2026-12-20** (`config/env.ts`, `config/datenbank.ts`, `services/verschluesselung.service.ts`):

- **Alles oder nichts.** Ohne Datenbank und ohne Schlüssel läuft nur die anonyme Prüfung. Ist eines davon gesetzt, muss alles stimmen, sonst startet die API nicht. Fehlermeldungen nennen Variablennamen, nie Werte
- **Beim Start muss die Datenbank erreichbar sein**, sonst bricht er ab: Eine falsche Adresse soll beim Ausrollen auffallen. Fällt sie später aus, läuft die anonyme Prüfung weiter
- **Eigener Datenbankname** (`MONGODB_DB`, Vorgabe `eligibilitycheck`) statt der Atlas-Vorgabe `test`
- In die Zusatzdaten (AAD) gehen neben `userId` und `id` auch Format- und Schlüsselversion ein

### 10.4 Aufbewahrung und Löschung

Der zweite offene Punkt aus SPEC 9.1:

| Datenart                             | Frist                                                                     | Mechanik                    |
| ------------------------------------ | ------------------------------------------------------------------------- | --------------------------- |
| Anonyme Prüfung                      | keine Speicherung                                                         | entfällt                    |
| Gespeicherte Haushalte und Prüfungen | bis zur Löschung durch den Nutzer, **längstens 24 Monate ohne Anmeldung** | täglicher Lauf, siehe unten |
| Konto                                | wie oben; bei Kontolöschung sofort und kaskadierend                       | `DELETE /konto`             |
| Refresh- und Verifizierungs-Tokens   | 30 Tage bzw. 1–24 Stunden                                                 | TTL-Index in MongoDB        |
| Anwendungs-Logs                      | 14 Tage                                                                   | Hoster-Einstellung          |
| Datenbank-Backups                    | 30 Tage                                                                   | Atlas                       |

**Inaktivitätslöschung**: Ein täglicher Lauf sucht Konten mit `zuletztAngemeldet` älter als 23 Monate, verschickt eine Ankündigung an die hinterlegte Adresse und setzt `loeschungAngekuendigtAm`. Nach 30 weiteren Tagen ohne Anmeldung wird gelöscht. Eine Anmeldung in dieser Zeit setzt beides zurück. Auch das Erneuern einer Sitzung zählt als Anmeldung: Wer angemeldet bleibt, gälte sonst als inaktiv.

**Ausgeführt als Cronjob des Hosters, der einen geschützten Endpunkt ruft** — nicht als `setInterval` im Anwendungsprozess. Ein Intervall im Prozess läuft bei mehreren Instanzen mehrfach und bei Neustarts gar nicht.

**Gebaut 2026-12-20** (`loescheInaktive` in `konto.service.ts`, `intern.routes.ts`):

- Einmal täglich: `curl -fsS -X POST -H "Authorization: Bearer $LOESCHLAUF_SECRET" https://<api>/api/v1/intern/loeschlauf`. Antwort: Anzahl gelöscht, angekündigt, fehlgeschlagen. Scheitert ein Konto, laufen die anderen weiter und die Antwort ist 500, damit der Cronjob als gescheitert gilt
- Ohne das richtige Geheimnis 404. In Produktion startet die API mit Konten nicht ohne `LOESCHLAUF_SECRET`
- Die Frist beginnt mit der Bestätigung der Adresse, nicht erst mit der ersten Anmeldung. Sonst fiele ein nie benutztes Konto durch
- Ohne verschickte Warnung läuft keine Frist
- **Nie bestätigte Adressen** werden nach 7 Tagen ohne Warnung gelöscht. Sie können von jemand anderem eingetragen sein, und es hängen keine Daten daran
- Fällige Konten werden erst gesperrt, dann gelöscht. Bricht der Lauf ab, räumt der nächste den Rest weg

**Backups sind der ehrliche Vorbehalt**: Eine Löschung wirkt in den Sicherungen erst nach deren Ablauf. Das gehört so in die Datenschutzerklärung, statt eine sofortige Vollständigkeit zu behaupten, die technisch nicht existiert.

### 10.5 Auftragsverarbeitung

Jeder Dienst, der personenbezogene Daten verarbeitet, braucht einen Auftragsverarbeitungsvertrag nach Art. 28 DSGVO. Für dieses Produkt betrifft das mindestens: den Backend-Hoster, MongoDB Atlas, den E-Mail-Versand (Verifizierung, Reset) und ein etwaiges Fehler-Tracking. Alle vier bieten Standardverträge an. **Ohne diese Verträge darf das Produkt nicht live gehen** — das ist keine Formalie, sondern Voraussetzung der Rechtmäßigkeit.

Daraus folgt eine Auswahlregel: Anbieter mit EU-Rechenzentrum und verfügbarem AVV. Fehlt eines von beidem, scheidet der Anbieter aus, unabhängig von technischen Vorzügen.

## 11. Fehlerbehandlung und Logging

### 11.1 Fehler

Eine zentrale Express-Fehler-Middleware ist der einzige Ort, der HTTP-Statuscodes aus Fehlern ableitet. Services werfen Fachfehler (`UnbekannterRechtsstand`, `HaushaltNichtGefunden`, `RechtsstandVeraltet`), die Middleware bildet sie auf Statuscodes und `problem+json` ab.

Unerwartete Fehler werden mit einer Korrelations-ID geloggt und dem Nutzer **ohne Details** gemeldet: „Etwas ist schiefgelaufen. Kennung: `a3f9c1`." Stacktraces und interne Meldungen verlassen den Server nie — sie können Feldnamen und Werte enthalten.

### 11.2 Logging-Redaction

SPEC 9.3 verlangt, dass Einkommens-, Vermögens- und Mietdaten nicht in Logs landen. Umgesetzt an drei Stellen, weil eine nicht reicht:

1. **Logger-Konfiguration** mit einer Redaction-Liste über die Feldpfade aus SPEC 9.1 (pino kann das nativ).
2. **Request-Bodies werden grundsätzlich nicht geloggt** — kein Opt-out, auch nicht im Entwicklungsmodus. Was im Entwicklungsmodus erlaubt ist, landet irgendwann in Produktion.
3. **Fehler-Serialisierung** entfernt `request.body` und `error.input`, bevor etwas an ein externes Fehler-Tracking geht.

Geloggt wird: Zeitstempel, Methode, Pfad, Statuscode, Dauer, Korrelations-ID, welche Module mit welchem Ergebnis-**Status** liefen, verwendeter Rechtsstand. Nicht: Eingabewerte, Beträge, PLZ, IP-Adresse im Klartext.

**Ein Test hält das fest**: Ein Testfall schickt einen vollständigen Haushalt durch die API und prüft, dass keiner der sensiblen Werte im aufgezeichneten Log-Strom vorkommt. Ohne diesen Test ist die Regel eine Absichtserklärung.

## 12. Umgang mit dem Rechtsstand

Der Kern des Betriebsrisikos aus Abschnitt 1.

### 12.1 Jede Prüfung trägt ihren Rechtsstand

Bereits in SPEC 6.4 festgelegt und hier bestätigt: Jedes `EligibilityResult` trägt `rechtsstandVersion`. Gespeicherte Prüfungen bleiben mit ihrem Stand erhalten.

### 12.2 Die Anwendung kennt ihr Verfallsdatum

Jedes Konstanten-Set bekommt zusätzlich ein `gueltigBis`:

```ts
export const set202601: Konstanten = {
  version: '2026-01',
  gueltigVon: new Date('2026-01-01'),
  gueltigBis: new Date('2026-12-31'),   // ← neu
  …
};
```

Liegt der Prüfungsstichtag hinter dem `gueltigBis` des neuesten verfügbaren Sets, liefert die API `rechtsstandAktuell: false`, und die Oberfläche zeigt einen deutlichen Hinweis: _„Diese Berechnung beruht auf dem Rechtsstand 2026. Seither können sich Regelsätze und Freibeträge geändert haben — bitte prüfe die Werte beim Amt."_

Das ist ein technisches Sicherheitsnetz gegen ein organisatorisches Versäumnis. Wird die jährliche Pflege einmal vergessen — und bei sehr kleinen Teams passiert das —, rechnet die App nicht still mit veralteten Zahlen weiter, sondern sagt es. Für eine Anwendung, die Menschen als Entscheidungsgrundlage dient, ist das der Unterschied zwischen einem verpassten Wartungstermin und falschen Auskünften.

### 12.3 Der Pflegeprozess

| Wann                       | Was                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Jährlich im November       | Prüfen, welche Werte sich zum 1. Januar ändern. Neues Konstanten-Set anlegen, nicht das bestehende ändern |
| Bei angekündigten Reformen | Set mit dem Inkrafttretensdatum vorbereiten (wie bei der Unterhaltsvorschuss-Altersgrenze 2027)           |
| Bei jedem neuen Set        | Testvektoren gegen amtliche Rechner gegenrechnen, bevor es scharf geht                                    |
| Automatisch                | Ein CI-Lauf schlägt Alarm, wenn `gueltigBis` des neuesten Sets weniger als 60 Tage in der Zukunft liegt   |

Der letzte Punkt macht aus einer Kalendererinnerung eine Build-Warnung.

## 13. Deployment und Betrieb

### 13.1 Umgebungen

Zwei: **Produktion** und **Staging**. Keine dritte. Staging hat eine eigene Datenbank mit ausschließlich synthetischen Daten — **keine Kopie der Produktionsdaten**, auch nicht anonymisiert. Für Testdaten reicht ein Generator; ein Produktionsabzug auf einer Staging-Umgebung ist eine der häufigsten realen DSGVO-Verletzungen.

### 13.2 Hosting

Der offene Punkt aus SPEC 11, entschieden nach der Regel aus 10.5:

| Teil      | Wahl                                          | Begründung                                                                            |
| --------- | --------------------------------------------- | ------------------------------------------------------------------------------------- |
| Frontend  | Netlify oder Vercel, statisches Build         | Enthält keine personenbezogenen Daten. Ein CDN ist hier unkritisch                    |
| Backend   | **Render, Region Frankfurt**                  | EU-Rechenzentrum, AVV verfügbar, verwaltete Cronjobs für 10.4, überschaubarer Betrieb |
| Datenbank | **MongoDB Atlas, `eu-central-1` (Frankfurt)** | AVV verfügbar, automatische Backups, TTL-Indizes                                      |
| E-Mail    | Anbieter mit EU-Verarbeitung und AVV          | nur transaktional (Verifizierung, Reset, Löschankündigung)                            |

**Zum Atlas-Tarif**: Der kostenlose M0-Tarif hat keine automatischen Backups und keine Netzwerkisolation. Für ein Produkt mit echten personenbezogenen Daten ist das nicht ausreichend — es braucht mindestens einen Tarif mit Backups und IP-Zugriffsliste. Das ist eine laufende Kostenposition, die vor dem Start bekannt sein sollte.

**Vorlaeufiger Betrieb auf dem Heimserver (ab 2026-12-24)**: bis zum Livegang laeuft die App nur im eigenen Tailnet, nicht oeffentlich. Ein Image (`Dockerfile`), gebaut von `.github/workflows/build.yml` nach gruener CI auf `main`, gepullt per `compose.yaml`. Die API liefert das gebaute Frontend selbst aus (`CLIENT_DIR`), damit ist alles eine Origin. Ein Tailscale-Sidecar macht die App zu einer eigenen Maschine im Tailnet (`eligibilitycheck.<tailnet>.ts.net`) und reicht sie per HTTPS weiter (`tailscale/serve.json`, kein Funnel); er meldet sich einmalig mit dem Auth-Key aus `tailscale.env` an. `127.0.0.1:8020` dient nur Pruefungen auf dem Server. Konten laufen testweise gegen Atlas: Datenbank und Schluessel stehen in `accounts.env`, ohne die Datei laeuft nur die anonyme Pruefung. Weil noch kein E-Mail-Anbieter feststeht (15), steht dort auch `NODE_ENV=development` — Mails mit Adresse und Link landen dann im Container-Log. Das ist nur fuer eigene Testkonten vertretbar und muss vor dem Livegang raus. `trust proxy` ist nicht gesetzt: Alle Anfragen kommen ueber denselben Proxy, die Rate-Limits zaehlen die eigenen Geraete also zusammen. Vor einem oeffentlichen Betrieb passend setzen (15).

### 13.3 Eine Instanz, bewusst

Das Rate-Limiting (5.4) und die Cronjob-Ausführung (10.4) gehen von einer Backend-Instanz aus. Das ist für den erwarteten Umfang angemessen und spart einen gemeinsamen Zustandsspeicher. Wird auf mehrere Instanzen skaliert, sind **beide** Stellen anzupassen — der Kommentar im Code sagt das an Ort und Stelle.

### 13.4 CI

Bei jedem Push: Typprüfung über alle Pakete, Lint (inklusive der Reinheitsregel aus 3.2), Tests, Build. Zusätzlich der Rechtsstands-Check aus 12.3. Deploy auf Produktion nur vom Hauptzweig und nur bei grünem Lauf.

## 14. Teststrategie

Nach Wirkung gewichtet, nicht nach Pyramidendogma:

| Ebene                            | Umfang                                                                                                                                                    | Warum                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Rule-Module und Orchestrator** | dicht, inklusive der Pflichtfälle aus [orchestrator.md](orchestrator.md) Abschnitt 8 und der Testvektoren aus [wohngeld.md](module-specs/wohngeld.md) 6.1 | Hier kostet ein Fehler Geld. Reine Funktionen, schnell zu testen               |
| **Referenzdaten**                | Konsistenzprüfungen als Test: Anlage-1-Wert plus Komponenten ergibt den Höchstbetrag; Override-Liste gültig; keine Schlüsselkollisionen                   | Fängt Datenfehler beim Einspielen statt in Produktion                          |
| **API-Verträge**                 | je Endpunkt ein Happy-Path und die Fehlerfälle; dazu der Logging-Test aus 11.2                                                                            | Sichert die Grenze, an der Client und Server sich treffen                      |
| **Frontend**                     | Wizard-Fluss und Report-Darstellung je Status (SPEC 6.5.3); keine Snapshot-Tests                                                                          | Snapshots brechen bei jeder Designänderung und fangen keine Fehler             |
| **End-to-End**                   | ein Pfad: Wizard vollständig ausfüllen → Report → Konto anlegen → speichern → wieder öffnen                                                               | Beweist, dass die Teile zusammenpassen. Mehr E2E lohnt den Pflegeaufwand nicht |

**Was zusätzlich Pflicht ist**: Ein Regressionstest für jeden gefundenen Rechenfehler. Die bisherigen Korrekturen (Wohngeld-Höchstbeträge, Schonvermögen SGB XII, KiZ-Anrechnungssatz, Weingarten-Namensnormalisierung, Hüde/Hude) sind je ein Testfall — sie waren alle nicht offensichtlich und würden bei einer Umstrukturierung sonst unbemerkt zurückkehren.

**Konten testen gegen eine echte MongoDB**, weil es um Eindeutigkeit und gleichzeitige Zugriffe geht: in der CI als Dienst, lokal mit `MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm test`. Ohne die Variable werden diese Tests lokal übersprungen, in der CI nie.

**Der End-to-End-Pfad** steht in `e2e/konto.spec.ts` (Playwright, im installierten Chrome, Telefonbreite). Er läuft gegen die gebaute App, startet die API selbst und liest ihre Mails aus der Ausgabe: `npm run build && MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm run test:e2e`. Er deckt auch zwei Tabs mit abgelaufenem Zugang, das zweite Gerät, den Passwort-Reset und das Löschen des Kontos ab.

## 15. Offene Punkte dieses Dokuments

- [ ] **Datenschutz-Folgenabschätzung** (Art. 35 DSGVO) vor dem Start der Konten prüfen: gespeicherte Gesundheits- und Finanzdaten sind ein naheliegender Anlass. Ohne Konten speichert die App nichts davon
- [ ] **E-Mail-Anbieter** mit EU-Verarbeitung und AVV auswählen — Voraussetzung für Bestätigung und Reset. Bis dahin landen Mails in der Entwicklung im Terminal, und in Produktion startet die API mit Konten nicht
- [ ] **Cronjob für den Löschlauf** (10.4) beim Ausrollen einrichten, mit Benachrichtigung bei Fehlschlag
- [ ] **`trust proxy`** beim Ausrollen passend zum Hoster setzen. Ohne das sehen alle Rate-Limits (5.4) nur die IP des Proxys und zählen alle Nutzer zusammen
- [ ] **Impressum, Datenschutzerklärung, Nutzungsbedingungen** — vor dem Livegang zwingend. Die Datenschutzerklärung muss die Server-Berechnung (6.2), die Backup-Frist (10.4) und alle Auftragsverarbeiter (10.5) benennen
- [x] **Barrierefreiheit**: Zielniveau **WCAG 2.1 AA, verbindlich** — umgesetzt im Design System ([design-system.md](design-system.md)), Kontraste nachgerechnet und im Token-Kommentar belegt
- [x] **Betreiberfrage** — **entschieden**: Betrieb als **Privatperson**. Konsequenzen, die daraus folgen und vor dem Livegang erledigt sein müssen:
  - Das Impressum nach § 5 DDG nennt Name und **ladungsfähige Anschrift** — die ist damit öffentlich einsehbar. Ein Postfach genügt nicht. Wer das vermeiden will, braucht eine Gewerbeadresse oder einen Ladungsbevollmächtigten
  - Die Auftragsverarbeitungsverträge (10.5) werden auf diesen Namen geschlossen
  - Die Haftung liegt persönlich und unbeschränkt. Der Disclaimer aus SPEC.md 6.5.5 begrenzt sie nicht rechtlich, sondern beschreibt nur den Charakter der Auskunft
  - Bei nennenswerter Nutzung oder Kooperationen ist der Wechsel in eine haftungsbeschränkte Form zu prüfen — später möglich, verlangt dann aber neue AVV
- [ ] **Domain** festlegen. Frontend und API müssen dieselbe registrierbare Domain teilen (`app.` und `api.`), sonst greift `SameSite=Lax` nicht (Abschnitt 9)
- [ ] Kostenrahmen für Atlas-Tarif, Backend-Hosting und E-Mail-Versand beziffern
- [x] **Fehler-Tracking** — **entschieden: ja**, mit strenger Redaction. Ohne erfährt man von Frontend-Fehlern faktisch nie: Wer unter Druck eine Auskunft sucht und einen Fehler sieht, meldet ihn nicht, sondern geht weg. Bedingungen, alle verbindlich:
  - Anbieter mit **EU-Verarbeitung und AVV** (10.5)
  - Die Redaction aus 11.2 greift **vor** dem Versand, nicht im Anbieter-Dashboard: `request.body` und `error.input` werden am Client wie am Server entfernt
  - **Keine Session-Aufzeichnung**, kein Replay, keine automatischen Screenshots — auf einem Wizard mit Einkommensdaten wäre das ein Datenleck mit Aufnahmefunktion
  - Keine IP-Adressen speichern
  - Der Test aus 11.2 deckt den Tracking-Pfad mit ab: ein vollständiger Haushalt durch die API, kein sensibler Wert in der abgehenden Nutzlast
- [ ] Backup-Wiederherstellung einmal proben, bevor es ernst wird
