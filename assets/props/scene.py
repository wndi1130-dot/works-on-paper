# rust-exception: platform. Runs inside Blender's own Python.
"""One door, one window, one camera: everything that must agree between the pieces lives here.

1 Blender unit is 1 inch. x is right, y is up the door, z is towards the viewer. The door is z = 0.
The light is a picture of a kitchen wrapped around the scene at infinity, so a piece looks the same
wherever the page puts it.
"""
import math
import os
from pathlib import Path

import bpy
import numpy as np

PX = 200                                  # pixels per inch, 2x
WINDOW = np.array([-0.47, 0.50, 0.73])    # where the window is, seen from the door
WINDOW = WINDOW / np.linalg.norm(WINDOW)


def srgb(value):
    """'#RRGGBB' to linear RGB."""
    c = np.array([int(value[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- the kitchen

def kitchen(width=2048):
    """Equirectangular radiance: a tall window upper left, pale walls, a darker floor, one person looking."""
    height = width // 2
    u, v = (np.arange(width) + 0.5) / width, (np.arange(height) + 0.5) / height
    phi, theta = -(u - 0.5) * 2 * math.pi, (v - 0.5) * math.pi
    x = np.cos(theta)[:, None] * np.cos(phi)[None, :]
    y = np.cos(theta)[:, None] * np.sin(phi)[None, :]
    z = np.repeat(np.sin(theta)[:, None], width, axis=1)

    wall = np.array([0.50, 0.505, 0.50])
    ceiling = np.array([0.74, 0.745, 0.735])
    floor = np.array([0.20, 0.17, 0.145])
    up = smooth(0.42, 0.60, y)[..., None]
    down = smooth(-0.40, -0.56, y)[..., None]
    out = wall * (1 - up) * (1 - down) + ceiling * up + floor * down
    # The room is brighter towards its window. This is what gives a flat plastic face its slow gradient.
    out = out * (1 + 0.75 * np.clip(-0.68 * x + 0.73 * y, -1, 1))[..., None]
    # Cool fill from the room on the right, a little darkness straight ahead where somebody stands.
    out = out * (1 + 0.16 * smooth(0.1, 0.9, x)[..., None] * np.array([0.90, 1.0, 1.14]))
    body = np.exp(-((x - 0.05) / 0.20) ** 2) * smooth(0.22, 0.02, y) * smooth(0.55, 0.85, z)
    out = out * (1 - 0.42 * body[..., None])

    # The window: two casements with two panes each, a soft curtain of light around it.
    right = np.cross([0.0, 1.0, 0.0], WINDOW)
    right /= np.linalg.norm(right)
    above = np.cross(WINDOW, right)
    facing = x * WINDOW[0] + y * WINDOW[1] + z * WINDOW[2]
    safe = np.where(facing > 0.05, facing, 1)
    a = (x * right[0] + y * right[1] + z * right[2]) / safe
    b = (x * above[0] + y * above[1] + z * above[2]) / safe
    half_w, half_h = 0.195, 0.255
    soft = 0.012
    inside = smooth(half_w + soft, half_w - soft, np.abs(a)) * smooth(half_h + soft, half_h - soft, np.abs(b))
    bars = smooth(0.010, 0.022, np.abs(a)) * smooth(0.008, 0.018, np.abs(b - 0.05))
    pane = np.where(facing > 0.05, inside * bars, 0)
    sky = np.array([0.97, 1.0, 1.045]) * 12.4
    glow = np.where(facing > 0.05, np.exp(-((a / 0.62) ** 2 + (b / 0.70) ** 2)), 0)
    out = out + glow[..., None] * 0.55
    out = out * (1 - pane[..., None]) + sky * (0.86 + 0.14 * smooth(-0.3, 0.3, b))[..., None] * pane[..., None]

    image = bpy.data.images.new("kitchen", width, height, float_buffer=True, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((height, width, 4), np.float32)
    rgba[..., :3] = out
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    return image


def new_scene(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.012
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 8
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 4
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 6
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = "Raw"
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "32"
    world = bpy.data.worlds.new("kitchen")
    scene.world = world
    world.use_nodes = True
    tree = world.node_tree
    env = tree.nodes.new("ShaderNodeTexEnvironment")
    env.image = kitchen()
    tree.links.new(env.outputs["Color"], tree.nodes["Background"].inputs["Color"])
    world.cycles.sampling_method = "MANUAL"
    world.cycles.sample_map_resolution = 1024

    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.type = "ORTHO"
    camera.location = (0, 0, 20)
    camera.data.clip_end = 60
    scene.collection.objects.link(camera)
    scene.camera = camera

    door = grid_mesh("door", np.array([-40, 40.0]), np.array([-40, 40.0]), lambda X, Y: X * 0)
    door.data.materials.append(principled("enamel", srgb("#E8EDEB"), roughness=0.32))
    return scene


# ---------------------------------------------------------------- meshes

def link(mesh, name):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_from(name, verts, faces, flat=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    mesh.polygons.foreach_set("use_smooth", [not flat] * len(mesh.polygons))
    mesh.update()
    return link(mesh, name)


def grid_mesh(name, xs, ys, height):
    """A sheet z = height(x, y); height may also return (x, y, z)."""
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    got = height(X, Y)
    px, py, pz = got if isinstance(got, tuple) else (X, Y, got)
    n, m = X.shape
    index = np.arange(n * m).reshape(n, m)
    faces = np.stack([index[:-1, :-1], index[1:, :-1], index[1:, 1:], index[:-1, 1:]], -1).reshape(-1, 4)
    obj = mesh_from(name, np.stack([px, py, pz], -1).reshape(-1, 3), faces)
    layer = obj.data.uv_layers.new(name="uv")
    loops = np.empty(len(obj.data.loops), np.int32)
    obj.data.loops.foreach_get("vertex_index", loops)
    flat = np.stack([X, Y], -1).reshape(-1, 2)
    layer.data.foreach_set("uv", flat[loops].astype(np.float32).ravel())
    return obj


def lathe(name, profile, turns=256):
    """Revolve (radius, z) points around z. The first point may sit on the axis."""
    verts, rings = [], []
    for r, z in profile:
        if r < 1e-6:
            rings.append([len(verts)] * turns)
            verts.append((0, 0, z))
        else:
            rings.append(list(range(len(verts), len(verts) + turns)))
            verts += [(r * math.cos(2 * math.pi * k / turns), r * math.sin(2 * math.pi * k / turns), z) for k in range(turns)]
    faces = []
    for a, b in zip(rings, rings[1:]):
        for k in range(turns):
            j = (k + 1) % turns
            face = [a[k], b[k], b[j], a[j]]
            face = list(dict.fromkeys(face))
            if len(face) > 2:
                faces.append(face)
    return mesh_from(name, verts, faces)


def round_rect(w, h, r, corner=24, side=2):
    pts = []
    for cx, cy, start in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(corner + 1):
            t = math.radians(start + 90 * k / corner)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def slab(name, w, h, r, profile, cap=True):
    """A rounded rectangle lofted through (inset, z) steps, from the door up."""
    verts, rings = [], []
    for inset, z in profile:
        ring = round_rect(w - 2 * inset, h - 2 * inset, max(0.002, r - inset))
        rings.append(list(range(len(verts), len(verts) + len(ring))))
        verts += [(x, y, z) for x, y in ring]
    faces = []
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        faces += [(a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]) for k in range(n)]
    if cap:
        faces.append(rings[-1])
    return mesh_from(name, verts, faces)


def volume(path, name):
    """A signed distance volume to a smooth mesh."""
    import openvdb
    data = np.load(path)
    grid = openvdb.FloatGrid(1.0)
    grid.copyFromArray(data["field"])
    points, triangles, quads = grid.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    points = points * float(data["step"]) + data["origin"]
    faces = [tuple(int(i) for i in f[::-1]) for f in quads] + [tuple(int(i) for i in f[::-1]) for f in triangles]
    obj = mesh_from(name, points, faces)
    obj.data.validate()
    return obj


# ---------------------------------------------------------------- materials

def principled(name, color, roughness=0.4, **inputs):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*[float(c) for c in color], 1)
    shader.inputs["Roughness"].default_value = roughness
    for key, value in inputs.items():
        shader.inputs[key.replace("_", " ")].default_value = value
    return material


class Nodes:
    """Small helper so that a material reads like a recipe."""

    def __init__(self, material):
        self.tree = material.node_tree
        self.shader = self.tree.nodes["Principled BSDF"]

    def add(self, kind, settings=None, **inputs):
        node = self.tree.nodes.new(kind)
        for key, value in (settings or {}).items():
            setattr(node, key, value)
        for key, value in inputs.items():
            self.plug(node, key.replace("_", " "), value)
        return node

    def plug(self, node, key, value):
        socket = node.inputs[int(key[1:])] if key[0] == "i" and key[1:].isdigit() else node.inputs[key]
        if isinstance(value, bpy.types.Node):
            value = next(o for o in value.outputs if o.enabled)
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = value

    def set(self, key, value):
        self.plug(self.shader, key, value)

    def math(self, op, a, b=0.0, c=None):
        node = self.add("ShaderNodeMath", {"operation": op}, i0=a, i1=b)
        if c is not None:
            self.plug(node, "i2", c)
        return node

    def remap(self, value, a, b, c, d, clamp=True):
        return self.add("ShaderNodeMapRange", {"clamp": clamp}, i0=value, i1=a, i2=b, i3=c, i4=d)

    def position(self, offset=(0, 0, 0), turn=0.0, scale=(1, 1, 1)):
        coord = self.add("ShaderNodeTexCoord")
        mapping = self.add("ShaderNodeMapping")
        self.tree.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
        mapping.inputs["Location"].default_value = offset
        mapping.inputs["Rotation"].default_value = (0, 0, turn)
        mapping.inputs["Scale"].default_value = scale
        return mapping

    def noise(self, vector, scale, detail=2.0, rough=0.5):
        node = self.add("ShaderNodeTexNoise", Vector=vector, Scale=scale, Detail=detail, Roughness=rough)
        return node.outputs["Fac"] if "Fac" in node.outputs else node.outputs[0]


def picture(path, name):
    """A numpy map (values 0..1) as a Blender image."""
    if name in bpy.data.images:
        return bpy.data.images[name]
    data = np.load(path).astype(np.float32)
    if data.ndim == 2:
        data = np.repeat(data[..., None], 3, axis=2)
    h, w = data.shape[:2]
    image = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = data
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    return image


# ---------------------------------------------------------------- the two passes

def frame(scene, box, px=PX):
    """Aim the camera at box = (x0, y0, x1, y1) in inches; the picture is px per inch."""
    x0, y0, x1, y1 = box
    w, h = round((x1 - x0) * px), round((y1 - y0) * px)
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.resolution_percentage = 100
    scene.camera.data.ortho_scale = max(w, h) / px
    scene.camera.location.x = x0 + w / px / 2
    scene.camera.location.y = y0 + h / px / 2


def shoot(scene, work):
    path = str(Path(work) / f"pass-{os.getpid()}.exr")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(path, check_existing=False)
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    os.remove(path)
    return pixels.reshape(h, w, 4)[::-1].copy()     # top row first


_bare = {}


def bare_door(scene, work):
    """The empty door under this light: the grey card for the whole set."""
    if "door" not in _bare:
        hidden = [o for o in scene.objects if o.type == "MESH" and o.name != "door"]
        for o in hidden:
            o.hide_render = True
        frame(scene, (0, 0, 0.32, 0.32))
        scene.render.film_transparent = False
        _bare["door"] = shoot(scene, work)[..., :3].mean((0, 1))
        for o in hidden:
            o.hide_render = False
    return _bare["door"]


def capture(scene, work, name, box, shadow=True, objects=True, px=PX):
    """Two pictures: the object alone (its alpha is its outline), and the door with only its shadow and colour on it."""
    door = scene.objects["door"]
    things = [o for o in scene.objects if o.type == "MESH" and o.name != "door"]
    white = bare_door(scene, work)
    frame(scene, box, px)
    out = {"white": white, "box": np.array(box, float), "px": np.array(px)}
    if objects:
        door.visible_camera = False
        scene.render.film_transparent = True
        out["object"] = shoot(scene, work)
        door.visible_camera = True
    if shadow:
        samples = scene.cycles.samples
        scene.cycles.samples = max(16, samples // 2)          # soft and matt: the denoiser needs little
        for o in things:
            o.visible_camera = False
        scene.render.film_transparent = False
        out["door"] = shoot(scene, work)[..., :3]
        scene.cycles.samples = samples
        for o in things:
            o.visible_camera = True
    np.savez(Path(work) / f"render-{name}.npz", **out)
    print("rendered", name, flush=True)


def clear(scene):
    for o in list(scene.objects):
        if o.type == "MESH" and o.name != "door":
            mesh = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(mesh)
