# Modul-Spec: Elterngeld (BEEG)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **grob** (Formel exakt, Eingabe angenähert) · Berechnungsart: `lohnersatz`, personenbezogen · Code-Key `elterngeld`
Quellen, Werte mit Fundstellen und Testfälle: [elterngeld-recherche-2026-12.md](elterngeld-recherche-2026-12.md) (Stand 15.12.2026)
Code: `packages/eligibility/src/rules/elterngeld.rules.ts`, `packages/shared/src/elterngeld.ts`, `apps/web/src/schemas/elterngeld-fragen.ts`

**Stand: Stufe 2.** Elterngeld zählt bei allen anderen Leistungen außer dem WBS als Einkommen ([orchestrator.md](../orchestrator.md) 6.6).

## 1. Anspruchsvoraussetzungen

1. **Kind**: lebt im Haushalt und wird selbst betreut (§ 1 Abs. 1). Adoption, Pflege und Verwandte (§ 1 Abs. 3, 4) fragen wir nicht ab, der Report nennt die Annahme „eigenes Kind“.
2. **Arbeitszeit**: höchstens 32 Wochenstunden im Durchschnitt des Lebensmonats, bei Basis und Plus gleich (§ 1 Abs. 6). Ausnahmen: Berufsbildung, Kindertagespflege.
3. **Einkommensgrenze**: kein Anspruch bei **mehr als** 175.000 € zu versteuerndem Einkommen, bei zwei Eltern zusammen (§ 1 Abs. 8). Maßgeblich ist der letzte abgeschlossene Veranlagungszeitraum vor der Geburt.
4. **Aufenthalt**: EU/EWR/Schweiz oder passender Titel (§ 1 Abs. 7). Nicht nachgebaut, sondern gefragt; sonst `nicht_pruefbar`.
5. **Altersfenster**: Basiselterngeld bis zum 14. Lebensmonat, danach nur Plus ohne Lücke bis zum 32. (§ 4 Abs. 1). Bei Frühgeburt verschieben sich die Grenzen um bis zu vier Monate (§ 4 Abs. 5). Mindestens zwei Lebensmonate Bezug (§ 4 Abs. 2).
6. **Antrag**: rückwirkend nur drei **Lebensmonate** vor dem Lebensmonat des Antrags (§ 7 Abs. 1).

Maßgeblich ist das **Geburtsdatum**, nicht der Stichtag: gerechnet werden Geburten vom 01.05.2025 bis 31.10.2027. Davor gilt älteres Recht (§ 28 Abs. 1b), danach eine geplante, nicht beschlossene Reform.

## 2. Eingaben

Eigener Wizard-Schritt, nur wenn Elterngeld ausgewählt ist. Die Antworten liegen in `systemSpecificAnswers.elterngeld` und werden an der API-Grenze mit `ElterngeldAntwortenSchema` geprüft (Euro → Cent). Nichts wird gespeichert oder protokolliert. Was nicht gefragt wurde, fehlt in der Anfrage; das Modul behandelt es nie als „nein“.

Das Kind ist das jüngste im Haushalt. Ohne Kind bis zum 32. Lebensmonat und bei Geburt ab 01.11.2027 gibt es keine Fragen, nur einen Hinweis.

| Frage | Wann |
| --- | --- |
| Für wen? | zwei Erwachsene im Haushalt |
| Bekommt schon jemand Elterngeld für dieses Kind? | immer; danach Ende bei Geburt vor 01.05.2025 und bei „nein“ ab dem 19. Lebensmonat |
| Mehrlinge? | mehrere jüngste Kinder am selben Tag geboren |
| Über 175.000 €? (ja / nein / weiß nicht) | immer; bei „ja“ Ende |
| Wochenstunden im Bezug | immer |
| Berufsausbildung oder Tagespflege? | über 32 Stunden; bei „nein“ Ende |
| EU-Staatsangehörigkeit oder unbefristeter Titel? | immer; bei „nein“ Ende |
| Herkunft des Einkommens | immer; weiter nur bei „nur Lohn aus Deutschland oder keines“ |
| Andere Leistung nach der Geburt (Lohnersatz, Elterngeld für ein älteres Kind) | immer; weiter nur bei „keine“ |
| Mutterschaftsgeld? | bis zum 14. Lebensmonat |
| Netto vor der Geburt | immer; die Frage nennt den Zeitraum, die Monate zum Auslassen (§ 2b Abs. 1) und die Zahlungen, die nicht zählen (§ 2c Abs. 1) |
| Netto während des Bezugs | Stunden über 0 |
| Basis oder Plus? | nicht, wenn ab dem 15. Lebensmonat schon Elterngeld läuft (dann Plus) |

Geschwister und ihr Alter kommen aus dem Haushalt.

## 3. Berechnung

```
E        = max(0, NettoVorher − 102,50)                       // Näherung für §§ 2c–2f
satz‰    = E < 1000 ? min(1000, 670 + floor((1000 − E)/2))    // nur volle 2-Euro-Schritte
         : E > 1200 ? max(650, 670 − floor((E − 1200)/2)) : 670
ohne     = satz × min(E, 2770)
mit      = satz × (min(E, 2770) − (NettoNachher − 102,50))    // § 2 Abs. 3, nur mit Lohn im Bezug

basis(x) = clamp(x, 300, 1800) + bonus + 300 × (mehrlinge − 1)
bonus    = max(10 %, 75), wenn zwei Kinder unter 3 oder drei unter 6 (das neue zählt mit)

Basis    = basis(mit ?? ohne)
Plus     = min(basis(ohne) / 2, max(mit, 150) + max(10 %, 37,50) + 150 × (mehrlinge − 1))
           ohne Lohn im Bezug: basis(ohne) / 2
```

- Rundung kaufmännisch auf volle Cent, auch dazwischen (RL 2.0.3.3.1). Prozentsätze in ganzen Promille.
- Der Satz richtet sich nach dem Einkommen **vor** der Geburt (RL 2.2.0.2).
- Die Hälfte des Basisbetrags ohne Lohn ist bei Plus der **Deckel** (§ 4a Abs. 2), mit Zuschlägen also auch über 900 €.
- **Geschwisterbonus** (§ 2a): Eine Behinderung hebt nur die Altersgrenze auf 14 Jahre. Weitere Mehrlinge zählen nicht als Geschwister. Er endet mit dem Lebensmonat, in dem das Geschwister zu alt wird (RL 2a.3; das Gesetz sagt „Monat“). Der Report nennt den Monat und den Unterschied.
- **Mutterschaftsgeld** (§ 3 Abs. 1 Nr. 1): Gerechnet wird ein normaler Monat ab dem 3. Lebensmonat (Mehrlinge: 4.). Der Report sagt, dass es in den ersten acht (zwölf) Wochen kaum Elterngeld gibt und diese Monate verbraucht sind (§ 4 Abs. 4 S. 3).

### 3.1 Spanne

Das Amt rechnet aus dem Brutto mit Pauschalen. Unsere Näherung weicht ab (Recherche F4); das ist eine eigene Vergleichsrechnung, kein Rechtswert.

| Netto vor der Geburt | Anzeige |
| --- | --- |
| 0 | Mindestbetrag als Punktbetrag |
| unter 1.000 € | ±70 € |
| 1.000 € bis unter 2.900 € | ±30 € |
| ab 2.900 € | Höchstbetrag als Punktbetrag |

Mit Lohn im Bezug gilt die größere der beiden Abweichungen. Die Abweichung wirkt auf den Ersatzbetrag, Mindest- und Höchstbetrag gelten danach; bei Plus ohne Lohn halbiert sie sich dadurch. Gerundet wird auf 10 € nach außen, nie unter den Mindest- oder über den Höchstbetrag samt Zuschlägen. Liegen beide Enden auf derselben gesetzlichen Grenze, steht dort ein Punktbetrag.

### 3.2 Dauer

Nur als Text, nie als Zusage: ein Elternteil höchstens zwölf, mindestens zwei Monate; zusammen bis 14, wenn für zwei Monate Einkommen wegfällt (§ 4 Abs. 3). Alleinerziehend bis 14 nur unter den Bedingungen von § 4c. Basiselterngeld gleichzeitig nur in einem der ersten zwölf Lebensmonate (§ 4 Abs. 6, Geburten ab 01.04.2024; Ausnahmen unter anderem Mehrlinge, Frühgeburt, Behinderung). Plus ist davon frei. Der Partnerschaftsbonus (§ 4b: je Elternteil zwei bis vier Monate, beide 24 bis 32 Stunden) wird nicht gerechnet.

## 4. Status

| Fall | Status |
| --- | --- |
| kein Kind, oder jüngstes über dem 32. Lebensmonat | `nicht_pruefbar` mit dem, was vor der Geburt wichtig ist |
| Geburt ab 01.11.2027 | `nicht_pruefbar`, keine Zahlen aus dem Entwurf |
| ab dem 19. Lebensmonat, niemand bekommt Elterngeld | `nein`, Hinweis auf Frühgeburt |
| Geburt vor 01.05.2025 sonst | `nicht_pruefbar`, es gilt der Bescheid |
| über 175.000 €; über 32 Stunden ohne Ausnahme | `nein` |
| Titel offen, Ausland, Lohnersatz, Elterngeld für ein älteres Kind, selbstständig | `nicht_pruefbar`; „mindestens 300 Euro“ bei selbstständig, Lohnersatz und älterem Kind |
| 15. bis 18. Lebensmonat, noch kein Antrag | `vielleicht`; im 18. nur ElterngeldPlus (Abschnitt 6) |
| ab dem 15. Lebensmonat bekommt nur der andere Elternteil Elterngeld | `vielleicht`, als Plus |
| 175.000 € „weiß nicht“ | `vielleicht` mit Betrag und Hinweis auf den Steuerbescheid |
| sonst | `ja`, auch beim Mindestbetrag |

## 5. Konstanten

Block `elterngeld` in beiden Sätzen, gleich. Die 102,50 € (`pauschbetragMonatCent`) sind eine **eigene** Konstante: Maßgeblich ist der Arbeitnehmer-Pauschbetrag vom 1. Januar des Jahres vor der Geburt (§ 2c Abs. 1). Eine Erhöhung wirkt also ein Jahr später als beim allgemeinen `arbeitnehmerPauschbetragJahrCent`.

Vorbehalte in `2027-01`: 19.12.2026 (Bundesrat, erster Durchgang) und 01.07.2027 (verkündet? dann nach Geburtsdatum verzweigen).

## 6. Vereinfachungen und eigene Auslegungen

- Ein Elternteil und ein Kind je Prüfung. Ausbau: Antworten je Elternteil mit geplanten Monaten.
- Alle Kinder im Haushalt gelten als eigene; das Kernmodell kennt Stiefkinder nicht. Nach einer Behinderung fragt der Wizard nicht, der Report weist beim Geschwisterbonus darauf hin.
- **18. Lebensmonat**: Wörtlich gelesen reicht ein Antrag im 18. Lebensmonat lückenlos bis zum 15. zurück; ElterngeldPlus wäre dann noch möglich (§ 4 Abs. 1 S. 4, § 7 Abs. 1 S. 2). Die Recherche (F8) sagt „nein“; am Gesetzestext geprüft und geändert: `vielleicht`, gerechnet wird ElterngeldPlus, der Antrag muss noch in diesem Lebensmonat ankommen.
- Midijob, Steuerklassenwechsel und Sonderzahlungen im Netto können außerhalb der Spanne liegen; der Report sagt es.

## 7. Offen

- [x] Stufe 2: Einkommen bei den anderen Leistungen (§ 10 BEEG)
- [ ] BAföG: Verteilung auf den Bewilligungszeitraum (§ 22 BAföG); gerechnet ist ein Monat mit Elterngeld
- [ ] Selbstständige und Mischeinkünfte (§§ 2b Abs. 2, 3, 2d)
- [ ] Anrechnung anderer Leistungen (§ 3 Abs. 1 Nr. 4, 5)
- [ ] Partnerschaftsbonus (§ 4b) und Aufteilung zwischen den Eltern
