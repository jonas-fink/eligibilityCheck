# Modul-Spec: Unterhaltsvorschuss (UVG)

Teil von: [SPEC.md](../../SPEC.md) — Abschnitt 3/6
Berechnungstiefe: **detailliert** · Berechnungsart: `bedarfsdeckung` (Betrag pro Kind, `teilbetraege`)
Stand: v2, an [unterhaltsvorschuss-recherche-2026-12.md](unterhaltsvorschuss-recherche-2026-12.md) angeglichen (dort alle Fundstellen und Testvektoren). Bei Widerspruch gilt die Recherche.
Umsetzung: `packages/eligibility/src/rules/unterhaltsvorschuss.rules.ts`.

Quellen: UhVorschG (gesetze-im-internet.de, Stand 2.12.2024), § 1612a BGB, MinUhV i.d.F. der 8. ÄndV (BGBl. 2026 I Nr. 376), UVG-Richtlinien Stand 12.12.2025.

## 0. Reformstand

Für 2026 und 2027 gilt § 1 UVG in der Fassung vom 2.12.2024. Eine Absenkung der Altersgrenze auf 16 steht weder im Gesetz noch im Regierungsentwurf vom 18.11.2026 (der frühere Hinweis darauf ist überholt). Der Entwurf (nicht verkündet) will: geklärte Elternschaft als Voraussetzung, Mindesteinkommen = 105 % der Minijob-Grenze, Höchsteinkommensgrenze 40.000 € zvE ab 2029. **Nicht modelliert**; bei Verkündung neues Konstanten-Set bzw. Logikänderung.

## 1. Anspruchsvoraussetzungen

1. Kind unter 18 (§ 1 Abs. 1a), lebt bei einem Elternteil, der ledig, verwitwet, geschieden oder dauernd getrennt ist (§ 1 Abs. 1 Nr. 2).
   - **Nicht `haushaltstyp`.** Ausschluss nur, wenn der Elternteil mit einem neuen Ehegatten/Lebenspartner nicht getrennt lebt oder mit dem anderen Elternteil zusammenlebt (§ 1 Abs. 3). Ein unverheirateter neuer Partner im Haushalt schadet nicht (UVG-RL 1.4).
   - Umsetzung: kein Partner im Haushalt → erfüllt. Partner im Haushalt → nur mit `systemSpecificAnswers.unterhaltsvorschuss.partnerWederEhegatteNochElternteil === true`; ohne Antwort kein UVG, die Begründung erklärt, dass ein unverheirateter neuer Partner nicht schadet.
   - Mitbetreuung durch den anderen Elternteil ab 40 % (Wechselmodell, UVG-RL 1.3.1), Verheiratet-ohne-Partner-im-Haushalt und Mitwirkung (§ 1 Abs. 3) werden nicht gefragt, nur als Hinweis genannt.
2. Der andere Elternteil zahlt nicht, unregelmäßig oder weniger als den UVG-Betrag (§ 1 Abs. 1 Nr. 3). Maßgeblich ist der **Betrag**, den er regelmäßig zahlt (`unterhaltErhaltenCent` des Kindes, 0 bei keinem/unregelmäßigem).
3. Ab 12 (§ 1 Abs. 1a) eine von drei Alternativen:
   - A: Kind bezieht kein SGB II (Neue Grundsicherung) — hängt am NG-Ergebnis, siehe 3.2;
   - B1: UVG vermeidet die Hilfebedürftigkeit des Kindes (UVG + Kindergeld + eigenes Einkommen ≥ Regelbedarf + Kopfteil der Warmmiete);
   - C: Elternteil hat ≥ 600 € brutto im Sinne von § 11 Abs. 1 S. 1 SGB II (ohne Kindergeld, ohne § 11b-Abzüge; `bruttoMonatlichCent` + eigener Unterhalt).
   Maßgeblich ist beim Amt der Jobcenter-Bescheid (§ 1 Abs. 1a S. 2) → Hinweis im Report.
4. Wohnsitz in Deutschland; § 1 Abs. 2a (Aufenthaltstitel) nur Hinweis.

## 2. Eingaben

- Kernmodell: `geburtsdatum`, `unterhaltErhaltenCent` (Kind), `einkommen` (Kind und Elternteil), `erwerbsstatusPrimaer` (Kind), `kindergeldWirdBezogen` (nur für B1; der Abzug nach § 2 Abs. 2 hängt am Anspruch, nicht am Bezug).
- Waisenbezüge (§ 2 Abs. 3 Nr. 2): `einkommen.arten.renteCent` des Kindes (Annahme: Rente eines Minderjährigen ist Waisenrente).
- „Besucht keine allgemeinbildende Schule mehr" (§ 2 Abs. 4): abgeleitet aus dem Erwerbsstatus — `schulisch` = Schule, alles andere nicht; `ausbildung` = Auszubildender (100 € Pauschale). Unter 15 wird Schulbesuch unterstellt (UVG-RL 2.5.1).
- `systemSpecificAnswers.unterhaltsvorschuss.partnerWederEhegatteNochElternteil: boolean` — Häkchen auf der Partnerkarte im Wizard, Standard `false`.
- Wizard: Feld „Unterhalt vom anderen Elternteil im Monat" auf den Kinderkarten im Einkommensschritt, Standard 0.

## 3. Berechnung

### 3.1 Je Kind (alle Beträge in Cent, ungerundet bis zum Schluss)

```
alterEnde = Alter am Monatsende des Stichtags   // § 1612a Abs. 3 BGB: Stufe ab Geburtstagsmonat
basis     = Mindestunterhalt(alterEnde) − kindergeldMonatlichCent      // § 2 Abs. 1, 2
abs3      = unterhaltErhaltenCent + renteCent                         // § 2 Abs. 3, voll
WENN abs3 ≥ basis → kein Anspruch (§ 1 Abs. 1 Nr. 3)
abs4      = ab 15 und nicht schulisch: (max(0, Netto-Erwerb − AN-Pauschbetrag/12) + Kapital + Sonstiges
            [− 100 € bei Ausbildung]) × 0,5                           // § 2 Abs. 4
roh       = max(0, basis − abs3 − abs4)
WENN 18. Geburtstag im Prüfungsmonat → roh × (Geburtstag − 1) / 30    // § 2 Abs. 1 S. 3, RL 2.2.1
betrag    = aufrunden auf volle Euro; < 5 € → 0                        // § 9 Abs. 3 (Reihenfolge: Auslegung)
Zugang: alterStichtag < 12 → ja; sonst C oder B1 → ja; sonst abhängig von der NG (3.2)
```

Ergebnis: `betragCent` = Summe der Kinder mit Betrag; `teilbetraege` je Kind unter 18 (auch 0, mit Hinweis); `voraussetzungenErfuellt`, wenn mindestens ein Kind sicher Zugang hat; nur unsichere Kinder → `imGrenzbereich` (Status `vielleicht`).

### 3.2 Zugang 12–17 und Neue Grundsicherung

Zwei Läufe im Orchestrator, siehe [orchestrator.md](../orchestrator.md) 6.2: erster Lauf mit vorläufigem UVG, dann entscheidet das NG-Ergebnis (`anspruch` → UVG 0 und alles neu ohne UVG; `keinAnspruch` → UVG; `unklar` → `vielleicht`).

**§ 6a Abs. 1a BKGG (umgesetzt 2026-12-15, offene-rechtsfragen-recherche-2026-12.md Q2)**: Besteht im ersten Lauf das Wahlrecht KiZ/NG, ist der KiZ-Weg der Weg mit UVG — ohne NG-Bezug ist Alt. 1 („bezieht keine Leistungen nach dem SGB II") erfüllt, und § 6a Abs. 3 S. 4 BKGG verlangt den UVG-Antrag sogar. Der Report zeigt UVG, KiZ und Wohngeld dieses Wegs und die NG ohne UVG als Alternative ([orchestrator.md](../orchestrator.md) 4.1). Annahme im Report: Der noch nicht bewilligte UVG zählt im 100-€-Test schon als Einkommen des Kindes (100 %). Hinweis: Wer später ergänzend NG beantragt, verliert den Zugang ab der nächsten Überprüfung (§ 1 Abs. 1a S. 3, UVG-RL 1.7.6).

**Unterhalt, den ein Haushaltsmitglied zahlt** (`unterhaltGezahlt`, Recherche Q3d): keine Wirkung auf den UVG. Die Höhe hängt nicht am Elterneinkommen; Alt. C rechnet ohne § 11b-Abzüge. Indirekt nur über das NG-Ergebnis (Alt. A).

## 4. Konstanten (`constants/*.ts`, Block `unterhaltsvorschuss`)

| Konstante | 2026 | 2027 | Quelle |
| --- | --- | --- | --- |
| `mindestunterhaltCent` | 48600 / 55800 / 65300 | 49700 / 57100 / 66900 | § 1 MinUhV; 2027 BGBl. 2026 I Nr. 376 (verkündet) |
| Zahlbetrag (abgeleitet, keine Konstante) | 227 / 299 / 394 € | 238 / 312 / 410 € (KG 259) bzw. 230 / 304 / 402 € (KG 267) | folgt dem Kindergeld-Vorbehalt in `2027-01.ts` |
| `altersstufeAbJahren` | 6 / 12 | dto. | § 1612a Abs. 1 S. 3 BGB |
| `altersgrenzeOhneZusatzUnterJahren` / `altersgrenzeUnterJahren` | 12 / 18 | dto. | § 1 Abs. 1 Nr. 1, Abs. 1a |
| `mindesteinkommenElternteilAb12Cent` | 60000 | dto. | § 1 Abs. 1a Nr. 2 (Reformentwurf: Vorbehalt, nicht modelliert) |
| `kindeseinkommenAbJahren` | 15 | dto. | UVG-RL 2.5.1 |
| `ausbildungspauschaleCent` / `kindeseinkommenAnrechnungsquote` | 10000 / 0,5 | dto. | § 2 Abs. 4 |
| `mindestauszahlungCent` | 500 | dto. | § 9 Abs. 3 S. 3 |
| `tageJeMonat` | 30 | dto. | UVG-RL 2.2.1 |

Wiederverwendet: `kindergeldMonatlichCent`, `arbeitnehmerPauschbetragJahrCent` (/12, nicht gerundet), `regelbedarf.*` (B1).

## 5. Ergebnis-Report (`naechsteSchritte`)

- `beschreibung`: Antrag beim Jugendamt; **zuerst stellen** (Jobcenter und Familienkasse verlangen ihn, § 12a SGB II, § 6a Abs. 3 S. 4 BKGG); rückwirkend höchstens für den Monat vor dem Antrag (§ 4 UVG); Rückgriff beim anderen Elternteil.
- `benoetigteUnterlagen`: Geburtsurkunde, Nachweis über ausbleibenden/zu geringen Unterhalt, Kindergeldbescheid, ab 12: Jobcenter-Bescheid **oder** Einkommensnachweis.
- `zustaendigeStelle`: Jugendamt / Unterhaltsvorschusskasse der Wohnortgemeinde.
- Begründung je Kind (Betrag, Altersstufe, Anrechnung bzw. Grund für 0), Hinweise zu Wechselmodell/Ehe/Mitwirkung und dazu, dass der UVG bei Wohngeld, KiZ und NG bereits als Einkommen des Kindes eingerechnet ist.

## 6. Offene Punkte

- [ ] UVG-Reform (Regierungsentwurf 18.11.2026) bei Verkündung einarbeiten.
- [ ] WoGG 2027: Fundstelle Nr. 15 n.F. und Nicht-Halbierung im Wechselmodell nach Verkündung prüfen.
- [ ] Kapitalerträge unter 120 €/Jahr (RL 2.5.2.1) und BAföG/BAB in `sonstigeCent` (RL 2.5.2.3) beim Kindeseinkommen nicht abgebildet.
- [ ] Zahlungen Dritter (RL 1.5.9), SGB-VIII-Bedarfsdeckung (§ 1 Abs. 4 S. 2), Freistellungsvereinbarung (RL 1.5.2): nur Hinweis bzw. nicht abgebildet.
- [ ] Alle Kinder im Haushalt gelten als Kinder des Hauptantragstellers (Kernmodell kennt keine Elternschaft je Kind).

## 7. Anrechnung bei anderen Leistungen

Umgesetzt über die Anrechnungsregeln ([orchestrator.md](../orchestrator.md) 6): der volle UVG-Betrag je Kind als Einkommen **des Kindes** (`anteil` 1.0) bei

- **Wohngeld** — § 14 Abs. 2 Nr. 21 WoGG (2027: Nr. 15 n.F., Vorbehalt). § 16: der Abzugssatz **des Kindes** gilt (Schulkind 0 %, Azubi mit eigenen Beiträgen auch auf den UVG). Kein § 17 Nr. 4 (kein Erwerb).
- **Kinderzuschlag** — § 6a Abs. 3 BKGG; die 45 % wendet das KiZ-Modul an, nicht die Regel. § 6a Abs. 3 S. 4: angenommen, ein bejahter UVG wird beantragt.
- **Neue Grundsicherung** — § 11 Abs. 1 SGB II, FW Rz. 11.44; 100 %, keine 30-€-Pauschale für Minderjährige.

Zyklus: Die Höhe des UVG hängt an keiner Leistung; nur der Zugang ab 12 hängt am NG-Ergebnis — als Sonderschritt mit zwei Läufen gelöst, keine Kante im Graphen.

> **Nebenbefunde (außerhalb Modul 5)**: Kindergeld-Überschuss zum Elternteil (FW Rz. 11.40, Recherche TV 6) fehlt in `buergergeld.rules.ts`; § 14 Abs. 2 Nr. 19 WoGG (Kindesunterhalt) liest `wohngeld.rules.ts` nicht; Nr. 20 Buchst. a (Ehegattenunterhalt) und Nr. 27 (BAföG zur Hälfte) fehlen ebenfalls.
