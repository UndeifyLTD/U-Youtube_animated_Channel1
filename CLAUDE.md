# Project: animated YouTube channel

An avatar-led channel of short vertical, low-poly 3D conversations between **The Builder** and **The AI** (a small orange cube), about building with AI, startups and building in public. The full vision is in `PROJECT_MASTER_BREIF.md`.

## Read first
- `CHARACTER_BIBLE.md`: the single source of truth for both characters. Read it before any script, scene or character work.
- `.claude/skills/builder-ai-reel/SKILL.md`: how an episode gets made (script, voices, timeline, render, checks, mix). Use it for any episode or render work.

## Rules
- **The characters never change inside an episode.** Do not edit `lib/characters/`, `CHARACTER_BIBLE.md`, `config/voices.json` or `golden/` while working on an episode. A character change goes through the bible's change process, with Isaac's approval.
- **Our AI is not Claude** or any real AI product. Never name it after one, make it look like one, or imply endorsement. Real tools may be named accurately in scripts.
- **Real claims only.** Tutorials and results come from experiments Isaac actually ran.
- **Secrets** (for example `ELEVENLABS_API_KEY`) live in `.env`, which is gitignored and never served, printed or logged. `.env.example` lists the names only.
- **Generated files stay out of git:** `frames/`, `stills/`, `vo/`, `sfx/`, `out/`, `node_modules/` and every `*.mp4`.
- **Music and sound effects** need a licence line in `assets/audio/LICENSES.md` before use.
- **Never publish or upload** anything. Delivery is an mp4 file; posting is Isaac's call.

## Layout
`lib/` holds the shared characters, set, cameras and post-processing. `tools/` holds the pipeline scripts. `episodes/epNNN-slug/` holds one folder per episode. `golden/` holds the approved reference frames. `assets/` holds the concept images and licensed audio. Folders are created when their first real file lands.
