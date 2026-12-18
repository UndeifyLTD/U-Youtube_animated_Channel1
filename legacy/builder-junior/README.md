# Builder and Junior (legacy)

The original two-character, low-poly Three.js channel, moved here whole on 2026-12-18. It still runs and nothing was deleted. The characters are optional assets that a new video may use.

`PROJECT_RULES.md` is the old project `CLAUDE.md`; its paths are relative to this folder. `CHARACTER_BIBLE.md` is still the authority on both characters, and changes to them still go through its change process with Isaac's approval.

## Run it

From this folder:

```sh
npm ci
node tools/build.mjs episodes/ep001-startup-dream               # voices, timing, audio mix
node tools/render.mjs episodes/ep001-startup-dream stills 0,2.5 # test frames
node tools/render.mjs episodes/ep001-startup-dream full         # the video
```

A full render deletes that episode's earlier frames first.

## Known defects

- `lib/characters/builder.js` places the head inside the torso. `lib/scene.js` corrects it for EP001; `lib/preview.html` shows it uncorrected.
- `lib/scene.js` hardcodes EP001's unicorn.
- The skill in `skill/SKILL.md` describes checks (`check.mjs`), word timing and ElevenLabs voices that were never built.

## Unrecorded sources

The unicorn (`episodes/ep001-startup-dream/props/`, made with Sculta) and the images in `assets/concept/` have no licence or source on record. Settle that before using them in a published video.
