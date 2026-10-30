# Golden frames

Approved reference renders of both characters. The skill's golden check (`check.mjs`) re-renders these poses and compares them pixel by pixel. If the difference goes over the threshold, something changed the characters.

Only Isaac approves new golden frames, through the change process in `CHARACTER_BIBLE.md`.

## Poses

Each pose uses the fixed golden camera and lights defined in `lib/set/cameras.js`, at 540×960.

| File | Character | Expression or state | View |
|---|---|---|---|
| `builder-neutral-front.png` | Builder | `neutral` | front |
| `builder-neutral-34.png` | Builder | `neutral` | three-quarter |
| `ai-listening-front.png` | AI | `listening`, float at phase 0 | front |
| `ai-listening-34.png` | AI | `listening`, float at phase 0 | three-quarter |
| `pair-wide.png` | both | `neutral` and `listening` | main two-shot |

## Threshold

Not set yet. It gets set in Phase D, once we've measured how much two renders of the same frame differ on the ThinkPad. Rendering noise must pass; a real change must fail.
