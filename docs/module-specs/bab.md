# Modul-Spec: Berufsausbildungsbeihilfe (BAB, §§ 56–72 SGB III)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3.1 · Plan: [PROJEKT.md](../../PROJEKT.md) 8 C
Berechnungstiefe: **detailliert** · Berechnungsart: `bedarfsdeckung`, personenbezogen · Code-Key `bab` (Gruppe `ausbildungsfoerderung`) · Betragsart: Vollzuschuss
Stand der Recherche: **19.12.2026**. Grundsatz: „lieber ehrlich unvollständig als still falsch“.

Kennzeichnung: **[P]** Wortlaut an der Primärquelle geprüft · **[A]** Fachliche Weisung oder Merkblatt der Bundesagentur (bindet die Agenturen, nicht Gerichte) · **[R]** aus geprüften Werten selbst errechnet oder geschlossen · **nicht bestätigt** = offen, nicht raten.

## Kurzfassung

1. BAB gibt es **nur außerhalb des Elternhaushalts** (§ 60 Abs. 1 Nr. 1). Unter 18 zusätzlich nur, wenn der Betrieb von den Eltern aus nicht in angemessener Zeit erreichbar ist — außer verheiratet (gewesen), mit Kind oder schwerwiegende soziale Gründe (§ 60 Abs. 2).
2. Bedarf 2026: **822 €** (§ 61 Abs. 1 = § 13 Abs. 1 Nr. 1 + Abs. 2 Nr. 2 BAföG: 442 + 380) **+ 16 € Arbeitskleidung + Fahrkosten + 160 € je Kind**. Kein Kranken-/Pflegeversicherungszuschlag.
3. Die Ausbildungsvergütung wird nach Sozialpauschale (22,3 %) und einer pauschalen Steuer **fast voll** angerechnet. Frei bleiben nur **85 €**, und die nur, wenn der Betrieb von den Eltern aus nicht erreichbar ist. Der BAföG-Freibetrag (389 €) gilt **nicht** für die Vergütung.
4. Elterneinkommen wie beim BAföG (vorletztes Jahr, §§ 21–25, § 11 Abs. 4), mit **+901 €** Freibetrag bei Nichterreichbarkeit. **Keine** elternunabhängige Förderung nach § 11 Abs. 3 BAföG, **kein** Vermögen.
5. **30. BAföGÄndG** (BT-Drs. 21/8405): nicht verkündet; 2./3. Lesung im Bundestag am 14.01.2027 angesetzt. Er hebt den BAB-Bedarf **automatisch** über die BAföG-Verweise: ab 01.04.2027 **882 €**, ab 01.08.2027 **909 €**, ab 01.04.2029 **964 €**; Sozialpauschale ab 01.04.2027 22,2 %. Die BAB-eigenen Beträge (85 €, 901 €, 16 €) bleiben bis 2028/2029 gleich. → `vorbehalte`.
6. **Wohngeld**: § 20 Abs. 2 Nr. 2 WoGG nennt § 56 SGB III. Wer allein wohnt und dem Grunde nach BAB bekommen kann, hat **kein Wohngeld — auch wenn die BAB wegen hoher Vergütung 0 € ist**. **Neue Grundsicherung**: BAB-Azubis sind **nicht** ausgeschlossen (§ 7 Abs. 5 SGB II trifft nur Wohnheim/Internat nach § 61 Abs. 2).

## 1. Quellen (alle abgerufen am 19.12.2026)

| Kürzel | Quelle | Stand |
| --- | --- | --- |
| SGB III | https://www.gesetze-im-internet.de/sgb_3/ (XML-Gesamttext `…/sgb_3/xml.zip`) | zuletzt geändert durch Art. 10b G v. 14.12.2026, BGBl. 2026 I Nr. 383 |
| BAföG | https://www.gesetze-im-internet.de/baf_g/ | zuletzt geändert durch Art. 11 Abs. 1 G v. 16.04.2026, BGBl. 2026 I Nr. 107 |
| SGB II | https://www.gesetze-im-internet.de/sgb_2/ (§§ 7, 11a, 11b, 27, 28) | zuletzt geändert durch Art. 1a G v. 16.04.2026 |
| SGB XII | https://www.gesetze-im-internet.de/sgb_12/__22.html | zuletzt geändert durch Art. 10f G v. 14.12.2026 |
| WoGG | https://www.gesetze-im-internet.de/wogg/ (§§ 14, 20) | zuletzt geändert durch Art. 11 Abs. 8 G v. 16.04.2026 |
| RegE | 30. BAföGÄndG, BT-Drs. 21/8405 v. 07.10.2026, https://dserver.bundestag.de/btd/21/084/2108405.pdf — Art. 1–3 (BAföG), Art. 4 (SGB II), **Art. 5–7 (SGB III)**, Art. 9 (Inkrafttreten) | Entwurf |
| TO BT | Tagesordnung 120.–122. Sitzung, https://www.bundestag.de/resource/blob/473450/Tagesordnung-komplett-kommende-Woche.pdf — TOP 5, Do. 14.01.2027: 2./3. Beratung 30. BAföGÄndG, Beschlussempfehlung „Drucksache 21/…“ | Stand 17.12.2026 |
| FW | Fachliche Weisungen BAB der BA, Übersicht https://www.arbeitsagentur.de/ueber-uns/veroeffentlichungen/gesetze-und-weisungen/sgbiii-arbeitsfoerderung; Einzeldateien `https://www.arbeitsagentur.de/datei/fw-sgb-iii-NN_baXXXXXX.pdf` (§ 56: ba030710, § 60: ba030600, § 61: ba030875, § 63: ba030590, § 64: ba030690, § 67: ba030705, § 68: ba030620) | § 60, § 63: gültig ab 01.08.2019; § 61, § 64, § 67, § 68: gültig ab 01.08.2024 |
| MB | BA-Merkblatt „Die Berufsausbildungsbeihilfe (BAB) — Informationen für Jugendliche“, Oktober 2024, https://www.arbeitsagentur.de/datei/merkblatt-bab_ba030750.pdf | Werte ab 01.08.2024 |
| BA-Seite | https://www.arbeitsagentur.de/bildung/ausbildung/berufsausbildungsbeihilfe-bab | ohne Datum |

Hinweis zu FW 67: Sie druckt die BAföG-Verwaltungsvorschrift ab und **streicht** sichtbar, was für BAB nicht gilt. Die Textextraktion zeigt Streichungen nicht. Aussagen aus diesen Abschnitten sind nur übernommen, wenn sie zum Gesetz und zu den Rechenbeispielen der BA passen.

## 2. Anspruchsvoraussetzungen

### 2.1 Förderungsfähige Ausbildung (§ 57) [P]

- Staatlich anerkannter Ausbildungsberuf nach BBiG, HwO oder Seearbeitsgesetz, **betrieblich oder außerbetrieblich**, oder Pflegeausbildung nach Teil 2 PflBG / AltPflG **betrieblich**, **mit Berufsausbildungsvertrag** (Abs. 1).
- **Erste** Berufsausbildung (Abs. 2 S. 1). Eine zweite nur, wenn die berufliche Eingliederung anders dauerhaft nicht zu erreichen ist (Abs. 2 S. 2) → nie selbst entscheiden: `nicht_pruefbar`. MB: Nach einer abgeschlossenen mindestens zweijährigen Ausbildung *„gleich welcher Art (betrieblich, außerbetrieblich, schulisch)“* steht BAB *„grundsätzlich nicht zu“* [A].
- Nach Abbruch erneut, wenn ein berechtigter Grund bestand (Abs. 3) → `nicht_pruefbar`.
- **Schulische** Ausbildungen (Berufsfachschule, z. B. Physiotherapie) sind kein BAB-Fall [A, MB], sondern BAföG.
- **Teilzeitberufsausbildung** ist förderungsfähig, mit vollem Bedarf (FW 61.0.5) [A]. Anders als beim BAföG kein Nein.
- Teilweise im Ausland bis ein Jahr (§ 58) — nicht abgefragt, Hinweis.

### 2.2 Personenkreis (§ 60) [P]

| Regel | Wortlaut / Inhalt |
| --- | --- |
| Abs. 1 Nr. 1 | *„außerhalb des Haushalts der Eltern oder eines Elternteils wohnt“* — **immer** Voraussetzung |
| Abs. 1 Nr. 2 | *„die Ausbildungsstätte von der Wohnung der Eltern oder eines Elternteils aus nicht in angemessener Zeit erreichen kann“* |
| Abs. 2 | Nr. 2 von Abs. 1 gilt nicht bei: 1. **18 Jahre oder älter**, 2. verheiratet/verpartnert **ist oder war**, 3. lebt mit mindestens einem Kind zusammen, 4. *„aus schwerwiegenden sozialen Gründen nicht auf die Wohnung der Eltern … verwiesen werden kann“* |
| Abs. 3 | Aufenthaltsgestattung (Asylverfahren): ausgeschlossen. Geduldete: erst nach 15 Monaten ununterbrochenem Aufenthalt |

Auslegung der BA [A, FW 60]:
- Leben Azubi und Eltern zusammen, *„ist immer von einem Wohnen im Haushalt der Eltern auszugehen“* (60.1.2).
- Getrennte Eltern: maßgebend die Wohnung des sorgeberechtigten Elternteils, bei gemeinsamer Sorge beide prüfen (60.1.3).
- **Angemessene Zeit**: Wegezeit hin und zurück über **2 Stunden** mit den zweckmäßigsten Verbindungen, einschließlich Wartezeiten; der Weg zur Berufsschule zählt nicht (60.1.6). Gleiche Grenze wie BAföG.
- Schwerwiegende soziale Gründe u. a.: nie bestehende oder nachhaltig gestörte Eltern-Kind-Beziehung, Gefahr durch Sucht oder psychische Erkrankung eines Elternteils; immer bei Hilfe zur Erziehung nach §§ 33–35 SGB VIII (60.2.1, 60.2.2).
- Nichtdeutsche gehören *„grundsätzlich“* dazu (60.3.0).
- **Wohnung im Eigentum der Eltern**: anders als § 13 Abs. 3a BAföG zählt sie als **außerhalb**, wenn sie *„von deren Lebensmittelpunkt räumlich getrennt ist“* (FW 61.1.2) [A]. Die BAföG-Antwort `eigentumDerEltern` ist für BAB also „außerhalb“.

Menschen mit Behinderungen bekommen BAB auch bei den Eltern (§ 116 Abs. 3, 4) oder Ausbildungsgeld (§ 122) — der Wizard fragt keine Behinderung ab (`hasDisability` immer `false`), daher nur Hinweis (SPEC 3.1).

### 2.3 Berufsvorbereitende Bildungsmaßnahme (BvB, § 56 Abs. 2) — Empfehlung: nur Hinweis

Rechtslage [P]: Anspruch auch bei den Eltern; Bedarf § 62: **276 €** bei den Eltern (§ 12 Abs. 1 Nr. 1 BAföG), **666 €** sonst (§ 12 Abs. 2 Nr. 1); Einkommen wird **nicht** angerechnet (§ 67 Abs. 4); KV/PV nach § 64 Abs. 2, wenn nicht anders versichert; Fahrkosten § 63. Gestattete ausgeschlossen (§ 56 Abs. 2 S. 3).

**Empfehlung: nicht rechnen, nur Hinweis.** Gründe: Die BvB wird von der Agentur selbst zugewiesen, die BAB läuft mit der Maßnahme (FW 56.2.1 Vordrucke BvB) — wer in einer BvB ist, sitzt schon bei der Agentur. Eine eigene Antwortoption kostet Fragen (Versicherung, Fahrkosten) für einen kleinen Kreis. Hinweistext: „In einer berufsvorbereitenden Maßnahme der Agentur für Arbeit gibt es BAB auch, wenn du bei deinen Eltern wohnst. Dein Einkommen zählt dabei nicht. Frag deine Berufsberatung.“ Betrag nicht nennen. Einstiegsqualifizierung (§ 54a) ist ein Zuschuss an den Betrieb, keine BAB.

**Achtung Wohngeld**: § 20 Abs. 2 Nr. 2 WoGG nennt § 56 insgesamt, also auch BvB-Teilnehmende [P]. Bei BvB-Antwort → Wohngeld-Ausschluss `offen`.

### 2.4 Antrag und Dauer

- *„rückwirkend längstens vom Beginn des Monats an …, in dem die Leistungen beantragt worden sind“* (§ 325 Abs. 1) [P] → prominent auf die Karte (SPEC 3.1 Nr. 4).
- Bewilligungszeitraum **in der Regel 18 Monate** (§ 69 Abs. 1 S. 2) [P].
- Zuschuss, keine Rückzahlung [A, BA-Seite].
- Auszahlung auf volle Euro kaufmännisch, **unter 10 € keine Zahlung** (§ 71) [P].
- Antrag online über `arbeitsagentur.de/eservices`, persönlich oder 0800 4 5555 00 [A, MB].

## 3. Bedarf (§§ 61–65)

| Baustein | 2026 | Norm | Status |
| --- | --- | --- | --- |
| Lebensunterhalt außerhalb des Elternhaushalts | **822 €** = 442 + 380 | § 61 Abs. 1 i.V.m. § 13 Abs. 1 Nr. 1, Abs. 2 Nr. 2 BAföG (*„jeweils geltende“*) | [P], [R] |
| Wohnheim/Internat/sozialpädagogisch begleitet, volle Verpflegung | vereinbarte Entgelte + 115 € (unter 27 + sozialpäd. Begleitung) | § 61 Abs. 2 | [P] → `nicht_pruefbar` |
| Arbeitskleidung | **16 €** | § 64 Abs. 1 | [P] |
| Kinderbetreuung je *„aufsichtsbedürftigem“* Kind | **160 €** | § 64 Abs. 3 S. 1 | [P]; Altersgrenze **nicht bestätigt** (siehe 9) |
| Pendelfahrten Unterkunft ↔ Betrieb ↔ Berufsschule | tatsächliche Kosten, günstigstes ÖPNV, 2. Klasse; mit Auto Wegstreckenentschädigung § 5 Abs. 1 BRKG; **höchstens 588 €** | § 63 Abs. 1 Nr. 1, Abs. 3; Deckel § 86: 420 + 168 | [P], [R] |
| Familienheimfahrt (eine im Monat) und einmal An-/Abreise | tatsächliche Kosten | § 63 Abs. 1 Nr. 2 — **nur bei „erforderlicher auswärtiger Unterbringung“**, d. h. Betrieb von den Eltern aus nicht in angemessener Zeit erreichbar | [P]; [A] FW 63.1.3 |
| Sonstige unvermeidbare Kosten | Ermessen | § 64 Abs. 3 S. 2 | nicht abbilden |
| Kranken-/Pflegeversicherung | **kein Zuschlag** (§ 13a BAföG wird nicht in Bezug genommen; § 64 Abs. 2 nur BvB) | § 61, § 64 | [P], [R] |
| Blockunterricht | Bedarf wie sonst, keine Förderung nur für Blockzeiten | § 65 | [P] |

Bei den Eltern gibt es **keinen** Bedarfssatz für Berufsausbildung (§ 61 kennt nur „außerhalb“) — das folgt aus § 60 Abs. 1 Nr. 1.

Kontrolle gegen das Merkblatt der BA (Stand 08/2024): Gesamtbedarf 822 + 16 + 49 (Monatskarte) + 56 bzw. 83 (Heimfahrt) = 943 bzw. 970 € [A, MB] — deckt sich.

## 4. Einkommensanrechnung (§ 67)

Reihenfolge (Abs. 1) [P]: 1. Azubi, 2. Ehegatte/Lebenspartner, nicht dauernd getrennt, 3. Eltern. **Unverheiratete Partner zählen nicht** (wie BAföG).

Grundregel (Abs. 2 S. 1) [P]: *„gelten § 11 Absatz 4 sowie die Vorschriften des Vierten Abschnitts des Bundesausbildungsförderungsgesetzes [= §§ 21–25] mit den hierzu ergangenen Rechtsverordnungen entsprechend“*.

### 4.1 Wo BAB vom BAföG abweicht — Liste für den gemeinsamen Code

| Thema | BAföG (`bafoeg.rules.ts`) | BAB | Quelle |
| --- | --- | --- | --- |
| Bezug | Bedarf §§ 12, 13 nach Schulart | immer § 13 Abs. 1 Nr. 1 + Abs. 2 Nr. 2 (822 €), plus §§ 63, 64 | § 61 [P] |
| KV/PV-Zuschlag § 13a | ja | **nein** | [P, R] |
| Kinderzuschlag | § 14b: 160 € je Kind unter 14 | § 64 Abs. 3: 160 € je *aufsichtsbedürftigem* Kind | [P] |
| Zeitraum eigenes Einkommen | im Bewilligungszeitraum (§ 22 Abs. 1) | *„zum Zeitpunkt der Antragstellung absehbar“* (§ 67 Abs. 2 S. 2 Nr. 2) | [P] |
| Werbungskosten der Vergütung | Pauschbetrag 1/12 (§ 22 Abs. 1 S. 2) | **keine** (§ 67 Abs. 2 S. 2 Nr. 1); FW 67.2 B 22.1.0: Pauschbetrag *„nicht auf die Ausbildungsvergütung … anzuwenden“* | [P], [A] |
| Freibetrag auf die Vergütung | § 23 Abs. 3: voll angerechnet, kein Freibetrag | **85 €**, nur wenn Betrieb von den Eltern aus nicht in angemessener Zeit erreichbar (§ 67 Abs. 2 S. 2 Nr. 3) | [P]; Bedingung auch für die 85 €: [A, MB: *„können nur dann angesetzt werden, wenn tägliche Pendelfahrten … unzumutbar sind“*] |
| Freibetrag 389 € (§ 23 Abs. 1 Nr. 1) | auf alles eigene Einkommen | nur auf **anderes** eigenes Einkommen (Nebenjob, Selbstständigkeit), nicht auf die Vergütung (FW 67.2 B 23.1.2) | [A] |
| Freibeträge eigener Ehegatte 850 / Kind 770 (§ 23 Abs. 1 Nr. 2, 3) | ja | nicht gegen die Vergütung (§ 23 Abs. 3 *„abweichend von den Absätzen 1 und 2 voll angerechnet“*) | [P, R] |
| Steuer auf eigenes Einkommen | im Modul nicht abgezogen (Hinweis) | **Pauschale: 15 % der Einkünfte über 1.255 €** im Monatsdurchschnitt des Bewilligungszeitraums, Sonderzahlungen eingerechnet (FW 67.2 B 21.1.31, *„für Bewilligungszeiträume ab 01.08.2024“*) | [A]; Wert 2026/2027 **nicht bestätigt** (letzte Fassung 08/2024) |
| Sozialpauschale eigene Vergütung | 22,3 %, max. 17.200 €/Jahr | gleich, *„immer einzuräumen“*, auch ohne eigene Beiträge (FW 67.2 B 21.1.32a) | [P], [A] |
| Härtefreibetrag eigenes Einkommen (§ 23 Abs. 5) | ja | nicht auf die Vergütung (FW 67.2 B 23.5.1) | [A] |
| Elterneinkommen: Jahr | vorletztes Kalenderjahr (§ 24 Abs. 1) | **gleich** — § 67 Abs. 2 Nr. 2 weicht nur beim Azubi ab | [P] |
| Elternfreibeträge | 2.540 / je 1.690; +770 je Kind; 50 % − 5 % je Kind; § 11 Abs. 4 Teilung | **gleich, plus 901 €** bei Nichterreichbarkeit (§ 67 Abs. 2 S. 2 Nr. 3) | [P] |
| 901 € bei getrennten Eltern | — | **ein** Betrag, im Verhältnis der Resteinkommen aufgeteilt, wenn sich für beide ein Anrechnungsbetrag ergibt (FW 67.2.4, Beispiel 800 : 550 €) | [A] |
| 901 € je Kind | — | *„für jeden Auszubildenden, der dem Grunde nach die Voraussetzungen für den Anspruch auf Berufsausbildungsbeihilfe erfüllt und für den die Leistung beantragt wurde“* (FW 67.2.3) | [A] |
| Elternunabhängig (§ 11 Abs. 3 BAföG: Abendgymnasium, ab 30, 5 Jahre Arbeit) | ja | **gibt es nicht** — § 67 Abs. 2 verweist nur auf § 11 Abs. 4 und §§ 21–25 | [P, R] |
| Eltern außer Betracht | § 11 Abs. 2a | § 67 Abs. 5: Aufenthalt unbekannt, rechtlich/tatsächlich gehindert **oder** *„soweit ein Unterhaltsanspruch nicht besteht oder dieser verwirkt ist“* (FW 68.2.3: z. B. Zweitausbildung, Eltern leistungsunfähig § 1603 BGB, Verwirkung § 1611 BGB) | [P], [A] |
| Vorausleistung, wenn Eltern nicht zahlen | § 36 | § 68 | [P] |
| **Vermögen** | §§ 26–30 angerechnet | **nicht** angerechnet — § 67 verweist nicht auf den Fünften Abschnitt | [P, R] |
| Mindestbetrag, Rundung | § 51: < 10 € → 0, kaufmännisch | § 71: gleich | [P] |
| Darlehensanteil | Hochschule ½ | **nie**, Vollzuschuss | [A] |
| Leistungen Dritter zur Aufstockung der BAB | — | nicht angerechnet (§ 67 Abs. 2 S. 2 Nr. 4) | [P] |
| Ausbildung im Betrieb der Eltern/des Ehegatten | — | mindestens tarifliche/ortsübliche Vergütung (§ 67 Abs. 3) → Hinweis | [P] |

Kindergeld ist kein Einkommen des Azubi (§ 21 Abs. 3 Nr. 4 BAföG mit EinkV, *„ausschließlich“*; FW 67.2 B 23.2.1 *„Kindergeld ist keine Einnahme im Sinne des Absatzes 2“*) [P, A]. Unterhalt der Eltern ist kein Einkommen (§ 21 Abs. 3 Nr. 4 BAföG; FW 67.2 B 21.3.7a) [P, A]. Waisenrente: 190 € frei (§ 23 Abs. 4 Nr. 1 BAföG; FW 67.2 B 23.4) [P, A] → wie BAföG `nicht_pruefbar` bei Renten.

### 4.2 Rechenweg

Alle Beträge je Monat, ungerundet bis zum Schluss (konventionen.md 4).

```
erreichbar = Betrieb von der Wohnung der Eltern (eines Elternteils) aus in ≤ 2 Std. hin und zurück

G  = 822                                   // § 61 Abs. 1: bafoeg.grundbedarf.fachschuleKolleg + bafoeg.unterkunft.auswaerts
   + 16                                    // § 64 Abs. 1
   + min(fahrkostenMonat, 588)             // § 63 Abs. 1 Nr. 1, Abs. 3 S. 3, § 86
   + (erreichbar ? 0 : heimfahrtMonat)     // § 63 Abs. 1 Nr. 2
   + 160 × aufsichtsbeduerftigeKinder      // § 64 Abs. 3 S. 1

v  = Vergütung brutto + Sonderzahlungen/12
EA = v − min(v × 0,223, 17.200/12)          // § 21 Abs. 2 Nr. 1 BAföG; KEINE Werbungskosten (§ 67 Abs. 2 S. 2 Nr. 1)
     − 0,15 × max(0, v − 1.255)             // FW 67.2 B 21.1.31
     − (erreichbar ? 0 : 85)                // § 67 Abs. 2 S. 2 Nr. 3
EA = max(0, EA)
EN = max(0, (nebenjob − 102,50) × 0,777 − 389)   // anderes eigenes Einkommen, § 23 Abs. 1 Nr. 1 (ANNAHME Pauschbetrag, siehe 9)

EP = anrechnung(Ehegatte, 1.690, n)        // wie BAföG; nur verheiratet/verpartnert
EE = wie BAföG elternanrechnung(), aber:
     - kein § 11 Abs. 3 (nie elternunabhängig)
     - Grundfreibetrag + (erreichbar ? 0 : 901):
         verheiratet zusammen: anrechnung(E1+E2, 2.540 + 901, n)
         sonst: R_i = max(0, E_i − 1.690 − 770 × n); wenn beide R_i > 0: 901 im Verhältnis R1 : R2 teilen,
                sonst ganz bei dem einen; je Elternteil (R_i − Anteil_i) × (0,50 − 0,05 × n)
     - § 11 Abs. 4: geteilt durch (1 + Geschwister in BAföG-/BAB-fähiger Ausbildung)

BAB = rundeEuro(max(0, G − EA − EN − EP − EE)); < 10 € → 0       // § 71
```

`anrechnung`, `elterneinkommenCent`, Geschwisterlogik und `rundeAufEuro` aus `bafoeg.rules.ts` gemeinsam nutzen (PROJEKT 8 C2), mit einem Parameter `zusatzfreibetragCent` für die 901 €. **Nicht** teilen: `elternunabhaengig`, Vermögen, `eigenesEinkommenCent` (BAföG zieht Pauschbetrag ab und 389 € frei, BAB nicht).

### 4.3 Spanne statt Zahl

- Elterneinkommen unbekannt: 0 bis Ergebnis ohne Eltern → `vielleicht` (wie BAföG).
- Erreichbarkeit „weiß ich nicht“ (ab 18 oder mit Ausnahme): untere Grenze ohne 85/901/Heimfahrt, obere mit → Spanne.
- Fahrkosten „weiß ich nicht“: mit 0 rechnen, Hinweis „Fahrkosten kommen dazu“ — die Zahl ist dann Untergrenze.

## 5. Status

| Fall | Status |
| --- | --- |
| Wohnt im Haushalt der Eltern (`beiEltern`; Kind im Haushalt) | `nein` (§ 60 Abs. 1 Nr. 1), Hinweis BvB und § 116 |
| Unter 18, erreichbar, keine Ausnahme nach § 60 Abs. 2 Nr. 2–4 | `nein` (§ 60 Abs. 1 Nr. 2) |
| Unter 18, Erreichbarkeit oder soziale Gründe „unsicher“ | `vielleicht` mit Betrag des günstigen Falls |
| Schulische Ausbildung | kein BAB, Verweis auf BAföG-Karte |
| Zweite Ausbildung, Wiederaufnahme nach Abbruch | `nicht_pruefbar`, Bedarf als Hinweis |
| Wohnheim/Internat mit voller Verpflegung | `nicht_pruefbar` (Entgelte unbekannt), Hinweis § 7 Abs. 5 S. 2 SGB II |
| Andere Staatsangehörigkeit | `vielleicht` mit Betrag + Hinweis: im Asylverfahren keine BAB, Geduldete nach 15 Monaten (§ 60 Abs. 3) |
| Rente/Waisenrente, Selbstständigkeit des Azubi oder der Eltern | `nicht_pruefbar` (wie BAföG) |
| Ausbildung im Betrieb der Eltern | Hinweis § 67 Abs. 3, Betrag mit Vorbehalt |
| Anrechnung ≥ Bedarf | `nein`; Text: Wohngeld trotzdem ausgeschlossen, wenn allein |
| 0 bis unter 10 € oder knapp verfehlt (Schwelle wie BAföG) | `vielleicht` |
| Beginn in einem späteren Monat | wie BAföG `abBeginn` |

## 6. Wirkung auf andere Leistungen

### 6.1 Wohngeld [P]

§ 20 Abs. 2 S. 1 Nr. 2 WoGG: kein Wohngeld, *„wenn allen Haushaltsmitgliedern eine der folgenden Leistungen dem Grunde nach zusteht oder im Fall ihres Antrages dem Grunde nach zustünde: … Leistungen nach den §§ 56, 116 Absatz 3 oder 4 oder § 122 des Dritten Buches“*. S. 2: *„auch, wenn dem Grunde nach Förderungsberechtigte der Höhe nach keinen Anspruch auf Förderung haben“*. S. 4: laufendes Wohngeld wird bis Ende des Bewilligungszeitraums weitergezahlt, in den der Ausbildungsbeginn fällt.

„Dem Grunde nach“ = förderungsfähige Ausbildung (§ 57) **und** Personenkreis (§ 60) [R]. Einkommen der Eltern oder hohe Vergütung ändern daran nichts. Also:

| BAB-Antworten (eine Person) | `babWirkung.ausschluss.wohngeld` |
| --- | --- |
| § 57 und § 60 erfüllt (auch wenn BAB = 0) | `ausgeschlossen` |
| wohnt bei den Eltern; unter 18 erreichbar ohne Ausnahme; zweite Ausbildung „nein“ zu § 57 Abs. 2; Gestattete | `nicht` |
| Erreichbarkeit/soziale Gründe/zweite Ausbildung/Staatsangehörigkeit offen; BvB | `offen` |

Orchestrator wie bei BAföG (orchestrator.md 5.3): `nein` nur, wenn **alle** im Haushalt BAföG oder BAB dem Grunde nach haben. Im Einpersonenhaushalt mit beantworteten BAB-Fragen ist das eindeutig — das erfüllt PROJEKT 8 C „Fertig, wenn“. Bei mehreren Personen muss der Orchestrator BAföG- und BAB-Wirkung je Person vereinigen (z. B. Studentin + Azubi in einer WG).

Ist Wohngeld nicht ausgeschlossen (Haushalt mit nicht geförderter Person), zählt BAB als Einkommen: § 14 Abs. 2 Nr. 27 Buchst. d WoGG — *„die Hälfte der als Zuschüsse erbrachten … Berufsausbildungsbeihilfen“* [P] → **50 %** der BAB. Die Vergütung selbst zählt beim Wohngeld wie Erwerbseinkommen (Wohngeld-Modul).

### 6.2 Neue Grundsicherung (SGB II) [P]

- § 7 Abs. 5 S. 1 schließt nur BAföG-fähige Ausbildungen aus; S. 2 zusätzlich Azubis mit Bedarf nach **§ 61 Abs. 2** (Wohnheim/Internat), § 62 Abs. 3, § 123 S. 1 Nr. 2, § 124 Nr. 2 SGB III. **Normale BAB-Azubis (§ 61 Abs. 1) sind nicht ausgeschlossen** → aufstockend möglich. `babWirkung.ausschluss.buergergeld`: `nicht`; bei Wohnheim `ausgeschlossen` (dann nur § 27: Mehrbedarfe, Härte-Darlehen).
- BAB ist Einkommen, **außer den 160 € Kinderbetreuung** (§ 11a Abs. 3 S. 2 Nr. 4: *„die Berufsausbildungsbeihilfe nach dem Dritten Buch mit Ausnahme der Bedarfe nach § 64 Absatz 3 Satz 1“*).
- Unter 25 in einer nach § 57 Abs. 1 förderungsfähigen Ausbildung wird von der Vergütung statt der Absetzbeträge nach § 11b Abs. 1 S. 1 Nr. 3–5 der Betrag nach § 8 Abs. 1a SGB IV abgesetzt (§ 11b Abs. 2b S. 1 Nr. 2). Von BAB mindestens 100 € nur, *„wenn die Absetzung nicht bereits nach Satz 1 … erfolgt ist“* (S. 4) → bei Vergütung meist keine zusätzlichen 100 € [R]. Umsetzung im NG-Modul.
- BAB ist vorrangig (Antrag nötig); Wohngeld-Ausschluss bei NG-Bezug ohnehin (§ 7 WoGG).
- 30. BAföGÄndG Art. 4 ändert § 7 Abs. 6 Nr. 2 SGB II erst ab 01.04.2029 und betrifft nur BAföG [P].

### 6.3 Grundsicherung (SGB XII) [P]

§ 22 Abs. 1: Ausbildung *„im Rahmen … der §§ 51, 57 und 58 des Dritten Buches dem Grunde nach förderungsfähig“* → kein Anspruch nach dem 3. und 4. Kapitel (Härte: Beihilfe/Darlehen). Abs. 2 Nr. 1 nimmt aus, wer *„auf Grund von § 60 Absatz 1 und 2 des Dritten Buches keinen Anspruch auf Berufsausbildungsbeihilfe“* hat; Nr. 2 BvB bei den Eltern (§ 62 Abs. 1). Also: `grundsicherung` `ausgeschlossen`, wenn § 57 erfüllt und § 60 erfüllt; `nicht`, wenn § 60 scheitert. Praktisch selten (Erwerbsminderung + Ausbildung).

### 6.4 Weitere

- **Kindergeld**: läuft für Azubis unter 25 weiter und ist kein BAB-Einkommen (4.1). Keine Wirkung.
- **Kinderzuschlag**: BAB setzt Wohnen außerhalb voraus; das Kind ist dann nicht im KiZ-Haushalt. Keine Kante nötig [R].
- **Unterhaltsvorschuss**: verlangt Wohnen bei einem Elternteil; BAB wird ohnehin nicht angerechnet (UVG-RL 2.5.2.3, siehe unterhaltsvorschuss-recherche). Keine Kante.
- **Bildung und Teilhabe**: Bildungsbedarfe nur für Schüler·innen, die *„keine Ausbildungsvergütung erhalten“* (§ 28 Abs. 1 S. 2 SGB II) [P]. BAB löst keinen BuT-Hinweis aus.
- **Rundfunkbeitrag**: § 4 Abs. 1 Nr. 5 Buchst. b RBStV nennt BAB *„nach dem Dritten Kapitel, Dritter Abschnitt, Dritter Unterabschnitt des Dritten Buches“* = §§ 56 ff. (Gliederung im SGB-III-XML geprüft) [P]. Da BAB immer Wohnen außerhalb voraussetzt, Auslöser: `bab` in `ja`/`vielleicht`. Text wie BAföG-Zusatz (folgeleistungen.md 4.3). `nachrangig` und 0 € lösen nicht aus — nur Empfänger werden befreit.
- **Mobilitätszuschuss § 73a**: Kann-Leistung, nur Hinweis (SPEC 3.1).

## 7. Wizard

Kleinste ehrliche Fassung. Eigener Schritt `bab`, wenn BAB ausgewählt ist; Felder, die der BAföG-Schritt schon hat, werden **nicht** zweimal gefragt (gemeinsamer Zustand, wenn beide ausgewählt sind).

**Schon vorhanden und wiederverwendbar**:

| Angabe | Wo | Für BAB |
| --- | --- | --- |
| Person, Geburtsdatum, Status `ausbildung` | Haushalt | Alter (§ 60 Abs. 2 Nr. 1), Auswahl der Person (wie `bafoegPersonen`) |
| Vergütung brutto, Sonderzahlungen | `einkommen.arten.erwerbstaetigkeitCent`, `sonderzahlungenJahrCent` | EA |
| Kinder im Haushalt | Haushalt | § 60 Abs. 2 Nr. 3, § 64 Abs. 3 |
| Partner im Haushalt | Haushalt | Frage „verheiratet?“ |
| `wohnen` (eigene / beiEltern / eigentumDerEltern) | BAföG-Schritt | `eigentumDerEltern` = außerhalb (FW 61.1.2) |
| `beginn`, `staatsangehoerigkeit` | BAföG-Schritt | Einkommensjahr, § 60 Abs. 3 |
| `verheiratet`, `ehegatte` | BAföG-Schritt | § 60 Abs. 2 Nr. 2, EP |
| `eltern.situation`, `eltern.teile[]`, `geschwisterInAusbildung`, `geschwisterSonstige` | BAföG-Schritt | EE (gleiche Bedeutung; „in BAföG- oder BAB-fähiger Ausbildung“ steht schon im Schema) |

**Neu, in dieser Reihenfolge**:

| Nr. | Frage | Wann | Wofür |
| --- | --- | --- | --- |
| 1 | Art: Ausbildung im Betrieb (auch außerbetrieblich, Pflege) mit Vertrag / berufsvorbereitende Maßnahme der Agentur / schulisch | immer | § 57, BvB-Hinweis, Verweis BAföG |
| 2 | Wohnst du bei deinen Eltern? (BAföG-Feld `wohnen`) | nicht bei `istKind` | § 60 Abs. 1 Nr. 1 — „ja“ beendet den Schritt |
| 3 | Wohnheim oder Internat mit voller Verpflegung? ja/nein | außerhalb | § 61 Abs. 2 |
| 4 | Ist es deine erste Berufsausbildung? ja / nein / unsicher | immer | § 57 Abs. 2 |
| 5 | Brauchst du von deinen Eltern aus mehr als 2 Stunden zum Betrieb und zurück? ja / nein / weiß nicht | außerhalb | § 60 Abs. 1 Nr. 2 (unter 18), 85 €, 901 €, Heimfahrt |
| 6 | Kannst du aus schwerwiegenden Gründen nicht bei deinen Eltern wohnen (z. B. Jugendhilfe, Gewalt, Sucht)? ja / nein / unsicher | unter 18, Frage 5 ≠ ja, nicht verheiratet (gewesen), kein Kind | § 60 Abs. 2 Nr. 4 |
| 7 | Warst du schon einmal verheiratet? | unter 18, kein Partner, kein Kind, Frage 5 ≠ ja | § 60 Abs. 2 Nr. 2 („ist oder war“) |
| 8 | Fahrkosten im Monat zu Betrieb und Berufsschule (€), „weiß ich nicht“ | außerhalb | § 63 Abs. 1 Nr. 1 |
| 9 | Kosten einer Fahrt zu den Eltern und zurück (€) | Frage 5 = ja | § 63 Abs. 1 Nr. 2 |
| 10 | Davon Nebenjob (€ brutto), optional | Person hat Erwerbseinkommen | Trennung Vergütung / anderes Einkommen |

Die Elternfragen (Situation, Einkünfte und Steuern im vorletzten Jahr, Geschwister) kommen **unverändert aus dem BAföG-Schritt**, aber **ohne** die Weiche `vorherGearbeitet` und ohne Abendgymnasium/ab-30-Abkürzung (keine Elternunabhängigkeit). Die Option `keine` (Eltern verstorben/unbekannt) entspricht § 67 Abs. 5 S. 1.

Nicht fragen: Vermögen, Krankenversicherung, Regelstudienzeit, Ausnahme ab 45 (BAB kennt keine Altersgrenze — nur § 60 Abs. 2 Nr. 1 ab 18) [P].

## 8. BAföG-Antwort „betriebliche Ausbildung“ (PROJEKT 8 C4)

Heute an diesen Stellen:

| Datei | Stelle | Heute |
| --- | --- | --- |
| `packages/eligibility/src/rules/bafoeg.rules.ts` | `rechne()`, Zweig `art === 'betrieblich'` (≈ Z. 247) | `keinAnspruch('Für eine Ausbildung im Betrieb gibt es kein BAföG. Dafür gibt es die Berufsausbildungsbeihilfe (§ 56 SGB III). Frag bei der Agentur für Arbeit nach.')` |
| dieselbe | `ausschlussDurchAusbildung()`, `if (art === 'betrieblich') return {};` (≈ Z. 202) | keine Wirkung → Orchestrator „wie ohne Antwort“ |
| `apps/web/src/schemas/bafoeg-fragen.ts` | `bafoegFragen()`, Z. 80 | Schritt endet nach der Art |
| `apps/web/src/shared/locales/de.json` | Z. 178 | Label „Ausbildung in einem Betrieb (Lehre)“ |
| `packages/eligibility/src/orchestrator.ts` | Z. 929 (Kommentar), Z. 974 (Wohngeld-Text nennt BAB) | bleibt sinngemäß |
| `docs/orchestrator.md` 5.3 | letzte Tabellenzeile „betriebliche Ausbildung … wie ohne Antwort“ | durch BAB-Wirkung ersetzen |
| `docs/module-specs/folgeleistungen.md` 4.2 | „BAB, Ausbildungsgeld: kommen mit Schritt C“ | Auslöser `bab` ergänzen |

Vorschlag neuer Text (BAföG-Karte, `nein`):
- BAB ausgewählt: „Für eine Ausbildung im Betrieb gibt es kein BAföG, sondern Berufsausbildungsbeihilfe. Was dir zusteht, steht auf der Karte „Berufsausbildungsbeihilfe“.“
- BAB nicht ausgewählt: „Für eine Ausbildung im Betrieb gibt es kein BAföG, sondern Berufsausbildungsbeihilfe von der Agentur für Arbeit. Wähl sie mit aus, dann rechnen wir sie dir aus.“

Label ergänzen: „Ausbildung in einem Betrieb (Lehre, auch Pflegeausbildung)“ — die Pflegeausbildung nach PflBG ist betrieblich (§ 57 Abs. 1) und damit BAB, nicht BAföG.

## 9. Vereinfachungen, Annahmen, nicht bestätigt

- **Aufsichtsbedürftige Kinder** (§ 64 Abs. 3): Weder Gesetz noch FW 64 nennen ein Alter. **Annahme: unter 14** (wie § 14b BAföG), im Report benannt. Nicht bestätigt.
- **Steuerpauschale** 15 % über 1.255 €: FW-Stand 08/2024; ob die BA sie für 2026/2027 angepasst hat, **nicht bestätigt**. Wirkt erst ab 1.255 € brutto.
- **Arbeitnehmer-Pauschbetrag beim Nebenjob**: FW 67.2 B 21.1.17 (abgedruckte BAföG-VwV, Streichungen nicht lesbar) sagt, er sei *„vorrangig von der Ausbildungsvergütung abzuziehen“*; § 67 Abs. 2 S. 2 Nr. 1 und das BA-Rechenbeispiel (1.000 → 777 €) ziehen bei der Vergütung keinen ab. Annahme: 102,50 € beim Nebenjob. **Nicht bestätigt**.
- Vergütung über 18 Monate: wir nehmen die heutige Vergütung + Sonderzahlungen/12; Steigerungen im 2. Lehrjahr fehlen (Ungenauigkeit, eher zu viel BAB).
- 901 € nur einmal, auch wenn ein Geschwisterkind ebenfalls BAB mit weitem Weg bekommt (FW 67.2.3 würde es je Kind geben) — eher zu wenig BAB, benannt.
- § 67 Abs. 5 S. 2 (kein Unterhaltsanspruch, z. B. späte Erstausbildung nach Jahren im Beruf): nicht entscheidbar → Hinweis auf § 68 Vorausleistung und darauf, dass die Agentur das prüft.
- Wegstreckenentschädigung bei Autofahrten (§ 5 Abs. 1 BRKG): Nutzer·in trägt den Betrag selbst ein; kein eigener Rechner.
- Wohnung im Eigentum der Eltern: ob der Beitragsservice dann befreit, bleibt **nicht bestätigt** (wie BAföG, folgeleistungen.md 4.1).

**Umsetzung 2026-12-19 (C2/C3), zusätzliche Annahmen:**

- Freibetrag nach § 11b Abs. 2b S. 1 Nr. 2 SGB II für Azubis unter 25 in der Neuen Grundsicherung nicht gebaut; BAB geht dort mit der allgemeinen 100-€-Regel ein.
- Kein BAB-Einkommen beim Kinderzuschlag und bei der Grundsicherung SGB XII (dort nur der Ausschluss nach § 22 SGB XII).
- Renten, Miet- und Kapitaleinkünfte der Auszubildenden laufen wie beim BAföG über den Nebenjob-Topf mit 389 € Freibetrag.
- Unter 18 und Fahrzeit „weiß nicht“ ohne andere Ausnahme: gerechnet wird nur der Fall „weit weg“, Status `vielleicht`.
- Sonderzahlungen zählen als Ausbildungsvergütung, durch 12 geteilt.
- Wohngeld bei Alleinwohnenden: `nachrangig` statt `nein`, wenn die Neue Grundsicherung zusätzlich greift; der Grund § 20 Abs. 2 WoGG steht trotzdem zuerst.

## 10. Rechtsstand 2027 und 30. BAföGÄndG

Am 01.01.2027 ändert sich **kein** BAB-Wert [P, R]. Der BAföG-Freibetrag 389 → 413 € (Vorbehalt im Set `2027-01`) betrifft BAB nur beim Nebenjob.

30. BAföGÄndG (RegE BT-Drs. 21/8405; Bundesrat-Stellungnahme 25.09.2026; 2./3. Lesung Bundestag angesetzt 14.01.2027; **nicht beschlossen, nicht verkündet**):

| Wert | heute | ab 01.04.2027 | ab 01.08.2027 | ab 01.04.2029 | Grundlage |
| --- | --- | --- | --- | --- | --- |
| BAB-Bedarf § 61 Abs. 1 | 822 (442 + 380) | **882** (442 + 440) | **909** (469 + 440) | **964** (524 + 440) | Art. 1, 2, 3 (BAföG § 13) über *„jeweils geltende“* [P, R] |
| Sozialpauschale § 21 Abs. 2 Nr. 1 | 22,3 % / 17.200 | 22,2 % / 19.100 | — | — | Art. 1 [P] |
| § 61 Abs. 2 sonstige Bedürfnisse | 115 | — | 118 | 122 | Art. 6, 7 [P] |
| Arbeitskleidung § 64 Abs. 1 | 16 | — | — | 17 | Art. 7 [P] |
| 85 € / 901 € (§ 67 Abs. 2 S. 2 Nr. 3) | 85 / 901 | gleich, neu „§ 67a … zu berücksichtigen“ | — | — | Art. 5 Nr. 3 [P] |
| Dynamisierung § 67a-E | — | — | — | ab **01.08.2028** jährlich +1,5 % (BMAS macht bis 31.05. bekannt) | Art. 5 Nr. 4 [P] |

Anwendung im laufenden Bewilligungszeitraum: § 455b-E — *„Abweichend von § 422“* gelten §§ 66, 67, 67a ab 01.04.2027, § 61 u. a. (Art. 6) ab 01.08.2027 [P]. Begründung zu Art. 5 Nr. 6: *„Die Bedarfe und Freibeträge im BAföG, die auch im SGB III gelten, finden ebenfalls ab dem jeweils maßgeblichen Zeitpunkt sofort Anwendung.“* [P] → anders als beim BAföG (Stufe 01.08. erst ab 01.10. für laufende Zeiträume) gilt bei BAB jeder Schritt **sofort** auch für laufende Bewilligungen [R].

**Folge**: keine Entwurfswerte im Code. Den bestehenden Vorbehalt „30. BAföGÄndG“ im Set `2027-01` um BAB erweitern: Nach Verkündung Sets `2027-04` und `2027-08` mit den verkündeten Werten; BAB folgt dann automatisch über die `bafoeg`-Bedarfswerte und die Sozialpauschale. Vorschlag: `pruefenAb` auf **2027-01-18** vorziehen (nach der 2./3. Lesung), weil die Beschlussempfehlung noch Werte ändern kann. Der BAB-Report sagt ab `2027-01` wie BAföG: „Eine Erhöhung im Lauf des Jahres 2027 ist geplant, aber noch nicht beschlossen.“

## 11. Konstanten (Vorschlag)

Neuer Block `bab` in `2026-01.ts` und `2027-01.ts`, beide gleich. Bedarf und Elternfreibeträge **nicht** doppeln — aus `bafoeg` lesen.

```ts
bab: {
  // § 61 Abs. 1: bafoeg.grundbedarfCent.fachschuleKolleg + bafoeg.unterkunftCent.auswaerts ("jeweils geltende")
  // § 21 Abs. 2 Nr. 1 BAföG: bafoeg.sozialpauschale.angestellt; Elternfreibetraege: bafoeg.*
  arbeitskleidungCent: 1600, // § 64 Abs. 1 SGB III
  kinderbetreuungJeKindCent: 16000, // § 64 Abs. 3 S. 1 SGB III
  kinderbetreuungKindUnterJahren: 14, // ANNAHME: "aufsichtsbeduerftig" ist nicht definiert (bab.md 9)
  pendelfahrtenHoechstensCent: 58800, // § 63 Abs. 3 S. 3 i.V.m. § 86 Nr. 1, 2 SGB III: 420 + 168
  freibetragVerguetungCent: 8500, // § 67 Abs. 2 S. 2 Nr. 3 SGB III, nur bei Nichterreichbarkeit
  freibetragElternZusatzCent: 90100, // § 67 Abs. 2 S. 2 Nr. 3 SGB III, nur bei Nichterreichbarkeit
  steuerpauschale: { satz: 0.15, freiMonatCent: 125500 }, // FW 67.2 B 21.1.31, BWZ ab 01.08.2024
  volljaehrigAbJahren: 18, // § 60 Abs. 2 Nr. 1 SGB III
  mindestbetragCent: 1000, // § 71 S. 2 SGB III
  bewilligungszeitraumMonate: 18, // § 69 Abs. 1 S. 2 SGB III, Regelfall
}
```

Gültigkeit: alle Werte seit 01.08.2024 (29. BAföGÄndG, § 455a SGB III; FW-Stand 08/2024), unverändert bis mindestens 31.03.2027. Arbeitskleidung ändert sich erst 2029, 85/901 erst ab 01.08.2028 (Entwurf).

## 12. Testvektoren (von Hand gerechnet)

Rechtsstand 2026. „Eltern-Einkommen“ = fertiges § 21-Einkommen im Monat (vorletztes Jahr). Vergütung brutto, keine Sonderzahlungen, kein Nebenjob, Steuer laut Pauschale.

### TV 1 — Eigene Wohnung, Betrieb weit weg, Eltern unter dem Freibetrag
19 J., eigene Wohnung, von den Eltern 3 Std. hin und zurück. Vergütung 1.000 €. Monatskarte 49 €, Heimfahrt 40 €. Eltern verheiratet, 3.000 €, keine Geschwister.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 49 + 40 | 927,00 |
| Sozialpauschale | 1.000 × 0,223 | 223,00 |
| Steuer | 1.000 < 1.255 | 0 |
| Freibetrag Vergütung | nicht erreichbar | 85,00 |
| EA | 1.000 − 223 − 85 | 692,00 |
| Eltern | 3.000 − (2.540 + 901) = −441 | 0 |
| BAB | 927 − 692 | **235 €**, `ja` |

Wohngeld (allein): `nein` (§ 20 Abs. 2 WoGG). Rundfunk: Hinweis.

### TV 2 — Gegenprobe mit dem BA-Merkblatt („Sven“)
19 J., eigene Wohnung, weit weg. Vergütung 1.000 €, Monatskarte 49 €, Heimfahrt 83 €. Eltern verheiratet 4.500 €, Schwester 7 J. zu Hause.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 49 + 83 | 970,00 |
| EA | 1.000 × 0,777 − 85 | 692,00 |
| Rest | 970 − 692 | 278,00 |
| Freibetrag Eltern | 2.540 + 770 + 901 | 4.211 |
| Übersteigend | 4.500 − 4.211 | 289,00 |
| Satz | 50 % − 5 % | 45 % |
| Anrechnung | 289 × 0,45 | 130,05 |
| BAB | 278 − 130,05 = 147,95, ab 0,50 auf | **148 €** |

Deckt sich mit dem Merkblatt (148 €) [A].

### TV 3 — Unter 18, erreichbar, ohne Ausnahme
17 J., Zimmer in der Stadt des Betriebs, Weg von den Eltern 1,5 Std. hin und zurück, ledig, kein Kind, keine sozialen Gründe. → **`nein`** (§ 60 Abs. 1 Nr. 2). Kein Betrag.
Wohngeld: nicht BAB-berechtigt dem Grunde nach → `ausschluss.wohngeld = 'nicht'`, Wohngeld-Modul rechnet normal.
Variante 3b: soziale Gründe „unsicher“ → `vielleicht`, Betrag wie TV 4 ohne Kind gerechnet; Wohngeld `offen`.

### TV 4 — Unter 18, erreichbar, mit eigenem Kind (Ausnahme § 60 Abs. 2 Nr. 3)
17 J., eigene Wohnung mit Kind (2 J.), Betrieb von den Eltern aus erreichbar. Vergütung 800 €, Monatskarte 49 €. Eltern nicht verheiratet: Mutter 2.000 €, Vater 1.500 €, keine weiteren Kinder.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 49 + 160 (Kind) — keine Heimfahrt, erreichbar | 1.047,00 |
| EA | 800 × 0,777, **ohne** 85 € (erreichbar) | 621,60 |
| Rest | 1.047 − 621,60 | 425,40 |
| Mutter | (2.000 − 1.690) × 0,50, **ohne** 901 € | 155,00 |
| Vater | 1.500 < 1.690 | 0 |
| BAB | 425,40 − 155 = 270,40 | **270 €** |

Das Kind ändert die Freibeträge gegen die Vergütung nicht (§ 23 Abs. 3 BAföG). NG: nicht ausgeschlossen; BAB dort Einkommen ohne die 160 €.

### TV 5 — Elterneinkommen mindert, Geschwister studiert
20 J., eigene Wohnung, weit weg. Vergütung 900 €, Fahrkosten 0, Heimfahrt 60 €. Eltern verheiratet 4.800 €; Bruder 12 J. zu Hause, Schwester studiert (BAföG-fähig).

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 0 + 60 | 898,00 |
| EA | 900 × 0,777 − 85 = 699,30 − 85 | 614,30 |
| Rest | 898 − 614,30 | 283,70 |
| Freibetrag Eltern | 2.540 + 770 (Bruder) + 901 | 4.211 |
| Übersteigend | 4.800 − 4.211 | 589,00 |
| Anrechnung | 589 × 0,45 | 265,05 |
| § 11 Abs. 4 | 265,05 / 2 | 132,525 |
| BAB | 283,70 − 132,525 = 151,175 | **151 €** |

### TV 6 — Hohe Vergütung: kein Anspruch, trotzdem kein Wohngeld
22 J., eigene Wohnung, weit weg. Vergütung 1.400 €, Monatskarte 49 €, Heimfahrt 0. Eltern unter dem Freibetrag.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 49 | 887,00 |
| Sozialpauschale | 1.400 × 0,223 | 312,20 |
| Steuer | (1.400 − 1.255) × 0,15 | 21,75 |
| EA | 1.400 − 312,20 − 21,75 − 85 | 981,05 |
| BAB | 887 − 981,05 < 0 | **0 €**, `nein` |

Wohngeld allein: **`nein`** — dem Grunde nach BAB-berechtigt (§ 20 Abs. 2 S. 2 WoGG). NG: § 7 Abs. 5 greift nicht; das NG-Modul entscheidet nach Einkommen. Grenze: 0,777 × v − 85 = 887 → v ≈ 1.250,97 € (unter 1.255, also ohne Steuer).

### TV 7 — Wohnt bei den Eltern
20 J., Haushalt: Eltern + Azubi. Vergütung 900 €. → **`nein`** (§ 60 Abs. 1 Nr. 1). Hinweis BvB/§ 116 nicht nötig.
Wohngeld des Elternhaushalts: Eltern nicht förderungsberechtigt → kein Ausschluss (`ausschluss.wohngeld = 'nicht'`); die Vergütung zählt im Wohngeld-Modul als Einkommen. Rundfunk: kein Hinweis.

### TV 8 — Wohngeld: Azubi mit unverheiratetem Partner
19 J., Wohnung mit Partner (angestellt, nicht verheiratet), gleiche Stadt wie die Eltern (erreichbar). Vergütung 950 €, Monatskarte 49 €. Eltern verheiratet 2.500 €.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 49 | 887,00 |
| EA | 950 × 0,777, ohne 85 € | 738,15 |
| Partner | nicht verheiratet → zählt nicht (§ 67 Abs. 1 Nr. 2) | 0 |
| Eltern | 2.500 < 2.540, ohne 901 € | 0 |
| BAB | 887 − 738,15 = 148,85 | **149 €** |

Wohngeld: Partner ist nicht förderungsberechtigt → **kein Ausschluss**. Einkommen aus BAB beim Wohngeld: 149 × 0,50 = **74,50 €** (§ 14 Abs. 2 Nr. 27 Buchst. d WoGG).
Variante 8b, dieselbe Person allein: BAB 149 €, Wohngeld **`nein`** (§ 20 Abs. 2).

### TV 9 — Getrennte Eltern, 901 € aufgeteilt
20 J., eigene Wohnung, weit weg. Vergütung 700 €, Fahrkosten 0, Heimfahrt 50 €. Eltern getrennt: Mutter 2.490 €, Vater 2.240 €, keine weiteren Kinder.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 822 + 16 + 50 | 888,00 |
| EA | 700 × 0,777 − 85 = 543,90 − 85 | 458,90 |
| Rest | 888 − 458,90 | 429,10 |
| Resteinkommen | Mutter 2.490 − 1.690 = 800; Vater 2.240 − 1.690 = 550 | 1.350 |
| 901 € anteilig | Mutter 901 × 800/1.350 = 533,93; Vater 901 × 550/1.350 = 367,07 | |
| Anrechnung | (800 − 533,93) × 0,5 = 133,035; (550 − 367,07) × 0,5 = 91,465 | 224,50 |
| BAB | 429,10 − 224,50 = 204,60 | **205 €** |

Probe: (1.350 − 901) × 0,5 = 224,50 ✓ (gilt nur, wenn beide Resteinkommen positiv und `n` gleich sind).

### TV 10 — Elterneinkommen unbekannt
Wie TV 1, Einkommen beider Eltern „weiß ich nicht“: Spanne **0 bis 235 €**, `vielleicht`. Wohngeld allein: `nein` (dem Grunde nach unabhängig vom Betrag).

### TV 11 — Unter 10 Euro
21 J., eigene Wohnung, erreichbar. Vergütung 1.130 €, Monatskarte 49 €, Eltern unter dem Freibetrag. Bedarf 887; EA 1.130 × 0,777 = 878,01; Rest 8,99 → 9 € < 10 € → **keine Zahlung**, `vielleicht` (knapp). Wohngeld allein: `nein`.

### TV 12 — Entwurf 30. BAföGÄndG (erst nach Verkündung aktivieren)
Wie TV 2, Eltern-§-21-Einkommen unverändert 4.500 €.

| Zeitraum | Bedarf | EA | Rest | Eltern | BAB |
| --- | --- | --- | --- | --- | --- |
| bis 31.03.2027 | 822 + 16 + 49 + 83 = 970 | 1.000 × 0,777 − 85 = 692 | 278 | 130,05 | **148 €** |
| 01.04.–31.07.2027 | 882 + 16 + 49 + 83 = 1.030 | 1.000 × 0,778 − 85 = 693 | 337 | 130,05 | 206,95 → **207 €** |
| ab 01.08.2027 | 909 + 16 + 49 + 83 = 1.057 | 693 | 364 | 130,05 | 233,95 → **234 €** |

Ohne Verkündung durchgehend 148 €.

## 13. Offene Punkte

| Frage | Was sie klärt |
| --- | --- |
| Wird das 30. BAföGÄndG unverändert beschlossen? Beschlussempfehlung (Drucksache-Nr. noch offen), BGBl. | Werte ab 01.04./01.08.2027 |
| Steuerpauschale der BA für Bewilligungszeiträume 2026/2027 (FW 67.2 B 21.1.31) | aktuelle Grenze statt 1.255 € |
| Altersgrenze „aufsichtsbedürftig“ (§ 64 Abs. 3) | Annahme unter 14 |
| Arbeitnehmer-Pauschbetrag bei Nebenjob neben Vergütung (FW 67.2 B 21.1.17, Streichung?) | EN |
| WoGVwV zu § 20 Abs. 2 für BAB (welche Fälle „dem Grunde nach nicht“) | nur Sekundärabdruck bekannt (bafoeg-recherche F7) |
| ~~Produktentscheidung BvB~~ **entschieden 2026-12-19: nur Hinweis**, kein Rechenzweig | Umfang Wizard |
| Orchestrator: BAföG- und BAB-Wirkung je Person vereinigen (mehrere Personen in Ausbildung) | § 20 Abs. 2 WoGG „alle“ |
