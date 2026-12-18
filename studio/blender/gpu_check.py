"""Report which graphics hardware Blender can use. Changes nothing."""
import json

import bpy

prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.refresh_devices()
result = {"blender": bpy.app.version_string, "optix": [d.name for d in prefs.devices if d.type == "OPTIX"]}
try:
    import gpu
    if hasattr(gpu, "init"):
        gpu.init()
    result["eevee"] = gpu.platform.renderer_get()
except Exception as e:
    result["eevee"] = None
    result["eevee_error"] = str(e)
print("STUDIO_GPU " + json.dumps(result), flush=True)
