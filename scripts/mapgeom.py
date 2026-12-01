"""Map geometry shared by make_map_outlines.py and build_collaborators.py.

The Collaborators page draws its own world map as inline SVG: no map library, no
tiles, nothing loaded from another server. This module holds the projection and the
small polygon helpers both scripts need.
"""
import math

K = 190.0            # projected unit -> SVG unit
ASPECT = 1.25        # every zoom panel has the same shape (width / height)


def project(lon, lat):
    """Natural Earth projection (Savric et al.), returned in SVG units with y growing downward."""
    l, p = math.radians(lon), math.radians(lat)
    p2 = p * p
    p4 = p2 * p2
    x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return x * K, -y * K


def world_viewbox():
    """(x, y, width, height) of the whole-world view: lat 84 N to 58 S, a little padding."""
    x0, x1 = project(-180, 0)[0], project(180, 0)[0]         # widest at the equator
    y0, y1 = project(0, 84)[1], project(0, -58)[1]
    return (x0 - 6, y0 - 6, (x1 - x0) + 12, (y1 - y0) + 12)


def panel_view(clon, clat, width_deg):
    """View box of a zoom panel centred on (clon, clat), width_deg degrees of longitude wide.
    Returns (x, y, w, h, units_per_degree_of_latitude)."""
    cx, cy = project(clon, clat)
    per_lon = project(clon + 1, clat)[0] - cx
    per_lat = abs(project(clon, clat + 1)[1] - cy)
    w = width_deg * per_lon
    h = w / ASPECT
    return cx - w / 2, cy - h / 2, w, h, per_lat


# ---------------------------------------------------------------- polygon helpers (lon/lat rings)

def unwrap(ring):
    """Make longitudes continuous along a ring that crosses the date line."""
    out, prev, off = [], None, 0
    for lon, lat in ring:
        if prev is not None:
            d = lon - prev
            if d > 180:
                off -= 360
            elif d < -180:
                off += 360
        prev = lon
        out.append((lon + off, lat))
    return out


def _clip_half(pts, axis, bound, keep_greater):
    """Sutherland-Hodgman against one half-plane (axis 0 = lon, 1 = lat)."""
    def inside(q):
        return q[axis] >= bound if keep_greater else q[axis] <= bound
    out = []
    for i, cur in enumerate(pts):
        prv = pts[i - 1]
        if inside(cur) != inside(prv):
            t = (bound - prv[axis]) / (cur[axis] - prv[axis])
            out.append((prv[0] + t * (cur[0] - prv[0]), prv[1] + t * (cur[1] - prv[1])))
        if inside(cur):
            out.append(cur)
    return out


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


def clip_box(ring, lon0, lat0, lon1, lat1):
    for axis, bound, greater in ((0, lon0, True), (0, lon1, False), (1, lat0, True), (1, lat1, False)):
        if not ring:
            return []
        ring = _clip_half(ring, axis, bound, greater)
    return ring


def split_at_dateline(rings, min_area):
    """Cut every ring that crosses +-180 cleanly in two (a ring that jumps from -180 to +180 would draw a
    straight line across the whole map), and drop slivers smaller than min_area (square degrees)."""
    fixed = []
    for r in rings:
        u = unwrap(r)
        if area(u) < min_area:
            continue
        for k in (-1, 0, 1):
            piece = clip_box([(x + 360 * k, y) for x, y in u], -180, -90, 180, 90)
            if len(piece) >= 3 and area(piece) > min_area:
                fixed.append(piece)
    return fixed


def thin(ring, eps):
    """Drop points closer than eps (SVG units, measured after projection) to the previous kept point.
    Returns [] for an islet smaller than a few eps across."""
    pts = [project(lo, la) for lo, la in ring]
    xs, ys = [q[0] for q in pts], [q[1] for q in pts]
    if eps and max(max(xs) - min(xs), max(ys) - min(ys)) < eps * 8:
        return []
    kept, last = [ring[0]], pts[0]
    for lonlat, q in zip(ring[1:], pts[1:]):
        if abs(q[0] - last[0]) >= eps or abs(q[1] - last[1]) >= eps:
            kept.append(lonlat)
            last = q
    return kept if len(kept) >= 3 else []


def rings_to_path(rings, nd=1):
    """SVG path data for lon/lat rings (nd = decimals of the SVG coordinates)."""
    parts = []
    for r in rings:
        pts = [project(lo, la) for lo, la in r]
        parts.append("M" + "L".join(f"{x:.{nd}f},{y:.{nd}f}" for x, y in pts) + "Z")
    return "".join(parts)
