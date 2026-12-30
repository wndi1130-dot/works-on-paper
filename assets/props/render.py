# rust-exception: platform. Runs inside Blender's own Python.
"""blender -b --factory-startup -t 6 -P render.py -- <work folder> <piece> [<piece> ...]"""
import json
import math
import os
import sys
import time
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
import flat  # noqa: E402
import scene as S  # noqa: E402

WORK, PIECES = Path(sys.argv[sys.argv.index("--") + 1]), sys.argv[sys.argv.index("--") + 2:]
SET = json.loads((HERE / "set.json").read_text(encoding="utf-8"))

# Paper is soft and even, so it needs few samples; plastic and metal need more.
SAMPLES = {"sticky": 40, "receipt": 32, "paper-shadow": 32, "phone": 40, "door": 24}
QUALITY = float(os.environ.get("PROPS_QUALITY", 1))

COLORS = {"red": "#C8261B", "blue": "#1142BC", "yellow": "#F2B705", "green": "#1E7A4C", "black": "#17191A"}


# ---------------------------------------------------------------- materials

def plastic(name, color, seed, rough=(0.17, 0.29), scratch=1.0, glow=0.10):
    """Injection-moulded polystyrene that children have handled for years."""
    base = S.srgb(color)
    base = np.maximum(base - 0.022, base * 0.45)          # the sheen of the room gives this back
    m = S.principled(name, base, IOR=1.50)
    n = S.Nodes(m)
    rng = np.random.default_rng(seed)
    here = n.position(tuple(rng.uniform(-9, 9, 3)), float(rng.uniform(0, 6)))
    smear = n.noise(here, 2.6, 3)
    skin = n.noise(here, 26, 2)
    worn = n.add("ShaderNodeTexImage", {"image": S.picture(WORK / "scratches.npy", "scratches"), "interpolation": "Cubic"},
                 Vector=n.position(tuple(rng.uniform(0, 1, 3)), float(rng.uniform(0, 6)), (0.42, 0.42, 0.42)))
    lines = n.math("MULTIPLY", worn, scratch)
    n.set("Roughness", n.math("ADD", n.remap(smear, 0.32, 0.68, *rough), n.math("MULTIPLY", lines, 0.22)))
    pale = [float(c + (0.62 - c) * 0.30) for c in base]
    n.set("Base Color", n.add("ShaderNodeMix", {"data_type": "RGBA"}, i0=n.math("MULTIPLY", lines, 0.6),
                              i6=(*[float(c) for c in base], 1), i7=(*pale, 1)).outputs[2])
    height = n.math("SUBTRACT", n.math("MULTIPLY", skin, 0.45), n.math("MULTIPLY", lines, 0.8))
    n.set("Normal", n.add("ShaderNodeBump", Strength=0.16, Distance=0.006, Height=height))
    n.set("Subsurface Weight", glow)
    n.set("Subsurface Radius", tuple(float(0.4 + c) for c in base))
    n.set("Subsurface Scale", 0.05)
    return m


# ---------------------------------------------------------------- pieces

def letter(scene, item):
    obj = S.volume(WORK / f"shape-{item['id']}.npz", item["id"])
    obj.data.materials.append(plastic(item["id"], COLORS[item["color"]], item["seed"], glow=0.12 if item["color"] != "yellow" else 0.2))
    v = np.array([p.co for p in obj.data.vertices])
    x0, y0, x1, y1 = v[:, 0].min(), v[:, 1].min(), v[:, 0].max(), v[:, 1].max()
    S.capture(scene, WORK, f"letter-{item['id']}", (x0 - 0.30, y0 - 0.60, x1 + 0.58, y1 + 0.28))


def fillet(r, z, radius, start, stop, steps=14):
    """Arc of a profile: centre (r, z), angles in degrees, 0 = outwards, 90 = towards the viewer."""
    return [(r + radius * math.cos(math.radians(a)), z + radius * math.sin(math.radians(a))) for a in np.linspace(start, stop, steps)]


def magnet(scene, name, color):
    R = 0.45
    if color == "steel":
        body = [(R - 0.012, 0.0), (R - 0.004, 0.006), (R, 0.02), (R, 0.235)] + fillet(R - 0.022, 0.235, 0.022, 0, 90, 8)
        body += [(r, 0.257 + 0.0015 * (1 - (r / 0.42) ** 2)) for r in np.linspace(R - 0.03, 0.0, 40)]
        obj = S.lathe(name, body)
        m = S.principled("steel", (0.60, 0.605, 0.60), roughness=0.26, Metallic=1.0)
        n = S.Nodes(m)
        coord = n.add("ShaderNodeTexCoord")
        length = n.add("ShaderNodeVectorMath", {"operation": "LENGTH"})
        n.tree.links.new(coord.outputs["Object"], length.inputs[0])
        rings = n.add("ShaderNodeTexNoise", {"noise_dimensions": "1D"}, W=n.math("MULTIPLY", length.outputs["Value"], 150.0), Scale=1.0, Detail=3.0)
        ring = rings.outputs[0]
        smear = n.noise(n.position((3, 1, 2)), 3.0, 3)
        n.set("Roughness", n.math("ADD", n.remap(ring, 0.3, 0.7, 0.20, 0.32), n.remap(smear, 0.35, 0.7, 0, 0.10)))
        n.set("Normal", n.add("ShaderNodeBump", Strength=0.22, Distance=0.002, Height=ring))
        n.set("Anisotropic", 0.72)
        tangent = n.add("ShaderNodeTangent", {"direction_type": "RADIAL", "axis": "Z"})
        n.set("Tangent", tangent)
        obj.data.materials.append(m)
    else:
        # A capped magnet: a straight skirt, a soft shoulder, a low dome with a shallow finger dish.
        body = [(R - 0.008, 0.004), (R, 0.014), (R - 0.004, 0.115)] + fillet(R - 0.079, 0.120, 0.075, 0, 72, 18)
        r0, z0 = body[-1]
        rise = [(r, z0 + 0.055 * (1 - (r / r0) ** 2) ** 0.9) for r in np.linspace(r0, 0, 60)[1:]]
        obj = S.lathe(name, body + rise)
        obj.data.materials.append(plastic(name, COLORS[color], 40 + len(color), rough=(0.15, 0.26), scratch=0.9, glow=0.05))
    S.capture(scene, WORK, f"magnet-{name}", (-0.72, -1.02, 0.98, 0.72))


def pizza(scene):
    paint = {
        "dough": ("#D9A45E", 0.42), "sauce": ("#A8281A", 0.30), "cheese": ("#F1BC45", 0.27), "crust": ("#C5823C", 0.40),
        "pepperoni": ("#B1301F", 0.30), "basil": ("#2F7A3A", 0.36),
    }
    for path in sorted(WORK.glob("shape-pizza-*.npz")):
        part = path.stem.replace("shape-pizza-", "")
        kind = part.rstrip("0123456789")
        color, rough = paint[kind]
        obj = S.volume(path, part)
        m = plastic(part, color, 60 + len(part), rough=(rough - 0.05, rough + 0.08), scratch=0.5, glow=0.12)
        n = S.Nodes(m)
        if kind in ("crust", "cheese", "pepperoni", "dough"):
            base = np.array(S.srgb(color))
            toast = base * np.array({"crust": [0.42, 0.30, 0.20], "dough": [0.6, 0.5, 0.4], "cheese": [0.80, 0.50, 0.22], "pepperoni": [0.55, 0.40, 0.40]}[kind])
            old = n.shader.inputs["Base Color"].links[0].from_socket
            spots = n.noise(n.position((2.0, 5.0, 1.0)), {"crust": 5.0, "dough": 4.0, "cheese": 5.5, "pepperoni": 14.0}[kind], 4)
            amount = n.remap(spots, *{"crust": (0.45, 0.72, 0, 0.85), "dough": (0.4, 0.7, 0, 0.6), "cheese": (0.54, 0.72, 0, 0.75), "pepperoni": (0.45, 0.65, 0, 0.6)}[kind])
            n.set("Base Color", n.add("ShaderNodeMix", {"data_type": "RGBA"}, i0=amount, i6=old, i7=(*[float(c) for c in toast], 1)).outputs[2])
        obj.data.materials.append(m)
    S.capture(scene, WORK, "magnet-pizza", (-0.95, -1.25, 1.2, 0.95))


def phone(scene):
    w, h, r, depth = 2.9, 6.0, 0.44, 0.30
    arc = lambda inset, z, rad, a, b, k=10: [(inset + rad - rad * math.cos(math.radians(t)), z + rad * math.sin(math.radians(t))) for t in np.linspace(a, b, k)]
    lift = 0.02
    side = [(0.055, lift), (0.02, lift + 0.012), (0.0, lift + 0.05), (0.0, lift + depth - 0.055)] + arc(0.0, lift + depth - 0.055, 0.045, 0, 78)
    side += [(0.050, lift + depth - 0.012), (0.054, lift + depth - 0.016)]
    rim = S.slab("rim", w, h, r, side, cap=False)
    metal = S.principled("rim", (0.30, 0.31, 0.32), roughness=0.27, Metallic=1.0)
    n = S.Nodes(metal)
    n.set("Roughness", n.remap(n.noise(n.position(), 5.0, 3), 0.3, 0.7, 0.22, 0.34))
    rim.data.materials.append(metal)
    z = lift + depth - 0.018
    glass = S.slab("glass", w, h, r, [(0.052, z - 0.01), (0.0535, z), (0.0565, z + 0.004), (0.064, z + 0.0065), (0.080, z + 0.0075)])
    black = S.principled("glass", (0.006, 0.0065, 0.007), roughness=0.07, IOR=1.5)
    glass.data.materials.append(black)
    for y0, y1, x in ((0.75, 1.25, 1), (1.05, 1.42, -1), (0.52, 0.89, -1)):
        key = S.slab("key", 0.045, y1 - y0, 0.02, [(0.0, lift + 0.09), (0.0, lift + 0.19), (0.004, lift + 0.2)])
        key.location = (x * (w / 2 + 0.002), (y0 + y1) / 2, 0)
        key.data.materials.append(metal)
    ear = S.slab("ear", 0.42, 0.034, 0.016, [(0.0, z + 0.004), (0.0, z + 0.0082)])
    ear.location = (0, h / 2 - 0.105, 0)
    ear.data.materials.append(S.principled("ear", (0.03, 0.03, 0.032), roughness=0.6))
    S.capture(scene, WORK, "phone", (-w / 2 - 0.42, -h / 2 - 0.75, w / 2 + 0.72, h / 2 + 0.42))


def paper(name, color, seed, rough=0.62, through=0.25, grain=1.0, sheen=0.3):
    m = S.principled(name, S.srgb(color), roughness=rough, IOR=1.45)
    n = S.Nodes(m)
    n.set("Specular IOR Level", sheen)
    here = n.position((seed, seed * 2, 0))
    fibre = n.noise(here, 70, 4, 0.6)
    n.set("Normal", n.add("ShaderNodeBump", Strength=0.10 * grain, Distance=0.004, Height=fibre))
    # Light that comes through the sheet from behind.
    tree = m.node_tree
    out = next(x for x in tree.nodes if x.type == "OUTPUT_MATERIAL")
    back = n.add("ShaderNodeBsdfTranslucent")
    back.inputs["Color"].default_value = (*[float(c) for c in S.srgb(color)], 1)
    mix = n.add("ShaderNodeMixShader", i0=through)
    tree.links.new(n.shader.outputs[0], mix.inputs[1])
    tree.links.new(back.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def sticky(scene):
    s = 2.6
    t = np.linspace(-s / 2, s / 2, 120)

    def lay(X, Y):
        v = np.clip((s / 2 - Y) / s, 0, 1)                 # 0 at the glued top, 1 at the free edge
        u = X / (s / 2)
        free = np.clip((v - 0.24) / 0.76, 0, 1)
        lift = 0.012 + 0.30 * free ** 2.1 * (1 + 0.24 * u + 0.12 * u * u)
        slope = 0.11 * free ** 3
        return X, Y + slope * (1 + 0.15 * u), lift
    obj = S.grid_mesh("note", t, t, lay)
    obj.data.materials.append(paper("note", "#FFEC90", 3, through=0.10))
    S.capture(scene, WORK, "sticky", (-1.6, -2.1, 2.1, 1.6))


def receipt(scene):
    w = 2.6
    xs = np.linspace(-w / 2, w / 2, 90)
    paper_white = paper("thermal", "#FEFEFB", 5, rough=0.42, through=0.10, grain=0.5, sheen=0.5)

    def cup(X):
        u = X / (w / 2)
        return 0.030 + 0.030 * u * u + 0.010 * u
    ys = np.linspace(-12, 12, 60)
    strip = S.grid_mesh("strip", xs, ys, lambda X, Y: cup(X))
    strip.data.materials.append(paper_white)
    S.capture(scene, WORK, "receipt-middle", (-1.6, -0.5, 1.9, 0.5))
    S.clear(scene)

    # Top: cut straight, curling a little towards the viewer the way the roll wants to.
    ys = np.concatenate([np.linspace(-12, -1.6, 10), np.linspace(-1.5, 0, 90)])

    def top(X, Y):
        t = np.clip((Y + 1.0) / 1.0, 0, 1)
        return X, Y - 0.02 * t ** 3, cup(X) + 0.085 * t ** 2.4
    strip = S.grid_mesh("strip", xs, ys, top)
    strip.data.materials.append(paper_white)
    S.capture(scene, WORK, "receipt-top", (-1.6, -1.5, 1.9, 0.3))
    S.clear(scene)

    # Bottom: torn on the printer's saw teeth, and it curls more.
    teeth = 38
    xs = np.linspace(-w / 2, w / 2, teeth * 12 + 1)
    rng = np.random.default_rng(8)
    knots = rng.normal(0, 1, 14)
    drift = np.interp(xs, np.linspace(-w / 2, w / 2, 14), knots) * 0.008
    phase = (xs + w / 2) / (w / teeth)
    saw = np.abs((phase % 1) - 0.5) * 2 * 0.052
    saw *= np.interp(np.floor(phase), np.arange(teeth + 1), rng.uniform(0.75, 1.1, teeth + 1))
    edge = saw + drift
    vs = np.concatenate([np.linspace(0, 0.8, 10)[:-1], np.linspace(0.8, 1, 110)])

    def bottom(X, V):
        e = np.interp(X, xs, edge)
        Y = 12 * (1 - V) + e * np.clip((V - 0.985) / 0.015, 0, 1)
        t = np.clip((1.5 - Y) / 1.5, 0, 1)
        return X, Y + 0.05 * t ** 3, cup(X) + 0.17 * t ** 2.2 * (1 + 0.25 * X / w)
    strip = S.grid_mesh("strip", xs, vs, bottom)
    strip.data.materials.append(paper_white)
    S.capture(scene, WORK, "receipt-bottom", (-1.6, -0.6, 1.9, 1.9))


def letter_shadow(scene):
    w, h = 8.5, 11.0
    xs, ys = np.linspace(-w / 2, w / 2, 90), np.linspace(-h / 2, h / 2, 130)

    def lay(X, Y):
        v = (h / 2 - Y) / h
        u = X / (w / 2)
        rest = 0.018 + 0.05 * v
        belly = 0.035 * np.sin(np.clip(v * 3.2, 0, math.pi)) * (1 - u * u)      # it sags between the magnets
        foot = 0.21 * np.clip((v - 0.72) / 0.28, 0, 1) ** 2.0 * (1 + 0.22 * u)
        side = 0.03 * u * u * smoothstep(0.08, 0.4, v)
        return X, Y, rest + belly + foot + side
    smoothstep = S.smooth
    obj = S.grid_mesh("sheet", xs, ys, lay)
    obj.data.materials.append(paper("sheet", "#FFFFFF", 9, through=0.08))
    S.capture(scene, WORK, "paper-shadow", (-w / 2 - 0.35, -h / 2 - 0.75, w / 2 + 0.7, h / 2 + 0.35), objects=False, px=S.PX // 2)      # nothing in it is sharp


# ---------------------------------------------------------------- run

def main():
    letters = {f"letter-{i['id']}": i for i in SET["letters"]}
    scene = S.new_scene(96)
    for piece in PIECES:
        began = time.time()
        S.clear(scene)
        scene.cycles.samples = max(16, round(SAMPLES.get(piece, 96) * QUALITY))
        if piece in letters:
            letter(scene, letters[piece])
        elif piece in ("magnet-red", "magnet-black", "magnet-steel"):
            magnet(scene, piece[7:], piece[7:])
        elif piece == "magnet-pizza":
            pizza(scene)
        elif piece == "phone":
            phone(scene)
            S.clear(scene)
            flat.phone_glass(scene, WORK)
        elif piece == "door":
            flat.door(scene, WORK)
        elif piece == "sticky":
            sticky(scene)
        elif piece == "receipt":
            receipt(scene)
        elif piece == "paper-shadow":
            letter_shadow(scene)
        else:
            raise SystemExit(f"unknown piece {piece}")
        print(f"{piece} {time.time() - began:.1f}s", flush=True)


main()
