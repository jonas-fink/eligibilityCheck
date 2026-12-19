# Spec: Folgeleistungen (Studienstarthilfe, Bildung und Teilhabe, Befreiung vom Rundfunkbeitrag)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitte 3.1 und 6.5.7 · PROJEKT.md 8, Schritt B
Art: **kein Modul, kein `SystemKey`, kein Status** — eine reine Funktion `(Ergebnisse, Haushalt, systemSpecificAnswers, Stichtag) → Hinweise[]`
Stand der Recherche: **19.12.2026**. Alle Werte unten mit Abrufdatum 19.12.2026, soweit nicht anders vermerkt.

Kennzeichnung je Aussage: **[P]** = im Wortlaut an der Primärquelle geprüft · **[A]** = amtliche Seite der zuständigen Stelle (Beitragsservice, BMFTR, BMAS, Familienportal), keine Norm · **[R]** = aus geprüften Werten selbst geschlossen · **nicht bestätigt** = ungeklärt, nicht verwenden ohne Bedingung im Text.

## 0. Kurzfassung

1. **Studienstarthilfe** 1.000 € einmalig [P]. Hängt am **Bezug im Monat vor Studienbeginn**, nicht am BAföG-Ergebnis: Staatsangehörigkeit und Elterneinkommen spielen keine Rolle (§ 56 Abs. 2 BAföG). Frist: Ende des Monats nach dem Beginnmonat [P].
2. **Bildung und Teilhabe** hat drei Rechtswege mit verschiedenen Antragsregeln: SGB II (mit dem Hauptantrag, nur Lernförderung gesondert), SGB XII (dto.), BKGG bei Kinderzuschlag oder Wohngeld (**immer eigener Antrag** bei der von Land bestimmten Stelle, Verjährung zwölf Monate). Schulbedarf 2026: 130 € / 65 € [P]. 2027: keine Fortschreibung, **65 € (Feb. 2027) und 130 € (Aug. 2027) nur unter dem Vorbehalt des Haushaltsbegleitgesetzes 2027** [R].
3. **Rundfunkbeitrag**: § 4 RBStV seit 2016 unverändert [P]. **Wohngeld und Kinderzuschlag befreien nicht** [P, A]. BAföG und BAB nur bei Wohnen außerhalb des Elternhauses [P]. Der Wortlaut nennt noch „Sozialgeld oder Arbeitslosengeld II“; der Beitragsservice wendet ihn auf das Grundsicherungsgeld an (Befreiungsgrund 403 c) [A]. Rückwirkung höchstens drei Jahre vor dem Antragsmonat [P].
4. Abweichungen von SPEC.md 3.1: keine inhaltlichen Fehler. Präzisierungen in Abschnitt 6.

## 1. Geprüfte Quellen

| Kürzel | Quelle | Stand |
| --- | --- | --- |
| BAföG | https://www.gesetze-im-internet.de/baf_g/__56.html, `__56a.html`, `__56b.html`, `__2.html` | zuletzt geändert durch Art. 11 Abs. 1 G v. 16.4.2026, BGBl. 2026 I Nr. 107 |
| SGB II | https://www.gesetze-im-internet.de/sgb_2/__28.html, `__29.html`, `__37.html` | zuletzt geändert durch Art. 1a G v. 16.4.2026, BGBl. 2026 I Nr. 107 (Neue Grundsicherung). Die Reform hat die Nummern §§ 28, 29, 37 nicht verschoben |
| SGB XII | https://www.gesetze-im-internet.de/sgb_12/__34.html, `__34a.html`, `__34b.html`, `__34c.html`, Anlage zu § 34: `anlage_1.html` | zuletzt geändert durch Art. 10f G v. 14.12.2026, BGBl. 2026 I Nr. 383 |
| BKGG | https://www.gesetze-im-internet.de/bkgg_1996/__6b.html, `__7.html`, `__9.html`, `__13.html` | zuletzt geändert durch Art. 10 G v. 16.4.2026, BGBl. 2026 I Nr. 107 |
| HBG 2027 | Haushaltsbegleitgesetz 2027, Gesetzesbeschluss BR-Drs. 688/26 (https://dserver.bundestag.de/brd/2026/0688-26.pdf), Art. 10 Nr. 4–6, Art. 18 Abs. 2 Nr. 2. Bundesrat 18.12.2026: kein Antrag nach Art. 77 Abs. 2 GG, BR-Drs. 688/26 (Beschluss) (https://dserver.bundestag.de/brd/2026/0688-26B.pdf) | **zustande gekommen, noch nicht verkündet** |
| RBStV | Rundfunkbeitragsstaatsvertrag, § 4. Brandenburg: https://bravors.brandenburg.de/vertraege/rbstv · Sachsen: https://revosax.sachsen.de/vorschrift/12156 („Fassung gültig ab 7. November 2020“; § 4 zuletzt geändert durch Art. 4 des 19. RÄStV v. 7.12.2015) | beide Portale wortgleich [P] |
| BS-Sozial | Beitragsservice, „Empfänger von Sozialleistungen“: https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/empfaenger-von-sozialleistungen | [A], ohne Stand-Datum |
| BS-Studis | https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/informationen-fuer-studierende | [A] |
| BS-Behinderung | https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/menschen-mit-behinderung | [A] |
| BS-Antrag | https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen | [A], erreichbar (HTTP 200) |
| SSH-Info | bafög.de (BMFTR), „Voraussetzungen“ und „Studienstarthilfe beantragen“: https://www.xn--bafg-7qa.de/bafoeg/de/studienstarthilfe/voraussetzungen-fuer-die-studienstarthilfe/voraussetzungen-fuer-die-studienstarthilfe_node.html, `…/studienstarthilfe-beantragen/studienstarthilfe-beantragen_node.html` | [A], „Stand: Dezember 2026“ |
| SSH-Antrag | https://bafoeg-digital.de/studienstarthilfe | [A], erreichbar (HTTP 200) |
| FamPortal | https://familienportal.de/familienportal/familienleistungen/bildung-und-teilhabe | [A], ohne Stand-Datum |
| BMAS-BuT | https://www.bmas.de/DE/Arbeit/Grundsicherung-Buergergeld/Bildungspaket/Leistungen/leistungen-bildungspaket_art.html (Seitendatum 01.01.2024, Beträge nur bis 2025) · Anlaufstellen: https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Bildungspaket/Anlaufstellen/anlaufstellen.html | [A], teils veraltet |

`bafög.de` mit Umlaut: im Code die Punycode-Form `xn--bafg-7qa.de` verwenden (SPEC 6.5.6: nur `https`, amtliche Quelle).

---

## 2. Studienstarthilfe (§§ 56–56b BAföG)

### 2.1 Recht

- **Wer** (§ 56 Abs. 1 S. 1) [P]: Auszubildende, *„die sich erstmalig an einer Ausbildungsstätte nach § 2 Absatz 1 Satz 1 Nummer 6 oder an einer nichtstaatlichen Hochschule oder Akademie nach § 2 Absatz 2 immatrikulieren und das 25. Lebensjahr bei Beginn des Ausbildungsabschnitts, für den sie die Leistung beantragen, noch nicht vollendet haben“*. § 2 Abs. 1 S. 1 Nr. 6 = *„Hochschulen sowie … Akademien, die Abschlüsse verleihen, die nach Landesrecht Hochschulabschlüssen gleichgestellt sind“*. Höhere Fachschulen (Nr. 5) sind **nicht** erfasst; im Ausland nach § 5 Abs. 2 ebenfalls *„mit Ausnahme der Höheren Fachschulen“*.
- **Vollzeit**: *„§ 2 Absatz 5 Satz 1 bleibt unberührt“* [P].
- **Bezug im Monat vor dem Ausbildungsbeginn** einer dieser Leistungen [P]:
  1. Leistungen nach dem SGB II (heute Grundsicherungsgeld),
  2. Hilfe zum Lebensunterhalt, SGB XII 3. Kapitel,
  3. Grundsicherung im Alter und bei Erwerbsminderung, SGB XII 4. Kapitel,
  4. Leistungen zum Lebensunterhalt nach § 93 SGB XIV,
  5. ergänzende Hilfe zum Lebensunterhalt nach § 145 Abs. 1 SGB XIV i.V.m. § 27a BVG a.F.,
  6. Leistungen nach dem AsylbLG,
  7. *„selbst oder ihre Eltern für sie Kinderzuschlag“*,
  8. *„selbst oder als Haushaltsmitglied Wohngeld“*.

  Außerdem (S. 4): Leistung der Kinder- und Jugendhilfe nach § 91 Abs. 1 SGB VIII ohne Kostenbeitrag der Eltern. Von unseren Systemen zählen also `buergergeld`, `grundsicherung`, `kinderzuschlag` (nur für diese Person), `wohngeld` (jedes Haushaltsmitglied). **Nicht**: BAföG selbst, Elterngeld, Unterhaltsvorschuss, WBS.
- **Keine Prüfung** von § 2 Abs. 6 Nr. 1, 2, § 8 (Staatsangehörigkeit) und § 11 Abs. 2 (Einkommen und Vermögen) (§ 56 Abs. 2) [P]. Der Status des BAföG-Moduls ist deshalb **kein** Auslöser.
- **Betrag**: *„einmalig als Zuschuss zum Beginn der Ausbildung in Höhe von 1 000 Euro“* (§ 56a Abs. 1) [P]. Gilt 2026 und 2027 (keine Befristung; der Entwurf des 30. BAföGÄndG ändert ihn laut [bafoeg-recherche-2026-12.md](bafoeg-recherche-2026-12.md) nicht).
- **Kein Einkommen** bei einkommensabhängigen Sozialleistungen (§ 56b Abs. 1) [P].
- **Frist** (§ 56 Abs. 3 S. 1) [P]: *„bis zum Ende des Monats, der auf den Monat des Ausbildungsbeginns folgt“*. Beispiel des BMFTR: Semesterbeginn 1. Oktober → Antrag bis 30. November [A].
- **Weg** (§ 56 Abs. 3 S. 2) [P]: *„elektronisch über das Portal „BAföG Digital““*, mit BundID [A]. Wer das nicht kann, bekommt Hilfe vom Amt für Ausbildungsförderung (S. 3). Nachweise: Bezug im Vormonat und Immatrikulation (S. 4); Bescheid älter als sechs Monate → zusätzlich aktuelle Bestätigung oder Kontoauszug [A]. **Ist die Grundleistung beantragt, aber noch nicht bewilligt**, wird der Bescheid nachgereicht; der Antrag muss trotzdem fristgerecht gestellt werden [A].
- **Vorkurs** mit Immatrikulation gilt als Ausbildungsbeginn [A]. Eine frühere Einschreibung (Inland oder gleichwertige Hochschule im Ausland) schließt aus [A].
- Unabhängig vom BAföG-Antrag [A].
- **Link**: https://bafoeg-digital.de/studienstarthilfe (Antrag), Info: bafög.de (oben).

### 2.2 Was wir wissen und was nicht

| Voraussetzung | Woher | Auswertbar? |
| --- | --- | --- |
| Hochschule | `bafoeg.ausbildungsart === 'hochschule'` | ja, aber der Wert umfasst auch Höhere Fachschulen → Bedingung „an einer Hochschule“ |
| Vollzeit | `ausbildungsart !== 'teilzeit'` | ja |
| Beginn | `bafoeg.beginn` | ja, wenn beantwortet |
| unter 25 bei Beginn | `geburtsdatum` + `beginn` | ja |
| erstmalige Immatrikulation | — (`regulaer` ist etwas anderes: Master zählt dort als regulär) | **nein** → Bedingung |
| Bezug im Vormonat | unsere Ergebnisse gelten für den Stichtag, nicht für den Vormonat | **nein** → Bedingung |
| KiZ gerade für diese Person | `kinderzuschlag.teilbetraege[].personId` | ja, wenn Teilbeträge vorhanden; sonst Bedingung |

Ohne BAföG-Schritt (BAföG nicht ausgewählt) gibt es keinen Beginn und keine Ausbildungsart. Dann kein Hinweis (siehe 2.3, Variante offen).

### 2.3 Auslöser

Hinweis für Person P, wenn **alle** gelten:

1. `systemSpecificAnswers.bafoeg` für P mit `ausbildungsart === 'hochschule'` und `beginn` gesetzt.
2. Alter von P am `beginn` < 25 (`alterAmStichtag(geburtsdatum, beginn)`).
3. `stichtag <= letzterTagDesMonats(beginn + 1 Monat)` (Frist nicht abgelaufen).
4. Mindestens eines in `ja`/`vielleicht`: `buergergeld`, `grundsicherung`, `wohngeld`, oder `kinderzuschlag` mit Teilbetrag für P (fehlen Teilbeträge: ebenfalls, mit Bedingung „für dich“). `nachrangig` zählt nicht; die vorrangige Leistung trägt den Auslöser selbst.

Der BAföG-Status ist egal (auch `nein` oder `nicht_pruefbar`, § 56 Abs. 2).

**Offen (Produktentscheidung)**: Schüler·innen 17–24 mit `schulisch` in einem Haushalt mit Auslöser, ohne BAföG-Schritt („Wenn du nach der Schule ein Studium beginnst …“). Rechtlich richtig, aber spekulativ. Vorschlag: nicht in B, später prüfen.

### 2.4 Text

> **Studienstarthilfe: 1.000 € einmalig zum Studienstart.** Wenn ihr im {Vormonat des Beginns} {Neue Grundsicherung | Grundsicherung | Wohngeld | Kinderzuschlag für dich} bezogen habt und du dich zum ersten Mal an einer Hochschule einschreibst, kannst du 1.000 € Studienstarthilfe bekommen. Du musst sie nicht zurückzahlen, und sie zählt bei anderen Sozialleistungen nicht als Einkommen. **Frist: {letzter Tag des Folgemonats}.** Antrag nur online über BAföG Digital, mit BundID. Fehlt der Bescheid noch, stell den Antrag trotzdem rechtzeitig und reich ihn nach.

Liegt der Vormonat noch in der Zukunft: „Wenn im {Monat} … bewilligt ist“. Bei mehreren Auslösern den ersten in der Reihenfolge `buergergeld`, `grundsicherung`, `kinderzuschlag`, `wohngeld` nennen.

---

## 3. Bildung und Teilhabe

### 3.1 Drei Rechtswege

| Weg | Norm | Wer | Antrag | Zuständig |
| --- | --- | --- | --- | --- |
| SGB II | § 28, § 29, § 37 SGB II | Kinder, Jugendliche, junge Erwachsene in der Bedarfsgemeinschaft | mit dem Antrag auf Grundsicherungsgeld; **gesondert nur Lernförderung** (§ 37 Abs. 1 S. 2) [P]. Nicht für Zeiten vor dem Antrag (§ 37 Abs. 2 S. 1) [P] | Jobcenter nimmt an [A]; Träger der BuT-Leistungen sind die kommunalen Träger (§ 29 Abs. 1 S. 2) [P] |
| SGB XII | § 34, § 34a, § 34c SGB XII | Leistungsberechtigte nach SGB XII; auch ohne Regelsatz, wenn die Bedarfe nicht aus eigenen Mitteln gedeckt werden können (§ 34a Abs. 1 S. 2) [P] | *„auf Antrag … gesonderte Anträge sind nur für Leistungen nach § 34 Absatz 5 erforderlich“* (§ 34a Abs. 1 S. 1) [P] | Träger nach Landesrecht (§ 34c Abs. 1) [P] |
| BKGG | § 6b, § 7 Abs. 3, § 9 Abs. 3, § 13 Abs. 4 BKGG | wer Kindergeld-Anspruch für das Kind hat **und** (Nr. 1) für ein Kind Kinderzuschlag bezieht, das Kind im Haushalt, **oder** (Nr. 2) bei Wohngeld Elternteil und Kind zu berücksichtigende Haushaltsmitglieder sind [P] | *„Die Leistungen für Bildung und Teilhabe sind bei der zuständigen Stelle zu beantragen“* (§ 9 Abs. 3) [P]. Ein Antrag ist also **immer** nötig, auch für den Schulbedarf [P] | Länder führen § 6b als eigene Angelegenheit aus (§ 7 Abs. 3); Landesregierungen bestimmen die Behörde (§ 13 Abs. 4) [P]. In der Regel Kreis oder kreisfreie Stadt [A, BMAS-BuT] — **nicht** Familienkasse und nicht Jobcenter |

**§ 6b Abs. 1 BKGG, Wortlaut** [P]: *„Personen erhalten Leistungen für Bildung und Teilhabe für ein Kind, wenn sie für dieses Kind nach diesem Gesetz oder nach dem X. Abschnitt des Einkommensteuergesetzes Anspruch auf Kindergeld oder Anspruch auf andere Leistungen im Sinne von § 4 haben und wenn 1. das Kind mit ihnen in einem Haushalt lebt und sie für ein Kind Kinderzuschlag nach § 6a beziehen oder 2. im Falle der Bewilligung von Wohngeld sie und das Kind, für das sie Kindergeld beziehen, zu berücksichtigende Haushaltsmitglieder sind.“*

- Nr. 1 und Nr. 2 sind **gleichrangige Alternativen**. Es gibt **keine** Regel „Wohngeld nur, wenn kein Kinderzuschlag“ [P].
- Bei Nr. 1 genügt KiZ **für ein** Kind; BuT gibt es dann für jedes Kind im Haushalt mit Kindergeldanspruch [P, Wortlaut].
- Satz 2: Ist nur das Kind (nicht der Elternteil) Wohngeld-Haushaltsmitglied und bezieht der Elternteil SGB II oder XII, gilt Satz 1 entsprechend [P]. Sonderfall, nicht abbilden.
- **§ 6b Abs. 2a, Wortlaut** [P]: *„Ansprüche auf Leistungen für Bildung und Teilhabe verjähren in zwölf Monaten nach Ablauf des Kalendermonats, in dem sie entstanden sind.“* Gilt **nur** für den BKGG-Weg. Beispiel [R]: Schulbedarf für das im August 2026 beginnende Halbjahr → bis 31.08.2027.
- § 6b Abs. 2 S. 1, 2 [P]: Die Leistungen *„entsprechen“* § 28 Abs. 2 bis 7 SGB II; *„§ 28 Absatz 1 Satz 2 … gilt entsprechend“* (also auch hier die Altersgrenze 25 für Bildung).

### 3.2 Leistungen

| Leistung | Norm SGB II / SGB XII | Wer | Betrag | Status |
| --- | --- | --- | --- | --- |
| Schulausflüge, mehrtägige Klassenfahrten | § 28 Abs. 2 / § 34 Abs. 2 | Schüler·innen; Kita- und Tagespflegekinder entsprechend | tatsächliche Kosten | [P] |
| Persönlicher Schulbedarf | § 28 Abs. 3 / § 34 Abs. 3, 3a, Anlage | Schüler·innen | Tabelle 3.3 | [P] |
| Schülerbeförderung | § 28 Abs. 4 / § 34 Abs. 4 | Schüler·innen, die auf Beförderung zur nächstgelegenen Schule des Bildungsgangs angewiesen sind (Profilschulen zählen) | tatsächliche Kosten, soweit nicht Dritte zahlen | [P] |
| Lernförderung | § 28 Abs. 5 / § 34 Abs. 5 | Schüler·innen; geeignet und zusätzlich erforderlich; *„Auf eine bestehende Versetzungsgefährdung kommt es dabei nicht an.“* | tatsächliche Kosten, **gesonderter Antrag** | [P] |
| Gemeinschaftliches Mittagessen | § 28 Abs. 6 / § 34 Abs. 6 | Schüler·innen (in schulischer Verantwortung oder per Kooperationsvertrag) und Kita-/Tagespflegekinder | *„die entstehenden Aufwendungen“* (kein Eigenanteil im Wortlaut) | [P] |
| Soziale und kulturelle Teilhabe | § 28 Abs. 7 / § 34 Abs. 7 | Leistungsberechtigte unter 18 mit tatsächlichen Aufwendungen (Sport, Spiel, Kultur, Geselligkeit, Musikunterricht u. ä., Freizeiten) | **15 € monatlich** pauschal, ggf. mehr im Einzelfall (S. 2) | [P]. Fester Betrag im Gesetz, keine Fortschreibung |

**Altersgrenzen**

- SGB II und BKGG: Bildung nur für Personen, *„die das 25. Lebensjahr noch nicht vollendet haben, eine allgemein- oder berufsbildende Schule besuchen und keine Ausbildungsvergütung erhalten“* (§ 28 Abs. 1 S. 2 SGB II) [P].
- SGB XII: § 34 Abs. 1 nennt **keine** Altersgrenze für Bildung, nur *„Schülerinnen und Schülern, die eine allgemein- oder berufsbildende Schule besuchen“* [P]. Für unsere Auslöser ohne Bedeutung (3.4).
- Teilhabe: unter 18 (§ 28 Abs. 7 S. 1, § 34 Abs. 7 S. 1) [P].

**Form**: Ausflüge, Lernförderung, Mittagessen, Teilhabe als Gutschein, Direktzahlung oder Geld nach Wahl des Trägers; **Schulbedarf und Schülerbeförderung immer als Geld** (§ 29 Abs. 1 S. 3 SGB II, § 34a Abs. 2 S. 3 SGB XII, für BKGG über § 6b Abs. 3) [P].

### 3.3 Schulbedarf: Beträge

Anlage zu § 34 SGB XII [P]; im SGB II über § 28 Abs. 3 (*„regelmäßig zum 1. August“* / *„zum 1. Februar“*), im BKGG über § 6b Abs. 2.

| Teilbetrag | fällig (SGB II) | Betrag | Grundlage | Status |
| --- | --- | --- | --- | --- |
| 2. Halbjahr 2025/26 | 1. Februar 2026 | **65 €** | Anlage, Zeile 2026 | [P] |
| 1. Halbjahr 2026/27 | 1. August 2026 | **130 €** | Anlage, Zeile 2026 | [P] |
| 2. Halbjahr 2026/27 | 1. Februar 2027 | **65 €** | siehe unten | [R], **Vorbehalt HBG 2027** |
| 1. Halbjahr 2027/28 | 1. August 2027 | **130 €** | siehe unten | [R], **Vorbehalt HBG 2027** |

Warum 2027 nur abgeleitet:

- **Geltendes Recht** (§ 34 Abs. 3a): Fortschreibung „kalenderjährlich“ mit dem Prozentsatz der RBSFV; die Anlage hat **keine Zeile 2027**. Eine RBSFV 2027 gibt es nicht ([buergergeld-recherche-2026-12.md](buergergeld-recherche-2026-12.md)).
- **HBG 2027, Art. 10 Nr. 4** [P, Gesetzesbeschluss]: neuer Abs. 3a, Fortschreibung *„jeweils zum 1. Juli“*; der Teilbetrag für das zweite Halbjahr ist 50 % des ersten *„desselben Schuljahres“* → Februar 2027 = 50 % von 130 € = 65 € [R].
- **HBG 2027, Art. 10 Nr. 6, § 134 Abs. 2 n.F.** [P, Gesetzesbeschluss]: *„Die nächste Fortschreibung … der Teilbeträge für die Ausstattung mit persönlichem Schulbedarf nach § 34 Absatz 3a erfolgt … zum 1. Juli 2028.“* → August 2027 bleibt 130 € [R]. Ausdrücklich steht der Betrag für 2027/28 nirgends; eine Anlagenzeile wird nicht ergänzt.
- Art. 10 tritt *„am Tag nach der Verkündung“* in Kraft (Art. 18 Abs. 2 Nr. 2) [P]. Der Bundesrat hat am 18.12.2026 keinen Vermittlungsausschuss verlangt [P]; verkündet ist es noch nicht.
- **Konsequenz für den Code**: Beträge 2027 in `2027-01` mit dem bestehenden HBG-Vorbehalt (`pruefenAb: '2027-01-08'`) verknüpfen; den Vorbehaltstext um „Schulbedarf 65/130 € bestätigt“ ergänzen.

Quereinsteiger, Unterbrechung (§ 34 Abs. 3 S. 2) nicht abbilden.

### 3.4 Auslöser

Pro Kind oder junger Person K im Haushalt:

**Rechtsweg bestimmen** (erste passende Zeile):

| Ergebnis | Weg | Stelle |
| --- | --- | --- |
| `buergergeld` in `ja`/`vielleicht` | SGB II | Jobcenter |
| `kinderzuschlag` in `ja`/`vielleicht` | BKGG Nr. 1 | Kreis oder kreisfreie Stadt (Landesrecht) |
| `wohngeld` in `ja`/`vielleicht` | BKGG Nr. 2 | dto. |
| sonst | kein Hinweis | — |

`grundsicherung` (SGB XII, 4. Kapitel) löst **nicht** aus: Kinder bekommen dort keine Grundsicherung; ihr BuT liefe über Sozialgeld oder Hilfe zum Lebensunterhalt, die wir nicht rechnen [R]. Der seltene Fall einer dauerhaft voll erwerbsgeminderten Person, die selbst zur Schule geht, wird nicht abgebildet.

**Leistungen für K** (aus den Haushaltsangaben):

| K | Hinweis |
| --- | --- |
| unter 25, `erwerbsstatusPrimaer === 'schulisch'` | Schulbedarf (nächster Teilbetrag mit Datum), Ausflüge/Klassenfahrten, Schülerbeförderung, Lernförderung, Mittagessen |
| unter 25, `ausbildung` oder `angestellt` | **kein** Bildungsteil (Ausbildungsvergütung; bei Berufsfachschule ohne Vergütung trifft das nicht zu → nicht unterscheidbar, kein Hinweis) |
| unter 18 | Teilhabe 15 € im Monat, wenn Kosten für Verein, Musikunterricht, Freizeiten entstehen |
| unter 7 und nicht `schulisch` | Bedingung: „Geht dein Kind in die Kita oder Tagespflege: Ausflüge und gemeinsames Mittagessen“ |
| ab 25, oder ab 18 und nicht `schulisch` | kein Hinweis für K |

BKGG-Weg zusätzlich: Kindergeld-Anspruch. `kindergeldWirdBezogen === false` → Bedingung „wenn für dein Kind Kindergeld zusteht“ (nicht ausschließen, das Feld fragt Bezug, nicht Anspruch). KiZ-Weg: KiZ für **ein** Kind genügt, also alle Kinder im Haushalt.

Gibt es kein K mit Hinweis → kein BuT-Block.

### 3.5 Text

> **Bildung und Teilhabe für {Name/„dein Kind“}.** Wenn {dein Kinderzuschlag | dein Wohngeld | eure Neue Grundsicherung} bewilligt ist, bekommt {K} zusätzlich: {130 € Schulbedarf zum 1. August 2027 (oder: 65 € zum 1. Februar 2027)}, Geld für Schulausflüge und Klassenfahrten, das gemeinsame Mittagessen, wenn nötig die Fahrkarte zur Schule und Nachhilfe; {15 € im Monat für Sportverein, Musikschule oder Freizeiten}.

Weg-abhängiger Zusatz:

- **SGB II**: „Das ist mit dem Antrag auf Neue Grundsicherung schon beantragt. Nur Nachhilfe (Lernförderung) musst du extra beantragen, beim Jobcenter. Für die Zeit vor dem Antrag gibt es nichts.“
- **BKGG**: „Das musst du **selbst beantragen**, nicht bei der Familienkasse, sondern bei der Stelle für Bildung und Teilhabe deiner Stadt oder deines Landkreises. Ansprüche verfallen zwölf Monate nach dem Monat, in dem sie entstanden sind — den Schulbedarf vom {Monat} also spätestens bis {Datum}.“

Link: Antragsweg aus PVOG (Leistungskennung **nicht ermittelt**, siehe 7), sonst BMAS-Anlaufstellen.

---

## 4. Befreiung vom Rundfunkbeitrag (§ 4 RBStV)

### 4.1 Recht

**§ 4 Abs. 1** [P], befreit werden *„auf Antrag folgende natürliche Personen“* (Auszug, Nummerierung nach Landesportal):

1. *„Empfänger von Hilfe zum Lebensunterhalt nach dem Dritten Kapitel des Zwölften Buches …“*
2. *„Empfänger von Grundsicherung im Alter und bei Erwerbsminderung (Viertes Kapitel des Zwölften Buches …)“*
3. *„Empfänger von Sozialgeld oder Arbeitslosengeld II einschließlich von Leistungen nach § 22 des Zweiten Buches …“*
4. *„Empfänger von Leistungen nach dem Asylbewerberleistungsgesetz“*
5. *„nicht bei den Eltern wohnende Empfänger von a) Ausbildungsförderung nach dem Bundesausbildungsförderungsgesetz, b) Berufsausbildungsbeihilfe nach den §§ 114, 115 Nr. 2 des Dritten Buches … oder nach dem Dritten Kapitel, Dritter Abschnitt, Dritter Unterabschnitt des Dritten Buches … oder c) Ausbildungsgeld nach den §§ 122 ff. des Dritten Buches …“*
6. bis 10. Sonderfürsorge (§ 27e BVG), Hilfe zur Pflege / Landespflegegeld, Pflegezulage LAG, Volljährige in stationärer Jugendhilfe (§ 45 SGB VIII), taubblinde Menschen und Blindenhilfe.

- **Neue Grundsicherung**: Der Wortlaut ist seit 2016 unverändert und nennt noch „Arbeitslosengeld II“. Weder das Bürgergeld-Gesetz noch die Reform 2026 können einen Staatsvertrag ändern; das SGB II enthält keine allgemeine Verweisungsregel (XML durchsucht) [R]. Der Beitragsservice befreit trotzdem: *„Grundsicherungsgeld (früher Bürgergeld) einschließlich Leistungen nach § 22 Sozialgesetzbuch (SGB) II“*, Befreiungsgrund *„403 c (früher 403 b)“* [A]. Für uns maßgeblich ist die Verwaltungspraxis der Anstalt, die den Bescheid erlässt.
- **Wohngeld befreit nicht** [P: nicht in Abs. 1; A: *„Empfänger von Arbeitslosengeld I, Wohngeld oder Übergangsgeld haben keinen Anspruch auf eine Befreiung.“*].
- **Kinderzuschlag befreit nicht** [P: nicht in Abs. 1]. Der Beitragsservice erwähnt ihn nicht. Ob er über den Härtefall (Abs. 6 S. 1) befreit: **nicht bestätigt**.
- **Elterngeld, Unterhaltsvorschuss, WBS**: nicht in Abs. 1 [P].
- **BAföG**: nur *„nicht bei den Eltern wohnende Empfänger“* [P]. Beitragsservice: *„Wer BAföG erhält und nicht bei seinen Eltern wohnt“* [A]. Reiner Darlehens-BAföG: nicht erwähnt, **nicht bestätigt**. Wohnung im Eigentum der Eltern (BAföG rechnet sie als „bei den Eltern“, § 13 Abs. 3a): **nicht bestätigt**, ob der Beitragsservice befreit.
- **Erstreckung** (Abs. 3) [P]: *„innerhalb der Wohnung“* auf Ehegatten, eingetragene Lebenspartner, Kinder bis 25 und auf Wohnungsinhaber, deren Einkommen und Vermögen bei der Sozialleistung berücksichtigt wurde. Beim BAföG laut Beitragsservice nur Ehe- und Lebenspartner, *„jedoch nicht für andere Mitbewohner“* [A].
- **Beginn und Dauer** (Abs. 4) [P]: nach dem Gültigkeitszeitraum des Nachweises; *„Sie beginnt mit dem Ersten des Monats, in dem der Gültigkeitszeitraum beginnt, frühestens jedoch drei Jahre vor dem Ersten des Monats, in dem die Befreiung oder Ermäßigung beantragt wird.“* Unbefristeter Nachweis → Befreiung kann auf drei Jahre befristet werden.
- **Antrag** (Abs. 7) [P]: schriftlich bei der Landesrundfunkanstalt, mit Bescheid oder Bestätigung in Kopie. Beitragsservice: *„Bitte stellen Sie keinen Antrag, wenn der erforderliche Nachweis noch nicht vorliegt.“* [A] Formular online ausfüllen, ausdrucken, unterschreiben, per Post schicken [A] (kein reiner Online-Antrag).
- **Härtefall** (Abs. 6) [P]: *„in besonderen Härtefällen auf gesonderten Antrag“*. Satz 2: *„Ein Härtefall liegt insbesondere vor, wenn eine Sozialleistung nach Absatz 1 Nr. 1 bis 10 in einem durch die zuständige Behörde erlassenen Bescheid mit der Begründung versagt wurde, dass die Einkünfte die jeweilige Bedarfsgrenze um weniger als die Höhe des Rundfunkbeitrags überschreiten.“* Dann ab dem Ersten des Monats des Ablehnungsbescheids, höchstens drei Jahre zurück, für ein Jahr.
- **Ermäßigung auf ein Drittel** (Abs. 2) [P]: blind oder wesentlich sehbehindert mit GdB ≥ 60 allein wegen der Sehbehinderung; gehörlos oder ohne ausreichende Verständigung über das Gehör; GdB ≥ 80 und ständig gehindert, an öffentlichen Veranstaltungen teilzunehmen. Nachweis: Merkzeichen RF [A]. 6,12 € statt 18,36 € [A].
- **Beitragshöhe**: 18,36 € im Monat [A, BS-Sozial und BS-Behinderung, 19.12.2026]. Für 2027 **nicht bestätigt** (Verfahren beim BVerfG; nur Sekundärquellen). Den Betrag deshalb nur im Härtefall-Satz und mit Stand nennen.
- **Link**: https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen

### 4.2 Auslöser

| Ergebnis | Haushalt | Hinweis | Wer |
| --- | --- | --- | --- |
| `buergergeld` in `ja`/`vielleicht` | — | Befreiung | ganzer Haushalt (Abs. 3) |
| `grundsicherung` in `ja`/`vielleicht` | — | Befreiung | ganzer Haushalt, soweit Ehegatte/Kinder bis 25/mitberücksichtigt |
| `bafoeg` in `ja`/`vielleicht` | Person ist **nicht** `istKind` und `bafoeg.wohnen === 'eigene'` | Befreiung | Person und Ehe-/Lebenspartner |
| `bafoeg` mit `wohnen === 'eigentumDerEltern'` | — | **kein** Hinweis (nicht bestätigt, siehe 4.1) | — |
| `bafoeg` bei `istKind` oder `wohnen === 'beiEltern'` | — | kein Hinweis | — |
| nur `wohngeld`, `kinderzuschlag`, `elterngeld`, `unterhaltsvorschuss`, `wbs` | — | **kein** Hinweis | — |

`nachrangig` löst nicht aus. Mehrere Auslöser → ein Hinweis, die Leistung in der Reihenfolge der Tabelle nennen.

**Ermäßigung RF**: Der Wizard fragt keine Schwerbehinderung (`hasDisability` ist immer `false`, nur Merkzeichen G wird erfragt). Merkzeichen G ist nicht RF. → Kein Auslöser. Keine neue Frage (SPEC 6.5.7).

**BAB** (§ 4 Abs. 1 Nr. 5 Buchst. b): Auslöser `bab` mit `ja`/`vielleicht`, Person nicht `istKind`, `wohnen` = `eigene` (Eigentum der Eltern nicht bestätigt, wie BAföG); `personId` und Zusatztext wie beim BAföG (bab.md 6.4). **Ausbildungsgeld** (§ 122 SGB III): nicht abgebildet.

### 4.3 Text

> **Befreiung vom Rundfunkbeitrag.** Wenn {eure Neue Grundsicherung | deine Grundsicherung | dein BAföG} bewilligt ist, könnt ihr euch vom Rundfunkbeitrag befreien lassen — das spart 18,36 € im Monat (Stand Dezember 2026). Das passiert nicht automatisch: Formular online ausfüllen, ausdrucken, unterschreiben und mit einer Kopie des Bescheids an den Beitragsservice schicken. Warte, bis du den Bescheid hast. Die Befreiung gilt ab dem Monat, ab dem der Bescheid gilt, höchstens drei Jahre rückwirkend.

BAföG-Zusatz: „Das gilt nur, solange du nicht bei deinen Eltern wohnst. Es gilt für dich und deine Ehe- oder Lebenspartner·in, nicht für Mitbewohner·innen.“

Bei `vielleicht` aus `buergergeld` oder `grundsicherung` zusätzlich (Abs. 6 S. 2): „Lehnt das Amt ab, weil euer Einkommen nur um weniger als den Rundfunkbeitrag über dem Bedarf liegt, könnt ihr mit dem Ablehnungsbescheid eine Befreiung als Härtefall beantragen.“

Nie: „Du bist befreit“ oder „Wohngeld befreit“.

---

## 5. Konstanten (Vorschlag)

> **Umgesetzt 2026-12-19** (B2): Block `folgeleistungen` in beiden Konstanten-Sets, Feldnamen leicht abweichend verschachtelt; maßgeblich ist `packages/eligibility/src/constants/typen.ts`. Funktion `ermittleFolgeleistungen` in `packages/eligibility/src/folgeleistungen.ts`, Antwortfeld `folgeleistungen` (Schema in `packages/shared/src/folgeleistungen.ts`). Bewusst nicht abgedeckt: Schüler·innen unter 25, die selbst Antragsteller oder Partner sind (nur Kinder lösen BuT aus). Die Kita-Altersgrenze (unter 7) ist eine eigene Annahme ohne Norm.

Neuer Block `folgeleistungen` in `constants/2026-01.ts` und `2027-01.ts`:

| Feld | 2026-01 | 2027-01 | Quelle |
| --- | --- | --- | --- |
| `studienstarthilfeCent` | 100000 | 100000 | § 56a Abs. 1 BAföG [P] |
| `studienstarthilfeAltersgrenze` | 25 | 25 | § 56 Abs. 1 S. 1 BAföG [P] |
| `schulbedarf` (Liste: fällig, Cent) | 2026-02-01: 6500, 2026-08-01: 13000 | 2027-02-01: 6500, 2027-08-01: 13000 | Anlage zu § 34 SGB XII [P]; 2027 [R], HBG-Vorbehalt |
| `teilhabeMonatlichCent` | 1500 | 1500 | § 28 Abs. 7 SGB II, § 34 Abs. 7 SGB XII [P] |
| `bildungAltersgrenze` / `teilhabeAltersgrenze` | 25 / 18 | 25 / 18 | § 28 Abs. 1 S. 2, Abs. 7 SGB II [P] |
| `butVerjaehrungMonate` | 12 | 12 | § 6b Abs. 2a BKGG [P] |
| `rundfunkbeitragMonatlichCent` | 1836 | 1836 | Beitragsservice [A]; 2027 nicht bestätigt → eigener Vorbehalt, z. B. `pruefenAb: '2027-04-01'` („Urteil BVerfG / neuer Rundfunkfinanzierungsänderungsstaatsvertrag?“) |
| `rundfunkRueckwirkungJahre` | 3 | 3 | § 4 Abs. 4 S. 2 RBStV [P] |

Der bestehende Vorbehalt „Haushaltsbegleitgesetz 2027“ in `2027-01.ts` bekommt den Zusatz: „§ 34 Abs. 3a n.F. und § 134 Abs. 2 n.F.: Schulbedarf Feb. 2027 65 €, Aug. 2027 130 € bestätigt. Nein: Anlage zu § 34 SGB XII auf eine Zeile 2027 prüfen.“ Stand des Gesetzgebungsverfahrens dort aktualisieren: Bundesrat 18.12.2026 ohne Vermittlungsausschuss.

## 6. Abweichungen und Präzisierungen gegenüber SPEC.md 3.1 / 6.5.7

| Stelle | SPEC | Befund |
| --- | --- | --- |
| 3.1 Studienstarthilfe | „Bezug von u. a. SGB II, SGB XII, Kinderzuschlag oder Wohngeld im Monat vor Ausbildungsbeginn“ | richtig. Genauer: SGB XII nur 3. und 4. Kapitel; KiZ nur „selbst oder ihre Eltern für sie“; Wohngeld „selbst oder als Haushaltsmitglied“; nur Hochschulen und gleichgestellte Akademien (keine Höhere Fachschule); Vollzeit. Staatsangehörigkeit und Elterneinkommen egal |
| 3.1 Bildung und Teilhabe | „Hängt an Kinderzuschlag, Wohngeld oder Grundsicherung“ | richtig, plus Neue Grundsicherung (§ 28 SGB II, Hauptfall). Die „Grundsicherung“ des Moduls `grundsicherung` (4. Kapitel) löst für Kinder praktisch nicht aus (3.4) |
| 3.1 § 6b Abs. 2a | „Ansprüche verjähren in zwölf Monaten“ | richtig; Frist läuft ab Ablauf des Entstehungsmonats; gilt nur für den BKGG-Weg |
| 3.1 Rundfunkbeitrag | „§ 4 RBStV (Wortlaut noch zu prüfen) … auch bei BAföG und BAB, wenn man nicht bei den Eltern wohnt. Nur auf Antrag“ | bestätigt (§ 4 Abs. 1 Nr. 5, Abs. 7). Zusätzlich Ausbildungsgeld. Wohngeld und Kinderzuschlag befreien nicht. Der Wortlaut sagt noch „Arbeitslosengeld II“; der Beitragsservice wendet ihn auf das Grundsicherungsgeld an |
| bafoeg.md 4 | Studienstarthilfe: Frist Ende des Folgemonats, Hochschule, unter 25 | richtig |
| kinderzuschlag.md | „Offen für später: Hinweis auf Bildung und Teilhabe (§ 6b)“ | erledigt durch diese Spec |

## 7. Offene Punkte

1. **PVOG-Kennung** für „Leistungen für Bildung und Teilhabe“ (BKGG-Weg, kommunal): nicht ermittelt. Bis dahin Link auf BMAS-Anlaufstellen.
2. Rundfunkbeitrag 2027 (18,36 € oder mehr): **nicht bestätigt**; nur Sekundärquellen zum BVerfG-Verfahren.
3. RBStV und BAföG in der Wohnung im Eigentum der Eltern; reines Darlehens-BAföG; Kinderzuschlag als Härtefall: **nicht bestätigt**.
4. Studienstarthilfe-Hinweis für Schüler·innen ohne BAföG-Schritt (2.3): **entschieden 2026-12-19: kein Hinweis** — wir wüssten nicht, ob ein Studium geplant ist.
5. HBG 2027 verkündet? → Schulbedarf 2027 bestätigen (Vorbehalt `2027-01-08`).
6. Berufsfachschüler·innen ohne Vergütung mit Status `ausbildung` verlieren den Bildungsteil (3.4). Bewusst so; **Entschieden 2026-12-19: kein Hinweis bei `ausbildung`** — die meisten bekommen eine Vergütung; lieber ehrlich unvollständig.

---

## 8. Testvektoren

Gemeinsam: `ich` = Hauptantragsteller·in. Ergebnisse sind die Status aus der API (`eligible`); nicht genannte Systeme sind `nein`. Erwartet ist die Liste der Hinweise (Schlüssel) mit den Kernangaben. Fundstelle in den Testnamen übernehmen.

### Studienstarthilfe (§ 56 BAföG)

| # | Stichtag | Haushalt | BAföG-Antworten | Ergebnisse | Erwartet |
| --- | --- | --- | --- | --- | --- |
| S1 | 2027-02-10 | ich (1980), Kind L (2008-05-01, `studium`) | L: `hochschule`, Beginn 2027-04-01 | `kinderzuschlag` ja, Teilbetrag für L; `wohngeld` nachrangig | **studienstarthilfe** für L: 1.000 €, Bezugsmonat März 2027, Frist **31.05.2027**, Bedingung „zum ersten Mal einschreibst“ |
| S2 | 2027-02-10 | wie S1, L geboren 2002-03-01 (25 bei Beginn) | dto. | dto. | **kein** Hinweis (§ 56 Abs. 1 S. 1: 25. Lebensjahr vollendet) |
| S3 | 2026-12-19 | ich (2006-01-15, `studium`), allein | `hochschule`, Beginn 2026-10-01 | `wohngeld` ja | **kein** Hinweis (Frist 30.11.2026 abgelaufen, § 56 Abs. 3 S. 1) |
| S4 | 2026-12-19 | ich (2007-06-01, `studium`), allein | `hochschule`, Beginn 2026-11-01, Staatsangehörigkeit `andere` | `bafoeg` nicht_pruefbar; `buergergeld` ja | **studienstarthilfe**: Frist **31.12.2026**, Bezugsmonat Oktober 2026 (Vergangenheit: „bezogen habt“) — § 56 Abs. 2 (kein § 8) |
| S5 | 2027-02-10 | wie S1 | L: `berufsfachschuleMitAbschluss`, Beginn 2027-04-01 | wie S1 | **kein** Hinweis (keine Hochschule) |
| S6 | 2027-02-10 | wie S1 | wie S1 | alle vier Auslöser `nein`, `bafoeg` ja | **kein** Hinweis (BAföG ist kein Auslöser) |

### Bildung und Teilhabe (§ 28 SGB II, § 6b BKGG)

| # | Stichtag | Haushalt | Ergebnisse | Erwartet |
| --- | --- | --- | --- | --- |
| B1 | 2026-12-19 | ich, Partner, Kind A (2016-03-01, `schulisch`, Kindergeld), Kind B (2023-05-01, `sonstiges`, Kindergeld) | `kinderzuschlag` ja | **bildungUndTeilhabe**, Weg BKGG Nr. 1, Stelle Kreis/kreisfreie Stadt, eigener Antrag. A: Schulbedarf 65 € zum 01.02.2027 (Vorbehalt), Ausflüge, Mittagessen, Beförderung, Lernförderung, Teilhabe 15 €. B: Teilhabe 15 €, Kita-Bedingung. Verjährung 12 Monate |
| B2 | 2027-03-01 | ich, Kind C (2012-09-01, `schulisch`, Kindergeld) | `wohngeld` ja, `kinderzuschlag` nein | **bildungUndTeilhabe**, Weg BKGG Nr. 2. C: Schulbedarf 130 € zum 01.08.2027 (Vorbehalt), Teilhabe 15 €. Verjährung: Schulbedarf Feb. 2027 → zwölf Monate nach Ablauf Februar 2027 = **29.02.2028** (Schaltjahr) [R] |
| B3 | 2026-12-19 | ich, Partner, Kind D (2007-04-01, `schulisch`, 19 J.) | `buergergeld` ja | **bildungUndTeilhabe**, Weg SGB II, Jobcenter, „mit dem Antrag schon beantragt, Lernförderung extra“. D: Schulbedarf, **keine** Teilhabe (ab 18) |
| B4 | 2026-12-19 | ich, Kind E (2007-01-01, `ausbildung`) | `buergergeld` ja | **kein** Hinweis (Bildung: Ausbildungsvergütung; Teilhabe: ab 18) |
| B5 | 2026-12-19 | ich, Partner, Kind A wie B1 | `buergergeld` nachrangig, `kinderzuschlag` nein, `wohngeld` nein | **kein** Hinweis (`nachrangig` löst nicht aus) |
| B6 | 2026-12-19 | ich allein (1958), keine Kinder | `grundsicherung` ja | **kein** BuT-Hinweis (kein K; `grundsicherung` kein Auslöser) |

### Befreiung vom Rundfunkbeitrag (§ 4 RBStV)

| # | Haushalt | BAföG-Antworten | Ergebnisse | Erwartet |
| --- | --- | --- | --- | --- |
| R1 | ich, Partner, Kind | — | `buergergeld` ja | **rundfunkbeitrag**, Grund Neue Grundsicherung, ganzer Haushalt, Bescheid abwarten, max. 3 Jahre zurück |
| R2 | ich, Partner, Kind | — | `wohngeld` ja, `kinderzuschlag` ja | **kein** Hinweis (Wohngeld und KiZ nicht in § 4 Abs. 1) |
| R3 | ich (2003, `studium`), allein | `hochschule`, `wohnen: 'eigene'` | `bafoeg` ja | **rundfunkbeitrag**, Grund BAföG, Zusatz „nicht bei den Eltern, nicht für Mitbewohner“ |
| R4 | ich (1975), Kind F (2005, `studium`) | F: `hochschule` (Kind → bei den Eltern) | `bafoeg` ja | **kein** Hinweis (§ 4 Abs. 1 Nr. 5: wohnt bei den Eltern) |
| R5 | ich (2004, `studium`), allein | `hochschule`, `wohnen: 'eigentumDerEltern'` | `bafoeg` ja | **kein** Hinweis (nicht bestätigt, 4.2) |
| R6 | ich (1958), allein | — | `grundsicherung` vielleicht | **rundfunkbeitrag**, Grund Grundsicherung, mit Härtefall-Satz (Abs. 6 S. 2) |
| R7 | ich (1990, `angestellt`), allein, Merkzeichen G | — | alle `nein` | **kein** Hinweis (G ist nicht RF; keine Ermäßigung ableitbar) |

**Zum Prüfen jeder Ausgabe** (PROJEKT.md 8 B, „Fertig, wenn“): Kein Hinweistext enthält „du bekommst“, „du bist befreit“ oder einen Satz ohne „Wenn … bewilligt ist“ / „bezogen habt“. Ein Test durchsucht alle erzeugten Texte danach.
