# Modul-Spec: BAföG (Bundesausbildungsförderungsgesetz)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **detailliert** · Berechnungsart: `bedarfsdeckung`, personenbezogen · Code-Key `bafoeg`
Quellen, Werte mit Fundstellen und Testfälle: [bafoeg-recherche-2026-12.md](bafoeg-recherche-2026-12.md) (Stand 15.12.2026)
Code: `packages/eligibility/src/rules/bafoeg.rules.ts`, `packages/shared/src/bafoeg.ts`, `apps/web/src/schemas/bafoeg-fragen.ts`

**Stand: Stufe 2.** Das Modul rechnet BAföG selbst; die anderen Leistungen kennen das Ergebnis (Abschnitt 5).

## 1. Anspruchsvoraussetzungen

1. **Ausbildungsstätte** (§ 2): Hochschulen, Akademien, höhere Fachschulen, Fachschulen, zweiter Bildungsweg, Berufsfachschulen mit mindestens zweijährigem Bildungsgang und Berufsabschluss. Allgemeinbildende Schulen ab Klasse 10, Fachoberschulen und Berufsfachschulen ohne Abschluss nur, wenn die Person nicht bei den Eltern wohnt **und** der Weg zu weit ist, sie verheiratet ist oder war oder mit einem eigenen Kind lebt (§ 2 Abs. 1a).
2. **Vollzeit** (§ 2 Abs. 5). Eine betriebliche Ausbildung ist nie BAföG, sondern Berufsausbildungsbeihilfe (§ 56 SGB III).
3. **Alter** (§ 10 Abs. 3): bei Beginn unter 45, mit Ausnahmen.
4. **Staatsangehörigkeit** (§ 8).
5. **Erste Ausbildung, kein später Fachwechsel, Förderungshöchstdauer** (§§ 7, 15, 15a). Die Höchstdauer gilt nur an Hochschulen und Akademien. Danach geht es aus bestimmten Gründen weiter, für ein Flexibilitätssemester ohne Grund.

Vermögen schließt nie aus, es wird angerechnet (§§ 29, 30).

## 2. Eingaben

Eigener Wizard-Schritt, nur wenn BAföG ausgewählt ist. Die Antworten liegen in `systemSpecificAnswers.bafoeg` und werden an der API-Grenze mit `BafoegAntwortenSchema` geprüft (Euro → Cent). Nichts wird gespeichert oder protokolliert.

| Frage | Wann |
| --- | --- |
| Für wen? | mehrere Personen ab 15 in Ausbildung |
| Schulart | immer; bei Teilzeit und Betrieb endet der Schritt hier |
| Wohnen: eigene / bei den Eltern / Eigentum der Eltern | nicht bei einem Kind im Haushalt, das wohnt bei den Eltern |
| Beginn der Ausbildung | immer |
| Ausnahme ab 45? | 45 oder älter bei Beginn |
| Krankenversicherung, Staatsangehörigkeit | immer |
| Erstes Studium, in der Regelstudienzeit, kein später Wechsel? | Hochschule |
| Verheiratet? Einkommen im vorletzten Jahr | Partner im Haushalt |
| Schulweg zu weit oder früher verheiratet? | Schule nach § 2 Abs. 1 Nr. 1, nicht verheiratet, kein eigenes Kind |
| Vorher mehrere Jahre gearbeitet? | unter 30 bei Beginn, nicht Abendgymnasium/Kolleg |
| Situation der Eltern; je Elternteil Haupttätigkeit, Einkünfte, Steuern oder „weiß ich nicht“ | elternabhängig |
| Geschwister in förderungsfähiger Ausbildung / übrige | mindestens ein Einkommen bekannt |

Das Einkommen stammt aus dem **vorletzten Kalenderjahr** vor Beginn des Bewilligungszeitraums (§ 24 Abs. 1), `bafoegEinkommensjahr()`. Das heutige Einkommen von Eltern im selben Haushalt wird nie übernommen.

Eigenes Einkommen, Vermögen, Alter und Kinder kommen aus dem Haushalt.

## 3. Berechnung

Alle Beträge je Monat. Konstanten: `constants/2026-01.ts`, `2027-01.ts`, Block `bafoeg`.

```
B  = Bedarf § 12 oder § 13 + Versicherung § 13a (0 / 137 / 233)
K  = 160 × eigene Kinder unter 14 im Haushalt (§ 14b)

E1 = max(0, (Lohn + Sonderzahlungen/12 − 1.230/12) × (1 − 0,223) + anderes Einkommen + Unterhaltsvorschuss
            − 389 − Ehegatte (850 minus dessen Einkommen) − 770 je eigenem Kind)
V  = max(0, Vermögen − 15.000 [ab 30: 45.000] − 2.300 je Ehegatte/Kind) / 12

E  = (Einkünfte − Steuern − Sozialpauschale) / 12          (§ 21; 22,3 % max. 17.200 oder 16,5 % max. 10.200)
anrechnung(E, frei) = max(0, E − frei − 770 × n) × max(0, 0,50 − 0,05 × n)      (§ 25 Abs. 3, 4)
Ehegatte: anrechnung(E, 1.690)
Eltern:   verheiratet und zusammen: anrechnung(E1 + E2, 2.540); sonst je Elternteil anrechnung(E, 1.690)
          geteilt durch die Zahl der Kinder in förderungsfähiger Ausbildung (§ 11 Abs. 4)

Förderung = gerundet(max(0, B + K − alles)); unter 10 Euro → 0 (§ 51)
Darlehen  = nur Hochschule, Akademie, höhere Fachschule: (Förderung − K) / 2; sonst Vollzuschuss (§ 17)
```

`n` = weitere Kinder der Eltern **ohne** förderungsfähige Ausbildung. Angerechnet werden 50 % **minus** 5 % je Kind.

**Ohne Blick auf die Eltern** (§ 11 Abs. 2a, 3): Abendgymnasium oder Kolleg, 30 bei Beginn, lange genug gearbeitet, beide Eltern verstorben oder unauffindbar.

**Spanne statt Zahl**: Einkommen eines Elternteils oder Ehegatten unbekannt → 0 bis zum möglichen Höchstbetrag, `vielleicht`. Auch bei unsicherer Elternunabhängigkeit und privater Versicherung. Intern `Modulausgabe.spanne`; `betragCent` ist dann die Untergrenze.

### Status

| Fall | Status |
| --- | --- |
| Teilzeit, Betrieb, Schule nach § 2 Abs. 1 Nr. 1 bei den Eltern, ab 45 ohne Ausnahme | `nein` |
| Anrechnung weit über dem Bedarf | `nein`, mit Hinweis auf § 24 Abs. 3 und § 36 |
| 0 bis unter 10 Euro oder knapp verfehlt (50 Euro / 5 %) | `vielleicht` |
| EU-Staatsangehörigkeit; Regelstudienzeit „weiß ich nicht“ | `vielleicht` mit Betrag |
| Andere Staatsangehörigkeit, ab 45 mit möglicher Ausnahme, zweite Ausbildung/später Wechsel/über der Regelstudienzeit, § 2 Abs. 1a offen, Selbstständige, Renten der Person in Ausbildung | `nicht_pruefbar`, Höchstbedarf als Hinweis |

## 4. Report

Gesamtbetrag, darunter Zuschuss und zinsloses Darlehen (Schulen: alles Zuschuss). Rückzahlung: fünf Jahre nach Ende der Förderungshöchstdauer, mindestens 130 Euro im Monat, nach 77 Raten wird der Rest erlassen (§ 18). Geld gibt es frühestens ab dem Antragsmonat (§ 15 Abs. 1).

**Studienstarthilfe** (§§ 56 bis 56b): nur Hinweis mit Frist (Ende des Monats nach dem Beginn), Hochschule, unter 25 bei Beginn.

## 5. Andere Leistungen

- **Unterhaltsvorschuss → BAföG**: voll als Einkommen der Person in Ausbildung (§ 1 Nr. 7 BAföG-EinkommensV), ohne Sozialpauschale, mit Freibetrag. Ist nur BAföG ausgewählt, rechnet der Orchestrator den Vorschuss mit, zeigt ihn aber nicht.
- **BAföG als Einkommen**, immer ohne Kinderbetreuungszuschlag (§ 14b Abs. 2 BAföG):
  - Wohngeld: Hälfte des Zuschusses (§ 14 Abs. 2 Nr. 27 Buchst. a WoGG).
  - Neue Grundsicherung: voll, mit Darlehen (§ 11a Abs. 3 S. 2 Nr. 3 SGB II), minus 100 € (§ 11b Abs. 2b S. 4, 5). Bei weniger als 100 € Lohn bleibt der Rest der 100 € für das BAföG (eigene Auslegung).
  - Kinderzuschlag: Einkommen des Kindes (§ 6a Abs. 3 BKGG) oder des Elternteils (Abs. 5), auch beim Mindesteinkommen; jeweils mit den 100 €.
  - Grundsicherung: voll (§ 82 Abs. 1 SGB XII nimmt BAföG nicht aus). § 83 Abs. 1 (anderer Zweck) nur als Hinweis.
  - Unterhaltsvorschuss: keine Wirkung.
- **Offener Betrag**: Gerechnet wird mit dem, was mindestens sicher ist (meist 0), nachgerechnet mit dem Höchsten, siehe [orchestrator.md 6.5](../orchestrator.md).
- **Ausschluss dem Grunde nach** (auch bei 0 € BAföG): Tabelle in [orchestrator.md 5.3](../orchestrator.md#53-studium-und-ausbildung).
- **Doppelt eingegebenes BAföG** ist nicht erkennbar: Der Wizard legt jedes Einkommen auf Erwerb. Es bleibt beim Hinweis im BAföG-Schritt und im Ergebnis, wenn die Person Einkommen hat.
- **WBS**: BAföG wird dort nicht als Einkommen eingerechnet (offen).

## 6. Bewusste Vereinfachungen

- Eine Person in Ausbildung je Prüfung.
- Bewilligungszeitraum immer zwölf Monate.
- Lohnsteuer der Person in Ausbildung: nicht abgezogen, im Report genannt. Sie kann eine Absage nur in `vielleicht` ändern.
- Vergütung aus Pflichtpraktikum und dualem Studium (§ 23 Abs. 3, kein Freibetrag): nur Hinweis.
- Alle Kinder im Haushalt gelten als eigene Kinder von Antragsteller und Partner.
- Geschwisterfreibetrag bei getrennten Eltern nicht hälftig (VwV 25.3.3); Stiefelternfreibetrag und Einkommen der Geschwister fehlen. Im Report genannt.
- Auslandsstudium, Fernunterricht, Studiengebühren, Stipendien, Unterhalt vom getrennten Ehegatten: nicht gefragt.

## 7. Rechtsstand 2027

Alle Beträge gelten weiter. Zwei Vorbehalte im Set `2027-01`:

1. Freibetrag § 23 Abs. 6: noch nicht bekannt gemacht, erwartet 413 Euro (400 bei Arbeitnehmer-Pauschbetrag 1.430). Bis dahin 389.
2. 30. BAföGÄndG (BT-Drs. 21/8405): nur Entwurf. Keine Beträge im Code; der Report sagt ab Set `2027-01`, dass eine Erhöhung geplant, aber nicht beschlossen ist.
