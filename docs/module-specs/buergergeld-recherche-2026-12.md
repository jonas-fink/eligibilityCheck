# Neue Grundsicherung (SGB II), Konstanten-Recherche

Stand der Recherche: 14.12.2026. Es wurde keine Datei im Repo geändert.

## Geprüfte Primärquellen

| Kürzel | Quelle | Stand |
|---|---|---|
| GII-SGB2 | gesetze-im-internet.de/sgb_2 (Einzelnormen und XML) | "zuletzt geändert durch Art. 1a G v. 16.4.2026 I Nr. 107", XML-Builddate 28.10.2026 |
| 13. SGB-II-ÄndG | Dreizehntes Gesetz zur Änderung des SGB II und anderer Gesetze ("Neue Grundsicherung"), G v. 16.4.2026, BGBl. 2026 I Nr. 107, in Kraft 1.7.2026. Materialien: Regierungsentwurf BT-Drs. 21/3541, Beschlussempfehlung BT-Drs. 21/4522, Gesetzesbeschluss BR-Drs. 116/26. Die Leistung heißt jetzt **Grundsicherungsgeld**; Übergang in § 65a SGB II | verkündet |
| RBSFV 2026 | Regelbedarfsstufen-Fortschreibungsverordnung 2026 vom 17.10.2025, BGBl. 2025 I Nr. 243 (gesetze-im-internet.de/rbsfv_2026) | verkündet |
| HBG 2027 | Haushaltsbegleitgesetz 2027: Regierungsentwurf BT-Drs. 21/7860, Beschlussempfehlung BT-Drs. 21/9241, Gesetzesbeschluss des Bundestags vom 27.11.2026 = **BR-Drs. 688/26**. Der Bundesrat berät am **18.12.2026** (Einspruchsgesetz; die Ausschüsse empfehlen in BR-Drs. 688/1/26, keinen Vermittlungsausschuss anzurufen) | **beschlossen, noch nicht verkündet** |
| BA-FW § 12 | Fachliche Weisungen § 12 SGB II, Stand 01.07.2026 (arbeitsagentur.de/datei/fw-zu-par-12-sgb2-beruecksichtigung-von-vermoegen_ba058027.pdf) | Verwaltungsanweisung |
| BA-FW § 11 | Fachliche Weisungen §§ 11–11b SGB II, Stand 24.10.2024 (Kopie auf harald-thome.de; die BA-Fassung von 2026 wurde nicht gefunden) | Verwaltungsanweisung, Stand vor der Reform |

Normtexte: `https://www.gesetze-im-internet.de/sgb_2/__<§>.html` (zum Beispiel `__11b.html`, `__12.html`, `__20.html`, `__21.html`, `__22.html`, `__23.html`, `__65a.html`).

---

## A. Rechtsstand ab 01.01.2026 (mit Bruch am 01.07.2026)

**Wichtig vorab:** Innerhalb von 2026 ändert sich nur das **Vermögensrecht** (§ 12). Regelbedarfe, § 11b und § 21 bleiben über die Reform hinweg gleich. Die Reform hat §§ 11, 20 und 23 nur redaktionell geändert ("Bürgergeld" wurde zu "Grundsicherungsgeld"); § 11b und § 21 hat sie nicht geändert, wie der Abgleich der Änderungsbefehle in BT-Drs. 21/3541 zeigt. Ein einziges Set `2026-01` reicht deshalb für § 12 nicht aus. Man braucht entweder ein Set `2026-07` oder eine datumsabhängige Vermögensregel. Für Bewilligungszeiträume, die **vor** dem 1.7.2026 begonnen haben, gilt nach § 65a Abs. 1 SGB II das alte § 12 weiter.

### A.1 Regelbedarfe (Euro/Monat, für das ganze Jahr 2026)

| Konstante | Wert | Einheit | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| RBS 1 | 563 | €/Monat | § 20 Abs. 1a, Abs. 2 S. 1 SGB II i.V.m. § 2 RBSFV 2026 (Anlage zu § 28 SGB XII) | https://www.gesetze-im-internet.de/rbsfv_2026/__2.html | verkündet |
| RBS 2 | 506 | €/Monat | § 20 Abs. 4 SGB II, § 2 RBSFV 2026 | dto. | verkündet |
| RBS 3 | 451 | €/Monat | § 20 Abs. 2 S. 2 Nr. 2 SGB II, § 2 RBSFV 2026 | dto. | verkündet |
| RBS 4 | 471 | €/Monat | § 20 Abs. 2 S. 2 Nr. 1, § 23 Nr. 1 SGB II, § 2 RBSFV 2026 | dto. | verkündet |
| RBS 5 | 390 | €/Monat | § 23 Nr. 1 SGB II, § 2 RBSFV 2026 | dto. | verkündet |
| RBS 6 | 357 | €/Monat | § 23 Nr. 1 SGB II, § 2 RBSFV 2026 | dto. | verkündet |

Die Beträge von 2026 entsprechen denen von 2025. Nach § 1 Abs. 2 RBSFV 2026 hätte die Fortschreibung niedrigere Beträge ergeben, deshalb gilt der Besitzschutz nach § 28a Abs. 5 SGB XII. Die Bundesregierung spricht von einer Nullrunde.

**Zuordnung der Stufen im SGB II (abweichend von der Logik im SGB XII):**

- **RBS 1:** alleinstehend, alleinerziehend oder mit minderjährigem Partner (§ 20 Abs. 2 S. 1).
- **RBS 2:** jeder von zwei volljährigen Partnern (§ 20 Abs. 4).
- **RBS 3:** "sonstige erwerbsfähige Angehörige der BG" ab 18 Jahren, also z. B. ein volljähriges Kind unter 25 bei den Eltern (§ 20 Abs. 2 S. 2 Nr. 2). Dasselbe gilt für U25-Umzüge ohne Zusicherung (§ 20 Abs. 3). Im SGB II steht RBS 3 **nicht** für die "stationäre Einrichtung".
- **RBS 4:** erwerbsfähige Personen von 15 bis 17 Jahren (§ 20 Abs. 2 S. 2 Nr. 1), außerdem nicht erwerbsfähige Kinder "im 15. Lebensjahr", also im Alter von **14** Jahren (§ 23 Nr. 1).
- **RBS 5:** "vom Beginn des siebten bis zur Vollendung des 14. Lebensjahres", also im Alter von **6 bis 13** Jahren (§ 23 Nr. 1).
- **RBS 6:** "bis zur Vollendung des sechsten Lebensjahres", also im Alter von **0 bis 5** Jahren (§ 23 Nr. 1).

### A.2 Absetzbeträge bei Erwerbstätigkeit (§ 11b SGB II, im ganzen Jahr 2026 unverändert)

| Konstante | Wert | Einheit | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| Grundabsetzbetrag | 100 | €/Monat (pauschal anstelle von § 11b Abs. 1 S. 1 Nr. 3–5) | § 11b Abs. 2 S. 1 | https://www.gesetze-im-internet.de/sgb_2/__11b.html | verkündet |
| Grenze für den Einzelnachweis | 400 | €/Monat Erwerbseinkommen. Liegt es darüber, dürfen höhere Nr.-3–5-Kosten statt der 100 € nachgewiesen werden | § 11b Abs. 2 S. 2 | dto. | verkündet |
| Stufe 1 | 20 % auf den Teil > 100 € und ≤ 520 € (max. 84 €) | % | § 11b Abs. 3 S. 2 Nr. 1 | dto. | verkündet |
| Stufe 2 | 30 % auf den Teil > 520 € und ≤ 1.000 € (max. 144 €) | % | § 11b Abs. 3 S. 2 Nr. 2 | dto. | verkündet |
| Stufe 3 | 10 % auf den Teil > 1.000 € und ≤ 1.200 € (max. 20 €) | % | § 11b Abs. 3 S. 2 Nr. 3 | dto. | verkündet |
| Obergrenze Stufe 3 mit Kind | 1.500 € (max. 50 €), wenn der Leistungsberechtigte "mit mindestens einem minderjährigen Kind in Bedarfsgemeinschaft" lebt **oder** "mindestens ein minderjähriges Kind hat" | € | § 11b Abs. 3 S. 3 | dto. | verkündet |
| Gesamtabsetzung maximal | 348 € ohne Kind / 378 € mit Kind | €/Monat | abgeleitet | — | — |
| Sonderfall unter 25 (Azubi, Schüler, BFD/FSJ) | Statt 100 € gilt der Betrag nach § 8 Abs. 1a SGB IV (Minijob-Grenze); Stufe 1 (20 %) entfällt | — | § 11b Abs. 2b, Abs. 3 S. 4 | dto. | verkündet. Die Spec bildet das nicht ab |

### A.3 Ist die Bemessungsgrundlage brutto? (offene Frage der Spec)

Das Gesetz sagt nicht wörtlich "brutto". Es spricht vom "monatlichen Einkommen aus Erwerbstätigkeit". Die Systematik ergibt trotzdem eine Bruttobasis:

- § 11 Abs. 1 S. 1: *"Als Einkommen zu berücksichtigen sind Einnahmen in Geld abzüglich der nach § 11b abzusetzenden Beträge …"* Einnahmen sind brutto (§ 2 Abs. 1 der Verordnung, früher Bürgergeld-V, heute GrusiGV, i.V.m. § 14 SGB IV).
- § 11b Abs. 1 S. 1 Nr. 1 und 2: Abzusetzen sind *"auf das Einkommen entrichtete Steuern"* und *"Pflichtbeiträge zur Sozialversicherung …"*.
- § 11b Abs. 3 S. 1–2: *"… ist von dem monatlichen Einkommen aus Erwerbstätigkeit ein weiterer Betrag abzusetzen. Dieser beläuft sich 1. für den Teil des monatlichen Erwerbseinkommens, der 100 Euro übersteigt und nicht mehr als 520 Euro beträgt, auf 20 Prozent, …"*
- Die BA wendet die Stufen auf das Brutto an. FW §§ 11–11b Rz. 11.13 rechnet wörtlich *"20 Prozent auf das Brutto von 100,01 – 520,00 Euro = 84,00 Euro + 30 Prozent auf das Brutto von 520,01 Euro – 1000,00 Euro = 144,00 Euro + 10 Prozent auf das Brutto von 1.000,0 Euro bis 1.200,00 Euro = 20,00 Euro"*. Rz. 2.1 nennt als Grundlage *"die Bruttoeinnahmen gemäß § 2 Absatz 1 Bürgergeld-V in Verbindung mit § 14 SGB IV"*.

**Ergebnis:** Das anrechenbare Einkommen ist Brutto − Steuern − SV-Beiträge − 100 € − Abs.-3-Betrag, also **Netto − (100 € + Abs.-3-Betrag aus dem Brutto)**. Die Formel der Spec ("Netto minus brutto-ermittelter Freibetrag") ist damit richtig. Den offenen Punkt kann man schließen. Einschränkungen:

- Der Grundabsetzbetrag ist kein Freibetrag aus dem Brutto, sondern pauschaliert Abs. 1 Nr. 3–5. Bei einem Brutto über 400 € können höhere nachgewiesene Kosten an seine Stelle treten.
- Die FW stammen von 2024, also aus der Zeit vor der Reform. Die Reform hat § 11b aber nicht geändert.

### A.4 Vermögen (§ 12 SGB II): Bruch am 01.07.2026

**(a) Bewilligungszeiträume, die vor dem 01.07.2026 beginnen (altes § 12 i.d.F. des Bürgergeld-Gesetzes, BGBl. 2022 I S. 2328; fortgeltend nach § 65a Abs. 1):**

| Konstante | Wert | Einheit | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| Karenzzeit Vermögen | 1 Jahr ab Beginn des Monats des ersten Leistungsbezugs | — | § 12 Abs. 3 a.F. | buzer.de/gesetz/2602/al241472-0.htm (Gesetzestext-Wiedergabe); BA-FW § 12 Rz. "Übergangsregelung" | verkündet. Der Wortlaut ist nur über eine Sekundärquelle eingesehen |
| Erhebliches Vermögen in der Karenzzeit | 40.000 € für die leistungsberechtigte Person + 15.000 € je weitere Person der BG | € | § 12 Abs. 4 a.F. | dto. Der gleiche Wert steht im neuen § 6a Abs. 3 S. 5 BKGG (BT-Drs. 21/3541) | dto. |
| Freibetrag nach der Karenzzeit | 15.000 € je Person der BG | € | § 12 Abs. 2 a.F. | dto. | dto. |

**(b) Bewilligungszeiträume ab dem 01.07.2026 (geltendes § 12):**

| Konstante | Wert | Einheit | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| Freibetrag unter 30 Jahren | 5.000 | € je Person | § 12 Abs. 2 S. 1 ("bis zur Vollendung des 30. Lebensjahres") | https://www.gesetze-im-internet.de/sgb_2/__12.html | verkündet |
| Freibetrag 30–39 Jahre | 10.000 | € je Person | § 12 Abs. 2 S. 1 ("ab dem 31. Lebensjahr") | dto.; BA-FW § 12 Rz. 12.36 | verkündet |
| Freibetrag 40–49 Jahre | 12.500 | € je Person | § 12 Abs. 2 S. 1 ("ab dem 41. Lebensjahr") | dto. | verkündet |
| Freibetrag ab 50 Jahren | 20.000 | € je Person | § 12 Abs. 2 S. 1 ("ab dem 51. Lebensjahr") | dto. | verkündet |
| Stichtag für die Altersstufe | Der erhöhte Freibetrag gilt ab **Beginn des Geburtstagsmonats** | — | § 12 Abs. 2 S. 2 | dto. | verkündet |
| Übertragbarkeit innerhalb der BG | Nicht ausgeschöpfte Freibeträge anderer BG-Mitglieder werden übertragen | — | § 12 Abs. 2 S. 3 | dto. | verkündet |
| Karenzzeit Vermögen | **entfallen** (alte Abs. 3 und 4 gestrichen) | — | Art. 1 Nr. 10 c) 13. SGB-II-ÄndG | BT-Drs. 21/3541 S. 14 | verkündet |
| Schutz des selbstgenutzten Wohneigentums in der Karenzzeit | Ohne Größengrenze geschützt, solange die Karenzzeit nach § 22 Abs. 1 S. 2 läuft: 1 Jahr ab Beginn des Monats des ersten Bezugs. Bei Unterbrechung verlängert sie sich um volle Monate ohne Bezug. Nach 3 Jahren ohne SGB-II/XII-Bezug beginnt sie neu (§ 22 Abs. 1 S. 4–5) | — | § 12 Abs. 1 S. 3 i.V.m. § 22 Abs. 1 S. 2–5 | __12.html, __22.html; BA-FW § 12 Rz. 12.23 | verkündet |
| Wohnfläche danach | Haus bis 140 m², Eigentumswohnung bis 130 m², **+20 m² je Person ab der 5. Person**; Härtefallklausel | m² | § 12 Abs. 1 S. 2 Nr. 5 | __12.html | verkündet |
| Angemessenes Kfz | Ein Kfz je erwerbsfähiger Person. Angemessenheit wird bei Erklärung vermutet; die BA geht bis 15.000 € Verkaufserlös (netto nach Kredit) von Angemessenheit aus | € | § 12 Abs. 1 S. 2 Nr. 2; BA-FW § 12 | ba058027.pdf | Gesetz verkündet, der 15.000-€-Wert ist nur eine Weisung |

**Altersgrenzen:** BA-FW § 12 Rz. 12.36, Beispiel: *"Die leistungsberechtigte Person wird am 12. August 30 Jahre alt. Dann gilt ab dem Monat August der Freibetrag in Höhe von 10.000 Euro."* Das "31. Lebensjahr" beginnt also mit dem 30. Geburtstag.

### A.5 Mehrbedarfe (§ 21 SGB II, Fassung unverändert durch die Reform)

| Konstante | Wert | Bezugsgröße | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| Schwangerschaft | 17 % (nach der 12. SSW bis Ende des Entbindungsmonats) | Regelbedarf nach § 20 | § 21 Abs. 2 | https://www.gesetze-im-internet.de/sgb_2/__21.html | verkündet |
| Alleinerziehend: Grundfall | 36 % (ein Kind unter 7 oder 2–3 Kinder unter 16) | § 20 Abs. 2 | § 21 Abs. 3 Nr. 1 | dto. | verkündet |
| Alleinerziehend: je Kind | 12 % je (minderjährigem) Kind, wenn das mehr ergibt; höchstens 60 % | § 20 Abs. 2 | § 21 Abs. 3 Nr. 2 | dto. | verkündet |
| Behinderung mit Teilhabe am Arbeitsleben | 35 % | § 20 | § 21 Abs. 4 | dto. | verkündet |
| Dezentrales Warmwasser | 2,3 % (RBS 1, 2, 3); 1,4 % (RBS 4 und Kinder im 15. Lebensjahr); 1,2 % (RBS 5); 0,8 % (RBS 6) | Regelbedarf der Person | § 21 Abs. 7 S. 2 Nr. 1–4 | dto. | verkündet |
| Deckel | Die Summe der Mehrbedarfe nach **Abs. 2–5** darf den Regelbedarf erwerbsfähiger Leistungsberechtigter nicht übersteigen. Warmwasser (Abs. 7) fällt **nicht** unter den Deckel | — | § 21 Abs. 8 | dto. | verkündet |
| Merkzeichen G (nur nicht erwerbsfähige, voll erwerbsgeminderte Personen) | 17 % | § 20 | § 23 Nr. 4 | __23.html | verkündet |

Abgeleitete Beträge bei RBS 1 = 563 €: 36 % = 202,68 €; 12 % = 67,56 €; 17 % = 95,71 €; 60 % = 337,80 €; Warmwasser 2,3 % = 12,95 € (12,949). Es gibt keine amtliche Rundungsvorschrift; der Code sollte in Cent rechnen und die Rundung dokumentieren.

### A.6 Kindergeld (Schnittstelle)

| Konstante | Wert | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|
| Kindergeld | **259 €/Monat** je Kind (2026) | § 66 Abs. 1 EStG | https://www.gesetze-im-internet.de/estg/__66.html | verkündet |
| Anrechnung im SGB II | Einkommen des Kindes, *"soweit es bei dem jeweiligen Kind zur Sicherung des Lebensunterhalts, mit Ausnahme der Bedarfe nach § 28, benötigt wird"*. Die Reform hat das nicht geändert | § 11 Abs. 1 S. 5 SGB II | __11.html | verkündet |

---

## B. Rechtsstand ab 01.01.2027

### B.1 Regelbedarfe

| Konstante | Wert | Einheit | Rechtsgrundlage | Quelle | Status |
|---|---|---|---|---|---|
| RBS 1 | 563 | €/Monat | § 134 Abs. 1 SGB XII n.F. (HBG 2027, Art. 10 Nr. 6) i.V.m. Anlage zu § 28 SGB XII / RBSFV 2026 | BR-Drs. 688/26 (https://dserver.bundestag.de/brd/2026/0688-26.pdf); BT-Drs. 21/9241 | **Gesetzesbeschluss, nicht verkündet** |
| RBS 2 | 506 | €/Monat | dto. | dto. | dto. |
| RBS 3 | 451 | €/Monat | dto. | dto. | dto. |
| RBS 4 | 471 | €/Monat | dto. | dto. | dto. |
| RBS 5 | 390 | €/Monat | dto. | dto. | dto. |
| RBS 6 | 357 | €/Monat | dto. | dto. | dto. |

Nach dem Wortlaut des beschlossenen § 134 SGB XII wird die Neuermittlung nach der EVS 2023 zum 1.1.2027 zwar durchgeführt, ab 1.4.2027 gelten aber trotzdem *"die am 31. Dezember 2026 geltenden Eurobeträge"*, und zwar auch dann, wenn die neu ermittelten Beträge "niedriger oder höher" sind. Bis zum Inkrafttreten der neu ermittelten Stufen gelten die Beträge vom 31.12.2026 ohnehin weiter. Danach heißt es wörtlich: *"Die am 1. April 2027 maßgeblichen Eurobeträge der Regelbedarfsstufen gelten bis zum Ablauf des 30. Juni 2028 fort."*

Die nächste Fortschreibung kommt erst zum **1.7.2028** (§ 134 Abs. 2; § 28a wird auf eine Fortschreibung zum 1. Juli umgestellt). Damit gibt es **faktisch eine Nullrunde für 2027 und bis zum 30.6.2028**, nach 2025 und 2026 die dritte in Folge.

Weitere Befunde:

- **Eine RBSFV 2027 gibt es nicht.** `gesetze-im-internet.de/rbsfv_2027` liefert 404, und es wurde kein Verordnungsentwurf gefunden.
- Das Gesetz zur Neuermittlung (neues RBEG auf Basis der EVS 2023) wurde nicht als verkündet gefunden. Wegen § 134 wirkt es sich auf die Zahlbeträge aber nicht aus.
- Der Teil des HBG 2027 zu SGB II und SGB XII tritt am Tag nach der Verkündung in Kraft (Begründung zu Art. 15, BT-Drs. 21/9241).
- Art. 8 HBG 2027 ändert im SGB II nur § 20 Abs. 1a S. 1 ("für das jeweilige Jahr" wird zu "für den jeweiligen Zeitraum").
- **Vorbehalt:** Wird das Gesetz nicht verkündet, fehlt für 2027 jede Festsetzung. Nach geltendem § 28a Abs. 5 SGB XII würde der Besitzschutz die Beträge von 2026 halten. Der Wert 563 € usw. ist also in beiden Fällen sehr wahrscheinlich. Formal endgültig ist er aber erst mit der Verkündung des HBG 2027 nach dem Bundesrat am 18.12.2026.

### B.2 Übrige Konstanten ab 01.01.2027

Es wurde kein Gesetz und kein Entwurf gefunden, das §§ 11b, 12, 21, 22 oder 23 SGB II zum 1.1.2027 ändert. Das HBG 2027 berührt sie nicht.

| Konstante | Wert 2027 | Rechtsgrundlage | Status |
|---|---|---|---|
| Grundabsetzbetrag / 20-30-10 % / 520 / 1.000 / 1.200 / 1.500 € | wie A.2 | § 11b Abs. 2, 3 | verkündet (geltendes Recht, keine Änderung bekannt) |
| Vermögen 5.000 / 10.000 / 12.500 / 20.000 €, keine Vermögens-Karenzzeit | wie A.4 (b) | § 12 Abs. 2 | verkündet. **Ausnahme:** Bewilligungszeiträume, die vor dem 1.7.2026 begonnen haben, bleiben bis zu ihrem Ende beim alten Recht (§ 65a Abs. 1). Bei 12-monatigen Bewilligungszeiträumen kann das bis Ende Juni 2027 reichen |
| Wohneigentum-Karenzzeit, 130/140 m² | wie A.4 (b) | § 12 Abs. 1, § 22 Abs. 1 | verkündet |
| Mehrbedarf-Prozente | wie A.5. Die Eurobeträge bleiben gleich, weil die Regelbedarfe gleich bleiben | § 21, § 23 | verkündet; Eurobeträge vorbehaltlich HBG 2027 |
| Kindergeld | 259 € nach geltendem § 66 EStG. 267 € ab 1.1.2027 nur, wenn das Einkommensteuerreformgesetz 2027 verkündet wird (so schon der Vorbehalt in `2027-01.ts`; hier nicht neu geprüft) | § 66 EStG | offen |
| Minijob-Grenze (nur für den Sonderfall § 11b Abs. 2b) | 2026: 603 €. 2027 hängt am Mindestlohn | § 8 Abs. 1a SGB IV | **nicht geprüft** (nur relevant, falls Abs. 2b umgesetzt wird) |

---

## Abweichungen von der Spec

1. **Altersgrenzen beim Vermögensfreibetrag sind um ein Jahr verschoben.** Die Spec sagt "bis 29 / 30–40 / 41–50 / ab 51". Richtig ist **unter 30 → 5.000; 30–39 → 10.000; 40–49 → 12.500; ab 50 → 20.000**, jeweils ab Beginn des Geburtstagsmonats (§ 12 Abs. 2 S. 2; BA-FW Rz. 12.36 mit Beispiel). Mit der Spec-Logik erhalten 40-Jährige und 50-Jährige einen zu niedrigen Freibetrag.
2. **"Karenzzeit abgeschafft (Reform 2026)" gilt nicht für das ganze Jahr 2026.** Vom 1.1. bis 30.6.2026 und für alle Bewilligungszeiträume, die vor dem 1.7.2026 begonnen haben, gilt altes Recht: Karenzzeit 1 Jahr mit 40.000 € + 15.000 € je weitere Person, danach 15.000 € je Person (§ 65a Abs. 1). Ein einheitliches Set `2026-01` mit dem neuen § 12 wäre für das erste Halbjahr 2026 falsch.
3. **Die Zuordnung der Regelbedarfsstufen für Kinder in grundsicherung.md ist um ein Jahr verschoben.** Die Spec sagt "bis 6 / 7–14 / 15–18". Nach § 23 Nr. 1 SGB II gilt: RBS 6 = 0–5 Jahre, RBS 5 = 6–13 Jahre, RBS 4 = 14 Jahre (nicht erwerbsfähig) bzw. 15–17 Jahre (erwerbsfähig, § 20 Abs. 2 S. 2 Nr. 1).
4. **RBS 3 ist im SGB II kein Randfall.** grundsicherung.md beschreibt sie als "stationäre Einrichtung, im MVP vermutlich nicht relevant". Im SGB II ist RBS 3 der Regelbedarf **volljähriger Kinder unter 25 in der BG der Eltern** (§ 20 Abs. 2 S. 2 Nr. 2) und damit für das Modul relevant.
5. **Mehrbedarfsdeckel:** Die Spec deckelt "die Summe der Mehrbedarfe". § 21 Abs. 8 deckelt nur die Mehrbedarfe nach **Abs. 2–5**; Warmwasser (Abs. 7) und Abs. 6/6a zählen nicht mit.
6. **Wohnflächenerhöhung fehlt:** Die Spec nennt nur "130–140 m²". Es fehlen +20 m² je Person ab der 5. Person (§ 12 Abs. 1 S. 2 Nr. 5). Außerdem dauert die einjährige Eigenheim-Schutzfrist nach § 22 Abs. 1 S. 2–5. Sie beginnt mit dem ersten Monat des Bezugs, nicht mit "seit wann genutzt". Sie verlängert sich bei Unterbrechung und beginnt nach 3 Jahren ohne Bezug neu. Das Feld `selbstgenutzesWohneigentumSeitWannGenutzt` erfasst damit das falsche Datum; gebraucht wird der Beginn des Leistungsbezugs.
7. **Brutto/Netto (offener Punkt der Spec):** Die Formel der Spec ist richtig (Freibetrag aus dem Brutto, abgezogen vom Netto). Zwei Ergänzungen: Der 100-€-Betrag pauschaliert § 11b Abs. 1 Nr. 3–5, und ab 400 € Brutto sind höhere Kosten nachweisbar (Abs. 2 S. 2). Der Sonderfall unter 25 nach § 11b Abs. 2b ist nicht abgebildet.
8. **Quellen der Spec:** sozialrat.org, buergergeld.org und juraforum.de können durch die Primärquellen oben ersetzt werden. Alle Werte der Spec für § 11b (100 / 20-30-10 % / 520 / 1.000 / 1.200 / 1.500) und für die Regelsätze 563/506/451/471/390/357 sind bestätigt.
9. **Kindergeld (nicht Teil der Spec, betrifft aber das Modul):** `packages/eligibility/src/constants/2026-01.ts` setzt `kindergeldMonatlichCent: 25500` (255 €). § 66 Abs. 1 EStG lautet in geltender Fassung **259 €**. Nach meinem Kenntnisstand gilt 259 € seit 1.1.2026 (255 € war der Wert für 2025). Bitte prüfen. Das betrifft die Kindergeld-Anrechnung in diesem Modul.

## Offen / unsicher

- **HBG 2027 nicht verkündet:** Die Regelbedarfe 2027 (= Werte 2026) stehen unter Vorbehalt. Prüfen ab 19.12.2026 (Bundesrat am 18.12.2026), dann BGBl. Gleiches Muster wie die Vorbehalte in `2027-01.ts`.
- **Wortlaut des alten § 12 (bis 30.6.2026):** nur über buzer.de (Gesetzeswiedergabe) und die BA-FW eingesehen, nicht im BGBl.-PDF selbst. Die Werte 40.000 / 15.000 / 15.000 € sind über § 6a Abs. 3 S. 5 BKGG n.F. (BT-Drs. 21/3541) und die BA-FW indirekt gestützt.
- **Fundstelle des Reformgesetzes:** gesetze-im-internet nennt "G v. 16.4.2026 I Nr. 107" und an einer Stelle (Überschrifts-Fußnote) "I Nr. 195". Die Nummer sollte vor dem Zitieren im Code einmal im BGBl. bestätigt werden.
- **BA-FW §§ 11–11b:** Gelesen wurde die Fassung vom 24.10.2024. Eine Fassung von 2026 nach der Reform wurde nicht gefunden. Da § 11b nicht geändert wurde, ist das inhaltlich unkritisch.
- **Ausnahme bei der Absetzung für Erwerbseinkommen unter 25 (§ 11b Abs. 2b)** und die Minijob-Grenze 2027 wurden nicht recherchiert.
- **Rundung der Mehrbedarfe in Euro:** Das Gesetz enthält keine Rundungsregel; der Umgang ist eine Produktentscheidung.
