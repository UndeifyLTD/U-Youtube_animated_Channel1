# Blender recipes that worked

Settings read from the finished Sahara prototype scenes (December 2026, Blender 5.3.1, Eevee, 1080x1920 at 30 fps). Start from these instead of guessing. The original scenes are in Git history at commit `d87483b`, under `projects/prototype/scenes/` and `projects/prototype-whip/scenes/`.

To get one back, run `git show d87483b:projects/prototype/scenes/desert.blend | git lfs smudge > desert.blend` in Git Bash.

## Every scene

| Setting | Value |
|---|---|
| First frame | 1001 |
| Colour | AgX, look "AgX - Medium High Contrast", exposure 0 |
| Motion blur | On, shutter 0.5 |
| Depth of field | Off in all the prototype scenes |
| Samples | Set by the studio, not the `.blend` |

## Late-afternoon desert

- **Sun:** strength 5.5, colour (1.0, 0.80, 0.58), rotation (1.31, 0, 1.92) radians, angle about 0.6 degrees for crisp shadows. A low sun from the side is what shows the dune shapes.
- **Sky:** Sky Texture, Multiple Scattering, sun disc off, elevation 15 degrees, rotation 70 degrees. Background strength only 0.085: the sky is very bright, and a higher value washes out the sand.
- **Dunes:** two meshes. A detailed one near the camera (about 230,000 faces plus Subdivision) and a plain one for the distance (about 158,000 faces). This ran within the 6 GB card.
- **Camera:** 30 mm lens, about 16 m up, drifting forward about 5 m in 3 seconds along a lit crest.

**Sand material**, with all textures driven by Geometry > Position:

| Part | Values |
|---|---|
| Colour | Noise (scale 0.05, detail 8) mixing (0.50, 0.235, 0.085) and (0.68, 0.36, 0.145); roughness 0.9 |
| Wind ripples | Wave texture (scale 2.3, distortion 7, detail 2, detail scale 0.35) into Bump, distance 0.014 |
| Ripples fade out | Bump strength mapped from camera distance: 0.8 at 5 m to 0 at 90 m. This stops far ripples shimmering |
| Grain | Noise (scale 2, detail 10) into a second Bump, strength 0.35, distance 0.06 |
| Haze | Mix towards a flat sky-coloured emission by camera distance: 0 at 60 m to 0.92 at 2300 m. Much cheaper than volumetric fog |

## Whip pan between two scenes

No `transition` in the storyboard: the two scenes join with a hard cut at peak blur.

- **Leaving scene:** the camera turns right over its last 6 frames, each step about double the one before. Rotation from rest, in radians: 0.007, 0.027, 0.088, 0.21, 0.454, 0.838.
- **Arriving scene:** it starts 32 units to the side and covers 18, 8.5, 3.5, 1.4 and 0.6 units in the first five steps, so it settles in 5 frames. Its normal move continues underneath.
- **Both must move the same way**, or the cut shows.

## Maps

- Country shapes are Natural Earth 1:50m outlines, given thickness with Solidify and a small Bevel. The countries in the story are raised and lighter; the neighbours are lower and darker.
- 50 mm lens, sun strength 5.5 and a plain background at 0.28.
- The camera starts almost overhead and tilts about 12 degrees while pushing in over 3.5 seconds. That gives a flat map its depth.
- Spreading water is a material: a distance from a centre point, roughened with noise and compared with one animated value.
- Borders and labels are separate objects in plain materials.

## Cutaway underground

- The camera starts at the surface, sinks about 12 units in the first second, then almost stops. This is the "move, then hold" from the [sniper breakdown](../references/longest-sniper-shot.md).
- Rock, water-filled pores and the cut face are one material on one mesh, using Voronoi cells for the grains.
- The counter is a Geometry Nodes group ("Age counter") that turns an animated number into text.

## Simple cartoon characters

From `projects/petty/assets/characters.blend` (December 2026, Eevee). Both characters together are about 125,000 vertices, nearly half of them his hair.

- **Eyes are full spheres** set into the head, about two thirds of a radius deep, with the pupil as a cap on the same sphere. Turning the eye bone then always looks right. Eyelids are half-spheres around the same centre, so they rotate shut.
- **Mouths are one thin patch** on the face with shape keys. New shape keys start at value 1 in Blender 5.3, so set them to 0 or every shape mixes together.
- **Hands:** separate finger shapes joined with a voxel Remesh (4 mm) and Smooth look like one soft hand.
- **A bonnet in a hair colour reads as hair.** A strong non-hair colour, a band and a ruffle fixed it.
- **Locs:** about 120 tubes grown from points spread over the scalp. Each step bends towards the ground and is pushed back out of the head, so they drape by themselves. A thin dark cap underneath hides the gaps.
- **Set pose keyframes to Constant**, so library poses don't blend into each other.
- **Sitting in bed:** lean the hips back 20 degrees, bend the neck forward 19 so the face stays level, and bend the thighs up 68.
- **Duvets are shaped by a formula,** not cloth simulation: soft bumps over each leg plus a few low waves. Hard-edged bumps look like boxes.
- **Night interiors:** a warm area light standing in for the lamp does most of the work; the bulb itself only lights the wall. For lamp off, use a blue area light as the moon plus a weak fill, or dark skin loses its detail.
- **One room, one file:** an episode set in one place can be a single `.blend`. Give every shot its own camera, switch them with camera-bound timeline markers, and time the markers to `audio/timings.json`. Hold pose keys with Constant interpolation and let only the cameras glide.
- **Render time:** this bedroom takes about 1.8 s a frame at 1080x1920 with 64 samples, and 0.3 s at 40% size with 16 samples (RTX 4050).
- **MCP safe mode** rejects lambdas, functions passed as values, and imports such as `time`. Write plain `def` functions.

## What fell short

Judged by Junior from the finished frames:

- Fades and slides between scenes looked much flatter than whips. Plan each scene's way in and way out first.
- Small labels, such as "approximate extent", were too small for a phone.
- At 8.1-9.8 s the caption sat right under the counter and crowded it. Keep graphics above about 70% of the frame height.
