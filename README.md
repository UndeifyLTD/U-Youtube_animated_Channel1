# Undeify video studio

Makes short cinematic explainer videos. Scenes are built live in Blender, then rendered, joined, captioned and checked from a storyboard file.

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
node studio/cli.mjs new desert-water        # creates projects/desert-water
node studio/cli.mjs validate desert-water   # checks the storyboard, prints exact frames
node studio/cli.mjs stills desert-water     # one finished frame per scene, for approval
node studio/cli.mjs render desert-water     # half-size preview; add --quality final
node studio/cli.mjs assemble desert-water   # MP4 and a report in projects/desert-water/renders; final also makes a ProRes .mov
```

If a render stops for any reason, run the same command again: it keeps the good frames and replaces missing or damaged ones. See [docs/workflow.md](docs/workflow.md) for the full process.

## Test

```sh
npm test              # seconds
npm run test:blender  # about a minute; needs Blender and the graphics card
```

The earlier Builder and Junior channel is in [legacy/builder-junior](legacy/builder-junior/README.md).
