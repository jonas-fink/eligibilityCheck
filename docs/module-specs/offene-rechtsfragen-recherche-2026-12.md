# Offene Rechtsfragen KiZ / UVG / gezahlter Unterhalt — Recherche

Stand der Recherche: 15.12.2026. Es wurde keine Datei im Repo geändert außer dieser (gitignored).
Grundsatz: Jede Aussage unten ist gegen eine Primärquelle geprüft oder ausdrücklich als nicht geprüft / Vorbehalt / Auslegung markiert.

## Geprüfte Primärquellen

| Kürzel | Quelle | Stand |
|---|---|---|
| GII-BKGG | gesetze-im-internet.de `bkgg_1996/__6a.html` | „zuletzt geändert durch Art. 10 G v. 16.4.2026 I Nr. 107“ (wie kinderzuschlag-recherche) |
| GII-SGB2 | `sgb_2/__7`, `__9`, `__11b`, `__12a` (abgerufen 15.12.2026) | geltend |
| GII-WoGG | `wogg/__13`, `__18` (abgerufen 15.12.2026) | 2026 geltend |
| WoGG 2027 | WoGG-Vereinfachungsgesetz, Beschlussempfehlung BT-Drs. 21/9694, Art. 1 (Liste der geänderten Paragraphen) | nicht verkündet; **ändert § 18 nicht** (Art. 1 Nr. 9 → § 14, Nr. 10 → § 17, Nr. 11 → § 19; kein § 18) |
| GII-UVG | `uhvorschg/__1` (abgerufen 15.12.2026) | wie unterhaltsvorschuss-recherche |
| DA-KiZ | Durchführungsanweisung KiZ, Familienkasse Direktion FB13, **Stand 20.02.2026** (arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf; die zweite URL fw-bkgg_ba013284.pdf ist byte-identisch, MD5 578d1f50…3091). Eine neuere Fassung wurde auf arbeitsagentur.de nicht gefunden | Verwaltungsanweisung, Rechtsstand vor 1.7.2026 |
| FW 11 | Fachliche Weisungen §§ 11–11b SGB II, BA Zentrale, Stand 24.10.2024 (die Weisungssammlung der BA führt diese Datei, 798 KB, weiterhin als aktuelle) | Verwaltungsanweisung |
| FW 12a | Fachliche Weisungen § 12a SGB II, **Stand 01.07.2026** (arbeitsagentur.de/datei/dok_ba013459.pdf), Rz. 12a.8, 12a.9, 12a.20 | Verwaltungsanweisung |
| UVG-RL | Richtlinien zur Durchführung des UVG, Stand 12.12.2025, Nr. 1.7.1–1.7.6 (Drittanbieter-Hosting, siehe unterhaltsvorschuss-recherche) | Verwaltungsvorschrift |

Sekundär nur als Gegenprobe: wohngeld.org (Zitat WoGVwV 18.03 zu § 18 Satz 2), Websuche. Die WoGVwV selbst wurde **nicht** im Original gelesen.

---

## Übersicht

| # | Frage | Verdikt | Fundstelle | Status |
|---|---|---|---|---|
| Q1 | Ab wann fällt ein Kind wegen eigenen Einkommens aus dem KiZ? | **Bei 45 %** des Kindeseinkommens + Kindergeld ≥ SGB-II-Bedarf des Kindes. Das Modul ist **richtig**. Das volle Einkommen (§ 7 Abs. 3 Nr. 4 SGB II) gilt nur für die Prüfung der Hilfebedürftigkeit (§ 6a Abs. 1 Nr. 3 / Abs. 1a), also im NG-Modul und im Orchestrator. Kindergeld-Überschuss → sonstiges Einkommen des antragstellenden Elternteils (100 %) | DA-KiZ B.3 Abs. 2 S. 5–8, 13; C.3.2.1.1 Abs. 3 S. 3–5 mit Beispiel 1; C.4.1 Abs. 2 S. 9–10; § 7 Abs. 3 Nr. 4, § 9 Abs. 2 S. 2 SGB II | verifiziert (DA wörtlich gelesen). Vorbehalt: DA-Stand vor 1.7.2026, § 6a Abs. 3 S. 3 aber unverändert |
| Q1-NB | Nebenbefund NG-Modul | Eigenes Einkommen eines Kindes **über** seinem Bedarf fließt im NG-Modul in die BG-Summe und senkt die Lücke der Eltern. Rechtlich gehört das Kind dann nicht zur BG; nur der Kindergeld-Überschuss geht an den Elternteil | § 7 Abs. 3 Nr. 4, § 9 Abs. 2 S. 2 SGB II; FW Rz. 11.40 Abs. 1, 3 | Code gelesen, nicht per Test bestätigt |
| Q2 | UVG 12–17 im Fall § 6a Abs. 1a BKGG | **Auf dem KiZ-Weg bezieht das Kind kein SGB II → § 1 Abs. 1a Nr. 1 Alt. 1 UVG erfüllt → UVG besteht.** Er ist sogar Pflicht (§ 6a Abs. 3 S. 4 BKGG). UVG zählt im 100-€-Test als Einkommen des Kindes zu **100 %**. Abs. 1a Nr. 3 betrifft nur SGB II/XII, nicht UVG. Der Orchestrator muss zwei Wege getrennt ausweisen: KiZ-Weg mit UVG, NG-Weg ohne UVG (sofern Alt. B1/C fehlen) | § 1 Abs. 1a UVG; § 6a Abs. 1a, Abs. 3 S. 4 BKGG; DA-KiZ C.4.2, C.2.2.1 Abs. 8; UVG-RL 1.7.2 Abs. 1, 1.7.3 Abs. 5; FW 12a Rz. 12a.8 | Wortlaut verifiziert; Sequenz ist **Auslegung** aus Wortlaut + RL 1.7.3 Abs. 5; Vorbehalt: wie die Familienkasse einen noch nicht bewilligten UVG im 100-€-Test ansetzt, steht nirgends |
| Q2-NB | Wann tritt der Fall überhaupt auf? | Bei Alleinerziehenden praktisch nie: KiZ verlangt 600 € brutto (§ 6a Abs. 1 Nr. 2), UVG Alt. C ebenfalls 600 € brutto mit fast gleichem Einkommensbegriff. Er tritt auf, wenn der betreuende Elternteil **mit unverheiratetem neuen Partner** lebt (KiZ als Paar, 900 €), selbst aber unter 600 € liegt | § 6a Abs. 1 Nr. 2 BKGG; § 1 Abs. 1a Nr. 2 UVG; UVG-RL 1.7.4 | Schlussfolgerung aus zwei verifizierten Normen |
| Q3a | § 18 WoGG | Ohne Titel: tatsächliche Zahlung für eine **gesetzliche** Unterhaltspflicht, gedeckelt je Empfänger (3.000 €/Jahr; 6.000 € für früheren/dauernd getrennten Ehegatten oder Lebenspartner). Mit Titel/notarieller Vereinbarung/Bescheid: tatsächliche Zahlung bis zum **dort festgelegten Betrag**, die Deckel aus Satz 1 gelten **nicht** | § 18 S. 1 Nr. 1–4, S. 2 WoGG; § 13 Abs. 1 WoGG | Wortlaut verifiziert; Lesart „Satz 2 ersetzt den Deckel“ durch Sekundärquelle (WoGVwV 18.03 zitiert) gestützt, WoGVwV nicht im Original |
| Q3b | § 11b Abs. 1 S. 1 Nr. 7 SGB II | Nur mit Unterhaltstitel oder notariell beurkundeter Vereinbarung (Jugendamtsurkunde zählt), tatsächlich gezahlt, höchstens der festgelegte Betrag; Rückstände nie. Ohne Titel: **kein** Abzug | § 11b Abs. 1 S. 1 Nr. 7 SGB II; FW Rz. 11.162, 11.163 | verifiziert |
| Q3c | KiZ | Ja, gleicher Abzug beim Elterneinkommen (§ 6a Abs. 5 S. 1 → §§ 11–11b SGB II). **Nicht** beim Mindesteinkommen (Abs. 1 Nr. 2: „Beträge nach § 11b … nicht abzusetzen“). Zuordnung zu Erwerb/anderem Einkommen (Abs. 6) ungeregelt | § 6a Abs. 1 Nr. 2, Abs. 5 S. 1 BKGG; DA-KiZ C.3.2.1.1 Abs. 1, Abs. 11 S. 3 | verifiziert; Zuordnung Erwerb/Anderes **Vorbehalt** |
| Q3d | UVG | Kein direkter Einfluss: Höhe hängt nicht am Elterneinkommen; Alt. C ohne § 11b-Abzüge. Nur indirekt über das NG-Ergebnis (Alt. A/B2) | § 1 Abs. 1a Nr. 2, § 2 UVG; UVG-RL 1.7.4 | verifiziert |

---

## Q1 — Kinderzuschlag: Wann fällt ein Kind wegen eigenen Einkommens heraus?

### Wortlaut

**§ 6a Abs. 3 S. 1–3 BKGG** (GII): *„Ausgehend vom Höchstbetrag mindert sich der jeweilige Kinderzuschlag, wenn das Kind nach den §§ 11 bis 12 des Zweiten Buches Sozialgesetzbuch zu berücksichtigendes Einkommen oder Vermögen hat. Bei der Berücksichtigung des Einkommens bleiben das Wohngeld, das Kindergeld und der Kinderzuschlag außer Betracht. Der Kinderzuschlag wird um 45 Prozent des zu berücksichtigenden Einkommens des Kindes monatlich gemindert.“*
Das Gesetz selbst sagt nichts dazu, wann das Kind aus der BG fällt. Das regelt allein die DA.

**§ 7 Abs. 3 Nr. 4 SGB II** (GII): Zur BG gehören *„die dem Haushalt angehörenden unverheirateten Kinder der in den Nummern 1 bis 3 genannten Personen, wenn sie das 25. Lebensjahr noch nicht vollendet haben, soweit sie die Leistungen zur Sicherung ihres Lebensunterhalts nicht aus eigenem Einkommen oder Vermögen beschaffen können.“*
**§ 9 Abs. 2 S. 2 SGB II**: Elterneinkommen wird nur bei Kindern berücksichtigt, *„die ihren Lebensunterhalt nicht aus eigenem Einkommen oder Vermögen sichern können“*.

**DA-KiZ B.3 Abs. 2** (S. 25–27 des PDF), wörtlich:
> *„5Anders als im SGB II bleibt ein Kind ggf. auch dann ein Mitglied der BG im Sinne des Kinderzuschlags, wenn es mit dem Kindergeld und seinem nach SGB II zu berücksichtigenden Einkommen seinen eigenen Bedarf voll decken kann. 6Denn beim Kinderzuschlag ist entscheidend, ob das Kind seinen Lebensunterhalt mit seinem nach § 6a Absatz 3 Satz 3 BKGG anrechenbaren Einkommen und dem Kindergeld bestreiten kann. 7Das heißt: Nur, wenn das Kind mit 45 Prozent seines eigenen Einkommens und dem Kindergeld seinen eigenen Bedarf voll decken kann, kann für das Kind kein Kinderzuschlag bewilligt werden. 8Kann das Kind seinen eigenen Bedarf mit 45 Prozent seines eigenen Einkommens und dem Kindergeld nicht voll decken, bleibt es für den Kinderzuschlag Mitglied der BG. 9Das heißt zunächst, dass für dieses Kind überhaupt Kinderzuschlag bezogen werden kann. 10Daraus folgt außerdem, dass das Kind sowohl bei der Ermittlung des Wohnanteils der Eltern für deren Gesamtbedarf als auch bei etwaigen anderen Regelungen, die darauf abstellen, ob sich ein Kind in der BG befindet (z. B. Erwerbstätigenfreibeträge), zu berücksichtigen ist. […] 13Bei der ebenfalls notwendigen Prüfung, ob mit dem Kinderzuschlag für die Familie insgesamt keine Hilfebedürftigkeit besteht, bestimmt sich die Zugehörigkeit des Kindes zur BG und die Einkommensanrechnung allein nach den SGB II-Vorschriften (siehe DA C.4.1 Absatz 2 Satz 9).“*

DA-Beispiel 1 (B.3 Abs. 2): Kind 5 J., SGB-II-Bedarf 507 € (357 € RB + 150 € Wohnkosten), Unterhalt 400 €. 45 % = 180 € + 259 € KG = 439 € < 507 € → **bleibt** im KiZ. Für die Hilfebedürftigkeitsprüfung: 400 + 259 = 659 € ≥ 507 € → *„kein Mitglied der BG nach dem SGB II, sondern lediglich ein Mitglied der Haushaltsgemeinschaft.“* Beispiel 2: Unterhalt 600 € → 270 + 259 = 529 € ≥ 507 € → Kind *„für den Kinderzuschlag nicht berücksichtigt“*, auch nicht in der Hilfebedürftigkeitsprüfung.

**DA-KiZ C.4.1 Abs. 2 S. 9–11** (S. 48–49): *„9Ein Kind, das über eigenes Einkommen verfügt und damit seinen eigenen Bedarf decken kann, gehört bei der Prüfung, ob Hilfebedürftigkeit nach dem SGB II besteht, nicht zur BG. 10Es wird aber bei der Prüfung, ob das Kind zur BG im Sinne des Kinderzuschlags gehört […] zu 100 Prozent berücksichtigt. 11Gehört das Kind zwar zur BG im Sinne des Kinderzuschlags, nicht jedoch zur BG nach dem SGB II, hat dies ggf. weitere Auswirkungen auf die Berechnung, z. B. bei der Höhe der Erwerbstätigenfreibeträge.“*
(S. 10 ist redaktionell missverständlich, „zu 100 Prozent“ steht im Widerspruch zu B.3 Abs. 2 S. 7 und C.3.2.1.1 Abs. 3 S. 4. Aus dem Zusammenhang mit S. 9 und den Beispielen ist gemeint: Das Kind wird **im SGB-II-Test** mit 100 % gerechnet. Für die KiZ-Zugehörigkeit gelten B.3 Abs. 2 S. 7 und C.3.2.1.1 Abs. 3 S. 4 ausdrücklich mit 45 %. **Auslegung**, aber durch drei gleichlautende Stellen und zwei Beispiele gedeckt.)

### Kindergeld-Überschuss

**DA-KiZ C.3.2.1.1 Abs. 3** (S. 35–36): *„3Soweit das Kindergeld nicht für die Sicherung des Lebensunterhalts benötigt wird, weil das Kind über eigenes Einkommen und/oder Vermögen verfügt, mit dem es seinen Bedarf decken kann, wird das Kindergeld als Einkommen der Eltern berücksichtigt. 4Bei der Frage, ob das Kind seinen Bedarf mit seinem eigenen Einkommen decken kann, ist auf die 45 Prozent-Regelung des § 6a Absatz 3 Satz 3 BKGG abzustellen. 5Das heißt, das Kindergeld wird nur als Einkommen der Eltern berücksichtigt, wenn es nicht dafür benötigt wird, den Bedarf des Kindes zu decken, weil das Kind seinen Bedarf mit 45 Prozent seines Einkommens selbst decken kann.“*
Beispiel 1 dort: Bedarf 507 €, 45 % von 600 € = 270 €, Restbedarf 237 €, KG 259 € → **22 € Überschuss**; *„Bei der Berechnung des Kinderzuschlags für mindestens ein weiteres Kind in der BG sind die 22 EUR Kindergeld bei dem antragstellenden Elternteil in der BG als sonstiges Einkommen zu berücksichtigen.“* Beispiel 2 (Bedarf 657 €): Überschuss 0.

„Sonstiges Einkommen“ = „anderes Einkommen“ i.S.v. § 6a Abs. 6 S. 4 BKGG → mindert zu **100 %**, soweit es den Gesamtbedarf übersteigt (mit der Reihenfolgeregel S. 2).

### Verdikt Q1

- Die 45-%-Regel im KiZ-Modul ist **richtig**. Der Hinweis in kinderzuschlag.md Abschnitt 6 („gegen den Wortlaut von DA-KiZ B.3 Abs. 2 prüfen“) kann geschlossen werden.
- § 7 Abs. 3 Nr. 4 SGB II (volles Einkommen + Kindergeld) gilt **nur** für die Hilfebedürftigkeitsprüfung nach § 6a Abs. 1 Nr. 3 / Abs. 1a. Die macht der Orchestrator mit `bedarfslueckeCent` aus dem NG-Modul. Dort muss das NG-Modul die SGB-II-Regel anwenden (siehe Nebenbefund).
- Folgen bei „Kind fällt heraus“ (alle schon im Modul umgesetzt, gegen den DA-Wortlaut geprüft): Einzel-KiZ 0; Kopfteil vorab von der Miete, Kind zählt nicht im Wohnanteil (B.3 Abs. 2 S. 10 im Umkehrschluss); Kindergeld-Überschuss → sonstiges Einkommen des antragstellenden Elternteils.
- **Vorbehalt:** DA-Stand 20.02.2026 (vor dem 13. SGB-II-ÄndG). § 6a Abs. 3 S. 1–3 ist im heute geltenden GII-Text unverändert; eine neuere DA wurde nicht gefunden.

### Formel (KiZ-Modul, unverändert)

```
für jedes kizKind:
  ek        = Kindeseinkommen nach §§ 11–11b SGB II ohne KG, Wohngeld, KiZ (inkl. Unterhalt, UVG)
  anrechnung = 0,45 · ek
  bedarfKind = Regelbedarf(kind) + warmmiete / anzahlPersonen      // SGB-II-Kopfteil
  WENN anrechnung + KG ≥ bedarfKind:
      kizKind = 0; Kind nicht in KiZ-BG (kein Wohnanteil, Kopfteil abziehen)
      kgUeberschussEltern += KG − max(0, bedarfKind − anrechnung)   → „anderes Einkommen“
  SONST:
      kizKind = max(0, Höchstbetrag − anrechnung)
```

Für die Hilfebedürftigkeitsprüfung (NG-Modul, § 7 Abs. 3 Nr. 4 / § 9 Abs. 2 S. 2 SGB II, FW Rz. 11.40):

```
für jedes Kind:
  ekVoll = Kindeseinkommen nach §§ 11–11b SGB II ohne KG (100 %)
  WENN ekVoll + KG ≥ bedarfKind:            // Kind nicht in der SGB-II-BG
      Bedarf des Kindes NICHT in die BG-Summe
      Einkommen des Kindes NICHT in die BG-Summe
      KG-Überschuss = KG − max(0, bedarfKind − ekVoll)  → Einkommen der kindergeldberechtigten Person
  SONST:
      Bedarf und ekVoll in die BG; KG beim Kind bis zum Restbedarf, Rest an die kindergeldberechtigte Person
```

### Beispiel Q1 (Rechtsstand 2026, Cent)

Alleinerziehende Mutter, Erwerb brutto 140000, netto 110000. Kind A 5 Jahre, Unterhalt vom Vater 40000. Kind B 8 Jahre, ohne Einkommen. Warmmiete 45000, 3 Personen → Kopfteil 15000. KiZ-Höchstbetrag 29700, KG 25900.

| Schritt | 45 % (DA-KiZ, richtig) | 100 % (§ 7 Abs. 3 Nr. 4 analog, falsch für KiZ) |
|---|---|---|
| Bedarf Kind A | 35700 + 15000 = 50700 | 50700 |
| Prüfwert Kind A | 0,45 · 40000 + 25900 = 18000 + 25900 = 43900 < 50700 → **bleibt** | 40000 + 25900 = 65900 ≥ 50700 → **fällt heraus** |
| Einzel-KiZ A | 29700 − 18000 = 11700 | 0 |
| KG-Überschuss an Mutter | 0 | 25900 − (50700 − 40000) = 15200 |
| Einzel-KiZ B | 29700 | 29700 |
| Gesamtkinderzuschlag | 41400 | 29700 |
| Wohnanteil Mutter | 0,63 · 45000 = 28350 (2 Kinder) | 0,77 · (45000 − 15000) = 23100 (1 Kind) |
| Mehrbedarf AE | 36 % · 56300 = 20268 (zwei Kinder unter 16) | 20268 |
| Gesamtbedarf G | 56300 + 20268 + 28350 = 104918 | 56300 + 20268 + 23100 = 99668 |
| § 11b Mutter | 10000 + 8400 + 14400 + 4000 = 36800 | 36800 |
| E (Erwerb) / S (Anderes) | 73200 / 0 | 73200 / 15200 |
| Minderung | 0,45 · max(0, 73200 − 104918) = 0 | 0,45 · max(0, 88400 − 99668) = 0 |
| **KiZ** (§ 11 Abs. 2 BKGG) | **41400** | **29700** |

Unterschied: 117 € im Monat. Hilfebedürftigkeitsprüfung (für beide Lesarten gleich, SGB-II-Regel): Kind A deckt mit 65900 seinen Bedarf → nicht in der SGB-II-BG; BG = Mutter + B: Bedarf 56300 + 20268 + 39000 + 2 · 15000 = 145568; Einkommen 73200 + 15200 (KG-Überschuss A) + 25900 (KG B) = 114300; Lücke 31268 < KiZ 41400 → § 6a Abs. 1 Nr. 3 erfüllt, auch ohne Wohngeld.

### Nebenbefund Q1-NB: NG-Modul, Kindeseinkommen über dem Bedarf

`buergergeld.rules.ts` (Zeilen ~248–266) addiert das eigene Einkommen jedes Mitglieds, also auch des Kindes, ungedeckelt zu `einkommen` und dessen Bedarf zu `bedarf`. Den Kindergeld-Überschuss rechnet es richtig (FW Rz. 11.40). Übersteigt aber das **eigene Einkommen ohne KG** den Bedarf des Kindes, landet der Rest in der BG-Summe und senkt die Lücke der Eltern. Nach § 7 Abs. 3 Nr. 4 / § 9 Abs. 2 S. 2 SGB II gehört das Kind dann nicht zur BG; sein Einkommen wird den Eltern nicht zugerechnet, nur das Kindergeld (FW Rz. 11.40 Abs. 3: *„Kindergeld für Kinder, die nicht (mehr) der BG angehören, ist grundsätzlich als Einkommen der kindergeldberechtigten Person zuzuordnen.“*).
Beispiel: Kind 5 J., Bedarf 50700, Unterhalt 60000. Modul: +60000 Einkommen, +50700 Bedarf → senkt die Lücke um 9300 zu Unrecht (plus 25900 KG-Überschuss, das ist richtig). Richtig: Kind aus Bedarf und Einkommen heraus, nur +25900 KG beim Elternteil. Folge heute: NG-Anspruch um 93 € zu niedrig, und die § 6a-Vermeidungsprüfung verdrängt die NG zu leicht. Mit UVG (häufig 394 € + Unterhaltsteil) wird der Fall realistischer. **Nur Code gelesen, nicht per Test bestätigt.**

---

## Q2 — Unterhaltsvorschuss 12–17 im Fall § 6a Abs. 1a BKGG

### Wortlaut

**§ 1 Abs. 1a S. 1 UVG** (GII): Anspruch bis 18, *„wenn 1. das Kind keine Leistungen nach dem Zweiten Buch Sozialgesetzbuch bezieht oder durch die Unterhaltsleistung die Hilfebedürftigkeit des Kindes nach § 9 des Zweiten Buches Sozialgesetzbuch vermieden werden kann oder 2. der Elternteil nach Absatz 1 Nummer 2 mit Ausnahme des Kindergeldes über Einkommen im Sinne des § 11 Absatz 1 Satz 1 des Zweiten Buches Sozialgesetzbuch in Höhe von mindestens 600 Euro verfügt, wobei Beträge nach § 11b des Zweiten Buches Sozialgesetzbuch nicht abzusetzen sind.“* S. 2: maßgeblich ist der zuletzt bekanntgegebene Bescheid des Jobcenters; S. 3: die Feststellung wirkt bis zur nächsten Überprüfung.

**§ 6a Abs. 1a BKGG** (GII): KiZ abweichend von Abs. 1 Nr. 3, wenn *„1. bei Bezug von Kinderzuschlag Hilfebedürftigkeit besteht, der Bedarfsgemeinschaft zur Vermeidung von Hilfebedürftigkeit aber mit ihrem Einkommen, dem Kinderzuschlag und dem Wohngeld höchstens 100 Euro fehlen, 2. […] Absetzbeträge in Höhe von mindestens 100 Euro ergeben und 3. kein Mitglied der Bedarfsgemeinschaft Leistungen nach dem Zweiten oder nach dem Zwölften Buch Sozialgesetzbuch erhält oder beantragt hat.“*

**§ 6a Abs. 3 S. 4 BKGG**: *„Ein Anspruch auf Zahlung des Kinderzuschlags für ein Kind besteht nicht, wenn zumutbare Anstrengungen unterlassen wurden, Ansprüche auf Einkommen des Kindes geltend zu machen.“*

**DA-KiZ C.4.2** (S. 53–54): Abs. 1 S. 3: *„Dies ist jedoch nur dann möglich, wenn sie keine Leistungen nach dem SGB II oder SGB XII, beziehen oder diese beantragt wurden […]“*; Abs. 2: Prüfung *„nach den Regelungen in DA C.4.1“*; Abs. 4 S. 1: *„nur, wenn die gesamte BG zu Beginn des BWZ keine Leistungen nach dem SGB II oder SGB XII erhält oder beantragt hat.“* Abs. 5 S. 3: *„Ein Verzicht auf Leistungen nach dem SGB II im Sinne des § 46 SGB I ist nicht Voraussetzung.“*
**DA-KiZ C.4.1 Abs. 2 S. 7**: *„Das den Bedarfen der BG gegenüberzustellende Einkommen ermittelt sich nach § 6a Absatz 8 Satz 1 BKGG in Verbindung mit §§ 7, 11–11b SGB II.“*

**DA-KiZ C.2.2.1 Abs. 8** (S. 22–24): *„1Als vorrangige Leistung kommen insbesondere Unterhalt und Unterhaltsvorschuss in Betracht. 2Erhält das Kind keinen Unterhalt oder so wenig Unterhalt, dass ergänzend Unterhaltsvorschuss in Betracht kommt [Fn. 8: „Weniger als … 394 EUR bei einem Kind im Alter von 12 bis 17 Jahren“], ist darauf hinzuweisen, dass vorrangig Unterhalt geltend zu machen bzw. Unterhaltsvorschuss zu beantragen ist.“* S. 21: Wer die Bemühungen verweigert, bekommt für dieses Kind keinen KiZ. S. 22–23: Beim Erstantrag genügt der UV-Antrag; *„die Entscheidung der Unterhaltsvorschussstelle [muss] nicht abgewartet werden.“* S. 50: *„Der Kinderzuschlag ist nachrangig zu Unterhalt und Unterhaltsvorschuss.“*

**UVG-RL 1.7.2 Abs. 1**: *„Der Lebensunterhalt des Kindes wird unabhängig von SGB II-Leistungen bestritten. Dies ist insbesondere der Fall, wenn für den gesamten Haushalt keine SGB II-Leistungen bezogen werden. Der Nachweis erfolgt durch Erklärung zum Leistungsbezug nach dem SGB II im UV-Antrag […] Die SGB II-Unabhängigkeit ist nicht durch Negativbescheinigungen des Jobcenters zu belegen.“*
**UVG-RL 1.7.3 Abs. 5** (zum Fall „UVG + Kinderwohngeld“): *„Diese nicht allein anhand der SGB II-Bescheide zu entscheidenden Fälle können nur auftreten, wenn der betreuende Elternteil sich freiwillig entscheidet, für sein Kind anstatt der SGB II-Leistungen Unterhaltsvorschuss und Wohngeld in Anspruch zu nehmen […]“* Die Richtlinie kennt also die freiwillige Wahl gegen das SGB II als legitimen Zugangsweg.
**FW 12a Rz. 12a.8** (Stand 01.07.2026): ab 12 Anspruch nur, *„wenn • kein SGB II-Leistungsbezug des Kindes vorliegt oder • Hilfebedürftigkeit des Kindes durch Gewährung von UV vermieden werden kann oder • der alleinerziehende Elternteil mindestens 600,00 EUR Brutto-Einkommen erzielt.“*

### Antworten

1. **Bezieht das Kind auf dem KiZ-Weg SGB II?** Nein. § 6a Abs. 1a Nr. 3 setzt gerade voraus, dass **kein** BG-Mitglied SGB II erhält oder beantragt hat (DA C.4.2 Abs. 4: zu Beginn des BWZ). § 1 Abs. 1a Nr. 1 Alt. 1 UVG stellt auf den tatsächlichen **Bezug** ab („bezieht“), nicht auf einen theoretischen Anspruch; nachgewiesen wird er durch Erklärung im Antrag (UVG-RL 1.7.2 Abs. 1). → **Alt. 1 erfüllt, UVG besteht.** Verifiziert am Wortlaut; dass die UV-Stelle das auch dann so sieht, wenn ein SGB-II-Anspruch bestünde, folgt aus RL 1.7.2 (keine Negativbescheinigung, keine eigene Prüfung) und RL 1.7.3 Abs. 5 (freiwillige Wahl).
2. **Kommt sich § 6a Abs. 1a Nr. 3 mit dem UVG in die Quere?** Nein. Nr. 3 nennt nur Leistungen nach dem SGB II und SGB XII; der UVG ist keine davon. Umgekehrt **verlangt** § 6a Abs. 3 S. 4 BKGG mit DA C.2.2.1 Abs. 8, dass der UVG beantragt wird; sonst gibt es für dieses Kind keinen KiZ. Auf dem KiZ-Weg gehört der UVG also zwingend dazu.
3. **Zählt der UVG im 100-€-Test?** Ja, zu **100 %** als Einkommen des Kindes: „mit ihrem Einkommen“ in Abs. 1a Nr. 1 wird nach DA C.4.2 Abs. 2 → C.4.1 Abs. 2 S. 7 nach §§ 7, 11–11b SGB II ermittelt; der UVG ist Einkommen des Kindes (FW Rz. 11.44, siehe unterhaltsvorschuss-recherche F6 c). Die 45 % gelten nur für die Höhe des KiZ (§ 6a Abs. 3 S. 3). Deckt das Kind mit UVG + sonstigem Einkommen + KG seinen Bedarf, fällt es für den Test aus der SGB-II-BG (Q1), sein KG-Überschuss geht zum Elternteil.
   **Vorbehalt:** Ob die Familienkasse einen nur **beantragten** UVG im Hilfebedürftigkeitstest ansetzt, steht weder in § 6a noch in der DA. Für den Vorab-Check ist das Ansetzen konsequent (die App unterstellt den UVG-Antrag ohnehin, siehe `kindeseinkommenCent`), muss aber im Report als Annahme stehen.
4. **Ergänzende NG später** (DA C.4.3): Wer den KiZ-Weg wählt, kann ergänzend SGB II beantragen. Dann bezieht das Kind SGB II; der UVG-Zugang wirkt nach § 1 Abs. 1a S. 3 UVG und UVG-RL 1.7.6 Nr. 3 bis zur nächsten (jährlichen) Überprüfung fort und kann dann entfallen. Für den Vorab-Check: nur als Hinweis.

### Wann tritt der Fall auf? (Q2-NB)

KiZ setzt für Alleinerziehende 600 € brutto voraus (§ 6a Abs. 1 Nr. 2: Einkommen i.S.v. § 11 Abs. 1 S. 1 und 2 SGB II ohne Wohngeld, KG, KiZ, ohne § 11b-Abzug). UVG Alt. C verlangt 600 € brutto i.S.v. § 11 Abs. 1 S. 1 ohne KG, ohne § 11b-Abzug. Für eine allein lebende Mutter mit Kind ist damit jede KiZ-Berechtigung praktisch auch UVG-Zugang über Alt. C (kleine Randunterschiede, z. B. Darlehenszuflüsse nach § 11 Abs. 1 S. 2, sind für die App irrelevant). Der Fall „UVG hängt an der NG“ trifft deshalb im Kern **Paarhaushalte**: Mutter mit **unverheiratetem** neuen Partner (UVG bleibt möglich, unterhaltsvorschuss-recherche F1), KiZ als Paar (900 €), Mutter selbst unter 600 €.

### Richtige Sequenz für den Vorab-Check

```
Lauf 1 (wie heute): UVG für alle Kinder mit zugang ∈ {ja, abhaengigVonNg} als Einkommen der Kinder
                    an NG, KiZ, Wohngeld. Dieser Lauf IST der „KiZ-Weg“.
Vermeidungsprüfung auf Lauf 1:
  (a) Paket (KiZ + WG) ≥ Lücke          → § 6a Abs. 1 Nr. 3: NG nachrangig → kein SGB-II-Bezug
                                           → UVG Alt. 1 „ja“ (funktioniert heute)
  (b) 0 < Lücke − Paket ≤ 100 € und Absetzbeträge ≥ 100 €   → § 6a Abs. 1a, Wahlrecht:
        Weg A „Kinderzuschlag“: Ergebnis aus Lauf 1. UVG der abhaengigVonNg-Kinder = „ja“ (Alt. 1),
              Hinweis: gilt nur, solange niemand im Haushalt NG beantragt.
        Weg B „Neue Grundsicherung“: Lauf 2 ohne UVG der abhaengigVonNg-Kinder; daraus NUR der
              NG-Betrag. KiZ und Wohngeld auf Weg B nachrangig (§ 7 WoGG), UVG dieser Kinder 0.
        Report: beide Wege mit Summen nebeneinander, keine Vorauswahl.
  (c) Lücke − Paket > 100 € (oder Absetzbeträge < 100 €) → NG greift → UVG Alt. 1 nein:
        Lauf 2 ohne UVG der abhaengigVonNg-Kinder (wie heute). In Lauf 2 die Vermeidungsprüfung
        NICHT neu entscheiden lassen: der KiZ-Weg wurde in Lauf 1 mit UVG geprüft und ist
        verneint; ein KiZ ohne UVG gibt es nicht (§ 6a Abs. 3 S. 4). KiZ bleibt nachrangig.
```

Begründung für (c), letzter Satz: Ohne UVG steigt die Lücke um den vollen UVG, das Paket nur um 45 % davon (KiZ) plus die Wohngeld-Reaktion. Dass Lauf 2 den KiZ-Weg „öffnet“, ist selten, aber nicht ausgeschlossen. Das wäre ein Widerspruch: Auf dem KiZ-Weg gäbe es wieder UVG, also Lauf 1. (Das Monotonie-Argument in orchestrator.md 6.2 gilt für die UVG-Entscheidung, nicht für die KiZ-Entscheidung.)

**Was im Code heute passiert:** `neueGrundsicherungFuerUvg` gibt im Fall (b) `'anspruch'` zurück, weil `wendeVermeidungspruefungAn` die NG bei Wahlrecht **nicht** als nachrangig markiert. Folge: Lauf 2 ohne UVG, dort ist die Lücke um den vollen UVG größer, der 100-€-Test fällt meist durch, der KiZ wird nachrangig. Weg A verschwindet aus dem Report — **still falsch**.

### Beispiel Q2 (Rechtsstand 2026, Cent)

Mutter + unverheirateter Partner (nicht Vater des Kindes) + Kind 13 J. (Regelbedarf Stufe 5). Mutter Minijob brutto = netto 40000. Partner Erwerb brutto 180000, netto 135000. Warmmiete 90000, 3 Personen → Kopfteil 30000. Kein Unterhalt vom Vater. **Wohngeld ist angenommen** (kein Handrechenweg; im Test mocken): mit UVG 30000, ohne UVG 38000.

| Schritt | Rechnung | Cent |
|---|---|---|
| UVG 12–17 | 65300 − 25900 | 39400 |
| Alt. C | Mutter 40000 < 60000 | nein |
| Alt. B1 | 39400 + 25900 = 65300 < 39000 + 30000 = 69000 | nein → `abhaengigVonNg` |
| § 11b Mutter | 10000 + 0,2 · 30000 | 16000 → E = 24000 |
| § 11b Partner | 10000 + 8400 + 14400 + 5000 (Deckel 1.500 €, minderjähriges Kind) | 37800 → E = 97200 |
| Absetzbeträge Erwerb (Abs. 1a Nr. 2) | 16000 + 37800 | 53800 ≥ 10000 |
| KiZ-Mindesteinkommen Paar | 40000 + 180000 = 220000 ≥ 90000 | ja |
| NG-Bedarf BG | 2 · 50600 + 39000 + 90000 | 230200 |
| **Lauf 1 (mit UVG)** | | |
| Einkommen BG | 24000 + 97200 + 39400 + 25900 | 186500 |
| Lücke | 230200 − 186500 | 43700 |
| KiZ | Kind: 0,45 · 39400 = 17730; 17730 + 25900 = 43630 < 69000 → bleibt; 29700 − 17730 = 11970; G = 101200 + 0,83 · 90000 = 175900 > E 121200 → keine Minderung; § 11 Abs. 2 BKGG | 12000 |
| Paket | 12000 + 30000 (WG, Annahme) | 42000 |
| Fehlbetrag | 43700 − 42000 | 1700 ≤ 10000 → **§ 6a Abs. 1a, Wahlrecht** |
| **Lauf 2 (ohne UVG)** | | |
| Lücke | 230200 − (24000 + 97200 + 25900) | 83100 |
| KiZ | 29700 (keine Anrechnung) | 29700 |
| Paket | 29700 + 38000 (WG, Annahme) | 67700 |
| Fehlbetrag | 83100 − 67700 | 15400 > 10000 |

| Ausgabe | heute (Code) | richtig |
|---|---|---|
| Weg A: KiZ + WG + UVG | fehlt | UVG 39400 + KiZ 12000 + WG 30000 = **81400**/Monat |
| Weg B: NG | NG 83100, sonst 0 | NG **83100**, UVG 0, KiZ 0, WG 0 |

Die Differenz der beiden Wege (1700) ist genau der Fehlbetrag. Weg A bedeutet: kein Jobcenter, die Familie behält die Wahl. Der Report muss beide Wege zeigen.

---

## Q3 — Unterhalt, den ein Haushaltsmitglied zahlt

### (a) § 18 WoGG — Wortlaut (GII, vollständig)

> *„Bei der Ermittlung des Gesamteinkommens sind die folgenden zu erwartenden Aufwendungen zur Erfüllung gesetzlicher Unterhaltsverpflichtungen abzuziehen:*
> *1. bis zu 3 000 Euro jährlich für ein zu berücksichtigendes Haushaltsmitglied, das wegen Berufsausbildung auswärts wohnt, soweit es nicht von Nummer 2 erfasst ist;*
> *2. bis zu 3 000 Euro jährlich für ein Kind, das Haushaltsmitglied nach § 5 Absatz 4 ist; dies gilt nur für Aufwendungen, die an das Kind als Haushaltsmitglied bei dem anderen Elternteil geleistet werden;*
> *3. bis zu 6 000 Euro jährlich für einen früheren oder dauernd getrennt lebenden Ehegatten oder Lebenspartner oder eine frühere oder dauernd getrennt lebende Lebenspartnerin, der oder die kein Haushaltsmitglied ist;*
> *4. bis zu 3 000 Euro jährlich für eine sonstige Person, die kein Haushaltsmitglied ist.*
> *Liegt in den Fällen des Satzes 1 eine notariell beurkundete Unterhaltsvereinbarung, ein Unterhaltstitel oder ein Bescheid vor, sind die jährlichen Aufwendungen bis zu dem darin festgelegten Betrag abzuziehen.“*

**§ 13 Abs. 1 WoGG**: Gesamteinkommen = Summe der Jahreseinkommen (§ 14) *„abzüglich der Freibeträge (die §§ 17 und 17a) und der Abzugsbeträge für Unterhaltsleistungen (§ 18)“*.
**WoGG 2027**: BT-Drs. 21/9694 ändert § 18 nicht (geprüft an der Liste der Änderungsbefehle in Art. 1). Vorbehalt nur, falls die verkündete Fassung abweicht.

**Lesart:**
- **Ohne Titel:** Abziehbar sind die tatsächlich *zu erwartenden* Aufwendungen, aber nur für eine **gesetzliche** Unterhaltspflicht (freiwillige Zahlungen nicht), gedeckelt **je Empfänger**: 3.000 €/Jahr (Nr. 1, 2, 4), 6.000 €/Jahr für früheren/dauernd getrennten Ehegatten oder Lebenspartner (Nr. 3). Ein unverheirateter Ex-Partner (z. B. Betreuungsunterhalt § 1615l BGB) fällt unter Nr. 4 (3.000 €). Das Kind, das beim anderen Elternteil lebt und **nicht** Haushaltsmitglied ist, fällt unter Nr. 4; im Wechselmodell (Haushaltsmitglied bei beiden, § 5 Abs. 4) unter Nr. 2.
- **Mit Titel / notarieller Vereinbarung / Bescheid (Satz 2):** Der festgelegte Betrag **ersetzt** den Deckel aus Satz 1 („bis zu dem darin festgelegten Betrag“). Abgezogen wird die tatsächliche Zahlung, höchstens der festgelegte Jahresbetrag, **auch über 3.000/6.000 €**. Gegenprobe (sekundär): wohngeld.org gibt WoGVwV 18.03 wieder: *„Liegt eine notariell beurkundete Unterhaltsvereinbarung, ein Unterhaltstitel oder ein Bescheid vor, sind die darin genannten Beträge abzusetzen, soweit sie nachgewiesen werden.“*; und: *„Ohne notariell beurkundete Vereinbarung, Titel oder Bescheid können sie nur bis zur Höhe der in § 18 Satz 1 WoGG genannten Beträge abgesetzt werden.“* **WoGVwV nicht im Original gelesen.**
- „in den Fällen des Satzes 1“ beschränkt Satz 2 auf die vier Empfängergruppen, nicht auf deren Beträge (Auslegung am Wortlaut).

### (b) § 11b Abs. 1 S. 1 Nr. 7 SGB II

Wortlaut (GII): *„7. Aufwendungen zur Erfüllung gesetzlicher Unterhaltsverpflichtungen bis zu dem in einem Unterhaltstitel oder in einer notariell beurkundeten Unterhaltsvereinbarung festgelegten Betrag,“*
Nr. 7 steht **neben** dem 100-€-Grundabsetzbetrag (§ 11b Abs. 2 ersetzt nur Nr. 3–5).

FW §§ 11–11b, **Rz. 11.162** (Abs. 1): *„Aufwendungen zur Erfüllung (auch ausländischer) gesetzlicher Unterhaltsverpflichtungen stehen bis zu dem in einem Unterhaltstitel oder in einer notariell beurkundeten Unterhaltsvereinbarung festgelegten Betrag den Betroffenen nicht als bereites Einkommen zur Verfügung. […] Unterhaltsansprüche, die eine unterhaltsverpflichtete Person aufgrund eines titulierten Unterhaltsanspruchs oder einer notariell beurkundeten Unterhaltsvereinbarung zu erbringen hat, sind deshalb nach § 11b Absatz 1 Nummer 7 vom Einkommen der unterhaltsverpflichteten Person abzuziehen. Aufwendungen für Unterhaltsrückstände können nicht vom Einkommen abgesetzt werden (BSG vom 20.02.2014 Az.: B 14 AS 53/12 R).“*
**Rz. 11.163** (Abs. 2): *„Bei den Unterhaltstiteln kann es sich auch um solche handeln, die gemäß § 59 Absatz 1 Satz 1 Nummer 3, 4 in Verbindung mit § 60 SGB VIII kostenfrei beim Jugendamt beschafft werden können. Die tatsächliche Erbringung der Unterhaltszahlungen ist nachzuweisen.“*
Rz. 11.164: Kostenbeiträge nach §§ 91 ff. SGB VIII analog (für die App irrelevant).

→ Ohne Titel/notarielle Urkunde **kein** Abzug. Abzug = min(tatsächlich gezahlt, festgelegt), nur laufender Unterhalt, nur vom Einkommen der zahlenden Person. Dass ein gerichtlicher Beschluss oder Vergleich ein „Unterhaltstitel“ ist, folgt aus dem Begriff (§ 794 ZPO, §§ 86, 120 FamFG). **Nicht gesondert geprüft**, aber unstreitig. „Bescheid“ nennt nur § 18 WoGG, nicht § 11b.

### (c) Kinderzuschlag

- **Elterneinkommen:** § 6a Abs. 5 S. 1 BKGG: *„das nach den §§ 11 bis 11b des Zweiten Buches Sozialgesetzbuch … zu berücksichtigende Einkommen der Eltern“* → Nr. 7 gilt. DA-KiZ C.3.2.1.1 Abs. 1 S. 2–3 (*„Einnahmen in Geld abzüglich der nach § 11b SGB II abzusetzenden Beträge. Die FW §§ 11-11b SGB II … sind zu beachten.“*) und Abs. 11 S. 3: *„Zur Berücksichtigung titulierter Unterhaltsansprüche vergleiche FW zu §§ 11 - 11b SGB II, Rz. 11.162 ff.“* Verifiziert.
- **Mindesteinkommen** (Abs. 1 Nr. 2): *„wobei Beträge nach § 11b des Zweiten Buches Sozialgesetzbuch nicht abzusetzen sind“* → **kein** Abzug. Verifiziert.
- **Hilfebedürftigkeitsprüfung** (Abs. 1 Nr. 3, Abs. 1a): nach SGB II, also mit Abzug, im NG-Modul.
- **Zuordnung Erwerb/Anderes** für die 45-%/100-%-Regel des Abs. 6: weder Gesetz noch DA regeln, von welchem Einkommensteil Nr. 7 abgeht. **Vorbehalt.** Vorschlag: zuerst vom Erwerb abziehen, dann vom anderen Einkommen. Das ergibt nie einen höheren KiZ als jede andere Aufteilung (vom Erwerb abgezogen senkt die Minderung um 45 % des Betrags, vom anderen Einkommen um bis zu 100 %), überschätzt also nicht.

### (d) Unterhaltsvorschuss

- Höhe (§ 2 UVG): hängt nur an Mindestunterhalt, Kindergeld, Unterhalt an das Kind und Kindeseinkommen, nie am Einkommen des betreuenden Elternteils → kein Einfluss.
- Alt. C (§ 1 Abs. 1a Nr. 2): *„wobei Beträge nach § 11b … nicht abzusetzen sind“* → Zahlungen des Elternteils mindern die 600 € **nicht** (UVG-RL 1.7.4).
- Indirekt: Der Abzug senkt das NG-Einkommen, kann also das NG-Ergebnis und damit Alt. 1 / B2 (Lauf 2 im Orchestrator) beeinflussen. Keine eigene Regel nötig.
- Randfall: Zahlt der **andere Elternteil** des UVG-Kindes, lebt er nach § 1 Abs. 3 UVG nicht im Haushalt. Kein Konflikt.

### Wizard-Vorschlag

Je erwachsenem Haushaltsmitglied eine Liste „Unterhalt, den du zahlst“ (0–3 Einträge), je Eintrag:

| Feld | Typ | Hilfetext |
|---|---|---|
| `betragMonatlichCent` | Euro | „Was du jeden Monat tatsächlich zahlst, ohne Nachzahlungen für frühere Monate. Gibt es einen festgelegten Betrag, höchstens diesen.“ |
| `empfaenger` | `'kind'` \| `'exPartner'` \| `'andere'` | „Kind, das nicht bei euch lebt“ / „frühere·r oder getrennt lebende·r Ehe- oder eingetragene·r Lebenspartner·in“ / „andere Person (z. B. Ex-Partner·in ohne Ehe)“ |
| `festgelegt` | ja/nein | „Ist der Betrag durch Gericht (Beschluss, Urteil, Vergleich), Jugendamtsurkunde, notarielle Vereinbarung oder einen Bescheid festgelegt?“ |

Nur gesetzliche Unterhaltspflichten. Freiwillige Zahlungen (Hilfetext: „z. B. an volljährige Geschwister, Eltern ohne Unterhaltspflicht“) nicht eingeben. Das vorhandene Feld `unterhaltGezahltCent` (packages/shared/src/haushalt.ts:139) reicht nicht, weil die WoGG-Deckel **je Empfänger** gelten.

Ganz minimale Alternative (zwei Felder je Erwachsenem: Summe + „festgelegt ja/nein“): ohne Titel dann im Wohngeld höchstens 250 €/Monat insgesamt ansetzen (kleinster Deckel, ein Empfänger). Das unterschätzt Wohngeld bei mehreren Empfängern oder Ex-Ehegatten, überschätzt aber nie. Mit Report-Hinweis.

### Formeln je Modul

Notation je Zahlung z des Mitglieds p: `g = betragMonatlichCent`, `tit = festgelegt`.

**Neue Grundsicherung** (§ 11b Abs. 1 S. 1 Nr. 7 SGB II):
```
abzug_p = Σ_z (tit ? g : 0)                       // g ist laut Wizard schon ≤ festgelegter Betrag
einkommen_p = max(0, einkommen_p_nach_Abs2_3 − abzug_p)   // nur vom eigenen Einkommen, nicht unter 0
```

**Kinderzuschlag** (§ 6a Abs. 5 S. 1 BKGG):
```
mindestBrutto: unverändert (kein Abzug)
abzug_p wie NG
E_p' = max(0, E_p − abzug_p);  Rest r = max(0, abzug_p − E_p)
S_p' = max(0, S_p − r)                             // Reihenfolge Erwerb vor Anderem: Vorbehalt
```

**Wohngeld** (§ 18 i.V.m. § 13 Abs. 1 WoGG), jährlich, je Zahlung:
```
deckelJahr = tit ? ∞ : (empfaenger === 'exPartner' ? 600000 : 300000)
abzug18 = Σ_p Σ_z min(12 · g, deckelJahr)
Gesamteinkommen = max(0, Σ_m Jahreseinkommen_m nach §§ 14–16 − Freibeträge § 17 − abzug18)
```
(Bei `tit` ist der Deckel der festgelegte Jahresbetrag; weil `g` laut Hilfetext schon höchstens der festgelegte Betrag ist, genügt `12 · g`.)

**Unterhaltsvorschuss:** keine Änderung.

### Beispiel Q3 (Cent)

Vater V (Haushaltsmitglied, Hauptantragsteller) zahlt für sein Kind aus erster Beziehung, das bei der Mutter lebt. Jugendamtsurkunde über 45000/Monat, gezahlt werden 40000. V: Einkommen nach § 11b Abs. 2/3 (NG) = 150000, davon alles Erwerb.

| Modul | mit Titel | ohne Titel (gleiche Zahlung) |
|---|---|---|
| NG: Einkommen V | 150000 − min(40000, 45000) = **110000** | 150000 − 0 = **150000** |
| KiZ: E_V | 150000 − 40000 = **110000** | **150000** |
| KiZ: Mindesteinkommen | unverändert (brutto) | unverändert |
| Wohngeld: § 18-Abzug/Jahr | 12 · 40000 = **480000** (über dem Deckel von 300000, Satz 2) | min(480000, 300000) = **300000** (Nr. 4) |
| Wohngeld: Gesamteinkommen bei Σ Jahreseinkommen nach §§ 14–16, 17 = 3000000 | 2520000 → monatlich **210000** | 2700000 → monatlich **225000** |
| UVG (Kinder im Haushalt) | keine Wirkung | keine Wirkung |

Variante: gezahlt 50000, Titel 45000 → NG/KiZ-Abzug 45000; Wohngeld 12 · 45000 = 540000; die 5000 darüber sind nicht absetzbar (der Wizard-Hilfetext kappt schon bei der Eingabe).
Variante Ex-Ehefrau ohne Titel, 60000/Monat → Wohngeld min(720000, 600000) = 600000; NG/KiZ 0.

---

## Was sich ändern muss

| Modul / Datei | Änderung | aus |
|---|---|---|
| `kinderzuschlag.rules.ts` | keine Rechenänderung; Kommentar „(nach Recherche)“ durch die DA-Fundstellen ersetzen | Q1 |
| `kinderzuschlag.md` 6 | offenen Punkt 45 % / 100 % schließen | Q1 |
| `buergergeld.rules.ts` | Kind, dessen eigenes Einkommen (ohne KG) seinen Bedarf deckt, aus BG-Bedarf **und** -Einkommen nehmen; ganzes KG zum Elternteil | Q1-NB |
| `orchestrator.ts` (`neueGrundsicherungFuerUvg`, `durchlauf`) | Bei Wahlrecht (§ 6a Abs. 1a) Weg A aus Lauf 1 mit UVG „ja“ behalten, Weg B (NG) aus Lauf 2 ohne UVG zusätzlich ausweisen; in Lauf 2 den KiZ-Weg nicht neu öffnen | Q2 |
| Report / Ergebnistyp | zwei Wege nebeneinander; Hinweis „UVG ab 12 nur, solange keine Neue Grundsicherung bezogen wird“ | Q2 |
| `packages/shared/src/haushalt.ts`, Wizard | Liste `unterhaltszahlungen` je Erwachsenem (Betrag, Empfänger, festgelegt) statt `unterhaltGezahltCent` | Q3 |
| `wohngeld.rules.ts` | § 18-Abzug nach Formel oben | Q3a |
| `buergergeld.rules.ts` | § 11b Abs. 1 S. 1 Nr. 7 | Q3b |
| `kinderzuschlag.rules.ts` | Nr. 7 beim Elterneinkommen (Erwerb zuerst), nicht beim Mindesteinkommen | Q3c |
| `unterhaltsvorschuss.rules.ts` | nichts | Q3d |

## Testvektoren (Vorschlag)

- **TV-Q1:** Beispiel Q1 → KiZ 41400 (nicht 29700); `kindDecktBedarf` false.
- **TV-Q1b:** DA-Beispiel 2 nachgebaut (Kind 5 J., Kopfteil 15000, Unterhalt 60000, zweites Kind ohne Einkommen) → Kind A fällt heraus, KG-Überschuss 25900 − (50700 − 27000) = 2200 beim Elternteil als anderes Einkommen. Das entspricht den 22 € der DA.
- **TV-Q1-NB:** NG, Kind 5 J., Bedarf 50700, Unterhalt 60000 → Kind nicht in der BG, Elternteil +25900 KG, **keine** +9300.
- **TV-Q2:** Beispiel Q2 mit gemocktem Wohngeld (30000 / 38000) → Weg A 81400 (UVG 39400, KiZ 12000, WG 30000), Weg B NG 83100.
- **TV-Q3:** Beispiel Q3, beide Spalten.

## Nicht verifiziert / Vorbehalte

- **DA-KiZ-Stand 20.02.2026** liegt vor dem 13. SGB-II-ÄndG (1.7.2026). Die zitierten Normen (§ 6a Abs. 1a, Abs. 3 S. 1–4, Abs. 5 S. 1) sind im geltenden GII-Text gleich. Eine DA-Fassung nach dem 1.7.2026 wurde nicht gefunden.
- **DA-KiZ C.4.1 Abs. 2 S. 10** („zu 100 Prozent“) widerspricht dem Wortlaut nach B.3 Abs. 2 S. 7 und C.3.2.1.1 Abs. 3 S. 4. Aufgelöst als Bezug auf die SGB-II-Prüfung (Auslegung, durch die DA-Beispiele gedeckt).
- **UVG im 100-€-Test, solange nur beantragt:** keine Primärquelle. Die App setzt ihn an, als Annahme im Report.
- **Q2-Sequenz Fall (c)** („KiZ-Weg in Lauf 2 nicht neu öffnen“): Auslegung aus § 6a Abs. 3 S. 4 BKGG; keine Verwaltungsanweisung behandelt das ausdrücklich.
- **Ergänzende NG auf dem KiZ-Weg** (DA C.4.3) und ihre Wirkung auf UVG-Zugang und § 7 WoGG: nicht modelliert, nur Hinweis.
- **WoGVwV zu § 18** (Nr. 18.0x): nur über Sekundärquelle (wohngeld.org) gesehen; die Lesart „Satz 2 ersetzt den Deckel“ stützt sich auf den Gesetzeswortlaut.
- **§ 18 WoGG 2027:** im Beschlusstext BT-Drs. 21/9694 unverändert; gegen die verkündete Fassung prüfen (Bundesrat 18.12.2026).
- **Zuordnung des Nr.-7-Abzugs zu Erwerb/Anderem beim KiZ** (§ 6a Abs. 6): ungeregelt; Vorschlag „Erwerb zuerst“ ist eine Produktentscheidung zur Vermeidung von Überschätzung.
- **„Gerichtlicher Vergleich/Beschluss = Unterhaltstitel“** für Nr. 7: nicht gegen ZPO/FamFG nachgelesen.
- **Nebenbefund Q1-NB:** nur Code gelesen; vor der Korrektur mit TV-Q1-NB bestätigen.
- **Wohngeld-Beträge in Beispiel Q2** sind Annahmen, nicht gerechnet.
