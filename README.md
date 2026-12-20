# Undeify video studio

Makes short cinematic explainer videos. Each show has its own folder in `projects/`, with its episodes inside. Scenes are built live in Blender, then rendered, joined, captioned and checked from a storyboard file.

## Set up

You need Node.js 22.2 or later, Blender 5.3, FFmpeg, Git LFS, and an NVIDIA RTX card for Cycles scenes.

```sh
git lfs install
npm ci
node studio/cli.mjs gpu    # confirms Blender can see the graphics card
```

If Blender isn't in its usual Windows folder, set the `BLENDER` environment variable to the full path of `blender.exe`.

## Make a video

```sh
node studio/cli.mjs new-show my-show                  # creates projects/my-show
node studio/cli.mjs new-episode my-show/first-idea    # creates episodes/001-first-idea inside it
node studio/cli.mjs voice my-show/001-first-idea      # lists the lines to record and the cost; add --record to pay
node studio/cli.mjs validate my-show/001-first-idea   # checks the storyboard, prints exact frames
node studio/cli.mjs stills my-show/001-first-idea     # one finished frame per scene, for approval
node studio/cli.mjs render my-show/001-first-idea     # half-size preview; add --quality final
node studio/cli.mjs assemble my-show/001-first-idea   # MP4 and a report in its renders folder; final also makes a ProRes .mov
```

To split an episode into parts, run `node studio/cli.mjs new-part my-show/001-first-idea`. Its existing video becomes `part-1`; then use `my-show/001-first-idea/part-2` in the commands above.

If a render stops for any reason, run the same command again: it keeps the good frames and replaces missing or damaged ones. See [docs/workflow.md](docs/workflow.md) for the folder layout and the full process, and [docs/blender-recipes.md](docs/blender-recipes.md) for settings that worked. Script, voice and sound notes are in [docs/script-and-sound.md](docs/script-and-sound.md).

## Test

```sh
npm test              # seconds
npm run test:blender  # about a minute; needs Blender and the graphics card
```

The earlier Builder and Junior channel and the Sahara prototypes were removed on 2026-12-20. They are in Git history at commit `d87483b`.
