# Style breakdown: "The Longest Sniper Shot Ever"

- **Link:** not known yet (only the downloaded file was studied). Add it here.
- **Format:** vertical 1080x1920, about 30 fps, 38.8 seconds, realistic 3D with voice-over.
- **Studied:** 19 December 2026, from the picture, the burned-in captions and audio measurements. Nobody has listened to the sound for these notes, so the sound section covers levels only.

## What to learn from it

1. **It feels like one unbroken camera move.** There are ten or so setups, but nearly every join is hidden inside a fast, blurred camera move.
2. **Move, then hold.** The camera rushes for about a second, then almost stops while one number or idea lands.
3. **Every fact gets its own picture.** Distance is a run across the desert, height is the Eiffel Tower, wind is a bent line. No fact is only spoken.
4. **"You" are in the story.** The first words are "If you were", and the map and wind diagram mark the target as "YOU".

## Shot by shot

| Time (s) | Picture | What the camera does | Idea it carries |
|---|---|---|---|
| 0.0-3.2 | Soldier from behind, then open desert | Rushes past the soldier and across the ground; a counter runs from 0.0 to 2.2 miles | How far two miles is |
| 3.2-4.0 | Sniper lying down | Drops over a rock ledge and brakes in front of the rifle | Who is at the other end |
| 4.0-6.0 | Desert from above, dashed line from SNIPER to YOU | Flies backwards and up, then holds | The distance as a map |
| 6.0-8.5 | Sniper from the side | Swoops back down and round | 2017, Canadian sniper |
| 8.5-10.9 | Muzzle flash, then the bullet | Follows the blast out of the barrel and rides beside the bullet | The shot |
| 11.0-13.7 | Ledge far away, then the empty desert | Whip pan in, near-still hold, then a pull back | The record |
| 13.8-16.5 | Target walking, unaware | Whip pan in, slow follow | 10 seconds in the air |
| 16.6-18.7 | Bullet from the side, red arrow pushing down | Whip pan in, slow pull back | Gravity |
| 18.8-24.4 | View through the scope | Whip tilt in, tilts up off the target into the sky, holds; the Eiffel Tower rises into view | Aiming 400 m high |
| 24.5-27.0 | Straight dashed path against a curved yellow one, "20 m" | Whip pan in, then locked off while the lines draw | Wind |
| 27.0-30.4 | Through the ground and cloud to the whole Earth, red arrow | Zooms out to space, then holds | Earth's spin |
| 30.4-34.3 | Back down to the bullet's trail, then the bullet from the side | Dives from space, drops beside the bullet in one move, then travels with it | The bullet slowing down |
| 34.4-38.8 | Target is hit and falls | Whips ahead of the bullet, stops on the target, then drifts up and back | Payoff |

## How the joins work

- **Whip pan (about 11.0, 13.8, 16.6 and 24.5 s) and whip tilt (18.75 s).** The old shot speeds up into streaks for 2-4 frames, the picture switches at peak blur, and the new shot slows down out of the same streaks, in the same direction. The whole thing takes about a quarter of a second.
- **Zoom through something plain (27.0-28.4 s, and back at 30.4-31.2 s).** The camera moves until sand or cloud fills the frame, switches there, and carries on to the next place.
- **Real moves (0-8.5 s).** The opening reads as one set, with no visible join.
- The frame-difference check found clear jumps only near 13.8, 16.6, 18.75 and 24.5 s. Everything else was smooth enough to hide from it.

## Hook and script

- 122 words in about 37 seconds, roughly 200 words a minute, with no greeting, title card or call to action.
- **Order:** put you in danger, say you'd feel safe, prove you wrong, then list what made it hard (time, gravity, wind, Earth's spin), each stranger than the last.
- **The end answers the start.** It opens on a soldier who feels safe and closes on that soldier hit, as the sound of the shot arrives.
- The last caption goes at about 38.3 s, leaving half a second of quiet picture.

## Captions and labels

- 49 captions, one to four words each, on screen for about 0.75 s on average. They switch instantly, with no animation or highlighted word.
- They look like Montserrat Bold: white, dark edge, soft shadow, letters about 70 px in size, centred near 79% of the frame height. They never move, whatever the camera does.
- Counters and numbers use the same font. The distance counter sits at the top, clear of the captions.
- **One colour, one meaning:** coral arrows are forces, yellow is the bullet's real path, white dashes are the straight line.
- **A mistake to avoid:** at about 5 s the "YOU" label touches the caption below it.

## Sound (levels only)

- Loudness is -14 LUFS, which is also our target. The range is very narrow (2.2 LU), so it stays equally loud throughout.
- The level dips for a moment at about 13.5 and 22.5 s, around the first whip to the target and the Eiffel Tower.
- After the last word, at about 37 s, it falls away quickly.

## Making this look in our studio

1. **Put the whip inside the `.blend`.** Turn on motion blur. Rotate the camera fast over the last 3-4 frames of one scene and slow it down over the first 3-4 frames of the next, in the same direction. Leave `transition` out of the storyboard, so the scenes join with a hard cut at peak blur. The studio adds no spare frames without a transition, so count the whip in each scene's `duration`.
2. **Choose the joins first.** Each scene's notes should say how the camera enters and leaves. The Sahara prototype uses 0.4 s fades and slides, and this is the biggest difference between the two.
3. **Keep related shots in one `.blend`.** The opening works because the soldier, the ledge and the sniper share one set. Split where the picture is pure blur, sand, cloud or sky.
4. **Ease hard.** Use steep curves in the Graph Editor: a fast move, then near-stillness for one to three seconds.
5. **Build counters, dashed lines and arrows in Blender.** Keep them above about 70% of the frame height, so they clear the captions.
6. **Captions are nearly there.** Ours already sit at the same height. Ours are Arial and slightly larger. Montserrat has an open licence, but using it needs a small change in `studio/ffmpeg/assemble.mjs` and a line in `shared-assets/LICENSES.md`.
7. **Sound effects need mixing first.** The studio accepts one audio file, so whooshes, music and voice have to be combined before it goes in as `narration`.
8. **Save detail with blur and distance.** Distant ground is simple and the fast moves are smeared, which suits a 6 GB graphics card. Spend detail only where the camera stops.

## Check its facts before reusing any

| Claim in the video | What a quick check found |
|---|---|
| 2017, Canadian sniper, Iraq, 2.2 miles | Supported: 3,540 m, [Guinness](https://guinnessworldrecords.com/world-records/longest-confirmed-sniper-kill) |
| "The longest confirmed sniper shot ever" | Still Guinness's record. A longer Ukrainian shot of 3,800 m has been [widely reported](https://www.worldatlas.com/crime/the-longest-sniper-kills-in-history.html) since 2023 |
| About 10 seconds in the air | Supported: [Legion Magazine](https://legionmagazine.com/?p=64651) says about 10, [NPR](https://www.npr.org/sections/thetwo-way/2017/06/22/533976713/canadian-sniper-hit-a-target-more-than-2-miles-away-military-confirms) says under 10 |
| Aimed about 400 m above the target | **Disputed:** Legion Magazine quotes a calculated drop of just over 170 m |
| Wind 20 m, Earth's spin about 1 m | No source found |
| Arrived with the sound of the shot | Plausible: sound takes about 10 s to cover 3,540 m. No direct source found |

These came from search summaries, not from reading each page in full. A claim needs a proper source in `brief.md` before we use it.

## Don't copy

Take the techniques, not the story, script, shots or models. Its subject is also a real killing: it shows the hit with a puff of dust and no blood, and a similar topic on our channel would need a decision about tone first.
