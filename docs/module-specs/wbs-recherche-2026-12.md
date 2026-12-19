# Wohnberechtigungsschein (WBS), alle 16 Länder: Rechts- und Konstanten-Recherche

Stand der Recherche: 15.12.2026. Im Repo wurde nur diese Datei geschrieben (gitignored), kein Code, keine Spec, kein Commit. Es liefen keine Tests.

**Prüfstatus, in jeder Zeile angegeben:**

- **[P]** Primärquelle selbst gelesen (Gesetz, Verordnung, Gesetzblatt, Ministerialblatt oder Veröffentlichung der zuständigen Behörde bzw. Förderbank).
- **[N]** Wert nicht im Normtext gelesen, aber aus einer amtlichen Tabelle auf den Euro nachgerechnet.
- **[A]** Normtext gelesen, aber auf einem nichtamtlichen Spiegel (Lexaris, umwelt-online) und teils mit älterem Stand.
- **[S]** nur Sekundärquelle oder Suchmaschinen-Auszug. Nicht als Wertebasis verwenden.
- **[?]** offen.

**Einschränkung:** Die juris-Landesportale (BW, BE, HH, HE, MV, RP, SL, ST, SH, TH) liefern ohne Browser keinen Text. Ein Aufruf ihrer internen Schnittstelle wurde durch die Rechteprüfung abgelehnt und danach unterlassen. Für diese Länder stammen die Normtexte deshalb aus Ministeriums-PDFs, Gesetzblättern, Förderbanken oder Spiegeln. berlin.de, jena.de und saarland.de wiesen einzelne Abrufe ab (403).

---

## 0. Ergebnis in Kürze

1. Ein WBS-Check ist für **12 Länder** mit belegten Werten möglich: BW, BY, BE, BB, HB, HH, HE, NI, NW, RP, SN, SH.
2. **TH, ST und MV** nur mit Grenzbereich (sicheres „ja“ unter einer belegten Untergrenze, darüber `vielleicht`). **SL** bleibt `nicht_pruefbar`.
3. Der Rechenweg der Spec ist falsch: Werbungskosten gehen **vor** dem Pauschalabzug ab, der Kinderbetrag **erhöht die Grenze**, und der Pauschalabzug ist kein fester Satz von 30 % (NW 36 %, BW 0 %, Rentner meist 10 %).
4. Die Berliner Werte der Spec sind falsch.
5. Der Bezug von Sozialleistungen ersetzt die Einkommensprüfung nur in **Rheinland-Pfalz** (§ 14 Abs. 4 LWoFG).
6. Vor dem 1.1.2027 stehen Prüfungen für SH, BW und SN an (Abschnitt F7).

---

## Geprüfte Quellen

| Kürzel | Quelle | Stand / Status |
|---|---|---|
| WoFG | https://www.gesetze-im-internet.de/wofg/BJNR237610001.html, §§ 9, 18, 20-24, 27 | zuletzt geändert durch Art. 11 Abs. 2 G v. 16.4.2026, BGBl. 2026 I Nr. 107 [P] |
| WoGG | https://www.gesetze-im-internet.de/wogg/__14.html | geltend 2026 [P] |
| WoGG 2027 | https://dserver.bundestag.de/btd/21/096/2109694.pdf | Beschlussempfehlung, **nicht verkündet**. Volltextsuche ohne Treffer für § 16 WoGG und für das WoFG; § 14 WoGG wird neu nummeriert |
| BW-Erlass | Erlass MLW v. 1.12.2025: https://mlw.baden-wuerttemberg.de/fileadmin/redaktion/m-mlw/intern/Dateien/03_Bauen-Wohnen/Wohnungsbau/Wohnraumfoerderung/2025_12_VwV-Wohnungsbau_BW_2022_-_Erlass_Aenderung_Einkommensgrenzen.pdf (Anlage im selben Ordner) | „ab sofort“ [P] |
| BW-Hinweise | https://mlw.baden-wuerttemberg.de/fileadmin/redaktion/m-mlw/intern/Dateien/03_Bauen-Wohnen/Wohnungsbau/Wohnberechtigung/aktualisierte_Hinweise_LWoFG.pdf | aktualisiert 26.6.2023 [P], ergänzend Durchführungshinweise (DH) v. 31.7.2010 |
| BayWoFG | https://www.gesetze-bayern.de/Content/Document/BayWoFG-11 (auch -4 bis -7, -14) | Art. 11 gültig ab 1.5.2018 [P] |
| BayWoBindG | https://www.gesetze-bayern.de/Content/Document/BayWoBindG-4 | ab 1.8.2024 [P] |
| DVWoR | https://www.gesetze-bayern.de/Content/Document/BayDVWoR/true, §§ 2, 2a, 3 | ab 31.12.2025, V v. 16.12.2025, GVBl. S. 717 [P] |
| BE-Seite | https://www.berlin.de/sen/wohnen/wissen-fuer-mieter/berliner-mietratgeber/wohnberechtigungsschein/ | [P] |
| BE-VO | VO v. 10.3.2020 (GVBl. S. 306), V v. 6.12.2022 (GVBl. S. 726), 3. ÄndV v. 7.1.2025: https://www.parlament-berlin.de/ados/19/IIIPlen/vorgang/verordnungen/vo19-240.pdf | [P] |
| BbgWoFG | https://bravors.brandenburg.de/gesetze/bbgwofg, §§ 3, 14, 22-26 | [P] |
| BbgWoFEGV | https://bravors.brandenburg.de/verordnungen/bbgwofegv | geändert 23.8.2023 [P] |
| BB-Formular | https://mil.brandenburg.de/sixcms/media.php/9/Formular_Einkommensermittlung_neu.pdf | ab 2024 dynamisierte Beträge [P] |
| HB-ÄndV | https://www.gesetzblatt.bremen.de/fastmedia/218/2026_10_13_GBl_Nr_0104_signed.pdf | V v. 7.10.2026, Brem.GBl. Nr. 104, in Kraft **14.10.2026** [P] |
| HB-Erläuterung | https://bau.bremen.de/sixcms/media.php/13/05.%20Erl%C3%A4uterungen%20zum%20Antrag_Stand%20Juli%202023.pdf | Stand Juli 2023, Stufen vor der Änderung [P] |
| HH-Seite | https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/wohnfoerderung/sozialwohnungen-377576 | [P] |
| HH-Tabelle | https://www.hamburg.de/resource/blob/290062/b56f2c46b415b322c87f8d88342a2ac9/kurzzusammenfassung-ifb-foeri-baugemeinschaften-data.pdf | Bruttotabelle zu § 8 HmbWoFG [P] |
| HmbWoFG | https://lexaris.de/book/version/documentflat/head/1334489, §§ 8, 12-14 | Spiegel, Stand 2013 [A] |
| HH-FA | https://www.hamburg.de/contentblob/4272508/2ecfb8154c8fe2590b36a2b97ba4bf60/data/fa-bsu-wohnraumfoerderungsgesetz.pdf | Fachanweisung v. 30.3.2012 [P], Grenzwerte darin überholt |
| HWoFG | https://www.WIBank.de/resource/blob/wibank/537874/608a8a45a9df115557ff280ff7d9cf5d/download-hwofg-data.pdf, §§ 4-7, 17 | [P] |
| HE-RL | https://www.wibank.de/resource/blob/wibank/537628/7913f12be4a488a7b4ff9380c792b764/richtlinie-mietwohnungsbau-ab-2026-data.pdf, Nr. 4.1, 5.1 | ab 2026 [P] |
| MV-Landtag | https://www.dokumentation.landtag-mv.de/parldok/dokument/59892/sozialer_wohnraum_in_mecklenburg_vorpommern.pdf | Drs. 8/3443, Stand 2023 [P]; EinkGrenzVO auch https://lexaris.de/book/version/documentflat/head/1352074 [A] |
| NWoFG | https://umwelt-online.de/recht/bau/laender/nds/wofg.htm, § 3 | Spiegel, Stand 21.7.2026 [A] |
| DVO-NWoFG | V v. 30.7.2025, Nds. GVBl. 2025 Nr. 58, bei der NBank: https://www.nbank.de/medien/nb-media/Downloads/Rechtliche-Grundlagen/Richtlinien/DVO-NWoFG-Verordnung-zur-Durchf%C3%BChrung-des-Nieders%C3%A4chsischen-Wohnraum-und-Wohnraumquartierf%C3%B6rdergesetzes-(G%C3%BCltig-ab-01.09.2025).pdf | in Kraft 1.9.2025 [P] |
| WFNG NRW | https://recht.nrw.de/lrgv/gesetz/29122021-gesetz-zur-foerderung-und-nutzung-von-wohnraum-fuer-das-land-nordrhein/ , §§ 13-15, 18 | [P] |
| NRW.BANK | https://nrwbank.de/export/.galleries/downloads/wohnraumfoerderung/Einkommensgrenzen_2025-2027_Einstufungsbetraege.pdf | 1.1.2025-31.12.2027 [P] |
| RP-MinBl | https://ministerialblatt.rlp.de/fileadmin/ministerialblatt/2025/MinBlatt_Nr._19_vom_30.12.2025.pdf, S. 609 | ab 1.1.2026 [P] |
| RP-LWoFG | https://www.lexaris.de/book/version/documentflat/head/1326039, §§ 12-17 | Spiegel, Stand 13.6.2023 [A] |
| SächsEinkGrenzVO | https://revosax.sachsen.de/vorschrift_gesamt/21430/49103.pdf | V v. 2.12.2025, ab 1.1.2026 [P] |
| SL-SIKB | https://www.sikb.de/sites/default/files/SIKB/Merkbl%C3%A4tter/Besondere_Wohnformen_Zuschuss_2026_06.pdf | nur als Suchauszug gesehen, Abruf 404 [S] |
| ST-VO | https://lexaris.de/book/version/documentflat/head/1311808 | V v. 23.5.2005, letzte berücksichtigte Änderung 1.7.2020 (GVBl. LSA S. 379) [A] |
| SH-Anlage 1 | https://transparenz.schleswig-holstein.de/dataset/cc6f7aed-dd80-444d-94b4-468fe9d64ece/resource/8e11315d-a9a5-4e59-9ffb-fb55ed29d57b/download/anl.-1_einkommensgrenzen_2026.pdf | ab 6.1.2026 [P] |
| SHWoFG-DVO | https://www.ib-sh.de/fileadmin/user_upload/downloads/immobilienkunden/soziale_wohnraumfoerderung_fuer_mietwohnungsmassnahmen/soziale-wohnraumfoerderung-fuer-mietwohnungsm_verordnung_landverord-durchf-wrf.pdf | Fassung zum 4.3.2025 [P] |
| TH-TAB | https://dokumente.aufbaubank.de/857739-TAB_Th%C3%BCringer-Wohnungsbauf%C3%B6rderung-2026_Merkblatt.pdf | 2026, Grafik mit Bruttobeträgen [P] |
| RP-Rechner | https://rechner-portal.de/finanzen/sozialleistungen/wbs-rechner | Gegenprobe [S] |

---

## Übersicht: Einkommensgrenzen (Regelstufe), Jahresbeträge

Alle Beträge gelten für das **bereinigte** Jahreseinkommen, außer BW (Brutto minus Werbungskosten). „je Kind“ kommt **zusätzlich** zum Personenzuschlag.

| Land | Regelstufe | 1 P. | 2 P. | je weitere P. | je Kind | Norm | gültig ab | Status |
|---|---|---|---|---|---|---|---|---|
| **BW** | Vermietung | 60.350 | 60.350 | +9.000 | 0 | § 10 Abs. 3 LWoFG, BW-Erlass (71.000 − 15 %) | 1.12.2025 | [P] |
| **BY** | allgemeiner WBS (= Stufe III) | 28.300 | 43.200 | +10.700 | +3.200 | Art. 11, 14 Abs. 3 BayWoFG | 1.5.2018 | [P] |
| **BE** | WBS 140 | 16.800 | 25.200 | +5.740 | +700 | § 9 Abs. 2 WoFG + 40 %, § 1 BE-VO | 2020 | [P] |
| **BB** | § 22 | 18.500 | 26.000 | +5.800 | +2.000 | § 22 Abs. 2-4 BbgWoFG | 1.1.2024 | [P] |
| **HB** | bis +70 % | 20.400 | 30.600 | +6.970 | +850 | § 9 Abs. 2, 3 WoFG, § 1 VO v. 18.5.2009 i.d.F. v. 7.10.2026 | **14.10.2026** | [P] |
| **HH** | 1. Förderweg (+60 %) | 19.200 | 28.800 | +6.560 | +1.600 | § 8 HmbWoFG (12.000/18.000/4.100/1.000) | nicht ermittelt | 1/2 P. [P], Zuschläge [N]+[A] |
| **HE** | § 5 Abs. 1 Nr. 1 | 20.146 | 30.565 | +6.948 | +924 | § 5 HWoFG, HE-RL Nr. 4.1 | 1.1.2026 | [P] |
| **MV** | 1. Förderweg | alt: 16.800; neu: 25.800 | alt: 25.200; neu: 38.700 | alt: 5.740; neu: 8.800 | alt: 700; neu: 1.500 | § 9 Abs. 3 WoFG, EinkGrenzVO M-V | alt 2022; neu Juli 2026 | alt [P]/[A], **neu nur [S]** |
| **NI** | § 3 Abs. 2 | 21.250 | 28.750 | +3.750 | +3.750 | § 3 Abs. 2 NWoFG | Fassung 2025 | [A] |
| **NW** | Gruppe A | 23.540 | 28.350 | +6.530 | +860 | § 13 WFNG NRW | 1.1.2025-31.12.2027 | [P] |
| **RP** | § 13 | 19.998,91 → 20.000 | 28.665,10 → 28.700 | +6.666,31 | +1.333,25 | § 13 Abs. 2, 3 LWoFG, MinBl. 2025 S. 609 | 1.1.2026 | [P] |
| **SL** | § 9 Abs. 2 Nr. 1 | 19.600 | 30.000 | +7.900 | +1.400 | WoFG SL v. 12.6.2024 (Amtsbl. I S. 548) | 2026 | [S] |
| **SN** | 1. Grenze | 20.520 | 30.780 | +7.011 | +855 | SächsEinkGrenzVO v. 2.12.2025 | 1.1.2026 | [P] |
| **ST** | bis +50 % | 18.000 | 27.000 | +6.150 | +750 | § 1 ST-VO v. 23.5.2005 | 14.7.2020 | Satz [A], WBS-Praxis [?] |
| **SH** | Basis | 23.000 | 32.000 | siehe unten | siehe unten | § 8 Abs. 2 SHWoFG, §§ 7, 9 DVO | 6.1.2026 | Summen [P] |
| **TH** | § 10 + 40 % | 20.160 | 30.240 | +7.000 | +1.400 | § 10 ThürWoFG (14.400/21.600/5.000/1.000) | nicht ermittelt | [N], Normtext [?] |

**Rundung:** In RP wird die **Summe** auf volle 100 € aufgerundet (§ 13 Abs. 3 S. 2 LWoFG), also 2 Erwachsene + 1 Kind = 36.664,66 → 36.700.

**SH, amtliche Summen [P]:** 1 P. 23.000; 2 Erw. 32.000; 1 Erw.+1 Kind 32.800; 2+1 37.700; 1+2 38.600; 2+2 45.500; 2+3 53.200. Ab 3 Personen reproduziert die Formel `29.918,91 + 6.925,67 × (Personen − 2) + 831,08 × Kinder`, aufgerundet auf 100 €, alle vier amtlichen Summen (Formel selbst [S], Ergebnis [N]). Sie passt **nicht** für 2 Personen, weil dort ein Strukturanpassungsbetrag enthalten ist (§ 7 Abs. 2 DVO: 1 P. +3.000, 2 P. +2.000). 1 Erw. + 1 Kind deshalb fest mit 32.800 hinterlegen.

**Nachrechnung HH [N]:** Die HH-Tabelle nennt Bruttobeträge bei einem Verdiener. `(Brutto − 1.230) × 0,7`: 1 P. 28.600 → 19.159 (Grenze 19.200); 2 Erw. 42.300 → 28.749 (28.800); 1+1 44.600 → 30.359 (30.400); 2+1 54.000 → 36.939 (36.960); 2+2 65.600 → 45.059 (45.120). Die Abweichung ist die Rundung der „Circa-Werte“.

**Nachrechnung TH [N]:** TH-TAB nennt 30.030 / 45.660 / 46.430 / 57.660 / 69.660 / 81.660 € Brutto. `(Brutto − n × 1.230) × 0,7` ergibt ohne Rest 20.160 / 30.240 / 31.640 (Alleinerziehende, n = 1) / 38.640 / 47.040 / 55.440, also genau § 10-Beträge + 40 %. Die Beträge stehen im PDF gespiegelt im Textlayer und wurden zurückgedreht.

### Höhere und weitere Stufen

| Land | Stufen | Status |
|---|---|---|
| BE | WBS 100 = 12.000/18.000/4.100/500; **140** = 16.800/25.200/5.740/700; 160 = 19.200/28.800/6.560/800; 180 = 21.600/32.400/7.380/900; 220 = 26.400/39.600/9.020/1.100 | [P] |
| NW | Gruppe B = Gruppe A + 40 % (1 P. 32.956; 2 P. 39.690) | [P] |
| BY | Stufe I 17.500/27.500, II 22.900/35.350, III 28.300/43.200. Zuschläge je nach Regelwerk, siehe F2 | [P] |
| HH | 2. Förderweg +100 % = 24.000/36.000/**8.200**/2.000; 3. Förderweg +140 % = 28.800/43.200/**9.840**/2.400 | [N] |
| HB | Fallgruppen 1-4 (bis +10 % = 13.200/19.800/4.510/550): „uneingeschränkter“ WBS; darüber bis +70 %: nur Neubau- und Modernisierungswohnungen | [P], Stand 2023 auf +70 % übertragen |
| HE | mittlere Einkommen 24.175/36.678/8.338/924 (§ 5 Abs. 5 HWoFG, VO v. 3.8.2015) | [P] |
| SN | 2. Grenze 23.640/35.460/8.077/985 | [P] |
| SH | 2. Förderweg +20 %, 3. Förderweg +40 % | [P] |
| NI | je Förderentscheidung bis +20 % oder bis +60 % (§ 4 DVO-NWoFG) | [P] |
| BB | je Förderbestimmung bis +100 % (§ 1 BbgWoFEGV) | [P] |
| RP | Förderung bis +60 % (VV Soziale Mietwohnraumförderung Nr. 6.1) | [P] |
| MV | 2. Förderweg +80 %, bis Juli 2026 | [A] |

---

## F1. Bundesrecht (WoFG) als Grundlage

Das WoFG gilt fort, bis ein Land eigenes Recht setzt. Auf das Bundesrecht stützen sich BE, HB, MV, SN und ST mit abweichenden Grenzen nach § 9 Abs. 3 WoFG. Eigenes Wohnraumförderungsrecht haben BW, BY, BB, HH, HE, NI, NW, RP, SL, SH, TH.

- **§ 9 Abs. 2:** 12.000 / 18.000 / +4.100, je Kind nach § 32 Abs. 1-5 EStG erhöht sich die **Grenze** um 500 €.
- **§ 18 (Haushalt):** Antragsteller, Ehegatte, Partner einer auf Dauer angelegten Lebensgemeinschaft und deren Verwandte, sofern Wohn- und Wirtschaftsgemeinschaft. Auch Personen, die alsbald aufgenommen werden (Schwangerschaft).
- **§ 21:** positive Einkünfte nach § 2 Abs. 1, 2 EStG, also **nach Werbungskosten**, plus Katalog: Rententeile über dem Besteuerungsanteil, Lohnersatzleistungen, Unterhalt und UVG, halbe BAföG-Zuschüsse, Grundsicherungsgeld, Hilfe zum Lebensunterhalt und Grundsicherung im Alter, „soweit diese Leistungen die bei ihrer Berechnung berücksichtigten Kosten für Wohnraum übersteigen“.
- **§ 22:** Einkommen der nächsten 12 Monate, ersatzweise der letzten 12.
- **§ 23:** je 10 % für Steuer, Kranken-/Pflegeversicherung, Rentenversicherung, nur soweit tatsächlich gezahlt.
- **§ 24 Abs. 1:** 4.500 € (GdB 100, oder ab GdB 80 bei häuslicher Pflegebedürftigkeit), 2.100 € (GdB unter 80 und häuslich pflegebedürftig), 4.000 € junge Ehepaare (bis Ende des 5. Kalenderjahres nach dem Jahr der Eheschließung, beide unter 40), 600 € je Kind unter 12 bei erwerbstätigen Alleinerziehenden, bis 600 € für eigenes Einkommen eines Kindes von 16 bis 24.
- **§ 24 Abs. 2:** gezahlter Unterhalt bis zum Titel, ohne Titel 3.000 / 6.000 / 3.000 €.
- **§ 27:** ein Jahr gültig; Wohnungsgröße nach Landesrecht; Versagung, wenn „offensichtlich nicht gerechtfertigt“.

**Kindergeld, Kinderzuschlag und Wohngeld** stehen nicht im Katalog und zählen nicht [P]. Das gilt auch in NW, HE, BY und in den Ländern mit WoGG-Verweis, weil deren Kataloge die Leistungen ebenfalls nicht nennen.

**Studierende und Auszubildende** sind in keinem gelesenen Gesetz ausgeschlossen. Voraussetzung ist die Fähigkeit, auf längere Dauer einen eigenen Haushalt zu gründen. Greifswald und die BW-Hinweise (DH 3.3.2) sagen das ausdrücklich.

---

## F2. Einkommensermittlung je Land

| Land | Regelwerk | Pauschalabzug je Zahlungsart | Bezugszeitraum | SGB II / SGB XII als Einkommen | Status |
|---|---|---|---|---|---|
| BE, HB, SN | §§ 20-24 WoFG | 10 % | nächste 12 Monate | ja, über den Wohnkostenanteil hinaus | [P] |
| MV, ST | §§ 20-24 WoFG | 10 % | nächste 12 Monate | wie oben | [P] Bundesrecht |
| BB | §§ 14-16 WoGG (§ 24 BbgWoFG, dynamisch) | 10 % | letzte 12 Monate (§ 25) | nein, nicht im WoGG-Katalog (Ausnahme: anteiliges Kindesgeld) | [P] |
| HH | WoGG (§ 13 HmbWoFG, dynamisch) | 10 % | letzte 12 Monate | nein | [A], HH-FA [P] |
| SH | WoGG (§ 5 DVO) | 10 % | letzte 12 Monate | nein | [P] |
| RP | §§ 14-16 WoGG (§ 14 Abs. 2 LWoFG, dynamisch) | 10 % | nach WoGG | Grenze gilt als erfüllt (§ 14 Abs. 4) | [A] |
| NI | § 2 EStG + § 14 Abs. 2 Nr. 1-30 WoGG (**statisch**, Stand 2.12.2024) | 10 % | Prognose 12 Monate | nein | [P] |
| HE | eigener Katalog §§ 6, 7 HWoFG | 10 % | voriges Kalenderjahr | nein (nicht im Katalog) | [P] |
| NW | eigener Katalog §§ 14, 15 WFNG | **12 %** | voriges Kalenderjahr | nein (abschließender Katalog) | [P] |
| BY | Art. 5-7 BayWoFG, § 2 DVWoR | 10 % | letzte 12 Monate | ja | [P] |
| BW | § 12 LWoFG | **kein** Pauschalabzug | Jahresbrutto | ja (steuerfreie Leistungen nach § 3 Nr. 2 EStG) | [P] Hinweise 2023 |
| TH | §§ 10 ff. ThürWoFG | 10 % [N] | [?] | [?] | Normtext nicht gelesen |
| SL | WoFG SL | [?] | [?] | [?] | Normtext nicht gelesen |

**Arbeitnehmer-Pauschbetrag** 1.230 € je Person mit Lohn, 102 € bei Renten. In NW ergibt sich die 12 % aus § 15 Abs. 2: *„ein pauschaler Abzug in Höhe von 12 Prozent für die Leistung von Steuern vom Einkommen“*, ebenso für Kranken- und Rentenversicherung. Gegenprobe NRW.BANK: 38.011 € Brutto → (38.011 − 1.230) × 0,64 = 23.539,84 € bei Grenze 23.540 €.

### Frei- und Abzugsbeträge je Land

| Land | Behinderung / Pflege | Ehe / Haushalt | Alleinerziehende / Kinder | Gezahlter Unterhalt ohne Titel (Ausbildung auswärts / Ex-Partner / sonstige) |
|---|---|---|---|---|
| Bund (BE, HB, MV, SN, ST) | 4.500 / 2.100 nach § 24 | 4.000 junge Ehepaare | 600 je Kind unter 12 | 3.000 / 6.000 / 3.000 |
| BW | je schwerbehinderter Person ab 2-Personen-Haushalt 5 Punkte weniger Abzug (+3.550 €), nur mit besonderem Wohnbedarf | — | Entlastungsbetrag § 24b EStG (Hinweise 2023: 4.008 €; heutiger Wert [?]), +240 je weiteres Kind | je Kind 3.000, Ex-Partner 6.000 |
| BY | 4.000 je Person ab GdB 50 | **5.000** bis Ende des 7. Kalenderjahres, **ohne Altersgrenze** | — | 4.000 / 6.000 / 4.000 |
| BB | 4.500 ab GdB 50 | — | 600 je Kind, wenn erwerbstätig oder in Ausbildung | 3.000 / 6.000 / 3.000 / 4.000 (Wechselmodell) |
| HH [A] | 4.000 ab GdB 50 | — | — | 4.000 / 6.000 / 4.000 |
| HE | 4.000 ab GdB 50 | **4.000 je Haushalt mit Kind** | 1.000 je Kind unter 12 | 4.000 / 8.000 / 4.000 |
| NI | 4.000 ab GdB 50 **oder** Pflegegrad 2 | — | 1.000 je Kind unter 18 | 4.000 / 6.000 / 4.000 |
| NW | 665 bis 5.830 nach GdB/Pflegegrad | **4.000 für jeden 2-Personen-Haushalt und für Ehepaare/LP**, unbefristet | Kinderbetreuungskosten § 10 Abs. 1 Nr. 5 EStG | 4.000 / 8.000 / 4.000 |
| RP [A] | 4.500 ab GdB 50 oder Pflegestufe I (Wortlaut von 2013) | — | — | 4.000 / 6.000 / 4.000 |
| SH | 4.500 ab GdB 50 oder Pflegegrad 2 | — | **1.000 je Kind, auch bei Paaren** | 4.000 / 6.000 / 4.000 |
| TH, SL | [?] | TH: Merkblatt Altenburger Land fragt Ehen unter 10 Jahren, beide unter 40 ab | [?] | [?] |

Mit Titel, notarieller Vereinbarung oder Bescheid zählt überall der dort festgelegte Betrag (BW: Höchstbeträge gelten laut Hinweisen immer).

### Besonderheiten

- **BW, Unterhalt (früherer Widerspruch gelöst):** Die DH von 2010 ließen erhaltenen Unterhalt außen vor. Die Hinweise vom 26.6.2023 zu § 12 Abs. 3a sagen das Gegenteil: *„Beim Empfänger der Unterhaltsleistungen erfolgt die Anrechnung der Unterhaltszahlungen zum Einkommen in voller Höhe“*, und UVG ist *„beim Empfänger als Einkommen anzurechnen“*. Die Hinweise gehen den DH ausdrücklich vor.
- **BW, Vermögen:** Ablehnung empfohlen ab dem 2,5-Fachen der Einkommensgrenze (Hinweise S. 79; bei 60.350 € also 150.875 €). HH prüft ab dem Zehnfachen (HH-FA 4.7.1). Das Amt Warnow-West (MV) nennt 60.000 € + 30.000 €.
- **BY, Stufen:** Sie hängen an der Wohnung (Förderentscheidung), nicht am Wohnort. Für vor dem 1.9.2023 gebundenen Wohnraum gilt § 2a DVWoR: allgemein 23.800 / 36.300 / +8.200, bei mehr als zwei Stufen I 17.500/27.500/**+6.700**, II 22.900/35.350/**+8.700**, III 28.300/43.200/+10.700, ohne Kinderzuschlag. Für öffentlich geförderte Altwohnungen gilt Art. 4 BayWoBindG: 17.500/27.500/+5.000/+1.300. In Gebieten mit erhöhtem Wohnungsbedarf wird benannt statt frei gesucht (§ 3 DVWoR).
- **HE:** In einer WG ohne gemeinsames Wirtschaften zählt jedes Mitglied als Einpersonenhaushalt (§ 5 Abs. 3).
- **NW:** Der Haushalt umfasst alle, die zusammen wohnen. Nicht zum Einkommen zählen Elterngeld, Krankengeld, BAföG, SGB II/XII, Kapitalerträge und die Ausbildungsvergütung eines Kindes.
- **RP, § 14 Abs. 4:** *„Die Einkommensgrenze gilt als erfüllt, wenn alle haushaltsangehörigen Personen Empfängerinnen oder Empfänger einer der folgenden Leistungen sind“*: Wohngeld, SGB II, Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt u. a. Für Wohngeld gelten alle Haushaltsmitglieder nach § 5 WoGG als Empfänger. [A]
- **NI:** Ein Kind als dritte Person bringt +7.500 € (3.750 + 3.750). Ein Kind als zweite Person bringt 28.750 + 3.750 = 32.500 €.
- **SH, Kind doppelt begünstigt:** Grenze +831,08 € **und** 1.000 € Freibetrag. Die Brutto-Spalte der amtlichen Tabelle zieht den Freibetrag schon vor dem Pauschalabzug ab und ist nach eigener Angabe nur ein „Orientierungswert“. Maßgeblich ist § 4 DVO (Abzug von der Summe der Jahreseinkommen).

---

## F3. Geltungsbereich und Gültigkeitsdauer

| Land | Dauer | Geltungsbereich | Beleg |
|---|---|---|---|
| BE | 1 Jahr | „ganz Berlin“ | BE-Seite [P] |
| BB | 1 Jahr, im Einzelfall 2 | **nur Brandenburg**; WBS anderer Länder *„wird nicht anerkannt“* | § 14 Abs. 1 BbgWoFG [P] |
| BW | 1 Jahr | nur in BW ausgestellter WBS gilt | DH 12.1.2 [P]; Dauer [S] |
| BY | „befristet“, keine Dauer im Gesetz | Bayern | Art. 14 BayWoFG [P] |
| HB | 1 Jahr | Empfehlung: im Land der Wohnung beantragen | HB-Erläuterung, service.bremen.de [P] |
| HH | **2 Jahre** | auswärtige WBS nur, wenn Hamburger Grenze eingehalten | § 16 HmbWoFG, HH-FA 4.4 [P] |
| HE | 1 Jahr, 2 bei gleichbleibendem Einkommen | [?] | § 17 HWoFG [P] |
| NI | 1 Jahr | ganz Niedersachsen | Infoblatt Wolfsburg [S] |
| NW | 1 Jahr | [?] | § 18 WFNG [P] |
| RP | 1 Jahr | Land der Ausstellung | § 17 LWoFG [A], verwaltung.bund.de |
| SL | 1 Jahr | [?] | verwaltung.bund.de [P] |
| SN, ST, MV | 1 Jahr | Bundesrecht, Anerkennung anderswo unsicher | § 27 WoFG [P] |
| SH | [?] | [?] | nicht gelesen |
| TH | 1 Jahr | ganz Thüringen | Infoblatt Altenburger Land [S] |

Folge: Das Ergebnis gilt nur für das Land, in dem gesucht wird. Ein Hinweis „Du suchst in einem anderen Land? Dann gelten dessen Grenzen.“ gehört in den Report.

---

## F4. Wohnungsgröße

| Land | 1 P. | 2 P. | 3 P. | 4 P. | 5 P. | weitere | Status |
|---|---|---|---|---|---|---|---|
| BE | 1 Raum je Person; Einzelpersonen bis 50 m² | | | | | | [P] |
| BW | 45 | 60 | 75 | 90 | 105 | +15; Überschreitung bis 5 m² | [P] |
| HB | 50 | 60 (Alleinerziehend + 1 Kind: 70) | 75 | 85 | 95 | +10 | [P] |
| HH | 50 | 60 | 75 | 90 | 105 | +15 | [P] |
| HE | 45 | 60 | 72 | 84 | 96 | +12 (Förderfläche) | [P] |
| MV | 50 | 60 | 75 | 90 | 105 | +15 (Förderfläche, RL 2023). Greifswald nennt 45 für 1 P. | [P] |
| NI | 50 | 60 | 75 | 85 | 95 | +10 | [S] Wolfsburg |
| NW | 50 | 65 | 80 | 95 | 110 | Förderhöchstfläche; ein Raum je Person | Förder-RL [P], Norm für den WBS [?] |
| SN | 45 | 60 | 75 | 85 | 95 | +10 | Merkblatt Bautzen 2026 [S] |
| TH | 45 | 60 | 75 | 90 | 105 | +15 | TH-RL 2026 Förderfläche [P], Altenburg [S] |
| BB, BY, RP, SL, SH, ST | nicht ermittelt | | | | | | [?] |

Für die Ergebniskarte reicht „Größe steht auf dem WBS“, wo [?] steht. Keinen Wert eines anderen Landes einsetzen.

---

## F5. Zusammenspiel mit anderen Leistungen

- Der WBS ist kein Geld und kein Einkommen. Er beeinflusst keine andere Leistung des Checkers.
- SGB-II-, SGB-XII- oder Wohngeldbezug ersetzt die Prüfung nur in RP. In allen anderen gelesenen Gesetzen läuft die Einkommensprüfung normal.
- In den Ländern ohne SGB-II-Anrechnung (BB, HH, SH, NI, HE, NW) ist das anrechenbare Einkommen bei reinem Leistungsbezug 0 €, das Ergebnis also „ja“.
- In BE, HB, SN, MV, ST, BY und BW zählt die Leistung. Eine alleinstehende Person ohne anderes Einkommen liegt mit dem Regelbedarf weit unter jeder Grenze. Bei großen Familien ist der Betrag relevant.
- Der Checker berechnet Grundsicherung und UVG selbst. Ob diese **errechneten** Beträge oder nur **bezogene** einfließen, ist eine Produktentscheidung (Vorschlag: nur bezogene; UVG wie im Wohngeldmodul).

---

## F6. Für welche Länder ist die Prüfung sicher?

| Empfehlung | Länder | Begründung |
|---|---|---|
| **`ja` / `nein` berechnen** | BW, BY, BE, BB, HB, HE, NW, SN, SH, RP, NI, HH | Werte und Einkommensregeln belegt. NI, RP, HH: Teile aus Spiegeltexten, vor Freigabe einmal im Landesportal gegenlesen |
| **Grenzbereich** | TH | `ja` bis 14.400/21.600/5.000/1.000; zwischen Basis und +40 % `vielleicht`; darüber `nein` nur mit Hinweis auf nicht geprüfte Freibeträge |
| **Grenzbereich** | ST | `ja` bis zu den Bundeswerten; bis +50 % `vielleicht`. Die VO regelt die Förderung; welche Grenze das Amt für einen allgemeinen WBS nimmt, ist nicht belegt (Magdeburg bis +40 %, Halle +50/+80 % laut [S]) |
| **Grenzbereich** | MV | `ja` bis zu den alten Werten 16.800/25.200/5.740/700; darüber `vielleicht`, nie `nein`, bis die Verordnung vom Juli 2026 gelesen ist. Annahme: Die Grenzen wurden angehoben (Pressetext begründet die Änderung mit dem höheren Mindestlohn, nur als Suchauszug gesehen) |
| **`nicht_pruefbar`** | SL | Beträge nur als Suchauszug, Kinderbetrag und Einkommensregeln ungelesen |

**Regel zwischen den Stufen:** Liegt das Einkommen über der Regelstufe, aber unter einer höheren Stufe:

- BE, HH, HB, BY: `ja`, Stufe nennen (Behörde erteilt den WBS für diese Stufe). In BY entspricht die Regelstufe schon dem Höchstwert.
- NW, HE, SN, SH, NI, BB, RP: `vielleicht` mit Hinweis „nur für bestimmte Wohnungen“, weil die höhere Grenze von der Förderentscheidung der Wohnung abhängt.

**`nein` absichern:** Solange GdB, Pflegegrad, Ehedatum und Kinderbetreuungskosten nicht abgefragt sind, darf „nein“ nur gelten, wenn das Einkommen auch nach Abzug der nicht abgefragten Freibeträge über der höchsten Stufe liegt. Sonst `vielleicht`.

---

## F7. Änderungen 2027 und Zyklus-Risiko

| Land | Rhythmus | Für 2027 |
|---|---|---|
| **SH** | jedes zweite Jahr zum 1.1. (2021, 2023, 2025), wenn das verfügbare Einkommen um mehr als 5 % steigt (§ 9 Abs. 2 DVO). Erlass v. 11.11.2024: *„Die nächste Überprüfung der Einkommensgrenzen findet zum 1. Januar 2027 statt.“* | **offen**, keine Tabelle 2027 gefunden. Warum eine Tabelle ab 6.1.2026 erschien, ist ungeklärt |
| **BW** | Bezugsgröße wird mit neuen Verdienstdaten angepasst, zuletzt 1.12.2025 | **offen**, kein Erlass von Dezember 2026 gefunden |
| **SN** | erste Fortschreibung 1.1.2027 nur bei mehr als 4 % Preisanstieg Oktober zu Oktober (§ 3) | voraussichtlich **keine**: Destatis Oktober 2026 +2,8 % (https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/11/PD26_392_611.html, Seite gelesen). Amtliche Feststellung im Sächs. Amtsblatt nicht geprüft |
| RP | alle drei Jahre: 1.1.2017, 2020, 2023, 2026 | keine, nächste 1.1.2029 [A] |
| HE | alle drei Jahre | keine, nächste 1.1.2029 |
| NW | alle drei Jahre | keine, nächste 1.1.2028 |
| BB | alle vier Jahre ab 1.1.2024 | keine, nächste 1.1.2028 |
| BE | 4. ÄndV, Senatsbeschluss 13.10.2026 (neue Förderprogramme, keine neuen Stufen) | Fundstelle im GVBl. fehlt [S] |
| HB | +70 % seit 14.10.2026 | keine weitere gefunden |
| NI, BY, HH, TH, ST, SL, MV | kein fester Rhythmus gefunden | keine gefunden |

**Bundesrecht 2027:**

- Arbeitnehmer-Pauschbetrag 1.230 oder 1.430 € (EStRefG 2027, gleicher Vorbehalt wie in `2027-01.ts`). Er wirkt in **allen** Ländern, weil jede Regel an Einkünfte nach Werbungskosten anknüpft.
- WoGG-Vereinfachungsgesetz (nicht verkündet): BB, HH und RP verweisen dynamisch auf §§ 14-16 WoGG. Die Abzugssätze ändern sich nach der Volltextsuche nicht, nur Nummern in § 14 Abs. 2. NI verweist statisch und bleibt unberührt.

---

## Fehler in wbs.md

| Nr. | Spec sagt | Recht sagt | Quelle |
|---|---|---|---|
| 1 | Berlin „WBS 100“ = 18.200 / 26.600 / +5.800, Kinderfreibetrag 1.000 € | WBS 100 = 12.000/18.000/4.100/500. Die Berliner Regelgrenze ist **WBS 140** = 16.800/25.200/5.740/700. Die Spec-Werte passen zu keiner Stufe | BE-Seite, § 1 BE-VO |
| 2 | erst 30 % vom Brutto, dann 1.230 € abziehen | Werbungskosten zuerst, Prozentsatz auf den Rest. Die Spec rechnet das Einkommen um 369 € je Verdiener zu niedrig (falsches „ja“) | §§ 21, 23 WoFG |
| 3 | Kinderbetrag mindert das Einkommen | Er erhöht die **Grenze**. Gleicher Vergleich bei einer Stufe, aber falsche Anzeige, und er muss je Stufe mitwachsen (BE 140: 700 €) | § 9 Abs. 2 S. 2 WoFG |
| 4 | Abzug bundesweit 30 % | je Person und Zahlungsart: Rentner meist 10 %, Beamte 20 %; NW 12 % je Art; BW 0 % | § 23 WoFG, § 15 Abs. 2 WFNG NRW, § 12 LWoFG |
| 5 | Bayern: je weitere Person 5.000 / 7.850 | für vor dem 1.9.2023 gebundenen Wohnraum mit Stufen 6.700 / 8.700 ohne Kinderzuschlag; 5.000/1.300 gilt nur für öffentlich geförderte Altwohnungen. Für 7.850/2.250 keine Norm gefunden | § 2a Abs. 2 DVWoR, Art. 4 BayWoBindG |
| 6 | Bayern-Stufen „Art. 11 BayWoFG“ | Art. 11 kennt nur **eine** Grenze, die Höchstgrenze | Art. 11 BayWoFG |
| 7 | Bayern-Freibeträge „noch nicht erhoben“ | 4.000 € ab GdB 50, 5.000 € Ehe bis zum 7. Kalenderjahr | Art. 5 BayWoFG |
| 8 | Hamburg „Netto“, Pauschale nicht anwenden | Es ist das bereinigte Einkommen wie überall. 19.200 € „netto“ entsprechen ca. 28.600 € Brutto, also Abzug anwenden. Ohne Abzug fallen Berechtigte durch | HH-Seite, HH-Tabelle |
| 9 | Hamburg „+ ca. 8.100 €“ je weitere Person | +6.560 € je Person und +1.600 € je **Kind** (= 8.160 €). Ein dritter Erwachsener bringt nur 6.560 € | § 8 Abs. 2 HmbWoFG, HH-Tabelle |
| 10 | Hamburg 2. Förderweg „+ ca. 12.200 €“ | +8.200 € und +2.000 € je Kind = 10.200 €. 12.240 € gehört zum 3. Förderweg. Der Fehler steht auch auf hamburg.de, die amtliche Bruttotabelle (67.200 € für 2+1 → 46.179 €) widerlegt ihn | HH-Tabelle |
| 11 | „höchste erreichte Stufe“ bzw. „letzte Stufe“ | Maßgeblich ist die **niedrigste** Stufe, die der Haushalt einhält. Alle höheren stehen ihm damit auch offen. Die letzte passende Stufe ist immer die oberste und sagt nichts aus | Logik der Stufen |
| 12 | 4.000 € NRW als Randnotiz | gilt für **jeden** Zwei-Personen-Haushalt und jedes Ehepaar, also auch für eine alleinerziehende Person mit einem Kind | § 15 Abs. 3 WFNG NRW |
| 13 | 12 Länder `null` | 8 davon belegt (BW, BB, HB, HE, NI, RP, SN, SH), 3 mit Grenzbereich, 1 offen | Tabelle oben |
| 14 | „gilt meist 1 Jahr“ | HH 2 Jahre, HE und BB bis 2; der WBS gilt meist nur im ausstellenden Land | F3 |
| 15 | kein Hinweis auf Einkommensarten | Unterhalt, UVG, Lohnersatz und teils SGB II zählen, je Land verschieden | F2 |

---

## Korrigierter Rechenweg (Pseudocode)

```
land = LANDESREGELN[bundesland]
if (!land) return nicht_pruefbar

für jede Person p:
  lohn       = max(0, lohnJahr(p) + sonderzahlungen(p) − AN_PAUSCHBETRAG)
  rente      = max(0, renteJahr(p) − 102)
  selbst     = max(0, gewinnJahr(p))
  ersatz     = angerechneteLeistungen(p, land.katalog)      // Unterhalt, UVG, ALG, …
  basis      = lohn + rente + selbst + ersatz
  arten      = zahlungsarten(p)                             // Steuer, KV/PV, RV: 0..3
  jahr(p)    = basis × (1 − land.satzJeArt × arten)         // BW: satz 0; NW: 0,12

gesamt = Σ jahr(p) − freibetraege(land) − gezahlterUnterhalt(land)

grenze(stufe) = n == 1 ? stufe.p1
              : stufe.p2 + stufe.jeWeitere × (n − 2)
grenze       += stufe.jeKind × anzahlKinder                 // auch bei n == 2
grenze        = land.aufrundenAuf ? ceil(grenze / 100) × 100 : grenze

erreicht = erste Stufe (aufsteigend) mit gesamt <= grenze(stufe)
```

Vergleich mit `<=`, denn die Grenze darf „nicht überschritten“ werden. Intern in Cent rechnen. In NW gilt der Steuerabzug nur für steuerpflichtige Einkünfte. Kinder im Sinne des § 32 Abs. 1-5 EStG sind auch volljährige Kinder in Ausbildung bis 25; `istKind` allein genügt nicht, wenn Eltern oder Geschwister im Haushalt leben.

Wiederverwendbar aus `wohngeld.rules.ts`: `jahreseinkommenCent`, `bereinigtesEinkommenJahrCent`, `ZAHLUNGSARTEN_NACH_STATUS`, `unterhaltsabzugJahrCent` (andere Höchstbeträge je Land beachten). Für BB, HH, RP, SH und NI passt der Wohngeld-Rechenweg direkt.

---

## Kleinste Datenstruktur für alle 16 Länder

```ts
interface WbsStufe {
  name: string;
  p1Cent: number;
  p2Cent: number;
  jeWeitereCent: number;
  jeKindCent: number;
  // true: WBS gilt nur für einzelne Wohnungen dieser Förderart → 'vielleicht'
  nurBestimmteWohnungen?: true;
}

interface WbsLandesregel {
  stufen: WbsStufe[];              // aufsteigend
  // bis einschließlich dieser Stufe sicher; darüber Grenzbereich (TH, ST, MV)
  sicherBisStufe?: number;
  satzJeZahlungsart: 0 | 0.1 | 0.12;
  katalog: 'wofg' | 'wogg' | 'he' | 'nw' | 'by' | 'bw';
  aufVolleHundertEuro?: true;      // RP, SH
  freibetraege: {
    gdb50Cent?: number;
    ehe?: { cent: number; bisKalenderjahr: 5 | 7; beideUnter40: boolean };
    haushaltMitKindCent?: number;  // HE
    jeKindCent?: number;           // SH
    alleinerziehendJeKind?: { cent: number; unterAlter: number; nurErwerbstaetig: boolean };
    zweiPersonenOderEheCent?: number; // NW
  };
  unterhaltMaxCent: { ausbildung: number; exPartner: number; andere: number };
  gueltigkeitJahre?: 1 | 2;
  wohnflaecheQm?: [number, number, number, number, number, jeWeitere: number];
  vorbehalte?: { pruefenAb: string; was: string }[];
}

type WbsDaten = Record<Bundesland, WbsLandesregel | null>; // null = nicht_pruefbar
```

Vier Abweichungen passen nicht in die Felder und brauchen je eine Zeile Code:

1. **SH:** 1 Erwachsener + 1 Kind = 32.800 fest; ab 3 Personen Formelbasis 29.918,91 statt `p2`.
2. **RP:** Grenze gilt bei Leistungsbezug aller als erfüllt.
3. **BW:** Behinderung erhöht die Grenze (+3.550 € je Person ab 2 Personen), sie mindert nicht das Einkommen.
4. **Bund und NW:** Staffel nach GdB und Pflege statt eines Betrags.

BE, HB, HH, MV, ST und TH sind reine Vielfache ihrer Grundwerte. Das lohnt als Hilfsfunktion `mal(basis, faktor)` in der Konstantendatei, nicht als eigenes Feld.

### Konstantenvorschlag (Auszug, Cent)

```ts
BW: [{ name: 'Einkommensgrenze', p1Cent: 6035000, p2Cent: 6035000, jeWeitereCent: 900000, jeKindCent: 0 }],
BY: [{ name: 'Allgemeiner WBS', p1Cent: 2830000, p2Cent: 4320000, jeWeitereCent: 1070000, jeKindCent: 320000 }],
BE: [100, 140, 160, 180, 220] × { 1200000, 1800000, 410000, 50000 },
BB: [{ name: 'Einkommensgrenze', p1Cent: 1850000, p2Cent: 2600000, jeWeitereCent: 580000, jeKindCent: 200000 }],
HB: [110, 170] × { 1200000, 1800000, 410000, 50000 },
HH: [160, 200, 240] × { 1200000, 1800000, 410000, 100000 },
HE: [{ …, p1Cent: 2014600, p2Cent: 3056500, jeWeitereCent: 694800, jeKindCent: 92400 },
     { …, p1Cent: 2417500, p2Cent: 3667800, jeWeitereCent: 833800, jeKindCent: 92400, nurBestimmteWohnungen: true }],
NI: [{ …, p1Cent: 2125000, p2Cent: 2875000, jeWeitereCent: 375000, jeKindCent: 375000 }],
NW: [100, 140] × { 2354000, 2835000, 653000, 86000 },
RP: [{ …, p1Cent: 1999891, p2Cent: 2866510, jeWeitereCent: 666631, jeKindCent: 133325 }], // + aufVolleHundertEuro
SN: [{ …, p1Cent: 2052000, p2Cent: 3078000, jeWeitereCent: 701100, jeKindCent: 85500 },
     { …, p1Cent: 2364000, p2Cent: 3546000, jeWeitereCent: 807700, jeKindCent: 98500, nurBestimmteWohnungen: true }],
TH: [100, 140] × { 1440000, 2160000, 500000, 100000 }, // sicherBisStufe 0
ST: [100, 150] × { 1200000, 1800000, 410000, 50000 },  // sicherBisStufe 0
MV: [140] × { 1200000, 1800000, 410000, 50000 },       // darüber 'vielleicht', nie 'nein'
SL: null,
```

`[…] × {…}` steht für Prozent mal Grundwerte, nicht für gültigen TypeScript-Code.

---

## Eingaben

| Eingabe | Vorhanden? | Nötig für |
|---|---|---|
| Bundesland | ja, `wohnsituation.bundesland` | alles |
| Bruttolohn, Rente, Gewinn, Unterhalt erhalten, Unterhalt gezahlt | ja | alle |
| **Sonderzahlungen im Jahr** | **nein** | alle Länder; ein 13. Gehalt kippt knappe Fälle |
| **GdB** (Zahl) und **Pflegegrad** | nein, nur `hasDisability`, und der Wizard sendet immer false | fast alle; NW und Bund brauchen die genaue Stufe |
| **verheiratet/verpartnert und Datum** | nein | BY (7 Jahre), Bund (5 Jahre, unter 40), NW (nur verheiratet) |
| Kinderbetreuungskosten | nein | nur NW |
| Schwangerschaft | nur in den Grundsicherungs-Antworten (`werdendeMutterIds`) | Kind zählt schon mit (BB, BY, HE, NW, Bund) |
| Bezogene Leistungen (SGB II, SGB XII, Wohngeld) | [?] je nach Kernmodell | RP, BE, HB, SN, MV, ST, BY, BW |
| Auswärtige Ausbildung eines Haushaltsmitglieds | nein | Unterhaltsabzug, selten; kann entfallen |
| `gemeindeOderBezirk` (Spec) | — | entbehrlich |

**Lässt sich das Land aus dem AGS ableiten?** Ja, die ersten zwei Stellen sind das Land (01 SH, 02 HH, 03 NI, 04 HB, 05 NW, 06 HE, 07 RP, 08 BW, 09 BY, 10 SL, 11 BE, 12 BB, 13 MV, 14 SN, 15 ST, 16 TH). In `data/artefakte/plz-ags.json` liegen aber 15 von 8.159 PLZ in mehr als einem Land (z. B. 14715, 19273, 21039, 22113). Der AGS wird zudem nur bei mehrdeutiger Mietstufe erfragt. Deshalb bleibt `bundesland` das maßgebliche Feld; der AGS taugt als Gegenprobe.

Wichtig: Maßgeblich ist das Land, in dem die Person **sucht**. Der Checker kennt nur den Wohnort.

Mindestumfang: Sonderzahlungen, GdB, Pflegegrad, Ehedatum. Ohne sie ist kein belastbares „nein“ nahe der Grenze möglich.

---

## Testvektoren

Alle von Hand gerechnet, Werte 2026, AN-Pauschbetrag 1.230 €. „3 Arten“ = Steuer, KV/PV, RV.

### TV 1: Berlin, alleinstehend, angestellt, 2.400 € Brutto

| Schritt | Betrag |
|---|---|
| Jahresbrutto 2.400 × 12 | 28.800,00 |
| − Werbungskosten | 27.570,00 |
| × 0,70 | **19.299,00** |
| WBS 140 / 160 / 180 | 16.800 / 19.200 / 21.600 |

Ergebnis: `ja`, **WBS 180** (niedrigste eingehaltene Stufe; 220 auch offen). Der alte Rechenweg ergibt 28.800 × 0,7 − 1.230 = 18.930 und damit fälschlich WBS 160.

### TV 2: Nordrhein-Westfalen, Ehepaar, 2 Kinder, 5.000 € und 1.500 € Brutto

| Schritt | Betrag |
|---|---|
| A: (60.000 − 1.230) × 0,64 | 37.612,80 |
| B: (18.000 − 1.230) × 0,64 | 10.732,80 |
| Summe | 48.345,60 |
| − Freibetrag Ehepaar 4.000 | **44.345,60** |
| Gruppe A: 28.350 + 2 × 6.530 + 2 × 860 | 43.130,00 |
| Gruppe B: × 1,4 | 60.382,00 |

Ergebnis: Gruppe A überschritten, **Gruppe B** eingehalten → `vielleicht` („nur bestimmte Wohnungen“). Elterngeld oder Kindergeld ändern nichts.

### TV 3: Hessen, alleinerziehend, erwerbstätig, Kind 8 Jahre, 4.200 € Brutto, UVG 299 €/Monat

| Schritt | Betrag |
|---|---|
| Lohn: (50.400 − 1.230) × 0,70 | 34.419,00 |
| UVG: 3.588 − 200 (keine Abzugsarten beim Kind) | 3.388,00 |
| Summe | 37.807,00 |
| − 4.000 (Haushalt mit Kind) − 1.000 (Kind unter 12) | **32.807,00** |
| Grenze: 30.565 + 924 | 31.489,00 |
| mittlere Einkommen: 36.678 + 924 | 37.602,00 |

Ergebnis: Regelgrenze überschritten, zweite Stufe eingehalten → `vielleicht`. Variante 3.100 € Brutto: 25.179 + 3.388 − 5.000 = 23.567,00 → `ja`.

### TV 4: Sachsen, Rentner, alleinstehend, 1.900 € Bruttorente

| Schritt | Betrag |
|---|---|
| 22.800 − 102 | 22.698,00 |
| nur KV/PV: × 0,90 | **20.428,20** |
| 1. Grenze | 20.520,00 |

Ergebnis: `ja`. Zahlt die Person Einkommensteuer, gilt × 0,80 = 18.158,40. Mit den pauschalen 30 % der Spec (22.800 × 0,70 = 15.960) wäre das Einkommen um 4.468,20 € zu niedrig.

### TV 5: Hamburg, dritte Person Kind oder Erwachsener, ein Verdiener 4.400 € Brutto

| Schritt | Betrag |
|---|---|
| (52.800 − 1.230) × 0,70 | **36.099,00** |
| 2 Erw. + 1 Kind: 28.800 + 6.560 + 1.600 | 36.960,00 |
| 3 Erw.: 28.800 + 6.560 | 35.360,00 |
| 3 Erw., 2. Förderweg: 36.000 + 8.200 | 44.200,00 |

Ergebnis: mit Kind `ja`, 1. Förderweg. Bei drei Erwachsenen `ja`, 2. Förderweg. Die Spec-Grenze (28.800 + 8.100 = 36.900) gäbe in beiden Fällen den 1. Förderweg.

### TV 6: Bayern, Ehepaar, seit 2022 verheiratet, 3.400 € und 2.000 € Brutto

| Schritt | Betrag |
|---|---|
| (40.800 − 1.230) × 0,70 | 27.699,00 |
| (24.000 − 1.230) × 0,70 | 15.939,00 |
| Summe | 43.638,00 |
| − 5.000 (Ehe, 7 Kalenderjahre) | **38.638,00** |
| Art. 11 BayWoFG, 2 P. | 43.200,00 |

Ergebnis: `ja`. **Ohne** Ehedatum liegt der Haushalt mit 43.638 € über der Grenze. Solange das Datum fehlt, muss das Ergebnis `vielleicht` lauten.

### TV 7: Baden-Württemberg, Paar, 3.000 € und 2.400 € Brutto

| Schritt | Betrag |
|---|---|
| 36.000 − 1.230 | 34.770,00 |
| 28.800 − 1.230 | 27.570,00 |
| Summe, kein Pauschalabzug | **62.340,00** |
| Grenze 2 P. | 60.350,00 |
| mit 1 schwerbehinderten Person: 71.000 × 0,90 | 63.900,00 |

Ergebnis: `nein`; mit anerkannter Schwerbehinderung und besonderem Wohnbedarf `ja`. Alleinstehend mit 5.000 € (58.770 €): `ja`.

### TV 8: Rheinland-Pfalz, Rundung; 2 Erwachsene + 1 Kind, ein Verdiener 4.470 € Brutto

| Schritt | Betrag |
|---|---|
| (53.640 − 1.230) × 0,70 | **36.687,00** |
| 28.665,10 + 6.666,31 + 1.333,25 | 36.664,66 |
| aufgerundet auf volle 100 € | 36.700,00 |

Ergebnis: `ja`, nur wegen der Aufrundung. Variante: Beziehen alle Wohngeld, gilt die Grenze als erfüllt, ohne Rechnung.

### TV 9: Bremen, Rechtsänderung; alleinstehend, 2.450 € Brutto

| Schritt | Betrag |
|---|---|
| (29.400 − 1.230) × 0,70 | **19.719,00** |
| bis 13.10.2026: 12.000 × 1,6 | 19.200,00 |
| ab 14.10.2026: 12.000 × 1,7 | 20.400,00 |

Ergebnis: bis 13.10.2026 `nein`, seit 14.10.2026 `ja`, aber nur für Neubau- und Modernisierungswohnungen (über 13.200 €).

### TV 10: Schleswig-Holstein, Paar, 2 Kinder, ein Verdiener 5.700 € Brutto

| Schritt | Betrag |
|---|---|
| (68.400 − 1.230) × 0,70 | 47.019,00 |
| − 2 × 1.000 (Kinder) | **45.019,00** |
| Basisgrenze 2 + 2 | 45.500,00 |

Ergebnis: `ja`. Die amtliche Bruttospalte nennt 68.230 € und läge damit knapp darunter; sie ist nur ein Orientierungswert (F2).

### TV 11: Mecklenburg-Vorpommern, alleinstehend, Grenzbereich

| Brutto | bereinigt | Ergebnis |
|---|---|---|
| 2.100 € | (25.200 − 1.230) × 0,7 = 16.779,00 | `ja` (≤ 16.800, alter Wert) |
| 2.200 € | (26.400 − 1.230) × 0,7 = 17.619,00 | `vielleicht`, neue Verordnung ungelesen |

---

## Offene Punkte

| Nr. | Frage | Was sie klärt |
|---|---|---|
| 1 | **MV:** Beträge und Datum der neuen EinkGrenzVO (Pressemitteilung vom 3.7.2026, „ab Dienstag“, also vermutlich 7.7.2026) | GVOBl. M-V Juli 2026 oder Landesportal im Browser |
| 2 | **SL:** § 9 WoFG SL (Kinderbetrag) und Einkommensregeln | Amtsbl. I 2024 S. 548 und geltende Beträge 2026 |
| 3 | **TH:** §§ 10-13 und 19 ThürWoFG, Freibeträge; gilt +40 % für jeden WBS? | Landesportal oder Anfrage Wohnungsamt (Jena nennt laut Suchauszug 20.160 € für 1 P.) |
| 4 | **ST:** Gilt +50 % für den allgemeinen WBS oder nur für bestimmte Wohnungen? Ist die VO noch in Kraft? Lexaris zeigt ein zweites Datum 23.12.2025 ohne Erklärung | GVBl. LSA ab 2025, Wohnungsämter Magdeburg und Halle |
| 5 | **SH:** Grund der Tabelle ab 6.1.2026 und Werte ab 1.1.2027 | Amtsblatt SH, Transparenzportal Anfang Januar |
| 6 | **BW:** Neuer Erlass Ende 2026? Höhe des Entlastungsbetrags, aktueller Wortlaut § 12 LWoFG | MLW-Seite, Landesportal |
| 7 | **HH:** Norm und Datum der +60 %-Verordnung, aktueller Stand §§ 8, 12 HmbWoFG | Landesportal Hamburg |
| 8 | **NI, RP:** aktueller Gesetzestext gegen den Spiegel lesen (RP: Pflegestufe oder Pflegegrad, Wortlaut § 14 Abs. 4 nach der Grundsicherungsreform) | voris.niedersachsen.de, Landesportal RP |
| 9 | **HB:** Text der Grundverordnung 2009; gilt die Grenze +10 % für den uneingeschränkten WBS unverändert? | transparenz.bremen.de, aktuelle Erläuterungen |
| 10 | **BY:** Quelle der Spec-Werte 7.850/2.250 (vermutlich Förderbestimmungen) | Wohnraumförderungsbestimmungen |
| 11 | **BE:** Fundstelle der 4. ÄndV | GVBl. Berlin ab Oktober 2026 |
| 12 | Wohnungsgrößen BB, BY, RP, SL, SH, ST; WBS-Norm NW | Verwaltungsvorschriften der Länder |
| 13 | Kommunale Abweichungen (BW, Halle, Magdeburg, München) | Liste pflegen oder allgemeiner Hinweis |
| 14 | Produktentscheidung: Wohnort oder Suchort? Zählen errechnete Leistungen? | Entscheidung im Projekt |
