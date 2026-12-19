# Modul-Spec: Grundsicherung im Alter und bei Erwerbsminderung (SGB XII, 4. Kapitel)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **grob** (Vorabschätzung, kein exakter Bescheid-Ersatz) · Berechnungsart: `bedarfsdeckung` · Code-Key: `grundsicherung`

> **Umgesetzt am 2026-12-15** (`packages/eligibility/src/rules/grundsicherung.rules.ts`). Rechtsquellen, Werte und Testvektoren: [grundsicherung-recherche-2026-12.md](grundsicherung-recherche-2026-12.md). Diese Spec ist gegen deren Abschnitt „Korrekturen“ berichtigt (18 Punkte). Die wichtigsten Fehler der alten Fassung: „keine Freibeträge“, Partner mit 500 € statt 10.000 € Schonvermögen, Partnereinkommen fehlte, erwachsene Kinder in Stufe 3.

## 1. Anspruchsvoraussetzungen (fachlich)

1. Gewöhnlicher Aufenthalt in Deutschland. Keine Leistung nach mehr als vier Wochen im Ausland (§ 41a), für Berechtigte nach dem AsylbLG und in den Fällen des § 23 Abs. 2, 3 SGB XII. Wird nicht abgefragt.
2. Mindestens eine Bedingung:
   - **Altersgrenze erreicht** (§ 41 Abs. 2 SGB XII): 65 bis 67 Jahre nach Jahrgang, kein Fixwert 67, siehe Abschnitt 5.
   - **Ab 18 dauerhaft voll erwerbsgemindert** (§ 41 Abs. 3): weniger als 3 Stunden am Tag, _unabhängig von der jeweiligen Arbeitsmarktlage_, Besserung unwahrscheinlich. Eine Rente ist nicht nötig, nur die Feststellung. Befristete, teilweise und reine „Arbeitsmarkt“-Erwerbsminderung zählen nicht.
   - Eingangsverfahren oder Berufsbildungsbereich einer Werkstatt, Budget für Ausbildung (§ 41 Abs. 3a): **nicht abgebildet**.
3. Bedürftigkeit nach § 43. Kein Anspruch, wer sie in den letzten zehn Jahren vorsätzlich oder grob fahrlässig herbeigeführt hat (§ 41 Abs. 4, nicht abgefragt).
4. Einkommen von Kindern oder Eltern der Person schließt nichts aus. Unterhalt kann das Amt erst ab mehr als 100.000 € Jahreseinkommen **je Person** verlangen (§ 94 Abs. 1a). Der Report sagt das ausdrücklich, weil viele aus dieser Sorge keinen Antrag stellen.
5. **Studium** (§ 22 SGB XII, seit 2026-12-15): Studiert eine Person, die einen Betrag bekäme, zeigt der Orchestrator `vielleicht` mit Erklärung, siehe [orchestrator.md 5.3](../orchestrator.md#53-studium-und-ausbildung). Anders als im SGB II gibt es keine Ausnahme für Studierende bei den Eltern. Sind die BAföG-Fragen beantwortet und ist die Ausbildung förderfähig, bekommt die Person nichts. BAföG zählt voll als Einkommen (§ 82 Abs. 1 SGB XII).

**Übergangsmonat**: In dem Monat, in dem die Altersgrenze erreicht wird, läuft die Neue Grundsicherung noch (§ 7a SGB II); dieses Modul verweist auf den Antrag für den Folgemonat. Wer schon Altersrente bezieht, ist von der Neuen Grundsicherung ausgeschlossen (§ 7 Abs. 4 SGB II) und deshalb ab dem Grenzmonat hier berechtigt (§ 44 Abs. 2 S. 1).

**Altersrente vor der Altersgrenze**: weder hier noch in der Neuen Grundsicherung ein Anspruch. Beide Module verweisen auf die Hilfe zum Lebensunterhalt.

## 2. Eingaben

Alle Angaben liegen je Person am `Haushaltsmitglied` (nicht in `systemSpecificAnswers`), weil auch die Neue Grundsicherung sie braucht:

| Feld                       | Werte                                        | Wizard                                                  |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------- |
| `erwerbsfaehigkeit`        | `ja` / `neinDauerhaft` / `neinUngeklaert`    | Schritt 1, alle ab 18 (auch erwachsene Kinder); Vorgabe „Ja“ |
| `hatMerkzeichenG`          | Boolean                                      | Schritt 1, ab 65 oder bei `neinDauerhaft`               |
| `rente.art`                | `altersrente` / `erwerbsminderung` / `andere` | Schritt 2, nur bei „In Rente“                           |
| `rente.grundrentenzeiten33` | `ja` / `nein` / `unbekannt`                 | Schritt 2, nur bei „In Rente“                           |
| `rente.zusatzrenteCent`    | Teil von `arten.renteCent`, nie höher        | Schritt 2, nur bei „In Rente“                           |

Fehlt `erwerbsfaehigkeit`, gilt „ja“. Das alte haushaltsweite `kannMindestens3StundenTaeglichArbeiten: false` gilt hier als „ungeklärt“. Fehlt `rente`, gelten die Grundrentenzeiten als unbekannt. Schwangerschaft kommt aus `werdendeMutterIds` der Neuen Grundsicherung.

## 3. Berechnungslogik (grob)

Gerechnet wird **je Person** (§ 43 Abs. 1 S. 2). Es gibt keine Bedarfsgemeinschaft.

```
freibetragRente(x) = x <= 100 ? x : min(0,5 * S1, 100 + 0,3 * (x - 100))

bedarf(p) = stufe(p)                           // S2 mit Partner in der Wohnung, sonst S1 —
                                               // auch für erwachsene Kinder bei den Eltern
          + min(stufe(p), merkzeichenG + schwanger + alleinerziehend)   // § 30 Abs. 6
          + unterkunft(p)                      // Kopfteil; bei Angehörigen 0 (§ 42a Abs. 3)

einkommen(p) = max(0, netto(p)
             - (Erwerb: 5,20 + min(30 % vom Brutto, 0,5 * S1))          // § 82 Abs. 3
             - (33 Jahre ? freibetragRente(gesetzliche Rente brutto) : 0)  // § 82a
             - freibetragRente(Zusatzrente brutto)                      // § 82 Abs. 4, 5
             - min(Kapitalerträge, 26 € / 12))                          // § 43 Abs. 2
             + erhaltener Unterhalt + Kindergeld-Überschuss

ueberschuss(partner) = max(0, einkommen(partner) - bedarf(partner))
anspruch(p) = max(0, bedarf(p) - einkommen(p) - ueberschuss(partner))
betrag      = Summe anspruch(p)                // teilbetraege = dieselben Werte
```

- **Merkzeichen G**: 17 % der eigenen Stufe, nur mit Altersgrenze oder voller Erwerbsminderung und Nachweis.
- **Alleinerziehende** (§ 30 Abs. 3): 36 %; 12 % je Kind (höchstens 60 %) nur, _wenn die Voraussetzungen der 36 % nicht vorliegen_. Im SGB II gilt der höhere Satz. Der Bedarf der Kinder gehört nicht ins 4. Kapitel, der Report weist darauf hin.
- **Keine** 30-€-Versicherungspauschale wie im SGB II.
- **Kindergeld**: bei Minderjährigen nur der Teil, den das Kind nicht braucht; für erwachsene Kinder ganz Einkommen des Elternteils (BSG B 8 SO 20/09 R), außer das Kind steckt in der Neuen Grundsicherung.
- **Unterkunft**: volle Miete, keine Angemessenheitsprüfung. Der Report nennt die örtliche Grenze und den seit 1.7.2026 geltenden Deckel auf das Anderthalbfache auch im ersten Jahr (§ 35 Abs. 1 S. 7).
- **Erwachsene bei Angehörigen**: Die Differenzmethode (§ 42a Abs. 3) braucht örtliche Werte, die fehlen. Ansatz 0, der Betrag heißt ausdrücklich **Mindestbetrag**. Deckt das Einkommen den Bedarf nur ohne Miete, ist das Ergebnis Grenzbereich.

### Gemischte Paare

Ein Partner SGB XII, der andere SGB II. Dieses Modul rechnet zuerst, die [Neue Grundsicherung](buergergeld.md) bekommt das Ergebnis ([orchestrator.md 6.4](../orchestrator.md)). Beträge hängen dadurch voneinander ab, auch wenn es kein Vorrangkonflikt ist.

Verdient der SGB-II-Partner, zählt `min(Überschuss nach SGB XII, Überschuss nach SGB II)`, abzüglich des ungedeckten Bedarfs der Kinder. **Eigene Auslegung**: BSG B 8 SO 20/09 R Rn. 24 verlangt eine Vergleichsberechnung, nennt aber keine Formel.

### Vermögen (§ 90 SGB XII, § 1 VO zu § 90 Abs. 2 Nr. 9)

**10.000 € je Erwachsenem der Einsatzgemeinschaft, der Partner zählt immer mit, + 500 € je unterhaltener Person.** Gegen gerechnet wird nur das Vermögen der Person und ihres Partners, nicht das der Kinder, Eltern oder Mitbewohner.

| Haushalt                                     | Freibetrag                            |
| -------------------------------------------- | ------------------------------------- |
| Einzelperson                                 | 10.000 €                              |
| Paar, einer oder beide leistungsberechtigt   | 20.000 €                              |
| Paar mit 2 minderjährigen Kindern            | 21.000 €                              |
| alleinerziehend mit 2 Kindern                | 11.000 €                              |
| erwachsenes Kind mit EM bei den Eltern       | 10.000 €, nur sein eigenes Vermögen   |

Geschützt und nicht anzugeben: angemessenes selbst bewohntes Haus (Nr. 8), angemessenes Auto (Nr. 10, Richtwert 7.500 €), geförderte Altersvorsorge (Nr. 2). Eine Absage wegen Vermögens sagt das dazu.

**Grenzbereich statt Absage**: Steckt der Partner in der Neuen Grundsicherung, zwischen 20.000 € und 10.000 € + seinem Freibetrag nach § 12 SGB II; bei erwachsenen Kindern zusätzlich 500 € je Kind, weil offen ist, ob sie überwiegend unterhalten werden.

### Konstanten

Im Set `grundsicherung` (2026-01 und 2027-01 gleich); Deckel als Anteil von Stufe 1. Regelbedarf (563 / 506 €, Kinder 471 (14–17) / 390 (6–13) / 357 € (0–5)), Altersstaffel und Mehrbedarfssätze stehen in den gemeinsamen Blöcken. 2027 unter dem Vorbehalt des Haushaltsbegleitgesetzes.

### Wann nicht „ja“ oder „nein“

| Fall                                                        | Ergebnis                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Erwerbsminderung befristet oder ungeklärt, unter der Grenze | `nicht_pruefbar`, Rat: trotzdem beantragen                                    |
| selbstständig (Person oder Partner)                         | `nicht_pruefbar`                                                              |
| dasselbe, aber eine andere Person hat einen Anspruch        | Betrag dieser Person; die Lücke steht zusätzlich in der Begründung            |
| Grundrentenzeiten unbekannt                                 | niedrigerer Betrag, möglicher Mehrbetrag im Text; Anspruch nur mit Freibetrag → `vielleicht` |

## 4. Ergebnis-Report (`naechsteSchritte`)

Antrag beim Sozialamt, wirkt auf den Ersten des Antragsmonats zurück (§ 44 Abs. 2). Unterlagen und Text stehen im Modul.

## 5. Regelaltersgrenze (§ 41 Abs. 2 SGB XII, gleich § 7a SGB II und § 235 SGB VI)

| Geburtsjahr | Regelaltersgrenze |     | Geburtsjahr | Regelaltersgrenze |
| ----------- | ----------------- | --- | ----------- | ----------------- |
| bis 1946    | 65 Jahre          |     | 1956        | 65 J + 10 M       |
| 1947        | 65 J + 1 M        |     | 1957        | 65 J + 11 M       |
| 1948        | 65 J + 2 M        |     | 1958        | 66 Jahre          |
| 1949        | 65 J + 3 M        |     | 1959        | 66 J + 2 M        |
| 1950        | 65 J + 4 M        |     | 1960        | 66 J + 4 M        |
| 1951        | 65 J + 5 M        |     | 1961        | 66 J + 6 M        |
| 1952        | 65 J + 6 M        |     | 1962        | 66 J + 8 M        |
| 1953        | 65 J + 7 M        |     | 1963        | 66 J + 10 M       |
| 1954        | 65 J + 8 M        |     | **ab 1964** | **67 Jahre**      |
| 1955        | 65 J + 9 M        |     |             |                   |

Ab Jahrgang 1959 steigt die Grenze in Zwei-Monats-Schritten. Geprüft wird auf den Monat genau. **Am Ersten Geborene** vollenden das Lebensjahr am Vortag (§ 187 Abs. 2 S. 2, § 188 Abs. 2 BGB): Der Grenzmonat liegt einen Monat früher, die Tabelle gilt weiter nach dem eigenen Geburtsjahr. Beispiel Jahrgang 1960: geboren bis 1.9.1960 ist die Grenze 2026 erreicht, danach bis April 2027.

## 6. Nicht abgebildet

Der Report nennt in **einer** Zeile, was den Betrag erhöhen kann: selbst gezahlte Krankenversicherung (§ 32), Warmwasser über Strom oder Boiler (§ 30 Abs. 7), Ernährung (§ 30 Abs. 5), Versicherungen und Fahrtkosten (§ 82 Abs. 2), gezahlter Unterhalt, Werkstattlohn (§ 82 Abs. 3 S. 2), Lohn neben der Rente. Dort steht auch, dass Heime und besondere Wohnformen anders gerechnet werden. Außerdem fehlen: § 82 Abs. 6 (40 %-Freibetrag), § 42b (Schulbildung, Werkstatt-Mittagessen), § 41 Abs. 3a.

- [ ] Wizard: ein Bruttobetrag je Person. Rente **und** Lohn zugleich lassen sich nicht eingeben; das Modul kann es (TV 5)
- [ ] Offene Rechtsfragen: siehe Recherche, „Nicht verifiziert / offen“ (Freibeträge beim nicht berechtigten Partner, `min()`-Regel, Vermögen gemischter Paare, Kinderzuschlag mit SGB-XII-Elternteil)
