# Modul-Spec: Wohnberechtigungsschein (WBS)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **detailliert** · Berechnungsart: `berechtigung` (kein Geldbetrag) · Code-Key: `wbs`

> **Umgesetzt am 2026-12-15** (`packages/eligibility/src/rules/wbs.rules.ts`, Werte in `constants/wbs-laender.ts`). Rechtsquellen, Werte und Testvektoren: [wbs-recherche-2026-12.md](wbs-recherche-2026-12.md). Die alte Fassung dieser Spec war in 15 Punkten falsch (Recherche, „Fehler in wbs.md“): vor allem der pauschale 30-%-Abzug, die Reihenfolge mit den Werbungskosten, die Berliner Grenzen und der Kinderbetrag als Freibetrag.

## 1. Anspruchsvoraussetzungen (fachlich)

1. Das anrechenbare Jahreseinkommen des Haushalts liegt **nicht über** der Einkommensgrenze des Landes (`<=`).
2. Maßgeblich ist das Land, in dem die Person **heute wohnt** (`wohnsituation.bundesland`). Ein WBS gilt oft nur im ausstellenden Land; das sagt der Report in einem Satz.
3. Studierende sind **nicht** ausgeschlossen (Recherche F1).
4. Nicht geprüft: Aufenthaltsdauer, Fähigkeit zur eigenen Haushaltsführung, bereits ausreichender Wohnraum, Wohngemeinschaft ohne gemeinsames Wirtschaften (dort zählt jede Person als eigener Haushalt).

## 2. Eingaben

Alles aus dem Kernmodell, dazu **ein** neues Feld am `Haushaltsmitglied`:

| Feld | Bedeutung | Wizard |
| --- | --- | --- |
| `sonderzahlungenJahrCent` | Weihnachts-, Urlaubsgeld, Bonus; brutto im Jahr, nicht im Monatsbrutto enthalten | Schritt 2, Erwachsene (auch volljährige Kinder) mit „Angestellt“ oder „In Ausbildung“; Vorgabe 0 |

Das Feld wirkt nur beim WBS. Nach GdB, Pflegegrad, Ehedatum, Kinderbetreuung und Werbungskosten fragt der Wizard **nicht**; siehe Abschnitt 3.2.

## 3. Berechnungslogik

### 3.1 Einkommen

```
je Person:
  basis = Brutto × 12 + Sonderzahlungen + erhaltener Unterhalt × 12
          − Werbungskosten-Pauschbetrag (1.230 € Lohn, 102 € Rente)
          − Pauschale auf Unterhalt (HE 200 €, NW 102 €)
  jahr  = basis × (1 − Satz × gezahlte Arten)       // Steuer, KV/PV, RV
                                                    // 10 %, NW 12 %, BW 0 %
einkommen = Σ jahr − bekannte Freibeträge − gezahlter Unterhalt
```

- Welche Arten gezahlt werden, folgt wie beim Wohngeld aus dem Erwerbsstatus: Angestellte 3, Selbstständige 2, Ausbildung 2, Rente 1, alle anderen 0. Für Minijob und Beamte ist das zu viel; der Report sagt es.
- Selbstständige: Gewinn wie beim Wohngeld. **BB**: Es zählt der Durchschnitt der letzten zwei Wirtschaftsjahre (§ 25 BbgWoFG) → `nicht_pruefbar`.
- NW: Ausbildungsvergütung eines Kindes zählt nicht.
- Kindergeld, Kinderzuschlag und Wohngeld zählen nirgends.

**Bekannte Freibeträge** (ergeben sich aus den Angaben): gezahlter Unterhalt mit den Höchstbeträgen des Landes (mit Titel voll, BW immer gedeckelt), NW 4.000 € bei zwei Personen, HE 4.000 € bei Haushalten mit Kind, SH 1.000 € je Kind, Beträge für Alleinerziehende (Bund, BB, HE, NI, BW), eigenes Einkommen eines Kindes von 16 bis 24 (Bund bis 600 €, HE bis 3.000 €).

### 3.2 Zwei Einkommen statt einem

| Größe | enthält | entscheidet |
| --- | --- | --- |
| `einkommenCent` | alle Einnahmen, nur bekannte Freibeträge | „ja“, wenn nicht über der Grenze |
| `mindestensCent` | zusätzlich alles abgezogen, was für diesen Haushalt realistisch möglich ist | „nein“, wenn auch das über der höchsten Grenze liegt |

Dazwischen: **`vielleicht`**, der Report nennt die möglichen Abzüge im Klartext. Möglich sind, je nach Land und Haushalt:

- Behinderung oder Pflege (höchster Betrag, höchstens zwei Personen), BW: +3.550 € auf die Grenze ab zwei Personen
- Ehe: BY 5.000 €, Bundesrecht 4.000 € (beide unter 40), NW 4.000 € ab drei Personen
- Kinderbetreuung (NW), bis 4.800 € je Kind unter 14
- tatsächliche Werbungskosten über dem Pauschbetrag, wenn jemand Lohn bekommt: angesetzt mit 5 % der Grenze (`schwellenwertVielleicht`, SPEC 6.3.1) — eigene Festlegung
- Steuer auf die Rente, Altersvorsorge bei Selbstständigen und Auszubildenden
- Einnahmen von Personen ohne Lohn, Gewinn und Rente (Arbeitslosengeld, Elterngeld, BAföG, Nebenjob): im „ja“ voll, im „nein“ gar nicht

**Unterhaltsvorschuss** zählt überall als Einkommen, wird aber nicht abgefragt. Könnte er bei Alleinerziehenden ein „ja“ kippen, heißt es `vielleicht`.

### 3.3 Grenze und Stufen

```
grenze = n == 1 ? p1 : p2 + jeWeitere × (n − 2)
grenze += jeKind × Kinder          // Kind nach § 32 EStG: unter 18, oder Kindergeld bis 25
RP: auf volle 100 € aufrunden
```

Genannt wird die **niedrigste** eingehaltene Stufe.

| Lage | Status |
| --- | --- |
| Regelstufe eingehalten | `ja` |
| höhere Stufe, WBS wird dafür allgemein erteilt (BE, HB, HH) | `ja` mit Stufe |
| höhere Stufe, nur bestimmte Wohnungen (BB, HE, NI, NW, RP, SH, SN) | `vielleicht` |
| über allem, aber mit möglichen Abzügen erreichbar | `vielleicht` |
| TH, ST, MV über der belegten Untergrenze | `vielleicht`, nie `nein` |
| SL | `nicht_pruefbar` |
| Stichtag vor `gueltigAb` (HB vor 14.10.2026, SH vor 06.01.2026) | `nicht_pruefbar` |

**SH**: Hinterlegt sind nur die sieben amtlichen Summen. Für andere Zusammensetzungen (z. B. 1 Erwachsener + 3 Kinder) gilt der größte belegte kleinere Haushalt als sichere Untergrenze, darüber `vielleicht`.

**Vermögen**: BW ab dem 2,5-Fachen, HH ab dem 10-Fachen der Grenze → `vielleicht` statt `ja`.

**RP, § 14 Abs. 4 LWoFG**: Beziehen alle Wohngeld, SGB II oder SGB XII, gilt die Grenze als eingehalten. Nur Hinweistext, keine Verbindung im Orchestrator.

## 4. Konstanten

Eine Tabelle `WBS_LAENDER` für die Sets 2026-01 und 2027-01, je Land mit Fundstelle, `gueltigAb` und Quellenstatus. Werte aus Sekundärquellen stehen nicht darin. Nur aus Spiegeltexten belegt ([A]): HH Zuschläge und Freibeträge, NI Grenzen, RP Einkommensregeln, MV und ST Verordnungen. TH ist aus der amtlichen Bruttotabelle nachgerechnet.

Vorbehalte in `2027-01.ts`: SH (11.01.2027), BW und SN (04.01.2027).

## 5. Grenzfälle

- Wohnungsgröße nur, wo für den WBS selbst belegt: BE, BW, HB, HH. Gültigkeitsdauer nur, wo belegt: nicht in BW, BY, NI, SH, TH.
- HE und NW schauen auf das Vorjahr, BB, BY, HH und SH auf die letzten 12 Monate. Gerechnet wird Monat × 12; der Report sagt es.
- BY: Für manche Wohnungen gelten niedrigere Grenzen (§ 2a DVWoR) — Hinweistext.

## 6. Output-Interpretation

`ja`, `vielleicht`, `nein` oder `nicht_pruefbar`, **nie ein Betrag** (`betragsart: 'keineGeldleistung'`). Einkommen, Grenze, Stufe, Größe und Dauer stehen in der Begründung.

## 7. Offene Punkte

- [ ] SL: Grenzen und Einkommensregeln aus dem Amtsblatt lesen
- [ ] MV: Verordnung vom Juli 2026, TH: Normtext, ST: Geltung von +50 % für den allgemeinen WBS
- [ ] SH: amtliche Werte für weitere Haushaltszusammensetzungen
- [ ] NI, RP, HH: Spiegeltexte im Landesportal gegenlesen
- [ ] GdB, Pflegegrad und Ehedatum abfragen, wenn „vielleicht“ zu häufig wird
- [ ] Suchort statt Wohnort als Auswahl
