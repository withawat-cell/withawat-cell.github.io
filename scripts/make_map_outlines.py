"""Make content-raw/map-outlines.json, the coastlines the Collaborators page draws.

This is a one-off tool: the result is committed, and the build only reads it. Run it
again only to change the zoom panels below or to use fresher coastlines. It needs two
public-domain Natural Earth files (saved anywhere, passed on the command line):

    land-110m.json         light world outline (TopoJSON)
        https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json            (55 KB)
    ne_10m_land.geojson    detailed 1:10m coastline for the zoom panels
        https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson   (10 MB)

    python scripts/make_map_outlines.py land-110m.json ne_10m_land.geojson

The detailed file is cropped to each panel and thinned to what a screen can show, so
the committed result stays small.
"""
import json
import os
import sys

import mapgeom

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "content-raw", "map-outlines.json")

# panel name -> (centre longitude, centre latitude, width in degrees of longitude)
PANELS = {
    "Australia": (145.8, -33.5, 23),
    "Europe": (6.5, 47, 26),
    "Japan": (136.0, 35.6, 15),
}


def topojson_rings(path):
    topo = json.load(open(path, encoding="utf-8"))
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for a in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in a:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring(idx):
        pts = []
        for i in idx:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts += a if not pts else a[1:]
        return pts

    obj = topo["objects"]["land"]
    geoms = obj["geometries"] if obj["type"] == "GeometryCollection" else [obj]
    rings = []
    for g in geoms:
        polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
        for poly in polys:
            rings += [ring(r) for r in poly]
    return rings


def geojson_rings(path):
    g = json.load(open(path, encoding="utf-8"))
    rings = []
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        for poly in polys:
            rings += [[(q[0], q[1]) for q in r] for r in poly]
    return rings


def flat(ring):
    return [round(v, 2) for q in ring for v in q]          # lon0, lat0, lon1, lat1, ...


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    light = [r for r in topojson_rings(sys.argv[1]) if sum(q[1] for q in r) / len(r) > -60]    # no Antarctica
    fine = [r for r in geojson_rings(sys.argv[2]) if sum(q[1] for q in r) / len(r) > -60]
    world = mapgeom.split_at_dateline(light, 0.01)
    fine = mapgeom.split_at_dateline(fine, 0.0002)

    out = {"_about": "Coastlines for the Collaborators page, made by scripts/make_map_outlines.py from Natural Earth "
                     "(public domain). Rings are flat lists lon0,lat0,lon1,lat1,... Do not edit by hand.",
           "world": [flat(r) for r in world], "panels": {}}
    for name, (clon, clat, width) in PANELS.items():
        xa, ya, w, h, per_lat = mapgeom.panel_view(clon, clat, width)
        box = (clon - width, clat - h / per_lat, clon + width, clat + h / per_lat)     # well beyond the view
        eps = w / 310 * 0.4                                                           # about 0.4 px on screen
        rings = []
        for r in fine:
            lo, la = [q[0] for q in r], [q[1] for q in r]
            if max(lo) < box[0] or min(lo) > box[2] or max(la) < box[1] or min(la) > box[3]:
                continue
            piece = mapgeom.clip_box(r, *box)
            if len(piece) >= 3:
                piece = mapgeom.thin(piece, eps)
                if piece:
                    rings.append(flat(piece))
        out["panels"][name] = {"centre": [clon, clat], "width": width, "rings": rings}
        print(f"  {name}: {sum(len(r) // 2 for r in rings)} points")
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"Wrote content-raw/map-outlines.json ({os.path.getsize(OUT) / 1024:.0f} KB); world {sum(len(r) // 2 for r in out['world'])} points")


if __name__ == "__main__":
    main()
