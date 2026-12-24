# Zugute — Brand Analysis, Naming & Visual Identity

> **Status:** Brand name decided (**Zugute**) — logo, PWA icon suite, web manifest, and user-facing copy implemented (2026-12-24). Technical rename done the same day: GitHub repo `jonas-fink/zugute`, npm scopes `@zugute/*`, storage keys `zugute.*`, Docker image `ghcr.io/jonas-fink/zugute`, Tailnet host `zugute`. Only the `MONGODB_DB` default stays `eligibilitycheck`, so existing data keeps working.

---

## 1. Executive Summary

Although no formal branding document existed until now, the codebase already embodies an **unusually cohesive, sharp, and human brand identity**. Everything—from the dark-aubergine + orchid-pink palette and expressive display typography down to the _Du_ microcopy, privacy-first architecture, and interactive card-deck selection—points toward one clear positioning:

> **A young, honest, stigma-free companion that helps people in Germany find out whether applying for state benefits is worth it—without bureaucratic intimidation or patronizing cheerfulness.**

The single element that actively works against this identity is the current working name: **`EligibilityCheck`**. It reads like a US healthcare-insurance API or a developer repo title rather than a German consumer app for students, apprentices, young families, and households under financial pressure.

---

## 2. Current Brand Identity (Interpreted from Code)

### 2.1 Product Essence & Scope

- **Core promise:** _"Steht dir Geld zu, das du nicht beantragst?"_ / _"Lohnt sich ein Antrag?"_ (`apps/web/src/shared/locales/de.json`, `apps/web/index.html`)
- **What it actually does:** Calculates realistic, law-grounded eligibility estimates across **9 German benefit systems** (Grundsicherung SGB XII, Neue Grundsicherung SGB II, Wohngeld, Kinderzuschlag, BAföG, Berufsausbildungsbeihilfe [BAB], Elterngeld, Unterhaltsvorschuss, Wohnberechtigungsschein [WBS]) plus **3 follow-up entitlements** (Studienstarthilfe, Bildung und Teilhabe, Rundfunkbeitrag-Befreiung), resolves inter-system priority/offset rules centrally, and links directly to official online applications and local offices via PVOG.
- **Privacy & independence:** Operated independently (not a government portal), open-source (MIT), zero tracking/session replay, completely anonymous by default (`sessionStorage` only—data disappears when the tab closes), with optional AES-256-GCM encrypted accounts.

### 2.2 Target Audience & Context of Use

Directly stated in `docs/design-system.md`:

- **Primary users:** Often young—**students, apprentices (Azubis), young families**—alongside single parents, low-income earners, and seniors checking Grundsicherung.
- **Emotional context:** Used **under financial pressure, on a smartphone, on the side, in the evening**.
- **Design implication:** Every interaction must feel calm, fast, legible on small screens, and completely free of shame.

### 2.3 Brand Pillars & Attitude (_Haltung_)

Synthesized from `docs/design-system.md` (Section 1) and `PROJEKT.md` (Section 4):

| Pillar                              | Expression in Product                                                                                                                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Young & Clear (_Jung und klar_)** | Dark-first UI like modern consumer apps; a bold, unapologetic accent color; expressive yet legible typography.                                                                                                                                           |
| **Encouraging, Never Patronizing**  | Always shows the concrete next step (`Was jetzt zu tun ist`, direct official links, document checklists). Explicitly forbids both **bureaucratic distance** (_Behördenformular_) and **patronizing wellness fluff** (_Betulichkeit einer Wohlfühl-App_). |
| **User Dignity First**              | _"Der Fehler liegt nie beim Nutzer."_ & _"Ein Prüfergebnis ist kein Fehler."_ Red never appears on result cards; _"Voraussetzungen nicht erfüllt"_ uses a neutral circle-minus icon, never an X.                                                         |
| **Radical Honesty**                 | _"Was unsicher ist, wird als unsicher gezeigt."_ Prefers an honest `nicht_pruefbar` or explicit Euro range over false precision; surfaces outdated legal constants openly.                                                                               |
| **Privacy as Architecture**         | _"Datensparsamkeit als Architektur, nicht als Vorsatz."_ Anonymous checks cannot store data because no storage path exists.                                                                                                                              |

### 2.4 Voice & Copy Style

Evidence from `apps/web/src/shared/locales/de.json` and `apps/api/src/services/mail.service.ts`:

- **Informal _Du_, active, everyday German:** _"Wer wohnt bei dir?"_, _"Was kommt monatlich herein?"_, _"Was tatsächlich auf deinem Konto ankommt."_
- **Zero legalese unless needed for recognition:** Official terms appear only where users must recognize them on actual agency forms.
- **Calm, reassuring error & email tone:** _"Der Fehler liegt bei uns, nicht an deinen Angaben."_ Never echoes sensitive user input into errors or logs.
- **Playful only at entry, serious at results:** The opening card deck (_Kartenbrett_) makes choosing benefits tactile and approachable; income, health, and result pages stay quiet and respectful.

### 2.5 Visual Identity System (`docs/design-system.md` v2 & `apps/web/src/index.css`)

- **Color Palette (Dark-first, WCAG 2.1 AA mathematically verified by `kontrast.test.ts`):**
  - **Surfaces (Dark — default):** Deep Aubergine `#16112a` (surface), `#211a3b` (card), `#2b2350` (muted) — deliberately tinted dark, not cold gray-black.
  - **Surfaces (Light — opt-in):** Soft Lavender-White `#faf7ff` (surface), `#ffffff` (card), `#f1ecfa` (muted).
  - **Brand Accent:** **Orchid Pink `#ff5fc1`** (hover `#ff8ad2`, ink `#16112a`) in dark mode; **Deep Magenta `#c0157e`** (hover `#a10f69`, ink `#ffffff`) in light mode. Chosen specifically so the brand color carries **zero status semantics** (green = likely eligible `#5be3a0`, amber = worth checking `#ffc857`, neutral lavender `#cbc4e4`, info blue `#7ec8ff`, orange-red `#ff8c6b` strictly reserved for form input errors).
- **Typography:**
  - **Display & Euro figures:** `Bricolage Grotesque` (500–800, tight tracking `-0.02em`/`-0.03em`, `tabular-nums`) — gives the app contemporary warmth and personality.
  - **Body & UI:** `Atkinson Hyperlegible` (400/700, Braille Institute) at an unusually generous **18px base size** — distinguishes `I/l/1` and `0/O` for ZIP codes and Euro amounts.
- **Illustration & Iconography Style:**
  - **Card illustrations (`SystemBild.tsx`):** Geometric, flat-fill + bold rounded-stroke (`stroke-width: 5`, `round` caps/joins) inline SVGs mapped onto 4 semantic color roles (`fa/fb/fc/fg`), inverting cleanly onto the Orchid Pink fill when selected.
  - **UI icons (`StatusIcon.tsx`, `DesignSchalter.tsx`):** Minimalist 24×24 inline SVGs, `stroke-width: 1.75`, rounded caps/joins, never emojis.
- **Shape & Motion:**
  - Soft radii (`12px` controls, `20px` cards, pill buttons `9999px`), 48px minimum touch targets, single easing curve `--ease-weich: cubic-bezier(0.2, 0.8, 0.2, 1)`, full `prefers-reduced-motion` support.

### 2.6 Current Brand Touchpoints & Visual/PWA Gaps

**Where `EligibilityCheck` currently appears:**

| Layer                      | Locations                                                                                                                                                                                                                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User-facing UI**         | `apps/web/index.html` (`<title>`), `apps/web/src/shared/locales/de.json` (`app.titel`, print footer `report.erstelltAm`, consent text `einwilligung.zustimmung` — note: changing consent text requires bumping `EINWILLIGUNG_VERSION`), `apps/web/src/layout/Layout.tsx` (header text link) |
| **Transactional emails**   | `apps/api/src/services/mail.service.ts` (`GRUSS`, inactivity deletion notice)                                                                                                                                                                                                               |
| **Client storage & locks** | `eligibilitycheck.design` (`localStorage`), `eligibilitycheck.wizard` (`sessionStorage`), `eligibilitycheck.erneuern` (Web Locks API)                                                                                                                                                       |
| **Backend & packages**     | `MONGODB_DB` default (`eligibilitycheck`), npm workspace scopes (`@eligibilitycheck/*`), repo docs (`README.md`, `PROJEKT.md`, `SPEC.md`)                                                                                                                                                   |

**Current Visual & PWA Gaps:**

1. **No logo mark:** `<header>` renders plain text (`app.titel`) with no mark or visual anchor.
2. **Placeholder favicon only:** `apps/web/index.html` uses an inline `data:image/svg+xml` checkmark inside an Orchid Pink rounded square (`#ff5fc1` + `#16112a` stroke).
3. **No PWA manifest or installable assets:** No `apps/web/public/` directory, no `manifest.webmanifest`, no `apple-touch-icon` (180×180), no `192×192` / `512×512` standard or maskable PNG icons, and no `favicon.ico` fallback.
4. **No Open Graph / social-sharing metadata:** Links shared in WhatsApp, Telegram, or social feeds have no `og:title`, `og:description`, or preview image.

---

## 3. Critique of the Current Name: `EligibilityCheck`

| Issue                            | Why It Hurts the Product                                                                                                                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Language & spelling barrier**  | 100% of users, copy, and laws are German. _"Eligibility"_ is awkward to spell, pronounce, and type on a phone for many German speakers—especially under stress.                                                                          |
| **Tone mismatch**                | Sounds like a corporate B2B compliance tool or US health-insurance verification service (where _"Eligibility Check"_ is standard medical billing jargon), clashing sharply with the warm, informal _Du_ voice and Orchid Pink aesthetic. |
| **Zero search/brand ownability** | Searching `"EligibilityCheck"` or `"Eligibility Check"` returns Microsoft PC Health Check, UK credit-card pre-checkers (Zopa, Barclaycard), US Medicaid/insurance tools, and visa portals. Impossible to own organically.                |
| **PWA home-screen friction**     | At 16 characters, `EligibilityCheck` truncates awkwardly on iOS and Android home screens (`EligibilityCh…`).                                                                                                                             |

---

## 4. German Competitive Landscape (Naming Context)

Before proposing names, existing German social-benefit portals and adjacent civic-tech tools were mapped to ensure clear differentiation:

- **Die Sozialplattform** (`sozialplattform.de`) — Official federal/state portal with _Sozialleistungsfinder_.
- **wasdirzusteht.de** — Independent German _Förder-Check_ portal with plain-language info & AI assistant (_HELPI_).
- **Amtly** (`amtly.app`) — Independent browser-based _Anspruchs-Lotse_.
- **SozialCheck** (`sozial-check.de`) — Independent orientation portal for social benefits.
- **Amtsklar** (`amtsklar.de` in DE, `amtsklar.app` in AT) — Bureaucratic letter/notice translation & DIN-5008 drafting platforms.
- **Official single-benefit portals:** `bafoeg-digital.de`, `wohngeld.bund.de`, `familienportal.de` (KiZ-Lotse), `jobcenter.digital`.

**Strategic takeaway:** Avoid bureaucratic prefixes (_Sozial-_, _Förder-_, _-Lotse_, _-Rechner_, _Amtly_-like `-ly` suffixes) and avoid anything sounding like an official government agency (since this is an independent, non-binding private project).

---

## 5. Vetted Alternative Name Proposals

All candidates below were checked via web search for competing apps, active German/DACH websites, and confusing namesakes **before** inclusion. Every candidate is short enough for a clean PWA home-screen icon (`short_name` ≤ 12 chars), free of umlauts (clean domains), and easy to pronounce in German.

### Quick Comparison

| Name            | Length | Direction / Vibe                                                 | Domain & Conflict Check                                                                                                                                                 | Best Fit If You Want…                                                         |
| --------------- | ------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Zugute**      | 6      | Warm, dignified German word (_„kommt dir zugute“_)               | **Clean.** No competing app or benefits site (`zugute.de` unused/for sale; `.app` clean).                                                                               | A warm, memorable, zero-stigma consumer brand that ages gracefully.           |
| **Antragsklar** | 11     | Direct & crystal-clear (_„Lohnt sich ein Antrag?“_)              | **Clean.** No established brand/portal on `.de` or `.app`. _(Neighbors: `antragscheck.de` [care-law firm], `amtsklar.de` [letters].)_                                   | Instant clarity on what the app does with zero explanation needed.            |
| **Ohneamt**     | 7      | Bold, rebellious, young (_check without going to the Amt first_) | **Clean.** No apps, portals, or brands found on `.de` or `.app`.                                                                                                        | Maximum punch & attitude matching the dark-aubergine + Orchid Pink vibe.      |
| **Anrecht**     | 7      | Dignified, calm, rights-based (_your legal right, not charity_)  | **Clean in civic/consumer tech.** No consumer app on `.de`/`.app`. _(Unrelated regional finance advisor: `anrecht-investment.de`.)_                                     | Calm, stigma-free authority that works equally well for students and seniors. |
| **Klartrag**    | 8      | Modern coinage (_klar_ + _Antrag_ / _tragfähig_)                 | **Clean.** No competing brands. _(Unrelated phonetic neighbors: `klartakt.app` [language], `klartrade.de` [refurbished phones].)_                                       | A distinctive, ownable fintech-style brand name with zero generic SEO noise.  |
| **Stehtzu**     | 7      | Empowering, echoes hero copy (_„Steht dir Geld zu?“_)            | **Clean on exact name** (`.de`/`.app` uncontested). _(Caution: direct competitor `wasdirzusteht.de` uses the longer phrase; Congstar ran a 2022 `#stehtdir` campaign.)_ | Tight alignment with the existing hero headline and active _Du_ energy.       |
| **Dirzu**       | 5      | Ultra-short minimalist coinage (_„steht dir zu“_ / _„für dich“_) | **Clean in DACH.** No German apps or portals found. _(Unrelated: Lithuanian word „diržu“ = belt.)_                                                                      | A sleek 5-letter app name that looks iconic in `Bricolage Grotesque`.         |

### Detailed Profiles

#### 1. **Zugute** _(Top Recommendation — Warm & Distinctive)_

- **Meaning:** Derived from _"etwas kommt dir zugute"_ (something works to your benefit / goes to you).
- **Why it fits the code's identity:** Effortlessly hits the narrow sweet spot forbidden-register rule in `docs/design-system.md`: warm without being patronizing, serious without sounding like a government form. Works just as naturally for an 18-year-old Azubi checking BAB as for a 67-year-old checking Grundsicherung.
- **Visual & PWA fit:** 6 letters (`zugute` / `Zugute`) look balanced and editorial in `Bricolage Grotesque`, with strong icon potential (e.g., an abstract `Z` mark or stylized card/check emblem in Orchid Pink on Deep Aubergine).
- **Competitor check:** No competing German social-benefit app, platform, or startup found. `zugute.de` is currently parked/for sale; `zugute.app` has no active product.

#### 2. **Antragsklar** _(Top Recommendation — Clearest Function)_

- **Meaning:** Directly translates the app's subtitle (_"Lohnt sich ein Antrag?"_) into one crisp compound word: clear on whether to apply.
- **Why it fits the code's identity:** Mirrors the _"jung und klar"_ design principle and immediately explains the product to someone clicking a shared link in WhatsApp or Reddit (`r/Finanzen`, `r/Studium`).
- **Visual & PWA fit:** 11 characters—fits on mobile home screens without truncation. Pairs naturally with a clean typographic wordmark + geometric check/card mark.
- **Competitor check:** No active portals or brands under `antragsklar.de` or `antragsklar.app`. Note adjacent names `antragscheck.de` (a law firm handling nursing-care inactivity lawsuits) and `amtsklar.de` (DIN-5008 letter generator).

#### 3. **Ohneamt** _(Boldest & Most Memorable for Young Users)_

- **Meaning:** Literally _"without the agency"_—capturing the exact relief of checking your rights privately at 11 PM on your phone without booking an appointment or facing paperwork first.
- **Why it fits the code's identity:** Matches the dark-first + Orchid Pink `#ff5fc1` aesthetic better than almost any other name; instantly communicates independence (nobody will mistake it for a government site).
- **Trade-off to consider:** Users _do_ ultimately submit their applications to an Amt (via the app's official links), so the subtitle should frame it as _"Erst mal ohne Amt prüfen."_
- **Competitor check:** Completely clean—no active apps, websites, or brands found.

#### 4. **Anrecht** _(Most Dignified & Stigma-Free)_

- **Meaning:** _"Entitlement / rightful claim."_ Shifts the emotional frame from asking for help to checking what is legally yours.
- **Why it fits the code's identity:** Resonates deeply with _"Ein Prüfergebnis ist kein Fehler"_ and _"Der Fehler liegt nie beim Nutzer."_ Short (7 letters), grounded, and credible for both young people and older households.
- **Trade-off to consider:** Slightly more serious/editorial than playful; pairs well with a softer, modern visual mark so it doesn't feel overly legalistic.
- **Competitor check:** Clean in civic-tech and consumer apps (`anrecht.de` and `anrecht.app` have no established consumer product). Only an unrelated regional investment advisor (`anrecht-investment.de`) exists.

#### 5. **Klartrag** _(Most Ownable Brand Coinage)_

- **Meaning:** Portmanteau of _klar_ (clear) + _Antrag_ (application) / _tragfähig_ (viable/supporting).
- **Why it fits the code's identity:** Crisp, modern, and uniquely ownable in search engines—zero confusion with generic dictionary terms.
- **Trade-off to consider:** As a coined word, its meaning is slightly less immediate on cold contact than `Antragsklar` or `Zugute` (relies on the tagline _"Lohnt sich ein Antrag?"_).
- **Competitor check:** Completely clean; only distant, unrelated phonetic neighbors (`klartakt.app` language app, `klartrade.de` refurbished phones).

#### 6. **Stehtzu** _(Closest to Existing Hero Copy)_

- **Meaning:** Compressed form of _"Steht dir Geld zu?"_—active, empowering, informal.
- **Why it fits the code's identity:** Feels like the natural title of the current landing page (`Start.tsx`).
- **Trade-off to consider:** While `stehtzu` itself has no active product, the direct German competitor **`wasdirzusteht.de`** occupies the same lexical territory, so brand differentiation could be slightly harder over time.

#### 7. **Dirzu** _(Ultra-Minimalist 5-Letter Option)_

- **Meaning:** Ultra-short contraction of _"steht dir zu"_ / _"für dich"_.
- **Why it fits the code's identity:** Unmistakably consumer-app energy (5 letters), super clean on a PWA home screen, bold in `Bricolage Grotesque`.
- **Trade-off to consider:** Abstract without tagline context; needs a strong logo and subtitle to communicate its purpose on first impression.
- **Competitor check:** Clean in German/DACH web and app results.

---

### Candidates Investigated & Rejected During Vetting

The following names were explicitly checked and **ruled out** due to existing competitors, products, or confusing collisions:

| Rejected Candidate    | Reason Ruled Out                                                                        |
| --------------------- | --------------------------------------------------------------------------------------- |
| **Amtsklar**          | Active competing/adjacent platforms on both `amtsklar.de` (DE) and `amtsklar.app` (AT). |
| **Zusteht**           | Too close to direct competitor `wasdirzusteht.de` (German _Förder-Check_ portal).       |
| **Stehtdir**          | Used by Congstar's major `#stehtdir` brand campaign (2022).                             |
| **Sozialklar**        | Active social-benefits counseling practice (`sozialklar-beratung.de`).                  |
| **Antragscheck**      | Active law-firm service (`antragscheck.de`) for nursing-care claims.                    |
| **Klarfall**          | Active mobile logic-puzzle game (`klarfall.app`).                                       |
| **Wasdrin**           | Active nutrition-tracking app (`wasdrin.app` / `wasdrin.life`).                         |
| **Checkbar**          | APA Austria media-literacy platform (`checkbar.at`) + gastro apps (`checkbar.app`).     |
| **Klarwert**          | Volksbank wealth-management subsidiary (`klarwert GmbH`, `klarwert.com`).               |
| **Kassenklar**        | Club accounting software + popular German YouTube finance channel.                      |
| **Zuspruch**          | Bible app, church podcasts, and memorial site (`zuspruch.de`).                          |
| **Mitrecht**          | Immediately confused/auto-corrected to _Mietrecht_ (tenancy law portals).               |
| **Holbar**            | Collides with `holdbar.de` (coatings shop) and Scandinavian _Holdbar_ food apps.        |
| **Satzklar**          | Active German grammar-analysis tool (`satzklar.net`).                                   |
| **Vorcheck**          | Used-car inspection service (`vorcheck.de`) + colloquial police drug-test term.         |
| **Lohnt / Lohntsich** | Active fuel-price calculator (`lohnt.eu`) + famous BR/ARD series _"Lohnt sich das?"_.   |

---

## 6. Decided Brand: **Zugute** — Logo & PWA Asset Suite

**Chosen Name:** **Zugute** (derived from _„etwas kommt dir zugute“_ — 6 characters, warm, dignified, stigma-free, ideal for PWA home screens).

### 6.1 Logo Concept: The Parallel 45° "Z-Check" Monogram

- **Form:** A custom geometric **`Z`** whose lower bar sweeps upward at an exact **45° parallel diagonal** into a rising **checkmark (`✓`)**—communicating _Zugute_ and _eligible / works in your favor_ in one unmistakable silhouette.
- **Color discipline:** Uses **strictly brand + surface/ink tokens** (`--color-brand` + `--color-ink`), never green/amber/blue/orange-red—fully preserving `docs/design-system.md` Section 2.2 (_„Die Marke darf keine Statusbedeutung tragen“_).
- **Theme adaptation:**
  - **Dark Mode (default):** Orchid Pink (`#ff5fc1`) upper Z + Soft Lavender-White (`#f6f3ff`) rising check on Deep Aubergine (`#16112a` → `#231c40`).
  - **Light Mode (opt-in):** Deep Magenta (`#c0157e`) upper Z + Deep Ink (`#1d1733`) rising check on `#faf7ff` (via `apps/web/src/components/Logo.tsx` CSS tokens, guaranteed ≥ 4.5:1 by `kontrast.test.ts`).
- **Wordmark:** `Zugute` in `Bricolage Grotesque` Bold (`tracking-tight`), paired framelessly with the two-tone `<Logo />` mark in `apps/web/src/layout/Layout.tsx`.

### 6.2 Implemented Assets & Touchpoints

| Asset / File                                  | Purpose & Spec                                                                                                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/components/Logo.tsx`            | Theme-adaptive inline-SVG header mark (`var(--color-brand)` + `var(--color-ink)`), decorative (`aria-hidden="true"`).                                 |
| `apps/web/public/logo.svg`                    | Standalone transparent vector emblem for docs and external references.                                                                                |
| `apps/web/public/favicon.svg`                 | Optical-sized `64×64` SVG favicon on Deep Aubergine tile (`#16112a`) with subtle `#3a3160` border for dark-tab separation.                            |
| `apps/web/public/favicon.ico`                 | Multi-resolution legacy fallback (`16×16` + `32×32` PNG-in-ICO).                                                                                      |
| `apps/web/public/apple-touch-icon.png`        | `180×180` full-bleed opaque iOS home-screen icon (lets iOS apply its native squircle mask cleanly).                                                   |
| `apps/web/public/icons/icon-192.png`          | `192×192` standard rounded-square PWA icon (`purpose: "any"`).                                                                                        |
| `apps/web/public/icons/icon-512.png`          | `512×512` high-res standard PWA icon (`purpose: "any"`).                                                                                              |
| `apps/web/public/icons/icon-maskable-512.png` | `512×512` full-bleed maskable PWA icon (`purpose: "maskable"`) with mark centered inside the W3C 80% safe zone.                                       |
| `apps/web/public/manifest.webmanifest`        | German PWA Web App Manifest (`name: "Zugute — Lohnt sich ein Antrag?"`, `short_name: "Zugute"`, `display: "standalone"`, `#16112a` theme/background). |
| `apps/web/index.html`                         | Updated `<title>`, meta description, `apple-mobile-web-app-title`, favicon links, and manifest link.                                                  |
| `apps/web/src/shared/locales/de.json`         | Updated `app.titel`, print footer `report.erstelltAm`, and consent text `einwilligung.zustimmung`.                                                    |
| `packages/shared/src/gespeichert.ts`          | Bumped `EINWILLIGUNG_VERSION` to `'2026-12-24'` to reflect the updated consent wording.                                                               |
| `apps/api/src/services/mail.service.ts`       | Updated email sign-off (`GRUSS`) and inactivity notice from `EligibilityCheck` to `Zugute`.                                                           |

### 6.3 Remaining Technical Rename Scope (Optional / Separate)

Internal identifiers were intentionally left untouched so existing sessions, local preferences, tests, and workspace imports remain unaffected:

- npm workspace scopes (`@eligibilitycheck/*`), repo folder name, and `MONGODB_DB` default (`eligibilitycheck`)
- Client storage keys (`eligibilitycheck.design`, `eligibilitycheck.wizard`, `eligibilitycheck.erneuern`)
- Historical documentation headers (`README.md`, `PROJEKT.md`, `SPEC.md`)
