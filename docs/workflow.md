# How a video gets made

1. **Plan.** `node studio/cli.mjs new <name>`, then fill in `brief.md`, `script.md`, `project.yaml` and `storyboard.yaml`. Every factual claim needs a source in the brief.
2. **Validate.** `validate <name>` lists every mistake at once. When it passes, it prints each scene's Blender frame range.
3. **Build each scene live in Blender** through MCP, and save it as `projects/<name>/scenes/<id>.blend`.
4. **Approve stills.** `stills <name>`. Isaac approves them before any full render.
5. **Preview.** `render <name>`, then `assemble <name>`. Check timing and movement.
6. **Final.** The same two commands with `--quality final`. This makes two files from the same frames: a ProRes `.mov` master for YouTube (about 1.6 GB a minute at 1080p) and an MP4 for Instagram, TikTok and quick viewing. Read the report beside them.

## Scene rules

- **A scene's first frame is 1001.** A transition needs spare frames before and after, so animate the whole range that `validate` prints.
- **The scene needs an active camera** and the project's frame rate. Rendering stops with a clear message if either is wrong.
- **Pack outside textures and HDRIs into the `.blend`** (File > External Data > Pack Resources). Rendering stops if an image is missing, but it can't notice an unpacked image that was edited, so old frames would be reused.
- **Record every outside asset** in `shared-assets/LICENSES.md`. The repo is public, so its licence must allow redistribution.
- **Labels that belong to a place** are built in Blender. Captions are added by FFmpeg, so fixing one needs no new render.
- **Scripts inside a `.blend` never run** during a studio render. Bake drivers or simulations that depend on them.

## What the studio sets

It sets the resolution, engine and samples (`studio/presets/quality.json`). Everything else, including motion blur, depth of field and colour management, comes from the `.blend`. It never saves a `.blend`.

Frames go in `renders/<quality>/<scene>/<fingerprint>/`. The fingerprint changes when the `.blend` or settings change, so old and new frames never mix. Old folders are kept; delete `renders/` to free space.

## Blender MCP safety

It can run any Python on the computer. Save your work before connecting, and stop the server in Blender when you finish. Paid services (Meshy, Tripo, fal, cloud rendering) need Isaac's approval each time.
