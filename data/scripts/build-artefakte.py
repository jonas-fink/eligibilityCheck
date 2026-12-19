#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Erzeugt die mageren Nachschlagetabellen fuer die Laufzeit (docs/architektur.md 8.3).

Die Quelldateien tragen Namen, Kreis, Land und Herkunftsangabe — die brauchen die
fachliche Pruefbarkeit und gehoeren ins Repository, aber nicht in den Rechenweg.
Ausgeliefert wird deshalb eine Projektion:

    mietstufen-lookup.json  1,5 MB  ->  artefakte/ags-mietstufe.json
    plz-index.json          302 KB  ->  artefakte/plz-ags.json
    regionalschluessel-*.json        ->  artefakte/ags-ars.json  (AGS -> 12-stelliger ARS fuer PVOG)

Das ist ausdruecklich KEINE zweite Zuordnungslogik: Die Nachschlagereihenfolge aus
docs/module-specs/wohngeld.md 4.4 (Insel, Override, Gemeinde, Kreis) ist bereits in
mietstufen-lookup.json aufgeloest — jeder Eintrag traegt sein Ergebnis und unter
"quelle" den Weg dorthin. Dieses Skript waehlt nur aus, es entscheidet nichts.

Aufruf:
    python3 data/scripts/build-artefakte.py [--pruefen]

    --pruefen  schreibt nichts, sondern meldet, ob die vorhandenen Artefakte zu den
               Quelldateien passen. Fuer die CI: ein Artefakt, das von Hand
               nachgebessert wurde, faellt damit auf (Exit-Code 1).
"""
import json, os, sys, collections

HIER = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.abspath(os.path.join(HIER, ".."))
ARTEFAKTE = os.path.join(DATA, "artefakte")


def lade(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def baue_ags_mietstufe(lookup):
    """AGS -> Mietstufe. Der Schluessel ist der amtliche Gemeindeschluessel."""
    ergebnis = {}
    for ags, eintrag in lookup["gemeinden"].items():
        stufe = eintrag.get("mietstufe")
        if stufe is None:
            # Darf nicht vorkommen: die Quelle deckt 100 % der Gemeinden ab.
            # Eine Luecke hier wuerde zur Laufzeit still zu nicht_pruefbar fuehren.
            raise SystemExit(f"Gemeinde ohne Mietstufe: {ags}")
        if not (1 <= stufe <= 7):
            raise SystemExit(f"Mietstufe ausserhalb I bis VII: {ags} -> {stufe}")
        ergebnis[ags] = stufe
    return ergebnis


def baue_plz_ags(index, bekannte_ags):
    """PLZ -> Liste der Gemeindeschluessel. Mehrdeutige PLZ behalten alle Eintraege."""
    ergebnis = {}
    unbekannt = collections.Counter()
    for plz, agsliste in index.items():
        gefiltert = [a for a in agsliste if a in bekannte_ags]
        for a in agsliste:
            if a not in bekannte_ags:
                unbekannt[a] += 1
        if gefiltert:
            ergebnis[plz] = gefiltert
    return ergebnis, unbekannt


# Destatis-Codeliste "Regionalschluessel" (XRepository), Gebietsstand siehe Dateiname.
# Neue Fassung: Datei ersetzen, Namen hier anpassen, Skript laufen lassen.
REGIONALSCHLUESSEL = "regionalschluessel-2026-11-30.json"

# Gemeinden, die plz-gemeinden.csv (OpenPLZ) noch unter ihrem alten Schluessel fuehrt.
# Nur eindeutige Nachfolger, je Eintrag von Hand gegen die Codeliste geprueft.
# ponytail: Handliste; entfaellt, sobald plz-gemeinden.csv neu abgerufen wird
NACHFOLGER = {
    "06435014": "064150000000",  # Hanau, seit 2026 kreisfrei
    "03359004": "033590041041",  # Balje           -> Nordkehdingen
    "03359018": "033590041041",  # Freiburg (Elbe) -> Nordkehdingen
    "03359030": "033590041041",  # Krummendeich    -> Nordkehdingen
    "03359035": "033590041041",  # Oederquart      -> Nordkehdingen
    "03359040": "033590041041",  # Wischhafen      -> Nordkehdingen
}


def baue_ags_ars(codeliste, bekannte_ags):
    """AGS -> ARS. Der ARS ist der AGS mit vierstelligem Verbandsteil nach der Kreisstelle
    (Molfsee: 01058107 -> 010585896107). Stadt-/Ortsteile der Stadtstaaten (Spalte Hinweis)
    bleiben draussen: PVOG kennt fuer Berlin nur 110000000000 (architektur.md 8.4)."""
    alle_ars = {zeile[0] for zeile in codeliste["daten"] if not zeile[2]}
    ergebnis = {}
    for ars in alle_ars:
        if len(ars) != 12 or not ars.isdigit():
            raise SystemExit(f"ARS nicht zwoelfstellig: {ars}")
        ags = ars[:5] + ars[9:]
        if ags in ergebnis:
            raise SystemExit(f"AGS mehrdeutig: {ags} -> {ergebnis[ags]}, {ars}")
        if ags in bekannte_ags:
            ergebnis[ags] = ars
    for ags, ars in NACHFOLGER.items():
        if ars not in alle_ars:
            raise SystemExit(f"Nachfolger nicht in der Codeliste: {ags} -> {ars}")
        if ags in ergebnis:
            raise SystemExit(f"Nachfolger-Eintrag ueberfluessig, AGS steht in der Codeliste: {ags}")
        ergebnis[ags] = ars
    return ergebnis, sorted(set(bekannte_ags) - set(ergebnis))


def schreibe(pfad, inhalt):
    # Ohne Einrueckung: das Artefakt wird von einer Map gelesen, nicht von Menschen.
    with open(pfad, "w", encoding="utf-8") as f:
        json.dump(inhalt, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def main():
    pruefen = "--pruefen" in sys.argv

    lookup = lade("mietstufen-lookup.json")
    index = lade("plz-index.json")

    ags_mietstufe = baue_ags_mietstufe(lookup)
    plz_ags, unbekannt = baue_plz_ags(index, set(ags_mietstufe))
    ags_ars, ohne_ars = baue_ags_ars(lade(REGIONALSCHLUESSEL), set(ags_mietstufe))

    verteilung = collections.Counter(
        e.get("quelle", "?") for e in lookup["gemeinden"].values()
    )
    mehrdeutig = sum(1 for v in plz_ags.values() if len(v) > 1)
    abweichend = sum(1 for v in plz_ags.values() if len({ags_mietstufe[a] for a in v}) > 1)

    print(f"Gemeinden mit Mietstufe : {len(ags_mietstufe)}")
    print("  davon ueber           : " + ", ".join(
        f"{k} {v}" for k, v in sorted(verteilung.items(), key=lambda x: -x[1])))
    print(f"Postleitzahlen          : {len(plz_ags)}")
    print(f"  mehrdeutig            : {mehrdeutig}")
    print(f"  mit abweichender Stufe: {abweichend}   <- nur hier muss der Wizard nachfragen")
    print(f"Gemeinden mit ARS       : {len(ags_ars)}, davon {len(NACHFOLGER)} ueber Nachfolger")
    if ohne_ars:
        # Fuer diese fragt die API PVOG nicht und zeigt den Rueckfallweg (SPEC 6.5.6)
        print(f"  ohne ARS              : {len(ohne_ars)} ({', '.join(ohne_ars)})")
    if unbekannt:
        print(f"PLZ-Eintraege ohne Gemeinde im Lookup: {sum(unbekannt.values())} "
              f"({len(unbekannt)} verschiedene AGS)")

    ziele = {
        os.path.join(ARTEFAKTE, "ags-mietstufe.json"): ags_mietstufe,
        os.path.join(ARTEFAKTE, "plz-ags.json"): plz_ags,
        os.path.join(ARTEFAKTE, "ags-ars.json"): ags_ars,
    }

    if pruefen:
        abweichungen = []
        for pfad, erwartet in ziele.items():
            if not os.path.exists(pfad):
                abweichungen.append(f"fehlt: {os.path.relpath(pfad, DATA)}")
                continue
            with open(pfad, encoding="utf-8") as f:
                if json.load(f) != erwartet:
                    abweichungen.append(
                        f"weicht von der Quelle ab: {os.path.relpath(pfad, DATA)}")
        if abweichungen:
            print("\nFEHLER — Artefakte sind nicht reproduzierbar:")
            for a in abweichungen:
                print(f"  {a}")
            print("Erneut erzeugen: python3 data/scripts/build-artefakte.py")
            return 1
        print("\nArtefakte stimmen mit den Quelldateien ueberein.")
        return 0

    os.makedirs(ARTEFAKTE, exist_ok=True)
    for pfad, inhalt in ziele.items():
        schreibe(pfad, inhalt)
        groesse = os.path.getsize(pfad) / 1024
        print(f"geschrieben: {os.path.relpath(pfad, DATA):<32} {groesse:>7.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
