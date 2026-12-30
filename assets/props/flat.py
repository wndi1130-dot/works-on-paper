# rust-exception: platform. Runs inside Blender's own Python.
"""Large flat things that mirror the room: the door with its seam, and the glass of the phone.

A flat surface seen by the straight-down camera mirrors one single spot of the room, so it looks dead.
These are taken by a viewer's eye at a real distance instead, with the film parallel to the door: the scale
stays true everywhere, and the window shows up where it would.
"""
import math

import bpy
import numpy as np

import scene as S

SCREEN = (2.66, 5.76, 0.33)                 # the see-through part of the phone: width, height, corner radius
BLEED = 0.16
SEAM = {"top": -9.42, "bottom": -9.80}      # the page is 14.4 in wide, the first screen 9 in tall


def viewer(scene, eye, box, px):
    x0, y0, x1, y1 = box
    scene.render.resolution_x, scene.render.resolution_y = round((x1 - x0) * px), round((y1 - y0) * px)
    longest = max(x1 - x0, y1 - y0)
    data = bpy.data.cameras.new("viewer")
    data.type = "PERSP"
    data.sensor_fit = "AUTO"
    data.sensor_width = data.sensor_height = 36
    data.lens = 36 * eye[2] / longest
    data.shift_x = ((x0 + x1) / 2 - eye[0]) / longest
    data.shift_y = ((y0 + y1) / 2 - eye[1]) / longest
    camera = bpy.data.objects.new("viewer", data)
    camera.location = eye
    scene.collection.objects.link(camera)
    scene.camera = camera


def phone_glass(scene, work):
    """What the dark glass mirrors, laid over the live screen as light only."""
    w, h, _ = SCREEN
    plate = S.grid_mesh("plate", np.linspace(-w, w, 3), np.linspace(-h, h, 3), lambda X, Y: X * 0 + 0.30)
    plate.data.materials.append(S.principled("mirror", (0, 0, 0), roughness=0.12, IOR=1.5))
    white = S.bare_door(scene, work)
    before = scene.camera
    viewer(scene, (2.05, -3.4, 7.6), (-w / 2, -h / 2, w / 2, h / 2), S.PX // 2)
    scene.render.film_transparent = False
    mirror = S.shoot(scene, work)[..., :3]
    scene.camera = before
    np.savez(work / "render-phone-glass.npz", mirror=mirror, white=white)
    print("rendered phone-glass", flush=True)


def door(scene, work):
    """Upper door, seam and lower door as one scene, so that the two files meet without a step."""
    white = S.bare_door(scene, work)
    scene.objects["door"].hide_render = True
    top, bottom, r = SEAM["top"], SEAM["bottom"], 0.15
    turn = np.radians(np.linspace(0, 90, 16))
    upper = [(12.0, 0.0), (0.5, 0.0), (-4.0, 0.0), (-8.0, 0.0), (top + r + 0.05, 0.0)]
    upper += [(top + r - r * math.sin(a), -r + r * math.cos(a)) for a in turn] + [(top, -1.4)]
    lower = [(bottom, -1.4)] + [(bottom - r + r * math.cos(a), -r + r * math.sin(a)) for a in turn]
    lower += [(bottom - r - 0.05, 0.0), (-14.0, 0.0), (-40.0, 0.0)]
    # The rubber: a soft bellows with two folds, set back between the doors.
    rubber = [(top + (bottom - top) * k, -0.40 + 0.055 * abs(math.sin(k * math.pi * 2)) ** 0.7) for k in np.linspace(0, 1, 60)]

    enamel = S.principled("enamel-door", S.srgb("#E8EDEB"), roughness=0.21)
    n = S.Nodes(enamel)
    n.set("Specular IOR Level", 0.17)                      # old enamel: a third of the shine of new lacquer
    wide = n.math("MULTIPLY", n.noise(n.position((4, 2, 0)), 1.5, 1.0), 0.9)
    peel = n.math("ADD", n.noise(n.position(), 5.5, 1.0), wide)
    n.set("Normal", n.add("ShaderNodeBump", Strength=0.30, Distance=0.010, Height=peel))
    gasket = S.principled("gasket", S.srgb("#8E9897"), roughness=0.6)
    for name, line, material in (("upper", upper, enamel), ("lower", lower, enamel), ("rubber", rubber, gasket)):
        verts = [(x, y, z) for y, z in line for x in (-30.0, 44.0)]
        faces = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(line) - 1)]
        S.mesh_from(name, verts, faces).data.materials.append(material)

    scene.render.film_transparent = False
    before = scene.camera
    out = {"white": white}
    eye = (10.2, -9.7, 13.0)
    b = BLEED                   # the denoiser is unsure in the outermost pixels, so they are taken and cut off later
    shots = (("upper", (-b, -9.0 - b, 14.4 + b, b), 100), ("lower", (-b, -18.0 - b, 14.4 + b, -9.0 + b), 100), ("seam", (-b, -10.2, 14.4 + b, -9.0), 200))
    for key, box, px in shots:
        viewer(scene, eye, box, px)
        out[key] = S.shoot(scene, work)[..., :3]
    scene.camera = before
    scene.objects["door"].hide_render = False
    np.savez(work / "render-door.npz", **out)
    print("rendered door", flush=True)
