# Sessionlog

Kurzlog der Arbeitssessions. Neueste zuoberst.

**Wofür das da ist**: Eine neue Session soll nach den letzten zwei Einträgen wissen, wo die Arbeit steht und was als Nächstes ansteht — ohne 50 KB Spec zu lesen.

**Regeln**

- Ein Eintrag pro Session, **maximal zehn Zeilen**, feste Struktur (siehe Vorlage). Wer mehr schreiben will, schreibt es ins zuständige Dokument, nicht hierher.
- Entscheidungen werden hier **genannt, nicht begründet**. Die Begründung gehört in [SPEC.md](SPEC.md), [docs/architektur.md](docs/architektur.md), [docs/konventionen.md](docs/konventionen.md) oder die betroffene Modul-Spec — mit Verweis von hier aus.
- Wird eine Entscheidung im Log festgehalten, aber nirgends nachgezogen, ist die Session **nicht** abgeschlossen.
- Ab **zehn Einträgen** wandern die ältesten nach `docs/sessions-archiv.md` (unverändert, neueste zuoberst). Diese Datei bleibt damit klein genug, um immer vollständig gelesen zu werden.

**Vorlage**

    ## JJJJ-MM-TT — Kurztitel

    **Gemacht**: was entstanden oder geändert wurde, mit Dateinamen
    **Entschieden**: die Festlegungen dieser Session, je eine Zeile, mit Verweis aufs nachgezogene Dokument
    **Offen**: was bewusst liegen bleibt
    **Als Nächstes**: der eine Schritt, mit dem die nächste Session beginnt

---

## 2026-12-20 — D Kartenbrett fertig

**Gemacht**: Auswahlschritt als Kartenbrett (`Kartenbrett.tsx`, `SystemBild.tsx` mit neun Illustrationen, `index.css`), Entwurf vorher vom Nutzer abgenommen. 783 Tests, Auswahl-Tests unverändert, zwei neue Kontrastpaarungen. Im Browser durch den ganzen Wizard bis zum Report geprüft: 360 bis 900 px, beide Designs, Tastatur, `prefers-reduced-motion`
**Entschieden**: drei Spalten auf breiten Schirmen ([design-system.md](docs/design-system.md) 7.1); die Auswahl ist der **erste** Schritt des Wizards ([SPEC.md](SPEC.md) 5)
**Nachtrag**: Reihenfolge umgestellt (Auswahl, Haushalt, Einkommen, Wohnen, Zusatzschritte). Offene Tabs ohne Auswahl beginnen beim Brett
**Offen**: auf einem echten Telefon und mit Screenreader noch nicht geprüft; die Hinweise aus der Übergabe darunter gelten weiter (Punkt 1 ist erledigt)
**Als Nächstes**: ab 02.01.2027 die Vorbehalte ([PROJEKT.md](PROJEKT.md) 7, CI wird rot). Danach E Konten ([PROJEKT.md](PROJEKT.md) 8) — braucht vorher einen E-Mail-Anbieter und die Datenschutztexte

---

## 2026-12-19 — Übergabe (Ende des Tages)

**Stand**: `main` grün (CI und lokal, 36 Testdateien, 777 Tests + 1 bewusst übersprungen). Alles committet und gepusht außer `.vscode/`. Ausbau v0.19: **A, B, C fertig**, offen D und E ([PROJEKT.md](PROJEKT.md) 8). Kontextdateien liegen jetzt im Repo — Cloud-Sessions können damit arbeiten.

**Als Nächstes**:

1. **D Kartenbrett**: zuerst ein Entwurf im Browser mit den echten Karten, den der Nutzer abnimmt — nichts bauen vor der Abnahme ([design-system.md](docs/design-system.md) 7.1, SPEC 5.3)
2. **Vorbehalte 2027**: CI wird rot am 02.01. (KiZ-Höchstbetrag), 04.01. (BAföG-Freibetrag, WBS BW/SN), 08.01. (HBG 2027, Wohngeld-Gesetz, Mietstufen 2027 — betrifft auch Schulbedarf 2027 `bestaetigt`), 11.01. (WBS SH), 15.01. (Einkommensteuerreform), 18.01. (30. BAföGÄndG — ändert auch BAB, [bab.md](docs/module-specs/bab.md) 10)

**Vorsicht beim Weiterarbeiten**:

- Auf dem Rechner des Nutzers laufen eigene Dev-Server (API 8000, Web 5174, seit 19.12. 14:06) — nicht beenden, keine eigenen auf denselben Ports starten. Browser-Checks mit Playwright gegen 5174, Report per `page.route('**/api/v1/pruefung')` mocken oder echte API nutzen
- PVOG-Kette und Abdeckung: [architektur.md](docs/architektur.md) 8.4; mehrere gleichrangige Stellen → keine Stelle zeigen, nicht raten
- Offene Annahmen: Kita-Alter unter 7 (BuT), Aufsicht unter 14 und Steuerpauschale 1.255 € (BAB), Rundfunkbeitrag 2027 unbestätigt

---

## 2026-12-19 — Vorbehalte 2027 nach dem Bundesrat vom 18.12.

**Gemacht**: Doku-Dateien (PROJEKT, SESSIONS, SPEC, `docs/`) ins Repo aufgenommen (`46c914d`), damit Cloud-Sessions sie haben. Sechs fällige Vorbehalte gegen Bundesrat/BGBl. geprüft: zwei gelöscht, vier mit neuem Prüfdatum (`2027-01.ts`). Werte unverändert
**Entschieden**: „im Bundesrat durch, nicht verkündet“ reicht nicht zum Löschen — Prüfdatum verschieben ([PROJEKT.md](PROJEKT.md) 7 „Termine“)
**Nachtrag**: A2.1 PVOG-Abdeckung gemessen (56 Gemeinden, 86–98 %), Ergebnisse in [architektur.md](docs/architektur.md) 8.4
**Nachtrag**: A2.2 `ags-ars.json` aus der Destatis-Codeliste (XRepository), 10.705/10.712, CI prüft über `build-artefakte.py --pruefen`
**Nachtrag**: A2.3 Endpunkt `GET /api/v1/referenz/antragsweg` (Subagent, eigenes Review, live gegen PVOG geprüft). Im Review geändert: bei mehreren gleichrangigen Stellen keine statt alphabetisch der ersten
**Nachtrag**: A2.4 Karte mit örtlichen Wegen (Subagent, Review, Browser: Molfsee per Rückfrage, Köln mit und ohne Stelle). Im Review behoben: Gemeinde blieb nach PLZ-Wechsel stehen (auch für die Mietstufe)
**Nachtrag**: `nicht_pruefbar` zeigt bei örtlichen Leistungen die PVOG-Stelle (ohne Antragslinks); „Zuständig ist …“ entfällt, sobald PVOG eine Stelle liefert ([SPEC.md](SPEC.md) 6.5.6)
**Nachtrag**: B1 Recherche Folgeleistungen ([folgeleistungen.md](docs/module-specs/folgeleistungen.md)); Wohngeld befreit nicht vom Rundfunkbeitrag, BuT beim KiZ/Wohngeld nur auf eigenen Antrag
**Nachtrag**: B2/B3 `ermittleFolgeleistungen` + Block „Das kann noch dazukommen“ (Subagent, Review, § 56/56a/56b BAföG, § 6b BKGG, § 4 RBStV selbst nachgelesen, Browser geprüft). Neuer Vorbehalt Rundfunkbeitrag 2027 (`2027-04-01`)
**Nachtrag**: C1 BAB-Recherche ([bab.md](docs/module-specs/bab.md), 12 Testvektoren); SPEC 3.1 Punkt 2 korrigiert; BvB nur Hinweis; Vorbehalt 30. BAföGÄndG auf 18.01.2027 vorgezogen (betrifft auch BAB)
**Nachtrag**: C2–C4 Modul `bab`, Wizard-Schritt, Wirkung auf Wohngeld/NG/SGB XII/Rundfunk, BAföG verweist auf BAB (Subagent; Review: keine erwarteten Beträge alter Tests geändert, TV 1 und TV 8 nachgerechnet, Browser über die echte API). Annahmen in [bab.md](docs/module-specs/bab.md) 9
**Als Nächstes**: D Kartenbrett — beginnt mit einem Entwurf im Browser, den der Nutzer abnimmt ([PROJEKT.md](PROJEKT.md) 8); ab 02.01.2027 die nächsten Vorbehalte

---

## 2026-12-17 — Übergabe (Ende des Tages)

**Stand**: `main` grün bei `11ead9e` (CI und lokal, 26 Testdateien, 616 Tests), Link-Check `links.yml` grün. Alles committet und gepusht, außer `.vscode/` (war schon vorher da). Plan für den Ausbau: [PROJEKT.md](PROJEKT.md) 8; A1 ist fertig.

**Als Nächstes**:

1. **Ab 19.12.2026 zuerst die Vorbehalte 2027** — dann ist die CI rot ([PROJEKT.md](PROJEKT.md) 7 „Termine“)
2. **A2 örtliche Antragswege**, beginnend mit A2.1: Abdeckung des PVOG-Verzeichnisses messen, bevor gebaut wird ([PROJEKT.md](PROJEKT.md) 8, [architektur.md](docs/architektur.md) 8.4)

**Vorsicht beim Weiterarbeiten**:

- PVOG ohne Anmeldung, nur unter `https://pvog.fitko.net/suchdienst/api/`. Funktioniert hat am 17.12.: `v3/servicedescriptions/leikaid?leikaIds=<LeiKa>&ars=<12 Ziffern>` (Leistung finden), `v6/servicedescriptions/<lbId>/detail?ars=<12 Ziffern>` (Stelle, Online-Antrag, Formulare), `v3/locations?q=<Ort>` (ARS zum Ort), `v2/servicedescriptions/leikahierarchy`. Viele andere Versionen antworten mit 401 — das heißt dort „falscher Pfad“, nicht „Schlüssel fehlt“
- Beispiel: WBS in Köln = `leikaIds=99107022012000`, `ars=053150000000`, dann Detail zu `L100002.LB.121393397`. ARS ≠ AGS: Molfsee AGS `01058107`, ARS `010585896107`
- Lücken gesehen: Freiburg ohne WBS und UVG unter diesen Kennungen; Köln ohne Wohngeld-Erstantrag (nur Änderungen). LeiKa Wohngeld-Erstantrag 99107023037000, SGB XII 99107009017000, Elterngeld 99041006017000, Grundsicherungsgeld 99107108017000
- elterngeld.hessen.de und zeitweise bafoeg-digital.de antworten GitHub-Runnern (USA) nicht; der Link-Check meldet Timeouts deshalb nur als Warnung
- Arbeit mit Subagenten wie bisher: Recherche- und Umsetzungs-Agent parallel, dann eigenes Review, Adressen selbst nachprüfen, Browser-Check (Report per `page.route` auf `/api/v1/pruefung` mocken und `eligibilitycheck.wizard` im `sessionStorage` setzen; mit `reducedMotion: 'reduce'`, sonst fehlen Karten im Screenshot)

---

## 2026-12-17 — Ausbau v0.19 geplant: Antragswege, Folgeleistungen, BAB, Kartenbrett, Konten

**Gemacht**: nur Doku, kein Code. SPEC v0.19 (3.1, 5.3, 6.5.6, 6.5.7, 7, 9.1, 11); architektur.md 5.1, 9, 10.2, 15; design-system.md 7.1, 8; Umsetzungsplan in [PROJEKT.md](PROJEKT.md) 8. Antragsadressen und SGB III/BKGG/BAföG-Normen am 17.12. abgerufen
**Entschieden**: gespeicherter Haushalt wird als ganzer Block verschlüsselt statt nach Feldliste ([architektur.md](docs/architektur.md) 10.2); Links nur aus amtlicher Quelle, örtliche Stellen über den PVOG-Suchdienst, ohne Konto ([SPEC.md](SPEC.md) 6.5.6, [architektur.md](docs/architektur.md) 8.4); PDFs nur verlinken, kein Google-Login zum Start, nur das letzte Ergebnis speichern ([SPEC.md](SPEC.md) 11); Reihenfolge A–E, Konten zuletzt ([PROJEKT.md](PROJEKT.md) 8)
**Offen**: Abdeckung des PVOG-Verzeichnisses je Land (Baden-Württemberg mit Lücken)
**Nachtrag**: A1 Antragswege bundesweit (`a4bd14b`, 616 Tests, vier Statusfälle im Browser geprüft, 17 Adressen erreichbar, wöchentlicher Link-Check `links.yml`; elterngeld.hessen.de antwortet GitHub-Runnern nicht, Timeouts sind deshalb nur Warnung)
**Als Nächstes**: siehe Übergabe darüber

---

## 2026-12-15 — Grundsicherung, WBS, BAföG, Elterngeld: alle acht Leistungen rechnen

**Gemacht**: vier Recherchen (Grundsicherung, BAföG, Elterngeld, WBS); Grundsicherung SGB XII (`1be2d09`), WBS (`60b65e7`), Ausschluss Studierender (`5cc1aa3`), Sonderzahlungen beim Wohngeld (`74915c3`). 482 Tests, CI grün
**Entschieden**: 3-Stunden-Frage je Person; WBS nach heutigem Wohnland; nicht abgefragte WBS-Freibeträge führen zu „vielleicht“ ([wbs.md](docs/module-specs/wbs.md)); Studium nie als Absage, solange BAföG-Fragen fehlen ([orchestrator.md](docs/orchestrator.md) 5.3); Elterngeld im 18. Lebensmonat „vielleicht“ statt „nein“ ([elterngeld.md](docs/module-specs/elterngeld.md) 6); angerechnet wird die Mitte der Elterngeld-Spanne, alter Lohn wird nie zum Elterngeld addiert ([orchestrator.md](docs/orchestrator.md) 6.6)
**Offen**: siehe [PROJEKT.md](PROJEKT.md) 7
**Nachtrag**: BAföG Stufe 1 (`d2d266e`, 516 Tests, drei Haushalte im Browser geprüft)
**Nachtrag**: BAföG Stufe 2 (`54ea588`, 536 Tests, drei Haushalte mit und ohne BAföG im Browser geprüft)
**Nachtrag**: Elterngeld Stufe 1 (`d37ab19`, 579 Tests, sieben Haushalte im Browser geprüft)
**Nachtrag**: Elterngeld-Anrechnung bei Wohngeld, NG, KiZ (`fe2b202`, 587 Tests, drei Haushalte im Browser geprüft)
**Nachtrag**: Elterngeld-Anrechnung bei SGB XII, UVG, BAföG (`7368778`, 596 Tests, zwei Haushalte im Browser geprüft, BAföG nur per Test)
**Stand am Ende**: `main` grün bei `7368778`, nichts uncommittet außer `.vscode/` (war schon vorher da)
**Als Nächstes**: bis zum 18.12. die Elterngeld-Spannen mit dem Rechner auf familienportal.de vergleichen, danach die WBS-Regeln für HH, NI und RP in den Landesportalen gegenlesen. Ab 19.12.2026 zuerst die Vorbehalte 2027 (PROJEKT.md „Termine“), dann ist die CI rot

---

## 2026-12-15 — Übergabe (Mittag)

**Stand**: `main` ist grün (CI und lokal, 19 Testdateien, 367 Tests). Alles committet und gepusht, zuletzt `f1bf9f2`. Fünf Module rechnen: Wohngeld, Neue Grundsicherung, Kinderzuschlag, Unterhaltsvorschuss (plus Orchestrator mit Vorrang, § 6a-Vermeidung, Abs.-1a-Wahlrecht und Anrechnungsregeln). Der Eintrag darunter beschreibt den Tag.

**Als Nächstes**: siehe [PROJEKT.md](PROJEKT.md) 7 — zuerst die CI-Frist am **19.12.2026** (Vorbehalte 2027 gegen das BGBl. prüfen, Bundesrat tagt am 18.12.), dann das nächste Modul wählen.

**Vorsicht beim Weiterarbeiten**:

- Modularbeit läuft in drei Schritten: Recherche-Subagent → Kernaussagen selbst gegen gesetze-im-internet.de prüfen → Implementierungs-Subagent → Review (Diff, Grenzfälle, Browser bei UI) → Commit. Jeder Recherche hat das Review etwas gefunden (Vermögensgrenze „höher als“, Wohngeld im Abs.-1a-Fall)
- Der Dev-Server der API lädt `packages/*/dist` — nach Änderungen an `eligibility` oder `shared` erst `npm run build --workspace …`, sonst zeigt der Browser alte Module
- Zwei laufende `npm run dev` kämpfen um Port 8000; der Verlierer bricht jetzt mit `EADDRINUSE` ab
- `*.tsbuildinfo` vor jedem Commit zurücksetzen: `git checkout -- '*.tsbuildinfo'`
- Testausgabe an `Test Files` UND `Tests` prüfen; erwartete Beträge vor jeder Änderung von Hand nachrechnen
- Recherchen mit allen Fundstellen: `docs/module-specs/*-recherche-2026-12.md` (KiZ, UVG, offene Rechtsfragen)

---

## 2026-12-15 — Module 4 und 5, Anrechnungsregeln, Rechtsfragen

**Gemacht**: API endet sauber (`85a88b6`, `9a7a56d`); drei NG-Fragen im Wizard (`bb1237d`); Modul 4 Kinderzuschlag mit § 6a Abs. 1a (`f581411`); NG: 30-€-Pauschale (`3308589`), Kindergeld-Überschuss zum Elternteil (`2de987b`), Kind mit bedarfsdeckendem Einkommen verlässt die BG (`f1bf9f2`); Modul 5 Unterhaltsvorschuss mit ersten Anrechnungsregeln (`0088726`); Wohngeld zählt Kindesunterhalt (`756e232`); gezahlter Unterhalt in allen drei Modulen, UVG auf dem KiZ-Weg (`f1bf9f2`)
**Entschieden**: KiZ-Vermögen nach § 6a Abs. 3 S. 5 BKGG, Wegfall erst bei Vermögen „höher als“ der KiZ ([kinderzuschlag.md](docs/module-specs/kinderzuschlag.md)); Netto-Aufteilung Erwerb/Anderes als Produktannahme (ebd.); Abs.-1a-Fall: Wahlrecht, Wohngeld und UVG bleiben auf dem KiZ-Weg ([orchestrator.md](docs/orchestrator.md) 4.1); Partner schließt UVG aus, außer Wizard-Haken „neue Partnerschaft“ ([unterhaltsvorschuss.md](docs/module-specs/unterhaltsvorschuss.md)); eine Unterhaltszahlung je Erwachsenem (`ponytail:` in `haushalt.ts`)
**Offen**: siehe [PROJEKT.md](PROJEKT.md) 7 „Offene Punkte“
**Als Nächstes**: CI-Frist 19.12.2026, dann nächstes Modul

---

## 2026-12-14 — Übergabe (Ende des Tages)

**Stand**: `main` ist grün (CI und lokal, 265 Tests). Alles committet und gepusht; Repository öffentlich auf GitHub (`jonas-fink/eligibilityCheck`), Push direkt auf `main` ist für dieses Projekt freigegeben. Die Einträge darunter beschreiben jeden Schritt des Tages einzeln.

**Als Nächstes**: siehe [PROJEKT.md](PROJEKT.md) 7 — zuerst die drei Wizard-Fragen der Neuen Grundsicherung, dann Modul 4 Kinderzuschlag.

**Vorsicht beim Weiterarbeiten**:

- Testausgabe immer an `Test Files` UND `Tests` prüfen — eine Datei, die nicht lädt, fehlt im `Tests`-Zähler
- `*.tsbuildinfo` sind versioniert und ändern sich bei jedem `typecheck` — vor dem Commit `git checkout -- '*.tsbuildinfo'`
- Testdaten aus dem Wire-Objekt bauen, nie aus einem schon geparsten Haushalt (Cent-Doppelwandlung)
- Recherche zur Neuen Grundsicherung mit allen Fundstellen: [buergergeld-recherche-2026-12.md](docs/module-specs/buergergeld-recherche-2026-12.md)
- `SPEC.md`, `PROJEKT.md`, `SESSIONS.md` und `docs/` stehen in `.gitignore` — sie existieren nur lokal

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
