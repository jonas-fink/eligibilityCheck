# Sessionlog-Archiv

Ältere Einträge aus [SESSIONS.md](../SESSIONS.md), unverändert, neueste zuoberst (Regel dort: ab zehn Einträgen wandern die ältesten hierher).

---

## 2026-12-14 — Modul 3: Neue Grundsicherung rechnet

**Gemacht** (mit zwei Subagenten: Recherche der Werte, Umsetzung): `buergergeld.rules.ts` mit 38 Tests, Orchestrator mit Vorrangtabelle, § 6a-Vermeidungsprüfung und `vorrangUnklar` (orchestrator.md 3–5), `betragSpanne` für grobe Module, `BERECHNETE_SYSTEME` um `buergergeld` erweitert. Konstanten in beiden Sets, alle mit Fundstelle. Im Browser: Alleinerziehende, 600 € brutto, Berlin → Wohngeld nachrangig, Neue Grundsicherung 1.240–1.690 € (von Hand nachgerechnet). 265 Tests grün.

**Entschieden / korrigiert gegenüber der Spec** (Recherche: Gesetzestext, BT-/BR-Drucksachen, Fachliche Weisungen BA):

- Vermögensfreibetrag § 12 Abs. 2 SGB II: ab 30/40/50 Jahren (Spec: ein Jahr zu spät); neue Fassung ohne Karenzzeit für beide Sets, § 65a Abs. 1 (Altfälle) nicht abgebildet
- Regelbedarfsstufen Kinder § 23 Nr. 1: Stufe 6 bis 5 J., Stufe 5 6–13, Stufe 4 14–17 (Spec um ein Jahr verschoben); Stufe 3 für volljährige Kinder unter 25 im Elternhaushalt
- Erwerbstätigenfreibetrag vom Brutto, vom Netto abgezogen — Spec-Annahme bestätigt (offener Punkt erledigt)
- Grenzbereich schließt nie aus: auch ein positiver Betrag, dessen Spanne bei 0 beginnt, gilt als Grenzbereich; `istAnspruchsberechtigt` verlangt `!imGrenzbereich` (orchestrator.md 3)
- Kindergeld im Set 2026-01 auf 259 € korrigiert (war Stand 2025); zwei Testvektoren von Hand neu gerechnet
- Regelbedarfe 2027 eingefroren (Haushaltsbegleitgesetz 2027, § 134 SGB XII n.F.) — Vorbehalt in 2027-01

**Gefunden und behoben**: Drei Orchestrator-Tests parsten den schon geparsten Haushalt erneut (Miete doppelt in Cent) und liefen nur dank Höchstbetrags-Deckel grün.

**Offen**: Wizard erhebt `kannMindestens3StundenTaeglichArbeiten`, `werdendeMutterIds` und `hatMinderjaehrigesKindImHaushalt` noch nicht (Defaults: ja / keine / nein). Nicht abgebildet: Kindergeld-Überhang als Elterneinkommen (BSG), Paare über Regelaltersgrenze (SGB II/XII gemischt), Kinder ab 25 als eigene Bedarfsgemeinschaft, § 11b Abs. 1 Nr. 7, Versicherungspauschale, § 11b Abs. 2b. Spec `buergergeld.md` hat keine Testvektoren — die Tests sind eigene, von Hand gerechnete Haushalte.

---

## 2026-12-14 — Report: Noch einmal versuchen

**Gemacht**: Fehlerzustand des Reports mit „Noch einmal versuchen“ — rechnet mit denselben Angaben erneut, ohne den Report zu verlassen. Nur bei Verbindungsabbruch, Serverfehler (5xx) und Ratenbegrenzung (429); bei abgelehnten Angaben (4xx) bleibt „Angaben ändern“ die Hauptaktion mit eigenem Text. Fehlertext mit `role="alert"`. Im Browser mit abgebrochener Verbindung geprüft. 213 Tests grün.

---

## 2026-12-14 — Fehlerseiten

**Gemacht**: `NichtGefunden` (Catch-all `*`) und `Fehlerseite` (`errorElement` der Wurzelroute) in `pages/Fehlerseiten.tsx`; `Layout` nimmt optional `children`, damit auch die Fehlerseite ihren Rahmen hat; `routen` exportiert für Tests. Test: unbekannte Adresse, Absturz, Fehlermeldung erscheint nie. Beide im Browser geprüft. 211 Tests grün.

---

## 2026-12-14 — Helles Design

**Gemacht**: Zweite Palette unter `:root[data-theme='light']` (Magenta `#c0157e` statt Pink), `DesignSchalter` in der Kopfzeile, Kopf-Skript in `index.html` gegen das Aufblitzen, `kontrast.test.ts` prüft beide Paletten (60 Paarungen). Druck aus beiden Designs schwarz auf weiß. 209 Tests grün.

**Entschieden**: Dunkel bleibt Standard, kein `prefers-color-scheme`; Wahl im `localStorage`, weil sie keine Angabe ist — [design-system.md](docs/design-system.md) 7.

---

## 2026-12-14 — Design-System v2: dunkel, Pink, Bewegung

**Gemacht**: Neue Palette in `index.css` (Aubergine `#16112a`, Orchideen-Pink `#ff5fc1`, Statusfarben für dunklen Grund, Fehler ins Orange gezogen), Bricolage Grotesque + Atkinson Hyperlegible, weichere Radien und Pillen-Schaltflächen, Bewegung (Eindrücken, Fortschritt füllt sich, Ergebniskarten steigen einmal auf), Druck über helle Token-Palette unter `@media print`. `kontrast.test.ts` rechnet 30 Paarungen aus den Tokens nach. Startseite mit großer Überschrift; „Kommt bald“-Karten gestrichelt und leiser als verfügbare. 178 Tests grün.

**Entschieden** — Haltung, Farbe, Schrift, Bewegung neu in [design-system.md](docs/design-system.md) 1–3, 6, 7:

- Zielgruppe jung (Studierende, Azubis, junge Familien): dunkel zuerst, ein kräftiger Akzent, Bewegung erlaubt — kehrt v1 („ruhig“, hell, unbewegt) um
- Pink statt Säuregrün oder Zinnober: beide kollidieren mit Status-Grün bzw. Fehler-Rot
- Kein helles Thema; Druck bleibt Schwarz auf Weiß

**Gefunden**: Der Testfilter `grep "Tests "` verschweigt Test-Dateien, die gar nicht laden — ab jetzt auch `Test Files` prüfen.

---

## 2026-12-14 — Ladezustand des Reports

**Gemacht**: Platzhalterkarten je ausgewählter Leistung statt einer einzelnen Textzeile, statisch nach [design-system.md](docs/design-system.md) 7. Test mit zurückgehaltener Antwort in `Report.test.tsx`; im Browser mit künstlich verzögerter API geprüft. 148 Tests grün.

---

## 2026-12-14 — Druckansicht des Reports

**Gemacht**: Druck-Stylesheet nach [design-system.md](docs/design-system.md) 8, Schaltfläche „Drucken oder als PDF speichern“ (`window.print()`), Druckzeile mit Erstellungsdatum, „Auch geprüft“ wird zum Drucken aufgeklappt. Utilities `nur-druck` und `nur-bildschirm`. `Report.test.tsx` neu. 147 Tests grün; Druckbild im Browser per Print-Emulation geprüft.

**Gefunden und behoben**: Ein erster Entwurf blendete `header` aus — und damit Name und Status jeder Ergebniskarte.

---

## 2026-12-14 — Auswahlschritt überarbeitet

**Gemacht**: Jede Leistung als Karte mit einem Satz, für wen sie gedacht ist (`systemBeschreibung` in `de.json`); ganze Karte antippbar, Name der Checkbox nur der Titel, Beschreibung per `aria-describedby`. Leistungen ohne Modul sind gesperrt und mit „Kommt bald“ markiert. `BERECHNETE_SYSTEME` in `packages/shared/src/system.ts`, ein Orchestrator-Test hält die Liste deckungsgleich mit den Modulen. 145 Tests grün.

**Gefunden und behoben**: Wer nur eine Leistung ohne Modul wählte (etwa BAföG), bekam einen leeren Report.

**Entschieden**: Die Auswahllogik aus [SPEC.md](SPEC.md) 5.1 bleibt (Auswahl steuert die Anzeige, nichts vorausgewählt). Kommt ein neues Modul dazu: in `BERECHNETE_SYSTEME` eintragen, sonst schlägt der Test an.

---

## 2026-12-14 — Selbständige: Gewinn statt Brutto

**Gemacht**: Bei „Selbstständig“ fragt der Einkommensschritt nach „Gewinn im Monat (vor Steuern)“ mit Hinweis (Einnahmen minus Betriebsausgaben, z. B. aus Steuererklärung/EÜR geteilt durch 12) und nach dem Rest nach Steuern und Versicherungen. Kein eigenes Betriebsausgaben-Feld. 143 Tests grün.

**Entschieden**:

- Gewinn direkt erfragen statt Ausgaben im Client abziehen — der Client rechnet nicht mit Beträgen ([konventionen.md](docs/konventionen.md) 4), und das Datenmodell braucht kein neues Feld
- Wohngeld rechnet für Selbständige, obwohl [buergergeld.md](docs/module-specs/buergergeld.md) für die Neue Grundsicherung `nicht_pruefbar` vorsieht: Wohngeld arbeitet mit dem Jahreseinkommen, dort trägt ein Gewinn-Schätzwert — [wohngeld.md](docs/module-specs/wohngeld.md) 8

---

## 2026-12-14 — Wohngeld: Renten-Pauschbetrag

**Gemacht**: `rentenPauschbetragJahrCent` (102 €, § 9a Satz 1 Nr. 1b/Nr. 3 EStG) in beiden Sets; `jahreseinkommenCent()` zieht ihn auf `arten.renteCent` ab, unabhängig vom Arbeitnehmer-Pauschbetrag (Rentner mit Minijob bekommt beide). Der Wizard legt bei „In Rente“ das Brutto auf `renteCent` statt auf die Erwerbstätigkeit — vorher kam nie eine Rente beim Modul an. Von Hand nachgerechnet: Rentner 1.200 €, Kiel → 254 € (vorher 251 €). 142 Tests grün.

**Offen**: Betriebsausgaben Selbständiger werden nicht erhoben.

---

## 2026-12-14 — Mietenstufen 2027: Erinnerung statt Teilkorrektur

**Gefunden**: Das Wohngeld-Vereinfachungsgesetz (BT-Drs. 21/9694, Art. 2 Nr. 2) ersetzt die gesamte Mietenstufen-Anlage der WoGV ab 01.01.2027 (Wohngeldstatistik 2023/2024, Gebietsstand 31.03.2025). Grober Abgleich mit `data/mietstufen-2023.json`: ~72 Kreise und ~450 Gemeinden mit anderer Stufe, überwiegend höher; Kreis Landsberg am Lech III → IV.

**Entschieden**: Keine Einzelkorrektur für Landsberg und kein Einspielen aus der Bundestags-Vorabfassung — auf die amtliche BMWSB-Liste nach Verkündung warten. Dritter Eintrag in `vorbehalte` von `2027-01`, der Build schlägt ab 19.12. an.

**Offen**: `data/` und `ReferenzdatenPort` haben keine Gültigkeit — es gibt je Gemeinde genau eine Mietstufe. Für 2027 braucht es einen zweiten Datensatz und eine Auswahl nach Rechtsstand.

---

## 2026-12-14 — Wohngeld: Arbeitnehmer-Pauschbetrag

**Gemacht**: `arbeitnehmerPauschbetragJahrCent` in beiden Sets (1.230 €), `jahreseinkommenCent()` in `wohngeld.rules.ts` nach § 14 WoGG i.V.m. § 9a EStG, vor den § 16-Abzügen. Zwei Erwartungswerte von Hand nachgerechnet und angepasst: Kiel 300 → 335 €, Köln 324 → 361 €. 137 Tests grün.

**Entschieden**:

- Der Pauschbetrag ist eine **Korrektur auch für 2026**: § 14 WoGG stellt schon heute auf Einkünfte nach § 2 EStG ab, also nach Werbungskosten. Das Modul hat das Einkommen von Arbeitnehmern bisher um 1.230 € im Jahr zu hoch angesetzt und Wohngeld zu niedrig gerechnet — [wohngeld.md](docs/module-specs/wohngeld.md) 4.5
- Feld im Set `2026-01` nachgetragen, obwohl Sets sonst nicht geändert werden — der Rechtsstand ist derselbe, nur die Rechnung war unvollständig
- Nichtselbständig = angestellt, Ausbildung oder `isEmployed`; Selbständige und Renten ohne Pauschbetrag (ponytail-Kommentar im Code)

**Offen**: 1.430 € ab 2027, falls das Einkommensteuerreformgesetz 2027 verkündet wird — im Vorbehalt von `2027-01` mit dem Kindergeld zusammengefasst. Der Kindeseinkommen-Freibetrag (§ 17 Nr. 4) rechnet mit dem Bruttolohn des Kindes — das ist richtig, das Gesetz sagt „Einnahmen“, nicht „Einkünfte“ (zunächst irrtümlich als offen notiert).

---

## 2026-12-14 — Wohngeld: Vermögensgrenze ab 2027

**Gemacht**: `wohngeld.vermoegensgrenze` (optional in `typen.ts`, gesetzt nur in `2027-01`), `vermoegensgrenzeCent()` und die Prüfung in `wohngeldModul.berechne` vor der Mietstufe. Tests: Grenze je Haushaltsgröße samt Deckel, Grenze selbst noch erlaubt, Ausschluss auch ohne Mietstufe, 2026 unverändert. 133 Tests grün.

**Entschieden**: Über der Grenze `nein`, nicht `vielleicht` — die Begründung nennt die Grenze und „in der Regel“, weil die Behörde abweichen kann. Ohne feste Grenze im Rechtsstand (2026) prüft das Modul nicht, statt eine Zahl aus der Verwaltungsvorschrift anzunehmen — [wohngeld.md](docs/module-specs/wohngeld.md) 8.

**Offen**: Hängt am selben Gesetz wie die Bagatellgrenze — der Vorbehalt in `2027-01` nennt beides.

---

## 2026-12-14 — Konstanten-Set 2027-01

**Gemacht**: `packages/eligibility/src/constants/2027-01.ts` nach BT-Drs. 21/9694 (Beschlussempfehlung vom 09.12.2026 zum Wohngeld-Vereinfachungsgesetz, Inkrafttreten 01.01.2027); Test, dass sich das Set nur in den beabsichtigten Werten von 2026-01 unterscheidet. 127 Tests grün, Rechtsstands-Check wieder grün.

**Entschieden**:

- Bagatellgrenze 15 € nach § 21 Abs. 1 Nr. 1 n.F.; alle übrigen Wohngeld-Werte unverändert (Fortschreibung 2027 ausgesetzt, § 43 Abs. 11 n.F.; Halbierung der Heizkostenkomponente und Änderung von „c“ vom Ausschuss gestrichen) — [wohngeld.md](docs/module-specs/wohngeld.md) 5
- Kindergeld 259 € (geltendes Recht); 267 € erst, wenn das Einkommensteuerreformgesetz 2027 verkündet ist
- `gueltigBis` 2027-12-31 wegen des jährlichen Kindergelds; Wohngeld erst wieder zum 01.01.2029

**Offen**: Verkündung beider Gesetze abwarten und gegenprüfen (Bundesrat 18.12.2026). § 21 Abs. 2 n.F. (Vermögensgrenze), § 14 Abs. 1 n.F. (Werbungskosten-Pauschbetrag) und Landsberg am Lech V → IV in `data/` — siehe [wohngeld.md](docs/module-specs/wohngeld.md) 8. Das Set 2026-01 nennt 255 € Kindergeld, gesetzlich sind es seit 01.01.2026 259 € (ohne Rechenwirkung, das Feld wird noch nicht gelesen).

**Als Nächstes**: nach der Bundesratssitzung am 18.12. Bagatellgrenze und Kindergeld gegen das BGBl. prüfen.

---

## 2026-12-14 — Wizard: Validierung, Haushaltsmitglieder, Umlaute

**Gemacht**: Feldfehler im Wizard angeschlossen (`feldFehler` in `wizard-schritte.ts`, gleiches Zod-Schema wie der Server, Fehler am Feld, Sprung zum Schritt mit dem Fehler); Fokus auf die Überschrift beim Schrittwechsel; Wohnort und Bundesland aus der PLZ vorausgefüllt, Bundesländer ausgeschrieben; Haushaltsmitglieder — Partner·in (höchstens eine) und beliebig viele Kinder, je Person Geburtsdatum, Erwerbsstatus, Einkommen, Vermögen, bei Kindern Kindergeld; Umlaute in allen UI- und Ergebnistexten (konventionen.md 2 verlangte das bereits); Favicon. 125 Tests, einer rot (siehe Offen).

**Entschieden**:

- Kinder starten mit 0 € Einkommen, Erwerbsstatus „In der Schule" und Kindergeld = ja — der Regelfall kostet nur das Geburtsdatum
- Ältere sessionStorage-Einträge ohne `personen` werden verworfen statt migriert
- Keine UI-Bibliothek: design-system.md rechnet jeden Token auf WCAG nach; native Elemente + Tailwind reichen

**Offen**: Rechtsstands-Check rot — `2026-01` gilt nur bis 2026-12-31, ein Konstanten-Set `2027-01` fehlt. Weitere erwachsene Haushaltsmitglieder (z. B. Eltern) werden nicht erhoben. Sieben von acht Systemen sind auswählbar, rechnen aber nicht.

**Als Nächstes**: Konstanten-Set `2027-01`.

---

## 2026-09-09 — Modul 2: Wohngeld rechnet

**Gemacht**: `data/scripts/build-artefakte.py` (+ `--pruefen` für die CI) und die Artefakte in `data/artefakte/`; Anlage 1, 2 und 3 im Konstanten-Set; `wohngeld.rules.ts` vollständig (Höchstbetrag, §§ 13–18, Anlage 3 mit `decimal.js`, Lastenzuschuss, § 19 Abs. 3, § 21); `ReferenzdatenPort` aus den Artefakten versorgt; `GET /api/v1/referenz/gemeinden`; Gemeinde-Rückfrage im Wizard. 121 Tests.

**Entschieden**:

- Wire-Format ist Euro, der Server wandelt genau einmal — [docs/konventionen.md](docs/konventionen.md) 4
- `nein` und `nachrangig` tragen keinen Betrag — [SPEC.md](SPEC.md) 6.5.3
- § 16 WoGG wird aus `erwerbsstatusPrimaer` abgeleitet statt erhoben — [wohngeld.md](docs/module-specs/wohngeld.md) 8
- Artefakt-Reproduzierbarkeit ist ein CI-Schritt, nicht Vertrauenssache — [docs/architektur.md](docs/architektur.md) 8.3

**Gefunden und behoben**: Doppelte Euro-Cent-Wandlung zwischen Client und Server — Beträge kamen um Faktor 100 zu groß an, Wohngeld fiel still von 324 € auf 0 €. Regressionstest in `haushalt.test.ts` und `Wizard.test.tsx`.

**Offen**: § 16-Ableitung (siehe oben). Kein Orchestrator-Vorrang, keine weiteren Module, kein Mongoose.

**Als Nächstes**: Modul 3 — ein zweites rechnendes System, damit der Orchestrator etwas zu priorisieren hat. Nach [docs/orchestrator.md](docs/orchestrator.md) ist das die Neue Grundsicherung (§ 7 WoGG verdrängt Wohngeld).

---

## 2026-09-09 — Modul 1: Fundament und leerer Durchstich

**Gemacht**: Monorepo mit vier Paketen (`packages/shared`, `packages/eligibility`, `apps/api`, `apps/web`), TypeScript-Basiskonfiguration, ESLint mit der Reinheitsregel, `.gitignore`, `.env.example`, GitHub-Actions-Workflow. Durchstich steht: Wizard → `POST /api/v1/pruefung` → Report, 69 Tests grün.

**Entschieden**:

- Ordnerschnitt im Frontend flach nach Bausteinart statt `features/` — [docs/architektur.md](docs/architektur.md) 3
- Wizard-State über Context + `useReducer` statt Zustand, Zugriff nur über `useWizard()` — [docs/konventionen.md](docs/konventionen.md) 7 und 11
- Beträge durchgängig ganzzahliger Cent mit `Cent`-Suffix; der Euro-Widerspruch in [SPEC.md](SPEC.md) 6.2 ist dort aufgelöst
- `felder` im Fehlerformat trägt den vollen Request-Pfad (`haushalt.wohnsituation.plz`) — [docs/architektur.md](docs/architektur.md) 5.3
- Rechtsstands-Check aus [architektur.md](docs/architektur.md) 12.3 als Vitest-Test statt als eigenes CI-Skript

**Offen**: Die einzige Regel liefert bewusst `nicht_pruefbar` — der `ReferenzdatenPort` hat noch keine Daten, das Build-Skript für die mageren Nachschlagetabellen ([architektur.md](docs/architektur.md) 8.3) fehlt in `data/scripts/`. Kein Mongoose, keine Auth, kein Orchestrator-Vorrang.

**Als Nächstes**: Modul 2 — Wohngeld. Erst das Build-Artefakt und die Map-Implementierung des Ports, dann Anlage 1/2/3 und die Formel nach § 19 WoGG mit den acht Testvektoren aus [wohngeld.md](docs/module-specs/wohngeld.md) 6.1.

---

## 2026-09-09 — Systemarchitektur konkretisiert, Arbeitsdokumente angelegt

**Gemacht**: `PROJEKT.md`, `SESSIONS.md`, `README.md`, `LICENSE`, `docs/konventionen.md` und `data/LIZENZ.md` neu; `docs/architektur.md` (3, 6.1, 6.2, 8.3) und `SPEC.md` (Kopf, 5.2, Abschnitt 10, jetzt v0.18) nachgezogen.

**Entschieden** — Werkzeugkette vollständig in [PROJEKT.md](PROJEKT.md) 5, begründet in [docs/konventionen.md](docs/konventionen.md):

- Dokumentenordnung: `PROJEKT.md` als Einstieg, `SESSIONS.md` als Kurzlog, `docs/konventionen.md` für Code-Stil; Fachwahrheit bleibt in `SPEC.md` und `docs/`
- Umsetzungsreihenfolge: Fundament → leerer Durchstich mit einer Regel → Modul für Modul, Wohngeld zuerst
- Laufzeit und Werkzeuge: Node 22 LTS, ESM, Express 5, Vitest, ESLint + Prettier, GitHub Actions — keine Commit-Hooks, kein Docker
- Frontend: React Router v7, Zustand, eigener `api-client.ts` statt TanStack Query; Entwicklung gegen einen zweiten Atlas-Cluster
- Referenzdaten: `ReferenzdatenPort` wird in `packages/eligibility` injiziert, versorgt aus einem Build-Artefakt — [docs/architektur.md](docs/architektur.md) 8.3
- Git öffentlich mit PR-Gate, Secrets über `.env` und `.env.example`

**Offen**: Die Livegang-Liste in [docs/architektur.md](docs/architektur.md) 15 ist unverändert offen. Die Lizenzfrage ist erledigt — MIT für den Code, ODbL 1.0 für die aus OpenPLZ abgeleiteten Datensätze ([data/LIZENZ.md](data/LIZENZ.md)).

**Als Nächstes**: Fundament-Commit — npm workspaces mit den vier Paketen, TypeScript-Basiskonfiguration, ESLint mit der Reinheitsregel für `packages/eligibility`, `.gitignore` und `.env.example` **vor** dem ersten Push, GitHub-Actions-Workflow.

---
