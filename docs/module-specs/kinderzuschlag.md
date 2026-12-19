# Modul-Spec: Kinderzuschlag (KiZ)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **detailliert** · Berechnungsart: `bedarfsdeckung`
Umsetzung: `packages/eligibility/src/rules/kinderzuschlag.rules.ts` (Modul 4)

Quellen (geprüft, Stand 15.12.2026; Einzelnachweise in [kinderzuschlag-recherche-2026-12.md](kinderzuschlag-recherche-2026-12.md)):

- § 6a BKGG in der Fassung ab 01.07.2026 (Art. 10 13. SGB-II-ÄndG, BGBl. 2026 I Nr. 107), § 11 Abs. 2 BKGG
- Durchführungsanweisung Kinderzuschlag (DA-KiZ), Familienkasse, Stand 20.02.2026
- 12. Existenzminimumbericht (BT-Drs. 19/5400), 15. (BT-Drs. 20/13550) und 16. (BT-Drs. 21/9545)
- §§ 11–11b, 21 SGB II; § 6 Abs. 1 Nr. 1 GrusiGV

Bei Widerspruch gilt die Recherche. Diese Spec ist ihr angepasst.

## 1. Anspruchsvoraussetzungen (fachlich)

1. Kindergeld wird für das Kind bezogen (DA-KiZ B.1.1: der Bezug entscheidet).
2. Kind unter 25, unverheiratet, im Haushalt (§ 6a Abs. 1 S. 1). „Unverheiratet" erfasst das Kernmodell nicht — angenommen.
3. Mindesteinkommen der Eltern (§ 6a Abs. 1 Nr. 2): **brutto, alle Einnahmen in Geld** (Erwerb, Rente, ALG I, Elterngeld, eigener Unterhalt …) außer Wohngeld, Kindergeld, KiZ; **ohne** § 11b-Abzüge; Kindesunterhalt zählt nicht. 600 € alleinerziehend, 900 € Paar. Maßgeblich ist der Durchschnitt der sechs Monate vor dem Antrag (Abs. 8 S. 1) — die Eingabe „monatliches Einkommen" ist eine Näherung.
4. Keine Hilfebedürftigkeit nach § 9 SGB II **bei Bezug von KiZ und (ggf. fiktivem) Wohngeld** (Abs. 1 Nr. 3, S. 2–3) — **oder** erweiterter Zugang nach **Abs. 1a**: es fehlen höchstens 100 €, und die Absetzbeträge aus Erwerb nach § 11b Abs. 2–3 SGB II betragen mindestens 100 €. Beides prüft der Orchestrator (Abschnitt 1, Punkt 6).
5. Vermögen: Freibetrag 40.000 € für die berechtigte Person + 15.000 € je weiteres Mitglied der Bedarfsgemeinschaft (§ 6a Abs. 3 S. 5, Abs. 5 S. 3). Übersteigendes Vermögen ist **kein hartes Ausschlusskriterium**: es mindert den KiZ nur im ersten Monat; erst wenn es **höher als** der monatliche KiZ (bei Gleichstand: erster Monat 0, danach voll — korrigiert 2026-12-15 gegen den Normtext) ist, entfällt der Anspruch (S. 6–7).
6. **Wechselwirkung mit Neuer Grundsicherung (Orchestrator)**: Das Modul rechnet den vollen Anspruch und liefert zusätzlich `erweiterterZugang` (Summe der Erwerbs-Absetzbeträge der Eltern und die beiden 100-€-Schwellen). Der Orchestrator ([orchestrator.md](../orchestrator.md) 4.1) verdrängt den KiZ nur, wenn nach KiZ + Wohngeld mehr als 100 € fehlen oder die Absetzbeträge unter 100 € liegen. Nr. 3 von Abs. 1a (niemand bezieht SGB II/XII) wird für die Vorabprüfung als erfüllt angenommen.

## 2. Inputfelder

Keine eigenen Wizard-Fragen. Alles kommt aus dem Kernmodell:

- Eltern = `istHauptantragsteller` / `istPartnerDesHauptantragstellers`; alleinerziehend = kein Partner (nicht `haushaltstyp`, der eine Großmutter als „Paar" zählt).
- Kindeseinkommen: `einkommen` und `unterhaltErhaltenCent` des Kindes. Dazu Unterhaltsvorschuss und BAföG ohne § 14b (vom Orchestrator; beim BAföG gehen 100 € ab, § 11b Abs. 2b SGB II).
- Schwangerschaft und „minderjähriges Kind außerhalb des Haushalts" werden aus den Gruppen-Antworten unter `systemSpecificAnswers.buergergeld` gelesen (`werdendeMutterIds`, `hatMinderjaehrigesKindImHaushalt`) — der Wizard fragt sie einmal für die Systemgruppe.

**Produktannahme Netto-Aufteilung** (Recherche F6, keine Normregel): Das Kernmodell kennt Netto nur als Summe. § 6a Abs. 6 braucht Erwerb und Anderes getrennt:

```
nettoAnderes = renteCent + kapitalertraegeCent + sonstigeCent (+ unterhaltErhalten)   // als ausgezahlt angenommen
nettoErwerb  = max(0, nettoMonatlichCent − (renteCent + kapitalertraegeCent + sonstigeCent))
```

Die Klammer bei `nettoErwerb` ist nötig, weil der Wizard bei Rentnern das **Brutto** auf `renteCent` legt. Folge: Bei Renten mit KV/PV-Abzug wird „Anderes" leicht überschätzt (zu Lasten des KiZ).

## 3. Berechnungslogik

Alle Beträge in Cent, ungerundet bis zum Ergebnis. Konstanten unter `konstanten.kinderzuschlag`; Regelbedarf, Mehrbedarf, § 11b und Kindergeld werden aus dem NG-Modul bzw. den gemeinsamen Konstanten wiederverwendet.

```
// 0. Personenkreis
kizKinder = Kinder < 25 mit kindergeldWirdBezogen; leer → kein Anspruch

// 1. Mindesteinkommen — Σ Eltern (brutto + eigener Unterhalt) >= 600/900 €, sonst kein Anspruch
//    Selbstständige Eltern → nicht prüfbar (wie NG)

// 2. Kindeseinkommen — § 6a Abs. 3
für jedes Kind: ek = Unterhalt + nettoAnderes + max(0, nettoErwerb − § 11b-Freibetrag)
  anrechnung = 0,45 · ek
  bedarfKind = Regelbedarf(Kind) + Warmmiete / Personen          // SGB-II-Kopfteil, nur für diese Prüfung
  anrechnung + Kindergeld >= bedarfKind
    → Kind fällt aus der KiZ-BG (DA-KiZ B.3 Abs. 2), KiZ 0,
      Kindergeldüberschuss max(0, KG − max(0, bedarfKind − anrechnung)) wird anderes Einkommen der Eltern
  sonst kizKind = max(0, Höchstbetrag − anrechnung)
gesamtKiz = Σ kizKind                                              // Abs. 4

// 3. Gesamtbedarf der Eltern — Abs. 5
G = Regelbedarf(e) (563 bzw. 2 × 506) + Mehrbedarfe § 21 (Alleinerziehende, Schwangerschaft; Deckel Abs. 8)
  + (Warmmiete − Kopfteile der Personen außerhalb der BG) × Wohnanteil(12. EMB, Haushaltstyp, Zahl der BG-Kinder)

// 4. Elterneinkommen — §§ 11–11b SGB II
je Elternteil: freibetrag = § 11b Abs. 2–3 (Obergrenze 1.500 € nur mit minderjährigem Kind)
  E += max(0, nettoErwerb − freibetrag)
  S += max(0, nettoAnderes + Unterhalt − (ohne Erwerb ? 30 € : 0))  // § 6 Abs. 1 Nr. 1 GrusiGV, je Person
  // § 11b Abs. 1 S. 1 Nr. 7 SGB II über § 6a Abs. 5 S. 1 BKGG: gezahlter Unterhalt, nur mit
  // Titel/Jugendamtsurkunde/notarieller Vereinbarung, je Elternteil zuerst vom Erwerb, der Rest
  // vom anderen Einkommen (ANNAHME, Recherche Q3c: ungeregelt; so wird der KiZ nie überschätzt).
  // Nicht beim Mindesteinkommen (Abs. 1 Nr. 2: „Beträge nach § 11b … nicht abzusetzen").
S += Kindergeldüberschuss
erwerbsAbsetzbetraege = Σ freibetrag                               // → erweiterterZugang (Abs. 1a)

// 5. Minderung — Abs. 6 (Reihenfolgeregel S. 2)
S <= G: minderung = 0,45 · max(0, E + S − G)
S >  G: minderung = (S − G) + 0,45 · E
kiz = max(0, gesamtKiz − minderung)

// 6. Rundung — § 11 Abs. 2 BKGG: unter 50 Cent ab, sonst auf; 0,01–0,49 € → 0
betrag = round(kiz / 100) · 100

// 7. Vermögen — Abs. 3 S. 5–7 (vereinfachend BG gesamt)
ueberschuss = max(0, Vermögen(Eltern + BG-Kinder) − (40.000 + 15.000 · (BG-Größe − 1)))
ueberschuss > 0 und >= betrag → betrag 0
ueberschuss > 0 und <  betrag → betrag bleibt; Hinweis „im ersten Monat um ueberschuss gemindert"

// 8. Grenzbereich (SPEC.md 6.3.1): betrag 0 und minderung − gesamtKiz < max(50 €, 5 % von G)
teilbetraege: Betrag proportional zu kizKind (Anzeige; DA-KiZ C.3.2.1.3 Abs. 6)
```

**Abschmelzung einmal auf die Summe** (Review-Befund A3) — bestätigt durch DA-KiZ C.3.2 Abs. 2.

**Nicht abgebildet** (Hinweis im Report, wo es zählt): höherer Absetzbetrag für Schüler/Azubis nach § 11b Abs. 2b SGB II (2026: 603 €) und freie Ferienjobs — der KiZ fällt eher zu niedrig aus; Kinderbetreuungskosten als Absetzbeträge; Versicherungspauschale für Kinder; Wechselmodell.

## 4. Konstanten

| Konstante                                    | 2026                                  | 2027                    | Fundstelle                                            |
| -------------------------------------------- | ------------------------------------- | ----------------------- | ----------------------------------------------------- |
| `hoechstbetragJeKindCent`                    | 29700 (272 + 25 Sofortzuschlag)       | 29700, **Vorbehalt**    | § 6a Abs. 2 BKGG; DA-KiZ C.2.1 Abs. 7; 15./16. EMB    |
| `mindesteinkommenAlleinerziehendCent`        | 60000                                 | dto.                    | § 6a Abs. 1 Nr. 2 BKGG                                |
| `mindesteinkommenPaarCent`                   | 90000                                 | dto.                    | § 6a Abs. 1 Nr. 2 BKGG                                |
| `minderungssatzKindeseinkommen`              | 0,45                                  | dto.                    | § 6a Abs. 3 S. 3 BKGG                                 |
| `minderungssatzErwerbseinkommen`             | 0,45 (anderes Einkommen 100 %, Logik) | dto.                    | § 6a Abs. 6 S. 3–4 BKGG                               |
| `vermoegensfreibetragBerechtigteCent`        | 4000000                               | dto.                    | § 6a Abs. 3 S. 5 BKGG n.F.                            |
| `vermoegensfreibetragJeWeiteresMitgliedCent` | 1500000                               | dto.                    | § 6a Abs. 3 S. 5 BKGG n.F.                            |
| `erweiterterZugang…Cent`                     | 10000 / 10000                         | dto.                    | § 6a Abs. 1a Nr. 1, 2 BKGG                            |
| `wohnanteilAlleinerziehend` / `…Paar`        | Tabelle 1–10 Kinder (s. u.)           | dto. (starrer Verweis)  | § 6a Abs. 5 S. 4 BKGG; DA-KiZ C.3.1.2; 12. EMB Üb. 4 |
| `wohnbedarf12EmbJahrCent`                    | 421200 / 618000 / 124800              | dto.                    | 12. EMB Übersicht 4 (2020), für > 10 Kinder           |
| `buergergeld.versicherungspauschaleCent`     | 3000                                  | dto.                    | § 6 Abs. 1 Nr. 1 GrusiGV                              |

Wohnanteil der Eltern (Prozent der Warmmiete): alleinerziehend 77/63/53/46/40/36/33/30/27/25, Paar 83/71/62/55/50/45/41/38/35/33 für 1 … 10 Kinder. Über 10 Kinder aus den EMB-Bedarfen abgeleitet (nicht amtlich tabelliert).

**Höchstbetrag 2027**: Sicher ist nur die Untergrenze 297 € (§ 6a Abs. 2 S. 3 + 4). Nach EMB-Rechnung 297 € bei Kindergeld 267 €, 304 € bei Kindergeld 259 €. Vorbehalt in `2027-01.ts` (`pruefenAb: 2027-01-02`). Die App unterschätzt damit höchstens.

**Selbstgenutztes Wohneigentum**: bis 30.06.2026 kein Vermögen (DA-KiZ C.3.2.2.1); ab 01.07.2026 offen (Recherche, Vorbehalte).

### 4.1 Höchsteinkommensgrenze — keine Konstante, sondern abgeleitet

Bei **reinem Erwerbseinkommen**: `grenze = G + gesamtKiz / 0,45`. Bei anderem Einkommen (100 %) liegt sie niedriger. Haushaltsindividuell; keine Tabelle.

### 4.2 Erwerbstätigenfreibeträge (§ 11b Abs. 2, 3 SGB II)

100 € Grundabsetzbetrag, 20 % (100–520 €), 30 % (520–1.000 €), 10 % (1.000–1.200 €, **mit mindestens einem minderjährigen Kind** bis 1.500 €): höchstens 348 € bzw. 378 €. Je Elternteil auf das eigene Erwerbsbrutto. Volljährige Eltern ohne Erwerbseinkommen: 30 € Versicherungspauschale (nur im KiZ-Modul; die NG-Rechnung zieht sie noch nicht ab — separat verfolgt).

## 5. Ergebnis-Report (`naechsteSchritte`)

- `beschreibung`: "Kinderzuschlag wird zusammen mit oder zusätzlich zum Kindergeld bei der Familienkasse beantragt."
- `benoetigteUnterlagen`: Kindergeldbescheid, Einkommensnachweise der Eltern, Nachweis über Unterhalt oder Unterhaltsvorschuss (falls zutreffend), Mietvertrag und Nebenkostenabrechnung.
- `zustaendigeStelle`: "Familienkasse der Bundesagentur für Arbeit".

Begründungstexte nennen zusätzlich: Bewilligung für sechs Monate nach dem Einkommen der letzten sechs Monate (§ 6a Abs. 7, 8); Unterhalt/Unterhaltsvorschuss vorrangig geltend machen (§ 6a Abs. 3 S. 4); Vermögensminderung im ersten Monat; Kind, das seinen Bedarf selbst deckt. Offen für später: Hinweis auf Bildung und Teilhabe (§ 6b) und Kita-Gebührenbefreiung.

## 6. Offene Punkte dieses Moduls

- [x] Verteilung der Abschmelzung auf mehrere Kinder — einmal auf die Summe (DA-KiZ C.3.2 Abs. 2)
- [x] **Wohnkosten-Verteilschlüssel** — geklärt: nicht Kopfzahl, sondern Prozentsatz nach dem 12. Existenzminimumbericht (§ 6a Abs. 5 S. 4 BKGG; DA-KiZ C.3.1.2 Abs. 1; alle 20 Tabellenzellen aus BT-Drs. 19/5400 Übersicht 4 nachgerechnet, Recherche F4). Der Kopfteil gilt nur in der Hilfebedürftigkeitsprüfung und bei der Frage, ob ein Kind seinen Bedarf selbst deckt.
- [x] **Mindesteinkommens-/Vermögensfreibetrags-Tabelle** — geklärt: Das Mindesteinkommen hängt nicht an der Personenzahl (600/900 €, § 6a Abs. 1 Nr. 2). Vermögen = 40.000 € + 15.000 € × (BG-Größe − 1), § 6a Abs. 3 S. 5 BKGG n.F. (Recherche F3, F7).
- [x] Höchsteinkommensgrenze — existiert nicht als Konstante (4.1)
- [x] Erwerbstätigenfreibeträge — umgesetzt (4.2)
- [x] Anrechnungssatz Kindeseinkommen — 45 % (§ 6a Abs. 3 S. 3)
- [x] **Vermögensfreibetrag** — Die frühere „Korrektur" dieser Spec (altersgestaffelte § 12-Freibeträge 5.000–20.000 €, „eine Implementierung, zwei Aufrufer") war **falsch** und ist zurückgenommen: § 6a Abs. 3 S. 5 BKGG n.F. weicht ausdrücklich von § 12 Abs. 2 S. 1 SGB II ab und hält 40.000 € + 15.000 € je weiteres BG-Mitglied (Partner und Kinder) fest; Begründung BT-Drs. 21/3541 S. 86: Rechtslage „erhalten bleibt". Beispiel Paar + 2 Kinder: 85.000 €, nicht 30.000 €.
- [x] Verhalten bei gleichzeitigem Anspruch auf Neue Grundsicherung — Vermeidungsprüfung im Orchestrator, ergänzt um § 6a Abs. 1a
- [ ] Vorbehalte (Recherche, Abschnitt „Vorbehalte"): Höchstbetrag 2027, Sofortzuschlag im HBG 2027, selbstgenutztes Wohneigentum ab 01.07.2026, Minijob-Grenze 2027 (§ 11b Abs. 2b)
- [x] **Ob ein Kind seinen Bedarf selbst deckt** — geklärt (offene-rechtsfragen-recherche-2026-12.md Q1, DA-KiZ Stand 20.02.2026 wörtlich gelesen): **45 %** des Kindeseinkommens + Kindergeld, nicht das volle Einkommen. DA-KiZ B.3 Abs. 2 S. 5–8 („Nur, wenn das Kind mit 45 Prozent seines eigenen Einkommens und dem Kindergeld seinen eigenen Bedarf voll decken kann, kann für das Kind kein Kinderzuschlag bewilligt werden"); Kindergeld-Überschuss nur dann an die Eltern: C.3.2.1.1 Abs. 3 S. 3–5 mit Beispiel 1. § 7 Abs. 3 Nr. 4 SGB II (volles Einkommen) gilt nur für die Hilfebedürftigkeitsprüfung (B.3 Abs. 2 S. 13, C.4.1 Abs. 2 S. 9) — die rechnet das NG-Modul (buergergeld.md). Das Modul war richtig; nur der Code-Kommentar wurde auf die Fundstellen umgestellt. Vorbehalt: DA-Stand vor dem 1.7.2026, § 6a Abs. 3 S. 1–3 unverändert.
- [x] **Gezahlter Unterhalt (§ 11b Abs. 1 S. 1 Nr. 7 SGB II)** — umgesetzt 2026-12-15 (Recherche Q3c), siehe Schritt 4 in Abschnitt 3.
- [ ] Orchestrator: Fehlt das Wohngeld im Lauf (keine Mietstufe), enthält das Vermeidungspaket nur den KiZ und kann ihn zu Unrecht verdrängen (Recherche F9 Punkt 3, Designfrage)
