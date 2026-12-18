# Project: animated YouTube channel

An avatar-led channel of short vertical, low-poly 3D conversations between **The Builder** and **Junior** (a small orange cube AI that runs on Claude), about building with AI, startups and building in public. The full vision is in `PROJECT_MASTER_BREIF.md`.

## Read first
- `CHARACTER_BIBLE.md`: the single source of truth for both characters. Read it before any script, scene or character work.
- `docs/channel-strategy.md`: who we talk to, hook rules, the next step and what we measure. Read it before writing a script.
- `.claude/skills/builder-ai-reel/SKILL.md`: how an episode gets made (script, voices, timeline, render, checks, mix). Use it for any episode or render work.
- Punch-up skills `sw-sitcom-comedy`, `sw-dialogue` and `sw-character-conflict`: comedy and dialogue craft from jtydhr88/screenwriting-skills (MIT, commit `51115f1`, safety-checked 2026-10-30). They're gitignored because they quote copyrighted books, so install them per machine from that commit, along with `sw-workflow/terms.md`. The skill bodies are in Chinese, but they answer in the language you ask in.

## Rules
- **The characters never change inside an episode.** Do not edit `lib/characters/`, `CHARACTER_BIBLE.md`, `config/voices.json` or `golden/` while working on an episode. A character change goes through the bible's change process, with Isaac's approval.
- **The AI is called Junior, and in the story it runs on Claude** (see the bible, section 1). Never call the cube "Claude", never use Anthropic's logo or brand assets, and never imply that Anthropic made, approves or sponsors it. Real tools may be named accurately.
- **Real claims only.** Tutorials and results come from experiments Isaac actually ran.
- **Secrets** (for example `ELEVENLABS_API_KEY`) live in `.env`, which is gitignored and never served, printed or logged. `.env.example` lists the names only.
- **Generated files stay out of git:** `frames/`, `stills/`, `vo/`, `sfx/`, `out/`, `node_modules/` and every `*.mp4`.
- **Music and sound effects** need a licence line in `assets/audio/LICENSES.md` before use.
- **Never publish or upload** anything. Delivery is an mp4 file; posting is Isaac's call.

## Layout
`lib/` holds the shared characters, set, cameras and post-processing. `tools/` holds the pipeline scripts. `episodes/epNNN-slug/` holds one folder per episode. `golden/` holds the approved reference frames. `assets/` holds the concept images and licensed audio. Folders are created when their first real file lands.
