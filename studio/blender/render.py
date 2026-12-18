"""Render listed frames of one saved scene. Never edits or saves the .blend.

Run by blender.mjs: blender --factory-startup --disable-autoexec -b scene.blend -P render.py -- job.json
"""
import json
import os
import sys

import bpy


def fail(message):
    print("STUDIO_ERROR " + message, flush=True)
    os._exit(3)


def use_gpu(scene):
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    if not any(d.use for d in prefs.devices):
        fail("No OptiX graphics card found. Rendering on the processor would take far too long.")
    scene.cycles.device = "GPU"


def set_engine(scene, engine):
    for name in ["CYCLES"] if engine == "cycles" else ["BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"]:
        try:
            scene.render.engine = name
            return
        except TypeError:
            continue
    fail("This Blender version has no %s engine." % engine)


def main():
    with open(sys.argv[sys.argv.index("--") + 1], encoding="utf-8") as f:
        job = json.load(f)
    scene = bpy.context.scene
    r = scene.render
    if scene.camera is None:
        fail("The scene has no active camera.")
    fps = r.fps / r.fps_base
    if abs(fps - job["fps"]) > 0.001:
        fail("The scene is set to %g fps but the project is %g fps." % (fps, job["fps"]))
    missing = sorted({i.filepath for i in bpy.data.images
                      if i.source == "FILE" and i.users and not i.packed_file
                      and not os.path.exists(bpy.path.abspath(i.filepath, library=i.library))})
    if missing:
        fail("Missing image files: " + ", ".join(missing))

    r.resolution_x, r.resolution_y = job["width"], job["height"]
    r.resolution_percentage = 100
    r.use_border = False
    r.use_persistent_data = True
    if hasattr(r.image_settings, "media_type"):
        r.image_settings.media_type = "IMAGE"
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.color_depth = "8"
    set_engine(scene, job["engine"])
    if job["engine"] == "cycles":
        use_gpu(scene)
        scene.cycles.samples = job["samples"]
    else:
        scene.eevee.taa_render_samples = job["samples"]

    for frame in job["frames"]:
        scene.frame_set(frame)
        r.filepath = os.path.join(job["dir"], "f_%04d.png" % frame)
        bpy.ops.render.render(write_still=True)
        print("STUDIO_FRAME %d" % frame, flush=True)


try:
    main()
except Exception as e:  # Blender would otherwise exit 0 after a script error
    fail("%s: %s" % (type(e).__name__, e))
