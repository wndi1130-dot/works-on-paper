# rust-exception: platform. Continues in the numpy arrays that Blender's Python leaves behind.
"""Turns the renders into site/ui/props/*.webp and writes props.json, the one file the page needs to read."""
from pathlib import Path

import numpy as np
from PIL import Image

import finish as F

PX = 200
SCREEN = (2.66, 5.76, 0.33)
FIRST_SCREEN = ["door", "phone", "phone-glass", "receipt-top", "receipt-middle", "receipt-bottom",
                "magnet-red", "magnet-black", "magnet-pizza", "paper-shadow"]      # and every letter
ABOUT = {
    "magnet-red": "Round magnet, 0.9 in.",
    "magnet-black": "Round magnet, 0.9 in.",
    "magnet-steel": "Round turned steel magnet, 0.9 in.",
    "magnet-pizza": "Pizza slice magnet for the restaurant card.",
    "phone": "Dark slab. The screen is a hole: put the live screen under this picture, at 'screen'.",
    "phone-glass": "Light mirrored by the glass. Lay it over the live screen, same rectangle as 'screen'.",
    "sticky": "Blank sticky note, 2.6 in square, glued along the top, free edge lifting.",
    "receipt-top": "Thermal paper, cut edge. Stack on receipt-middle with no gap.",
    "receipt-middle": "Repeats downwards: background-repeat repeat-y.",
    "receipt-bottom": "Torn edge. Stack under receipt-middle with no gap.",
    "paper-shadow": "Only the shadow of a Letter sheet held by its top corners. Put the HTML sheet at 'object'.",
    "door": "First screen of the door. Text may sit on it.",
    "door-lower": "Second screen: seam, rubber and lower door. Meets the bottom of door without a step.",
    "door-dim": "door with the kitchen light off.",
    "door-lower-dim": "door-lower with the kitchen light off.",
}


def inches(px):
    return round(px / PX, 3)


class Out:
    def __init__(self, folder):
        self.folder = Path(folder)
        self.folder.mkdir(parents=True, exist_ok=True)

    def save(self, name, rgba, box=None, quality=86, alpha_quality=100, shrink=1, **more):
        rgba = rgba[:rgba.shape[0] // shrink * shrink, :rgba.shape[1] // shrink * shrink]
        image = F.to_image(rgba, seed=sum(map(ord, name)))
        if shrink > 1:
            image = image.resize((image.width // shrink, image.height // shrink), Image.LANCZOS)
            more["shrink"] = shrink
        size = F.webp(image, self.folder / f"{name}.webp", quality, alpha_quality)
        h, w = rgba.shape[:2]
        entry = {"file": f"{name}.webp", "px": [image.width, image.height], "in": [inches(w), inches(h)]}
        if box:
            entry["object"] = [inches(v) for v in box]
        entry["bytes"] = size
        entry.update(more)
        if name in ABOUT:
            entry["about"] = ABOUT[name]
        return entry


def enlarge(a):
    """Twice the size, for pictures with nothing sharp in them."""
    h, w = a.shape[:2]
    return np.dstack([np.asarray(Image.fromarray(a[..., c].astype(np.float32)).resize((w * 2, h * 2), Image.BICUBIC)) for c in range(a.shape[2])])


def cut_out(shot, keep=None):
    rgba, cover = F.compose(shot)
    rgba = F.fade_edges(rgba)
    rgba, x, y = F.trim(rgba)
    box = F.bounds(cover[y:y + rgba.shape[0], x:x + rgba.shape[1]]) if cover is not None else None
    return rgba, box, x, y


def rounded_mask(shape, x, y, w, h, r):
    """1 inside a rounded rectangle given in pixels, with a one pixel soft edge."""
    Y, X = np.mgrid[0:shape[0], 0:shape[1]] + 0.5
    qx, qy = np.abs(X - x - w / 2) - w / 2 + r, np.abs(Y - y - h / 2) - h / 2 + r
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    return np.clip(0.5 - d, 0, 1)


def phone(work, out):
    shot = F.load(work, "phone")
    rgba, box, x, y = cut_out(shot)
    x0, _, _, y1 = shot["box"]
    w, h, r = SCREEN
    sx, sy = (-w / 2 - x0) * PX - x, (y1 - h / 2) * PX - y
    rgba[..., 3] *= 1 - rounded_mask(rgba.shape, sx, sy, w * PX, h * PX, r * PX)
    screen = {"screen": [inches(sx), inches(sy), w, h], "screenRadius": r}
    entries = {"phone": out.save("phone", rgba, box, 88, **screen)}

    glass = F.load(work, "phone-glass")
    light = F.develop(glass["mirror"], glass["white"])
    light = np.asarray(Image.fromarray((light.mean(-1) * 65535).astype(np.uint16)).resize((round(w * PX), round(h * PX)), Image.BICUBIC), float) / 65535
    light = np.clip(light - np.quantile(light, 0.05), 0, None)
    light *= 0.17 / light.max()
    mask = rounded_mask(light.shape, 0, 0, w * PX, h * PX, r * PX)
    layer = np.dstack([np.ones_like(light) * c for c in (0.93, 0.97, 1.0)] + [light * mask])
    entries["phone-glass"] = out.save("phone-glass", layer, [0, 0, *layer.shape[1::-1]], 60)
    return entries


def receipt(work, out):
    """The middle is the same in every row except for the grain, and the ends run into it exactly."""
    middle_shot = F.load(work, "receipt-middle")
    middle, cover = F.compose(middle_shot)
    row = middle.mean(0)
    x_fade = np.clip(np.minimum(np.arange(len(row)), np.arange(len(row))[::-1]) / 14, 0, 1)
    row[:, 3] *= x_fade
    cols = np.where(row[:, 3] > 1 / 255)[0]
    x0, x1 = cols.min() // 2 * 2, (cols.max() + 2) // 2 * 2
    tile = np.repeat(row[None, x0:x1], 200, axis=0)
    span = F.bounds(cover[:, x0:x1])
    entries = {}
    for end in ("top", "bottom"):
        rgba, cover = F.compose(F.load(work, f"receipt-{end}"))
        rgba[:, :, 3] *= x_fade[None, :]
        n = rgba.shape[0]
        reach = 120
        t = np.zeros(n)
        if end == "top":
            t[n - reach:] = np.linspace(0, 1, reach)
            fade = np.clip(np.arange(n) / 14, 0, 1)
        else:
            t[:reach] = np.linspace(1, 0, reach)
            fade = np.clip(np.arange(n)[::-1] / 14, 0, 1)
        rgba[..., 3] *= fade[:, None]
        t = (t * t * (3 - 2 * t))[:, None, None]
        # Mix premultiplied, so that a see-through pixel cannot tint its neighbour.
        a = rgba[..., 3:] * (1 - t) + row[None, :, 3:] * t
        rgb = (rgba[..., :3] * rgba[..., 3:] * (1 - t) + row[None, :, :3] * row[None, :, 3:] * t) / np.maximum(a, 1e-4)
        whole = np.dstack([rgb, a])[:, x0:x1]
        rows = np.where(whole[..., 3].max(1) > 1 / 255)[0]
        y0, y1 = rows.min() // 2 * 2, (rows.max() + 2) // 2 * 2
        whole = whole[y0:y1]
        box = F.bounds(cover[y0:y1, x0:x1])
        entries[f"receipt-{end}"] = out.save(f"receipt-{end}", F.grain(whole), box, 90)
    entries["receipt-middle"] = out.save("receipt-middle", F.grain(tile), [span[0], 0, span[2], 200], 90)
    return entries


def door(work, out):
    """Exposure, the fall of light across the kitchen wall, and the same metal with the light off."""
    shot = F.load(work, "door")
    white = shot["white"]
    gain = F.to_linear(F.ENAMEL) / white
    up, low, seam = (shot[k] * gain for k in ("upper", "lower", "seam"))

    cut = up.shape[0] - 900                                    # both pictures show this much around the join
    t = np.linspace(0, 1, cut)[:, None, None]
    join = up[-cut:] * (1 - t) + low[:cut] * t
    whole = enlarge(np.concatenate([up[:-cut], join, low[cut:]])).astype(np.float32)[cut:-cut, cut:-cut]
    seam = seam[:, cut:-cut]
    n = seam.shape[0]
    t = np.clip((n - 1 - np.arange(n)) / 30, 0, 1)[:, None, None]
    lead = np.clip(np.arange(n) / 30, 0, 1)[:, None, None]
    t = np.minimum(t, lead)
    whole[1800:1800 + n] = seam * t + whole[1800:1800 + n] * (1 - t)

    h, w = whole.shape[:2]
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    away = np.hypot((X / w + 0.05), (Y / 1800 + 0.05) * 0.8)
    fall = 1.045 - 0.070 * np.clip(away, 0, 2.4) ** 1.1
    middle = np.median(whole[840:960, 1380:1500] * fall[840:960, 1380:1500, None], axis=(0, 1))
    whole = whole * fall[..., None] * (F.to_linear(F.ENAMEL) / middle)

    # Orange peel: sprayed enamel is never flat. It shows most where something bright is mirrored.
    rng = np.random.default_rng(3)
    def waves(cell):
        field = rng.normal(0, 1, (h // cell + 3, w // cell + 3)).astype(np.float32)
        big = np.asarray(Image.fromarray(field).resize(((w // cell + 3) * cell, (h // cell + 3) * cell), Image.BICUBIC))
        return big[cell:cell + h, cell:cell + w]
    peel = 0.75 * waves(7) + 0.45 * waves(13)
    mirrored = np.clip(whole[..., 1] / F.to_linear(F.ENAMEL)[1] - 1, 0, 0.25)
    whole = whole * (1 + (0.0085 + 0.05 * mirrored) * peel)[..., None]

    entries = {}
    dim_to = F.to_linear(np.array([0x20, 0x28, 0x2B]) / 255)
    day = np.clip(F.to_srgb(F.tone(whole, 0.90)), 0, 1)
    night = np.clip(F.to_srgb(whole / F.to_linear(F.ENAMEL) * dim_to), 0, 1)
    for tag, picture, quality in (("", day, 96), ("-dim", night, 95)):
        for name, part in (("door", picture[:1800]), ("door-lower", picture[1800:])):
            entries[name + tag] = out.save(name + tag, part, quality=quality)
    foot = lambda p: "#" + "".join(f"{round(float(v) * 255):02X}" for v in np.median(p[-40:], axis=(0, 1)))
    entries["door-lower"]["below"], entries["door-lower-dim"]["below"] = foot(day), foot(night)
    return entries


def sign(entries, letters):
    """Where each letter sits so that the door reads WORKS / ON / PAPER, a little uneven, as a family leaves it."""
    rows = [letters[:5], letters[5:7], letters[7:]]
    nudge = {"w": (0, 0.0), "o1": (-0.02, -0.055), "r1": (0.0, 0.045), "k": (0.01, -0.03), "s": (0.03, 0.07),
             "o2": (0.03, 0.03), "n": (0.05, -0.05), "p1": (0.02, 0.02), "a": (-0.01, 0.06), "p2": (0.0, -0.045), "e": (0.02, 0.035), "r2": (0.03, -0.03)}
    places = {}
    for line, row in enumerate(rows):
        x = 0.0
        for item in row:
            name = f"letter-{item['id']}"
            ox, oy, w, h = entries[name]["object"]
            dx, dy = nudge[item["id"]]
            mid = 0.5 + line * 1.16
            places[name] = [round(x + dx - ox, 3), round(mid + dy - oy - h / 2, 3)]
            x += w + 0.095
    return places


def publish(work, folder, config):
    work, out = Path(work), Out(folder)
    have = lambda n: (work / f"render-{n}.npz").exists()
    entries = {}
    for item in config["letters"]:
        name = f"letter-{item['id']}"
        if have(name):
            rgba, box, *_ = cut_out(F.load(work, name))
            entries[name] = out.save(name, rgba, box, 92, letter=item["char"])
    for name in ("magnet-red", "magnet-black", "magnet-steel", "magnet-pizza", "sticky"):
        if have(name):
            rgba, box, *_ = cut_out(F.load(work, name))
            rgba = F.grain(rgba) if name == "sticky" else rgba
            entries[name] = out.save(name, rgba, box, 91)
    if have("phone") and have("phone-glass"):
        entries.update(phone(work, out))
    if have("receipt-top") and have("receipt-middle") and have("receipt-bottom"):
        entries.update(receipt(work, out))
    if have("paper-shadow"):
        shot = F.load(work, "paper-shadow")
        rgba, _ = F.compose(shot)
        if shot["px"] < PX:
            rgba = enlarge(rgba)
        rgba, x, y = F.trim(F.fade_edges(rgba))
        x0, _, _, y1 = shot["box"]
        box = [(-4.25 - x0) * PX - x, (y1 - 5.5) * PX - y, 8.5 * PX, 11 * PX]
        entries["paper-shadow"] = out.save("paper-shadow", rgba, box, 50, 60, shrink=4)  # nothing in it is sharp
    if have("door"):
        entries.update(door(work, out))
    letters = [i for i in config["letters"] if f"letter-{i['id']}" in entries]
    first = [n for n in entries if n in FIRST_SCREEN or n.startswith("letter-")]
    data = {
        "note": "Made by assets/props/build.py. 'in' and 'object' are inches on the door; 100 CSS px = 1 in; pictures are 2x. "
                "'object' is [x, y, width, height] of the thing itself inside its picture; the rest is its shadow. "
                "'sign' is the top left corner of each letter picture, from the top left of the sign.",
        "cssPxPerInch": 100,
        "pxPerInch": PX,
        "dim": {"about": "In the dim kitchen lay the same pictures on door-dim with this filter.", "filter": "brightness(.62) saturate(.9)"},
        "firstScreenBytes": sum(entries[n]["bytes"] for n in first),
        "sign": sign(entries, config["letters"]) if len(letters) == len(config["letters"]) else {},
        "props": entries,
    }
    F.dump(data, out.folder / "props.json")
    print("first screen", data["firstScreenBytes"], "bytes,", len(entries), "pictures")
    for name, e in entries.items():
        print(f"  {name:16s} {e['px'][0]:5d} x {e['px'][1]:<5d} {e['bytes'] / 1000:7.1f} KB")
