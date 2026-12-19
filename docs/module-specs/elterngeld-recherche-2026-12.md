# Elterngeld (BEEG), Rechts- und Konstanten-Recherche

Stand der Recherche: 15.12.2026. Es wurde keine Datei im Repo geändert außer dieser.
Grundsatz: lieber ehrlich unvollständig als still falsch. Statusmarken:

- **[P]** = gegen Primärquelle geprüft (Gesetz, Drucksache, amtliche Richtlinie/Weisung, amtlicher Programmablaufplan)
- **[S]** = nur Sekundärquelle
- **[E]** = eigene Rechnung oder eigene Auslegung auf Basis von [P]
- **[O]** = offen

## Das Wichtigste vorab

1. **Das geltende Recht ist 2026 und 2027 dasselbe, solange das Kind vor dem 1.11.2027 geboren ist.** Beträge: 300 bis 1.800 €, 65 bis 100 %. [P]
2. **Eine große Reform liegt als Regierungsentwurf vor** (BT-Drs. 21/9748, 11.12.2026): 80 % / 50 %, 330 bis 1.900 €, für Geburten **ab 1.11.2027**. Sie ist **nicht verabschiedet**. Maßgeblich ist das **Geburtsdatum**, nicht der Prüfungsstichtag. [P]
3. Das Eingabefeld „Nettoeinkommen“ ist **nicht** das Elterngeld-Netto. Ungekürzt verwendet überschätzt es das Elterngeld meist um 55 bis 80 €, im Midijob um bis zu rund 135 €. Mit Abzug von 102,50 € bleibt der Fehler ab 1.000 € Netto unter 30 €. [E, F4]
4. In den ersten rund acht Wochen frisst das **Mutterschaftsgeld** das Elterngeld der angestellten Mutter ganz oder fast ganz auf. [P]
5. Elterngeld ist **Einkommen** in Neuer Grundsicherung, KiZ, Wohngeld und SGB XII, jeweils mit einem Freibetrag, den der heutige Anrechnungsmechanismus (`anteil`) **nicht** abbilden kann. [P/E, F9]

---

## Geprüfte Primärquellen

| Kürzel | Quelle | Stand |
|---|---|---|
| BEEG | https://www.gesetze-im-internet.de/beeg/BJNR274810006.html (Einzelnormen `beeg/__N.html`) | zuletzt geändert durch Art. 19 Abs. 2 G v. 22.12.2025 (BGBl. 2025 I Nr. 370) |
| RL | Richtlinien zum BEEG, BMBFSFJ: https://www.bmbfsfj.bund.de/resource/blob/243236/8a26d08d56511511e2fb7c9d5236b4de/richtlinien-zum-beeg-data.pdf | Deckblatt 07/2026; Verwaltungsvorschrift |
| RegE | Gesetzentwurf der Bundesregierung, BT-Drs. 21/9748: https://dserver.bundestag.de/btd/21/097/2109748.pdf | 11.12.2026, **nicht verabschiedet** |
| BR | BR-Drs. 675/26 https://dserver.bundestag.de/brd/2026/0675-26.pdf; Ausschussempfehlungen 675/1/26 https://dserver.bundestag.de/brd/2026/0675-1-26.pdf; Tagesordnung 18.12.2026, TOP 29: https://www.bundesrat.de/SharedDocs/TO/1071/tagesordnung-1071.html | erster Durchgang steht aus |
| BReg | https://www.bundesregierung.de/breg-de/aktuelles/kabinett-reform-elterngeld-2460372 | 13.11.2026 |
| PAP 2025 | Programmablaufplan Lohnsteuer 2025, Stand 22.11.2024: https://www.ihk-muenchen.de/ihk/documents/Recht-Steuern/Steuerrecht/Einkommensteuer/2024-11-22-PAP-2025_anlage.pdf | amtlicher Text, Drittanbieter-Hosting |
| PAP 2026 | Stand 12.11.2025: https://www.ihk-muenchen.de/ihk/documents/Recht-Steuern/Steuerrecht/Einkommensteuer/2025-11-12-PAP-2026-anlage-1.pdf | dto. |
| EStG | https://www.gesetze-im-internet.de/estg/__32a.html, `__39b.html`, `__24b.html`, `__32b.html` | geltend (Tarif VZ 2026) |
| SGB | `sgb_2/__11a.html`, `__11b.html`, `__12a.html`; `sgb_12/__82.html`; `sgb_4/__20.html` | geltend |
| BKGG | https://www.gesetze-im-internet.de/bkgg_1996/__6a.html | geltend |
| WoGG | https://www.gesetze-im-internet.de/wogg/__14.html, `__16.html` | 2026 geltend |
| GrusiGV | https://www.gesetze-im-internet.de/algiiv_2008/__6.html | geltend |
| MuSchG | https://www.gesetze-im-internet.de/muschg_2018/__3.html, `__19.html`, `__20.html` | geltend |
| FW | Fachliche Weisungen §§ 11-11b SGB II, Rz. 11.47-11.54: https://www.harald-thome.de/files/pdf/media/sgb-ii-hinweise/FW%2011-11b--%2024.10.2024.pdf | 24.10.2024, Drittanbieter-Hosting; vor dem 1.7.2026 |
| DA-KiZ | https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf (C.1, C.2, C.3.2.1.3) | 20.02.2026 |
| WoGG 2027 | BT-Drs. 21/8284 https://dserver.bundestag.de/btd/21/082/2108284.pdf und 21/9694 https://dserver.bundestag.de/btd/21/096/2109694.pdf | nicht verkündet |
| HBG 2027 | https://dserver.bundestag.de/brd/2026/0688-26.pdf | Volltextsuche: **kein** BEEG-Artikel |

Die Quellen der bisherigen Spec (ordio.com, elterngeld-rechner.info) wurden nicht als Wertebasis verwendet.

---

## Übersicht aller Werte

„2026“ und „2027“ meinen die Konstantensätze. Spalte 2027 gilt für **Geburten bis 31.10.2027**. Die Spalte RegE ist nur zur Information und gehört **nicht** in die Konstanten.

| Wert | 2026 | 2027 (Geburt bis 31.10.2027) | RegE (Geburt ab 1.11.2027) | Fundstelle | Status |
|---|---|---|---|---|---|
| Ersatzrate Grundwert | 67 % | 67 % | 80 % (4 Bezugsmonate), dann 50 % | § 2 Abs. 1 S. 1 | [P] |
| Erhöhung unter 1.000 € | +0,1 pp je volle 2 €, max. 100 % | dto. | dto., auf beide Sätze | § 2 Abs. 2 S. 1; RL 2.2.1 | [P] |
| Absenkung über 1.200 € | −0,1 pp je volle 2 €, min. 65 % | dto. | entfällt | § 2 Abs. 2 S. 2; RL 2.2.2 | [P] |
| Höchstbetrag Basis | 1.800 € | 1.800 € | 1.900 € | § 2 Abs. 1 S. 2 | [P] |
| Mindestbetrag Basis | 300 € | 300 € | 330 € | § 2 Abs. 4 | [P] |
| Kappung Voreinkommen bei Einkommen im Bezug | 2.770 € | 2.770 € | 2.375 € / 3.800 € | § 2 Abs. 3 S. 2 | [P] |
| ElterngeldPlus: Deckel | Hälfte des Basisbetrags ohne Einkommen | dto. | dto. | § 4a Abs. 2 | [P] |
| ElterngeldPlus: Mindestbetrag | 150 € | 150 € | – | § 4a Abs. 2 | [P]; RegE nicht ausgewertet |
| Geschwisterbonus | 10 %, min. 75 € (Plus 37,50 €) | dto. | 5 %, min. 75 € | § 2a Abs. 1; § 4a Abs. 2 | [P] |
| Mehrlingszuschlag je weiterem Mehrling | 300 € (Plus 150 €) | dto. | unverändert | § 2a Abs. 4; § 4a Abs. 2 | [P] |
| Einkommensgrenze zvE | 175.000 € | 175.000 € | unverändert | § 1 Abs. 8; § 28 Abs. 5 (Geburten ab 1.4.2025) | [P] |
| Wochenstunden im Bezug | max. 32 | max. 32 | nicht ausgewertet | § 1 Abs. 6 | [P] |
| Basiselterngeld möglich | bis 14. Lebensmonat (LM) | dto. | | § 4 Abs. 1 | [P] |
| Plus möglich | bis 32. LM, ab 15. LM lückenlos | dto. | bis 28. LM | § 4 Abs. 1 | [P] |
| Basismonate Paar | 12 + 2 Partnermonate | dto. | 6 flexibel + je 4 reserviert | § 4 Abs. 3 | [P] |
| Basismonate je Elternteil | max. 12, mindestens 2 LM Bezug | dto. | max. 10 | § 4 Abs. 2, 4 | [P] |
| Partnerschaftsbonus | 2 bis 4 Monate je Elternteil, beide 24-32 h | dto. | gestrichen | § 4b | [P] |
| Rückwirkung | 3 LM vor dem LM des Antragseingangs | dto. | | § 7 Abs. 1 | [P] |
| AN-Pauschbetrag im BEEG | 1.230 € / 12 = **102,50 €** | **102,50 €** (Stand 1.1.2026) | | § 2c Abs. 1; RL 2c.1.4 | [P] |
| SV-Pauschalen | 9 % + 10 % + 2 % = 21 % | dto. | | § 2f Abs. 1 | [P] |
| Maßgeblicher PAP | PAP 2025 i.d.F. v. 22.11.2024 | PAP 2026 | | § 2e Abs. 1 S. 2; RL 2e.1.2 | [P], Auslegung PAP 2025 [E] |
| Minijob-Grenze | 603 € (2025: 556 €) | 633 € | | RL Anhang VII | [P] |
| Freibetrag auf andere Lohnersatzleistungen | 300 € (Plus 150 €) | dto. | 330 € / 165 € | § 3 Abs. 2 | [P] |
| Freibetrag Wohngeld u. a. | 300 € (Plus 150 €), × Mehrlinge | dto. | unverändert | § 10 Abs. 1, 3, 4 | [P] |
| Freibetrag SGB II / XII / KiZ / AsylbLG | min(Voreinkommen, 300 €), Plus die Hälfte | dto. | unverändert | § 10 Abs. 5 | [P] |

**Achtung Konstanten-Falle:** `constants/2027-01.ts` sieht vor, den AN-Pauschbetrag nach Verkündung des EStRefG auf 1.430 € zu setzen. Das BEEG stellt auf den **1. Januar des Jahres vor der Geburt** ab. Für Geburten 2027 bleibt es daher bei 1.230 €; 1.430 € wirken erst für Geburten 2028. Das Elterngeld braucht eine **eigene** Konstante und darf die allgemeine nicht mitbenutzen. [P/E]

---

## F1. Wer Anspruch hat (§ 1 BEEG)

**Wortlaut** (§ 1 Abs. 1 S. 1): Anspruch hat, wer Wohnsitz oder gewöhnlichen Aufenthalt in Deutschland hat, *„mit seinem Kind in einem Haushalt lebt“*, *„dieses Kind selbst betreut und erzieht“* und *„keine oder keine volle Erwerbstätigkeit ausübt“*. [P]

- **Stunden (§ 1 Abs. 6):** höchstens 32 Wochenstunden *„im Durchschnitt des Lebensmonats“*. Unschädlich sind außerdem eine Beschäftigung zur Berufsbildung und die Tätigkeit als geeignete Kindertagespflegeperson. Die 32 Stunden gelten für Basis **und** Plus. Eine Reduzierung gegenüber vorher ist nicht nötig: Wer vorher 20 Stunden gearbeitet hat, darf das weiter tun (RL 1.6.1). [P]
- **Haushalt:** auf Dauer angelegte häusliche Gemeinschaft, kein eigener Haushalt nötig (z. B. bei den Großeltern) (RL 1.1.1.2.2). [P]
- **Staatsangehörigkeit (§ 1 Abs. 7):** Nicht freizügigkeitsberechtigte Ausländer brauchen bestimmte Titel: Niederlassungserlaubnis, Blaue Karte oder Aufenthaltserlaubnis mit Erwerbsberechtigung für mindestens sechs Monate (mit Ausnahmen), bestimmte humanitäre Titel (Erwerbstätigkeit oder 15 Monate Aufenthalt), Beschäftigungsduldung. [P]
- **Andere Berechtigte (§ 1 Abs. 3, 4):** Adoptivpflege, Kind des Ehegatten, noch nicht wirksame Vaterschaft, Verwandte bis zum 3. Grad in Härtefällen. [P] Pflegeeltern (§ 33 SGB VIII) haben keinen Anspruch (BR-Drs. 675/1/26). [P]
- **Mehrlinge:** nur **ein** Anspruch je Elternteil (§ 1 Abs. 1 S. 2). [P]

**Einkommensgrenze (§ 1 Abs. 8):** *„Ein Anspruch entfällt, wenn die berechtigte Person im letzten abgeschlossenen Veranlagungszeitraum vor der Geburt des Kindes ein zu versteuerndes Einkommen nach § 2 Absatz 5 des Einkommensteuergesetzes in Höhe von mehr als 175 000 Euro erzielt hat. Erfüllt auch eine andere Person die Voraussetzungen des Absatzes 1 Satz 1 Nummer 2 oder der Absätze 3 oder 4, entfällt … der Anspruch, wenn die Summe des zu versteuernden Einkommens beider Personen mehr als 175 000 Euro beträgt.“* [P]

- Genau 175.000 € ist unschädlich.
- Zusammengerechnet wird, wenn beide Elternteile mit dem Kind in einem Haushalt leben, auch unverheiratet. Auf die Betreuung oder Arbeitszeit des anderen kommt es nicht an (RL 1.8). [P]
- Das Jahr ist das letzte abgeschlossene vor der Geburt. Eine Verschiebung wie beim Bemessungszeitraum gibt es nicht (RL 1.8). Abgeltend besteuerte Kapitalerträge zählen nicht. [P]
- Für Geburten vom 1.4.2024 bis 31.3.2025 gilt noch 200.000 € (§ 28 Abs. 5 S. 2), für Geburten vor dem 1.5.2025 insgesamt die bis 30.4.2025 geltende Fassung (§ 28 Abs. 1b). Diese Kinder sind im Dezember 2026 mindestens im 20. LM; dort kommt nur noch laufender Plus-Bezug in Betracht. [P]
- zvE ist nicht Brutto. Wer es nicht kennt, findet es im Steuerbescheid.

**Verdikt:** Die Grundvoraussetzungen sind als Ja/Nein-Fragen prüfbar. § 1 Abs. 7 ist nicht nachzubauen, sondern als Frage mit dem Ausgang `nicht_pruefbar` zu behandeln.

---

## F2. Höhe (§ 2 BEEG)

**Wortlaut:** Abs. 1: *„in Höhe von 67 Prozent des Einkommens aus Erwerbstätigkeit vor der Geburt“*, *„bis zu einem Höchstbetrag von 1 800 Euro monatlich“*. Abs. 2: unter 1.000 € *„erhöht sich der Prozentsatz … um 0,1 Prozentpunkte für je 2 Euro, um die dieses Einkommen den Betrag von 1 000 Euro unterschreitet, auf bis zu 100 Prozent“*; über 1.200 € sinkt er ebenso *„auf bis zu 65 Prozent“*. Abs. 4: *„Elterngeld wird mindestens in Höhe von 300 Euro gezahlt. Dies gilt auch, wenn die berechtigte Person vor der Geburt des Kindes kein Einkommen aus Erwerbstätigkeit hat.“* [P]

- **Stufen:** RL 2.2.1: *„Für je zwei volle Euro“*. Beispiele der RL: 996,01 bis 998,00 € → 67,1 %; 389 € → 97,5 %; 1.210 € → 66,5 %; 340 € → 100 %. [P]
- **Rundung:** kaufmännisch auf volle Cent, auch bei Zwischenergebnissen (RL 2.0.3.3.1). [P]
- **Code:** Prozentsatz in ganzen Promille rechnen (670 + Schritte), sonst entstehen Gleitkommafehler. [E]

**Einkommen während des Bezugs (§ 2 Abs. 3):** Elterngeld *„in Höhe des nach Absatz 1 oder 2 maßgeblichen Prozentsatzes des Unterschiedsbetrages dieser Einkommen“*; *„Als Einkommen aus Erwerbstätigkeit vor der Geburt ist dabei höchstens der Betrag von 2 770 Euro anzusetzen.“* [P]

- Der Prozentsatz richtet sich nach dem Einkommen **vor** der Geburt, nicht nach der Differenz (RL 2.2.0.2). [P]
- Ist das Einkommen im Bezug nicht niedriger, gibt es den Mindestbetrag (RL 2.4). [P]
- Basis- und Plus-Monate werden getrennt gerechnet; maßgeblich ist der Durchschnitt aller Bezugsmonate mit Einkommen der jeweiligen Variante. [P]

### Zuschläge (§ 2a BEEG)

- **Geschwisterbonus:** *„Lebt die berechtigte Person in einem Haushalt mit 1. zwei Kindern, die noch nicht drei Jahre alt sind, oder 2. drei oder mehr Kindern, die noch nicht sechs Jahre alt sind, wird das Elterngeld um 10 Prozent, mindestens jedoch um 75 Euro erhöht“*. Das **neugeborene Kind zählt mit** (RL 2a.1.2). Es genügt also **ein** weiteres Kind unter 3 oder **zwei** weitere unter 6. [P]
- Bei Kindern mit Behinderung liegt die Altersgrenze bei 14 Jahren. Das ersetzt nur die Altersgrenze, nicht die Zahl der Kinder. [P]
- Der Bonus endet *„mit Ablauf des Monats, in dem eine der … Anspruchsvoraussetzungen entfällt“* (Abs. 3). [P] Er kann also mitten im Bezug wegfallen; das Geburtsdatum des Geschwisters ist bekannt, der Report kann das Ende nennen.
- Berechnungsbasis ist das Elterngeld nach § 2 (nach Mindest-/Höchstbetrag), ohne Mehrlingszuschlag. Der Bonus kann 1.800 € übersteigen. [P]
- **Mehrlingszuschlag:** *„um je 300 Euro für das zweite und jedes weitere Kind“*, auch neben dem Geschwisterbonus. [P]

### ElterngeldPlus (§ 4a BEEG)

Plus wird nach denselben Regeln berechnet, beträgt aber höchstens die **Hälfte des Basiselterngeldes, das ohne Einkommen im Bezug zustünde** (inklusive Bonus und Mehrlingszuschlag). Halbiert werden auch 300 → 150 €, 75 → 37,50 €, Mehrlingszuschlag → 150 € und der Freibetrag nach § 3 Abs. 2 → 150 €. [P]

```
plusDeckel  = runde(basisOhneEinkommen / 2)              // basisOhneEinkommen inkl. Zuschläge
plusOhne    = plusDeckel
plusMitEink = min(plusDeckel, max(satz × (min(E, 2770) − Enach), 150) + bonusPlus + 150 × (mehrlinge − 1))
```

**Verdikt:** Formel und Eckwerte der Spec stimmen. Es fehlen die Differenzrechnung mit 2.770 € und der richtige Plus-Deckel.

---

## F3. Bemessungszeitraum (§ 2b BEEG)

- **Angestellte:** die zwölf Kalendermonate vor dem Geburtsmonat. Ausgelassen (und durch frühere ersetzt) werden Monate mit Elterngeld für ein älteres Kind (bis zu dessen 14. LM), mit Mutterschutz/Mutterschaftsgeld, mit schwangerschaftsbedingter Krankheit und Einkommensverlust, mit Wehr-/Zivildienst. Auf Antrag zählen sie doch. [P]
- Monate ohne Erwerbseinkommen (Arbeitslosengeld, Krankengeld, Elternzeit ohne Elterngeld) zählen mit **0 €** und senken den Durchschnitt (RL 2b.1.1). [P]
- **Selbstständige und Mischeinkünfte:** letzter abgeschlossener steuerlicher Veranlagungszeitraum, also in der Regel das Kalenderjahr vor der Geburt (§ 2b Abs. 2, 3). Ausnahme auf Antrag bei geringfügigem Gewinn (unter 35 € im Monat, Abs. 4). [P]

**Verdikt:** Der richtige Fragetext ist „die letzten zwölf Monate vor dem Geburtsmonat, ohne Monate im Mutterschutz“. „Mutterschutz/Geburt“ in der Spec ist zu ungenau. Für angestellte Mütter sind es meist die zwölf Monate vor **Beginn** des Mutterschutzes (Monate mit Mutterschutz fallen ganz heraus).

---

## F4. Elterngeld-Netto: Wie weit trägt eine Näherung?

### Was das Gesetz rechnet (§§ 2c bis 2f)

`E = laufendes Brutto − 102,50 € − pauschale Steuer − pauschale Sozialabgaben` [P]

1. **Laufendes Brutto.** Sonstige Bezüge zählen nicht (§ 2c Abs. 1 S. 2): Weihnachts- und Urlaubsgeld, 13. Gehalt, Boni, Abfindungen (RL 2c.1.1.2). Steuerfreie Einnahmen zählen nicht, z. B. Zuschläge für Sonntags-, Feiertags- und Nachtarbeit (RL 2.1.3.1.2). Minijob-Lohn zählt voll. [P]
2. **102,50 €** (ein Zwölftel des AN-Pauschbetrags) wird abgezogen. [P]
3. **Steuer** nach *„des am 1. Januar des Kalenderjahres vor der Geburt des Kindes für dieses Jahr geltenden Programmablaufplans“* (§ 2e Abs. 1 S. 2). Steuerklasse nach dem Bemessungszeitraum (zuletzt gültige bzw. überwiegende), VI bleibt außen vor; Kirchensteuer, falls kirchensteuerpflichtig, immer 8 %. [P]
   - *Geburten 2027:* PAP 2026.
   - *Geburten 2026:* PAP 2025. Dieser wurde im Januar 2025 geändert und galt in der neuen Fassung erst ab 1.3.2025 [S: https://www.zdh.de/ueber-uns/fachbereich-steuern-und-finanzen/lohn-und-einkommensteuer/geaenderte-programmablaufplaene-fuer-den-lohnsteuerabzug-2025/]. *„Unterjährige Veränderungen des Programmablaufplans werden nicht berücksichtigt“* (RL 2e.1.2) [P]. Daraus folgt: Fassung vom 22.11.2024 mit Grundfreibetrag **11.784 €** [P], nicht 12.096 €. Die Zuordnung ist Auslegung [E].
4. **Sozialabgaben** pauschal 9 % (KV/PV), 10 % (RV), 2 % (AV), jeweils falls versicherungspflichtig (§ 2f). Minijobs ohne Abzug. Im Übergangsbereich (Midijob bis 2.000 €) auf ein fiktives Entgelt mit Faktor 28 %/42 % = 0,6667 (RL 2f.2.3.2; RL-Beispiel: 1.000 € bei G = 538 € → 877,35 €, im Skript reproduziert). [P]

### Fehler der Näherung (eigene Rechnung) [E]

Verglichen wurden das gesetzliche E und das tatsächliche Monatsnetto N nach Recht 2026. Gerechnet für 610 bis 5.990 € Brutto in 10-€-Schritten, Steuerklassen I bis V, mit/ohne Kinderlosenzuschlag, mit/ohne Kirchensteuer, KV-Zusatzbeitrag 2,9 %, gesetzlich versichert, ohne Einmalzahlungen. Tarife und Vorsorgepauschale nach den beiden PAP und § 32a EStG; Beitragssätze PV 3,6 % und Zusatzbeitrag [S]. Abweichung des **Elterngeldes** (Basis, €/Monat):

| Tatsächliches Netto N | N ungekürzt als E | N − 102,50 € als E |
|---|---|---|
| unter 1.000 € (meist Midijob) | +31 bis +137 € | **+8 bis +68 €** |
| 1.000 bis 1.500 € | +32 bis +97 € | **−8 bis +28 €** |
| ab 1.500 € | 0 bis +81 € | **−18 bis +16 €** |

- **Der Deckel ist sicher ab N = 2.900 €** (in keinem gerechneten Fall lag E dann unter 2.769,23 €): 1.800 € exakt. [E]
- **Kein Voreinkommen:** 300 € exakt. [P]
- Grund für die gute Näherung: 21 % Pauschale gegen rund 21,2 % tatsächliche Abzüge (21,8 % für Kinderlose).

**Nicht abgedeckt, und damit die eigentliche Fehlerquelle:**

| Ursache | Größenordnung |
|---|---|
| 13. Gehalt im Durchschnittsnetto mitgezählt (Beispiel 3.000 € brutto, StKl I) | rund **+90 €** Elterngeld zu viel [E, überschlägig] |
| Steuerfreie Schichtzuschläge im Netto | 65 % des Zuschlagsbetrags zu viel |
| Entgeltumwandlung, Pfändung, Dienstwagen, VWL auf der Abrechnung | beliebig |
| Steuerklassenwechsel im Zeitraum | E richtet sich nach **einer** Klasse; bei 3.000 € Brutto liegen III und V um rund 386 € Elterngeld auseinander (1.448,96 gegen 1.062,86 €) |
| Selbstständige, Mischeinkünfte, Grenzgänger | Näherung unzulässig |

**Verdikt:** Die Näherung `E ≈ N − 102,50 €` ist vertretbar, wenn (a) die Frage Einmalzahlungen und steuerfreie Zuschläge ausdrücklich ausnimmt, (b) das Ergebnis als **Spanne** erscheint. Vorschlag: ab N = 1.000 € ±30 €; darunter −70 €/+10 €, vereinfacht ±70 €. Punktbetrag nur bei sicherem Mindestbetrag oder sicherem Deckel (N ≥ 2.900 €). Einen eigenen Lohnsteuerrechner nachzubauen lohnt nicht: Er bräuchte Brutto, Steuerklasse, Kirche und Versicherungsstatus und damit vier Fragen mehr für rund 20 € Genauigkeit.

Einkommen **während** des Bezugs: dieselbe Näherung auf beiden Seiten, dann hebt sich der Abzug von 102,50 € in der Differenz auf. Im Minijob gilt E = Lohn − 102,50 €.

---

## F5. Anrechnung anderer Leistungen (§ 3 BEEG)

- **Mutterschaftsgeld der Krankenkasse und Arbeitgeberzuschuss** ab dem Tag der Geburt: volle, taggenaue Anrechnung, **kein** Freibetrag (§ 3 Abs. 1 S. 1 Nr. 1, S. 2). Mutterschaftsgeld des Bundesamts für Soziale Sicherung (§ 19 Abs. 2 MuSchG, max. 210 €) wird nicht angerechnet. [P]
- Schutzfrist nach der Geburt: acht Wochen, zwölf bei Früh- und Mehrlingsgeburten und auf Antrag bei Behinderung des Kindes (§ 3 Abs. 2 MuSchG). Kassenleistung und Zuschuss zusammen entsprechen dem bisherigen Nettolohn, also mehr als dem Elterngeld. Folge: 1. LM = 0 €, 2. LM nur wenige Tage. [P/E]
- Diese Monate **gelten als verbrauchte Basismonate** der Mutter (§ 4 Abs. 4 S. 3). Von „12 Monaten Elterngeld“ werden faktisch rund zehn ausgezahlt. [P]
- **Elterngeld für ein älteres Kind und andere Lohnersatzleistungen** (Arbeitslosengeld, Krankengeld, Renten; Nr. 4, 5): angerechnet, soweit das Elterngeld über 300 € (Plus 150 €) liegt; Minderung um je 1/12 pro Monat mit dieser Leistung im Bemessungszeitraum. [P]
- Grundsicherungsgeld, BAföG und BAB mindern das Elterngeld nicht (RL 3). [P]

**Verdikt:** Das Modul soll den **normalen Bezugsmonat** (ab dem 3. LM) rechnen und bei Mutterschaftsgeldbezug ausdrücklich sagen, dass in den ersten acht Wochen kaum Elterngeld fließt. Andere Lohnersatzleistungen nach der Geburt → Betrag `nicht_pruefbar`.

---

## F6. Dauer, Varianten, Antrag (§§ 4 bis 4c, 7 BEEG)

| Fall | Basismonate | Fundstelle |
|---|---|---|
| Ein Elternteil | max. 12, mindestens 2 LM | § 4 Abs. 2, 4 |
| Beide Eltern zusammen | 12, **+2** nur wenn bei einem Elternteil in 2 LM Erwerbseinkommen wegfällt | § 4 Abs. 3 |
| Beide ohne Erwerbseinkommen vorher | 12 (24 Plus) | RL 4.3.2.1 |
| Nur einer hatte Einkommen | 14, wenn **dieser** die Einkommensminderung hat und Monate nimmt | RL 4.3.2.1 |
| Alleinerziehend | 14, nur bei § 24b-EStG-Voraussetzungen, anderer Elternteil wohnt nicht mit, **und** Einkommensminderung in 2 LM | § 4c Abs. 1 |
| Alleinerziehend ohne Voreinkommen | 12 | § 4c Abs. 1 |
| Geburt mind. 6/8/12/16 Wochen zu früh | 13/14/15/16 (+2) | § 4 Abs. 5 |

- Lebt das Kind mindestens zu einem Drittel auch beim anderen Elternteil, entfallen die Zusatzmonate der Alleinerziehenden (RL 4c.1.1). [P]
- 1 Basismonat = 2 Plus-Monate. Basis nur bis zum 14. LM, Plus bis zum 32. LM, ab dem 15. LM lückenlos (von zumindest einem Elternteil). Bei Frühgeburt verschieben sich 14. und 15. LM um ein bis vier Monate (§ 4 Abs. 5). [P]
- **Gleichzeitiger Basisbezug** (§ 4 Abs. 6): nur in **einem** der ersten zwölf LM. Ausnahmen: Mehrlinge, Frühgeburt (mind. sechs Wochen), Neugeborenes mit Behinderung, Geschwisterkind mit Behinderung (Geschwisterbonus). Plus darf unbeschränkt parallel bezogen werden. Gilt für Geburten **ab 1.4.2024** (§ 28 Abs. 1a), nicht erst seit 2026. [P]
- **Partnerschaftsbonus** (§ 4b): beide gleichzeitig 24 bis 32 Stunden, 2 bis 4 aufeinanderfolgende Plus-Monate je Elternteil. Alleinerziehende erhalten ihn allein (§ 4c). [P]
- **Antrag** (§ 7 Abs. 1): schriftlich, rückwirkend *„nur für die letzten drei Lebensmonate vor Beginn des Lebensmonats geleistet, in dem der Antrag auf Elterngeld eingegangen ist“*. **Lebensmonate, nicht Kalendermonate.** [P]

**Verdikt:** Die Dauer gehört als Hinweis in den Report („bis zu 12 Monate für dich, zusammen bis zu 14, wenn …“), nicht als harte Zahl.

---

## F7. Reform (RegE, BT-Drs. 21/9748)

**Verfahren:** Kabinett November 2026; Zuleitung an den Bundesrat 19.11.2026 als besonders eilbedürftig; BT-Drucksache 11.12.2026; Bundesrat, erster Durchgang, 18.12.2026 (TOP 29). Eine Lesung im Bundestag wurde nicht gefunden. Inkrafttreten laut Art. 11 am **1.11.2027**. [P]

**Übergang** (§ 27 Abs. 1c n.F.): *„Für die nach dem 30. April 2025 und vor dem 1. November 2027 geborenen oder mit dem Ziel der Adoption aufgenommenen Kinder ist dieses Gesetz in der bis zum 31. Oktober 2027 geltenden Fassung weiter anzuwenden.“* [P]

**Weitere Inhalte** (neben der Wertetabelle): Bemessungszeitraum wird das Kalenderjahr vor der Geburt **einschließlich sonstiger Bezüge**; Geschwisterbonus läuft bis zum Bezugsende; Alleinerziehende bis 14 Monate, davon acht zu 80 %; Partnerschaftsbonus und Parallelbeschränkung entfallen. [P]

**Was sich noch ändern kann:** Die BR-Ausschüsse empfehlen u. a. eine Grenze von 200.000 € zvE und lehnen die 80/50-Staffel ab. Sie schlagen außerdem vor, Empfängern von SGB II/XII, KiZ und AsylbLG ohne Voreinkommen gar kein Elterngeld mehr zu zahlen (675/1/26). Das sind Empfehlungen, kein Beschluss. [P]

**Verdikt für den Code:**
- Keine RegE-Werte in die Konstanten.
- Geburt ab 1.11.2027 → `nicht_pruefbar`, Text: „Für Geburten ab November 2027 ist eine Reform geplant, aber noch nicht beschlossen.“
- `vorbehalte` in `2027-01`: `pruefenAb: '2026-12-19'` (Ergebnis Bundesrat) und ein späterer Eintrag, z. B. `'2027-07-01'` („BEEG-Reform verkündet? Verzweigung nach Geburtsdatum einbauen“).

---

## F8. Fälle, in denen das Modul nicht rechnen darf

| Fall | Ergebnis | Grund |
|---|---|---|
| Geburt ab 1.11.2027 | `nicht_pruefbar` | RegE nicht verabschiedet |
| Kind im 15. bis 17. LM, bisher kein Antrag | `vielleicht`: nur noch rückwirkend für LM bis zum 14. | §§ 4 Abs. 1, 7 Abs. 1 (drei LM Rückwirkung; mind. 2 LM Bezug nötig, im 17. LM also meist zu spät) [E] |
| Kind ab 18. LM, kein laufender Plus-Bezug eines Elternteils | `nein` (Ausnahme Frühgeburt: Fenster bis zu vier LM länger) | § 4 Abs. 1, 5; § 7 Abs. 1 |
| Kind älter als 32 LM | `nein` | § 4 Abs. 1 |
| Mehr als 32 Stunden, keine Berufsausbildung, keine Tagespflege | `nein` | § 1 Abs. 6 |
| zvE über 175.000 € | `nein` | § 1 Abs. 8 |
| zvE „weiß nicht“ | `vielleicht` (`imGrenzbereich`) mit Hinweis auf den Steuerbescheid | Datenlücke, aber kein Ausschluss |
| Nicht-EU ohne sicher passenden Titel | `nicht_pruefbar` | § 1 Abs. 7 |
| Selbstständig oder Mischeinkünfte | Anspruch dem Grunde nach ja, **Betrag offen**; sicher sind mindestens 300 € | §§ 2b Abs. 2, 3; 2d |
| Einkommen aus dem Ausland, Grenzgänger, internationale Organisation | `nicht_pruefbar` | §§ 2 Abs. 1, 2e Abs. 7, 3 Nr. 3 |
| Andere Lohnersatzleistung nach der Geburt, Elterngeld für älteres Kind | `nicht_pruefbar` (Betrag) | § 3 Abs. 1 Nr. 4, 5 |
| Adoption, Pflegekind, Verwandte, Vaterschaft ungeklärt | `nicht_pruefbar` | § 1 Abs. 3, 4 |
| Netto vor der Geburt zwischen 0 und 1.000 € | Spanne ±70 € | F4 |
| Netto ab 1.000 € bis unter 2.900 € | Spanne ±30 € | F4 |

`nicht_pruefbar` trägt heute keinen Betrag. Bei Selbstständigen muss „mindestens 300 €“ daher im Begründungstext stehen.

**Grenzbereich:** SPEC.md 6.3.1 sagt zu Elterngeld „kein Grenzbereich, die Formel ist exakt“, und 6.5.2 führt es als `detailliert`. Das stimmt nur für die Formel, **nicht** für die Eingabe E. Vorschlag: `genauigkeit: 'grob'` mit eigener `unschaerfe`, Punktbetrag nur in den zwei sicheren Fällen. `unschaerfe` hängt heute nur an den Konstanten, nicht am Einzelfall; die einfachste Lösung ohne Umbau ist einheitlich ±70 €.

Der Mindestbetrag ist zugleich gesetzliche **Untergrenze der Spanne** (300 €, Plus 150 €), 1.800 € (+ Zuschläge) die Obergrenze. `toResult` kappt bisher nicht.

---

## F9. Zusammenspiel mit dem Orchestrator

### Wie die Zielleistungen Elterngeld zählen

| Ziel | Regel | Freibetrag | Fundstelle |
|---|---|---|---|
| Neue Grundsicherung (SGB II) | Einkommen des Elternteils | `min(E, 300)`; Plus: die Hälfte, max. 150 €; danach 30 € Versicherungspauschale | § 10 Abs. 5 BEEG; FW Rz. 11.48-11.52; § 6 Abs. 1 Nr. 1 GrusiGV |
| Grundsicherung (SGB XII) | dto. | wie SGB II (ohne die Pauschale der GrusiGV) | § 10 Abs. 5 BEEG; § 82 SGB XII |
| KiZ, Einkommensanrechnung | „anderes Einkommen“, mindert zu **100 %** (nicht 45 %) | wie SGB II | § 10 Abs. 5 BEEG; DA-KiZ C.3.2.1.3 |
| KiZ, Mindesteinkommen 900/600 € | *„in voller Höhe zu berücksichtigen“* | **keiner** | DA-KiZ C.1 Abs. 2 |
| Wohngeld | Teil des Jahreseinkommens | 300 € unabhängig vom Voreinkommen, Plus 150 €, × Zahl der Mehrlinge | § 14 Abs. 2 Nr. 6 WoGG (*„§ 10 des Bundeselterngeld- und Elternzeitgesetzes bleibt unberührt“*) |
| UVG, 600-€-Test ab 12 Jahren | zählt | der nach § 10 Abs. 5 BEEG freie Teil zählt **nicht** mit | UVG-RL 1.7.4 |

Alle Zeilen [P] (UVG-Zeile über die UVG-Recherche geprüft).

**Wortlaut § 10 Abs. 5 S. 2:** Elterngeld und angerechnete Einnahmen bleiben *„in Höhe des nach § 2 Absatz 1 berücksichtigten Einkommens aus Erwerbstätigkeit vor der Geburt bis zu 300 Euro im Monat als Einkommen unberücksichtigt“*. Ohne Voreinkommen ist der Mindestbetrag also **voll** Einkommen. [P]

**Amtliches Beispiel** (FW zu Rz. 11.50): Voreinkommen 250 €, Elterngeld 300 € → 300 − 250 = 50 €, − 30 € Pauschale = **20 €** Anrechnung. [P]

**Mutterschaftsgeld** nach § 19 MuSchG ist in SGB II, SGB XII und KiZ voll frei (§ 11a Abs. 1 Nr. 6 SGB II, § 82 Abs. 1 SGB XII), verbraucht aber den 300-€-Freibetrag des Elterngeldes (RL 10.5.3: 120 € Mutterschaftsgeld + 310 € Elterngeld → noch 180 € frei, 130 € angerechnet). [P]

**Keine Vervielfachung bei Mehrlingen** in SGB II/XII/KiZ, denn § 10 Abs. 4 gilt dort nicht (RL 10.5.2). [P]

**Wohngeld 2027:** Der Gesetzentwurf ersetzt in § 14 Abs. 2 nur Nr. 2 und Nr. 8 ff.; Nr. 6 bleibt (BT-Drs. 21/8284 Art. 1 Nr. 9). [P]

**Rangfolge:** Elterngeld ist gegenüber dem SGB II vorrangig zu beantragen (§ 12a SGB II). Die Wahl zwischen Basis und Plus darf das Jobcenter nicht einschränken (RL 10.5.1). Elterngeld selbst hängt von keiner anderen Leistung des Checkers ab; der Anrechnungsgraph bleibt **zyklenfrei**. [P/E]

### Was im Code fehlt

1. **Regeln:** `elterngeld → buergergeld`, `→ kinderzuschlag`, `→ wohngeld`, `→ unterhaltsvorschuss` (nur 600-€-Test), später `→ grundsicherung`.
2. **Freibetrag:** `anteil` ist ein Faktor. Nötig ist ein Betrag je Ziel. Kleinste Lösung: Das Elterngeld-Modul liefert zwei fertige Zusatzwerte (frei nach Abs. 1, frei nach Abs. 5), die Regel nennt, welcher abzuziehen ist.
3. **Brutto und Netto getrennt:** `mitAnrechnung` addiert denselben Betrag auf `bruttoMonatlichCent` und `nettoMonatlichCent`. Für den KiZ muss ins Brutto das **volle** Elterngeld, ins Netto nur der Teil über dem Freibetrag.
4. **Systemgruppe:** `elterngeld` steht in der Gruppe `familienleistung`; `system.test.ts:20` verlangt, dass es bei `existenzsicherungUndWohnen` nicht mitgerechnet wird. Ohne Elterngeld als Quelle wären NG, KiZ und Wohngeld für Eltern mit Baby aber zu hoch. Es muss dort zumindest als Quelle gerechnet werden.
5. **Doppelzählung:** `arten.sonstigeCent` nennt heute „Elterngeld“ als Beispiel. Wer es schon bezieht und dort einträgt, würde doppelt belastet, und der Freibetrag fehlt schon heute. Nötig: „Bekommst du schon Elterngeld?“ und ein getrennter Betrag.
6. **Unklarer Betrag:** Ist das Elterngeld `nicht_pruefbar`, dürfen die Zielmodule es nicht still mit 0 ansetzen. Sie brauchen den Hinweis „Elterngeld nicht eingerechnet, der Betrag fällt eher niedriger aus“.
7. **Zeitraum:** Elterngeld ist befristet. Das Wohngeld rechnet mit dem zu erwartenden Jahreseinkommen, der KiZ mit dem Durchschnitt der **sechs Monate vor** dem Antrag (DA-KiZ C.3.2.1). Eine Monatsbetrachtung × 12 ist eine Vereinfachung und im Report zu nennen.
8. Die Vorrang-/Vermeidungsprüfung bleibt unberührt (`berechnungsart: 'lohnersatz'`), wie in `orchestrator.md` vorgesehen.

---

## Nötige Eingaben

**Schon vorhanden:** Geburtsdatum des Kindes und der Geschwister, Behinderung (`hasDisability`), Haushaltstyp, Rollen, Wohnsituation, aktuelles Einkommen, `pruefungsStichtag`. Daraus ableitbar: Alter in Lebensmonaten, Geschwisterbonus, Mehrlinge (gleiches Geburtsdatum, gleiche Eltern; bestätigen lassen), Annahme „alleinerziehend“.

**Neu, kleinste ehrliche Menge:**

| # | Frage | Typ | Wozu |
|---|---|---|---|
| 1 | Wie hoch war dein monatliches Netto aus Arbeit im Schnitt der 12 Monate vor dem Geburtsmonat? Ohne Monate im Mutterschutz, ohne Weihnachts-/Urlaubsgeld, Boni und steuerfreie Zuschläge. Kein Einkommen: 0 | Cent | § 2 |
| 2 | Warst du in dieser Zeit (auch) selbstständig oder hattest Einkommen aus dem Ausland? | ja/nein | `nicht_pruefbar` |
| 3 | Lag euer zu versteuerndes Einkommen im Kalenderjahr vor der Geburt zusammen über 175.000 €? | ja/nein/weiß nicht | § 1 Abs. 8 |
| 4 | Wie viele Stunden pro Woche arbeitest du, während du Elterngeld bekommst? | Zahl | § 1 Abs. 6 |
| 5 | Nur wenn über 0: Wie viel verdienst du dann netto im Monat? | Cent | § 2 Abs. 3 |
| 6 | Basiselterngeld oder ElterngeldPlus? | Auswahl | § 4a |
| 7 | Bekommst du nach der Geburt Mutterschaftsgeld, Arbeitslosengeld, Krankengeld oder schon Elterngeld? | Mehrfachauswahl | §§ 3, 10 |
| 8 | Staatsangehörigkeit EU/EWR/Schweiz oder unbefristeter Aufenthalt? | ja/nein | § 1 Abs. 7 |

Optional, nur für die Dauer: „Nimmt der andere Elternteil auch Elterngeld?“ und „War das Kind mindestens sechs Wochen zu früh?“ Für beides genügt ein Hinweistext.

**Entbehrlich aus der Spec:** `zuVersteuerndesEinkommenVorjahr` als Betrag, `istAlleinerziehend`, `anzahlWeitererKinderUnter3Jahren`, `hatKindMitBehinderung`, `geburtsdatumKind` (Haushalt). Ungeborene Kinder: Es fehlt ein Feld für den errechneten Termin; ohne dieses kann das Modul erst nach der Geburt rechnen.

---

## Korrekturen an elterngeld.md

| # | Spec sagt | Gesetz sagt | Quelle |
|---|---|---|---|
| 1 | Geschwisterbonus bei `anzahlWeitererKinderUnter3Jahren >= 2` | **ein** weiteres Kind unter 3 oder **zwei** weitere unter 6; das Neugeborene zählt mit | § 2a Abs. 1; RL 2a.1.2 |
| 2 | Geschwisterbonus bei jedem Kind mit Behinderung | Behinderung hebt nur die Altersgrenze auf 14 Jahre | § 2a Abs. 2 S. 3 |
| 3 | Eingabe „Nettoeinkommen“ direkt als Bemessungsgröße | Elterngeld-Netto: ohne Einmalzahlungen, minus 102,50 €, pauschale Abzüge | §§ 2c-2f |
| 4 | Betrag unabhängig vom Einkommen im Bezug | Satz × Unterschiedsbetrag, Voreinkommen max. 2.770 € | § 2 Abs. 3 |
| 5 | Plus = immer `monatsbetrag / 2` | Hälfte ist der **Deckel**; mit Teilzeit eigene Differenzrechnung | § 4a Abs. 2 |
| 6 | Plus höchstens 900 € | mit Geschwisterbonus bis 990 €, mit Mehrlingen mehr | § 4a Abs. 2; RL-Beispiel |
| 7 | Parallelbezug ist „Reform 2026“ | gilt für Geburten ab **1.4.2024**; Ausnahme Geschwisterkind mit Behinderung fehlt; Plus ist frei | § 4 Abs. 6; § 28 Abs. 1a |
| 8 | 14 Monate, sobald der Partner zwei Monate nimmt | zusätzlich Einkommensminderung in 2 LM nötig; beide ohne Voreinkommen: 12 | § 4 Abs. 3; RL 4.3.2.1 |
| 9 | Alleinerziehend → 14 | nur mit § 24b-EStG-Voraussetzungen **und** Einkommensminderung | § 4c Abs. 1 |
| 10 | `basisMonate` gilt auch für eine Person | 14 gehört dem Paar, ein Elternteil max. 12 (Ausnahmen § 4c, Frühgeburt) | § 4 Abs. 4 |
| 11 | Partnerschaftsbonus addiert eine Konstante „2-4“ | zwei bis vier Monate **je Elternteil**, beide 24-32 h gleichzeitig | § 4b |
| 12 | „unter 175.000 €“, im Kalenderjahr vor der Geburt | entfällt erst bei „mehr als“ 175.000 € (Pseudocode `<=` ist richtig); letzter abgeschlossener Veranlagungszeitraum | § 1 Abs. 8 |
| 13 | Für Plus gelten andere Stundenregeln | gleiche 32 h; nur der Partnerschaftsbonus hat 24-32 h | §§ 1 Abs. 6, 4b |
| 14 | „aktuelle Reformregeln ab 1.4.2025, Verschärfung ab 2026“ | ab 1.4.2025 nur die 175.000-€-Grenze; 2026 keine Verschärfung; nächste Reform geplant ab 1.11.2027 | § 28 Abs. 5; BT-Drs. 21/9748 |
| 15 | Aufenthaltstitel, Mindestbezug 2 LM, Altersfenster 14./32. LM, Frühgeburt fehlen | siehe F1, F6 | §§ 1 Abs. 7, 4 |
| 16 | Mutterschaftsgeld „im MVP nicht abgebildet“ | muss mindestens als Hinweis erscheinen, sonst sind die ersten zwei LM falsch | § 3 Abs. 1 |
| 17 | Rückwirkung „3 Monate“ | drei **Lebensmonate** vor dem LM des Antrags | § 7 Abs. 1 |
| 18 | „wird vom Orchestrator nicht angefasst“ | stimmt für den Vorrang, nicht für die Anrechnung | § 10 BEEG |
| 19 | `geburtsdatumKind: Date` | Projektkonvention: ISO-String; Feld existiert schon | Repo |

**SPEC.md 6.3.1/6.5.2:** „kein Grenzbereich, die Formel ist exakt“ und `detailliert` sind nicht haltbar (F4, F8).

**In der Spec richtig:** Ersatzrate mit 2-€-Schritten und Eckpunkten 340/1.000/1.200/1.240 €, 300 und 1.800 €, 10 % und 75 €, 300 € je Mehrling, 32 Stunden, 175.000 €.

---

## Rechenweg (korrigiert)

```
wenn Geburt >= 2027-11-01                     -> nicht_pruefbar
LM = Lebensmonat des Kindes am Stichtag;  LM > 32 -> nein;
         LM >= 18 und kein laufender Plus-Bezug -> nein;  LM 15-17 -> vielleicht (nur rückwirkend, F8)
Stunden > 32 (ohne Ausnahme) oder zvE > 175.000 -> nein
Selbstständig / Ausland / Titel unklar / anderer Lohnersatz -> nicht_pruefbar

E      = max(0, NettoVorher − 102,50)
satz‰  = E < 1000 ? min(1000, 670 + floor((1000 − E)/2))
       : E > 1200 ? max(650, 670 − floor((E − 1200)/2)) : 670
ohne   = clamp(runde(min(E, 2770) × satz), 300, 1800)
bonus  = Geschwister ? max(runde(ohne × 10 %), 75) : 0
basisOhne = ohne + bonus + 300 × (mehrlinge − 1)

mit Einkommen im Bezug:
  Enach  = max(0, NettoNachher − 102,50);  diff = max(0, min(E, 2770) − Enach)
  Basis: clamp(runde(diff × satz), 300, 1800) + Bonus darauf + Mehrlingszuschlag
  Plus : min(runde(basisOhne / 2), max(runde(diff × satz), 150) + Bonus (min. 37,50) + 150 × (mehrlinge − 1))
ohne Einkommen:  Basis = basisOhne;  Plus = runde(basisOhne / 2)
```

---

## Testfälle (von Hand gerechnet)

E ist das Elterngeld-Netto. TV1 enthält den Schritt vom Netto zu E, die übrigen setzen direkt bei E an. Alle Geburten liegen vor dem 1.11.2027, die Werte gelten daher für beide Konstantensätze.

**TV1: Normalfall, Näherung.** Geburt 10.5.2026, Netto vorher 1.850,00 €, keine Arbeit im Bezug.
E = 1.850 − 102,50 = 1.747,50. Über 1.240 → 65 %. 1.747,50 × 0,65 = 1.135,875 → **1.135,88 €** Basis. Plus: 1.135,88 / 2 = **567,94 €**. Anzeige bei ±30 €: rund 1.100 bis 1.170 €.

**TV2: Geringverdienst.** E = 680,00. (1.000 − 680) / 2 = 160 Schritte → 67 + 16 = 83,0 %. 680 × 0,83 = **564,40 €** Basis, **282,20 €** Plus.

**TV3: Teilzeit, Basis gegen Plus** (RL-Beispiel). E = 2.000, im Bezug 900. Satz 65 %.
Differenz 1.100 × 0,65 = **715,00 €** Basis. Ohne Einkommen wären es 1.300, Deckel Plus = 650. min(715; 650) = **650,00 €** Plus.

**TV4: Teilzeit mit geringem Voreinkommen** (RL-Beispiel). E = 520, im Bezug 337,50. Satz: 480/2 = 240 Schritte → 91 %. Differenz 182,50 × 0,91 = 166,075 → 166,08. Basis: Mindestbetrag **300,00 €**. Plus: Deckel 473,20/2 = 236,60; 166,08 liegt über 150 → **166,08 €**.

**TV5: Höchstbetrag und Geschwisterbonus.** E = 2.770, ein Geschwisterkind mit 2 Jahren.
2.770 × 0,65 = 1.800,50 → gekappt 1.800. Bonus 10 % = 180. Basis **1.980,00 €**, Plus **990,00 €** (mehr als 900). Mit 1.300 € Einkommen im Bezug: 1.470 × 0,65 = 955,50 + 95,55 = 1.051,05, Plus min(1.051,05; 990) = **990,00 €** (RL-Beispiel).
*Gegenprobe Spec-Fehler 1:* Die alte Bedingung (zwei weitere unter 3) ergäbe hier 0 € Bonus.

**TV6: Zwillinge ohne Voreinkommen, Anrechnung.** E = 0. Basis 300 + 300 = **600,00 €**, Plus **300,00 €**.
Neue Grundsicherung: Freibetrag min(0; 300) = 0 → 600 − 30 = **570 €** Anrechnung. Wohngeld: Freibetrag 300 × 2 = 600 → **0 €**.

**TV7: Freibetrag nach Voreinkommen** (Beispiel FW Rz. 11.50). E = 250. Satz 100 % → 250, Mindestbetrag **300,00 €**.
Neue Grundsicherung: 300 − 250 = 50 − 30 = **20 €**. KiZ-Mindesteinkommen: **300 €** zählen voll. KiZ-Anrechnung: 50 € vor Pauschale. Wohngeld: 300 − 300 = **0 €**. Das sind vier verschiedene Werte aus einem Elterngeld.

**TV8: Voreinkommen über der Kappung, Teilzeit.** E = 3.500, im Bezug 2.000. min(3.500; 2.770) − 2.000 = 770 × 0,65 = **500,50 €**, Basis und Plus gleich (Deckel Plus 900). Ohne Kappung käme fälschlich 975 € heraus.

**TV9: Kein Einkommensverlust.** E = 1.000, im Bezug 1.100, 25 Stunden. Differenz negativ → Mindestbetrag: Basis **300,00 €**, Plus **150,00 €**. Status `ja`, nicht `nein`.

**TV10: Mutterschaftsgeld im 2. Lebensmonat.** Geburt 10.3.2027, Elterngeld 1.135,88 €, Schutzfrist acht Wochen bis 5.5.2027.
1. LM (10.3.-9.4.): voll gedeckt → 0 €. 2. LM (10.4.-9.5.) hat 30 Tage, davon 26 mit Mutterschaftsgeld, 4 ohne: 1.135,88 × 4/30 = **151,45 €**. Ab dem 3. LM 1.135,88 €.

**TV11: Grenzen.**
- zvE genau 175.000 € → kein Ausschluss; 175.000,01 € → `nein`.
- 32 Stunden → ja; 33 Stunden → `nein`.
- Geburt 31.10.2027 → geltendes Recht; 1.11.2027 → `nicht_pruefbar`.
- E = 999,00 → 67,0 %; 998,00 → 67,1 %; 996,01 → 67,1 %; 389 → 97,5 %; 340 → 100 %; 1.210 → 66,5 %; 1.240 → 65 %.

**TV12: Drei Kinder.** Neugeborenes, Geschwister 4 und 5 Jahre, E = 1.500: 975,00 + 97,50 = **1.072,50 €** (drei Kinder unter 6). Nur ein Geschwister mit 4 Jahren → kein Bonus, **975,00 €**. Dieses eine Geschwister mit Behinderung → zwei Kinder unter der jeweiligen Altersgrenze → Bonus, **1.072,50 €**.

Nachgerechnet wurden TV1 bis TV9 und der Grundfall von TV12 zusätzlich mit einem Skript, nicht TV10 und TV11.

---

## Offene Punkte

| # | Frage | Was sie klären würde | Folge bis dahin |
|---|---|---|---|
| 1 | Wird der RegE beschlossen, mit welchen Werten und welchem Stichtag? | BR-Beschluss 18.12.2026, Beschlussempfehlung des BT-Ausschusses, BGBl. | Geburt ab 1.11.2027 `nicht_pruefbar` |
| 2 | Verwenden die Elterngeldstellen für Geburten 2026 wirklich den PAP vom 22.11.2024 (GFB 11.784 €)? | Rundschreiben des BMBFSFJ oder amtlicher Elterngeldrechner mit einem Testfall (3.000 € Brutto, StKl I, ohne Kirchensteuer: E = 1.952,50 € nach altem PAP) | wenige Euro, in der Spanne enthalten |
| 3 | Gelten die FW-Beispiele zum Elterngeld unter dem seit 1.7.2026 geltenden SGB II unverändert? | neue Fassung der FW §§ 11-11b | § 10 Abs. 5 BEEG und § 11a SGB II sind geltend geprüft; Risiko gering |
| 4 | Abgleich der ±-Werte mit echten Bescheiden | amtlicher Rechner auf familienportal.de mit fünf bis zehn Fällen; wurde **nicht** gemacht | Spanne bleibt eigene Rechnung |
| 5 | Welcher Wert der Spanne geht in NG/KiZ/Wohngeld ein? | Produktentscheidung | Vorschlag: rechnerische Mitte, Zielergebnis mit Hinweis |
| 6 | Sollen ungeborene Kinder prüfbar sein? | Produktentscheidung (Feld „errechneter Termin“) | erst nach der Geburt prüfbar |
| 7 | Zählt das Elterngeld im Wohngeld bei kürzerem Bezug nur anteilig? | WoGVwV zu §§ 14, 15 WoGG (nicht gelesen) | Monatswert × 12, im Report als Vereinfachung nennen |
| 8 | Landesleistungen (z. B. Landeserziehungsgeld, Bayerisches Familiengeld) | Landesrecht, nicht geprüft | nicht abgebildet, kein Hinweis auf Vollständigkeit geben |
