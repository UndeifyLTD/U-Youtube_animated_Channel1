# How a video gets made

## Where things go

```text
projects/
  <show>/                      one show: one style, one kind of story
    show.md                    what the show is and its rules; read it first
    references/                videos and images that inspired the show, and notes on them
    assets/                    reused by several episodes: places, characters, sounds
    episodes/
      001-first-idea/          one episode
        brief.md               the idea and a source for every claim
        references/  assets/   only for this episode
        video.yaml             size and frame rate
        script.md  voice.yaml  storyboard.yaml  scenes/  audio/  renders/
      002-second-idea/         an episode split into parts
        brief.md  references/  assets/       shared by its parts
        part-1/                video.yaml, script.md, voice.yaml, storyboard.yaml, scenes/, audio/, renders/
        part-2/
```

- **If only one episode needs it, it goes in the episode.** Move it up to the show when a second episode needs it.
- **Parts are optional.** `new-part` creates them, and turns the episode's existing video into `part-1`.
- **Shows never borrow from each other.** Copy the file across if two shows need it.
- **Only notes in `references/` go to GitHub.** Pictures and clips stay on this computer, and so does all audio and video, so back those up separately.

## Steps

`<video>` below means `<show>/001-first-idea`, or `<show>/002-second-idea/part-1` when there are parts.

1. **Plan.** `node studio/cli.mjs new-show <show>` once, then `new-episode <show>/<name>` for each episode. Fill in `show.md`, then `brief.md`, `script.md`, `video.yaml` and `storyboard.yaml`. Every factual claim needs a source in the brief.
   For a spoken video, put the lines in `voice.yaml` and run `voice <video>` to see the cost, then add `--record` (paid, so Isaac approves it). It writes `audio/narration.wav`, and `audio/timings.json` with the time of every word. Set shot lengths from those, and set `narration: audio/narration.wav` in `video.yaml`.
2. **Validate.** `validate <video>` lists every mistake at once. When it passes, it prints each scene's Blender frame range.
3. **Build each scene live in Blender** through MCP, and save it as `scenes/<id>.blend` in the video's folder. Start from [blender-recipes.md](blender-recipes.md).
4. **Approve stills.** `stills <video>`. Isaac approves them before any full render.
5. **Preview.** `render <video>`, then `assemble <video>`. Check timing and movement.
6. **Final.** The same two commands with `--quality final`. This makes two files from the same frames: a ProRes `.mov` master for YouTube (about 1.6 GB a minute at 1080p) and an MP4 for Instagram, TikTok and quick viewing. Read the report beside them.
7. **Keep what worked.** Add new settings worth reusing to `blender-recipes.md`, and the episode to the table in `show.md`.

## Scene rules

- **A scene's first frame is 1001.** A transition needs spare frames before and after, so animate the whole range that `validate` prints.
- **The scene needs an active camera** and the video's frame rate. Rendering stops with a clear message if either is wrong.
- **Append from a show's `assets/`, never link.** A linked file breaks when folders move, and the studio can't notice when it changes.
- **Pack outside textures and HDRIs into the `.blend`** (File > External Data > Pack Resources). Rendering stops if an image is missing, but it can't notice an unpacked image that was edited, so old frames would be reused.
- **Record every outside asset** in `shared-assets/LICENSES.md`. The repo is public, so its licence must allow redistribution.
- **Labels that belong to a place** are built in Blender. Captions are added by FFmpeg, so fixing one needs no new render.
- **Scripts inside a `.blend` never run** during a studio render. Bake drivers or simulations that depend on them.

## What the studio sets

It sets the resolution, engine and samples (`studio/presets/quality.json`). Everything else, including motion blur, depth of field and colour management, comes from the `.blend`. It never saves a `.blend`.

Frames go in `renders/<quality>/<scene>/<fingerprint>/`. The fingerprint changes when the `.blend` or settings change, so old and new frames never mix. Old folders are kept; delete `renders/` to free space.

## Blender MCP safety

It can run any Python on the computer. Save your work before connecting, and stop the server in Blender when you finish. Paid services (Meshy, Tripo, fal, cloud rendering) need Isaac's approval each time.
