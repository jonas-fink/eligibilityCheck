# EligibilityCheck — Projektübersicht

**Diese Datei ist der Einstiegspunkt.** Wer neu ins Projekt kommt — Mensch oder Assistent — liest sie zuerst und findet von hier aus alles Weitere.

Stand: 2026-12-17 · Phase: **Alle acht Module rechnen; Ausbau v0.19 läuft (A1 fertig, Plan in Abschnitt 8); vor dem Livegang: offene Punkte in Abschnitt 7**

---

## 1. Worum es geht

Eine Webanwendung, mit der Privatpersonen in Deutschland ohne Beratungsstelle prüfen können, ob sich ein Antrag auf eine staatliche Leistung lohnt — und mit welcher Größenordnung sie rechnen können. Acht Hilfesysteme im MVP: Grundsicherung SGB XII, Neue Grundsicherung (SGB II), Wohngeld, Kinderzuschlag, BAföG, Elterngeld, Unterhaltsvorschuss, Wohnberechtigungsschein.

**Das ist ein Produkt für echte Nutzer in echten Notlagen, kein Portfolio-Projekt.** Daraus folgt alles Weitere: DSGVO ist Voraussetzung des Livegangs statt Qualitätsmerkmal, Betriebsfähigkeit über Jahre schlägt Eleganz, und ein stilles Falschrechnen ist schlimmer als ein ehrliches „das können wir nicht prüfen".

Details: [SPEC.md](SPEC.md) Abschnitte 1–4.

---

## 2. Wo was steht

Fachliche und architektonische Wahrheit steht **ausschließlich** in `SPEC.md` und `docs/`. `PROJEKT.md` und `SESSIONS.md` verweisen dorthin und duplizieren nichts. Wo sie sich widersprechen, gilt `docs/`.

| Dokument                                       | Inhalt                                                                                                        | Wird geändert, wenn …                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [SPEC.md](SPEC.md)                             | Produktwahrheit: Scope, Nutzerfluss, Fachlogik, Datenmodell, Validierung, Stack-Übersicht                     | sich Umfang oder fachliches Verhalten ändert                  |
| [docs/architektur.md](docs/architektur.md)     | Systemarchitektur: Paketschnitt, Schichtung, API, Auth, Verschlüsselung, Aufbewahrung, Hosting, Teststrategie | eine strukturelle oder betriebliche Entscheidung fällt        |
| [docs/orchestrator.md](docs/orchestrator.md)   | Vorrangregeln, Vermeidungsprüfung, wechselseitige Anrechnung zwischen den Systemen                            | sich das Zusammenspiel der Module ändert                      |
| [docs/module-specs/](docs/module-specs/)       | Je Hilfesystem eine Sub-Spec mit Rechenweg, Konstanten und Testvektoren                                       | ein Rechtsstand, eine Formel oder ein Grenzwert sich ändert   |
| [docs/design-system.md](docs/design-system.md) | Tokens, Komponenten, Kontraste (WCAG 2.1 AA verbindlich)                                                      | sich Gestaltung oder Barrierefreiheit ändert                  |
| [docs/konventionen.md](docs/konventionen.md)   | Code-Stil, Benennung, Commit-Format, Definition of Done                                                       | eine Regel fürs Schreiben von Code fällt                      |
| [data/README.md](data/README.md)               | Herkunft, Aufbereitung und Prüfung der Referenzdaten                                                          | Referenzdaten neu eingespielt werden                          |
| [data/LIZENZ.md](data/LIZENZ.md)               | Lizenzen der Datensätze und die Pflicht-Namensnennung                                                         | eine Datenquelle hinzukommt, ersetzt oder neu abgeleitet wird |
| [README.md](README.md)                         | öffentliche Startseite des Repositorys                                                                        | sich Zweck, Stack oder Lizenz ändert                          |
| [LICENSE](LICENSE)                             | MIT-Lizenz für den Quellcode                                                                                  | —                                                             |
| [SESSIONS.md](SESSIONS.md)                     | Kurzlog: was zuletzt passiert ist, was als Nächstes ansteht                                                   | am Ende jeder Arbeitssession                                  |
| PROJEKT.md (diese Datei)                       | Wegweiser, Repo-Karte, Stand, Arbeitsweise                                                                    | sich Struktur, Werkzeugkette oder Phase ändert                |

---

## 3. Repo-Karte

```
EligibilityCheck/
├── PROJEKT.md            ← du bist hier
├── SESSIONS.md           Kurzlog
├── SPEC.md               Produktwahrheit
├── docs/                 Architektur, Orchestrator, Modul-Specs, Design System, Konventionen
├── data/                 Referenzdaten + Aufbereitungsskripte
├── apps/
│   ├── web/              React + Vite + Tailwind v4
│   └── api/              Express 5 + TypeScript
└── packages/
    ├── shared/           Zod-Schemata, einmal definiert für Client, API und Mongoose
    └── eligibility/      gesamte Fachlogik, framework-frei
```

Warum dieser Schnitt trägt und welche Regeln dabei gelten (insbesondere: `packages/eligibility` kennt weder Express noch Mongoose noch das Dateisystem): [docs/architektur.md](docs/architektur.md) Abschnitte 3 und 4.

---

## 4. Leitlinien

Vier Sätze, an denen jede Detailentscheidung gemessen wird:

1. **Wenige bewegliche Teile.** Kein Redis, kein Broker, keine Microservices. Was mit einer Datenbank und einem Prozess geht, wird so gebaut — die Wartung liegt bei einer Person.
2. **Datensparsamkeit als Architektur, nicht als Vorsatz.** Die anonyme Prüfung _kann_ nichts speichern, weil kein Pfad dorthin existiert.
3. **Die Anwendung kennt ihr Verfallsdatum.** Veraltete Rechtsstände werden sichtbar, statt still weitergerechnet.
4. **Lieber ehrlich unvollständig als still falsch.** Wo die Datenlage nicht reicht, liefert ein Modul `nicht_pruefbar` — kein geratener Betrag.

---

## 5. Werkzeugkette

|                 |                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| Laufzeit        | Node 22 LTS, ESM durchgängig                                                                             |
| Paketverwaltung | npm workspaces, ein `package-lock.json`                                                                  |
| Frontend        | React + Vite, TypeScript, Tailwind v4 (CSS-first), React Router v7, Context + `useReducer`, Zod, i18next |
| API             | Express 5, `tsx` in der Entwicklung, `tsc` für den Build                                                 |
| Fachlogik       | framework-frei; `decimal.js` nur, wo eine Norm Dezimal-Arithmetik vorschreibt (Wohngeld Anlage 3)        |
| Datenzugriff    | MongoDB + Mongoose; Entwicklung gegen einen zweiten Atlas-Cluster (Free, `eu-central-1`)                 |
| Tests           | Vitest überall, React Testing Library fürs Frontend                                                      |
| Qualität        | TypeScript `strict`, ESLint (inkl. Reinheitsregel für `packages/eligibility`), Prettier                  |
| CI              | GitHub Actions: Typprüfung, Lint, Tests, Build, Rechtsstands-Check                                       |
| Git             | GitHub **öffentlich**, `main` geschützt, kurzlebige Feature-Branches, PR mit grüner CI als Gate          |

Begründungen und verworfene Alternativen: [docs/konventionen.md](docs/konventionen.md).

### Lokal starten

```bash
npm install                 # einmalig, im Repo-Wurzelverzeichnis
cp .env.example .env        # dann Werte eintragen, siehe Kommentare in der Datei
npm run dev                 # startet apps/web und apps/api parallel
npm test                    # Vitest über alle Pakete
npm run typecheck           # tsc über alle Pakete
npm run lint                # inkl. Reinheitsregel für packages/eligibility
```

Die API lauscht auf Port 8000, das Frontend auf 5174 und leitet `/api` dorthin weiter. Ist 8000 belegt, setzt `VITE_API_ZIEL` das Ziel des Entwicklungs-Proxys um.

`.env` gehört **nie** in einen Commit — auch nicht in einen, der später zurückgenommen wird. Die Datei `.env.example` dokumentiert jede Variable ohne Wert. Ohne gesetzten Verschlüsselungsschlüssel startet die API bewusst nicht.

---

## 6. So läuft eine Arbeitssession

**Zu Beginn**: diese Datei, dann die letzten zwei Einträge in [SESSIONS.md](SESSIONS.md), dann das Fachdokument zum anstehenden Thema. Nicht alles auf einmal — `SPEC.md` allein hat über 50 KB.

**Während**: in Abschnitten arbeiten — ein abgeschlossener Schritt, dann Pause zum Ansehen. Bei Rule-Modulen zuerst die Testvektoren aus der Modul-Spec als Test, dann die Berechnung. Jede Bibliotheks- oder Musterwahl wird begründet, nicht nur eingebaut.

**Am Ende**: Eintrag in `SESSIONS.md`. Ist dabei eine Entscheidung gefallen, wird sie im zuständigen Dokument aus Abschnitt 2 nachgezogen — nicht im Sessionlog geparkt. Hat sich die Phase oder die Werkzeugkette geändert, wird diese Datei aktualisiert.

---

## 7. Stand und nächster Schritt

**Fertig**: Spec in v0.18, alle acht Modul-Specs, Orchestrator-Regeln, Systemarchitektur, Design System, Wohngeld-Referenzdaten vollständig (10.712 Gemeinden, 100 % Abdeckung, stichprobengeprüft).

**Fertig (Modul 1)**: Monorepo mit den vier Paketen, geteilte Zod-Schemata, ESLint mit der Reinheitsregel, CI, und der Durchstich — Wizard → `POST /api/v1/pruefung` → Report.

**Fertig (Modul 2)**: Wohngeld rechnet. Referenzdaten-Artefakte (10.712 Gemeinden, 8.159 PLZ) und ihre CI-Prüfung, Anlage 1, 2 und 3, Einkommensermittlung nach §§ 13–18 WoGG, Lastenzuschuss, Bagatellgrenze. Die acht Testvektoren aus [docs/module-specs/wohngeld.md](docs/module-specs/wohngeld.md) 6.1 und die externe Beispielrechnung laufen als Test. Die Gemeinde-Rückfrage erscheint nur bei den 255 Postleitzahlen, bei denen die Mietstufe uneindeutig ist.

**Fertig (Modul 3, 2026-12-14)**: Die Neue Grundsicherung rechnet; der Orchestrator wendet Vorrang (§ 7 WoGG), Vermeidungsprüfung (§ 6a BKGG) und `vorrangUnklar` an. Wohngeld ergänzt um Vermögensgrenze ab 2027, Arbeitnehmer- und Renten-Pauschbetrag, Gewinn bei Selbständigen. Konstanten-Set `2027-01` mit Vorbehalten. Frontend: Haushaltsmitglieder, Feldvalidierung, Auswahlschritt mit „Kommt bald“, Druckansicht, Ladezustand, Fehlerseiten, Design-System v2 (dunkel, Pink, Bewegung) mit hellem Design als Option. Details: [SESSIONS.md](SESSIONS.md), Einträge vom 2026-12-14.

**Fertig (Module 4 und 5, 2026-12-15)**: Kinderzuschlag (§ 6a BKGG, Wohnkostenanteil nach 12. EMB, Abs. 6, Vermögen nach Abs. 3 S. 5, Abs. 1a mit Wahlrecht im Orchestrator) und Unterhaltsvorschuss (UhVorschG je Kind, § 1 Abs. 1a mit zweitem Orchestrator-Lauf). Erste Anrechnungsregeln: UVG als Einkommen des Kindes bei Wohngeld, KiZ und NG. NG ergänzt um 30-€-Pauschale, Kindergeld-Überschuss beim Elternteil, Kind mit bedarfsdeckendem Einkommen außerhalb der BG. Wohngeld zählt Kindesunterhalt; gezahlter Unterhalt mindert in allen drei Modulen. Wizard: NG-Fragen, Kindesunterhalt, neue Partnerschaft, gezahlter Unterhalt. 367 Tests. Recherchen: [kinderzuschlag-recherche-2026-12.md](docs/module-specs/kinderzuschlag-recherche-2026-12.md), [unterhaltsvorschuss-recherche-2026-12.md](docs/module-specs/unterhaltsvorschuss-recherche-2026-12.md), [offene-rechtsfragen-recherche-2026-12.md](docs/module-specs/offene-rechtsfragen-recherche-2026-12.md). Details: [SESSIONS.md](SESSIONS.md), Einträge vom 2026-12-15.

**Fertig (Module 6 und 7, 2026-12-15)**: Grundsicherung SGB XII (`1be2d09`: je Person, Freibeträge §§ 82, 82a, gemischte Paare, Wohngeld-Ausschluss nur für Empfänger und Partner) und WBS (`60b65e7`: eine Tabelle für alle Länder in `constants/wbs-laender.ts`; TH, ST, MV nur Untergrenze, SL `nicht_pruefbar`). Korrekturen: Studierende bekommen bei Wohngeld, NG und Grundsicherung „vielleicht“ statt „ja“ (`5cc1aa3`), Wohngeld zählt Sonderzahlungen (`74915c3`). 482 Tests.

**Fertig (Modul 8, 2026-12-15)**: BAföG mit eigenem Wizard-Schritt (`d2d266e`) und Anrechnung bei Wohngeld, NG, KiZ, SGB XII samt Ausschluss „dem Grunde nach“ (`54ea588`). 536 Tests.

**Fertig (Ausbau A1, 2026-12-17)**: Antragswege auf jeder Ergebniskarte, bundesweit und Elterngeld je Land, wöchentlicher Link-Check (`a4bd14b`, `11ead9e`). Plan und Entscheidungen zum weiteren Ausbau: Abschnitt 8, SPEC v0.19. 616 Tests.

**Fertig (Modul 9, 2026-12-15)**: Elterngeld mit eigenem Wizard-Schritt (`d37ab19`) und Anrechnung mit den Freibeträgen nach § 10 BEEG bei Wohngeld, NG, KiZ (`fe2b202`) sowie SGB XII, UVG, BAföG (`7368778`). Damit rechnen alle acht Leistungen. 596 Tests.

**Als Nächstes**:

1. **Vorbehalte 2027**: Prüftermine 02.01., 04.01., 08.01., 11.01., 15.01.2027 (Details unter „Termine“) — an jedem wird die CI rot
2. **Ausbau v0.19** nach dem Plan in Abschnitt 8 — A bis D fertig, als Nächstes E (Konten)
3. **Vor dem Livegang klären**: Elterngeld-Spannen mit dem amtlichen Rechner (familienportal.de) vergleichen; zählt Elterngeld beim KiZ-Mindesteinkommen voll (DA-KiZ C.1 Abs. 2) oder gilt § 10 Abs. 5 BEEG? Bei einer Beratungsstelle nachfragen

**Offene Punkte (bewusst liegen gelassen)**:

- WBS: Regeln für HH, NI und RP stammen teils von nichtamtlichen Spiegeln — vor dem Livegang in den Landesportalen gegenlesen; SL-Werte und MV-Verordnung vom Juli 2026 fehlen
- Grundsicherung: nur ein Einkommen je Person im Wizard (Rente plus Lohn nicht trennbar); `min()`-Regel beim verdienenden SGB-II-Partner ist eigene Auslegung
- Studium: Ohne BAföG-Antworten enthält der Betrag für gemischte Haushalte die studierende Person noch (Text sagt es)
- Elterngeld: ein Elternteil und ein Kind je Prüfung, erst nach der Geburt; Selbstständige, anderer Lohnersatz und Geburten ab 01.11.2027 nicht prüfbar; Spannen (±30/±70 €) sind eigene Rechnung, noch nicht mit dem amtlichen Rechner verglichen; im 18. Lebensmonat „vielleicht“, anders als die Recherche (§ 7 Abs. 1 BEEG). Zählt bei allen Leistungen außer WBS als Einkommen (`fe2b202`, `7368778`, 596 Tests); beim BAföG für einen Monat mit Elterngeld gerechnet, nicht auf den Bewilligungszeitraum verteilt (§ 22 BAföG)
- BAföG: eine Person je Prüfung; schon als Einkommen eingetragenes BAföG ist nicht erkennbar (nur Hinweis); WBS zählt BAföG nicht; § 27 SGB II nur als Text; Einkommen Studierender bei den anderen im Haushalt nach eigener Auslegung (nur über dem eigenen Bedarf)
- Wizard: Bei Postleitzahlen mit mehreren Gemeinden füllt die Gemeinde-Auswahl den Wohnort nicht aus
- KiZ: erhöhter Freibetrag § 11b Abs. 2b SGB II für Schüler·innen und Azubis fehlt (KiZ fällt dort zu niedrig aus, der Report sagt es)
- UVG: ist der Zugang nur eines Kindes unklar, steht der Status trotzdem auf „ja“; Reformentwurf vom 18.11.2026 (Änderungen ab 2029) beobachten
- Gezahlter Unterhalt: nur eine Zahlung je Erwachsenem (`ponytail:` in `packages/shared/src/haushalt.ts`, Ausbau zur Liste); § 18 WoGG für 2027 gegen die verkündete Fassung prüfen
- Abs.-1a-Reihenfolge der zwei Orchestrator-Läufe ist eigene Auslegung; ob die Familienkasse beantragten, noch nicht bewilligten UVG im 100-€-Test zählt, ist ungeklärt
- DA-KiZ nach dem 01.07.2026 noch nicht erschienen — bei Erscheinen die KiZ-Recherche gegenlesen

**Termine, die nicht bei uns liegen** (alle Vorbehalte stehen mit Prüfanleitung in `packages/eligibility/src/constants/2027-01.ts`):

- **19.12.2026 geprüft** (Bundesrat 18.12., Quellen BR-Drs. 675/26(B), 688/26, 738/26(B), 507/26): erledigt sind Elterngeld-Stichtag (bleibt 01.11.2027) und BKGG-Artikel (im Haushaltsbegleitgesetz gestrichen, KiZ bleibt). Noch nichts davon im BGBl. Neue Prüfdaten:
  - **08.01.2027**: Haushaltsbegleitgesetz 2027 verkündet? (§ 134 SGB XII n.F. schreibt die Regelbedarfe vom 31.12.2026 bis 30.06.2028 fort — Werte stimmen); Wohngeld-Vereinfachungsgesetz verkündet? (15 € im Text bestätigt); Mietenstufen 2027 vom BMWSB (bisher nur als PDF-Anlage in BR-Drs. 738/26)
  - **15.01.2027**: Einkommensteuerreformgesetz 2027 — weder im Bundestag beschlossen noch im Bundesrat; bis dahin Kindergeld 259 €, Pauschbetrag 1.230 €. Bei Verkündung: 267 € / 1.430 € (verschiebt UVG 2027 und KiZ mit)
- **18.01.2027**: 30. BAföGÄndG verkündet? (Bundestag 14.01.) — ändert BAföG **und** BAB ab 01.04./01.08.2027 ([bab.md](docs/module-specs/bab.md) 10)
- **01.04.2027**: Rundfunkbeitrag 2027 bestätigen (Folgeleistungen nennen bis dahin keinen Betrag)
- **Ab 02.01.2027 ist die CI rot**, bis der KiZ-Höchstbetrag 2027 bekanntgemacht ist (297 € gesetzliches Minimum, rechnerisch 297 oder 304 € je nach Kindergeld)

**Was vor dem Livegang zwingend offen ist**: Impressum, Datenschutzerklärung, Nutzungsbedingungen, Domain, Kostenrahmen, eine geprobte Backup-Wiederherstellung. Die vollständige Liste steht in [docs/architektur.md](docs/architektur.md) Abschnitt 15 — sie ist dort geführt, nicht hier.

---

## 8. Umsetzungsplan Ausbau v0.19

Aufgenommen am 2026-12-17. Fachliches und Technisches steht in [SPEC.md](SPEC.md) und `docs/`, hier nur Reihenfolge, Umfang und Abnahme. Jeder Schritt ist einzeln auslieferbar.

**Dazwischen**: Vorbehalte 2027 zu ihren Prüfterminen (Abschnitt 7).

| Schritt | Inhalt                                  | Beschrieben in                                                                                                   | Hängt ab von                                                  |
| ------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **A**   | Antragswege auf der Ergebniskarte       | SPEC 6.5.6                                                                                                       | —                                                             |
| **B**   | Folgeleistungen                         | SPEC 6.5.7, 3.1                                                                                                  | A (Links)                                                     |
| **C**   | Berufsausbildungsbeihilfe               | SPEC 3.1                                                                                                         | Recherche; Stand der 30. BAföG-Novelle                        |
| **D**   | Kartenbrett                             | SPEC 5.3, [design-system.md](docs/design-system.md) 7.1                                                          | besser nach C, dann steht die Zahl der Karten                 |
| **E**   | Konten und Speichern                    | SPEC 7, [architektur.md](docs/architektur.md) 9, 10.2                                                            | E-Mail-Anbieter, Datenschutztexte |

**Warum Konten zuletzt** (entschieden 2026-12-17): Ohne Konten speichert die App nichts Persönliches und kann früher live gehen. Mit Konten kommen Gesundheitsdaten in der Datenbank, AV-Verträge, E-Mail-Versand, Backups und Löschläufe dazu. A bis C nützen außerdem allen, auch ohne Anmeldung. Für örtliche Links braucht es kein Konto, der Ort steht schon im Wizard (geprüft 2026-12-17, SPEC 6.5.6).

### A — Antragswege

**A1 — bundesweit** (BAföG, Kinderzuschlag, Neue Grundsicherung, Elterngeld je Land) — **fertig 2026-12-17, `a4bd14b`**:

1. Fünf fehlende Elterngeld-Adressen recherchieren
2. Tabelle `apps/web/src/antragswege.ts`: System → bundesweit oder je Bundesland → Art, Titel, URL
3. Links in `ErgebnisKarte.tsx`, auch bei `nicht_pruefbar`; ausgeschriebene Adresse in der Druckansicht
4. Ein Skript prüft wöchentlich per GitHub Action, ob alle Adressen erreichbar sind — getrennt von der normalen CI, damit eine Störung beim Amt keinen Push blockiert

**A2 — örtlich** (Wohngeld, WBS, Unterhaltsvorschuss, Grundsicherung), [architektur.md](docs/architektur.md) 8.4:

1. PVOG-Kennungen je Leistung und Land klären, Abdeckung über eine Stichprobe von Gemeinden aus allen 16 Ländern messen. **Liegt sie deutlich unter der Hälfte, erst neu entscheiden** — **fertig 2026-12-19**: 86–98 % je Leistung, WBS am schwächsten; Kennungen und Folgen für den Bau in [architektur.md](docs/architektur.md) 8.4
2. Zuordnung AGS → ARS als Artefakt mit CI-Prüfung — **fertig 2026-12-19**: `data/artefakte/ags-ars.json` aus der Destatis-Codeliste, 10.705 von 10.712 Gemeinden ([data/README.md](data/README.md))
3. Endpunkt `referenz/antragsweg` mit Zeitlimit, Zwischenspeicher und Rückfallweg — **fertig 2026-12-19** ([architektur.md](docs/architektur.md) 8.4)
4. Karte zeigt Online-Antrag, Stelle und Formulare; fragt nach der Gemeinde, wenn sie offen ist — **fertig 2026-12-19**, im Browser geprüft (Molfsee, Köln)

**Fertig, wenn**: jedes System in jedem Bundesland mindestens einen Weg hat (Test), die Karte ohne PVOG benutzbar bleibt (Test), nur `https`-Links erscheinen (Test) und `nein` und `nachrangig` keinen Antragslink zeigen (Test).

### B — Folgeleistungen

1. Normen, Beträge und Fristen prüfen — **fertig 2026-12-19**: [folgeleistungen.md](docs/module-specs/folgeleistungen.md) (Kernaussagen zu § 56 BAföG, § 6b BKGG, § 4 RBStV selbst nachgelesen)
2. Eine reine Funktion in `packages/eligibility`: Ergebnisse und Haushalt rein, Hinweise raus. Neues Feld `folgeleistungen` in der API-Antwort — **fertig 2026-12-19**
3. Block „Das kann noch dazukommen“ im Report und in der Druckansicht — **fertig 2026-12-19**, im Browser geprüft

**Fertig, wenn**: je Folgeleistung ein Test mit Auslöser und einer ohne besteht und kein Text einen Bezug behauptet, den wir nicht kennen.

### C — Berufsausbildungsbeihilfe

Ablauf wie bei den anderen Modulen: Recherche, Kernaussagen selbst prüfen, Umsetzung, Review, Browser.

1. `docs/module-specs/bab.md` mit Testvektoren — **fertig 2026-12-19** (§§ 60, 61, 67 SGB III, § 20 WoGG selbst nachgelesen, TV 2 nachgerechnet = BA-Merkblatt 148 €)
2. Modul `bab` und Wizard-Schritt. Elterneinkommen und Anrechnung aus `bafoeg.rules.ts` herausziehen und gemeinsam nutzen, nicht kopieren — **fertig 2026-12-19** (`rules/elterneinkommen.ts`)
3. Anrechnung und Ausschluss bei den anderen Leistungen; `bab` kommt in `SYSTEM_KEYS` und die Gruppe `ausbildungsfoerderung` — **fertig 2026-12-19**
4. BAföG-Antwort „betriebliche Ausbildung“ verweist auf die BAB-Karte statt auf einen Satz — **fertig 2026-12-19**, im Browser geprüft (TV 1 = 235 € über die echte API)

**Fertig, wenn**: die Testvektoren von Hand nachgerechnet sind und ein Azubi-Haushalt beim Wohngeld eine eindeutige Aussage bekommt, sobald die BAB-Fragen beantwortet sind.

### D — Kartenbrett

1. Entwurf im Browser mit den echten Karten, gemeinsam ansehen und abnehmen — **abgenommen 2026-12-20**, drei Spalten
2. `SystemAuswahl`/`SystemKarte` aus `Wizard.tsx` in eine eigene Komponente ziehen und umbauen — **fertig 2026-12-20** (`Kartenbrett.tsx`)
3. Illustrationen — **fertig 2026-12-20** (`SystemBild.tsx`)

**Fertig, wenn**: die bestehenden Auswahl-Tests unverändert bestehen, alles mit Tastatur und mit `prefers-reduced-motion` geht und die Kontrasttests grün sind.

### E — Konten

1. MongoDB-Anbindung, Umgebungsvariablen, Verschlüsselung mit Tests. Start ohne Schlüssel bricht ab — **fertig 2026-12-20** ([architektur.md](docs/architektur.md) 10.3), noch ohne Collections: gespeichert wird nichts
2. Registrierung, E-Mail-Bestätigung, Anmeldung, Rotation, Abmeldung, Passwort-Reset — **Backend fertig 2026-12-20**, die Oberfläche kommt mit Punkt 4, der echte Mailversand mit dem Anbieter
3. Haushalt speichern, öffnen, ändern, löschen; Konto löschen — **Backend fertig 2026-12-20** ([architektur.md](docs/architektur.md) 10.2)
4. Dialog im Report, Liste „Meine Prüfungen“, Einwilligung — **fertig 2026-12-20** (Entwurf freigegeben). Der End-to-End-Pfad läuft als Test in der CI (`e2e/konto.spec.ts`). Offen: der Einwilligungstext braucht eine rechtliche Prüfung
5. Löschlauf für inaktive Konten — **fertig 2026-12-20** ([architektur.md](docs/architektur.md) 10.4); der Cronjob selbst wird beim Ausrollen eingerichtet
6. Vor dem Freischalten: ~~Sicherheitsprüfung~~ (E1–E5 geprüft und Funde behoben 2026-12-20), Datenschutztexte, AV-Verträge, Folgenabschätzung, geprobte Wiederherstellung

**Fertig, wenn**: die Pflichttests aus architektur.md 9 bestehen und der End-to-End-Pfad aus architektur.md 14 läuft. Die anonyme Prüfung bleibt ohne Speicherpfad.
