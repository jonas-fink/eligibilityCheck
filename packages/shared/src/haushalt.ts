import { z } from 'zod';
import { CentSchema, EuroAlsCentSchema } from './geld.js';

/**
 * Kern-Entitaet `Haushalt` (SPEC.md 6.2).
 *
 * Zwei Abweichungen von der Fassung in SPEC.md 6.2, beide bewusst:
 *  - Alle Geldbetraege heissen `...Cent` und sind ganzzahlig (konventionen.md 4).
 *  - Datumswerte sind ISO-8601-Strings, keine `Date`-Objekte (konventionen.md 5).
 */

// --- Bausteine ---------------------------------------------------------------

/** ISO-8601-Kalendertag, z. B. "2026-01-01". */
export const IsoDatumSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum im Format JJJJ-MM-TT erwartet')
  .refine((wert) => !Number.isNaN(Date.parse(wert)), { message: 'Datum existiert nicht' });

export const BUNDESLAENDER = [
  'BW',
  'BY',
  'BE',
  'BB',
  'HB',
  'HH',
  'HE',
  'MV',
  'NI',
  'NW',
  'RP',
  'SL',
  'SN',
  'ST',
  'SH',
  'TH',
] as const;
export const BundeslandSchema = z.enum(BUNDESLAENDER);
export type Bundesland = z.infer<typeof BundeslandSchema>;

/**
 * SPEC.md 6.2.2 — die massgebliche Hauptzuordnung. Die Booleans darunter
 * beschreiben ergaenzende Tatsachen (ein Rentner mit Minijob: 'rente' +
 * isEmployed), duerfen ihr aber nicht widersprechen.
 */
export const ErwerbsstatusPrimaerSchema = z.enum([
  'angestellt',
  'selbststaendig',
  'arbeitslos',
  'schulisch',
  'ausbildung',
  'studium',
  'rente',
  'elternzeit',
  'hausarbeitOderPflege',
  'sonstiges',
]);
export type ErwerbsstatusPrimaer = z.infer<typeof ErwerbsstatusPrimaerSchema>;

export const HaushaltstypSchema = z.enum([
  'alleinstehend',
  'alleinerziehend',
  'paarOhneKinder',
  'paarMitKindern',
]);
export type Haushaltstyp = z.infer<typeof HaushaltstypSchema>;

// --- Einkommen ---------------------------------------------------------------

/**
 * SPEC.md 6.2.1 — ein Einkommensbegriff reicht nicht. Die Mindesteinkommens-
 * grenze beim Kinderzuschlag ist eine Brutto-Grenze, die Bedarfsrechnung im
 * SGB XII eine Netto-Rechnung, der WBS rechnet mit bereinigtem Jahresbrutto.
 * Ein einzelnes Feld fuehrt zwangslaeufig zu falschen Vergleichen.
 */
export const EinkommenEingabeSchema = z
  .object({
    bruttoMonatlichCent: EuroAlsCentSchema.pipe(CentSchema),
    nettoMonatlichCent: EuroAlsCentSchema.pipe(CentSchema),
    arten: z.object({
      /** brutto; nur hierauf gelten die § 11b-Erwerbstaetigenfreibetraege */
      erwerbstaetigkeitCent: EuroAlsCentSchema.pipe(CentSchema),
      /**
       * brutto, gesetzliche Rente samt Betriebs- und Privatrente (Aufteilung: `rente` am
       * Mitglied). Im SGB XII nicht voll angerechnet: Freibetrag bei 33 Jahren
       * Grundrentenzeiten (§ 82a) und fuer zusaetzliche Altersvorsorge (§ 82 Abs. 4).
       */
      renteCent: EuroAlsCentSchema.pipe(CentSchema),
      kapitalertraegeCent: EuroAlsCentSchema.pipe(CentSchema),
      /** z. B. Vermietung, Elterngeld, Krankengeld */
      sonstigeCent: EuroAlsCentSchema.pipe(CentSchema),
    }),
  })
  .superRefine((einkommen, ctx) => {
    // SPEC.md 8.1 — arten.* summieren sich zum Brutto, Toleranz 1 Euro
    const summe =
      einkommen.arten.erwerbstaetigkeitCent +
      einkommen.arten.renteCent +
      einkommen.arten.kapitalertraegeCent +
      einkommen.arten.sonstigeCent;
    if (Math.abs(summe - einkommen.bruttoMonatlichCent) > 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['arten'],
        message: 'Die Einkunftsarten müssen sich zum Bruttoeinkommen summieren',
      });
    }
    // SPEC.md 8.1 — netto <= brutto
    if (einkommen.nettoMonatlichCent > einkommen.bruttoMonatlichCent) {
      ctx.addIssue({
        code: 'custom',
        path: ['nettoMonatlichCent'],
        message: 'Nettoeinkommen kann nicht über dem Bruttoeinkommen liegen',
      });
    }
  });
export type Einkommen = z.infer<typeof EinkommenEingabeSchema>;

// --- Gezahlter Unterhalt -----------------------------------------------------

/**
 * An wen ein Haushaltsmitglied Unterhalt zahlt. Die Deckel des § 18 Satz 1 WoGG haengen
 * daran: 3.000 Euro im Jahr fuer ein Kind ausserhalb des Haushalts (Nr. 2, 4) und eine
 * sonstige Person (Nr. 4, z. B. Ex-Partner·in ohne Ehe), 6.000 Euro fuer frueheren oder
 * dauernd getrennt lebenden Ehe- oder eingetragenen Lebenspartner (Nr. 3).
 */
export const UNTERHALTSEMPFAENGER = ['kind', 'exPartner', 'andere'] as const;
export type Unterhaltsempfaenger = (typeof UNTERHALTSEMPFAENGER)[number];

/**
 * Unterhalt, den ein Mitglied fuer eine gesetzliche Unterhaltspflicht zahlt
 * (offene-rechtsfragen-recherche-2026-12.md Q3). Wirkt bei Wohngeld (§ 18 WoGG), Neuer
 * Grundsicherung und Kinderzuschlag (§ 11b Abs. 1 Satz 1 Nr. 7 SGB II, nur mit Titel).
 */
export const UnterhaltszahlungSchema = z.object({
  /** tatsaechlich gezahlt, ohne Rueckstaende; bei Titel hoechstens der festgelegte Betrag */
  betragMonatlichCent: EuroAlsCentSchema.pipe(CentSchema),
  empfaenger: z.enum(UNTERHALTSEMPFAENGER, {
    error: 'Bitte wähle aus, an wen du Unterhalt zahlst',
  }),
  /** Urteil, Beschluss, Vergleich, Jugendamtsurkunde, notarielle Vereinbarung oder Bescheid */
  festgelegt: z.boolean(),
});
export type Unterhaltszahlung = z.infer<typeof UnterhaltszahlungSchema>;

// --- Erwerbsfaehigkeit und Rente ---------------------------------------------

/**
 * Kann die Person mindestens 3 Stunden taeglich arbeiten? Grenzt je Person ab zwischen
 * Neuer Grundsicherung (§ 8 SGB II) und Grundsicherung bei Erwerbsminderung (§ 41 Abs. 3
 * SGB XII: nur die dauerhafte, festgestellte volle Erwerbsminderung).
 */
export const ERWERBSFAEHIGKEIT = ['ja', 'neinDauerhaft', 'neinUngeklaert'] as const;
export type Erwerbsfaehigkeit = (typeof ERWERBSFAEHIGKEIT)[number];

export const RENTENARTEN = ['altersrente', 'erwerbsminderung', 'andere'] as const;
export type Rentenart = (typeof RENTENARTEN)[number];

export const GRUNDRENTENZEITEN_ANTWORTEN = ['ja', 'nein', 'unbekannt'] as const;
export type GrundrentenzeitenAntwort = (typeof GRUNDRENTENZEITEN_ANTWORTEN)[number];

export const RentenangabenSchema = z.object({
  art: z.enum(RENTENARTEN, { error: 'Bitte wähle aus, welche Rente es ist' }),
  /** § 82a SGB XII — mindestens 33 Jahre Grundrentenzeiten (steht im Rentenbescheid) */
  grundrentenzeiten33: z.enum(GRUNDRENTENZEITEN_ANTWORTEN, {
    error: 'Bitte wähle eine Antwort aus. „Weiß ich nicht“ ist in Ordnung',
  }),
  /** § 82 Abs. 4, 5 SGB XII — Betriebs-, Riester-, Privatrente, brutto; Teil von `arten.renteCent` */
  zusatzrenteCent: EuroAlsCentSchema.pipe(CentSchema),
});
export type Rentenangaben = z.infer<typeof RentenangabenSchema>;

// --- Haushaltsmitglied -------------------------------------------------------

export const HaushaltsmitgliedEingabeSchema = z
  .object({
    id: z.string().min(1),
    geburtsdatum: IsoDatumSchema,

    istHauptantragsteller: z.boolean(),
    istPartnerDesHauptantragstellers: z.boolean(),
    istKind: z.boolean(),

    erwerbsstatusPrimaer: ErwerbsstatusPrimaerSchema,
    isEmployed: z.boolean(),
    isSelfEmployed: z.boolean(),
    isStudent: z.boolean(),
    isRetired: z.boolean(),
    isUnemployed: z.boolean(),
    hasDisability: z.boolean(),

    /** fehlt die Antwort, gilt der Regelfall "ja" */
    erwerbsfaehigkeit: z
      .enum(ERWERBSFAEHIGKEIT, { error: 'Bitte wähle eine Antwort aus' })
      .optional(),
    rente: RentenangabenSchema.optional(),
    /** § 30 Abs. 1 SGB XII — Merkzeichen G (oder aG) im Ausweis oder Bescheid */
    hatMerkzeichenG: z.boolean().optional(),

    einkommen: EinkommenEingabeSchema,
    /**
     * Weihnachts-, Urlaubsgeld und andere Zahlungen, die nicht jeden Monat kommen: brutto je
     * Jahr, nicht in `bruttoMonatlichCent` enthalten. Wirkt beim Wohngeld (§ 15 Abs. 3 WoGG) und beim WBS.
     */
    sonderzahlungenJahrCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
    /** SPEC.md 6.2.3 — personenbezogen, weil die Freibetraege altersabhaengig sind */
    vermoegenCent: EuroAlsCentSchema.pipe(CentSchema),

    unterhaltErhaltenCent: EuroAlsCentSchema.pipe(CentSchema).optional(),
    /*
     * ponytail: eine Zahlung je Person. Wer an mehrere Empfaenger zahlt (Kind und
     * Ex-Ehegatte), verliert beim Wohngeld den getrennten Deckel je Empfaenger. Ausbau:
     * eine Liste `unterhaltszahlungen: Unterhaltszahlung[]`; die Module summieren dann
     * ueber die Eintraege. Ersetzt das nie abgefragte `unterhaltGezahltCent`; altes
     * Wire-Format bleibt gueltig, weil unbekannte Felder verworfen werden.
     */
    unterhaltGezahlt: UnterhaltszahlungSchema.optional(),

    /** nur relevant wenn istKind === true (SPEC.md 6.2.5) */
    kindergeldWirdBezogen: z.boolean().optional(),
  })
  .superRefine((mitglied, ctx) => {
    // SPEC.md 8.1 — die Rollen-Flags schliessen sich gegenseitig aus
    const rollen = [
      mitglied.istHauptantragsteller,
      mitglied.istPartnerDesHauptantragstellers,
      mitglied.istKind,
    ].filter(Boolean).length;
    if (rollen > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['istKind'],
        message: 'Ein Mitglied kann nur eine Rolle haben',
      });
    }

    // SPEC.md 8.1 — erwerbsstatusPrimaer darf den Detail-Flags nicht widersprechen
    const widerspruch = widersprichtErwerbsstatus(mitglied);
    if (widerspruch) {
      ctx.addIssue({ code: 'custom', path: ['erwerbsstatusPrimaer'], message: widerspruch });
    }

    if ((mitglied.rente?.zusatzrenteCent ?? 0) > mitglied.einkommen.arten.renteCent) {
      ctx.addIssue({
        code: 'custom',
        path: ['rente', 'zusatzrenteCent'],
        message: 'Dieser Teil kann nicht höher sein als die ganze Rente',
      });
    }
  });
export type Haushaltsmitglied = z.infer<typeof HaushaltsmitgliedEingabeSchema>;

type Erwerbsflags = {
  erwerbsstatusPrimaer: ErwerbsstatusPrimaer;
  isEmployed: boolean;
  isSelfEmployed: boolean;
  isStudent: boolean;
  isRetired: boolean;
  isUnemployed: boolean;
};

/**
 * Die Hauptzuordnung setzt genau ein Detail-Flag zwingend voraus. Umgekehrt gilt
 * das nicht: Ein Rentner darf zusaetzlich angestellt sein, ein Studierender
 * ebenfalls (SPEC.md 6.2.2).
 */
const ERZWUNGENES_FLAG = {
  angestellt: 'isEmployed',
  selbststaendig: 'isSelfEmployed',
  arbeitslos: 'isUnemployed',
  studium: 'isStudent',
  rente: 'isRetired',
  schulisch: null,
  ausbildung: null,
  elternzeit: null,
  hausarbeitOderPflege: null,
  sonstiges: null,
} as const satisfies Record<ErwerbsstatusPrimaer, keyof Erwerbsflags | null>;

function widersprichtErwerbsstatus(mitglied: Erwerbsflags): string | null {
  const flag = ERZWUNGENES_FLAG[mitglied.erwerbsstatusPrimaer];
  if (flag && mitglied[flag] !== true) {
    return `Die Hauptzuordnung "${mitglied.erwerbsstatusPrimaer}" passt nicht zu den Angaben zur Taetigkeit`;
  }
  return null;
}

// --- Wohnsituation -----------------------------------------------------------

export const WohnsituationEingabeSchema = z.object({
  plz: z.string().regex(/^\d{5}$/, '5 Ziffern erwartet'),
  wohnort: z.string().min(1),
  /** SPEC.md 6.2 — fuer WBS und regionale Grenzwerte */
  bundesland: BundeslandSchema,
  /** Mietzuschuss vs. Lastenzuschuss beim Wohngeld (docs/module-specs/wohngeld.md 4.7) */
  wohnverhaeltnis: z.enum(['miete', 'eigentum']),
  /** bei Eigentum: monatliche Belastung (Zins + Tilgung) */
  kaltmieteCent: EuroAlsCentSchema.pipe(CentSchema),
  nebenkostenCent: EuroAlsCentSchema.pipe(CentSchema),
  heizkostenCent: EuroAlsCentSchema.pipe(CentSchema),
  wohnflaecheQm: z.number().positive('Wohnfläche muss größer als 0 sein'),
});
export type Wohnsituation = z.infer<typeof WohnsituationEingabeSchema>;

// --- Haushalt ----------------------------------------------------------------

/**
 * Was der Client schickt. Die computed-Felder aus SPEC.md 6.2 fehlen hier
 * absichtlich: Naehme das Schema sie entgegen, koennte der Client
 * `haushaltstyp` widerspruechlich zu `mitglieder` setzen — genau den Zustand,
 * den SPEC.md 6.2.4 abgeschafft hat. Sie entstehen in `leiteHaushaltAb`.
 */
export const HaushaltEingabeSchema = z
  .object({
    /** Zeitpunkt, auf den sich die Pruefung bezieht (SPEC.md 8.3) */
    pruefungsStichtag: IsoDatumSchema,
    mitglieder: z.array(HaushaltsmitgliedEingabeSchema).min(1, 'Mindestens eine Person'),
    wohnsituation: WohnsituationEingabeSchema,
  })
  .superRefine((haushalt, ctx) => {
    // SPEC.md 8.1 — genau ein Hauptantragsteller
    const hauptantragsteller = haushalt.mitglieder.filter((m) => m.istHauptantragsteller).length;
    if (hauptantragsteller !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['mitglieder'],
        message: 'Genau eine Person muss die antragstellende Person sein',
      });
    }
    // SPEC.md 8.1 — hoechstens ein Partner
    if (haushalt.mitglieder.filter((m) => m.istPartnerDesHauptantragstellers).length > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['mitglieder'],
        message: 'Es kann höchstens eine Partnerin oder einen Partner geben',
      });
    }
    // SPEC.md 8.1 — Geburtsdatum nicht in der Zukunft, nicht vor 1900.
    // Der Stichtag ist die Bezugsgroesse, nicht `new Date()` (konventionen.md 5).
    for (const [index, mitglied] of haushalt.mitglieder.entries()) {
      if (mitglied.geburtsdatum > haushalt.pruefungsStichtag) {
        ctx.addIssue({
          code: 'custom',
          path: ['mitglieder', index, 'geburtsdatum'],
          message: 'Geburtsdatum liegt nach dem Stichtag der Prüfung',
        });
      }
      if (mitglied.geburtsdatum < '1900-01-01') {
        ctx.addIssue({
          code: 'custom',
          path: ['mitglieder', index, 'geburtsdatum'],
          message: 'Geburtsdatum liegt vor 1900',
        });
      }
    }
  });
export type HaushaltEingabe = z.infer<typeof HaushaltEingabeSchema>;

/**
 * Das Wire-Format: was ueber die Leitung geht, BEVOR das Schema es parst.
 *
 * Betraege sind hier Euro (als String oder Zahl), nicht Cent — die Wandlung
 * passiert genau einmal, an der Systemgrenze im Server (konventionen.md 4).
 * Der Client baut seine Nutzlast in diesem Typ; wuerde er stattdessen das
 * geparste Ergebnis senden, wandelte der Server ein zweites Mal und
 * verhundertfachte jeden Betrag.
 */
export type HaushaltWire = z.input<typeof HaushaltEingabeSchema>;

/** Der abgeleitete Haushalt — das, womit die Fachlogik rechnet. */
export type Haushalt = HaushaltEingabe & {
  readonly anzahlPersonen: number;
  readonly anzahlKinder: number;
  readonly haushaltstyp: Haushaltstyp;
  readonly warmmieteCent: number;
  readonly vermoegenGesamtCent: number;
  readonly gesamtEinkommenBruttoMonatlichCent: number;
  readonly gesamtEinkommenNettoMonatlichCent: number;
};

/**
 * Leitet die computed-Felder aus SPEC.md 6.2 ab. Die einzige Stelle, an der sie
 * entstehen — Client und API rufen dieselbe Funktion.
 */
export function leiteHaushaltAb(eingabe: HaushaltEingabe): Haushalt {
  const kinder = eingabe.mitglieder.filter((m) => m.istKind);
  const erwachsene = eingabe.mitglieder.length - kinder.length;
  const hatPartner = eingabe.mitglieder.some((m) => m.istPartnerDesHauptantragstellers);

  return {
    ...eingabe,
    anzahlPersonen: eingabe.mitglieder.length,
    anzahlKinder: kinder.length,
    haushaltstyp: leiteHaushaltstypAb(erwachsene, kinder.length, hatPartner),
    warmmieteCent:
      eingabe.wohnsituation.kaltmieteCent +
      eingabe.wohnsituation.nebenkostenCent +
      eingabe.wohnsituation.heizkostenCent,
    vermoegenGesamtCent: summe(eingabe.mitglieder.map((m) => m.vermoegenCent)),
    gesamtEinkommenBruttoMonatlichCent: summe(
      eingabe.mitglieder.map((m) => m.einkommen.bruttoMonatlichCent),
    ),
    gesamtEinkommenNettoMonatlichCent: summe(
      eingabe.mitglieder.map((m) => m.einkommen.nettoMonatlichCent),
    ),
  };
}

/**
 * SPEC.md 6.2.4 — der Haushaltstyp beschreibt die Konstellation, nicht die
 * Person. `isAlleinErziehend` auf dem Mitglied liess den widerspruechlichen
 * Zustand "alleinerziehend und mit Partner im Haushalt" zu.
 */
function leiteHaushaltstypAb(
  erwachsene: number,
  kinder: number,
  hatPartner: boolean,
): Haushaltstyp {
  const paar = hatPartner || erwachsene >= 2;
  if (paar) return kinder > 0 ? 'paarMitKindern' : 'paarOhneKinder';
  return kinder > 0 ? 'alleinerziehend' : 'alleinstehend';
}

function summe(werte: readonly number[]): number {
  return werte.reduce((a, b) => a + b, 0);
}

/** Alter am Stichtag, in vollen Jahren. Der Stichtag kommt herein (konventionen.md 5). */
export function alterAmStichtag(geburtsdatum: string, stichtag: string): number {
  const [gJahr = 0, gMonat = 0, gTag = 0] = geburtsdatum.split('-').map(Number);
  const [sJahr = 0, sMonat = 0, sTag = 0] = stichtag.split('-').map(Number);
  let alter = sJahr - gJahr;
  if (sMonat < gMonat || (sMonat === gMonat && sTag < gTag)) alter -= 1;
  return alter;
}
