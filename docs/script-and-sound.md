# Script and sound: what we learned

Kept from the earlier Builder and Junior channel (October to December 2026). The full old channel is in Git history at commit `d87483b`, under `legacy/builder-junior/`.

## Hooks

- The first line starts within about 2 seconds, in under about 10 words. No greeting, intro or logo.
- The title and the first line make the same promise.
- The first line raises a question that only the rest of the video answers.
- End on the payoff. Ask for follows or comments in the caption or pinned comment, not in the video.

## Viewers

The earlier plan wrote for builders in Africa aged about 18 to 30. Each new show sets its own viewer in `show.md`. Short videos and small files still matter: many viewers pay for every megabyte.

## What to measure

- First: how many people watch instead of swiping, and the average percentage viewed. Starting bars, which were our own guesses: 70% and 80% after 10 Shorts.
- Then: comments, shares, and follows per 1,000 views.
- Change one thing per episode, so each result teaches something.

## Voice

- **Kokoro** (`kokoro-js`, model `onnx-community/Kokoro-82M-v1.0-ONNX`) runs free on this computer and voiced EP001. Good for timing tests.
- **OpenRouter** is how finished voices are made now (`voice` command, key in `.env`). ElevenLabs v4 costs about $0.08 for a 150-word script and returns the time of every word.
- **ElevenLabs** directly was the earlier plan for finished voices. Whichever route is used, check that its terms allow commercial videos first.
- Make the voice before the scenes: its timing decides how long each shot lasts.
- Save each take with its text and voice settings, and only remake a line when one of them changes.
- **Acting, not reading.** From Petty 002 on there is no narrator: the main character tells the story himself, as "I", first to the viewer and then inside the scene. Anyone else who speaks gets their own voice (`voices:` in `voice.yaml`, picked from the stock voices the model lists). Every line has a delivery tag (`tone`, for example `[whispering, frozen with fear]`) and a `level` in dB against a normal line: whisper about -9, soft -4, normal 0, loud +4. Check a take by listening, change the tag or `take: 2` to record it again, or just change `level`, which is free.
- The mix must not squash these differences. Heavy compression makes a whisper and a shout the same loudness; use a limiter rather than a compressor, and for dialogue with a wide range use one fixed gain plus a limiter instead of `loudnorm`'s dynamic mode, which lifts quiet lines by different amounts and blurs the performance (Petty 002: the biggest shift of one line against the others was 4.7 dB with loudnorm, 1.9 dB with a fixed gain). A line that already peaks near 0 dBFS can't be raised, so accept a loudness a little under -14 (about -15 LUFS) when the peak ceiling stops the mix there. Check the loudest and quietest lines in the finished mix (`check-mix.mjs` in Petty 002 does).

## Mix

The studio takes one finished audio file (`narration` in `video.yaml`), so mix voice, music and effects first.

1. Trim silence from each take, and add short fades (about 12 ms) so nothing clicks.
2. Bring speech to about -21 dBFS RMS.
3. Keep music far below speech, about -37 dB on average, and 6 to 8 dB lower while someone speaks.
4. Finish with FFmpeg `loudnorm` in two passes, to -14 LUFS with a true peak of -1.5 dB: `loudnorm=I=-14:TP=-1.5:LRA=9`, with the first pass's measurements fed into the second.
5. If the finished video stays quieter than -14 LUFS, the voice has sharp peaks. Compress and limit it first. `projects/petty/episodes/001-wrong-crime/audio/make-mix.mjs` does this and also generates a room hum, clock ticks and a switch click, with nothing to license.
6. Remake the whole mix whenever the timing changes. An old sound left at an old time is easy to miss.
