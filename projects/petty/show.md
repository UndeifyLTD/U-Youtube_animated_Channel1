# Petty (working name)

Read this before working on any episode of this show. What is written here applies to every episode.

- **What it is:** pure comedy. "You" and your girlfriend, one tiny domestic problem, and a last line that flips it. No lesson.
- **Viewer:** not set yet. Isaac to confirm.
- **Format:** 9:16, 30 fps, 60 to 90 seconds, about 25 to 30 shots.
- **Look:** original low-poly characters with big round heads, simple dark eyes, brows and mouths. Built in Blender. Rooms fit the story: flat and bright by day, moody and coloured by their own lights at night.
- **Camera and motion** (Isaac, 2026-12-21: "the animation shouldn't be too light like our first video"): every shot has a body action and a camera move (circle, push in, handheld shake, tilt), joined by hard cuts. Hold a shot still only for a punchline. Mouths move with the speech. Episode 001 was posed shots that barely moved with still mouths; don't go back to that.
- **Hook:** the first line is the strangest or most relatable moment, in under about 10 words, before any setup. The title and the first line make the same promise.
- **Voice and captions:** no narrator from episode 002 on. The main character tells it himself as "I", first to the viewer and then inside the scene. Anyone else who speaks gets their own stock voice. Through OpenRouter: ElevenLabs v4, voices set per speaker in each episode's `voice.yaml`. Every line is acted: a delivery tag for the feeling and a `level` for the loudness (whisper about -9, loud +4). Episode 001 used one deadpan narrator, voice Will (Isaac's choice, 2026-12-20). Episode 002 uses audio Isaac made himself in ElevenLabs, one voice for every character (2026-12-21). Captions are one to four words in capitals. Leave about a second of silence after most lines for the reaction.
- **Never:**
  - Strong swearing. Keep it mild unless Isaac says otherwise.

## Writing rules

- "You" always think you're winning, and cause your own trouble.
- Every beat is a new move. Cut a line that repeats a joke.
- Plant the ending in plain sight early.
- The last word carries the punch. Nothing follows it.

## Shared assets

**`assets/characters.blend`** (approved by Isaac, 2026-12-20): both characters, made from scratch in Blender. Append the collections `CH_You` and `CH_Her`; `REVIEW_studio` is only a backdrop for test stills.

- **You:** shoulder-length black locs with a few gold beads, a slightly athletic build, teal tee, blue trousers (Isaac's changes, 2026-12-20).
- **Her:** violet satin bonnet with a gold band, coral pyjamas, gold studs. She has no hair under the bonnet yet, so a daytime episode needs a hairstyle first.

Both rigs have the same bones. Frames 1001 to 1006 hold ready-made poses, named by the timeline markers; copy a pose from there.

| To change | Use |
|---|---|
| Where they look | `eye.L/R`: X up and down, Z left and right |
| Eyelids | `lidup.L/R`: X from 0 (open) to -77 (shut). `lidlo.L/R`: X from 0 to 23. For shut, smiling eyes: -66 and 38 |
| Eyebrows | `brow.L/R`: move Z for height, rotate Y for angle (opposite signs on each side) |
| Mouth | shape keys on `You_mouth` and `Her_mouth`: smile, frown, smirk, small, open, gasp, wavy |
| Hands | `hand`, `fingA`, `fingB`, `thumb` |

**`assets/bedroom.blend`** (approved by Isaac, 2026-12-20): the bedroom, with a king-size bed (2.2 m wide) and both characters already sitting up in it. Start a bedroom scene from a copy of this file.

- `SET_bedroom`, `LIGHTS` and `CAMERAS` are separate collections. Frames 1001 to 1005 have the lamp on; frame 1006 is dark, with moonlight.
- Their feet are hidden, because they poke through the duvet.
- Her side has the lamp. His side has the phone and the cake, under a framed, signed picture of an invented basketball player. Keep the player fictional: no real athlete's face, name, number or signature.


## Episodes

| Episode | Idea | Status |
|---|---|---|
| 001-wrong-crime | She says you cheated in her dream. You confess to the wrong thing. | Script approved, voice recorded and characters approved 2026-12-20; bedroom approved 2026-12-20; all 31 stills approved; no captions, by choice; final rendered 2026-12-20, not posted |
| 002-no-gifts | You and your girlfriend agree on no gifts. At 3 a.m. the tree is buried in fourteen boxes, all yours, and Santa is eating your cookie. | Script v4 approved to build 2026-12-21 (hook chosen from three recorded options); voice tool updated (a voice per speaker, a level per line); audio supplied by Isaac (one voice for all, 59.6 s) and timed |
| 003-one-job | Her best friend is meant to find a rich man to fund the three of them. She brings someone who needs forty dollars. Close to a reference video, Isaac's choice. | Script v1 draft 2026-12-21, hook B chosen, script not approved; Tasha not designed; nothing recorded |
