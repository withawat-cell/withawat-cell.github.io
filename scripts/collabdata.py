"""The collaborators data: where the co-authors of our journal articles are.

Merges three sources (see content-raw/collaborators.md for the one you edit):
  - collaborators-cache.json   institutions of each paper's co-authors (scripts/fetch_collaborators.py)
  - collaborators.md           the lab's position, fold-into-parent rules, hand-added institutions
  - site-config.json           country codes and names

load() returns a Collab with the places on the map, the countries and the totals. It is
used by build_collaborators.py (the page), build_stats.py (the home-page chip) and validate.py.
Pure reading: no network.
"""
import json
import os
import re
import collections

import pubdata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "content-raw")


def read_sections(filename="collaborators.md"):
    """{"Heading": [row dict, ...]} for every "## Heading" followed by a markdown table
    (column names lower-cased)."""
    with open(os.path.join(RAW, filename), encoding="utf-8") as f:
        text = f.read()
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    out, heading, header = {}, None, None
    for line in text.splitlines():
        if line.startswith("## "):
            heading, header = line[3:].strip(), None
            out[heading] = []
        elif heading and line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if header is None:
                header = [c.lower() for c in cells]
            elif not all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                row = dict(zip(header, cells + [""] * (len(header) - len(cells))))
                out[heading].append(row)
    return out


def country_names():
    """ISO code (upper case) -> country name, from the name -> code map in site-config.json."""
    with open(os.path.join(RAW, "site-config.json"), encoding="utf-8") as f:
        iso = json.load(f)["country_iso"]
    return {code.upper(): name for name, code in iso.items()}


def journal_dois():
    from fetch_collaborators import doi_of          # one definition of "the DOI in a link"
    return [d for d in (doi_of(r["doi"]) for _y, rows in pubdata.read_tables("publications-journal-articles.md") for r in rows) if d]


class Collab:
    pass


def load():
    c = Collab()
    secs = read_sections()
    c.sections = secs
    c.names = country_names()

    lab = secs["Lab"][0]
    c.lab_city = lab["place"]
    c.lab_lat, c.lab_lon = float(lab["latitude"]), float(lab["longitude"])
    own = [x.strip().lower() for x in lab["own universities"].split(";") if x.strip()]
    fold = {r["from"]: (r["into"] or None, r["place of"] or None) for r in secs["Fold into parent"]}
    override = {}
    c.bad_overrides = []
    for r in secs.get("Position overrides", []):
        try:
            override[r["institution"]] = (r["city"], float(r["latitude"]), float(r["longitude"]))
        except (ValueError, KeyError):
            c.bad_overrides.append(f"{r.get('institution')!r}: City, Latitude and Longitude are needed (numbers for the position)")
    used_overrides = set()

    with open(os.path.join(RAW, "collaborators-cache.json"), encoding="utf-8") as f:
        cache = json.load(f)["papers"]
    c.missing_dois = [d for d in journal_dois() if cache.get(d) is None]       # need fetch_collaborators.py
    where = {}                                                                 # institution name -> (cc, city, lat, lon)
    for insts in cache.values():
        for i in insts or []:
            where[i["name"]] = (i["cc"], i["city"], i["lat"], i["lon"])
    c.bad_folds = [f"{n!r}: Place of {p!r} is not an institution in the data"
                   for n, (_into, p) in fold.items() if p and p not in where]

    key_of = lambda cc, lat, lon: (cc, round(lat, 1), round(lon, 1))
    places = {}                       # key -> {"city", "cc", "lat", "lon", "papers": {doi: set(names)}, "manual": 0, "insts": Counter, "notes": []}

    def place_for(cc, city, lat, lon):
        k = key_of(cc, lat, lon)
        return places.setdefault(k, {"city": city, "cc": cc, "lat": lat, "lon": lon, "papers": collections.defaultdict(set),
                                     "manual": 0, "insts": collections.Counter(), "notes": []})

    paper_insts = collections.defaultdict(set)        # doi -> institutions, after folding labs into their parent
    for doi in journal_dois():
        for i in cache.get(doi) or []:
            name, cc, city, lat, lon = i["name"], i["cc"], i["city"], i["lat"], i["lon"]
            if any(o in name.lower() for o in own):
                continue
            if name in fold:
                into, place_of = fold[name]
                if into is None:
                    continue
                if place_of and place_of in where:
                    cc, city, lat, lon = where[place_of]
                name = into
            if name in override:
                city, lat, lon = override[name]
                used_overrides.add(name)
            p = place_for(cc, city, lat, lon)
            if name not in p["papers"][doi]:              # a paper counts once, however many of the parent's labs are on it
                p["papers"][doi].add(name)
                p["insts"][name] += 1
            paper_insts[doi].add(name)

    c.paper_insts = {doi: sorted(names) for doi, names in paper_insts.items()}
    c.inst_papers = collections.Counter(n for names in c.paper_insts.values() for n in names)
    c.unused_overrides = sorted(set(override) - used_overrides)
    c.bad_manual = []
    for r in secs["Add by hand"]:
        name, city, cc = r["institution"], r["city"], r["country"].upper()
        try:
            n = int(r.get("papers") or 1)
        except ValueError:
            c.bad_manual.append(f"{name!r}: Papers must be a whole number")
            continue
        if r.get("latitude") and r.get("longitude"):
            try:
                lat, lon = float(r["latitude"]), float(r["longitude"])
            except ValueError:
                c.bad_manual.append(f"{name!r}: Latitude and Longitude must be numbers")
                continue
            p = place_for(cc, city, lat, lon)
        else:
            known = [p for p in places.values() if p["cc"] == cc and p["city"].lower() == city.lower()]
            if not known:
                c.bad_manual.append(f"{name!r}: {city} is not on the map yet, so Latitude and Longitude are needed")
                continue
            p = known[0]
        p["manual"] += n
        p["insts"][name] += n
        if r.get("note"):
            p["notes"].append(r["note"])
        if cc not in c.names:
            c.bad_manual.append(f"{name!r}: country {cc} is not in site-config.json country_iso")

    c.places = []
    for p in places.values():
        npap = len(p["papers"]) + p["manual"]
        c.places.append({"city": p["city"], "cc": p["cc"], "lat": p["lat"], "lon": p["lon"], "papers": npap,
                         "insts": sorted(p["insts"].items(), key=lambda x: (-x[1], x[0])), "note": "; ".join(p["notes"]),
                         "dois": set(p["papers"])})
    c.places.sort(key=lambda p: (-p["papers"], p["city"]))
    c.lab_index = next((i for i, p in enumerate(c.places) if p["cc"] == "AU" and p["city"].lower() == c.lab_city.lower()), None)

    c.countries = {}
    for p in c.places:
        e = c.countries.setdefault(p["cc"], {"dois": set(), "manual": 0, "insts": set()})
        e["dois"] |= p["dois"]
        e["insts"] |= {n for n, _k in p["insts"]}
    for r in secs["Add by hand"]:
        if r["country"].upper() in c.countries:
            try:
                c.countries[r["country"].upper()]["manual"] += int(r.get("papers") or 1)
            except ValueError:
                pass
    c.country_papers = {cc: len(e["dois"]) + e["manual"] for cc, e in c.countries.items()}
    # abroad first (most papers first), the lab's own country last
    home = "AU"
    c.country_order = sorted((cc for cc in c.countries if cc != home), key=lambda cc: (-c.country_papers[cc], c.names.get(cc, cc))) \
        + ([home] if home in c.countries else [])
    c.abroad = [cc for cc in c.country_order if cc != home]
    c.n_institutions = len({n for p in c.places for n, _k in p["insts"]})
    c.n_cities = len(c.places)
    c.panel_labels = {}                       # panel -> {city: side}; side is right unless the row says (left), (above) or (below)
    for r in secs.get("Zoom labels", []):
        sides = {}
        for item in (x.strip() for x in r["cities"].split(",") if x.strip()):
            m = re.fullmatch(r"(.+?)\s*\((left|right|above|below)\)", item)
            sides[m.group(1) if m else item] = m.group(2) if m else "right"
        c.panel_labels[r["panel"]] = sides
    return c
