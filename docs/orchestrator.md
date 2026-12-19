# Architektur: Cross-Modul-Orchestrierung & Vorrangregeln

Teil von: [SPEC.md](../SPEC.md) — Abschnitt 6.1 (Architekturprinzip)
Stand: v3 (Architektur-Entscheidungen aus SPEC.md Abschnitt 11 eingearbeitet: Grenzbereichs-Kollision 4.3, Nachrangigkeitsgrund 4.2, Azyklizität der Anrechnung 6)
Vorher: v2 (überarbeitet nach [docs/spec-review.md](spec-review.md), Befunde A1, A6, A7, B5, B6, C1, D2)
Betrifft aktuell: [Grundsicherung](module-specs/grundsicherung.md), [Neue Grundsicherung](module-specs/buergergeld.md), [Wohngeld](module-specs/wohngeld.md), [Kinderzuschlag](module-specs/kinderzuschlag.md), [Unterhaltsvorschuss](module-specs/unterhaltsvorschuss.md)

## 1. Problem

Zwischen den Hilfesystemen bestehen **drei** verschiedene Arten von Abhängigkeit. Sie brauchen unterschiedliche Mechanismen und dürfen nicht vermischt werden:

| Art                           | Beispiel                                                                                                                          | Mechanismus                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Harter Ausschluss**         | Neue Grundsicherung → Wohngeld entfällt (§ 7 WoGG); Grundsicherung (SGB XII) nur für Empfänger und Partner (5.2)                   | deklarative Regeltabelle (Abschnitt 5)               |
| **Vermeidungsprüfung**        | Kinderzuschlag + Wohngeld haben Vorrang vor der Neuen Grundsicherung, _wenn_ sie zusammen die Bedürftigkeit vermeiden (§ 6a BKGG) | benannter Sonderschritt (Abschnitt 4)                |
| **Leistung als Einkommen**    | Unterhaltsvorschuss wird beim Wohngeld angerechnet                                                                                | Anrechnungsregeln vor der Berechnung (Abschnitt 6)   |
| **Abgrenzung (kein Vorrang)** | Grundsicherung SGB XII vs. Neue Grundsicherung SGB II — entschieden über Alter/Erwerbsfähigkeit                                   | in den Modulen je Person; das SGB-XII-Ergebnis geht an die NG (6.4) |

Würde jedes Modul das selbst lösen (z. B. Wohngeld fragt „beziehst du bereits Neue Grundsicherung?" als Nutzereingabe), entstünde doppelte, inkonsistente Logik — und die Antwort müsste der Nutzer selbst wissen, obwohl genau das die Frage ist, die die App beantworten soll.

## 2. Architekturentscheidung

1. **Module bleiben pur**: Jede `calculate()`-Funktion kennt ausschließlich `Haushalt` + eigene `systemSpecificAnswers`. Kein Modul ruft ein anderes auf. Fremde Ergebnisse reicht nur der Orchestrator hinein, als benannte Felder der `Berechnungseingabe` (6.2, 6.4).
2. **Eine Orchestrierungs-Schicht** (`packages/eligibility/src/orchestrator.ts`) kennt als einzige die Beziehungen zwischen Systemen.
3. **Harte Ausschlüsse deklarativ** als `PrecedenceRule`-Liste; **Anrechnungen deklarativ** als `EinkommensanrechnungsRule`-Liste.
4. Die **§-6a-Vermeidungsprüfung** ist kein „A schließt B aus", sondern ein Szenarienvergleich über drei Systeme — sie steht als eigener, benannter und kommentierter Schritt im Code, nicht in einer generischen Regeltabelle.
5. Der Orchestrator rechnet immer die **ganze Systemgruppe** (siehe [SPEC.md 5.1](../SPEC.md#51-auswahl-steuert-die-anzeige-nicht-die-berechnung)), nicht nur die vom Nutzer ausgewählten Systeme. Die Auswahl filtert erst die Anzeige.

## 3. Gemeinsame Hilfsfunktionen

`ModuleCalculation` ist in [SPEC.md 6.3](../SPEC.md#63-berechnungsergebnis-eines-moduls) definiert und nach `berechnungsart` differenziert — nur bedarfsorientierte Module liefern `bedarf`/`anrechenbaresEinkommen`/`bedarfsluecke`. Der Orchestrator darf diese Felder deshalb nur nach Prüfung der `berechnungsart` verwenden.

```ts
/** Einzige zulässige Prüfung auf "hat tatsächlich Anspruch". */
function istAnspruchsberechtigt(calc?: ModuleCalculation): boolean {
  return !!calc && calc.voraussetzungenErfuellt && calc.betrag > 0;
}
```

`istAnspruchsberechtigt()` ist bewusst **streng**: `imGrenzbereich` (siehe [SPEC.md 6.3.1](../SPEC.md#631-grenzbereich-und-schwellenwert_vielleicht)) macht daraus kein `true`. Ein Grenzbereichs-Ergebnis löst also nie einen Ausschluss aus — die Begründung dafür steht in 4.3.

> **Wichtig (Review-Befund A6)**: Ein Modul kann `betrag > 0` liefern **und** `voraussetzungenErfuellt === false` (z. B. rechnerische Bedarfslücke, aber Vermögen über dem Freibetrag). Ein Ausschluss darf nie allein am Betrag hängen — sonst verliert der Nutzer ein Ergebnis wegen einer vorrangigen Leistung, auf die er gar keinen Anspruch hat. Überall `istAnspruchsberechtigt()` verwenden, nie `calc.betrag > 0` direkt.

## 4. Ablauf im Orchestrator

```ts
function evaluateHaushalt(
  haushalt: Haushalt,
  interessierendeSysteme: SystemKey[],
  answers: Partial<Record<SystemKey, unknown>>,
): Record<SystemKey, EligibilityResult> {
  // 0. Systemgruppen auflösen: es wird immer die ganze Gruppe gerechnet (SPEC.md 5.1)
  const zuBerechnen = expandiereZuSystemgruppen(interessierendeSysteme);

  // 1. Anrechnungsreihenfolge bestimmen und Module berechnen (siehe Abschnitt 6)
  const rohberechnungen = berechneMitAnrechnung(haushalt, zuBerechnen, answers);

  // 1b. Kinderzuschlag neben SGB XII ist ungeregelt: Grenzbereich (siehe 6.4)
  markiereKinderzuschlagNebenSgb12(rohberechnungen, haushalt);

  // 1c. Grundsicherung (SGB XII) und Wohngeld (siehe 5.2)
  wendeSgb12AufWohngeldAn(rohberechnungen);

  // 2. § 6a BKGG — Vermeidungsprüfung (siehe 4.1)
  wendeVermeidungspruefungAn(rohberechnungen);

  // 3. Harte Ausschlüsse (siehe Abschnitt 5)
  wendePrecedenceRulesAn(rohberechnungen);

  // 3b. Nicht entscheidbare Vorrangverhältnisse markieren (siehe 4.3)
  markiereUnklarenVorrang(rohberechnungen);

  // 4. In Report-Einträge umwandeln, dann auf die interessierenden Systeme filtern
  return mapUndFiltere(rohberechnungen, interessierendeSysteme);
}
```

Die Reihenfolge 2 → 3 ist **signifikant**: Erst muss feststehen, ob die Neue Grundsicherung überhaupt greift, danach kann der davon abhängige Wohngeld-Ausschluss angewendet werden. Umgekehrt würde Wohngeld ausgeschlossen, bevor geklärt ist, ob es die Bedürftigkeit gerade vermeidet. Dafür gibt es einen expliziten Regressionstest (Abschnitt 8).

### 4.1 § 6a BKGG — Vermeidungsprüfung

```ts
function wendeVermeidungspruefungAn(calcs: Record<SystemKey, ModuleCalculation>): void {
  const ng = calcs.buergergeld;
  const kiz = calcs.kinderzuschlag;
  const wg = calcs.wohngeld;

  // Vorbedingung: ohne Neue Grundsicherung im Prüflauf gibt es nichts zu vermeiden.
  // Ebenso wenig, wenn weder KiZ noch Wohngeld gerechnet wurden.
  if (!ng || ng.berechnungsart !== 'bedarfsdeckung') return;
  if (!kiz && !wg) return;
  if (!istAnspruchsberechtigt(ng)) return; // NG greift ohnehin nicht — nichts zu vermeiden
  if (ng.imGrenzbereich) return; // Grundlage zu unsicher für eine Verdrängung (4.3)

  // Die zu schließende Lücke ist der ungedeckte Bedarf, NICHT der Gesamtbedarf.
  const zuSchliessendeLuecke = ng.bedarfsluecke ?? 0;

  const vermeidungspaket =
    (istAnspruchsberechtigt(kiz) ? kiz!.betrag : 0) + (istAnspruchsberechtigt(wg) ? wg!.betrag : 0);

  /** Die tatsächlich am Vermeidungspaket beteiligten Systeme — nur sie werden im Report genannt. */
  const verdraengendeSysteme = (): SystemKey[] => [
    ...(istAnspruchsberechtigt(kiz) ? ['kinderzuschlag' as SystemKey] : []),
    ...(istAnspruchsberechtigt(wg) ? ['wohngeld' as SystemKey] : []),
  ];

  if (vermeidungspaket >= zuSchliessendeLuecke) {
    // KiZ + Wohngeld decken die Lücke: sie haben Vorrang, NG wird nicht benötigt
    calcs.buergergeld = alsNachrangig(ng, verdraengendeSysteme(), 'vermeidung');
  } else if (kiz && istAnspruchsberechtigt(kiz)) {
    // § 6a Abs. 1a BKGG — erweiterter Zugang: fehlen nach KiZ + Wohngeld höchstens 100 €
    // und betragen die Erwerbs-Absetzbeträge (§ 11b Abs. 2–3 SGB II) mindestens 100 €,
    // bleibt der KiZ stehen (mit Hinweis), die NG ebenfalls — die Familie wählt.
    if (greiftErweiterterZugang(kiz, zuSchliessendeLuecke - vermeidungspaket)) return;
    // Lücke bleibt offen: NG greift, KiZ tritt zurück
    calcs.kinderzuschlag = alsNachrangig(kiz, ['buergergeld'], 'vermeidung');
  }
}
```

**§ 6a Abs. 1a (Modul 4)**: Das KiZ-Modul liefert in `Modulausgabe.erweiterterZugang` die Summe der Erwerbs-Absetzbeträge der Eltern und die beiden 100-€-Schwellen aus seinem Konstanten-Set. Nr. 3 (kein Mitglied bezieht oder beantragt SGB II/XII) gilt in der Vorabprüfung als erfüllt. Ohne die Prüfung würde der KiZ genau bei den Familien knapp an der Grenze still als nachrangig ausgewiesen (Recherche F9). **`istAnspruchsberechtigt(kiz)`** im `else if`: Ein KiZ ohne eigenen Anspruch (keine Kinder, Mindesteinkommen verfehlt) kann nicht zurücktreten — sonst stünde er bei jedem kinderlosen Haushalt als „nachrangig" im Report. **Wahlrecht (entschieden 2026-12-15)**: Greift Abs. 1a, bleiben KiZ und NG beide stehen — die Familie wählt. Wohngeld gehört zum KiZ-Weg; `wendeVermeidungspruefungAn` meldet den Fall, und `loeseVorrangAuf` lässt dann die Regel NG → Wohngeld (§ 7 WoGG) aus. Wohngeld trägt den Hinweis, dass es bei Wahl der NG entfällt.

**Wahlrecht mit UVG ab 12 (umgesetzt 2026-12-15, offene-rechtsfragen-recherche-2026-12.md Q2)**: `loeseVorrangAuf` gibt das Wahlrecht zurück. Hängt der UVG-Zugang eines Kindes an der NG und besteht im ersten Lauf (mit UVG) das Wahlrecht, ist der erste Lauf der **KiZ-Weg**: Auf ihm bezieht niemand NG (Abs. 1a Nr. 3), also UVG Alt. 1 „ja" (und Pflicht, § 6a Abs. 3 S. 4). Der Report zeigt UVG, KiZ und Wohngeld aus einem Lauf mit `'keinAnspruch'` (gleiche Beträge wie Lauf 1) und die NG **mit ihrem Betrag aus einem Lauf ohne UVG** als Alternative (`alsWahlrechtMitUvg`); alle vier tragen Begründungstexte zur Wahl, der KiZ zusätzlich die Annahme „UVG im 100-€-Test schon eingerechnet". Greift Abs. 1a im ersten Lauf **nicht** und die NG schon, läuft der zweite Lauf ohne UVG mit `kizWegVerneint`: keine neue Vermeidungsprüfung, ein berechtigter KiZ tritt zurück (`stelleKinderzuschlagZurueck`) — einen KiZ ohne den möglichen UVG gibt es nicht. Auslegung, keine Verwaltungsanweisung regelt die Sequenz ausdrücklich.

> **Review-Befund A1 (korrigiert)**: In v1 wurde `vermeidungspaket >= ng.bedarf` verglichen — ein Leistungsbetrag gegen den _Gesamtbedarf_, ohne das Einkommen des Haushalts. Beispiel Familie mit 2 Erwachsenen + 2 Kindern: Bedarf ≈ 2.759 €, maximales Paket ≈ 894 €. Die Bedingung wäre praktisch immer `false` gewesen und hätte den Kinderzuschlag in jedem realistischen Fall gestrichen — das Gegenteil der beabsichtigten Wirkung. Maßgeblich ist die **Bedarfslücke** (`bedarf − anrechenbaresEinkommen`), nicht der Bedarf.

**Zum Kindergeld**: Es ist bei der Neuen Grundsicherung anrechenbares Einkommen und damit bereits in `ng.bedarfsluecke` berücksichtigt. Es darf im `vermeidungspaket` **nicht** noch einmal auftauchen — sonst wird es doppelt gezählt. Die Modul-Spec der Neuen Grundsicherung muss deshalb sicherstellen, dass Kindergeld in `anrechenbaresEinkommen` enthalten ist.

**Grenzfall Gleichstand**: Bei `vermeidungspaket === zuSchliessendeLuecke` gewinnt das Vermeidungspaket (`>=`). Das entspricht dem gesetzlichen Zweck, Hilfebedürftigkeit zu vermeiden. Explizit getestet (Abschnitt 8).

**Warum `istAnspruchsberechtigt(ng)` und nicht `ng.voraussetzungenErfuellt`** (v3): Die reine Voraussetzungsprüfung lässt den Fall durch, dass die Eingangsvoraussetzungen erfüllt sind, die Bedarfslücke aber bereits geschlossen ist (`betrag === 0`, z. B. Lücke −20 €). Dann wäre `zuSchliessendeLuecke` null oder negativ, die Bedingung `vermeidungspaket >= 0` trivial wahr — und die Neue Grundsicherung würde als „nachrangig, verdrängt durch Kinderzuschlag und Wohngeld" ausgewiesen, obwohl sie ohnehin nicht greift. Der Nutzer bekäme eine Verdrängungserklärung für eine Leistung, die er schlicht nicht braucht. Der zweite Guard schließt denselben Fall für den Grenzbereich: Ist die Lücke nur knapp geschlossen, ist die Grundlage für eine Verdrängungsaussage zu dünn (siehe 4.3).

### 4.2 Nachrangigkeit statt Streichung

```ts
type NachrangigGrund = 'ausschluss' | 'vermeidung';

function alsNachrangig(
  calc: ModuleCalculation,
  durch: SystemKey[], // Mehrzahl: das § 6a-Vermeidungspaket besteht aus zwei Leistungen
  grund: NachrangigGrund,
): ModuleCalculation {
  return {
    ...calc,
    betrag: 0,
    nachrangigDurch: durch, // steuert später EligibilityStatus 'nachrangig'
    nachrangigGrund: grund, // steuert den Report-Text (SPEC.md 6.5.3)
    // voraussetzungenErfuellt bleibt UNVERÄNDERT
  };
}
```

**Warum `durch` ein Array ist**: Beim harten Ausschluss gibt es genau ein vorrangiges System. Bei der § 6a-Vermeidungsprüfung verdrängen Kinderzuschlag **und** Wohngeld gemeinsam die Neue Grundsicherung — keines der beiden allein. Ein Einzelwert würde den Report zwingen, willkürlich eines der beiden zu nennen, und die Aussage „diese zwei zusammen decken deinen Bedarf" ginge verloren.

**Warum `grund` gebraucht wird**: Die beiden Nachrangigkeitsarten sind für den Nutzer inhaltlich gegensätzlich. Ein harter Ausschluss ist eine Einschränkung („daneben gibt es kein Wohngeld"), die Vermeidungsprüfung eine gute Nachricht („dein Bedarf ist bereits gedeckt"). Ohne dieses Feld kann `toResult()` sie nicht unterscheiden und müsste beide gleich formulieren.

> **Review-Befund C1 (korrigiert)**: In v1 wurde beim Ausschluss `voraussetzungenErfuellt = false` gesetzt. Damit war im Ergebnis nicht mehr unterscheidbar, ob jemand die Voraussetzungen nicht erfüllt oder ob eine vorrangige Leistung greift — und der Report hätte die generische „so beantragst du X"-Anleitung für genau die Leistung angezeigt, die gerade ausgeschlossen wurde. `voraussetzungenErfuellt` bleibt jetzt unangetastet und beschreibt weiterhin nur die fachlichen Eingangsvoraussetzungen; die Nachrangigkeit ist ein eigenes Feld, aus dem `toResult()` den Status `'nachrangig'` und `ausgeschlossenDurch` ableitet (siehe [SPEC.md 6.5](../SPEC.md#65-ergebnis-report-output)).

Der Report zeigt bei `'nachrangig'` nicht die Antragsanleitung des ausgeschlossenen Systems, sondern einen Verweis auf die vorrangige Leistung („In deiner Situation greift stattdessen X — dort findest du die nächsten Schritte").

### 4.3 Vorrangentscheidung bei unsicherer Grundlage

Eine Vorrangregel verlangt eine harte Ja/Nein-Aussage, kann aber auf einem Grenzbereichs-Ergebnis stehen (`imGrenzbereich`, [SPEC.md 6.3.1](../SPEC.md#631-grenzbereich-und-schwellenwert_vielleicht)). Was dann?

**Festlegung: Es wird kein Ausschluss auf unsicherer Grundlage ausgesprochen.** `istAnspruchsberechtigt()` bleibt streng — ein Grenzbereichs-Ergebnis zählt nicht als „berechtigt", die Regel greift nicht, beide Ergebnisse bleiben im Report stehen.

Begründung: Der Schaden ist asymmetrisch. Eine zu Unrecht angezeigte Leistung kostet den Nutzer einen unnötigen Antrag. Eine zu Unrecht verschwiegene Leistung kostet ihn Geld, auf das er einen Anspruch hat — und die App würde genau das Ergebnis unterdrücken, für das er sie geöffnet hat. Bei gleicher Unsicherheit fällt die Entscheidung deshalb zugunsten der Sichtbarkeit.

Damit der Nutzer die Unsicherheit sieht statt zwei sich widersprechende Ergebnisse:

```ts
/** Markiert Systeme, deren Vorrangverhältnis nicht belastbar entschieden werden konnte. */
function markiereUnklarenVorrang(calcs: Record<SystemKey, ModuleCalculation>): void {
  for (const regel of PRECEDENCE_RULES) {
    const gewinner = calcs[regel.wennBerechtigt];
    const verlierer = calcs[regel.dannNachrangig];
    if (!gewinner || !verlierer) continue;
    // Der Gewinner ist nicht klar berechtigt, liegt aber im Grenzbereich —
    // der Ausschluss hätte greifen können, ist aber nicht entscheidbar.
    if (!istAnspruchsberechtigt(gewinner) && gewinner.imGrenzbereich) {
      verlierer.vorrangUnklar = [...(verlierer.vorrangUnklar ?? []), regel.wennBerechtigt];
    }
  }
}
```

Der Aufruf gehört als Schritt 3b hinter `wendePrecedenceRulesAn()`. `toResult()` überträgt das Feld in den Report, wo es den Hinweissatz aus [SPEC.md 6.5.3](../SPEC.md#653-statusdarstellung-im-report) auslöst.

Für die § 6a-Vermeidungsprüfung gilt dasselbe Prinzip, aber sie braucht dafür einen **eigenen** Guard: `imGrenzbereich` und `voraussetzungenErfuellt` sind unabhängig voneinander — die Eingangsvoraussetzungen der Neuen Grundsicherung (Alter, Erwerbsfähigkeit) können erfüllt sein, während die Bedarfslücke im Grenzbereich liegt. `wendeVermeidungspruefungAn()` prüft deshalb `istAnspruchsberechtigt(ng)` **und** `!ng.imGrenzbereich`, bevor sie irgendetwas verdrängt (siehe 4.1). Andernfalls bliebe die Neue Grundsicherung mit einer Verdrängungserklärung stehen, obwohl gar nicht sicher ist, dass sie überhaupt gegriffen hätte.

## 5. Harte Ausschlüsse — deklarative Regeltabelle

```ts
interface PrecedenceRule {
  id: string;
  beschreibung: string; // Gesetzesverweis, erscheint in der Begründung
  wennBerechtigt: SystemKey; // Gewinner-System
  dannNachrangig: SystemKey; // Verlierer-System
  begruendungFuerNutzer: string; // Klartext für den Report
}

const PRECEDENCE_RULES: PrecedenceRule[] = [
  {
    id: 'wohngeld-ausschluss-neue-grundsicherung',
    beschreibung: '§ 7 WoGG — Bezug der Neuen Grundsicherung schließt Wohngeld aus',
    wennBerechtigt: 'buergergeld',
    dannNachrangig: 'wohngeld',
    begruendungFuerNutzer:
      'Weil die Unterkunftskosten bereits in der Neuen Grundsicherung enthalten sind, ' +
      'gibt es daneben kein Wohngeld.',
  },
  {
    id: 'wohngeld-ausschluss-grundsicherung-sgb-xii',
    beschreibung:
      '§ 7 WoGG — Bezug von Grundsicherung im Alter/bei Erwerbsminderung schließt Wohngeld aus',
    wennBerechtigt: 'grundsicherung',
    dannNachrangig: 'wohngeld',
    begruendungFuerNutzer:
      'Weil die Unterkunftskosten bereits in der Grundsicherung enthalten sind, ' +
      'gibt es daneben kein Wohngeld.',
  },
];

function wendePrecedenceRulesAn(calcs: Record<SystemKey, ModuleCalculation>): void {
  for (const regel of PRECEDENCE_RULES) {
    if (istAnspruchsberechtigt(calcs[regel.wennBerechtigt]) && calcs[regel.dannNachrangig]) {
      calcs[regel.dannNachrangig] = alsNachrangig(
        calcs[regel.dannNachrangig],
        [regel.wennBerechtigt],
        'ausschluss',
      );
    }
  }
}
```

Die Regel trägt ihren Begründungstext selbst — sonst geht beim Übergang von `ModuleCalculation` zu `EligibilityResult` verloren, _warum_ ausgeschlossen wurde, und der Nutzer sieht ein „nein" ohne Erklärung.

**Grundsicherung (SGB XII) vs. Neue Grundsicherung (SGB II)** ist bewusst _keine_ Regel in dieser Tabelle: Die beiden Systeme grenzen sich je Person über Alter und Erwerbsfähigkeit ab, nicht über Vorrang. Die Beträge hängen bei gemischten Paaren trotzdem voneinander ab, siehe 6.4.

### 5.1 Reihenfolge und Zyklen

> **Review-Befund D2**: Die Schleife iteriert linear über das Array — das Ergebnis hinge damit von der Array-Reihenfolge ab, was das Versprechen einer deklarativen Tabelle bricht.

Verbindliche Regeln für diese Tabelle:

1. **Kein System darf gleichzeitig Gewinner und Verlierer sein.** Formal: der Graph über `wennBerechtigt → dannNachrangig` muss azyklisch sein und die Tiefe 1 haben.
2. Diese Invariante wird beim Start durch eine Assertion geprüft (`validierePrecedenceRules()`), nicht nur dokumentiert. Verletzt eine neu hinzugefügte Regel sie, schlägt der Test fehl.
3. Wird eine Regel gebraucht, die diese Invariante verletzt (Kette über mehrere Stufen), gehört sie **nicht** in diese Tabelle, sondern als benannter Sonderschritt in den Orchestrator — wie die § 6a-Prüfung.

Unter dieser Invariante ist das Ergebnis reihenfolgeunabhängig, weil `alsNachrangig()` nur den Verlierer verändert und Verlierer nie Gewinner einer anderen Regel sind.

### 5.2 Grundsicherung (SGB XII) und Wohngeld

§ 7 Abs. 1 S. 1 Nr. 5, Abs. 2 S. 1 Nr. 2 WoGG schließt nur Empfänger und ihre Partner aus. `wendeSgb12AufWohngeldAn()` wendet die Regel deshalb selbst an, **vor** der Vermeidungsprüfung: Sonst könnte ein Wohngeld, das gleich darauf wegfällt, die Neue Grundsicherung des Partners verdrängen, und beides wäre weg.

| Lage                                                                        | Folge                                                                                         |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Empfänger und Partner sind der ganze Haushalt                               | Wohngeld `nachrangig` (Ausschluss)                                                            |
| weitere Personen (`Modulausgabe.weitereMitgliederOhneAusschluss`)           | Wohngeld bleibt als Grenzbereich; Hinweis, dass der Betrag für den ganzen Haushalt gilt       |
| Wohngeld höher als Grundsicherung plus Neue Grundsicherung                  | Wahl (§ 8 Abs. 2 WoGG): beides bleibt, mit Erklärung                                          |

In den beiden letzten Fällen verdrängt das Wohngeld die Neue Grundsicherung nicht; sie bleibt mit Hinweis stehen. Reicht das Wohngeld für deren Lücke nicht, gilt die normale Regel NG → Wohngeld.

### 5.3 Studium und Ausbildung

Fundstellen: § 20 Abs. 2 WoGG, § 7 Abs. 5 und 6 SGB II, § 22 SGB XII; Details in [bafoeg-recherche-2026-12.md](module-specs/bafoeg-recherche-2026-12.md) F1 und F7. Ob eine Ausbildung dem Grunde nach gefördert wird, fragen wir noch nicht. Deshalb gibt es keine Absage: `markiereAusbildung()` macht aus einem positiven Ergebnis direkt nach der Berechnung des Moduls einen Grenzbereich mit Erklärung. Der Betrag bleibt stehen.

| Leistung       | Bedingung                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| Wohngeld       | alle im Haushalt sind ab 15 und studieren, sind in Ausbildung oder „In der Schule“                         |
| NG             | Antragstellende oder Partner studieren; nicht: Kinder bei den Eltern (Abs. 6), `ausbildung`, `schulisch`   |
| Grundsicherung | eine Person mit Betrag über 0 studiert                                                                     |

Altersgrenze 15 (Produktannahme): Der Wizard belegt jedes Kind mit `schulisch` vor. Ab etwa 15 ist eine Berufsfachschule möglich, die auch bei den Eltern gefördert wird.

Folgen für den Vorrang:

- Ein fragliches Ergebnis schließt nichts aus; `vorrangUnklar` wie in 4.3. Die NG erfährt über `sgb12ImHaushalt.unsicher`, dass die Grundsicherung fraglich ist.
- § 6a bei fraglicher NG: Die Lücke steht fest, nur der Anspruch ist offen. Decken sicherer KiZ und sicheres Wohngeld sie, ist die NG wie bisher `nachrangig`. Decken sie sie nicht, wird der KiZ `vielleicht` statt `nachrangig`. Abs. 1a gilt unverändert.
- Sichere NG, fragliches Wohngeld (Azubi): Die NG bleibt. Das Wohngeld ist `nachrangig`, außer es würde die Lücke decken; dann bleiben beide stehen.
- UVG ab 12: Eine fragliche NG ergibt `'unklar'`, also UVG `vielleicht`.
- `statusAusBerechnung()`: Ein Grenzbereich mit Betrag ist `vielleicht`, auch wenn für eine andere Person Daten fehlen.

**Mit BAföG-Antworten** (`Modulausgabe.bafoegWirkung.ausschluss`, für eine Person; ohne Auswahl gilt die Tabelle oben unverändert):

| Antworten                                                               | Wohngeld         | NG               | Grundsicherung   |
| ----------------------------------------------------------------------- | ---------------- | ---------------- | ---------------- |
| Hochschule, eigene Wohnung                                              | ausgeschlossen   | ausgeschlossen   | ausgeschlossen   |
| Hochschule, bei den Eltern                                              | ausgeschlossen   | mitAntrag        | ausgeschlossen   |
| Berufsfachschule mit Abschluss, bei den Eltern                          | ausgeschlossen   | mitAntrag        | nicht            |
| andere Schulen mit BAföG                                                | ausgeschlossen   | mitAntrag        | ausgeschlossen   |
| Teilzeit; allgemeine Schule bei den Eltern (§ 2 Abs. 1a BAföG)          | nicht            | nicht            | nicht            |
| ab 45 ohne Ausnahme                                                     | nicht            | offen            | offen            |
| andere oder EU-Staatsangehörigkeit, Frage 7 „nein“/„unsicher“, ab 45 mit möglicher Ausnahme, Schulweg offen | offen | offen | offen |
| betriebliche Ausbildung (BAföG); Beginn in einem späteren Monat         | wie ohne Antwort | wie ohne Antwort | wie ohne Antwort |

**Mit BAB-Antworten** (`Modulausgabe.babWirkung.ausschluss`, bab.md 6):

| Antworten                                                               | Wohngeld         | NG               | Grundsicherung   |
| ----------------------------------------------------------------------- | ---------------- | ---------------- | ---------------- |
| § 57 und § 60 SGB III erfüllt (auch bei 0 Euro)                         | ausgeschlossen   | nicht            | ausgeschlossen   |
| dasselbe im Wohnheim/Internat mit voller Verpflegung (§ 61 Abs. 2)      | ausgeschlossen   | ausgeschlossen   | ausgeschlossen   |
| bei den Eltern; unter 18 erreichbar ohne Ausnahme; zweite Ausbildung    | nicht            | nicht            | nicht            |
| Weg, soziale Gründe, erste Ausbildung oder Staatsangehörigkeit offen    | offen            | nicht (Wohnheim: offen) | offen     |
| berufsvorbereitende Maßnahme (nur Hinweis)                              | offen            | nicht            | offen            |
| schulisch; Beginn in einem späteren Monat                               | wie ohne Antwort | wie ohne Antwort | wie ohne Antwort |

Haben BAföG und BAB für dieselbe Person etwas gesagt, gilt das Strengere (`ausgeschlossen` > `offen` > `mitAntrag` > `nicht`).

- `ausgeschlossen`: Wohngeld `nein`, wenn es für **jede** Person im Haushalt `ausgeschlossen` ist (BAföG oder BAB, § 20 Abs. 2 WoGG „allen“), also auch Studentin + Azubi in einer WG; sonst gilt die Regel ohne Antworten. NG und Grundsicherung rechnen die Person heraus (6.5).
- `mitAntrag` (§ 7 Abs. 6 Nr. 2 SGB II): kein Ausschluss, mit Hinweis, dass BAföG beantragt sein muss.
- `offen`: `vielleicht`, nie ja oder nein.
- Ab 45 ohne Ausnahme: § 7 Abs. 5 SGB II und § 22 SGB XII stellen auf die Ausbildung ab, nicht auf das Alter (§ 27 Abs. 3 S. 2 SGB II). Deshalb dort `offen` statt „kein Ausschluss“.

## 6. Leistung als Einkommen einer anderen Leistung

> **Review-Befund B6**: In v1 fehlte diese Kategorie vollständig. Sie ist kein Vorrangverhältnis, sondern eine **Berechnungsabhängigkeit**. **Stand Modul 5 (UVG): implementiert** in `orchestrator.ts` (`ANRECHNUNGS_RULES`, `mitAnrechnung`, `ordneNachAnrechnung`, `validiereAnrechnungsRules`). Rechtliche Grundlage: [unterhaltsvorschuss-recherche-2026-12.md](module-specs/unterhaltsvorschuss-recherche-2026-12.md) F6, F7.

Regeltabelle (`ANRECHNUNGS_RULES`):

| id                                      | quelle → ziel                          | anteil | Fundstelle                                                                 |
| --------------------------------------- | -------------------------------------- | ------ | -------------------------------------------------------------------------- |
| `uvg-als-einkommen-wohngeld`            | unterhaltsvorschuss → wohngeld         | 1.0    | § 14 Abs. 2 Nr. 21 WoGG (ab 2027 Nr. 15 n.F., Vorbehalt); § 16-Satz des Kindes |
| `uvg-als-einkommen-kinderzuschlag`      | unterhaltsvorschuss → kinderzuschlag   | 1.0    | § 6a Abs. 3 S. 1 BKGG, DA-KiZ C.2.2.1 — **die 45 % rechnet das KiZ-Modul**  |
| `uvg-als-einkommen-neue-grundsicherung` | unterhaltsvorschuss → buergergeld      | 1.0    | § 11 Abs. 1 SGB II, FW Rz. 11.44 — keine 30-€-Pauschale für Minderjährige  |
| `uvg-als-einkommen-grundsicherung`      | unterhaltsvorschuss → grundsicherung   | 1.0    | § 82 Abs. 1 SGB XII — wirkt nur über den Kindergeld-Überschuss             |
| `uvg-als-einkommen-bafoeg`              | unterhaltsvorschuss → bafoeg           | 1.0    | § 1 Nr. 7 BAföG-EinkommensV                                                |
| `bafoeg-als-einkommen-wohngeld`         | bafoeg → wohngeld                      | 0.5    | § 14 Abs. 2 Nr. 27 a WoGG — vom Zuschuss                                   |
| `bafoeg-als-einkommen-neue-grundsicherung` | bafoeg → buergergeld                | 1.0    | § 11a Abs. 3 S. 2 Nr. 3 SGB II — mit Darlehen; die 100 € rechnet das Modul |
| `bafoeg-als-einkommen-kinderzuschlag`   | bafoeg → kinderzuschlag                | 1.0    | § 6a Abs. 3, 5 BKGG                                                        |
| `bafoeg-als-einkommen-grundsicherung`   | bafoeg → grundsicherung                | 1.0    | § 82 Abs. 1 SGB XII                                                        |
| `elterngeld-als-einkommen-wohngeld` | elterngeld → wohngeld | 1.0 | § 14 Abs. 2 Nr. 6 WoGG; frei § 10 Abs. 1, 3, 4 BEEG |
| `elterngeld-als-einkommen-neue-grundsicherung` | elterngeld → buergergeld | 1.0 | § 11 Abs. 1 SGB II; frei § 10 Abs. 5 BEEG |
| `elterngeld-als-einkommen-kinderzuschlag` | elterngeld → kinderzuschlag | 1.0 | § 6a Abs. 5, 6 BKGG; frei § 10 Abs. 5 BEEG, beim Mindesteinkommen nicht (DA-KiZ C.1 Abs. 2) |
| `elterngeld-als-einkommen-grundsicherung` | elterngeld → grundsicherung | 1.0 | § 82 Abs. 1 SGB XII; frei § 10 Abs. 5 BEEG |
| `elterngeld-als-einkommen-unterhaltsvorschuss` | elterngeld → unterhaltsvorschuss | 1.0 | § 1 Abs. 1a S. 1 Nr. 2 UVG, nur für die 600 € ab 12; frei § 10 Abs. 5 BEEG |
| `elterngeld-als-einkommen-bafoeg` | elterngeld → bafoeg | 1.0 | § 21 Abs. 3 S. 1 Nr. 4 BAföG, § 1 Nr. 2 Buchst. f EinkommensV; frei § 10 Abs. 1, 3, 4 BEEG |

Nicht in der Tabelle (keine Leistung-zu-Leistung-Kante): Kindergeld (Konstante, SPEC 6.2.5), Kindergeld/Wohngeld beim WBS (kein Einkommen, WBS-Spec). Der WBS läuft seit Modul 7 in eigener Gruppe ohne Kante: Unterhaltsvorschuss zählt dort zwar als Einkommen, das Modul berücksichtigt ihn aber selbst als möglichen Betrag ([wbs.md 3.2](module-specs/wbs.md)). § 14 Abs. 4 LWoFG RP (Grenze gilt bei Bezug von Wohngeld, SGB II oder SGB XII als eingehalten) ist nur ein Hinweistext.

```ts
interface EinkommensanrechnungsRule {
  id: string;
  quelle: SystemKey; // Leistung, die als Einkommen zählt — ihre `teilbetraege` je personId
  ziel: SystemKey; // Leistung, deren Berechnung sie beeinflusst
  anteil: number; // 1.0 = volle Anrechnung; Prozentsätze des Zielmoduls NICHT hier (KiZ 45 %)
  beschreibung: string;
}
```

### 6.1 Ablauf — wie gebaut

1. `validiereAnrechnungsRules()` läuft beim Laden von `orchestrator.ts` (DFS, wirft mit dem Zyklus im Text). Ein Test belegt, dass die Tabelle azyklisch ist, ein zweiter, dass ein Zyklus wirft.
2. `ordneNachAnrechnung()` sortiert die Module topologisch: Quellen vor Zielen, sonst bleibt die Reihenfolge von `MODULE`. Die Report-Reihenfolge ändert sich dadurch nicht.
3. **Übergabe je `personId`, nicht je Haushalt** (v3 hatte `zusaetzlichesEinkommen?: Partial<Record<SystemKey, number>>` — zu grob: KiZ und NG rechnen je Kind, Wohngeld § 16 je Mitglied). `mitAnrechnung(haushalt, ziel, ausgaben)` summiert die `teilbetraege` der Quellen × `anteil` je Person und legt sie dem Mitglied auf `einkommen.arten.sonstigeCent` **sowie** auf Brutto und Netto (die Summenregel SPEC 8.1 bleibt wahr); danach `leiteHaushaltAb` neu. Die Zielmodule bleiben unverändert und pur — sie sehen eine gewöhnliche Einnahme des Kindes:
   - Wohngeld: im Jahresbrutto, kein Arbeitnehmer-Pauschbetrag (kein Erwerb), § 16-Abzugssatz nach Erwerbsstatus des Kindes (Schulkind 0 %, Azubi 20 %), kein § 17 Nr. 4.
   - KiZ: `teileNettoAuf` → anderes Einkommen des Kindes, × 45 % (`minderungssatzKindeseinkommen`).
   - NG: im Netto des Kindes, kein § 11b-Freibetrag auf diesen Teil, Pauschale nur für Volljährige.
4. Das Quellmodul läuft auf dem **unveränderten** Haushalt (der UVG braucht `unterhaltErhaltenCent` und das Kindeseinkommen ohne eigenen Betrag).

### 6.2 Sonderschritt § 1 Abs. 1a UVG — zwei Läufe, kein Zyklus

Die v3-Aussage „UVG hängt an keiner anderen Leistung" stimmt für Kinder ab 12 nicht: Der **Zugang** (nicht die Höhe) hängt an Alternative A „Kind bezieht kein SGB II" (Recherche F7). Das ist keine Kante `buergergeld → unterhaltsvorschuss` in der Tabelle, sondern — wie die § 6a-Prüfung — ein benannter Schritt in `berechneAusgaben()`:

1. Erster Lauf ohne NG-Information. Das UVG-Modul prüft ab 12 selbst Alternative C (Elternteil ≥ 600 € brutto) und B1 (UVG + Kindergeld + eigenes Einkommen ≥ Regelbedarf + Kopfteil). Erfüllt ein Kind keins, rechnet es dessen Betrag **vorläufig** mit und meldet `zugangHaengtAnNeuerGrundsicherung`.
2. Nur dann: `neueGrundsicherungFuerUvg(ng)` aus dem Ergebnis **nach** Vorrang/§ 6a — `'anspruch'` (`istAnspruchsberechtigt`), `'keinAnspruch'` (auch: NG durch KiZ + Wohngeld vermieden) oder `'unklar'` (Grenzbereich, Datenlücke).
3. Zweiter, vollständiger Lauf mit diesem Wert in `Berechnungseingabe.neueGrundsicherungFuerUvg`. `'anspruch'` → UVG für das Kind 0 mit Begründung („maßgeblich ist der Bescheid des Jobcenters"), NG/KiZ/Wohngeld damit ohne diesen UVG. `'keinAnspruch'` → UVG bleibt. `'unklar'` → UVG bleibt im Einkommen, Status `'vielleicht'` (wenn kein anderes Kind sicher ist).

Keine Iteration: Die Entscheidung ist monoton (wer mit UVG hilfebedürftig ist, ist es ohne erst recht), und die **Höhe** des UVG hängt an keiner Leistung. Greift im ersten Lauf das Wahlrecht nach § 6a Abs. 1a, laufen zwei weitere Läufe (KiZ-Weg mit UVG, NG-Weg ohne UVG), siehe 4.1. Im zweiten Lauf nach `'anspruch'` wird die Vermeidungsprüfung nicht neu entschieden (`kizWegVerneint`); das Monotonie-Argument gilt für die UVG-, nicht für die KiZ-Entscheidung.

**Fallback für eine echte zyklische Regel** (weiterhin dokumentiert, nicht implementiert): erste Runde ohne Anrechnung, zweite mit den Beträgen der ersten, Vermerk in `datenluecken`.

### 6.3 Was bewusst nicht hier liegt

- § 6a Abs. 3 S. 4 BKGG (kein KiZ für ein Kind, dessen möglicher UVG nicht geltend gemacht wird): angenommen, ein bejahter UVG wird beantragt — Kommentar in `kinderzuschlag.rules.ts`.
- Kindergeld-Überschuss zum Elternteil (FW Rz. 11.40, Recherche TV 6) und gewöhnlicher Kindesunterhalt beim Wohngeld (§ 14 Abs. 2 Nr. 19 WoGG): außerhalb von Modul 5, getrennt verfolgt.

### 6.4 Grundsicherung (SGB XII) vor Neuer Grundsicherung

`MODULE` führt `grundsicherung` vor `buergergeld`. Die NG bekommt `Berechnungseingabe.sgb12ImHaushalt`: wer einen Betrag über 0 hat (`empfaengerIds`) und ob das SGB-XII-Ergebnis unsicher ist (`unsicher`, dann steht ein Hinweis in der Begründung). Daraus folgen die Fälle A, B und C in [buergergeld.md 1](module-specs/buergergeld.md). Ein Zyklus entsteht nicht: Die Grundsicherung berechnet den Überschuss eines SGB-II-Partners selbst und fragt nicht nach dem NG-Ergebnis.

**Kinderzuschlag**: Bekommt ein Elternteil oder ein Kind, für das der KiZ gerechnet ist, SGB XII, wird der KiZ Grenzbereich mit Hinweis auf die Familienkasse. § 6a BKGG regelt den Fall nicht ausdrücklich; wir erfinden keine Regel.

### 6.5 BAföG als Einkommen

`mitBafoegBetrag()` ersetzt die `teilbetraege` des BAföG durch den anrechenbaren Teil: nie § 14b, beim Wohngeld nur der Zuschuss.

Ist der Betrag offen (Spanne, offener Zugang, nicht prüfbar), rechnet jedes Ziel mit dem, was mindestens sicher ist (meist 0). `erklaereBafoeg()` rechnet mit dem Höchstbetrag nach: Kippt die Aussage, wird sie `vielleicht`, sonst steht ein Hinweis dabei. Beginnt die Ausbildung später, zählt heute nichts; nur ein Hinweis.

Ausgeschlossene Studierende bei der NG: Bedarf und Einkommen bleiben draußen, nur der Überschuss über den eigenen SGB-II-Bedarf zählt bei den anderen (wie Altersrentner, 6.4). **Eigene Auslegung**, das Gesetz regelt die Rechnung nicht. Bleibt niemand übrig, ist die NG `nein` mit Hinweis auf § 27 SGB II.

### 6.6 Elterngeld

Wirkt nur, wenn Elterngeld ausgewählt und beantwortet ist (`Modulausgabe.elterngeldWirkung`); sonst bleiben die anderen sieben Ergebnisse gleich (eigener Test). Ziele: alle außer dem WBS, dort steht nur ein Hinweis. Elterngeld hängt an nichts und läuft deshalb zuerst.

- **Betrag**: die Mitte der Spanne abzüglich Freibetrag. Kommt an einem Ende der Spanne ein anderer Status heraus, wird das Ziel Grenzbereich.
- **Lohn daneben** (`zaehltElterngeld`): Ohne Arbeit während des Bezugs ersetzt Elterngeld das eingetragene Einkommen aus Arbeit, samt Sonderzahlungen und 30 % nach § 16 WoGG. Das stimmt für den alten Lohn und für schon eingetragenes Elterngeld. Mit Arbeit wird es nur addiert, wenn der eingetragene Netto-Lohn dem während des Bezugs entspricht (± 50 €, Produktannahme). Sonst bleibt das Ergebnis ohne Elterngeld, der Text sagt es und nennt die Korrektur.
- **Unsicher** (Anspruch oder Höhe offen): nichts eingerechnet, Text, Grenzbereich, wenn Mindest-, mittlerer oder Höchstbetrag den Status ändert.
- **UVG**: Der Betrag springt bei 600 €. Ändert er sich an einem Ende der Spanne, wird das Ergebnis Grenzbereich. Ein Hinweis steht nur, wo Elterngeld etwas ändert (ebenso SGB XII, BAföG).
- **Elterngeld → BAföG → andere**: Weitergegeben wird das BAföG nach Elterngeld. Ist Elterngeld unsicher oder kippt BAföG, reicht `bafoegWirkung` vom niedrigsten bis zum höchsten möglichen Betrag.
- ponytail: Beim Prüfen der Spannenenden bleiben UVG und BAföG auf ihrem Wert zur Mitte.

## 7. Auswirkung auf die Modul-Specs

- **[wohngeld.md](module-specs/wohngeld.md)**: kein Feld für den Bezug anderer Leistungen; Modul rechnet immer unabhängig.
- **[kinderzuschlag.md](module-specs/kinderzuschlag.md)**: liefert den vollen, unkorrigierten Anspruch; Vorrangentscheidung trifft der Orchestrator.
- **[buergergeld.md](module-specs/buergergeld.md)**: muss Kindergeld in `anrechenbaresEinkommen` enthalten (siehe 4.1), damit die Vermeidungsprüfung nicht doppelt zählt.
- **[unterhaltsvorschuss.md](module-specs/unterhaltsvorschuss.md)**: Anrechnung beim Wohngeld ist hier zu spezifizieren, nicht im Wohngeld-Modul.

## 8. Teststrategie

Pflicht-Testfälle für den Orchestrator (jeder als eigener Unit-Test):

1. Vermeidungspaket deckt die Lücke → Neue Grundsicherung wird `nachrangig`, Wohngeld bleibt bestehen
2. Vermeidungspaket deckt die Lücke **nicht** → Kinderzuschlag wird `nachrangig`, Neue Grundsicherung bleibt, Wohngeld wird durch die Precedence-Rule `nachrangig`
3. Grenzfall `vermeidungspaket === bedarfsluecke` → Vermeidungspaket gewinnt
4. Nur Wohngeld ausgewählt → Systemgruppe wird trotzdem gerechnet, Report zeigt nur Wohngeld
5. Neue Grundsicherung mit `betrag > 0`, aber `voraussetzungenErfuellt === false` (Vermögen zu hoch) → Wohngeld wird **nicht** ausgeschlossen (Befund A6)
6. Reihenfolge-Regression: § 6a-Prüfung läuft vor den Precedence-Rules
7. `validierePrecedenceRules()` schlägt bei einer zyklischen Testregel fehl
8. Ein Modul mit `berechnungsart !== 'bedarfsdeckung'` (Elterngeld) wird von der Vermeidungsprüfung nicht angefasst
9. Gewinner-System `imGrenzbereich === true`, aber nicht berechtigt → **kein** Ausschluss, Verlierer bekommt `vorrangUnklar` (4.3)
10. § 6a-Paket aus beiden Leistungen → `nachrangigDurch === ['kinderzuschlag', 'wohngeld']`, `nachrangigGrund === 'vermeidung'`
11. Harter Ausschluss → `nachrangigDurch.length === 1`, `nachrangigGrund === 'ausschluss'`
12. Nur Kinderzuschlag ist berechtigt, Wohngeld nicht → `nachrangigDurch === ['kinderzuschlag']` (kein System nennen, das gar nichts beisteuert)
13. `validiereAnrechnungsRules()` schlägt bei einer zyklischen Testregel fehl (Abschnitt 6)
14. Neue Grundsicherung mit `voraussetzungenErfuellt === true`, aber `betrag === 0` (Lücke bereits geschlossen) → Vermeidungsprüfung greift **nicht**, NG wird nicht als `nachrangig` ausgewiesen (4.1)
15. Neue Grundsicherung `imGrenzbereich === true` → Vermeidungsprüfung greift nicht, Kinderzuschlag und Wohngeld bleiben unverändert
16. Gemischtes Paar: 166 + 816, 0 + 762, 416 + 14 (`grundsicherung.rules.test.ts`, TV 6)
17. SGB XII und Wohngeld: ganzer Haushalt, weitere Mitglieder, Wahl, Gleichstand; die NG des Partners geht nicht verloren (5.2)
18. Kinderzuschlag neben einem SGB-XII-Elternteil → `vielleicht`
19. Studium und Ausbildung (5.3): allein, Paar, mit Kleinkind, mit arbeitendem Partner, Kind bei den Eltern, Azubi, Rentner im Studium
20. Elterngeld (6.6, `elterngeld.rules.test.ts`): Freibeträge je Ziel, alter Lohn, unsicherer Betrag, UVG-Grenze 600 €, BAföG und Elterngeld für zwei Personen; nicht ausgewählt → alles bleibt gleich

## 9. Offene Punkte

- [x] `SCHWELLENWERT_VIELLEICHT` — **entschieden (SPEC v0.5)**: einheitlicher Default im Konstanten-Set, pro Modul überschreibbare Bezugsgröße, neues Feld `imGrenzbereich` auf `ModuleCalculation` ([SPEC.md 6.3.1](../SPEC.md#631-grenzbereich-und-schwellenwert_vielleicht))
- [x] Report-Text für `'nachrangig'` — **entschieden (v3)**: reiner Verweis ohne Betragsvergleich, zwei Textvarianten über `nachrangigGrund` (4.2, [SPEC.md 6.5.3](../SPEC.md#653-statusdarstellung-im-report))
- [x] Verhalten, wenn zwei Systeme derselben Gruppe beide im Grenzbereich liegen — **entschieden (v3)**: kein Ausschluss auf unsicherer Grundlage, `vorrangUnklar` im Report (4.3)
- [x] Zyklen in der Einkommensanrechnung — **entschieden (v3)**: Azyklizität als geprüfte Invariante, Näherung entfällt (Abschnitt 6)
- [x] Unterhaltsvorschuss-Anrechnung beim Wohngeld — **ausdetailliert** (§ 14 Abs. 2 Nr. 21 WoGG, 100 %, als Einkommen des Kindes): [unterhaltsvorschuss.md](module-specs/unterhaltsvorschuss.md) Abschnitt 7. Damit ist die Regeltabelle aus Abschnitt 6 nicht mehr leer — und sie ist azyklisch, die Assertion läuft durch
- [ ] Zwei weitere Einkommenspositionen beim Wohngeld erfassen, die § 14 Abs. 2 WoGG nennt und das Modell noch nicht kennt: Nr. 20a Unterhalt vom geschiedenen oder getrennt lebenden Ehegatten, Nr. 27 Ausbildungsförderung zur Hälfte
