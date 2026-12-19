# Unterhaltsvorschuss (UhVorschG), Rechts- und Konstanten-Recherche

Stand der Recherche: 15.12.2026. Es wurde keine Datei im Repo geändert außer dieser (gitignored).
Grundsatz: Jeder Wert unten ist gegen eine Primärquelle geprüft oder ausdrücklich als nicht geprüft / Vorbehalt markiert.

## Geprüfte Primärquellen

| Kürzel | Quelle | Stand |
|---|---|---|
| GII-UVG | gesetze-im-internet.de/uhvorschg (Gesamttext, §§ 1–12) | „zuletzt geändert durch Art. 44 G v. 2.12.2024 I Nr. 387“. Weder das 13. SGB-II-ÄndG (BGBl. 2026 I Nr. 107, „Neue Grundsicherung“) noch das HBG 2027 (BR-Drs. 688/26) ändern das UVG (Volltextsuche beider Texte: kein Artikel zum UVG) |
| BGB | `bgb/__1612a.html`, `__1612b.html` | geltend |
| MinUhV | `minuhv/BJNR218800015.html`; dort Stand „Art. 1 V v. 14.12.2026 I Nr. 376“, der Textkörper zeigt aber noch die Fassung 2025/2026 (GII hat noch nicht konsolidiert) | geltend |
| 8. MinUhV-ÄndV | **Achte Verordnung zur Änderung der Mindestunterhaltsverordnung vom 14.12.2026, BGBl. 2026 I Nr. 376** (recht.bund.de, PDF „Regelungstext“, MD5 aa2326eb…149d geprüft). In Kraft 1.1.2027 (Art. 2) | **verkündet** |
| UVG-RL | Richtlinien zur Durchführung des UVG, BMBFSFJ, „in der ab 1. Januar 2026 geltenden Fassung, Stand 12. Dezember 2025“ (Deckblatt BMBFSFJ). Abgerufen von tacheles-sozialhilfe.de (Drittanbieter-Hosting; auf bmbfsfj.de nicht gefunden) | Verwaltungsvorschrift |
| GII-SGB2 | `sgb_2/__5`, `__9`, `__11`, `__11a`, `__12a` | geltend (nach 13. SGB-II-ÄndG) |
| GrusiGV | `algiiv_2008/__6.html` (§ 6 Abs. 1 Nr. 1 und Nr. 2) | geltend |
| FW-SGB2 | Fachliche Weisungen §§ 11–11b SGB II, BA Zentrale, Stand 24.10.2024 (Rz. 11.40, 11.44, 11.125, 11.126) | Verwaltungsanweisung, vor dem 1.7.2026; § 11 SGB II wurde durch die Reform nicht geändert |
| GII-BKGG | `bkgg_1996/__6a.html` (Abs. 3) | geltend (Stand wie kinderzuschlag-recherche-2026-12.md) |
| DA-KiZ | Durchführungsanweisung KiZ, Stand 20.02.2026, C.2.2.1 Abs. 1, 3, 6–8 | Verwaltungsanweisung |
| GII-WoGG | WoGG-XML (Stand „Art. 11 Abs. 8 G v. 16.4.2026 I Nr. 107“), §§ 14, 16, 17 | 2026 geltend |
| WoGG 2027 | WoGG-Vereinfachungsgesetz, Beschlussempfehlung BT-Drs. 21/9694 (Art. 1 Nr. 3, Nr. 9) | **nicht verkündet** (Bundesrat 18.12.2026) |
| 15./16. EMB | BT-Drs. 20/13550 und 21/9545, Übersicht 4 (nur Gegenrechnung Mindestunterhalt) | Bericht der BReg |
| UVG-Reform-Entwurf | BMBFSFJ-Seite „Entwurf eines Gesetzes zur Verbesserung des Unterhaltsrückgriffs nach dem Unterhaltsvorschussgesetz (UVG)“, 18.11.2026 (Kabinettsbeschluss); Pressemitteilung BMBFSFJ vom selben Tag | **Regierungsentwurf, keine Drucksache gefunden, nicht verkündet** |

Sekundärquellen nur als Gegenprobe (nicht als Wertebasis verwendet): einfach-elterngeld.de, smartunterhalt.de, AWO, buerger-geld.org, verbandsbuero.de (alle zur Reform 2026/2027).

---

## Übersicht aller Werte

| Wert | 2026 | 2027 | Fundstelle | Status |
|---|---|---|---|---|
| Mindestunterhalt 1. Altersstufe (0–5) | **486 €** | **497 €** | § 2 Abs. 1 UVG i.V.m. § 1612a Abs. 1 S. 3 Nr. 1 BGB, § 1 Nr. 1 MinUhV | 2026 verifiziert; 2027 verifiziert (BGBl. 2026 I Nr. 376, verkündet) |
| Mindestunterhalt 2. Altersstufe (6–11) | **558 €** | **571 €** | dto. Nr. 2 | dto. |
| Mindestunterhalt 3. Altersstufe (12–17) | **653 €** | **669 €** | dto. Nr. 3 | dto. |
| Kindergeldabzug (erstes Kind, voll) | 259 € | 267 € **oder** 259 € | § 2 Abs. 2 UVG i.V.m. § 66 EStG / § 6 BKGG; UVG-RL 2.3 | 2026 verifiziert; 2027 **Vorbehalt** EStRefG 2027 (wie `2027-01.ts`) |
| UVG-Zahlbetrag 0–5 | **227 €** | 230 € (KG 267) / 238 € (KG 259) | Differenz; UVG-RL 2.1 Abs. 4 (2026) | 2026 verifiziert; 2027 Vorbehalt nur über Kindergeld |
| UVG-Zahlbetrag 6–11 | **299 €** | 304 € / 312 € | dto. | dto. |
| UVG-Zahlbetrag 12–17 | **394 €** | 402 € / 410 € | dto. | dto. |
| Altersgrenze ohne Zusatzvoraussetzung | unter 12 | unter 12 | § 1 Abs. 1 Nr. 1 UVG | verifiziert |
| Altersgrenze insgesamt | unter 18 | unter 18 | § 1 Abs. 1a S. 1 UVG | verifiziert; **keine Absenkung auf 16** in Gesetz oder Regierungsentwurf |
| Mindesteinkommen Elternteil (ab 12, Alternative Nr. 2) | 600 € brutto (SGB-II-Einkommen ohne § 11b-Abzug, ohne Kindergeld) | 600 € | § 1 Abs. 1a S. 1 Nr. 2 UVG; UVG-RL 1.7.4 | verifiziert; Regierungsentwurf will 105 % der Minijob-Grenze, **Vorbehalt** (Datum offen) |
| Anrechnung Unterhalt anderer Elternteil, Waisenbezüge | 100 % (netto) | 100 % | § 2 Abs. 3 UVG; UVG-RL 2.4.1 | verifiziert |
| Anrechnung Kindeseinkommen (kein Besuch allgemeinbildender Schule) | 50 % nach Abzug 1/12 AN-Pauschbetrag (102,50 €) und ggf. 100 € Ausbildungspauschale | dto.; AN-Pauschbetrag 1/12 von 1.430 € (119,17 €) **wenn** EStRefG verkündet, sonst 102,50 € | § 2 Abs. 4 UVG; UVG-RL 2.5.4 | 2026 verifiziert; 2027 Vorbehalt EStRefG |
| Rundung | Auszahlbetrag auf volle Euro **aufrunden** | dto. | § 9 Abs. 3 S. 2 UVG; UVG-RL 2.5.4.4 (146,25 → 147) | verifiziert |
| Bagatellgrenze | unter 5 € keine Zahlung | dto. | § 9 Abs. 3 S. 3 UVG | verifiziert (Reihenfolge Rundung/Grenze: Auslegung, siehe F3) |
| Höchstdauer | keine (72-Monats-Grenze entfallen) | keine | § 3 UVG („bis zum Entfallen des Anspruchs“); § 12 UVG (Reform 1.7.2017) | verifiziert |
| Höchsteinkommensgrenze Elternteil | keine | keine | — | Regierungsentwurf: 40.000 € zvE (+10.000 € je weiteres Kind) **ab 2029**; Vorbehalt |
| Mitbetreuung durch anderen Elternteil, die UVG ausschließt | ab 40 % Betreuungszeit | dto. | § 1 Abs. 1 Nr. 2 UVG („bei einem seiner Elternteile lebt“); UVG-RL 1.3.1 Abs. 3 (BVerwG 5 C 9.22 v. 12.12.2023) | Verwaltungsvorschrift, verifiziert |
| WoGG-Fundstelle UVG | § 14 Abs. 2 **Nr. 21** WoGG | § 14 Abs. 2 **Nr. 15** WoGG n.F. | GII-WoGG; BT-Drs. 21/9694 Art. 1 Nr. 9 | 2026 verifiziert; 2027 Vorbehalt Verkündung |

---

## F1. § 1 UVG, Anspruchsvoraussetzungen; Reformstand

**Wortlaut (GII, rechenrelevant):**

- **§ 1 Abs. 1:** Anspruch hat, wer (1) *„das zwölfte Lebensjahr noch nicht vollendet hat“*, (2) *„im Geltungsbereich dieses Gesetzes bei einem seiner Elternteile lebt, der ledig, verwitwet oder geschieden ist oder von seinem Ehegatten oder Lebenspartner dauernd getrennt lebt“*, und (3) *„nicht oder nicht regelmäßig a) Unterhalt von dem anderen Elternteil oder, b) wenn dieser oder ein Stiefelternteil gestorben ist, Waisenbezüge mindestens in der in § 2 Abs. 1 und 2 bezeichneten Höhe erhält.“*
- **§ 1 Abs. 1a:** bis zur Vollendung des 18. Lebensjahres, wenn (Nr. 1) *„das Kind keine Leistungen nach dem Zweiten Buch Sozialgesetzbuch bezieht oder durch die Unterhaltsleistung die Hilfebedürftigkeit des Kindes nach § 9 des Zweiten Buches Sozialgesetzbuch vermieden werden kann“* **oder** (Nr. 2) der Elternteil *„mit Ausnahme des Kindergeldes über Einkommen im Sinne des § 11 Absatz 1 Satz 1 des Zweiten Buches Sozialgesetzbuch in Höhe von mindestens 600 Euro verfügt, wobei Beträge nach § 11b … nicht abzusetzen sind.“* S. 2: maßgeblich ist der für den Monat der Vollendung des 12. Lebensjahres (bzw. Antrags-/Überprüfungsmonat) zuletzt bekanntgegebene **Bescheid des Jobcenters**; S. 3: die Feststellung wirkt bis zur nächsten Überprüfung.
- **§ 1 Abs. 2:** dauernd getrennt = § 1567 BGB oder Anstaltsunterbringung des Ehegatten ≥ 6 Monate.
- **§ 1 Abs. 2a:** nicht freizügigkeitsberechtigte Ausländer nur mit bestimmten Aufenthaltstiteln.
- **§ 1 Abs. 3:** kein Anspruch, wenn der Elternteil *„mit dem anderen Elternteil zusammenlebt“* oder Auskunft/Mitwirkung (Vaterschaft, Aufenthalt) verweigert.
- **§ 1 Abs. 4:** kein Anspruch für Monate mit Vorausleistung des anderen Elternteils; kein Anspruch, soweit der Bedarf durch SGB-VIII-Leistungen gedeckt ist.

**Was daraus für den Personenstand folgt** (UVG-RL 1.4 Abs. 1–2, 1.10.1):
- Ausschluss, wenn der betreuende Elternteil mit einer **anderen Person verheiratet / verpartnert ist und nicht dauernd getrennt lebt** (Stiefelternfamilie), ebenso bei abgegebener Adoptionserklärung des neuen Partners.
- Ausschluss, wenn er mit dem **anderen Elternteil des Kindes zusammenlebt** (§ 1 Abs. 3), auch unverheiratet.
- **Kein** Ausschluss bei einer **unverheirateten** neuen Partnerschaft im Haushalt: der Elternteil bleibt „ledig“ bzw. „geschieden“. → Der Spec-Ansatz `haushaltstyp === 'alleinerziehend'` ist **falsch**: Er schließt Haushalte mit neuem, nicht verheiratetem Partner aus (dort besteht Anspruch) und kann den Fall „verheiratet, aber Partner nicht im Haushalt, nicht dauernd getrennt“ nicht erkennen.

**Betreuung im Wechselmodell** (UVG-RL 1.3.1 Abs. 3–4): Mitbetreuung durch den anderen Elternteil ab **40 % der Zeit** schließt UVG aus; darunter besteht Alleinerziehung im Sinne des UVG.

**Unterhalt „nicht oder nicht regelmäßig … mindestens in der Höhe“** (UVG-RL 1.5.1, 1.5.4): Auch wer regelmäßig zahlt, aber weniger als den UVG-Betrag, löst den Anspruch aus (Differenz). Freistellungsvereinbarungen zwischen den Eltern schließen ihn aus (1.5.2). → Die Spec-Booleans `andererElternteilZahltKeinenOderUnzureichendenUnterhalt` sind entbehrlich; maßgeblich ist der **Betrag**, den der andere Elternteil regelmäßig zahlt.

**Reformstand 2026/2027:**
- Geltendes Gesetz: GII-Stand 2.12.2024. Keine Änderung durch das 13. SGB-II-ÄndG (Neue Grundsicherung) und kein Artikel im HBG 2027. § 1 Abs. 1a verweist allgemein auf „Leistungen nach dem Zweiten Buch“ — die Umbenennung Bürgergeld → Grundsicherungsgeld berührt den Wortlaut nicht.
- **Altersgrenze 16:** steht weder im Gesetz noch im Regierungsentwurf vom 18.11.2026. Die BMBFSFJ-Seite zum Entwurf nennt als „wichtigste Inhalte“: Rückgriff (Auskunfts-/Erscheinenspflicht, Fahrverbot, Pfändung), **geklärte Elternschaft als Leistungsvoraussetzung**, **Höchsteinkommensgrenze** (zu versteuerndes Jahreseinkommen > 40.000 €, +10.000 € je weiteres „grundsätzlich UVG-berechtigte[s] Kind“; laut Pressemitteilung „ab dem Jahr 2029“), **Dynamisierung der Mindesteinkommensgrenze** auf *„105 Prozent der jeweils geltenden Minijob-Grenze“*. Eine Absenkung der Altersgrenze ist nicht aufgeführt (Sekundärquellen bestätigen, dass sie aufgegeben wurde; das ist nur Gegenprobe).
- Drucksache / BGBl.: keine gefunden (DIP-API nicht zugänglich, Websuche ohne Treffer). Inkrafttreten der einzelnen Teile außer 2029 nicht primär belegt.

**Verdikt F1:** Für 2026 und 2027 gilt § 1 in der Fassung vom 2.12.2024. Spec-Altersgrenze 18 richtig; Spec-Abschnitt 0 („Reform 18 → 16 für 2027“) überholt. Haushaltstyp-Kriterium falsch (siehe oben).

---

## F2. § 1 Abs. 1a — Kinder von 12 bis 17

Drei gleichrangige **Zugangsalternativen** (UVG-RL 1.7.1 Abs. 2: *„Zugangsvoraussetzungen …, welche fortwirken und nicht in jedem Monat des UV-Bezugs vorliegen müssen“*):

| Alt. | Norm | Inhalt (UVG-RL) |
|---|---|---|
| A | Abs. 1a Nr. 1 Alt. 1 | Kind bezieht **kein** SGB II. Auch erfüllt, wenn der Haushalt SGB II bezieht, das Kind aber seinen Bedarf selbst deckt (RL 1.7.2 Abs. 2) |
| B | Abs. 1a Nr. 1 Alt. 2 | UVG **vermeidet die Hilfebedürftigkeit des Kindes**: (B1) UVG + Kindergeld + sonstiges Einkommen des Kindes decken dessen SGB-II-Bedarf (Regelbedarf + KdU-Anteil, ohne BuT, ohne einmalige Bedarfe; RL 1.7.3 Abs. 3–4); (B2) selten: UVG beseitigt die Hilfebedürftigkeit der ganzen BG, ggf. zusammen mit Wohngeld (RL 1.7.3 Abs. 5–6) |
| C | Abs. 1a Nr. 2 | Elternteil hat **≥ 600 €** Einkommen i.S.v. § 11 Abs. 1 S. 1 SGB II |

**Einkommensbegriff Alt. C** (UVG-RL 1.7.4): *„selbst erzielten Einkommen des betreuenden Elternteils von mindestens 600 Euro brutto im Monat … Es ist nicht von Bedeutung, ob das Einkommen aus Erwerbstätigkeit oder anderen Einkommensquellen stammt.“* Nicht mitzuzählen: Einkommen nach § 11a SGB II (u. a. SGB-II-Leistungen selbst), spezialgesetzlich anrechnungsfreies Einkommen (Beispiel § 10 Abs. 5 BEEG), **Kindergeld** (*„unabhängig davon, für welches Kind es gezahlt wird“*), SGB-XII- und AsylbLG-Leistungen. Keine § 11b-Abzüge. Beispiel der RL: 480 € Erwerb brutto + 130 € Unfallrente = 610 € → erfüllt. Kindesunterhalt und UVG sind Einkommen des Kindes, nicht des Elternteils.

**Verfahren** (UVG-RL 1.7.5): Die UV-Stelle rechnet **nicht selbst**; maßgeblich ist allein der Jobcenter-Bescheid (Berechnungsbogen) des maßgeblichen Monats. Die Feststellung wirkt ein Jahr fort (1.7.6 Nr. 3 Abs. 5). Mehrere Kinder werden einzeln geprüft (1.7.6 Nr. 3 Abs. 6).

**Verdikt zur Spec:**
- Spec-Pseudocode `alterKind < 12 ? true : brutto >= 600` ist **unvollständig und dadurch still falsch**: Alternative A (Kind ohne SGB II, etwa weil der Haushalt gar keine Neue Grundsicherung bekommt) und B fehlen. Ein 14-jähriges Kind in einem Haushalt ohne SGB-II-Anspruch, dessen Elternteil unter 600 € liegt (z. B. Vermögen oder eigenes Einkommen des Kindes deckt den Bedarf), würde fälschlich verneint. Spec-Abschnitt 6 nennt Alternative A zwar in Worten, der Pseudocode setzt sie nicht um.
- Spec-Abschnitt 1 Nr. 3 nennt als Ausnahme „keine Mitwirkungspflicht-Verletzung“ — **falsch**; die Ausnahmen sind die SGB-II-Alternativen A und B. Mitwirkung ist § 1 Abs. 3 und gilt für alle Altersstufen.
- „Brutto“ ist richtig, aber nicht nur Erwerb: `einkommen.bruttoMonatlichCent` des betreuenden Elternteils + eigener Unterhalt (Ehegattenunterhalt) passt, sofern Kindergeld dort nicht enthalten ist.
- Für einen Vorab-Check sind A, B1 und C rechenbar; B2 und die „Jobcenter-Bescheid“-Bindung nicht exakt → Hinweis im Report (siehe F7).

---

## F3. Höhe: Mindestunterhalt minus Kindergeld; Rundung

- **§ 2 Abs. 1:** Leistung *„in Höhe des sich nach § 1612a Absatz 1 Satz 3 Nummer 1, 2 oder 3 BGB ergebenden monatlichen Mindestunterhalts“*; S. 3: bei Teilmonat **anteilig** (UVG-RL 2.2.1: je Tag 1/30).
- **§ 1612a Abs. 1 S. 3 BGB:** 1. Altersstufe *„bis zur Vollendung des sechsten Lebensjahrs“* (0–5), 2. *„vom siebten bis zur Vollendung des zwölften Lebensjahrs“* (6–11), 3. *„vom 13. Lebensjahr an“* (12–17). **Abs. 3:** höhere Altersstufe *„ab dem Beginn des Monats …, in dem das Kind das betreffende Lebensjahr vollendet“* (UVG-RL 2.1.1: gilt auch, wenn die Abs.-1a-Voraussetzungen nach dem 12. Geburtstag nicht vorliegen). → Altersstufe nach dem Alter am **letzten Tag des Prüfungsmonats**, nicht am Stichtag.
- **MinUhV § 1** (Fassung 7. ÄndV, BGBl. 2024 I Nr. 359): 486 / 558 / 653 € ab 1.1.2026. **8. ÄndV (BGBl. 2026 I Nr. 376 vom 14.12.2026):** *„497 Euro ab dem 1. Januar 2027 und 507 Euro ab dem 1. Januar 2028“*, *„571 Euro … und 582 Euro“*, *„669 Euro … und 681 Euro“*. In Kraft 1.1.2027.
  - Gegenrechnung (nur Plausibilität, § 1612a Abs. 1 S. 2): 15. EMB sächliches Existenzminimum Kind 2026 6.696 €/12 = 558 € → 87 % = 485,46 → 486; 117 % = 652,86 → 653. 16. EMB 2027 6.852 €/12 = 571 € → 496,77 → 497; 668,07 → 669. Konsistent (Aufrundung nach § 1612a Abs. 2 S. 2).
- **§ 2 Abs. 2:** Minderung um *„das für ein erstes Kind zu zahlende Kindergeld“*, wenn der betreuende Elternteil (oder ein Dritter außer dem anderen Elternteil) **Anspruch** auf volles Kindergeld hat. UVG-RL 2.3.2 Abs. 1: *„auf die tatsächliche Auszahlung kommt es nicht an.“* RL 2.3 Abs. 2: stets das volle deutsche Kindergeld, auch bei hälftigem Bezug. → `kindergeldWirdBezogen` ist für den Abzug **nicht** maßgeblich.
- **Rundung § 9 Abs. 3:** S. 2 *„Auszuzahlende Beträge sind auf volle Euro aufzurunden.“* S. 3 *„Beträge unter 5 Euro werden nicht geleistet.“* UVG-RL 2.5.4.4: 146,25 € → 147 €; RL 1.5.5: anteilige Unterhaltsbeträge cent-genau abziehen, dann aufrunden. Die Reihenfolge Rundung/5-€-Grenze ist in Gesetz und RL nicht ausdrücklich geregelt; der Wortlaut (S. 3 nach S. 2, „Beträge“ = auszuzahlende) spricht für: erst aufrunden, dann < 500 Cent → 0. Praktisch betrifft das nur 4,01–4,99 €. **Auslegung, nicht verifiziert.**

| | 2026 | 2027 (KG 267, EStRefG verkündet) | 2027 (KG 259, nicht verkündet) |
|---|---|---|---|
| 0–5 | 48600 − 25900 = **22700** | 49700 − 26700 = **23000** | 49700 − 25900 = **23800** |
| 6–11 | 55800 − 25900 = **29900** | 57100 − 26700 = **30400** | 57100 − 25900 = **31200** |
| 12–17 | 65300 − 25900 = **39400** | 66900 − 26700 = **40200** | 66900 − 25900 = **41000** |

**Verdikt F3:** Spec-Abschnitt 4 ist **falsch**: 227/299/394 € sind die Zahlbeträge, nicht der Mindestunterhalt. Mit dem Spec-Pseudocode (`max(0, mindestunterhalt − KINDERGELD)`) ergäbe sich 227 − 259 < 0 → **UVG immer 0**. Mindestunterhalt richtig: 486/558/653 € (2026), 497/571/669 € (2027). Rundung und 5-€-Grenze fehlen in der Spec.

---

## F4. Anrechnung nach § 2 Abs. 3 und Abs. 4

**§ 2 Abs. 3** — voll angerechnet werden *„in demselben Monat erzielte Einkünfte des Berechtigten“*: (1) Unterhaltszahlungen des Elternteils, bei dem das Kind nicht lebt; (2) Waisenbezüge (inkl. Schadenersatz) wegen Todes dieses Elternteils oder eines Stiefelternteils. Waisenbezüge mit dem **Nettobetrag** (UVG-RL 2.4.1). Unterhalt Dritter (z. B. Großeltern) ist hier nicht genannt (RL 1.5.9 behandelt Zahlungen Dritter gesondert; nicht weiter geprüft).

**§ 2 Abs. 4** — nur für Kinder, *„die keine allgemeinbildende Schule mehr besuchen“*: Einkünfte aus Vermögen und Ertrag zumutbarer Arbeit, soweit sie *„zum Unterhalt ausreichen“*; Arbeitslohn = Einnahmen laut Lohnbescheinigung − 1/12 Arbeitnehmer-Pauschbetrag; Auszubildende zusätzlich − 100 €; dann **nur zur Hälfte**.
- UVG-RL 2.5.1 Abs. 1: Kinder unter 15 → ohne Prüfung Schulbesuch unterstellen, keine Anrechnung.
- RL 2.5.4.1 Abs. 1: maßgeblich ist der **Auszahlungsbetrag** der Entgeltbescheinigung (§ 1 Abs. 2 Nr. 7 EBV), also netto; Abs. 2: − 102,50 € (1/12 von 1.230 €), *„Weitere Abzüge erfolgen nicht.“*
- RL 2.5.4.2: 100 € auch bei FSJ/FÖJ/BFD und berufsvorbereitenden Maßnahmen; einmal für die Summe aller Einkünfte.
- RL 2.5.2.3: Lohnersatzleistungen (ALG, Krankengeld, Mutterschaftsgeld; Elterngeld über 300 €) anrechnen; Unterhaltsersatzleistungen (**BAföG, BAB**, Ausbildungsgeld) **nicht**.
- RL 2.5.2.1 Abs. 2: Kapitalerträge unter 120 €/Jahr bleiben außer Betracht.
- RL 2.5.4.4 Beispiel (Stand 2024): 700 − 102,50 − 100 = 497,50; /2 = 248,75; 645 − 250 − 248,75 = 146,25 → **147 €**.

**Verdikt F4:** Die Spec kennt weder Abs. 3 noch Abs. 4. Abs. 3 ist für den Vorab-Check zentral (Teilunterhalt ist häufig); Abs. 4 betrifft nur Kinder ab ~15 ohne Schulbesuch (Azubis), mit einer Frage im Wizard abbildbar.

---

## F5. Dauer

§ 3: *„Die Unterhaltsleistung wird bis zum Entfallen des Anspruchs … erbracht und für diese Dauer bewilligt.“* Die frühere 72-Monats-Grenze gibt es nicht mehr (Reform 1.7.2017, vgl. § 12 UVG). Ende: Ablauf des Tages vor dem 18. Geburtstag (UVG-RL 2.2.2) → im Geburtstagsmonat nur anteilig (1/30 je Tag, § 2 Abs. 1 S. 3). Rückwirkung: höchstens ein Monat vor Antrag (§ 4 Abs. 2). Für einen Monats-Check relevant nur: Teilmonat bei 18. Geburtstag und Bewilligungsbeginn ab Antragsmonat (Hinweis „rasch beantragen“).

**Verdikt F5:** Keine Dauergrenze als Konstante nötig. Spec korrekt, dass keine erwähnt wird.

---

## F6. UVG als Einkommen in anderen Leistungen

### a) Wohngeld

- **2026:** § 14 Abs. 2 **Nr. 21** WoGG: *„die Leistungen nach dem Unterhaltsvorschussgesetz“* gehören zum Jahreseinkommen. Verifiziert.
- **2027:** WoGG-Vereinfachungsgesetz (BT-Drs. 21/9694, Art. 1 Nr. 9) ersetzt den Katalog; UVG steht als **Nr. 15** („unverändert“ gegenüber dem RegE). Zusätzlich neuer § 5 Abs. 4 S. 2 n.F. (Art. 1 Nr. 3): bei Betreuung durch getrennt lebende Eltern im Verhältnis mindestens 1/3 zu 2/3 ist das Kind bei beiden Haushaltsmitglied und sein Jahreseinkommen *„mit Ausnahme der Einkünfte nach § 14 Absatz 2 Nummer 13 und 15, jeweils zur Hälfte zu berücksichtigen“* → UVG wird auch dann **nicht halbiert**. Vorbehalt Verkündung.
- **Wessen Einnahme:** § 14 Abs. 1 bestimmt das Jahreseinkommen *„eines zu berücksichtigenden Haushaltsmitgliedes“*; Berechtigter des UVG ist das Kind (§ 1 Abs. 1 UVG) → Einnahme des **Kindes**. Spec richtig.
- **§ 16 WoGG:** Die 10-%-Abzüge richten sich nach dem Haushaltsmitglied: *„wenn zu erwarten ist, dass im Bewilligungszeitraum die folgenden Steuern und Pflichtbeiträge zu leisten sind“*, und gelten auf dessen gesamten Betrag nach §§ 14, 15. Ein Kind ohne eigene Steuern/Beiträge (familienversichert, S. 4: *„im Wesentlichen beitragsfreie Sicherung“*) → 0 %. Ein Kind mit eigener sozialversicherungspflichtiger Ausbildung → die Abzüge gelten auf **sein ganzes Jahreseinkommen einschließlich UVG**. Die Spec-Aussage „keine § 16-Abzüge auf UVG“ stimmt also nur, wenn das Kind keine eigenen Pflichtbeiträge zahlt. Das bestehende Modul (`bereinigtesEinkommenJahrCent` je Mitglied) bildet das richtig ab, wenn der UVG-Betrag dem Kind als Mitglied zugeschlagen wird.
- **§ 17 Nr. 4:** Freibetrag nur für *„eigenen Einnahmen aus Erwerbstätigkeit“* des Kindes. UVG nicht. Spec richtig.
- UVG-RL 1.7.3 Abs. 5: Wohngeldbehörde setzt nur **bewilligten** UVG an (oder konkret absehbaren). Für einen Vorab-Check, der beide Anträge empfiehlt, ist der Ansatz trotzdem richtig; Report-Hinweis „UVG zuerst beantragen, sonst wird Wohngeld später neu berechnet“.

**Verdikt a):** 100 %, Einnahme des Kindes, § 17 Nr. 4 nicht — verifiziert. § 16: Abzugssatz des Kindes anwenden (meist 0), nicht pauschal „keine Abzüge“.

### b) Kinderzuschlag

§ 6a Abs. 3 BKGG: S. 1 Minderung um nach §§ 11–12 SGB II zu berücksichtigendes Einkommen des Kindes; S. 2 ausgenommen nur Wohngeld, Kindergeld, KiZ; S. 3 *„um 45 Prozent“*. DA-KiZ C.2.2.1 Abs. 1 S. 3: gilt *„unabhängig davon, ob es sich um Erwerbseinkommen, Unterhalt oder Unterhaltsvorschuss handelt“*; Abs. 3: UVG *„in der Regel ohne Abzüge“* (Ausnahme 30 €-Pauschale nur bei eigener Versicherung des Kindes).
**Zusätzlich § 6a Abs. 3 S. 4:** *„Ein Anspruch auf Zahlung des Kinderzuschlags für ein Kind besteht nicht, wenn zumutbare Anstrengungen unterlassen wurden, Ansprüche auf Einkommen des Kindes geltend zu machen.“* DA-KiZ C.2.2.1 Abs. 7–8: UVG ist eine solche vorrangige Leistung; ohne UVG-Antrag kein KiZ **für dieses Kind**. → Der KiZ-Check muss den UVG-Anspruch als beantragt unterstellen und einrechnen.

**Verdikt b):** verifiziert. Wichtig für die Anrechnungsregel: Übergeben wird der **volle** UVG-Betrag; die 45 % wendet das KiZ-Modul selbst an. Eine Regel `anteil: 0.45` würde doppelt kürzen (0,45 × 0,45).

### c) Neue Grundsicherung (SGB II)

- § 11 Abs. 1 S. 1 SGB II: alle *„Einnahmen in Geld“* außer § 11a; UVG steht nicht in § 11a → Einkommen. Zuordnung: FW Rz. 11.44: *„Leistungen nach dem Unterhaltsvorschussgesetz … sind … als Einkommen des Kindes zu berücksichtigen“*. **100 %.**
- **Versicherungspauschale:** § 6 Abs. 1 Nr. 1 GrusiGV nur für Volljährige; Nr. 2 für Minderjährige nur, *„wenn der oder die Minderjährige eine entsprechende Versicherung abgeschlossen hat“*. FW Rz. 11.126: Kind muss persönlich versichert/begünstigt sein; Notwendigkeit streng. → Für UVG-Kinder (alle minderjährig) **standardmäßig keine 30 €**. Das NG-Modul (nur Volljährige) ist damit richtig.
- **Kindergeld:** § 11 Abs. 1 S. 5: dem Kind zuzurechnen, *„soweit es bei dem jeweiligen Kind zur Sicherung des Lebensunterhalts … benötigt wird“*. FW Rz. 11.40: *„Ein den Bedarf des Kindes … übersteigender Betrag (z. B. durch das Zusammentreffen mit Unterhaltsleistungen und/oder weiterem eigenen Einkommen) ist dem/der Kindergeldberechtigten als Einkommen zuzuordnen.“* → Mit UVG wird ein Kindergeld-Überschuss deutlich häufiger. **Nebenbefund:** buergergeld.md Abschnitt 6 und `buergergeld.rules.ts` lassen den Überschuss fallen (*„wandert NICHT zum Elternteil“*). Das widerspricht FW Rz. 11.40 und überschätzt die NG. Siehe TV 6.
- Ein Kind, dessen Bedarf durch eigenes Einkommen gedeckt ist, gehört nicht zur BG (§ 7 Abs. 3 Nr. 4 SGB II, hier nicht nachgelesen, Schlussfolgerung aus § 9 Abs. 2 S. 2 und FW 11.40).

**Verdikt c):** 100 % als Einkommen des Kindes, keine Absetzbeträge (Regelfall). Kindergeld-Überschuss zum Elternteil.

### d) Vorrang / Ausschluss

- § 12a S. 1 SGB II: Pflicht, Sozialleistungen anderer Träger zu beantragen, *„sofern dies zur Vermeidung, Beseitigung, Verkürzung oder Verminderung der Hilfebedürftigkeit erforderlich ist“*. Die Ausnahmen in S. 2 betreffen nur vorzeitige Altersrente, Wohngeld und KiZ, **nicht** UVG → UVG ist vorrangig zu beantragen; § 5 Abs. 3 SGB II: Jobcenter kann den Antrag selbst stellen. (Erstattung zwischen den Trägern, UVG-RL 7.11, ist für die App irrelevant.)
- Für KiZ: § 6a Abs. 3 S. 4 BKGG (b).
- Kein gegenseitiger Ausschluss: UVG schließt weder Wohngeld noch KiZ noch NG aus; unter 12 auch kein Ausschluss durch NG-Bezug. Ab 12 ist der NG-Bezug des Kindes Zugangsvoraussetzung (F2), das ist **keine** Precedence-Regel im Sinne der Tabelle in orchestrator.md 5, sondern eine Eingangsvoraussetzung mit Rückgriff auf das NG-Ergebnis.

**Verdikt d):** UVG ist reine Einkommensquelle für die anderen drei Module; vorrangig zu beantragen (Report-Hinweis), keine Precedence-Regel.

---

## F7. Zyklus-Risiko und Auflösung

**Die Spec-Aussage „UVG hängt von keiner anderen Leistung ab“ (unterhaltsvorschuss.md 7, orchestrator.md 6) ist für 12- bis 17-Jährige falsch.** Für sie hängt der *Zugang* (nicht die Höhe) an Alternative A/B2, also am NG-Ergebnis, und die NG hängt am UVG als Einkommen.

Das ist trotzdem **kein echter Zyklus**, weil:
1. Die **Höhe** des UVG hängt nur an Eingaben und Konstanten (Mindestunterhalt, Kindergeld, Unterhalt, Kindeseinkommen) — nie an NG/Wohngeld/KiZ.
2. Der Zugang ist binär und **monoton**: Wenn die BG *mit* UVG noch hilfebedürftig ist, ist sie es ohne UVG erst recht. Eine Neuberechnung ohne UVG kann das Ergebnis „Zugang verneint“ nicht kippen. Es gibt also genau zwei Durchläufe, nie eine Iteration.

**Empfohlene Auflösung (deterministisch, ohne Näherung):**
1. UVG-Modul rechnet je Kind `uvgBetrag` und `zugang ∈ {'ja', 'nein', 'abhaengigVonNG'}`:
   - unter 12 → `'ja'` (sofern übrige Voraussetzungen);
   - 12–17: Alt. C (Elternteil ≥ 600 €) **oder** Alt. B1 (UVG + Kindergeld + sonstiges Kindeseinkommen ≥ Regelbedarf Kind + KdU-Kopfteil) → `'ja'`;
   - sonst → `'abhaengigVonNG'`.
2. Orchestrator gibt alle UVG-Beträge mit `zugang !== 'nein'` als Einkommen der jeweiligen Kinder an NG, KiZ, Wohngeld; danach § 6a-Vermeidungsprüfung und Precedence-Regeln wie bisher.
3. Für jedes Kind mit `'abhaengigVonNG'`: Ist die NG nach Schritt 2 **nicht** anspruchsberechtigt (keine Hilfebedürftigkeit, auch über § 6a-Vermeidung durch KiZ+Wohngeld) → Alt. A/B2 erfüllt → `'ja'`. Ist sie anspruchsberechtigt → `'nein'`, UVG für dieses Kind = 0, und **NG, KiZ, Wohngeld einmal neu ohne diesen UVG-Betrag** rechnen.
4. Liegt die NG in Schritt 3 `imGrenzbereich` → UVG für dieses Kind `'vielleicht'` mit Hinweis („entscheidet sich am Bescheid des Jobcenters, § 1 Abs. 1a S. 2 UVG“), NG-Ergebnis aus dem Lauf mit UVG behalten und als unsicher kennzeichnen.

Damit bleibt `validiereAnrechnungsRules()` (Graph `uvg → ng/kiz/wohngeld`) azyklisch; die Rückkopplung `ng → uvg` ist wie die § 6a-Prüfung ein **benannter Sonderschritt** im Orchestrator (orchestrator.md 5.1 Regel 3), keine Regel in der Tabelle.

Vereinfachung, falls Schritt 3 zu teuer ist: Kinder mit `'abhaengigVonNG'` mit UVG 0 rechnen und `'vielleicht'` mit Hinweis ausgeben. Das unterschätzt nie, verliert aber den Fall „Haushalt ohne NG, Elternteil < 600 €“.

**Weitere Folgerungen für orchestrator.md 6:**
- `zusaetzlichesEinkommen?: Partial<Record<SystemKey, number>>` ist **zu grob**: KiZ rechnet je Kind (45 %, Kind-deckt-Bedarf), NG je Kind (Kindergeld-Überschuss), Wohngeld je Mitglied (§ 16). Die Übergabe muss **je `personId`** erfolgen.
- Tabelle Abschnitt 6 ergänzen: `unterhaltsvorschuss → buergergeld` (100 %, Einkommen des Kindes) fehlt.
- `anteil` bei `unterhaltsvorschuss → kinderzuschlag` muss **1.0** sein (Prozentsatz wendet das Zielmodul an).

---

## Korrekturen an unterhaltsvorschuss.md

1. **Quellen (Kopf):** unterhalt.net / buerger-geld.org durch UhVorschG (GII), § 1612a BGB, MinUhV + 8. ÄndV (BGBl. 2026 I Nr. 376), UVG-RL Stand 12.12.2025 ersetzen.
2. **Abschnitt 0:** „Reform 18 → 16 für 2027“ ist überholt. Stand: Regierungsentwurf 18.11.2026 ohne Altersabsenkung, mit Höchsteinkommensgrenze (ab 2029), geklärter Elternschaft und Mindesteinkommen = 105 % der Minijob-Grenze; nicht verkündet.
3. **Abschnitt 1 Nr. 1 / Abschnitt 3 `voraussetzungenErfuellt = haushaltstyp === 'alleinerziehend'`:** falsch. Richtig: Elternteil ledig/verwitwet/geschieden/dauernd getrennt, **nicht** mit neuem Ehegatten/Lebenspartner zusammenlebend, **nicht** mit dem anderen Elternteil zusammenlebend; ein unverheirateter neuer Partner im Haushalt schadet nicht. Mitbetreuung des anderen Elternteils < 40 %.
4. **Abschnitt 1 Nr. 2 / Abschnitt 2 Booleans:** ersetzen durch den **Betrag**, den der andere Elternteil regelmäßig zahlt (0 bei keiner/unregelmäßiger Zahlung), plus Waisenbezüge (netto) bei Tod. Anspruch, wenn dieser Betrag < UVG-Betrag; Hinweis auf Freistellungsvereinbarung.
5. **Abschnitt 1 Nr. 3:** „Ausnahmetatbestände (z. B. keine Mitwirkungspflicht-Verletzung)“ falsch. Ab 12 gelten drei Alternativen (F2: kein SGB II des Kindes / UVG vermeidet Hilfebedürftigkeit / Elternteil ≥ 600 €). Mitwirkung (§ 1 Abs. 3) gilt für alle Altersstufen.
6. **Abschnitt 1 Nr. 4:** Für den Elternteil richtig (SGB-II-Leistungen zählen bei den 600 € nicht, § 11a Nr. 1). Ergänzen: ab 12 ist aber der SGB-II-Bezug **des Kindes** entscheidend.
7. **Abschnitt 1 Nr. 5:** ergänzen um § 1 Abs. 2a (Aufenthaltstitel) als Hinweis.
8. **Abschnitt 3 Pseudocode Einkommensvoraussetzung:** `alterKind < 12 ? true : brutto >= 600` unvollständig (F2, F7).
9. **Abschnitt 3 Altersstufe:** nicht nach `alterInJahren(stichtag)`, sondern höhere Stufe ab Beginn des Geburtstagsmonats (§ 1612a Abs. 3 BGB).
10. **Abschnitt 3 Betrag:** es fehlen § 2 Abs. 3 (Unterhalt/Waisenbezüge voll abziehen), § 2 Abs. 4 (Kindeseinkommen ohne Schulbesuch, hälftig), § 9 Abs. 3 (aufrunden, < 5 € → 0), Teilmonat beim 18. Geburtstag.
11. **Abschnitt 3 Kindergeld:** Abzug hängt am **Anspruch**, nicht am tatsächlichen Bezug (UVG-RL 2.3.2).
12. **Abschnitt 4 Konstanten:** `MINDESTUNTERHALT_*` = 486/558/653 € (2026), 497/571/669 € (2027) — **nicht** 227/299/394 (das sind die Zahlbeträge; mit den Spec-Werten wäre jeder UVG-Betrag 0). `KINDERGELD_MONATLICH` 2027 Vorbehalt. `MINDESTEINKOMMEN_AB_12_JAHRE` 600 € richtig, aber nur eine von drei Alternativen; Vorbehalt Reform.
13. **Abschnitt 5 Report:** ergänzen: UVG vorrangig zu beantragen (Jobcenter und Familienkasse verlangen es, § 12a SGB II, § 6a Abs. 3 S. 4 BKGG); Rückwirkung nur einen Monat (§ 4 Abs. 2); Unterlagen ab 12 Jahren: Jobcenter-Bescheid **oder** Einkommensnachweis.
14. **Abschnitt 6 offener Punkt „Mindesteinkommensgrenze“:** Die dort „entschiedene“ Grundregel (kein Bürgergeldbezug des Kindes **oder** ≥ 600 €) ist im Pseudocode nicht umgesetzt; außerdem ist „Vermeidung der Hilfebedürftigkeit“ keine Ausnahme, sondern Teil von Nr. 1 und als B1 einfach rechenbar.
15. **Abschnitt 7 Wohngeld:** Nr. 21 richtig für 2026; ab 2027 Nr. 15 n.F. (Vorbehalt). „Keine § 16-Abzüge“ → „Abzugssatz des Kindes nach § 16 (Regelfall 0 %)“. „Zyklusfreiheit … hängt von keiner anderen Leistung ab“ → falsch ab 12 (F7). Nebenbefund „Nr. 20a“ heißt korrekt **Nr. 20 Buchst. a**.
16. **Nicht in der Spec, aber betroffen:** orchestrator.md 6 (siehe F7), buergergeld.md 6 / `buergergeld.rules.ts` (Kindergeld-Überschuss, F6 c).

---

## Korrigierter Rechenweg (Pseudocode)

Alle Beträge in Cent, ungerundet bis Schritt 6. `k = konstanten.unterhaltsvorschuss`, `kg = konstanten.kindergeldMonatlichCent`.

```
// 0. Haushaltsebene — Eingaben (neu, systemSpecificAnswers oder Kernmodell)
elternteil = Hauptantragsteller
WENN elternteil.verheiratetOderVerpartnertUndNichtDauerndGetrennt      // § 1 Abs. 1 Nr. 2
   ODER elternteil.lebtMitAnderemElternteilZusammen                     // § 1 Abs. 3
   → für alle Kinder keinAnspruch(Grund)
// Ein Partner im Haushalt allein ist KEIN Ausschlussgrund.

monatsende = letzter Tag des Monats von haushalt.pruefungsStichtag

// 1. je Kind
für jedes kind mit istKind:
  alterEnde = alterInJahren(kind.geburtsdatum, monatsende)   // § 1612a Abs. 3 BGB: Stufe ab Geburtstagsmonat
  alterStichtag = alterInJahren(kind.geburtsdatum, stichtag)
  WENN alterStichtag >= k.altersgrenzeUnterJahren (18) → weiter
  WENN kind.mitbetreuungAndererElternteilAb40Prozent      → keinAnspruch("Wechselmodell")   // UVG-RL 1.3.1
  WENN kind.freistellungsvereinbarung                     → keinAnspruch                     // UVG-RL 1.5.2

  // 2. Höhe vor Anrechnung — § 2 Abs. 1, 2
  mu = alterEnde < 6  ? k.mindestunterhaltCent.stufe1 :
       alterEnde < 12 ? k.mindestunterhaltCent.stufe2 :
                        k.mindestunterhaltCent.stufe3
  basis = mu − kg          // volles Erstkind-Kindergeld; Anspruch genügt (UVG-RL 2.3.2)

  // 3. § 2 Abs. 3 — voll
  abs3 = kind.unterhaltVomAnderenElternteilCent            // regelmäßig gezahlt, 0 wenn keiner/unregelmäßig
       + kind.waisenbezuegeNettoCent                       // nur bei Tod des anderen Elternteils/Stiefelternteils
  WENN abs3 >= basis → keinAnspruch("Unterhalt deckt den Unterhaltsvorschuss")   // § 1 Abs. 1 Nr. 3

  // 4. § 2 Abs. 4 — hälftig, nur ohne Besuch allgemeinbildender Schule (unter 15: Schule unterstellt)
  abs4 = 0
  WENN alterStichtag >= 15 UND NICHT kind.besuchtAllgemeinbildendeSchule:
    arbeit = kind.auszahlungsbetragArbeitCent > 0
             ? kind.auszahlungsbetragArbeitCent − konstanten.arbeitnehmerPauschbetragJahrCent / 12
             : 0
    lohnersatz = kind.lohnersatzleistungenCent             // ALG, Krankengeld …; NICHT BAföG/BAB
    summe = max(0, arbeit) + lohnersatz + kind.vermoegenseinkuenfteCent
    WENN kind.inAusbildungOderFreiwilligendienst: summe = max(0, summe − k.ausbildungspauschaleCent)
    abs4 = summe * k.kindeseinkommenAnrechnungsquote       // 0,5

  uvgRoh = max(0, basis − abs3 − abs4)

  // 5. Zugang 12–17 — § 1 Abs. 1a
  WENN alterStichtag < 12: zugang = 'ja'
  SONST:
    altC = einkommenElternteilFuer600(elternteil) >= k.mindesteinkommenElternteilAb12Cent
           // brutto, alle Arten ohne § 11a SGB II, ohne Kindergeld, ohne SGB-II/XII/AsylbLG, ohne Kindesunterhalt/UVG
    bedarfKind = regelbedarfCent(kind) + mehrbedarfKind + warmmiete / anzahlPersonen   // SGB-II-Kopfteil, ohne BuT
    eigenesKind = bereinigtesSonstigesEinkommenKindSGB2(kind)   // Unterhalt, Waisenrente, Erwerb nach § 11b
    altB1 = aufgerundet(uvgRoh) + kg + eigenesKind >= bedarfKind
    zugang = (altC ODER altB1) ? 'ja' : 'abhaengigVonNG'      // Auflösung im Orchestrator, F7

  // 6. Rundung — § 9 Abs. 3
  betrag = aufrundenAufVolleEuro(uvgRoh)                   // ceil auf 100 Cent
  WENN betrag < k.mindestauszahlungCent (500) → betrag = 0
  WENN 18. Geburtstag liegt im Prüfungsmonat → betrag anteilig: Tage bis Vortag × betrag/30, Hinweis

// 7. Ergebnis
teilbetraege = je Kind { personId, betrag, zugang, hinweis: Altersstufe, Anrechnungen }
betrag = Σ betrag der Kinder mit zugang === 'ja'
Kinder mit 'abhaengigVonNG' → Orchestrator-Sonderschritt (F7)
Übergabe an andere Module: je personId der volle betrag (anteil 1.0)
```

**Konstanten-Vorschlag** (neuer Block in `typen.ts` und beiden Sets):

```ts
unterhaltsvorschuss: {
  /** § 2 Abs. 1 UVG i.V.m. § 1612a Abs. 1 S. 3 BGB, § 1 MinUhV */
  mindestunterhaltCent: { stufe1: 48600, stufe2: 55800, stufe3: 65300 },  // 2027-01: 49700 / 57100 / 66900 (BGBl. 2026 I Nr. 376)
  altersgrenzeOhneZusatzUnterJahren: 12,       // § 1 Abs. 1 Nr. 1
  altersgrenzeUnterJahren: 18,                 // § 1 Abs. 1a
  mindesteinkommenElternteilAb12Cent: 60000,   // § 1 Abs. 1a Nr. 2 — Vorbehalt Reformentwurf (105 % Minijob-Grenze)
  ausbildungspauschaleCent: 10000,             // § 2 Abs. 4 S. 2 Hs. 2
  kindeseinkommenAnrechnungsquote: 0.5,        // § 2 Abs. 4 S. 3
  mindestauszahlungCent: 500,                  // § 9 Abs. 3 S. 3
}
```
Wiederverwenden: `kindergeldMonatlichCent`, `arbeitnehmerPauschbetragJahrCent` (/12; 2027: 143000 mit EStRefG ergibt 11916,67 Cent — nicht runden, erst das Endergebnis aufrunden), `regelbedarf.*` (für B1). Die Altersstufen-Grenzen 6/12 der MinUhV sind Gesetzeslogik des § 1612a BGB; als Konstante nur, falls man sie konfigurierbar will.

Das `2027-01`-Set braucht **keinen** neuen Vorbehalt für den Mindestunterhalt (verkündet), nur der bestehende Kindergeld-/Pauschbetrag-Vorbehalt (EStRefG) wirkt mit.

---

## Testvektoren

Gemeinsame Annahmen, falls nicht anders angegeben: Rechtsstand 2026, Prüfungsmonat September 2026 (Stichtag 01.09.2026), betreuender Elternteil ledig, kein Partner, anderer Elternteil lebt woanders, Mitbetreuung < 40 %, Kindergeldanspruch beim betreuenden Elternteil, Kind ohne eigene Versicherung und ohne eigenes Einkommen.

### TV 1 — Kind 4 Jahre, kein Unterhalt (Grundfall, alle Rechtsstände)

| Schritt | Rechnung | Cent |
|---|---|---|
| Altersstufe | alterEnde 4 → Stufe 1 | |
| basis 2026 | 48600 − 25900 | 22700 |
| abs3, abs4 | 0, 0 (unter 15) | 0 |
| Zugang | unter 12 | ja |
| Rundung | 227,00 € | **22700** |
| 2027, KG 267 | 49700 − 26700 | **23000** |
| 2027, KG 259 | 49700 − 25900 | **23800** |

**TV 1b — Geburtstagsmonat:** Kind wird am 20.09.2026 sechs Jahre alt. alterStichtag 5, alterEnde 6 → Stufe 2: 55800 − 25900 = **29900** (UVG-RL 2.1.1). Spec-Algorithmus: Stufe 1.

### TV 2 — Kind 14 Jahre, Elternteil über / unter 600 €

UVG-Betrag vor Zugang: 65300 − 25900 = **39400**.

| Variante | Eingabe | Prüfung | Ergebnis |
|---|---|---|---|
| a | Elternteil Erwerb brutto 650 € | Alt. C: 65000 ≥ 60000 | Zugang ja → **39400** |
| b | Elternteil Minijob brutto = netto 550 €, Warmmiete 700 €, 2 Personen | Alt. C: 55000 < 60000 nein. Alt. B1: Bedarf Kind 47100 + 70000/2 = 82100; 39400 + 25900 = 65300 < 82100 nein → `'abhaengigVonNG'` | siehe unten |
| c | wie b, aber Warmmiete 300 € | Alt. B1: Bedarf 47100 + 15000 = 62100 ≤ 65300 | Zugang ja → **39400** |

TV 2b, Orchestrator-Lauf mit UVG (NG, alleinerziehend, ein Kind 14):

| Schritt | Rechnung | Cent |
|---|---|---|
| § 11b Elternteil | 10000 + 0,2 · (52000 − 10000) + 0,3 · (55000 − 52000) = 10000 + 8400 + 900 | 19300 |
| Einkommen Elternteil | 55000 − 19300 | 35700 |
| Mehrbedarf AE | ein Kind, 14 Jahre → § 21 Abs. 3 Nr. 2: 12 % · 56300 | 6756 |
| Bedarf Elternteil | 56300 + 6756 + 35000 | 98056 |
| Bedarf Kind | 47100 + 35000 | 82100 |
| Einkommen Kind | UVG 39400 + Kindergeld 25900 (Restbedarf 42700 ≥ 25900, voll benötigt) | 65300 |
| Lücke BG | 98056 + 82100 − 35700 − 65300 | 79156 |
| KiZ | Mindesteinkommen 55000 < 60000 → 0 | 0 |

Erwartung: Ergibt die Vermeidungsprüfung keine Beseitigung der Lücke (KiZ 0; Wohngeld aus dem Wohngeld-Lauf < 79156), ist die NG anspruchsberechtigt → Zugang `'nein'`, **UVG 0**, NG neu ohne UVG: Einkommen Kind nur Kindergeld 25900, Lücke = 98056 + 82100 − 35700 − 25900 = **118556**. Report-Hinweis: „Ab 12 Jahren nur, wenn … (§ 1 Abs. 1a UVG); maßgeblich ist der Jobcenter-Bescheid.“ (Testaufbau: Wohngeld-Ergebnis im Orchestrator-Test mocken.)

### TV 3 — Kind 8 Jahre, Teilunterhalt vom anderen Elternteil

| Variante | Rechnung | Cent |
|---|---|---|
| Unterhalt 120,40 € | 55800 − 25900 − 12040 = 17860 → aufrunden | **17900** |
| Unterhalt 295 € | 29900 − 29500 = 400 → aufrunden 400 < 500 | **0** (§ 9 Abs. 3 S. 3) |
| Unterhalt 300 € | 30000 ≥ 29900 → § 1 Abs. 1 Nr. 3 nicht erfüllt | **0** (kein Anspruch) |

Für die anderen Module ist das Kindeseinkommen in Variante 1: Unterhalt 12040 + UVG 17900 = 29940.

### TV 4 — Kind 16 Jahre, Auszubildende, kein Schulbesuch

Eingabe: Ausbildungsvergütung Auszahlungsbetrag 800 €, kein Unterhalt, Elternteil Erwerb brutto 1.800 € (Alt. C erfüllt).

| Schritt | Rechnung | Cent |
|---|---|---|
| basis | 65300 − 25900 | 39400 |
| arbeit | 80000 − 123000/12 (10250) | 69750 |
| − Ausbildungspauschale | 69750 − 10000 | 59750 |
| abs4 | 0,5 · 59750 | 29875 |
| uvgRoh | 39400 − 29875 | 9525 |
| Rundung | 95,25 € → 96 € | **9600** |
| 2027, EStRefG verkündet (KG 267, ANPB 1.430 €) | 66900 − 26700 − 0,5 · (80000 − 11916,67 − 10000) = 40200 − 29041,67 = 11158,33 → | **11200** |
| 2027, nicht verkündet (KG 259, ANPB 1.230 €) | 66900 − 25900 − 29875 = 11125 → | **11200** |

### TV 5 — Wirkung auf den Kinderzuschlag (und das Wohngeld-Einkommen)

Haushalt wie kinderzuschlag-recherche TV 2, aber **ohne** Unterhalt: alleinerziehend, ein Kind 7 Jahre, Warmmiete 700 €, Mutter Erwerb brutto 1.400 €, netto 1.100 €.

UVG: 6–11 → 55800 − 25900 = **29900** (unter 12, Zugang ja).

| Schritt | ohne UVG | mit UVG |
|---|---|---|
| Kindeseinkommen (SGB II, keine Abzüge) | 0 | 29900 |
| Anrechnung 45 % | 0 | 13455 |
| Kind deckt Bedarf? (Anrechnung + KG vs. 39000 + 35000 = 74000) | nein | 13455 + 25900 = 39355 < 74000, nein |
| Einzel-KiZ | 29700 | 29700 − 13455 = 16245 |
| § 11b Mutter | 10000 + 8400 + 14400 + 4000 = 36800 | 36800 |
| E | 110000 − 36800 = 73200 | 73200 |
| G | 56300 + 6756 + 0,77 · 70000 = 116956 | 116956 |
| Minderung Elterneinkommen | 0,45 · max(0, 73200 − 116956) = 0 | 0 |
| KiZ, § 11 Abs. 2 BKGG | **29700** | 162,45 € → **16200** |
| UVG | 0 | **29900** |
| Summe UVG + KiZ | 29700 | **46100** |

Effekt: KiZ −13500, Haushalt netto +16400 Cent/Monat.
Wohngeld (nur Einkommensseite): Jahreseinkommen des Kindes 12 · 29900 = 358800; § 16-Satz des Kindes 0 (keine eigenen Steuern/Pflichtbeiträge); § 17 Nr. 4 nicht anwendbar → Gesamteinkommen **+358800 Cent/Jahr**.

### TV 6 — Neue Grundsicherung: Kindergeld-Überschuss (Nebenbefund)

Alleinerziehend, Kind 4, Warmmiete 200 €, UVG 22700.

| Schritt | Rechnung | Cent |
|---|---|---|
| Bedarf Kind | 35700 + 20000/2 | 45700 |
| UVG als Einkommen Kind | | 22700 |
| Restbedarf | 45700 − 22700 | 23000 |
| Kindergeld beim Kind | min(25900, 23000) | 23000 |
| Kindergeld-Überschuss | 25900 − 23000 | 2900 |
| FW Rz. 11.40 | Überschuss = Einkommen des Elternteils | +2900 beim Elternteil |
| `buergergeld.rules.ts` heute | Überschuss fällt weg | NG um 29 € zu hoch |

---

## Vorbehalte

| Was | Warum | Prüfen ab | Was dann tun |
|---|---|---|---|
| Kindergeld 2027 (267 €) | EStRefG 2027 nicht verkündet (Bundesrat 18.12.2026) | 2026-12-19 | bestehender Vorbehalt in `2027-01.ts`; wirkt auf alle UVG-Beträge 2027 (TV 1, 4) und den AN-Pauschbetrag in § 2 Abs. 4 |
| UVG-Reform (Regierungsentwurf 18.11.2026) | nicht im Bundestag/BGBl. gefunden; Inkrafttreten außer 2029 offen | laufend; spätestens bei Verkündung | Mindesteinkommen 105 % der Minijob-Grenze (Datum!), Höchsteinkommensgrenze 40.000 € zvE ab 2029 (+10.000 € je weiteres Kind), Anspruch nur bei rechtlich geklärter Elternschaft (Härtefall-Ausnahmen). Als neues Konstanten-Set bzw. Logikänderung |
| WoGG 2027 § 14 Abs. 2 Nr. 15, § 5 Abs. 4 n.F. | WoGG-Vereinfachungsgesetz nicht verkündet | 2026-12-19 | Nummerierung und Nicht-Halbierung des UVG im Wechselmodell gegen verkündete Fassung prüfen |
| GII-Text MinUhV | Kopf zeigt 8. ÄndV, Textkörper noch 2025/2026 | 2027-01 | nur Kontrollblick; Werte aus BGBl. 2026 I Nr. 376 sind maßgeblich |
| UVG-RL 2027 | geprüft wurde die Fassung ab 1.1.2026; Fassung für 2027 nicht gefunden | 2027-01 | Beträge in RL 2.1 / 2.3 gegen neue Fassung prüfen |

## Nicht verifiziert / offen

- **Reihenfolge Aufrunden vs. 5-€-Grenze** (§ 9 Abs. 3 S. 2/3): Auslegung „erst runden, dann prüfen“; keine Primärquelle, die es ausdrücklich regelt.
- **Mindesteinkommen 2027 nach Reformentwurf** (Sekundärquelle nennt 664,65 € = 105 % von 633 €): weder Minijob-Grenze 2027 noch Inkrafttreten primär geprüft. Nicht verwenden.
- **Drucksachennummer des UVG-Reformentwurfs**: nicht gefunden (DIP-API benötigt Schlüssel). Gesetzestext des Entwurfs nicht gelesen, nur die BMBFSFJ-Zusammenfassung.
- **Altersgrenze 16 endgültig aufgegeben**: nur indirekt (fehlt in der BMBFSFJ-Inhaltsliste); Sekundärquellen bestätigen.
- **§ 7 Abs. 3 Nr. 4 SGB II** (Kind mit gedecktem Bedarf außerhalb der BG) nicht im Wortlaut nachgelesen.
- **Wohngeld und Kindesunterhalt**: § 14 Abs. 2 Nr. 19 WoGG erfasst Bezüge von Nicht-Haushaltsmitgliedern (also Kindesunterhalt des anderen Elternteils); `wohngeld.rules.ts` liest `unterhaltErhaltenCent` nicht. Nur am Gesetzestext gesehen, Ausnahmen der Nr. 19 nicht vollständig gelesen → als Nebenbefund prüfen.
- **Elterngeld beim 600-€-Test**: RL nennt § 10 Abs. 5 BEEG als Beispiel für anrechnungsfreies Einkommen; dessen genaue Reichweite im SGB II nicht geprüft.
- **Zahlungen Dritter an das Kind** (UVG-RL 1.5.9, z. B. Großeltern) und **SGB-VIII-Bedarfsdeckung** (§ 1 Abs. 4 S. 2) nicht ausgewertet; für den Vorab-Check als Hinweis genug.
- Die UVG-RL wurde von einem Drittanbieter-Server geladen (Deckblatt und Inhalt BMBFSFJ, Stand 12.12.2025); eine Fassung auf bmbfsfj.de wurde nicht gefunden.
