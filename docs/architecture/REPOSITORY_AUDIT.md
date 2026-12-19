# Repository audit

**Date:** 2026-12-18. **Audited commit:** `003a7de` on `main`. **Branch:** `refactor/cinematic-video-studio`.
**Status:** audit complete, architecture proposed and waiting for Isaac's approval. No existing file was changed, moved or deleted.

The project is moving from a two-character low-poly channel to a reusable cinematic video studio. This document records what exists, what is only described, what to keep, and what to build.

> **Update, 2026-12-18 (Isaac):** scenes are built live in Blender through MCP, not by scene-building scripts. Where this conflicts with sections 10-14, this note wins.
> - **Proposed, not yet approved:** the `.blend` is the master copy and is stored in Git LFS. One small script remains for final renders and checks, so renders can resume.
> - **Setup:** `.mcp.json` runs `mcp-for-blender` 2.6.7 through `uvx`, with telemetry off and safe mode on. It needs the MCP for Blender add-on running in an open Blender.

> **Update, phases 2 and 3 built, 2026-12-18.** Paths in sections 1-13 describe the repo before the move to `legacy/builder-junior/`. Differences from the proposal below:
> - **No scene-building package.** Scenes are built live, so `studio/blender/` only renders and checks the graphics card. The Python ports of `util.js` and the camera presets were dropped for the same reason.
> - **No hand-edit protection needed.** The studio never writes a `.blend`.
> - **`.blend` files are the master copy, in Git LFS.** This replaces decision 3.
> - **Correction:** the repository is public, which this audit did not mention.

> **Update, 2026-12-19:** `projects/` now holds shows, and each show holds its episodes. The layout in section 14 is out of date; see `docs/workflow.md`. `legacy/` was removed on 2026-12-20 and is in Git history at `d87483b`.

## Summary

1. **The repo can't make a video today.** It holds a character library, a set, a camera module, a preview page and a GPU benchmark. The skill file describes a full pipeline that isn't here.
2. **A working pipeline does exist, uncommitted, in another folder.** Isaac's second local clone (`Documents/undeify/youtube-channel`) has about 575 lines of pipeline code that rendered EP001, a verified 26-second MP4. There is no other known copy.
3. **This machine can run the new direction.** Blender 5.3.1 renders headless on the RTX 4050 with both Eevee and Cycles OptiX. Both were tested, not assumed.
4. **Little of the old code carries over directly.** The ideas do: deterministic frames, anchor-based cameras, stills before film, licence records and gentle rendering.
5. **Recommendation:** move the old system as one working unit into `legacy/`, and build a small Node and Blender studio beside it.

## How this was checked

| Read in full | Read in part | Not checked |
|---|---|---|
| All source in `lib/` and `tools/`, config, episode scripts, the character bible, channel strategy, the uncommitted pipeline in the second clone | Production skill (all except the shader block, lines 128–174), `PROJECT_MASTER_BREIF.md` (opening and headings), package lockfile (size only) | The WebGL benchmark was not re-run. The 14 concept images were measured, not reviewed one by one |

## 1. Current directory structure

```text
.claude/skills/builder-ai-reel/SKILL.md   character-episode production skill (393 lines)
CHARACTER_BIBLE.md                        both characters: look, voice, rules
PROJECT_MASTER_BREIF.md                   original channel vision (1,326 lines; name is misspelt)
CLAUDE.md, README.md                      project rules; README is two lines
assets/audio/LICENSES.md                  licence table, no entries yet
assets/concept/                           14 character concept images
config/voices.json                        two fixed voices, every value null
docs/channel-strategy.md                  audience and hook rules for the old channel
episodes/ep001..ep003/script.md           three draft scripts, nothing else
golden/README.md                          describes reference frames; no images exist
lib/characters/{builder,ai}.js            Three.js characters
lib/set/{workspace,cameras}.js            developer workspace; shot system
lib/util.js                               deterministic maths helpers
lib/preview.{html,js}                     single-frame development preview
tools/bench.{html,js}, gpu-benchmark.mjs  WebGL benchmark
```

`.claude/settings.json` is untracked. It enables editor plugins, appeared during this session, and was left alone.

## 2. Existing architectural design

- **One shared library, many episodes.** Characters and set are built once, and episodes only stage them.
- **Pure functions of time.** `pose(parts, t, options)` sets every transform from `t`, with no clock and no `Math.random()`.
- **Documents outrank code.** The bible defines the characters, and the code must match it.
- **Intended flow:** script, voices, timeline, Three.js page, Chrome screenshots, FFmpeg. Only the middle of that flow has code in this repo.

## 3. Existing dependencies

| Dependency | Version | State |
|---|---|---|
| Node.js | `>=22` required, 26.15.1 installed | Working |
| `three` | 0.187.0, pinned | Declared; `node_modules` not installed in this clone |
| Chrome | Installed | Used by the benchmark |
| FFmpeg and FFprobe | 9.1 full build | Working |
| Blender | 5.3.1 | Installed, not on `PATH`, not used by any code |
| `kokoro-js` | `^1.2.1` | Second clone only, as a development dependency |

## 4. Production capabilities: described versus real

| Component | This repo | Second clone (uncommitted) |
|---|---|---|
| Headless browser driver | Only inside the benchmark | **Yes**, `tools/cdp.mjs` |
| Frame-by-frame rendering | No | **Yes**, `tools/render.mjs` |
| Scene timeline | No | **Yes**, `timeline.mjs` and `tools/build.mjs` |
| Audio generation | No | **Yes**, local Kokoro voices. No ElevenLabs code |
| Word-level subtitle sync | No | **No.** Timing is estimated from each phrase's share of characters |
| Video assembly | No | **Yes**, H.264 and AAC through FFmpeg |
| Render resumability | No | **No.** A full render deletes existing frames and starts at zero |
| Automated quality checks | No | **Barely.** It rejects frames under 15 KB. The skill's `check.mjs` was never written |
| Final MP4 | No | **Yes.** EP001 v1: 1080×1920, 30 fps, 791 frames, 26.37 s, −14.0 LUFS, −3.0 dBFS true peak |
| Depth of field | No | No. Bloom exists |

## 5. Missing capabilities for the new direction

- Everything in Blender: scene building, terrain, materials, lighting, cameras, rendering.
- A storyboard format that can be validated, and a project configuration. Size and frame rate are hardcoded today.
- Scenes that can be previewed and rendered separately.
- Resumable rendering with frame verification.
- Maps, annotations, diagrams and motion graphics.
- Narration from a recording or a swappable voice provider.
- An asset catalogue covering models, textures, HDRIs and fonts.
- A quality report for each video, and any automated tests.

## 6. Animation and camera systems

**Worth carrying over as ideas**

| Source | Idea | Use in Blender |
|---|---|---|
| `lib/util.js` | `clamp`, `lerp`, `smootherstep`, `key`, `slowSine` | Direct Python port with matching tests |
| `lib/util.js` | Seeded randomness (`hash01`) | Use NumPy's seeded generator. The sine trick is fragile across platforms |
| `lib/set/cameras.js` | Shots defined relative to an anchor | Empties as anchors, with cameras placed from them |
| `lib/set/cameras.js` | Named shot types with lens and duration guidance | Camera presets |
| `lib/set/cameras.js` | Focus distance along the view axis | Blender's focus object does this natively |
| `lib/set/cameras.js` | Barely visible handheld drift | Seeded sine offsets, baked to keyframes |

**Problems**

- `lib/set/cameras.js` is imported by nothing, in either clone. The EP001 pipeline wrote its own camera table instead, so this module has never been proven in a video.
- It fixes the frame at 1080×1920 in its framing shift.

## 7. Asset management

There is a licence table for audio only, and it is empty. The 14 concept images have no recorded source, and 12 have generated filenames such as `file_0000…png`. There is no catalogue, no reuse mechanism and no rule for large files. The repository pack is 16 MB, nearly all of it images.

## 8. Rendering approach

Three.js draws in headless Chrome and each frame is captured as a screenshot. The EP001 notes report that Chrome used the laptop's Intel graphics, and that forcing the NVIDIA card broke WebGL. That route leaves the RTX 4050 idle and can't reach the realism of the new reference.

### Blender test results on this machine

HP OMEN, i5-13420H, 13.7 GB RAM, RTX 4050 Laptop with 6 GB VRAM. Blender 5.3.1, headless, 540×960.

| Test | Result |
|---|---|
| Eevee | Works on the RTX 4050 through Vulkan. Default cube: 2.5 s first frame, then 0.37 s |
| Cycles OptiX, 128 samples | Works. 7.3 s first frame, then 2.1 s. GPU load peaked at 85% and card memory at 1.4 GB |
| Same scene on CPU | Did not finish inside a 50 s limit, which confirms the OptiX run used the GPU |
| `.blend` saved from a headless run | Works |
| Repeatability, Eevee | Three renders, identical pixels |
| Repeatability, Cycles OptiX | Near-identical (103 dB PSNR), **not** identical |

These were tiny test scenes. They prove the route works and say nothing about the speed of a real desert scene.

**What this means for the design**

- Verify Cycles frames with a tolerance, never by hash.
- With 6 GB of VRAM and 13.7 GB of RAM, run one Blender render at a time. An open Blender window shares the same memory.
- Blender's Python includes NumPy and OpenImageIO but no YAML reader. Node should read and validate YAML, then pass JSON to Blender, so nothing is installed into Blender.

## 9. Technical debt and risks

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | The only working pipeline is uncommitted, in one folder on one laptop | **High** | Copy it into `legacy/` in phase 2 |
| 2 | `.gitignore` misses `.webm`, `.blend`, `.exr` and `renders/`. The copyrighted reference video would be picked up by `git add` | **High** | Extend `.gitignore` before any media enters the repo |
| 3 | `gpu-benchmark.mjs` expects a separate static server at the repo root. A generic server would also serve `.env` | Medium | Use the second clone's server, which refuses dotfiles |
| 4 | `.blend` files can contain Python that runs on opening | Medium | Always pass `--disable-autoexec`; prefer `.glb` and textures for external assets |
| 5 | The committed Builder model has its head inside its torso. The fix exists only in the uncommitted `lib/scene.js` | Medium | Archive both together and record it as a known defect |
| 6 | The skill reads as if the full pipeline exists | Medium | Archive it, and document only what runs |
| 7 | The uncommitted `lib/scene.js` hardcodes an EP001 prop in shared code | Low | Legacy only; don't repeat the pattern |
| 8 | The EP001 unicorn model and the concept images have no licence or source record | Low | Record them when archived |
| 9 | Chrome's debugging port is fixed and open to other local programs during a render | Low | Legacy only |

## 10–13. Component classification

| Component | Class | What happens |
|---|---|---|
| `lib/util.js` | **REFACTOR** | Port the maths to Python with tests; keep the original in legacy |
| `lib/set/cameras.js` | **REFACTOR** | Rebuild its ideas as Blender camera presets; keep the original in legacy |
| `tools/gpu-benchmark.mjs`, `tools/bench.*` | **REFACTOR** | Write a new Blender GPU check using its safety rules; keep the original in legacy |
| `assets/audio/LICENSES.md` | **REFACTOR** | Widen to all external assets |
| `CLAUDE.md`, `README.md` | **REFACTOR** | Rewrite for the studio; archive the current versions |
| `package.json`, lockfile | **REFACTOR** | Root drops `three`; legacy gets its own pinned copy |
| `.gitignore` | **REFACTOR** | Cover the new media and output folders |
| `.env.example` | **KEEP** | Voice keys stay optional |
| `lib/characters/builder.js`, `ai.js` | **OPTIONAL** | Keep working in legacy. Export to `.glb` only when a video needs them |
| `assets/concept/*` | **OPTIONAL** | Keep every image, beside the characters |
| `lib/set/workspace.js` | **DEPRECATE** | Legacy; no longer the default environment |
| `lib/preview.*` | **DEPRECATE** | Legacy; still the quickest way to view the characters |
| Second clone: `build`, `render`, `cdp`, `film`, `scene`, EP001 timeline and prop | **DEPRECATE** | Rescue into legacy. Reuse the loudness and voice-cache logic |
| `CHARACTER_BIBLE.md`, `PROJECT_MASTER_BREIF.md`, `docs/channel-strategy.md` | **DEPRECATE** | Legacy |
| `config/voices.json` | **DEPRECATE** | Legacy; replaced by per-project narration settings |
| `episodes/*`, `golden/` | **DEPRECATE** | Legacy |
| `.claude/skills/builder-ai-reel/` | **DEPRECATE** | Legacy. Leaving the skills folder also stops it triggering |
| Anything | **REMOVE** | Nothing. No component justifies deletion |

## 14. Recommended target architecture

### What the reference video requires

The reference is 38.8 s, 1080×1920, about 30 fps. Four findings shape the design:

1. **The camera rarely stops.** Most scene changes are fast moves hidden in heavy motion blur: dives, whip pans, a pull up through cloud to the globe. Automated detection found only three clear hard cuts. Transitions are therefore a core feature.
2. **One environment does most of the work.** The same desert is seen from the ground, from the air and through a scope. Reusable environments will pay off quickly.
3. **The graphics are few and consistent:** dashed lines, ring markers, short labels, measuring arrows, one yellow accent and a red arrow. They are attached to places in the 3D world.
4. **Captions are one to three bold white words** at about 78% of the frame height, timed to speech. This needs real word timing.

### Structure

```text
studio/
  cli.mjs            one entry point for every command
  core/              config, storyboard validation, assets, logging, reports
  blender/           Python package: scene, environment, camera, light,
                     animate, annotate, render, validate, GPU check
  ffmpeg/            audio, captions, transitions, encoding, checks
  presets/           formats, quality levels, cameras, lighting, graphic styles
shared-assets/       models, materials, textures, HDRIs, fonts, audio, catalogue
projects/
  _template/
  <video>/           brief.md, script.md, storyboard.yaml, project.yaml,
                     assets/, scenes/, audio/, renders/ (ignored by Git)
references/          visual references (media ignored by Git)
legacy/builder-junior/   the whole old system, still runnable
docs/                architecture, workflows, licensing, decisions
tests/
```

### Flow

```text
storyboard.yaml + project.yaml
  -> Node validates them and writes a resolved JSON plan
  -> Blender builds one .blend per scene
  -> Blender renders each scene: stills, preview or final frames
  -> FFmpeg joins scenes and adds audio and captions
  -> checks run, and a report is written beside the MP4
```

### Main design choices

| Choice | Reason |
|---|---|
| **Flatter than the suggested layout.** No `engines/` or `pipelines/` level | There is one 3D engine and one pipeline. Extra levels can be added when a second exists |
| **One Blender process per scene**, not per frame | Starting Blender took several seconds in testing |
| **Scenes render spare frames at each end** | Lets separate scenes share blurred transitions without depending on each other |
| **World-attached graphics in Blender, captions in FFmpeg** | Labels must track the terrain. Caption fixes shouldn't need a new render |
| **Never overwrite a hand-edited `.blend`** | The studio records each file's hash when it builds it, and stops if the file has changed |
| **Frames written as separate images, then checked** | Makes rendering resumable and damaged frames replaceable |
| **Eevee by default, Cycles per scene** | Fits the hardware. Decide again after timing the real desert scene |
| **One new Node package, `yaml`** | Node has no built-in YAML reader |
| **HyperFrames not included** | Nothing in the prototype needs it |
| **Legacy moves as one folder** | `lib/`, `tools/` and `episodes/` refer to each other by relative and root paths. Moving them together, with their own `package.json`, keeps those working |

### Old versus new

| | Old | New |
|---|---|---|
| Unit of work | Character episode | Any video project |
| Visuals | One low-poly room | Reusable environments, maps and diagrams |
| 3D engine | Three.js in Chrome | Blender, with Eevee or Cycles |
| Editable source | Code only | Code and `.blend` files |
| Timing source | Dialogue lines | Validated storyboard |
| Output format | Hardcoded 1080×1920 at 30 fps | Set per project; 9:16, 16:9 or 1:1 |
| Voices | Two fixed characters | Optional narration from any source |

## Implementation plan

Each phase has a check that must pass before the next begins.

| Phase | Work | Check |
|---|---|---|
| **1. Audit** | This document | Isaac reviews it |
| **2. Core** | Fix `.gitignore`, rescue the pipeline, move legacy, build config, storyboard validation, project template and commands | Tests pass; the legacy preview still renders; bad storyboards are rejected with clear messages |
| **3. Blender** | Scene building, `.blend` saving, GPU check, resumable rendering, FFmpeg assembly | An interrupted render resumes; a deliberately damaged frame is found and replaced |
| **4. Prototype** | Desert, map and infographic scenes, 8–12 s | Isaac approves the stills, then the verified MP4 |
| **5. Scale-up** | Asset catalogue, more presets, the new production skill | A second video on another subject needs no studio code changes |

## Decisions for Isaac

1. **Approve the structure and the legacy move** so phase 2 can start.
2. **Approve rescuing the uncommitted EP001 pipeline** into `legacy/`. The second clone would stay untouched.
3. **Generated `.blend` files stay out of Git** because the scripts rebuild them. Hand-edited ones would use Git LFS. Recommended, and can be changed later.
