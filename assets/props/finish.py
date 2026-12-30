# rust-exception: platform. Continues in the numpy arrays that Blender's Python leaves behind.
"""From linear light to pictures for the page: one exposure, one tone curve, honest transparent shadows."""
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ENAMEL = np.array([0xE8, 0xED, 0xEB]) / 255
SHADOW = np.array([38, 52, 58]) / 255        # the deepest a shadow may go, docs/ART.md rule 3


def to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0) + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(c, 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def tone(x, knee=0.86):
    """Straight up to the enamel, then a soft roll-off, as film does with a window highlight."""
    over = np.maximum(x - knee, 0)
    return np.where(x > knee, knee + (1 - knee) * (1 - np.exp(-over / (1 - knee))), x)


def develop(linear, white):
    """Expose so that the empty door is exactly the enamel colour."""
    return np.clip(to_srgb(tone(linear * (to_linear(ENAMEL) / white))), 0, 1)


def shadow_layer(door, white):
    """The see-through layer that turns a plain enamel door into the shadowed one, colour spill included."""
    before = develop(white[None, None, :], white)
    after = np.minimum(develop(door, white), before)
    fall = before - after
    grey = fall.mean(-1, keepdims=True)
    fall = np.maximum(grey + 0.5 * (fall - grey), 0)      # keep half of the colour that spills off the plastic
    alpha = np.clip((fall / (before - SHADOW)).max(-1), 0, 1)
    # The faintest shade would run on for inches and only show where the picture ends, so it is let go gently.
    # The render is least sure of itself there, so the faint part is also smoothed; the dark part keeps its edge.
    calm = gaussian_filter(alpha, 7)
    faint = np.clip((0.16 - np.maximum(alpha, calm)) / 0.10, 0, 1)
    alpha = alpha * (1 - faint) + calm * faint
    t = np.clip((alpha - 0.004) / 0.075, 0, 1)
    alpha = alpha * t * t * (3 - 2 * t)
    color = np.where(alpha[..., None] > 0, before - fall / np.maximum(alpha, 1e-4)[..., None], SHADOW)
    return np.clip(color, 0, 1), alpha


def compose(shot):
    """Object over its own shadow, straight alpha."""
    white = shot["white"]
    color, alpha = shadow_layer(shot["door"], white)
    if "object" not in shot:
        return np.dstack([color, alpha]), None
    obj = shot["object"]
    cover = np.clip(obj[..., 3], 0, 1)
    plain = develop(obj[..., :3] / np.maximum(cover, 1e-4)[..., None], white)
    total = cover + alpha * (1 - cover)
    mixed = plain * cover[..., None] + color * (alpha * (1 - cover))[..., None]
    out = np.where(total[..., None] > 1e-4, mixed / np.maximum(total, 1e-4)[..., None], SHADOW)
    return np.dstack([out, total]), cover


def load(work, name):
    with np.load(Path(work) / f"render-{name}.npz") as data:
        return {k: data[k] for k in data.files}


def to_image(rgba, seed=1):
    """8 bits. A door gets a breath of noise first, so that its slow gradient does not band."""
    rng = np.random.default_rng(seed)
    if rgba.shape[2] == 3:
        grain = rng.normal(0, 0.0016, rgba.shape[:2])[..., None]
        return Image.fromarray(((rgba + grain) * 255 + 0.5).clip(0, 255).astype(np.uint8), "RGB")
    return Image.fromarray((rgba * 255 + 0.5).clip(0, 255).astype(np.uint8), "RGBA")


def grain(rgba, amount=0.0045, tile=200, seed=6):
    """Paper is never one even colour. The pattern repeats every tile rows, like the middle of the receipt."""
    rng = np.random.default_rng(seed)
    h, w = rgba.shape[:2]
    noise = rng.normal(0, 1, (tile, w))
    noise = 0.6 * noise + 2.2 * gaussian_filter(noise, 1.2, mode="wrap")
    rgba = rgba.copy()
    solid = rgba[..., 3:] > 0.98
    rgba[..., :3] = np.where(solid, np.clip(rgba[..., :3] + amount * noise[np.arange(h) % tile][..., None], 0, 1), rgba[..., :3])
    return rgba


def trim(rgba, even=2):
    """Cut the empty border. Returns the picture and how many pixels came off left and top."""
    rows, cols = np.where(rgba[..., 3] > 1 / 255)
    y0, y1 = max(0, rows.min() - 2) // even * even, min(rgba.shape[0], rows.max() + 3)
    x0, x1 = max(0, cols.min() - 2) // even * even, min(rgba.shape[1], cols.max() + 3)
    y1, x1 = y0 + (y1 - y0) // even * even, x0 + (x1 - x0) // even * even
    return rgba[y0:y1, x0:x1], x0, y0


def fade_edges(rgba, px=24):
    """A shadow must reach nothing before the picture ends."""
    h, w = rgba.shape[:2]
    ramp = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / px, 0, 1)
    rgba = rgba.copy()
    edge = np.minimum(ramp(h)[:, None], ramp(w)[None, :])
    rgba[..., 3] *= edge * edge * (3 - 2 * edge)
    return rgba


def webp(image, path, quality=86, alpha_quality=100):
    buffer = io.BytesIO()
    image.save(buffer, "WEBP", quality=quality, alpha_quality=alpha_quality, method=6, exact=False)
    Path(path).write_bytes(buffer.getvalue())
    return len(buffer.getvalue())


def bounds(cover, x0=0, y0=0):
    rows, cols = np.where(cover > 0.5)
    return [int(cols.min() - x0), int(rows.min() - y0), int(cols.max() + 1 - cols.min()), int(rows.max() + 1 - rows.min())]


def dump(data, path):
    Path(path).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
