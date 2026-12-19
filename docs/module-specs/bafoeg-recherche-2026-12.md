# Recherche BAföG — Rechtsstände 2026 und 2027

Stand der Recherche: 15.12.2026. Es wurde keine Datei im Repo geändert außer dieser (gitignored). Grundsatz: „lieber ehrlich unvollständig als still falsch“.

Kennzeichnung je Aussage: **[P]** = im Wortlaut an der Primärquelle geprüft · **[P/VwV]** = Verwaltungsvorschrift geprüft (bindet die Ämter, nicht Gerichte) · **[S]** = nur Sekundärquelle · **[R]** = aus geprüften Werten selbst errechnet oder geschlossen · **[offen]** = ungeklärt.

## Kurzfassung

1. Alle Beträge des Gesetzes (§§ 12–14b, 25, 29) gelten am 01.01.2027 **unverändert** weiter.
2. Das 30. BAföGÄndG ist **nicht beschlossen und nicht verkündet**. Im Entwurf hat es drei Stufen: 01.04.2027, 01.08.2027, 01.04.2029. Keine davon fällt auf den 01.01.2027.
3. Einziger Wert, der sich zum 01.01.2027 ändert: der Freibetrag vom eigenen Einkommen, 389 € → rechnerisch 413 €. Er ist **noch nicht bekannt gemacht** → Vorbehalt.
4. Die Formeln der Spec für Elterneinkommen, eigenes Einkommen und Vermögen sind **falsch** (Abschnitt „Fehler in der Spec“, Nr. 1–4). Nicht übernehmen.
5. Ohne Einkommen der Eltern gibt es für die meisten unter 30 keine ehrliche Zahl. Zwei Angaben je Elternteil aus dem Steuerbescheid des vorletzten Jahres reichen für eine gute Schätzung.
6. Unterhaltsvorschuss zählt beim BAföG als eigenes Einkommen der auszubildenden Person (§ 1 Nr. 7 BAföG-EinkommensV). Das Modul braucht also eine eingehende Kante.
7. Der Wohngeld- und der SGB-II-Ausschluss hängen am BAföG-Anspruch **„dem Grunde nach“**, nicht am Betrag. Die vorhandene Vorrangregel des Orchestrators (`betrag > 0`) passt dafür nicht.

## Geprüfte Quellen

| Kürzel | Quelle | Stand |
| --- | --- | --- |
| BAföG | https://www.gesetze-im-internet.de/baf_g/BJNR014090971.html (Einzelnorm: `…/baf_g/__NN.html`) | zuletzt geändert durch Art. 11 Abs. 1 G v. 16.04.2026, BGBl. 2026 I Nr. 107 |
| FbBek | https://www.gesetze-im-internet.de/baf_g_23abs1s1nr1fbbek/BJNR1170A0025.html — Bekanntmachung v. 18.11.2025, BGBl. 2025 I Nr. 279 | ab 01.01.2026 |
| EinkV | https://www.gesetze-im-internet.de/baf_g-einkommensv/BJNR005050988.html | zuletzt geändert 20.08.2021 |
| MiLoV5 | https://www.gesetze-im-internet.de/milov5/BJNR10C0A0025.html — BGBl. 2025 I Nr. 268, Nr. 312 | ab 01.01.2026 |
| VwV | BAföG-Verwaltungsvorschrift in der Fassung der Änderung 2026: BR-Drs. 785/25, https://dserver.bundestag.de/brd/2025/0785-25.pdf; konsolidierter Text (Sekundär-Hosting): https://www.bafoeg-rechner.de/bafoeg-gesetz/25.php (entsprechend je Paragraf) | 2026 |
| RegE | 30. BAföGÄndG, BT-Drs. 21/8405 v. 07.10.2026, https://dserver.bundestag.de/btd/21/084/2108405.pdf (BR-Drs. 457/26) | Entwurf |
| WoGG | https://www.gesetze-im-internet.de/wogg/__14.html, `…/__20.html`; Neufassung: BT-Drs. 21/9694 | geltend / nicht verkündet |
| SGB II | https://www.gesetze-im-internet.de/sgb_2/__7.html, `__11a`, `__11b`, `__27` | Fassung nach der Reform 2026 |
| SGB XII | https://www.gesetze-im-internet.de/sgb_12/__22.html | geltend |
| WoGVwV | Nr. 20.21 ff., Text bei https://www.wohngeld.org/wohngeldgesetz-wogg/paragraph20/ | **[S]**, Fassungsdatum dort nicht erkennbar |

## Übersicht aller Werte

Spalte „2027“ = am 01.01.2027 geltendes Recht. Die Werte des Entwurfs stehen getrennt darunter.

### Bedarfssätze (€/Monat)

| Wert | 2026 | 2027 (ab 01.01.) | Fundstelle | Status |
| --- | --- | --- | --- | --- |
| Berufsfachschule, Fachschulklasse ohne vorausgesetzte Berufsausbildung — bei den Eltern | 276 | 276 | § 12 Abs. 1 Nr. 1 | [P] |
| Abendhauptschule, Berufsaufbauschule, Abendrealschule, Fachoberschulklasse mit vorausgesetzter Berufsausbildung — bei den Eltern | 498 | 498 | § 12 Abs. 1 Nr. 2 | [P] |
| Allgemeinbildende Schule, Berufsfachschule, Fach-/Fachoberschulklasse ohne vorausgesetzte Berufsausbildung — nicht bei den Eltern | 666 | 666 | § 12 Abs. 2 Nr. 1 | [P] |
| Schulen wie Zeile 2 — nicht bei den Eltern | 775 | 775 | § 12 Abs. 2 Nr. 2 | [P] |
| Fachschulklasse mit vorausgesetzter Berufsausbildung, Abendgymnasium, Kolleg — Grundbedarf | 442 | 442 | § 13 Abs. 1 Nr. 1 | [P] |
| Höhere Fachschule, Akademie, Hochschule — Grundbedarf | 475 | 475 | § 13 Abs. 1 Nr. 2 | [P] |
| Unterkunft zu § 13, bei den Eltern | 59 | 59 | § 13 Abs. 2 Nr. 1 | [P] |
| Unterkunft zu § 13, nicht bei den Eltern | 380 | 380 | § 13 Abs. 2 Nr. 2 | [P] |
| KV / PV, studentische Pflichtversicherung, gleich bemessene freiwillige oder private Versicherung | 102 / 35 | 102 / 35 | § 13a Abs. 1, 3 | [P] |
| KV / PV, sonst freiwillig versichert, Auffangversicherung, privat nach Überschreiten der Altersgrenze | 185 / 48 | 185 / 48 | § 13a Abs. 2, Abs. 3 S. 4 | [P] |
| Kinderbetreuungszuschlag je eigenes Kind unter 14 im Haushalt | 160 | 160 | § 14b Abs. 1 | [P] |
| Studienstarthilfe (einmalig) | 1.000 | 1.000 | § 56a Abs. 1 | [P] |

### Summen [R]

| Ausbildung | Wohnen | beitragsfrei familienversichert | + 137 | + 233 |
| --- | --- | --- | --- | --- |
| Hochschule | eigene Wohnung | 855 | 992 | 1.088 |
| Hochschule | bei den Eltern | 534 | 671 | 767 |
| Abendgymnasium, Kolleg | eigene Wohnung | 822 | 959 | 1.055 |
| Abendgymnasium, Kolleg | bei den Eltern | 501 | 638 | 734 |
| Berufsfachschule | nicht bei den Eltern | 666 | 803 | 899 |
| Berufsfachschule | bei den Eltern | 276 | 413 | 509 |
| Fachoberschule mit Berufsausbildung, Abendrealschule | nicht bei den Eltern | 775 | 912 | 1.008 |
| dieselben | bei den Eltern | 498 | 635 | 731 |

### Einkommen, Vermögen, Grenzen

| Wert | 2026 | 2027 (ab 01.01.) | Fundstelle | Status |
| --- | --- | --- | --- | --- |
| Freibetrag eigenes Einkommen | **389 €**/Monat (im Gesetzestext steht noch 353) | **413 €** errechnet, nicht bekannt gemacht | § 23 Abs. 1 S. 1 Nr. 1, Abs. 6; FbBek | 2026 [P]; 2027 [R], **Vorbehalt** |
| + Ehegatte/Lebenspartner der auszubildenden Person | 850 | 850 | § 23 Abs. 1 Nr. 2 | [P] |
| + je eigenes Kind | 770 | 770 | § 23 Abs. 1 Nr. 3 | [P] |
| Waisenrente anrechnungsfrei | 270 (Bedarf nach § 12 Abs. 1 Nr. 1), sonst 190 | dto. | § 23 Abs. 4 Nr. 1 | [P] |
| Eltern: verheiratet/verpartnert, nicht dauernd getrennt | 2.540 (einmal für beide) | 2.540 | § 25 Abs. 1 Nr. 1 | [P] |
| Elternteil in sonstigen Fällen; Ehegatte der auszubildenden Person | je 1.690 | je 1.690 | § 25 Abs. 1 Nr. 2 | [P] |
| + Stiefelternteil | 850 | 850 | § 25 Abs. 3 Nr. 1 | [P] |
| + je weiteres Kind / Unterhaltsberechtigter, nicht in förderungsfähiger Ausbildung | 770 | 770 | § 25 Abs. 3 Nr. 2 | [P] |
| Angerechneter Anteil des übersteigenden Einkommens | **50 % − 5 % × n** | dto. | § 25 Abs. 4 | [P] |
| Sozialpauschale: rentenversicherungspflichtige Arbeitnehmer und Auszubildende | 22,3 %, max. 17.200 €/Jahr | dto. | § 21 Abs. 2 Nr. 1 | [P] |
| nicht RV-pflichtige Arbeitnehmer, Ruheständler mit Alterssicherung | 16,5 %, max. 10.200 | dto. | Nr. 2 | [P] |
| Selbstständige, Befreite, geringfügig Versicherungsfreie | 38,8 %, max. 29.500 | dto. | Nr. 3 | [P] |
| sonstige Nichterwerbstätige | 16,5 %, max. 10.200 | dto. | Nr. 4 | [P] |
| Arbeitnehmer-Pauschbetrag (§ 9a EStG) | 1.230 €/Jahr = 102,50/Monat | 1.230; 1.430 nur mit dem im Repo vermerkten EStRefG-Vorbehalt | § 22 Abs. 1 S. 2 | [P] |
| Vermögen unter 30 / ab 30 | 15.000 / 45.000 | dto. | § 29 Abs. 1 Nr. 1 | [P] |
| + Ehegatte, + je Kind | je 2.300 | dto. | § 29 Abs. 1 Nr. 2, 3 | [P] |
| Altersgrenze (Beginn des Ausbildungsabschnitts) | 45. Geburtstag vollendet → keine Förderung, mit Ausnahmen | dto. | § 10 Abs. 3 | [P] |
| Mindestbetrag | unter 10 €/Monat keine Zahlung | dto. | § 51 Abs. 4 | [P] |
| Rundung | bis 0,49 ab, ab 0,50 auf | dto. | § 51 Abs. 3 | [P] |
| Rückzahlung | mind. 130 €/Monat, nach 77 Raten Erlass | dto. | § 18 Abs. 3, 13 | [P]; 10.010 € = 77 × 130 [R] |

### Herleitung 2027: 413 €

§ 23 Abs. 6: Der Betrag folgt der *„Differenz aus dem Betrag nach § 8 Absatz 1a des Vierten Buches … abzüglich … eines Zwölftels des … Arbeitnehmer-Pauschbetrags … und abzüglich des Produkts aus dieser Differenz und dem Vomhundertsatz nach § 21 Absatz 2 Satz 1 Nummer 1“* und *„ist auf einen vollen Euro-Betrag aufzurunden“*.

- Probe 2026: (603 − 102,50) × 0,777 = 388,89 → 389. Stimmt mit der Bekanntmachung überein.
- Mindestlohn 2027: *„ab 1. Januar 2027 14,60 Euro brutto je Zeitstunde“* (§ 1 MiLoV5) **[P]**. Grenze § 8 Abs. 1a SGB IV: 14,60 × 130 / 3 = 632,67 → 633 € **[R]**.
- 2027: (633 − 102,50) × 0,777 = 412,20 → **413 €**. Auch die Fortschreibung des gerundeten Werts (389 × 412,20 / 388,89 = 412,32) ergibt 413.
- Würde der Arbeitnehmer-Pauschbetrag zum 01.01.2027 auf 1.430 € steigen: (633 − 119,17) × 0,777 = 399,25 → **400 €**. Der Wert hängt also am selben Vorbehalt wie `arbeitnehmerPauschbetragJahrCent`.
- Bekanntmachung: In BGBl. 2026 I Nr. 243 (01.09.) bis Nr. 380 (15.12.2026) ist keine enthalten. bafög.de nennt im Dezember 2026 nur 389 €.

### Entwurf 30. BAföGÄndG (nicht geltend)

Verfahren: Kabinett 12.08.2026 · Stellungnahme Bundesrat 25.09.2026 · 1. Lesung 15.10.2026 (https://www.bundestag.de/dokumente/textarchiv/2026/kw42-de-bafoeg-1223582) · Anhörung 11.11.2026. Nicht auf der Tagesordnung des Bundestages 16.–18.12.2026 (Stand 14.12.) und nicht auf der des Bundesrates am 18.12.2026 (https://www.bundesrat.de/SharedDocs/TO/1071/to-node.html). Keine Beschlussempfehlung gefunden.

| Wert | heute | ab 01.04.2027 (Art. 1) | ab 01.08.2027 (Art. 2) | ab 01.04.2029 (Art. 3, 4) |
| --- | --- | --- | --- | --- |
| § 12 Abs. 1 Nr. 1 / 2 | 276 / 498 | — | 282 / 508 | 291 / 526 |
| § 12 Abs. 2 Nr. 1 / 2 | 666 / 775 | 713 / 830 | 735 / 855 | 782 / 910 |
| § 13 Abs. 1 Nr. 1 / 2 | 442 / 475 | — | 469 / 503 | 524 / 563 |
| § 13 Abs. 2 Nr. 1 / 2 | 59 / 380 | — / 440 | 41 / 440 | gestrichen / 440 |
| § 13a Abs. 1 KV / PV | 102 / 35 | 121 / 39 | 124 / 40 | 132 / 43 |
| § 13a Abs. 2 KV / PV | 185 / 48 | 223 / 56 | 223 / 56 | — |
| § 21 Abs. 2 Nr. 1 | 22,3 % / 17.200 | 22,2 % / 19.100 | — | — |
| Nr. 2 und 4 | 16,5 % / 10.200 | 17,8 % / 12.400 | — | — |
| Nr. 3 | 38,8 % / 29.500 | 40,2 % / 34.100 | — | — |

- Freibeträge der §§ 23, 25 (außer dem Minijob-Freibetrag) und § 29 bleiben; ab 01.08.2028 jährlich +1,5 % für die Einkommensfreibeträge (§ 35a-E).
- Die Ausnahmen von der Altersgrenze 45 (§ 10 Abs. 3 S. 2, 3) entfallen ab 01.04.2027, mit Übergangsrecht für vor dem 01.01.2028 43-Jährige.
- § 2 Abs. 1a bekommt Nr. 4: eigener Haushalt und bei Beginn mindestens 30.
- **Laufende Bewilligungszeiträume**: Für die Stufe 01.08.2027 gilt altes Recht bis 30.09.2027, ab 01.10.2027 neues Recht für alle. Für die Stufe 01.04.2027 enthält der Entwurf keine Übergangsregel; die Begründung rechnet mit Änderungsbescheiden. Daraus geschlossen: Sie wirkt sofort auch im laufenden Zeitraum **[R]**.
- Summen Hochschule, eigene Wohnung: 915 / 1.075 / 1.194 (ab 01.04.) und 943 / 1.107 / 1.222 (ab 01.08./01.10.). Bei den Eltern: 534 / 694 / 813 und 544 / 708 / 823 **[R]**.

**Folge für das Repo**: `2027-01` erhält die heutigen Werte und einen Vorbehalt. Nach Verkündung braucht es zusätzliche Sets `2027-04` und `2027-08`. Ein Jahres-Set kann das nicht abbilden.

## F1 — Wer wird gefördert?

**Ausbildungsstätte, § 2.** Schülerinnen und Schüler allgemeinbildender Schulen ab Klasse 10 sowie von Berufsfach- und Fachoberschulen ohne vorausgesetzte Berufsausbildung (§ 2 Abs. 1 Nr. 1) werden *„nur geleistet, wenn der Auszubildende nicht bei seinen Eltern wohnt und 1. von der Wohnung der Eltern aus eine entsprechende zumutbare Ausbildungsstätte nicht erreichbar ist, 2. einen eigenen Haushalt führt und verheiratet oder in einer Lebenspartnerschaft verbunden ist oder war, 3. einen eigenen Haushalt führt und mit mindestens einem Kind zusammenlebt“* (§ 2 Abs. 1a) **[P]**. „Nicht erreichbar“: Wegezeit hin und zurück über 2 Stunden an mindestens 3 Wochentagen **[P/VwV 2.1a]**.

Berufsfach- und Fachschulklassen, die in mindestens zwei Jahren einen berufsqualifizierenden Abschluss vermitteln (Nr. 2), werden auch bei den Eltern gefördert. Pflege- und Therapieberufe an Schulen: BAföG-MedPflegbV. Teilzeit ist ausgeschlossen (§ 2 Abs. 5). Eine betriebliche Ausbildung ist nie BAföG, sondern Berufsausbildungsbeihilfe (§ 56 SGB III).

**Alter, § 10 Abs. 3.** *„Ausbildungsförderung wird nicht geleistet, wenn Auszubildende bei Beginn des Ausbildungsabschnitts … das 45. Lebensjahr vollendet haben.“* Ausnahmen: zweiter Bildungsweg, Studium ohne Abitur mit beruflicher Qualifikation, weitere Ausbildung nach § 7 Abs. 2 Nr. 2, 3, unmittelbar anschließender Master, persönliche oder familiäre Hinderung (Kind unter 14), einschneidende Veränderung **[P]**.

**Staatsangehörigkeit, § 8.** Deutsche; EU-Bürger mit Daueraufenthalt, als Arbeitnehmer oder mit entsprechender Stellung; Niederlassungserlaubnis; aufgezählte Aufenthaltstitel, teils erst nach 15 Monaten; Geduldete nach 15 Monaten; andere über eigene 5 Jahre oder 3 der letzten 6 Jahre Erwerbstätigkeit eines Elternteils. § 24 AufenthG: § 61 **[P]**.

**Erstausbildung und Wechsel, § 7.** Erste Ausbildung bis zum ersten Abschluss; Master auf Bachelor (Abs. 1a); weitere Ausbildung nur in den Fällen des Abs. 2. Fachrichtungswechsel: wichtiger Grund bis zum Beginn des 5. Fachsemesters, beim ersten Wechsel bis zum Beginn des 4. vermutet; danach nur unabweisbarer Grund **[P]**.

**Dauer, §§ 15, 15a.** Höchstdauer = Regelstudienzeit, nur an Hochschulen und Akademien. Danach geht es weiter:
- aus den Gründen des Abs. 3 (Krankheit, Pflege ab Pflegegrad 3, Gremien, erstmals nicht bestandene Abschlussprüfung, Behinderung, Schwangerschaft, Kind bis 14);
- für **ein Flexibilitätssemester ohne Begründung** (Abs. 4);
- als Hilfe zum Studienabschluss bis 12 Monate als Volldarlehen (Abs. 5) **[P]**.

Förderung *„frühestens jedoch vom Beginn des Antragsmonats an“* (§ 15 Abs. 1) **[P]** → gehört in den Report: sofort beantragen.

**Verdikt**: Nur „älter als 45 ohne möglichen Ausnahmegrund“, „Teilzeit“, „betriebliche Ausbildung“ und „Schule nach § 2 Abs. 1 Nr. 1 bei den Eltern“ sind klare Nein-Fälle.

## F2 — Bedarf

*„Ein Auszubildender wohnt auch dann bei seinen Eltern, wenn der von ihm bewohnte Raum im Eigentum der Eltern steht.“* (§ 12 Abs. 3a, § 13 Abs. 3a) **[P]**. Bei Miteigentum erst ab 50 % **[P/VwV 12.3a.1]**. Für § 2 Abs. 1a gilt diese Fiktion nicht **[P/VwV 2.1a.1]**. Geschwister, Großeltern, ein Wohnheim: „nicht bei den Eltern“.

Der KV/PV-Zuschlag verlangt eine eigene beitragspflichtige Versicherung; nicht bei beitragsfreier Familienversicherung und nicht bei gleichzeitigem SGB-II-Bezug **[P/VwV 13a.1.1]**. Familienversicherung in Ausbildung bis 25 (§ 10 Abs. 2 Nr. 3 SGB V), studentische Pflichtversicherung bis 30 (§ 5 Abs. 1 Nr. 9 SGB V) **[P]**.

§ 14b: je eigenes Kind unter 14 im Haushalt 160 €, *„für denselben Zeitraum nur einem Elternteil“*, und der Zuschlag *„bleibt als Einkommen bei Sozialleistungen unberücksichtigt“* **[P]**.

**Verdikt**: Der Bedarf ist aus Ausbildungsart, Wohnen, Versicherung und Kindern exakt bestimmbar.

## F3 — Eigenes Einkommen und Vermögen

- Maßgeblich ist das Einkommen **im Bewilligungszeitraum** (§ 22 Abs. 1), gleichmäßig auf dessen Monate verteilt (Abs. 2). Ferienjobs zählen also verteilt **[P]**.
- Rechenweg für Lohn: (Brutto − 102,50) × 0,777 − pauschale Steuer − Freibetrag. Pauschal versteuerte Minijobs zählen mit **[P/VwV 21.1.10]**.
- *„Die Vergütung aus einem Ausbildungsverhältnis wird abweichend von den Absätzen 1 und 2 voll angerechnet.“* (§ 23 Abs. 3) **[P]** — Pflichtpraktikum, duales Studium: kein Freibetrag, Werbungskosten und Sozialpauschale werden trotzdem abgezogen **[P/VwV 23.3.1]**.
- Unterhalt der Eltern und des Ehegatten ist kein Einkommen (§ 21 Abs. 3 Nr. 4). Unterhalt des geschiedenen oder getrennten Ehegatten wird voll angerechnet (§ 23 Abs. 4 Nr. 4) **[P]**.
- Begabtenstipendien bis 300 € im Monatsdurchschnitt frei; Ausbildungsbeihilfen aus öffentlichen Mitteln voll angerechnet **[P]**.
- Wohngeld, SGB-II- und SGB-XII-Leistungen und der Elterngeld-Sockel sind kein Einkommen **[P/VwV 21.4.9]**. Auch Kindergeld und Kinderzuschlag zählen nicht: Einkommen sind *„ausschließlich“* die in der EinkV bezeichneten Einnahmen (VwV 21.3.7), und dort stehen sie nicht **[P, R]**.
- **Unterhaltsvorschuss der auszubildenden Person ist Einkommen**: § 1 Nr. 7 EinkV *„nach dem Unterhaltsvorschußgesetz Unterhaltsleistung“* **[P]**. Ebenso Elterngeld über dem Sockel, Krankengeld, Arbeitslosengeld und ähnliche Ersatzleistungen (§ 1 Nr. 1, 2). Davon geht **keine** Sozialpauschale ab (VwV 21.3.1 **[P/VwV]**), wohl aber der Freibetrag von 389 €, weil § 23 Abs. 3, 4 diese Leistungen nicht ausnimmt **[R]**.
- Die EinkV gilt auch für Eltern und Ehegatten. Bei ihnen zählt zusätzlich gesetzlicher Unterhalt, den sie selbst erhalten (§ 2 Nr. 6 EinkV) **[P]**.

**Vermögen, § 30**: *„Auf den monatlichen Bedarf … ist der Betrag anzurechnen, der sich ergibt, wenn der Betrag des anzurechnenden Vermögens durch die Zahl der Kalendermonate des Bewilligungszeitraums geteilt wird.“* **[P]** Es gibt keinen Ausschluss. Maßgebend ist der Stand bei Antragstellung nach Abzug der Schulden (§§ 28, 29). Vermögen der Eltern und des Ehegatten zählt nie. Härte (§ 29 Abs. 3): insbesondere selbst bewohntes Eigentum **[P/VwV]**.

**Verdikt**: Mit Brutto, Vermögen, Alter, Kindern rechenbar. Steuer bei höheren Löhnen ist eine benannte Ungenauigkeit (Pauschaltabelle des Ministeriums nicht gefunden).

## F4 — Eltern und Ehegatte

**Reihenfolge, § 11 Abs. 2**: eigenes Einkommen und Vermögen, dann Ehegatte, dann Eltern **[P]**. Als Ehegatte zählt nur der verheiratete oder verpartnerte, nicht dauernd getrennt Lebende. Das Einkommen eines **unverheirateten Partners zählt nicht**.

**Zeitraum, § 24 Abs. 1**: *„die Einkommensverhältnisse im vorletzten Kalenderjahr vor Beginn des Bewilligungszeitraums“* **[P]**. Beginn Oktober 2026 → Jahr 2024; Beginn 2027 → Jahr 2025. Bei wesentlich niedrigerem aktuellem Einkommen auf Antrag das aktuelle (Abs. 3) — „wesentlich“, wenn die Förderung um mindestens 10 € steigt **[P/VwV 24.3.1]**. Dieser Hinweis gehört in jeden Report mit Elternanrechnung (Jobverlust, Rente, Trennung).

**Einkommen, § 21**: Summe der positiven Einkünfte, kein Verlustausgleich, minus Steuern, minus Sozialpauschale **[P]**. Das ist **nicht** das Netto laut Lohnabrechnung.

**Freibetrag, § 25 Abs. 1**: verheiratet und zusammenlebend 2.540 € zusammen; *„vom Einkommen jedes Elternteils in sonstigen Fällen … je 1 690 Euro“*. Unverheiratete Eltern fallen auch bei Zusammenleben unter Nr. 2 **[P]**.

**Geschwister, § 25 Abs. 3 und § 11 Abs. 4** **[P]**:
- ohne förderungsfähige Ausbildung (Kleinkind, allgemeinbildende Schule zu Hause, Lehre zu Hause): +770 € Freibetrag und 5 Prozentpunkte weniger Anrechnung;
- in einer nach BAföG oder § 56 SGB III förderungsfähigen Ausbildung: kein Freibetrag, dafür wird der Anrechnungsbetrag *„zu gleichen Teilen“* auf alle geteilt.

**Satz, § 25 Abs. 4**: Das übersteigende Einkommen *„bleibt **anrechnungsfrei** 1. zu 50 vom Hundert und 2. zu 5 vom Hundert für jedes Kind, für das ein Freibetrag nach Absatz 3 gewährt wird“* **[P]** → angerechnet: 50 % − 5 % × n. Das Kind, um dessen Förderung es geht, zählt nicht mit.

**Elternunabhängig, § 11 Abs. 3** **[P]**: Abendgymnasium oder Kolleg; bei Beginn 30 vollendet; fünf Jahre Erwerbstätigkeit nach dem 18. Geburtstag; mindestens dreijährige Ausbildung plus drei Jahre Erwerbstätigkeit (bei kürzerer Ausbildung entsprechend länger). Die letzten beiden nur, wenn man sich selbst unterhalten konnte; VwV 11.3.5: Brutto mindestens 120 % des Bedarfs, also 855 × 1,2 = 1.026 € **[P/VwV, R]**. Außerdem Abs. 2a: Aufenthalt der Eltern unbekannt.

Zahlen die Eltern nicht, obwohl sie angerechnet werden: Vorausleistung, § 36 **[P]** → Report-Hinweis.

**Verdikt**: Die Frage „elternunabhängig?“ entscheidet oft zwischen 0 € und Höchstsatz und muss vor den Einkommensfragen der Eltern stehen.

## F5 — Zuschuss oder Darlehen

§ 17 Abs. 1: Zuschuss ist die Regel. Abs. 2: *„Bei dem Besuch von Höheren Fachschulen, Akademien und Hochschulen … zur Hälfte als Darlehen“*, nicht aber der Kinderbetreuungszuschlag. Abs. 3: Volldarlehen bei § 15 Abs. 5 und bestimmten Wechseln **[P]**. Alle Schulen nach § 12 sowie Fachschulklassen, Abendgymnasium und Kolleg sind **Vollzuschuss**.

Anrechnung mindert zuerst den Zuschuss-/Darlehensteil, zuletzt den Vollzuschuss (§ 11 Abs. 2). Also: Darlehen = ½ × max(0, Bedarf ohne § 14b − Anrechnung) **[R]**.

Darlehen: zinslos, erste Rate fünf Jahre nach Ende der Höchstdauer, mindestens 130 € im Monat, Rest nach 77 Raten erlassen (§ 18) **[P]**.

## F6 — Studienstarthilfe, §§ 56–56b

1.000 € einmalig als Zuschuss: erstmalige Immatrikulation, bei Beginn unter 25, im Monat vor Beginn Bezug von SGB II, SGB XII, Kinderzuschlag (auch der Eltern für die Person), Wohngeld (auch als Haushaltsmitglied), AsylbLG und weiteren. Antrag bis zum Ende des Monats nach dem Beginnmonat über „BAföG Digital“. § 8 und § 11 Abs. 2 gelten nicht: **keine Prüfung der Staatsangehörigkeit und des Elterneinkommens** **[P]**. Kein Einkommen bei anderen Sozialleistungen (§ 56b).

**Verdikt**: Als Hinweis im Report, nicht im Monatsbetrag. Gerade für die Zielgruppe wichtig und mit kurzer Frist.

## F7 — Andere Leistungen

### Wohngeld

§ 20 Abs. 2 WoGG **[P]**: kein Wohngeld, *„wenn allen Haushaltsmitgliedern eine der folgenden Leistungen dem Grunde nach zusteht oder im Fall ihres Antrages dem Grunde nach zustünde“* (BAföG, Berufsausbildungsbeihilfe …). *„Satz 1 gilt auch, wenn dem Grunde nach Förderungsberechtigte der Höhe nach keinen Anspruch auf Förderung haben. Satz 1 gilt nicht, wenn die Leistungen ausschließlich als Darlehen gewährt werden.“*

- Studierende allein, deren Eltern zu viel verdienen: BAföG 0 €, **trotzdem kein Wohngeld**.
- Lebt eine nicht förderungsberechtigte Person im Haushalt (Kleinkind, arbeitender Partner), greift der Ausschluss nicht.
- „Dem Grunde nach nicht“ heißt nach WoGVwV Nr. 20.21 **[S]** u. a.: Teilzeit, § 8 nicht erfüllt, Altersgrenze überschritten, Wechsel ohne Grund, weitere Ausbildung nicht förderungsfähig, Höchstdauer überschritten ohne § 15 Abs. 3 oder Abschlusshilfe, § 2 Abs. 1a nicht erfüllt. Nur wegen Einkommen oder Vermögen oder ohne Antrag: Ausschluss bleibt.
- Einkommen, § 14 Abs. 2 Nr. 27 a WoGG: *„die Hälfte der als Zuschüsse erbrachten“* BAföG-Leistungen, ohne § 14b **[P]**. Studierende: die Hälfte des halben Zuschusses = 25 % der Förderung. Schulen: 50 %.
- WoGG-Neufassung (BT-Drs. 21/9694, nicht verkündet): § 14 Abs. 2 Nr. 20 und § 20 inhaltlich gleich **[P]**.

### Neue Grundsicherung

§ 7 Abs. 5 SGB II schließt Auszubildende aus, deren Ausbildung *„im Rahmen des“* BAföG *„dem Grunde nach förderungsfähig ist“*. Abs. 6 nimmt aus **[P]**:
1. Personen ohne Anspruch wegen § 2 Abs. 1a;
2. Bedarf nach § 12, nach § 13 Abs. 1 mit Abs. 2 Nr. 1 (**Studierende bei den Eltern**) oder nach § 13 Abs. 1 Nr. 1 mit Abs. 2 Nr. 2, wenn BAföG bezogen, beantragt oder nur wegen Einkommen/Vermögen nicht bezogen wird;
3. Abendhauptschule, Abendrealschule, Abendgymnasium über der Altersgrenze.

**Studierende an Hochschulen mit eigener Wohnung bleiben ausgeschlossen**; nur § 27 (Mehrbedarfe, Härtedarlehen). Der Ausschluss ist personenbezogen: Kinder und Partner behalten ihren Anspruch **[R]**.

BAföG ist im SGB II Einkommen einschließlich Darlehen, ohne § 14b (§ 11a Abs. 3 S. 2 Nr. 3) **[P]**. Davon gehen nach § 11b Abs. 2b S. 4, 5 **mindestens 100 €** ab, wenn kein Absetzbetrag schon beim Erwerbseinkommen abgezogen wurde. Unter 25 ist beim Erwerbseinkommen in förderungsfähiger Ausbildung der Betrag nach § 8 Abs. 1a SGB IV frei (603 / 633 €) **[P]**.

### SGB XII, Kinderzuschlag, Unterhaltsvorschuss

- § 22 SGB XII: gleicher Ausschluss für das 3. und 4. Kapitel, Ausnahmen u. a. § 2 Abs. 1a und Bedarf nach § 12 Abs. 1 Nr. 1 **[P]**.
- KiZ: BAföG eines Kindes ist dessen Einkommen (Anrechnung 45 %), § 14b nicht — siehe `kinderzuschlag-recherche-2026-12.md`.
- UVG: BAföG wird nicht angerechnet — siehe `unterhaltsvorschuss-recherche-2026-12.md`.

### Vorschlag für den Orchestrator

1. Eingehende Kanten: **Unterhaltsvorschuss → BAföG, 100 %** (§ 1 Nr. 7 EinkV) für die auszubildende Person; BAföG zieht davon den Freibetrag ab, keine Sozialpauschale. Später Elterngeld über dem Sockel → BAföG. Wohngeld, KiZ, Neue Grundsicherung fließen nicht ein. Da BAföG beim UVG nicht angerechnet wird, bleibt die Tabelle azyklisch: UVG → BAföG → Wohngeld/KiZ/NG. Die Zwei-Läufe-Regel für Kinder ab 12 (orchestrator.md 6.2) läuft BAföG dann zweimal mit. Ob BAföG dort in Alternative B1 (§ 1 Abs. 1a UVG) als Kindeseinkommen zählt, ist nicht geprüft **[offen]**.
2. Das Modul liefert neben dem Betrag ein internes Feld je Person, z. B. `foerderungDemGrundeNach: 'ja' | 'nein' | 'unklar'`. Es ist auch bei 0 € „ja“.
3. Wohngeld: Ausschluss nur, wenn **alle** Haushaltsmitglieder „ja“ haben (BAföG oder BAB). Bei „unklar“ nicht still ausschließen, sondern `vorrangUnklar` oder Datenlücke. Nicht über `PRECEDENCE_RULES`, denn dort gewinnt nur, wer einen Betrag > 0 hat.
4. Neue Grundsicherung und Grundsicherung: Ausschluss **je Person** mit den Ausnahmen des Abs. 6; eigene Bedingung, nicht dasselbe Feld wie beim Wohngeld. § 7 Abs. 5 stellt auf die Ausbildung ab, § 20 WoGG auch auf die Person.
5. `ANRECHNUNGS_RULES`: → Wohngeld 50 % des **Zuschusses** ohne § 14b; → Neue Grundsicherung 100 % einschließlich Darlehen ohne § 14b, minus 100 €-Regel; → KiZ 100 % ohne § 14b (das Modul wendet die 45 % an); → UVG nichts. Die heutige Form `anteil × Teilbetrag` kennt weder Zuschussanteil noch § 14b; nötig sind getrennte Teilgrößen.
6. Systemgruppe: `bafoeg` steht in `packages/shared/src/system.ts` allein in `ausbildungsfoerderung`. Damit würde es bei gewähltem Wohngeld nicht mitgerechnet.
7. **Schon heute betroffen**: Solange BAföG nicht rechnet, melden Wohngeld und Neue Grundsicherung bei alleinlebenden Studierenden einen Anspruch, der meist gesetzlich ausgeschlossen ist. Die Suche nach `isStudent`/`studium` in den Regeldateien fand nur die Abzugstabelle im Wohngeld, keine Ausschlussprüfung. Eine Warnung bei `studium` ist unabhängig vom BAföG-Modul nötig.

## Rechenweg (Vorschlag)

```
B  = Bedarf §§ 12/13 + Zuschlag § 13a            // ohne § 14b
K  = 160 × eigene Kinder unter 14 im Haushalt

E1 = max(0, (brutto − wk/12) × (1 − 0,223) − steuer + uvg + lohnersatz − freibetragSelbst
            − 850 [verheiratet] − 770 × eigeneKinder)
     // Vergütung aus Pflichtpraktikum/dualem Studium: ohne Freibeträge
     // Freibeträge für Ehegatte/Kind nur, wenn nicht selbst in förderungsfähiger
     // Ausbildung; sie mindern sich um deren Einkommen
V  = max(0, vermoegen − freibetrag(alter) − 2300 × (ehegatte + kinder)) / monateBWZ

anrechnung(einkommen § 21, grundfreibetrag, n, m) =
     max(0, einkommen − grundfreibetrag − 770 × n) × max(0, 0,50 − 0,05 × n) / m
     // n = weitere Kinder mit Freibetrag
     // m = Zahl der Kinder in förderungsfähiger Ausbildung, einschließlich dieser Person

EP = anrechnung(ehegatte, 1690, …)               // nur verheiratet/verpartnert
EE = elternunabhaengig ? 0
   : verheiratet und zusammenlebend ? anrechnung(E_mutter + E_vater, 2540, n, m)
   : anrechnung(E_mutter, 1690, …) + anrechnung(E_vater, 1690, …)

A  = E1 + V + EP + EE
foerderung = rundeEuro(max(0, B + K − A)); unter 10 € → 0
darlehen   = hochschulartig ? max(0, B − A) / 2 : 0
zuschuss   = foerderung − darlehen
```

Vereinfachungen darin: Stiefelternfreibetrag (850), die hälftige Aufteilung des Geschwisterfreibetrags bei getrennten Eltern (VwV 25.3.3) und die Einkommensminderung der Freibeträge für volljährige Geschwister. Sie gehören als benannte Ungenauigkeit in den Report.

## Fehler in der Spec (`bafoeg.md`)

| Nr. | Spec sagt | Gesetz sagt | Quelle |
| --- | --- | --- | --- |
| 1 | Z. 63, 101: angerechnet werden 50 % **+** 5 % je Kind | Das ist der anrechnungs**freie** Teil. Angerechnet: 50 % **−** 5 % je Kind | § 25 Abs. 4 |
| 2 | Z. 57–60: der Kinderfreibetrag hängt wegen der Operatorrangfolge nur am `else`-Zweig | +770 gilt für alle Eltern | § 25 Abs. 3 |
| 3 | Z. 67, 102: Freibetrag 603 (633) brutto, Rest 1:1 angerechnet | 603/633 ist die Minijobgrenze. Freibetrag 389 (413) nach 102,50 € und 22,3 % | §§ 21–23, FbBek |
| 4 | Z. 70, 78: Vermögen über dem Freibetrag → `nein` | Überschuss ÷ Monate des Bewilligungszeitraums wird angerechnet; +2.300 je Ehegatte/Kind fehlt in der Logik | §§ 29, 30 |
| 5 | Z. 77: außerhalb der Regelstudienzeit → `nein` | Flexibilitätssemester, Verlängerungsgründe, Abschlusshilfe; gilt nicht für Schulen | § 15 Abs. 2–5 |
| 6 | Z. 85: immer 50/50 | Vollzuschuss bei allen Schulen, Fachschulklassen, Abendgymnasium, Kolleg und für § 14b; teils Volldarlehen | § 17 |
| 7 | Z. 36, 98, 99, 150: „netto“ der Eltern, ohne Jahr | Einkünfte nach § 21 im **vorletzten Kalenderjahr** | §§ 21, 24 |
| 8 | Z. 35: Status „alleinerziehend“ | Unterscheidung ist nur verheiratet/verpartnert und zusammenlebend oder nicht; unverheiratet zusammenlebend: je 1.690 | § 25 Abs. 1 |
| 9 | Z. 37: alle Kinder bekommen den Freibetrag | Geschwister in förderungsfähiger Ausbildung nicht; dafür Teilung | § 25 Abs. 3, § 11 Abs. 4 |
| 10 | Z. 157: Einkommen neuer Partner „kann mitzählen“ | Wird nicht addiert; es mindert nur deren eigenen 850-€-Freibetrag | § 25 Abs. 3 |
| 11 | fehlt: elternunabhängige Förderung | entscheidend für Ältere und Berufserfahrene | § 11 Abs. 3 |
| 12 | fehlt: Unterhaltsvorschuss und Lohnersatz als eigenes Einkommen (EinkV § 1); Einkommen des Ehegatten; Freibeträge für eigenen Ehegatten und Kinder; 160 € je Kind; Studienstarthilfe | alles im Gesetz | §§ 11, 23, 14b, 56 |
| 13 | Z. 117, 119: 992 als Höchstsatz | ab 30 bzw. freiwillig versichert 1.088 | § 13a Abs. 2 |
| 14 | Z. 31: nur Wohnform | Wohnung im Eigentum der Eltern zählt als „bei den Eltern“ | § 12 Abs. 3a, § 13 Abs. 3a |
| 15 | Z. 158: 413/803/635/912/638/959 | enthalten ungenannt 137 € KV/PV; ohne: 276/666/498/775/501/822 | §§ 12, 13, 13a |
| 16 | Z. 158: 803 „auswärts“ allgemein | nur unter § 2 Abs. 1a; 413 nur bei mindestens zweijähriger Berufsfachschule **mit Berufsabschluss** | § 2 |
| 17 | Z. 83: kein Mindestbetrag, keine Rundung | unter 10 € keine Zahlung; Rundung auf volle Euro | § 51 Abs. 3, 4 |
| 18 | Z. 108: 10.010 € als gesetzlicher Deckel | Gesetz: Erlass nach 77 Raten; 10.010 nur bei Mindestrate 130 errechnet | § 18 Abs. 3, 13 |
| 19 | Z. 159: „Erhöhung zum 01.04.2027 angekündigt“ | nur Entwurf, drei Stufen bis 2029 | BT-Drs. 21/8405 |
| 20 | Z. 136: Rückzahlung 5 Jahre nach der Regelstudienzeit | richtig, aber für Schulen gegenstandslos | § 18, § 17 |

Daneben in `docs/orchestrator.md` (offener Punkt zu § 14 Abs. 2 Nr. 27 WoGG): „Hälfte“ meint die Hälfte des **Zuschusses**, nicht der ganzen Förderung.

## Eingaben

**Vorhanden**: `geburtsdatum`, `erwerbsstatusPrimaer` (`studium`, `schulisch`, `ausbildung`), `einkommen`, `vermoegenCent`, Kinder im Haushalt, Partnerrolle. Leben die Eltern im selben Haushalt, steht dort ihr **aktuelles** Netto — nicht das gesuchte Einkommen des vorletzten Jahres. Nicht still übernehmen.

**Neu, in dieser Reihenfolge**:

| Nr. | Frage | Wann | Wofür |
| --- | --- | --- | --- |
| 1 | Welche Schule oder Hochschule? (Auswahl nach den Zeilen der §§ 12, 13; dazu „Teilzeit“, „betriebliche Lehre“) | immer | Bedarf, Darlehen, klare Nein-Fälle |
| 2 | Beginn der Ausbildung | immer | Alter, Elternunabhängigkeit, maßgebliches Jahr |
| 3 | Wohnst du bei deinen Eltern oder in einer Wohnung, die ihnen gehört? | immer | Bedarf |
| 4 | Krankenversicherung: familienversichert / studentisch / freiwillig / privat | immer | 0 / 137 / 233 |
| 5 | Verheiratet oder verpartnert? Wenn ja: Einkünfte des Partners im vorletzten Jahr | Partner im Haushalt | § 11 Abs. 2 |
| 6 | Deutsch oder EU / andere Staatsangehörigkeit | immer | § 8 |
| 7 | Erste Ausbildung, Master nach Bachelor / Fach gewechselt / zweite Ausbildung; in der Regelstudienzeit? ja / nein / weiß nicht | Hochschule | §§ 7, 15 |
| 8 | Vor Beginn fünf Jahre gearbeitet, oder Ausbildung und zusammen sechs Jahre? | unter 30 und nicht Abendgymnasium/Kolleg | § 11 Abs. 3 |
| 9 | Eltern verheiratet und zusammenlebend? Kontakt zu beiden, leben beide? | wenn elternabhängig | § 25 Abs. 1, § 11 Abs. 2a |
| 10 | Je Elternteil: Summe der Einkünfte und gezahlte Steuern im vorletzten Jahr — oder „weiß ich nicht“; dazu angestellt / verbeamtet / selbstständig / Rente | wenn elternabhängig | § 21 |
| 11 | Geschwister: Anzahl in BAföG-/BAB-fähiger Ausbildung, Anzahl übrige unterhaltene | wenn elternabhängig | § 25 Abs. 3, § 11 Abs. 4 |
| 12 | Ist das Einkommen aus Pflichtpraktikum oder dualem Studium? | bei Einkommen | § 23 Abs. 3 |
| 13 | Warum nicht bei den Eltern? (Weg zu weit / verheiratet / eigenes Kind) | nur § 2 Abs. 1 Nr. 1 | § 2 Abs. 1a |

Kleinste ehrliche Fassung: 1, 2, 3, 4, 6, 8, 9, 10, 11 sowie 5, wenn ein Partner da ist. Fragen 7, 12 und 13 dürfen zur Not als Datenlücke benannt werden.

**Grobe Spanne ohne Steuerbescheid**
- *„Weiß ich nicht“*: Spanne 0 € bis (Bedarf − eigenes Einkommen und Vermögen). Text: „Wie viel es wird, hängt vom Einkommen deiner Eltern ab.“ Nie eine Punktzahl.
- *Bruttobänder für Angestellte*: § 21-Einkommen im Monat ≈ (Jahresbrutto − 1.230) × 0,777 / 12 − Steuer/12. Beispiel vor Steuer: 45.000 € → 2.834 €, 60.000 € → 3.805 €. Ohne Steuerabzug ist das die **Untergrenze** der Förderung; die Steuer unbekannt zu lassen heißt, zu wenig BAföG zu melden. Deshalb immer als Spanne.
- *Orientierungswerte ohne Geschwister und ohne eigenes Einkommen* **[R]**: volle Förderung bis 2.540 € (verheiratet) bzw. 1.690 € je Elternteil. Rechnerisch 0 € ab 2.540 + 2 × Bedarf: bei 992 € Bedarf 4.524 €, bei 855 € Bedarf 4.250 € § 21-Einkommen im Monat.
- Die geplante Unschärfe 20 % / 30 € bildet unbekannte Elterneinkommen nicht ab. Sie passt nur, wenn Frage 10 beantwortet ist.

## `nicht_pruefbar` oder Grenzbereich

| Fall | Vorschlag |
| --- | --- |
| 45 oder älter bei Beginn, möglicher Ausnahmegrund | `nicht_pruefbar` mit den Gründen des § 10 Abs. 3 |
| Andere Staatsangehörigkeit | `nicht_pruefbar`, mit errechnetem Bedarf als Hinweis; keinesfalls `nein` |
| Einkommen der Eltern unbekannt | Spanne ab 0 → `vielleicht` |
| Eltern oder Person selbstständig, Verluste, Auslandseinkünfte | `nicht_pruefbar` |
| Zweite Ausbildung, Fachwechsel ab dem 4. Fachsemester | `nicht_pruefbar` |
| Über der Regelstudienzeit | `vielleicht`, Hinweis auf § 15 Abs. 3–5; Abschlusshilfe ist Volldarlehen |
| Elternunabhängigkeit unklar | beide Varianten als Spanne |
| § 2 Abs. 1a unklar | `nicht_pruefbar` |
| Auslandsstudium, Fernunterricht, Studiengebühren, Praktika im Ausland | `nicht_pruefbar` |
| Private Versicherung mit Teilkosten (Beihilfe) | Bedarf bis zu 137 €, Spanne |
| Förderung rechnerisch 0 bis unter 10 € oder Abstand unter max(50 €, 5 % des Bedarfs) | Grenzbereich |
| Vermögen über Freibetrag durch selbst bewohnte Wohnung oder nötiges Auto | Datenlücke „Härte § 29 Abs. 3“ |
| Betriebliche Lehre | `nein` mit Verweis auf Berufsausbildungsbeihilfe |

## Testfälle (von Hand gerechnet)

Soweit nicht anders angegeben: Rechtsstand 2026, Hochschule, zwölf Monate Bewilligungszeitraum, Elterneinkommen = fertiges § 21-Einkommen im Monat.

### TV 1 — Höchstsatz mit eigener Versicherung
21 Jahre, eigene Wohnung, studentisch versichert, § 21-Einkommen der Eltern 0.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 475 + 380 + 102 + 35 | 992 |
| Anrechnung | 0 | 0 |
| Förderung | | **992 €** (496 Zuschuss, 496 Darlehen) |

### TV 2 — Verheiratete Eltern, ein kleines Geschwister
Familienversichert, eigene Wohnung. Eltern 3.500 €. Geschwister 12 Jahre, zu Hause.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Bedarf | 475 + 380 | 855 |
| Freibetrag | 2.540 + 770 | 3.310 |
| Übersteigend | 3.500 − 3.310 | 190 |
| Satz | 50 % − 5 % | 45 % |
| Anrechnung | 190 × 0,45 | 85,50 |
| Förderung | 855 − 85,50 = 769,50, ab 0,50 auf | **770 €** (385 / 385) |

Die Spec käme auf 855 − (3.500 − 2.540) × 0,55 = 327 €.

### TV 3 — Getrennt lebende Eltern
Bedarf 992. Mutter 2.400 €, Vater 1.500 €.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Mutter | (2.400 − 1.690) × 0,50 | 355 |
| Vater | 1.500 < 1.690; der Rest ist nicht übertragbar | 0 |
| Förderung | 992 − 355 | **637 €** (318,50 / 318,50) |

### TV 4 — Geschwister studiert ebenfalls
Bedarf 992. Verheiratete Eltern 4.500 €. Schwester studiert.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Freibetrag | 2.540, kein Zuschlag für die Schwester | 2.540 |
| Anrechnung gesamt | 1.960 × 0,50 | 980 |
| Teilung, § 11 Abs. 4 | 980 / 2 | 490 |
| Förderung | 992 − 490 | **502 €** (251 / 251) |

### TV 5a — Minijob an der Grenze
Bedarf 855, 603 € brutto: (603 − 102,50) × 0,777 = 388,89 < 389 → Anrechnung 0 → **855 €**.

### TV 5b — Nebenjob 900 € brutto
Studentisch versichert, Bedarf 992, Steuer 0 angenommen, elternunabhängig oder Eltern unter dem Freibetrag.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| nach Werbungskosten | 900 − 102,50 | 797,50 |
| nach Sozialpauschale | × 0,777 | 619,66 |
| nach Freibetrag | − 389 | 230,66 |
| Förderung | 992 − 230,66 = 761,34 | **761 €** (Darlehen 380,67 vor Rundung) |

Die Spec käme auf 992 − 297 = 695 €. Mit 413 € (2027): 206,66 → 785,34 → **785 €**.

### TV 6 — Vermögen über dem Freibetrag
24 Jahre, 17.400 €, Bedarf 992: (17.400 − 15.000) / 12 = 200 → **792 €** (396 / 396). Die Spec sagt `nein`.

### TV 7 — Beginn mit 31, ein Kind
Alleinerziehend, Kind 5 Jahre, freiwillig versichert, kein Einkommen.

| Schritt | Rechnung | Ergebnis |
| --- | --- | --- |
| Eltern | § 11 Abs. 3 Nr. 2 | außer Betracht |
| Bedarf ohne § 14b | 475 + 380 + 185 + 48 | 1.088 |
| § 14b | | 160 |
| Förderung | | **1.248 €** |
| Aufteilung | Darlehen 1.088 / 2 = 544 | Zuschuss 704, Darlehen 544 |

Wohngeld: Das Kind ist nicht förderungsberechtigt → kein Ausschluss. Wohngeld-Einkommen aus BAföG: 544 × 0,5 = **272 €/Monat** (ohne die 160).

### TV 8 — Unter der Mindestgrenze
Bedarf 855, verheiratete Eltern 4.240 €: (4.240 − 2.540) × 0,50 = 850 → 5 € < 10 € → **keine Zahlung**, Grenzbereich. Der Wohngeld-Ausschluss bleibt bestehen, wenn die Person allein wohnt.

### TV 9 — Berufsfachschule bei den Eltern
Zweijährig mit Berufsabschluss, familienversichert, Eltern unter dem Freibetrag: **276 €**, Vollzuschuss. Dasselbe Alter am Gymnasium bei den Eltern: `nein` (§ 2 Abs. 1a).

### TV 9b — Berufsfachschule und Unterhaltsvorschuss
Wie TV 9, 16 Jahre, bei der alleinerziehenden Mutter (unter dem Freibetrag), UVG 394 €: 394 − 389 = 5 € Anrechnung → 276 − 5 = **271 €**. 2027 mit UVG 402 oder 410 € und Freibetrag 413 €: Anrechnung 0 → **276 €**. Mit einem Nebenjob wird der Freibetrag nur einmal gewährt: UVG 394 + Job 300 € brutto → (197,50 × 0,777 = 153,46) + 394 − 389 = 158,46 → 117,54 → **118 €**; die Kürzung des UVG durch den Job ist hier nicht berücksichtigt, sie rechnet das UVG-Modul.

### TV 10 — Verheiratet
Elternunabhängig, Bedarf 992. Ehegatte (nicht in Ausbildung) 2.100 €: (2.100 − 1.690) × 0,50 = 205 → **787 €**. Unverheirateter Partner mit gleichem Einkommen: **992 €**.

### TV 11 — Stufen des Entwurfs (erst nach Verkündung aktivieren)
Wie TV 1, Bewilligungszeitraum Oktober 2026 bis September 2027.

| Zeitraum | Bedarf | Förderung |
| --- | --- | --- |
| bis 31.03.2027 | 475 + 380 + 102 + 35 | 992 |
| 01.04.–30.09.2027 | 475 + 440 + 121 + 39 | 1.075 |
| ab 01.10.2027 (neuer Zeitraum) | 503 + 440 + 124 + 40 | 1.107 |

Ohne Verkündung bleibt es durchgehend bei 992.

## Vorschlag Konstanten

Beide Sets gleich, außer `freibetragSelbstCent`:

```ts
bafoeg: {
  bedarfSchuleCent: { beiEltern: [27600, 49800], auswaerts: [66600, 77500] }, // § 12 Abs. 1, 2
  grundbedarfCent: { fachschuleKolleg: 44200, hochschule: 47500 },            // § 13 Abs. 1
  unterkunftCent: { beiEltern: 5900, auswaerts: 38000 },                     // § 13 Abs. 2
  kvPvCent: { studentisch: 13700, freiwillig: 23300 },                       // § 13a
  kinderbetreuungCent: 16000, kinderbetreuungUnterAlter: 14,                 // § 14b
  freibetragSelbstCent: 38900, // 2027: 41300 VORBEHALT Bekanntmachung § 23 Abs. 6
  freibetragEigenerEhegatteCent: 85000, freibetragEigenesKindCent: 77000,    // § 23
  freibetragElternVerheiratetCent: 254000, freibetragEinzelnCent: 169000,    // § 25 Abs. 1
  freibetragStiefelternteilCent: 85000, freibetragWeiteresKindCent: 77000,   // § 25 Abs. 3
  anrechnungssatz: 0.5, minderungJeKind: 0.05,                               // § 25 Abs. 4
  vermoegenUnter30Cent: 1500000, vermoegenAb30Cent: 4500000,                 // § 29
  vermoegenJeAngehoerigemCent: 230000,
  mindestbetragCent: 1000, hoechstalterBeiBeginn: 45,                        // § 51 Abs. 4, § 10
}
```

Die vier Sozialpauschalen (§ 21 Abs. 2) nur aufnehmen, wenn die Spec Einkünfte statt fertiger § 21-Werte abfragt.

Vorbehalte für `2027-01`:
1. Freibetrag § 23 (413, bei Pauschbetrag 1.430: 400), prüfen ab 01.01.2027.
2. 30. BAföGÄndG, prüfen ab 15.03.2027 (vor der ersten Stufe am 01.04.2027).

## Offene Fragen

| Frage | Was sie klärt |
| --- | --- |
| Freibetrag § 23 ab 01.01.2027 amtlich 413 € (oder 400 €)? | Bekanntmachung im BGBl. I (2025 kam sie im November) |
| Wird das 30. BAföGÄndG unverändert beschlossen? | Beschlussempfehlung, 2./3. Lesung, BGBl. |
| Wirkt die Stufe 01.04.2027 sicher im laufenden Bewilligungszeitraum? | Verkündeter § 66a oder Erlass des Ministeriums |
| Pauschale Steuer auf eigenes Einkommen (VwV 21.1.31) | Tabelle des Ministeriums; nicht gefunden. Bis dahin Steuer 0 und Hinweis, oder Grenze, ab der `datenluecke` gesetzt wird |
| WoGVwV Nr. 20.21: geltende Fassung | amtlicher Text im Bundesanzeiger; hier nur Sekundärabdruck, der noch § 15 Abs. 3a nennt (heute Abs. 5) |
| Aufteilung ungerader Beträge auf Zuschuss und Darlehen | VwV zu §§ 17, 51 oder Musterbescheid |
| Freibetrag für volljährige Geschwister mit eigenem Einkommen | Entscheidung: fragen oder als Ungenauigkeit benennen |
| Zählt BAföG in § 1 Abs. 1a Nr. 1 UVG (Alternative B1) als Kindeseinkommen? | UVG-Richtlinien zu § 1 Abs. 1a |
| Soll der Report bei unbekanntem Elterneinkommen `vielleicht` oder `nicht_pruefbar` zeigen? | Produktentscheidung; Vorschlag hier: `vielleicht` mit Spanne ab 0 |

## Nebenbefund außerhalb des Moduls

`packages/eligibility/src/constants/2027-01.ts` begründet Vorbehalte mit „Bundesrat am 18.12.2026“. Auf der Tagesordnung der 1071. Sitzung (https://www.bundesrat.de/SharedDocs/TO/1071/to-node.html, abgerufen 15.12.2026) stehen das Haushaltsbegleitgesetz 2027 (688/26) und das Wohngeldgesetz (738/26). Ein Einkommensteuerreformgesetz fand sich dort **nicht**. Das betrifft Kindergeld und Arbeitnehmer-Pauschbetrag 2027; bitte gesondert prüfen, die Tagesordnung kann noch ergänzt werden.
