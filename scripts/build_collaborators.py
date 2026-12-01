"""Build the map and numbers on people/collaborators.html.

The page's text is hand-written; this fills in the part between <!-- MAP:START --> and
<!-- MAP:END --> (world map, zoom panels, list by country) and the stat chips between
<!-- STATS:START --> and <!-- STATS:END -->. Everything comes from collabdata.py
(content-raw/collaborators-cache.json and content-raw/collaborators.md) and the coastlines in
content-raw/map-outlines.json. The map is plain inline SVG: no library, nothing loaded from
other servers.
"""
import html
import json
import math
import os
import re

import collabdata
import mapgeom

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "people", "collaborators.html")

c = collabdata.load()
with open(os.path.join(ROOT, "content-raw", "map-outlines.json"), encoding="utf-8") as f:
    OUTLINES = json.load(f)

P = mapgeom.project
VB = mapgeom.world_viewbox()
HUB = P(c.lab_lon, c.lab_lat)
LAB = c.lab_index                                        # collaborators in the lab's own city are shown on the gold marker


def rings(flat_rings):
    return [[(r[i], r[i + 1]) for i in range(0, len(r), 2)] for r in flat_rings]


def radius(papers):
    return 3.4 + 2.3 * math.sqrt(papers)


def country(cc):
    return c.names.get(cc, cc)


def dot_label(p):
    return html.escape(f'{p["city"]}, {country(p["cc"])}: {p["papers"]} paper{"s" if p["papers"] != 1 else ""}')


def hub_attrs():
    if LAB is None:
        return ""
    names = ", ".join(n for n, _k in c.places[LAB]["insts"])
    label = html.escape(f'{c.lab_city}: the laboratory, with joint papers with {names}')
    return f'data-i="{LAB}" tabindex="0" role="img" aria-label="{label}"'


def graticule():
    d = "".join("M" + "L".join(f"{P(lo, la)[0]:.1f},{P(lo, la)[1]:.1f}" for la in range(-60, 85, 5)) for lo in range(-180, 181, 30))
    d += "".join("M" + "L".join(f"{P(lo, la)[0]:.1f},{P(lo, la)[1]:.1f}" for lo in range(-180, 181, 10)) for la in range(-60, 90, 30))
    return d


def world_svg():
    dots = []
    for i, p in enumerate(c.places):
        if i == LAB:
            continue
        x, y = P(p["lon"], p["lat"])
        dots.append(f'<circle class="dot" data-i="{i}" cx="{x:.1f}" cy="{y:.1f}" r="{radius(p["papers"]):.1f}" tabindex="0" role="img" aria-label="{dot_label(p)}"/>')
    hub = f'<circle class="hub-ring" cx="{HUB[0]:.1f}" cy="{HUB[1]:.1f}" r="9"/><circle class="hub" {hub_attrs()} cx="{HUB[0]:.1f}" cy="{HUB[1]:.1f}" r="5.2"/>'
    return (f'<svg class="map" viewBox="{VB[0]:.0f} {VB[1]:.0f} {VB[2]:.0f} {VB[3]:.0f}" role="group" aria-label="World map of collaborating institutions">'
            f'<path class="grat" d="{graticule()}"/><path class="land" d="{mapgeom.rings_to_path(rings(OUTLINES["world"]), 1)}"/>'
            f'<g>{"".join(dots)}</g>{hub}</svg>')


def panel_svg(name, panel):
    clon, clat = panel["centre"]
    xa, ya, w, h, _per_lat = mapgeom.panel_view(clon, clat, panel["width"])
    scale = (w / VB[2]) * 2.3                  # keeps dots about the size they have on the world map
    fs = 0.037 * w                              # label size in map units (about 11 px on screen)
    labelled = c.panel_labels.get(name, {})          # city -> side the name is written on
    body = ""
    for i, p in enumerate(c.places):
        if i == LAB:
            continue
        x, y = P(p["lon"], p["lat"])
        if not (xa <= x <= xa + w and ya <= y <= ya + h):
            continue
        r = radius(p["papers"]) * scale
        body += f'<circle class="dot" data-i="{i}" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" tabindex="0" role="img" aria-label="{dot_label(p)}"/>'
        if p["city"] in labelled:
            text = html.escape(p["city"])
            side = labelled[p["city"]]
            pad = 4 * scale                                  # gap between dot and name, in step with the panel's zoom
            mid = fs * 0.35                                  # centres the text on the dot's height
            if side == "right" and x + r + pad + len(p["city"]) * fs * 0.62 > xa + w:     # no room on the right: use the left
                side = "left"
            if side == "left":
                at = f'text-anchor="end" x="{x - r - pad:.1f}" y="{y + mid:.1f}"'
            elif side == "above":
                at = f'text-anchor="middle" x="{x:.1f}" y="{y - r - pad:.1f}"'
            elif side == "below":
                at = f'text-anchor="middle" x="{x:.1f}" y="{y + r + pad + fs * 0.8:.1f}"'
            else:
                at = f'x="{x + r + pad:.1f}" y="{y + mid:.1f}"'
            body += f'<text class="lbl" {at} font-size="{fs:.1f}">{text}</text>'
    if xa <= HUB[0] <= xa + w and ya <= HUB[1] <= ya + h:
        body += (f'<circle class="hub-ring" cx="{HUB[0]:.1f}" cy="{HUB[1]:.1f}" r="{9 * scale:.1f}"/>'
                 f'<circle class="hub" {hub_attrs()} cx="{HUB[0]:.1f}" cy="{HUB[1]:.1f}" r="{5.2 * scale:.1f}"/>'
                 f'<text class="lbl hubl" x="{HUB[0] + 11 * scale:.1f}" y="{HUB[1] + fs * 0.35:.1f}" font-size="{fs:.1f}">{html.escape(c.lab_city)} (lab)</text>')
    label = f"{name} (zoom)"
    return (f'<figure class="inset"><figcaption>{label}</figcaption>'
            f'<svg class="map" viewBox="{xa:.1f} {ya:.1f} {w:.1f} {h:.1f}" role="group" aria-label="{label}">'
            f'<path class="land" d="{mapgeom.rings_to_path(rings(panel["rings"]), 2)}"/>{body}</svg></figure>')


def country_list():
    items = []
    for cc in c.country_order:
        n = c.country_papers[cc]
        names = ", ".join(html.escape(x) for x in sorted(c.countries[cc]["insts"]))
        code = cc.lower()
        items.append(
            f'<li><span class="c-name"><img src="/assets/img/flags/{code}.png" srcset="/assets/img/flags/{code}@2x.png 2x" '
            f'width="16" height="12" alt="" loading="lazy">{html.escape(country(cc))}</span>'
            f'<span class="c-n">{n} paper{"s" if n != 1 else ""}</span><span class="c-sub">{names}</span></li>')
    return "\n          ".join(items)


def tooltip_data():
    data = [{"city": p["city"], "country": country(p["cc"]), "papers": p["papers"], "insts": p["insts"], "note": p["note"]} for p in c.places]
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def map_region():
    panels = "\n          ".join(panel_svg(n, p) for n, p in OUTLINES["panels"].items())
    return f'''  <section class="block collab-map">
    <div class="wrap-wide">
      <div class="worldmap">
        <div class="map-main">
          {world_svg()}
          <div class="legend"><span><i class="lg-hub"></i> {html.escape(c.lab_city)}: the laboratory</span><span><i class="lg-dot"></i> Collaborating city (size = joint papers)</span></div>
        </div>
        <div id="collab-tip" role="tooltip" hidden></div>
        <aside class="map-side">
          {panels}
        </aside>
      </div>
      <h2>By country</h2>
      <ul class="country-list">
          {country_list()}
      </ul>
      <script type="application/json" id="collab-data">{tooltip_data()}</script>
    </div>
  </section>'''


def stats_block():
    def chip(n, label):
        return f'        <div class="stat">\n          <span class="stat-num">{n}</span>\n          <span class="stat-label">{label}</span>\n        </div>'
    return ('      <div class="stats-row">\n' + "\n".join([
        chip(len(c.abroad), "Coauthor Countries"), chip(c.n_cities, "Cities"), chip(c.n_institutions, "Collaborating Institutions")]) + "\n      </div>")


def replace(text, start, end, block, indent):
    pat = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    new, n = pat.subn(lambda m: f"{start}\n{block}\n{indent}{end}", text)
    if n != 1:
        raise SystemExit(f"people/collaborators.html: {start} / {end} markers not found exactly once")
    return new


def main():
    with open(PAGE, encoding="utf-8") as f:
        text = f.read()
    text = replace(text, "<!-- MAP:START -->", "<!-- MAP:END -->", map_region(), "  ")
    text = replace(text, "<!-- STATS:START -->", "<!-- STATS:END -->", stats_block(), "      ")
    with open(PAGE, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print(f"Wrote people/collaborators.html - {c.n_institutions} institutions, {c.n_cities} cities, "
          f"{len(c.abroad)} countries abroad ({os.path.getsize(PAGE) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
