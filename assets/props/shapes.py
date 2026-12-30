# rust-exception: platform. These volumes are read by Blender's own Python, so the makers share numpy files.
"""Shapes that have to look moulded (letters, pizza) as signed distance volumes.

Units are inches. x is right, y is up the door, z is towards the viewer, the door is z = 0.
Every volume is saved as <work>/shape-<name>.npz: field (negative inside), origin, step.
"""
import math
from pathlib import Path

import numpy as np
import shapely
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from scipy.ndimage import gaussian_filter
from shapely.geometry import Polygon

CAP = 0.95          # height of a letter in inches
STEP = 0.0075       # one cell of the volume in inches


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rounded_and(a, b, r):
    """Intersection of two half fields with a rounded edge of radius r."""
    a, b = a + r, b + r
    return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - r


def smooth_or(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


# ---------------------------------------------------------------- outlines

def glyph(font, char):
    """The outline of one character as a shapely polygon, cap height = CAP, centred on the origin."""
    glyphs = font.getGlyphSet()
    pen = DecomposingRecordingPen(glyphs)
    glyphs[font.getBestCmap()[ord(char)]].draw(pen)
    rings, ring = [], []
    for op, args in pen.value:
        if op == "moveTo":
            ring = [args[0]]
        elif op == "lineTo":
            ring.append(args[0])
        elif op == "qCurveTo":
            points = [ring[-1], *args]
            for i in range(1, len(points) - 1):
                p0, p1 = np.array(ring[-1], float), np.array(points[i], float)
                p2 = np.array(points[i + 1], float)
                if i < len(points) - 2:
                    p2 = (p1 + p2) / 2
                for t in np.linspace(0, 1, 17)[1:]:
                    ring.append(tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * p1 + t * t * p2))
        elif op == "curveTo":
            p0, p1, p2, p3 = (np.array(p, float) for p in (ring[-1], *args))
            for t in np.linspace(0, 1, 25)[1:]:
                ring.append(tuple((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3))
        elif op in ("closePath", "endPath"):
            rings.append(ring)
    # TrueType winding: outer rings and holes turn in opposite directions.
    signed = lambda r: sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1])) / 2
    big = max(rings, key=lambda r: abs(signed(r)))
    outer = shapely.union_all([Polygon(r).buffer(0) for r in rings if signed(r) * signed(big) > 0])
    holes = [Polygon(r).buffer(0) for r in rings if signed(r) * signed(big) < 0]
    shape = outer.difference(shapely.union_all(holes)) if holes else outer
    cap = font["OS/2"].sCapHeight or 700
    scale = CAP / cap
    shape = shapely.affinity.scale(shape, scale, scale, origin=(0, 0))
    x0, y0, x1, y1 = shape.bounds
    return shapely.affinity.translate(shape, -(x0 + x1) / 2, -(y0 + y1) / 2)


def distance(shape, xs, ys):
    """Signed distance to the outline on a grid, positive inside."""
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    edge = shape.boundary
    shapely.prepare(edge)
    shapely.prepare(shape)
    d = shapely.distance(edge, shapely.points(X, Y))
    return np.where(shapely.contains_xy(shape, X, Y), d, -d)


# ---------------------------------------------------------------- letters

def letter(font, char, seed, angle):
    """A hollow-cast toy letter: draft on the walls, a parting lip near the door, soft edges, a domed face."""
    rng = np.random.default_rng(seed)
    shape = shapely.affinity.rotate(glyph(font, char).buffer(0.008), angle, origin=(0, 0))
    x0, y0, x1, y1 = shape.bounds
    pad = 0.06
    xs = np.arange(x0 - pad, x1 + pad, STEP)
    ys = np.arange(y0 - pad, y1 + pad, STEP)
    zs = np.arange(-0.02, 0.36, STEP)
    d = distance(shape, xs, ys)
    soft = gaussian_filter(np.maximum(d, 0), 0.016 / STEP)
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij", sparse=True)
    D, S = d[:, :, None], soft[:, :, None]

    # Plastic shrinks unevenly as it cools, so no moulded face is truly flat.
    sink = gaussian_filter(rng.normal(0, 1, d.shape), 0.075 / STEP)
    sink = 0.0032 * sink / np.abs(sink).max()
    height, lip_z, edge = 0.240, 0.075, 0.050
    dome = 0.019 * (1 - np.exp(-(S / 0.078) ** 2)) + sink[:, :, None]
    draft = np.maximum(Z - lip_z, 0) * math.tan(math.radians(5))
    lip = 0.013 * (1 - smooth(lip_z - 0.006, lip_z + 0.006, Z))
    wall = -D + draft - lip
    top = Z - (height + dome)
    body = rounded_and(wall, top, edge)
    body = rounded_and(body, 0.012 - Z, 0.010)

    # Years of being dropped: small flats worn on the edges that stick out most.
    gx, gy = np.gradient(d)
    out = np.hypot(X[:, :, 0], Y[:, :, 0])
    rim = np.argwhere((d > 0) & (d < STEP * 1.2))
    far = np.array([out[i, j] for i, j in rim])
    rim = rim[far > np.quantile(far, 0.55)]
    for _ in range(int(rng.integers(3, 6))):
        i, j = rim[rng.integers(len(rim))]
        side = -np.array([gx[i, j], gy[i, j]]) / max(1e-6, math.hypot(gx[i, j], gy[i, j]))
        lean = rng.uniform(35, 60)
        nx, ny, nz = side[0] * math.cos(math.radians(lean)), side[1] * math.cos(math.radians(lean)), math.sin(math.radians(lean))
        # Where the rounded edge is furthest out along this normal, minus the depth of the flat.
        reach = (xs[i] - side[0] * edge) * nx + (ys[j] - side[1] * edge) * ny + (height - edge) * nz + edge - rng.uniform(0.006, 0.013)
        near = ((X - xs[i]) ** 2 + (Y - ys[j]) ** 2) / 0.09 ** 2
        flat = X * nx + Y * ny + Z * nz - reach - 0.02 * near
        body = -smooth_or(-body, -flat, 0.004)
    return body, (xs[0], ys[0], zs[0]), STEP


# ---------------------------------------------------------------- pizza

def pizza():
    """One slice, tip down: dough, crust, sauce, cheese, pepperoni, basil. Each its own volume."""
    step = 0.009
    xs, ys, zs = np.arange(-0.85, 0.85, step), np.arange(-0.95, 0.85, step), np.arange(-0.02, 0.42, step)
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij", sparse=True)
    tip = np.array([0.02, -0.80])
    a0, a1 = math.radians(90 - 24.5), math.radians(90 + 24.5)
    R = 1.38

    def sector(radius, grow, wobble, seed):
        rng = np.random.default_rng(seed)
        side = []
        arc = [(tip[0] + radius * math.cos(t), tip[1] + radius * math.sin(t)) for t in np.linspace(a0, a1, 60)]
        right = [np.array(tip) + s * (np.array(arc[0]) - tip) for s in np.linspace(0, 1, 60)]
        left = [np.array(tip) + s * (np.array(arc[-1]) - tip) for s in np.linspace(1, 0, 60)]
        p1, p2 = rng.uniform(0, 6.28, 4), rng.uniform(0, 6.28, 4)
        for k, p in enumerate(right):
            s = k / 59
            w = wobble * sum(math.sin(s * f + q) for f, q in zip((9, 17, 26, 5), p1)) * math.sin(math.pi * min(1, s * 1.3 + 0.05))
            side.append(p + w * np.array([math.sin(a0), -math.cos(a0)]))
        side += [np.array(p) for p in arc]
        for k, p in enumerate(left):
            s = 1 - k / 59
            w = wobble * sum(math.sin(s * f + q) for f, q in zip((9, 17, 26, 5), p2)) * math.sin(math.pi * min(1, s * 1.3 + 0.05))
            side.append(p - w * np.array([math.sin(a1), -math.cos(a1)]))
        return Polygon(side).buffer(0).buffer(-0.05).buffer(0.05 + grow)

    parts = {}
    d = distance(sector(R - 0.05, 0.0, 0.0, 1), xs, ys)[:, :, None]
    parts["dough"] = rounded_and(rounded_and(-d, Z - 0.115, 0.035), 0.012 - Z, 0.01)

    d = distance(sector(R - 0.115, -0.022, 0.0, 2), xs, ys)[:, :, None]
    parts["sauce"] = rounded_and(rounded_and(-d, Z - 0.142, 0.022), 0.05 - Z, 0.01)

    d2 = distance(sector(R - 0.165, -0.040, 0.010, 7), xs, ys)
    soft = gaussian_filter(np.maximum(d2, 0), 3)[:, :, None]
    lumps = 0.012 * np.sin(X * 11 + 1.2) * np.sin(Y * 9 + 0.4) + 0.006 * np.sin(X * 23 + Y * 7) * np.sin(Y * 19 - X * 5)
    parts["cheese"] = rounded_and(rounded_and(-d2[:, :, None], Z - (0.178 + 0.02 * (1 - np.exp(-soft / 0.06)) + lumps), 0.036), 0.06 - Z, 0.01)

    # The crust is a lumpy tube that follows the arc and stands higher than the rest.
    ang = np.arctan2(Y - tip[1], X - tip[0])
    rad = np.hypot(X - tip[0], Y - tip[1])
    clamp = np.clip(ang, a0 + 0.02, a1 - 0.02)
    along = clamp - math.pi / 2
    mid = R - 0.045 + 0.010 * np.sin(along * 17 + 1) + 0.006 * np.sin(along * 31)
    px, py = tip[0] + mid * np.cos(clamp), tip[1] + mid * np.sin(clamp)
    thick = 0.128 + 0.010 * np.sin(along * 13 + 2) + 0.007 * np.sin(along * 27 + 0.6)
    tube = np.sqrt((X - px) ** 2 + (Y - py) ** 2 + ((Z - 0.120) * 1.02) ** 2) - thick
    del rad
    parts["crust"] = rounded_and(tube, 0.012 - Z, 0.012)

    for i, (cx, cy, r, tilt) in enumerate([(-0.17, 0.25, 0.158, 0.06), (0.175, 0.13, 0.15, -0.05), (-0.015, -0.20, 0.142, 0.03)]):
        q = np.hypot(X - cx, Y - cy)
        wob = 0.004 * np.sin(np.arctan2(Y - cy, X - cx) * 5 + i)
        base = 0.215 + tilt * (X - cx)
        face = Z - (base + 0.014 * smooth(r * 0.55, r * 0.92, q))
        parts[f"pepperoni{i}"] = rounded_and(rounded_and(q - r + wob, face, 0.016), base - 0.075 - Z, 0.01)

    for i, (cx, cy, turn, size) in enumerate([(0.045, 0.375, 25, 0.105), (0.075, -0.045, -52, 0.088)]):
        t = math.radians(turn)
        u = (X - cx) * math.cos(t) + (Y - cy) * math.sin(t)
        v = -(X - cx) * math.sin(t) + (Y - cy) * math.cos(t)
        half = size * 0.47 * np.sqrt(np.clip(1 - (u / size) ** 2, 0, 1)) * (1 + 0.35 * u / size)
        leaf = np.abs(v) - half
        base = 0.222 + 0.10 * np.abs(v) + 0.018 * np.sin(u / size * 2.2)
        vein = 0.006 * np.exp(-(v / 0.008) ** 2)
        parts[f"basil{i}"] = np.maximum(rounded_and(leaf, Z - (base - vein), 0.010), base - 0.05 - Z)

    return parts, (xs[0], ys[0], zs[0]), step


def save(work, name, field, origin, step):
    np.savez(Path(work) / f"shape-{name}.npz", field=field.astype(np.float32), origin=np.array(origin), step=step)


def build(work, letters, font_file, only=None):
    font = TTFont(font_file)
    for item in letters:
        if only and f"letter-{item['id']}" not in only:
            continue
        save(work, item["id"], *letter(font, item["char"], item["seed"], item["angle"]))
    if not only or "magnet-pizza" in only:
        parts, origin, step = pizza()
        for name, field in parts.items():
            save(work, f"pizza-{name}", field, origin, step)
