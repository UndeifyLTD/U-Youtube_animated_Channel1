# Project: Undeify video studio

A reusable studio for short cinematic explainer videos. Scenes are built live in Blender through MCP; Node and FFmpeg validate, render, join and check them.

## Read first
- `README.md`: setup and commands.
- `docs/workflow.md`: how a video gets made, and the rules every scene must follow. Read it before any scene or video work.
- `docs/blender-recipes.md`: lighting, materials and camera moves that worked. Read it before building a scene, and add to it after.
- `projects/<show>/show.md`: that show's style and rules. Read it before working on any of its episodes.
- `docs/architecture/REPOSITORY_AUDIT.md`: why the studio is built this way.

## Rules
- **Stills before film.** Isaac approves stills before a full render.
- **The `.blend` is the master copy** of a scene, stored in Git LFS. No script can rebuild it, so never overwrite or delete one you didn't make in this session without asking.
- **Save before connecting to Blender MCP.** It can run any code. Paid services need Isaac's approval each time.
- **Real claims only.** Every factual claim has a source in the episode's `brief.md`. Tutorials and results come from experiments Isaac actually ran.
- **This repo is public.** Nothing private goes in it. Outside assets need a line in `shared-assets/LICENSES.md`, with a licence that allows redistribution.
- **Secrets** (for example `ELEVENLABS_API_KEY`) live in `.env`, which is gitignored and never served, printed or logged. `.env.example` lists the names only.
- **Generated files stay out of Git:** `renders/`, `node_modules/` and all video files. Reference media too; only notes in any `references/` folder are committed.
- **Never publish or upload** anything. Delivery is an MP4, plus a ProRes `.mov` master for final renders; posting is Isaac's call.
- **One render at a time.** The graphics card has 6 GB of memory.

## The Builder and Junior
They are optional characters in `legacy/builder-junior/`. Before using either, read `CHARACTER_BIBLE.md` there. Don't change their design without Isaac's approval. The AI is called Junior, and in the story it runs on Claude: never call the cube "Claude", use Anthropic's logo or brand assets, or imply that Anthropic made, approves or sponsors it.

## Layout
`studio/` holds the code, `projects/<show>/episodes/<episode>/` one folder per episode (with `part-1/`, `part-2/` only when Isaac asks for parts), `docs/research/` sourced facts for future episodes, `shared-assets/` the licence register and anything reused, `tests/` the tests. Run `npm test` after changing `studio/`, and `npm run test:blender` after changing anything that renders.
