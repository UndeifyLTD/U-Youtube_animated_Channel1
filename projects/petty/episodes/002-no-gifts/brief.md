# Brief: No Gifts

Design approved by Isaac on 2026-12-21, then changed the same day, and he supplied the audio himself (one voice for every character) (funnier, more relatable lines; more animation). Script v4 approved to build by Isaac on 2026-12-21, with the hook "She said no gifts. So who are these fourteen boxes for?" chosen from three recorded options.

- **Viewer:** see `show.md`.
- **One thing they should remember:** "We agreed no gifts." "That's different."
- **Parts:** one video, 9:16, about 60 seconds (the supplied audio is 59.6 s), about 25 to 30 shots.
- **Why now:** a Christmas episode, to post before 25 December. Isaac decides when and whether to post.

## Source for every claim

None needed. The story is fiction and makes no factual claims. Santa's "seventeen hundred years" is a joke, not a claim.

## Keep it honest

Everything is invented. Santa is the traditional public-domain figure, drawn as our own character with our own look. Nothing is taken from the reference video except its format.

## Credit to post with the video

None yet. Add any outside asset that needs one.

---

## Design

### Intent

The format of a short Christmas "story time" video Isaac showed (a guy tells the story himself, in the first person, with a phone call, several places, constant action, and an ending that echoes the opening) with our own characters, story and jokes. The reference stays on Isaac's computer and is never copied: we take the format only (see `show.md`, "Never").

The story: he and his girlfriend agree on no gifts this year. He believes her. At 3 a.m. on the 24th he finds the tree buried in fourteen boxes, all for him, and Santa eating his cookie. He phones her; they each lie about not having bought anything. Santa's emergency fix is to wrap him. Christmas morning she looks at him in the box: "I said no gifts." He points at his fourteen: "You got me fourteen." "That's different."

This is the first Petty episode with **no narrator**. The main character ("You" in episode 001) tells it himself as "I". For this episode one voice reads every character: the audio Isaac made in ElevenLabs (2026-12-21). The acting for Her and Santa comes from the pictures, the cuts and the camera.

### Goals

- Funny, relatable lines: the broken "no gifts" promise, "did you get me anything?", "it's the thought that counts", and "that's different".
- Use Isaac's audio exactly as supplied (no re-recording, no changes to the words). Pauses between lines are short, 0.1 to 0.5 s, which matches the reference's pace; the shots are cut to it.
- **More animation than episode 001** (Isaac's note, 2026-12-21: "the animation shouldn't be too light"). Every shot has a body action and a camera move. Mouths move with the speech. Several places. Moody Christmas-night lighting coloured by the tree lights, not flat bright rooms.
- Captions, one to four words at a time. (Episode 001 had none, by choice; this one has them.)
- Reuse what exists: both characters from `assets/characters.blend` and the bedroom from `assets/bedroom.blend` for her side of the call. New: Santa, the living room and the boxes.

### Non-goals

- No second video from this one. The classroom reference comes after, as its own episode.
- No real people's voices, no cloned voices.
- No spoken-word highlighting in the captions yet (the assembler draws plain captions).

### Anti-goals (a failure even if it works)

- Reading the script in one even tone.
- Characters sitting still and blinking, as in episode 001.
- Any line, room or joke recognisable as the reference's.
- A whisper and a shout that come out at the same loudness.

### Constraints

- One render at a time (6 GB graphics card). Stills approved before any full render.
- No paid voice work: the audio is supplied. Any other paid service still needs Isaac's approval each time.
- Save the `.blend` before connecting to Blender MCP. Never overwrite one made before this session.
- Nothing private in this public repo. Voices come from the 21 stock voices OpenRouter lists for Eleven v4; no recordings of real people.
- More motion costs more Blender work. The plan keeps it to three places, with the bedroom reused.

### Approaches considered

1. **Acted AI voices, one per character (dropped for this episode by Isaac, 2026-12-21; the voice tool still supports it for later episodes).** Eleven v4 through OpenRouter, a delivery tag on every line, a loudness setting on every line. Cheap, fast, and retakes cost cents. Needs two fixes to the voice tool first: it uses one voice for the whole script, and it levels every line to the same loudness.
2. **Isaac performs him.** Free, and probably the most natural acting, but it needs Isaac's time and a quiet room; her and Santa would still need AI voices. Still possible for any single line later.
3. **One voice for everyone, as in episode 001.** Rejected at first because it is the narrator again.
4. **Isaac makes the audio himself in ElevenLabs, one voice for everyone (chosen, 2026-12-21).** Free for us, and exactly the performance Isaac wants. The cost is that Her and Santa share the main character's voice, so the pictures carry who is speaking.

### Decisions

- Cast: him, her (both as approved), a new Santa.
- Places: a living room at night (tree, stairs, sofa, fourteen boxes), her bedroom (reused), and the living room on Christmas morning.
- Voice: the audio Isaac made, voice "Mike - Animation, Explainers & Gaming", 59.6 s. Its terms for commercial use are not checked yet (see `shared-assets/LICENSES.md`).

### Left to the builder

Santa's look, the shot-by-shot camera, the room's look, the exact timing of the jokes, the generated sound effects. `docs/superpowers/plans/2026-12-21-no-gifts.md` has the order of work.
