# Design System

Teil von: [SPEC.md](../SPEC.md) — setzt 6.5.3 (Statusdarstellung) und 6.5.4 (Betragsart) um
Stand: v2 (2026-12-14) — dunkel zuerst, kräftiger Akzent, Bewegung erlaubt. v1 (2026-09-08) war hell, warm und unbewegt.
Tokens und Komponenten: [`apps/web/src/index.css`](../apps/web/src/index.css) · Visuelle Referenz: Design-Canvas (Artefakt)

Tailwind v4, CSS-first. Kein `tailwind.config.js` — alles steht in `index.css`.

## 1. Haltung

Die Menschen, die diese App benutzen, sind oft jung: Studierende, Auszubildende, junge Familien. Sie tun es unter finanziellem Druck — am Telefon, nebenbei, abends.

**Jung und klar** heißt: dunkel wie die Apps, die sie sonst benutzen, eine Farbe, die etwas will, und eine Schrift mit Haltung. **Ermutigend** heißt weiterhin: der nächste Schritt ist immer sichtbar. Verboten bleiben zwei Register — die Distanz eines Behördenformulars und die Betulichkeit einer Wohlfühl-App.

Drei Sätze, aus denen sich der Rest ableitet — unverändert seit v1:

1. **Der Fehler liegt nie beim Nutzer.** „Uns fehlen für dein Bundesland die Werte", nicht „deine Angaben reichen nicht".
2. **Ein Prüfergebnis ist kein Fehler.** „Kein Anspruch" ist eine Auskunft. Deshalb kommt in keinem Ergebnis Rot vor.
3. **Was unsicher ist, wird als unsicher gezeigt.** Keine Zahl, die belastbarer aussieht, als sie ist.

## 2. Farbe

### 2.1 Barrierefreiheit ist gerechnet, nicht geschätzt

Zielniveau ist **WCAG 2.1 AA**, verbindlich. Jeder Farbwert in `index.css` trägt sein Kontrastverhältnis als Kommentar — und **`apps/web/src/kontrast.test.ts` rechnet alle Paarungen bei jedem Testlauf nach**, direkt aus den Tokens. Eine Farbe, die nicht trägt, macht den Build rot.

Erreicht (v2): alle Textfarben ≥ 4,5:1 gegen Seitenfläche und Karte, die meisten über 9:1; Ränder bedienbarer Elemente ≥ 4,6:1 (WCAG 1.4.11 verlangt 3:1); Pillentext auf seiner Fläche ≥ 7,5:1.

### 2.2 Die Marke darf keine Statusbedeutung tragen

Die Statusrollen belegen Grün, Amber und Blau, Rot gehört den Eingabefehlern. `--color-brand` ist deshalb **Orchideen-Pink** (`#ff5fc1`) — kräftig, jung, und semantisch frei. Das Fehler-Rot ist bewusst ins Orange gezogen (`#ff8c6b`), damit es neben dem Pink nicht verwechselt wird. Schaltflächen tragen dunklen Text auf Pink (6,7:1).

Die Seitenfläche ist tiefes Aubergine (`#16112a`), kein Schwarzgrau: Die Dunkelheit hat eine Farbe, und das Pink sitzt darauf ohne zu flirren.

### 2.3 Rot hat genau eine Aufgabe

`--color-error` erscheint ausschließlich bei **Eingabefehlern in Formularen**. In keiner Ergebniskarte, unter keinem Status. Der Status `nein` trägt die neutrale Rolle.

Diese Regel ist leicht zu brechen, ohne es zu merken: Der erste Entwurf des Design-Systems hatte ausgerechnet auf der Karte, die diese Regel erklärt, einen roten Rand.

### 2.4 Vier Rollen für fünf Status

Die Rolle hängt **nicht allein am Status**. Bei `nachrangig` entscheidet der Grund mit:

| Status           | Grund        | Rolle        | Warum                                                  |
| ---------------- | ------------ | ------------ | ------------------------------------------------------ |
| `ja`             | —            | `ja`         | Anspruch wahrscheinlich                                |
| `vielleicht`     | —            | `vielleicht` | Grenzbereich, Antrag lohnt sich                        |
| `nein`           | —            | `neutral`    | Auskunft, kein Fehler                                  |
| `nachrangig`     | `ausschluss` | `neutral`    | eine Einschränkung: „daneben gibt es kein Wohngeld"    |
| `nachrangig`     | `vermeidung` | **`ja`**     | eine gute Nachricht: „dein Bedarf ist bereits gedeckt" |
| `nicht_pruefbar` | —            | `info`       | die Lücke liegt bei uns                                |

```ts
export type Rolle = 'ja' | 'vielleicht' | 'neutral' | 'info';

export function statusRolle(status: EligibilityStatus, grund?: 'ausschluss' | 'vermeidung'): Rolle {
  switch (status) {
    case 'ja':
      return 'ja';
    case 'vielleicht':
      return 'vielleicht';
    case 'nein':
      return 'neutral';
    case 'nicht_pruefbar':
      return 'info';
    case 'nachrangig':
      return grund === 'vermeidung' ? 'ja' : 'neutral';
  }
}
```

Die Rolle geht als `data-rolle` an den Karten-Container; `.ergebnis` und `.status-pille` leiten Fläche, Rand und Akzent daraus ab. Damit ist die Zuordnung an genau einer Stelle im Code und nicht in jeder Komponente neu.

### 2.5 Farbe trägt nie allein

Jeder Status führt **Icon und Textlabel**. Für Farbfehlsichtigkeit, für schlechte Displays, für grelles Tageslicht auf dem Weg zum Amt. Die Klasse `.status-pille` enthält deshalb nur die Farbgebung — das Icon steht als eigenes SVG daneben und ist nicht optional.

Icons sind Inline-SVG auf 24er-Raster, Strichstärke 1,75, nie Emoji. Der Satz ist bewusst unterscheidbar auch ohne Farbe: Häkchen (`ja`), Waage (`vielleicht`), Minus im Kreis (`nein` — kein X, X liest sich als Fehler), Pfeil im Kreis (`nachrangig`), Fragezeichen (`nicht_pruefbar`).

## 3. Schrift

**Bricolage Grotesque** für Überschriften und Beträge, **Atkinson Hyperlegible** für alles Übrige. Beide über Google Fonts, beide mit vollständigen Umlauten. Bricolage gibt der App ihre Stimme; Atkinson wurde vom Braille Institute für Lesbarkeit entworfen — I, l und 1 sowie 0 und O sind klar unterscheidbar, was bei Beträgen und Postleitzahlen zählt.

`--text-base` ist **18 px, nicht 16**. Beträge stehen in `--font-display`, Gewicht 800, mit `tabular-nums` (Utility `betrag`).

Keine Versalien-Labels: Zwischenüberschriften in Karten („Was jetzt zu tun ist") stehen in Satzschreibung in der Display-Schrift.

## 4. Bedienbarkeit

**48 px Mindestgröße** für jedes Bedienelement (Utility `bedienbar`, in `.btn` bereits enthalten). WCAG verlangt 44 — auf dem Telefon, mit klammen Händen, sind 48 die ehrlichere Zahl.

**Der Fokusring gilt global**, nicht als Opt-in-Klasse: `:focus-visible` in `@layer base`. Ein heller Ring (`--color-ink`) mit 3 px Abstand.

Warum nicht pink: Auf der pinken Schaltfläche wäre ein pinker Ring unsichtbar. Durch den Abstand liegt der helle Ring immer auf Seitenfläche oder Karte — dort 16,7:1 bzw. 15,0:1.

`prefers-reduced-motion` wird respektiert.

## 5. Sprache

| So                                          | Nicht so                                  |
| ------------------------------------------- | ----------------------------------------- |
| „Uns fehlen für dein Bundesland die Werte." | „Deine Angaben reichen nicht aus."        |
| „Was tatsächlich auf deinem Konto ankommt." | „Nettoerwerbseinkommen gemäß § 11 SGB II" |
| „Dein Bedarf ist gedeckt."                  | „Kein Anspruch (nachrangig)"              |

Du, nicht Sie. Aktiv, wo es geht. Fachbegriffe nur dort, wo sie auch auf dem Antragsformular stehen — dann aber genau so, damit man sie wiedererkennt.

**Fehlertexte nennen nie den eingegebenen Wert.** „5 Ziffern erwartet", nicht „'1234' ist keine gültige PLZ" — Fehlerobjekte landen in Protokollen ([architektur.md](architektur.md) 5.3, 11.2).

## 6. Farben ändern

Token in `apps/web/src/index.css` ändern, `npm test` laufen lassen. `kontrast.test.ts` prüft:

1. jede Textfarbe gegen `--color-surface` und `--color-card` — ≥ 4,5:1
2. Text auf `--color-muted` — ≥ 4,5:1
3. `--color-on-brand` auf Pink und auf dem Hover-Pink — ≥ 4,5:1
4. `--color-line-field` gegen beide Flächen — ≥ 3:1
5. jede Statusfarbe auf ihrer `-soft`-Fläche und `--color-ink` darauf — ≥ 4,5:1

Kommt eine neue Paarung dazu (etwa eine neue Fläche), gehört sie in die Liste im Test. Danach den Kommentar am Token nachziehen.

## 7. Bewegung — und was bewusst fehlt

**Bewegung antwortet auf etwas.** Schaltflächen geben beim Tippen kurz nach, der Fortschrittsbalken füllt sich, Felder und Karten wechseln ihre Randfarbe weich. Eine Kurve für alles: `--ease-weich`.

**Ein einziger inszenierter Moment:** Wenn das Ergebnis da ist, steigen die Ergebniskarten nacheinander auf (`@keyframes aufsteigen`). Platzhalter im Ladezustand bewegen sich nicht — Bewegung markiert, dass jetzt etwas Echtes da ist. Keine Einblend-Animation pro Abschnitt, kein Schimmer, kein Spinner.

`prefers-reduced-motion` schaltet alles ab, global in `@layer base`.

### 7.1 Das Kartenbrett (gebaut 2026-12-20)

Der zweite inszenierte Moment neben den Ergebniskarten, nur im Auswahlschritt, dem ersten des Wizards ([SPEC.md](../SPEC.md) 5.3).

- **Brett**: Raster statt Liste, zwei Spalten auf dem Telefon, drei ab 600 px (vom Nutzer so entschieden: neun Karten füllen das Raster, die Seite bleibt schmal). Karten behalten ihren Platz, auch wenn sie gewählt sind — springende Karten verlieren den Tastaturfokus.
- **Auswählen**: Die Karte hebt sich, kippt leicht und bekommt Markenrand und Häkchen. Abwählen legt sie zurück.
- **Hand**: Am unteren Rand sammeln sich die gewählten Karten klein als Fächer, dazu die Zahl („3 ausgewählt“). Der Fächer ist Schmuck (`aria-hidden`), die Zahl wird vorgelesen.
- **Austeilen**: Beim ersten Öffnen legen sich die Karten einmal kurz nacheinander aufs Brett, zusammen unter 600 ms. Beim Zurückblättern nicht noch einmal.
- **Technik**: CSS-Transitions und `transform`, keine Animationsbibliothek. Die Karten bleiben das `label` um eine Checkbox, siehe `Kartenbrett.tsx`.
- **Ohne Bewegung**: Bei `prefers-reduced-motion` bleiben Rand, Häkchen und Zahl. Nichts geht verloren.
- **Kontrast**: Neue Flächen und Illustrationsfarben kommen in `kontrast.test.ts`. Farbe trägt weiterhin nie allein (2.5).

**Helles Design als Option, dunkel als Standard.** Ein Schalter in der Fußzeile (seit 2026-12-20, oben steht „Meine Prüfungen“) („Helles Design“, `aria-pressed`) setzt `data-theme="light"` am `<html>`; die zweite Palette steht unter `:root[data-theme='light']` und überschreibt nur Farben. Pink trägt auf Weiß als Text nur 2,6:1, deshalb ist die Marke dort ein tieferes Magenta (`#c0157e`, Weiß darauf 5,8:1). `kontrast.test.ts` prüft beide Paletten mit denselben Paarungen.

Bewusst **nicht** nach `prefers-color-scheme`: Die meisten Telefone melden „hell“, das würde „dunkel zuerst“ aushebeln. Die Wahl liegt im `localStorage` (`eligibilitycheck.design`) — eine Design-Vorliebe ist keine Angabe; die Angaben selbst bleiben ausschließlich im `sessionStorage` ([architektur.md](architektur.md) 6.1). Ein Skript im `<head>` setzt das Design vor dem ersten Bild.

Die **Druckansicht** stellt in beiden Designs die Tokens auf Schwarz auf Weiß um.

**Kein Icon-Set als Abhängigkeit.** Fünf Statusicons plus eine Handvoll Bediensymbole sind als Inline-SVG billiger als ein Paket.

## 8. Offene Punkte

- [x] **Fehlerseiten** (`pages/Fehlerseiten.tsx`): unbekannte Adresse als Catch-all-Route („Diese Seite gibt es nicht.“), Absturz als `errorElement` der Wurzelroute („Hier ist etwas schiefgelaufen.“, Neu laden / Startseite). Beide im normalen Rahmen, beide ohne technische Details — die Fehlermeldung wird nie angezeigt, sie kann Angaben enthalten. Kein Versprechen, dass Angaben erhalten sind: Stürzt der Report ab, hat er den Speicher schon geleert
- [ ] Kontobereich: Dialog auf der Report-Seite, Liste gespeicherter Haushalte, Konto löschen — kommt mit Schritt E ([PROJEKT.md](../PROJEKT.md) 8)
- [x] Kartenbrett: je Leistung eine Illustration als Inline-SVG (`SystemBild.tsx`). Vier Rollen statt Farbwerte, alle aus Tokens; auf gewählten Karten wechselt der Grund auf die Markenfarbe (7.1)
- [ ] Leerzustände: gespeicherte Prüfungen, wenn noch keine da ist
- [x] Ladezustand des Reports — ohne Spinner und ohne Schimmer (7): gleiche Überschrift, Statuszeile als `role="status"`, je ausgewählter Leistung eine Platzhalterkarte mit ihrem Namen, `aria-busy` bis zum Ergebnis. Die Seite steht schon in ihrer späteren Form da, nichts springt
- [ ] Der Hinweis auf einen veralteten Rechtsstand ([architektur.md](architektur.md) 12.2) braucht eine eigene Darstellung
- [x] **Druckansicht des Reports** — **entschieden**: eigene Druckansicht über `@media print`, **ohne Login und ohne serverseitige PDF-Erzeugung**. Wer will, druckt sie oder speichert sie über den Browser als PDF. Begründung: Eine serverseitige PDF-Erzeugung hielte den vollständigen Haushalt samt Finanzdaten für die Dauer des Renderings im Speicher — für einen Komfortgewinn, den der Browser ohnehin bietet. Inhalt der Druckansicht: alle Ergebniskarten, die Unterlagen-Checkliste je Anspruch, die zuständigen Stellen, Rechtsstand und Disclaimer. Ohne Navigation, ohne Schaltflächen, schwarz auf weiß lesbar
- [x] Druck-Stylesheet (`@media print` am Ende von `index.css`): Grundschrift 12px statt 18px, Flächen werden zu Linien, Karten mit `break-inside: avoid`, Statuspille schwarz umrandet mit Icon und Text. Seitenrahmen über die Klasse `nur-bildschirm`, nicht über `header` — die Ergebniskarten haben selbst ein `<header>`. „Auch geprüft“ wird per `beforeprint`/`afterprint` aufgeklappt, auch bei Strg+P. Druckzeile „Erstellt am …“ über `nur-druck`
- [ ] Icon-Satz vollständig zeichnen (bisher nur die fünf Statusicons)
