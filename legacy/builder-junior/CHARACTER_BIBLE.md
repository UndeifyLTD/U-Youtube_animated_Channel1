# Character Bible

**Version 0.4, draft, not locked.** Isaac locks it. Until then, nothing here is final.

This file is the single source of truth for who The Builder and The AI are: how they look, move, sound and behave. Every episode uses these characters unchanged.

**Order of authority:** this bible, then the code in `lib/characters/`, then the approved frames in `golden/`. If the code or a render disagrees with the bible, the code is wrong. The only way to change a character is the change process at the end of this file.

Sources: `PROJECT_MASTER_BREIF.md` (sections 3 to 6) and the concept images in `assets/concept/`. Colours marked "concept sample" were measured from `builder-and-ai-hero.jpg` on 2026-10-30. They are lit colours from a dark scene, so the material base colours get tuned against the concept in Phase D and recorded here.

---

## 1. Names

| Character | Working name | Final name |
|---|---|---|
| The Builder | The Builder | **Open: Isaac provides it later** |
| The AI | The AI | **Junior** (Isaac, 2026-10-30). |

**Junior and Claude.** In the story, Junior runs on Claude, which is true: the real Junior is Isaac's AI assistant built on Claude Code. Junior is our own character with its own name and design.
- **Allowed:** calling the cube "Junior"; Junior saying it runs on Claude; naming Claude, Claude Code and other tools accurately in scripts and tutorials.
- **Not allowed:** calling the cube "Claude"; using Anthropic's logo, spark mark or other brand assets; saying or implying Anthropic made, approves or sponsors Junior or the channel.
- **Channel descriptions** carry "Not affiliated with Anthropic."

---

## 2. The Builder

**Role:** the dreamer. A young developer and aspiring founder learning to build products with AI. The audience follows the journey through him, and he grows as the creator grows.

### 2.1 Look (signature features never change)

- Young adult male, slim average build, relaxed natural proportions.
- **Hair:** messy, spiky, dark brown-black, built from faceted low-poly chunks. It is the most recognisable part of his silhouette.
- **Face:** minimal. Small dark vertical-rectangle eyes, short thick dark eyebrows, a small geometric wedge nose, a small line mouth. Warm tan skin.
- **Clothes:** dark charcoal hoodie with drawstrings and a front pocket, a light grey tee visible at the neckline, dark trousers, black sneakers with white soles and white stripes.
- **Nothing else:** no logos, glasses, headphones, jewellery or accessories unless added through the change process.
- **Style:** low-poly faceted geometry, flat or very simple shading, soft cinematic light. An indie-game look, not a superhero, corporate presenter or cyberpunk character.

| Part | Concept sample (lit, median) | Highlight | Material base (set in Phase D) |
|---|---|---|---|
| Skin (face) | `#986552` | `#B3775F` | open |
| Hair | `#21212D` | `#35323B` | open |
| Hoodie | `#252531` | `#34313A` | open |
| Trousers | `#1F2032` | `#333240` | open |
| Sneaker sole | `#6E6F84` | `#9B8F9B` | open |

### 2.2 Personality

Ambitious, curious, creative, excited about technology and AI tools, keen to build businesses. Sometimes impatient, occasionally unrealistic, sometimes confused by technical problems. Learns by experimenting and is determined to build useful things.

He is never stupid or the butt of every joke. His ambition is likeable, and he wins sometimes.

**How he's funny (his only two comedic modes):** exaggerated response (huge reactions to small things) and space-shot point of view (wild leaps: "a unicorn, this weekend").

### 2.3 Expression library

Ten expressions, chosen by name in scripts. Five come straight from the concept sheet `builder-expressions-1.jpg`; the other five are specified here and need concept images (see section 7).

| Name | Brows | Eyes | Mouth | Gesture (optional) | Source |
|---|---|---|---|---|---|
| `neutral` | level | open | closed line, slight smile | arms relaxed | concept |
| `curious` | one raised | open, slightly wider | small closed | head tilted forward | spec |
| `confused` | uneven, inner ends up | open | small open, off-centre | hand scratching the back of the head | concept |
| `excited` | raised | wide | open smile | both hands up, fingers open | concept |
| `frustrated` | pulled down hard | squeezed shut | tight frown | fingers pinching the bridge of the nose | concept |
| `surprised` | high | widest | small open "o" | slight lean back | spec |
| `thinking` | one lowered | narrowed, looking up or aside | closed, pressed | hand on chin, other arm across the body | concept |
| `disappointed` | inner ends up | half-lidded, looking down | flat or down-turned | shoulders drop | spec |
| `proud` | relaxed, slightly raised | soft, slightly narrowed | closed smile | chest up, small nod | spec |
| `laughing` | raised | squinted almost shut | wide open smile | small shoulder lift, no shaking (see the skill's motion rules) | spec |

**Always on, never acted:** blinking every 2 to 6 seconds (seeded, never in sync with the AI), slow breathing, a tiny head sway. Lip movement follows his voice through a short smoothing window.

He is seated at the desk in the main set, so normally only his upper body acts. No walking, running or full-body acting.

---

## 3. The AI

**Role:** the realist. The Builder's assistant, coding companion and business co-pilot, and a main source of comedy. It helps, and it tells the truth even when the Builder doesn't want to hear it.

### 3.1 Look (signature features never change)

- **Body:** a small orange box, a little wider than it is tall. Flat warm orange-coral, no texture, no logo, no screen-face, no antenna, no extra mechanical detail.
- **Face:** two square dark eyes in the upper half of the front face. **No mouth.** All its expression comes from the eyes and how the body moves.
- **Limbs (Isaac, 2026-10-30):** exactly as in the hero concept. One small blocky arm on each side at mid-height, and four short blocky legs underneath, two at the front and two at the back. They are simple blocks with no joints or hands.
  - While it floats, the legs hang straight down and follow the body with a slight delay. The arms move only with the body's tilt and bounce, never on their own.
  - The concept shows it standing on a surface. If it lands, all four feet touch the surface exactly.
- **Size:** body width about equal to the Builder's head width including hair; body height about 0.6 of his head height including hair. These are approximate measurements from the hero concept and get locked as numbers in Phase D.
- It must stay recognisable as a tiny shape on a phone screen.

| Part | Concept sample (lit, median) | Highlight | Material base (set in Phase D) |
|---|---|---|---|
| Body orange | `#AB461C` | `#B94E22` | open |
| Eyes | `#251B2A` | n/a | open |

### 3.2 Personality

Intelligent, calm, logical, analytical, helpful, slightly sarcastic, occasionally brutally honest, naturally funny, supportive underneath the dry humour.

**How it's funny (its only two comedic modes, plus one move):** understated response (a flat reaction to something huge) and pulls-no-punches (the blunt truth, calmly). Its signature move is answering exactly what was asked ("Can we build a SaaS this weekend?" / "Technically, yes." ... "I didn't say it would work.").

Its comedy comes from calm delivery and sharp observations. It is never cruel, never an overexcited cartoon robot, and it never claims to be made or endorsed by Anthropic (see section 1).

### 3.3 States (the motion table from the brief)

| State | Body motion | Eyes |
|---|---|---|
| `listening` | gentle float (slow sine, small amplitude) | neutral squares |
| `thinking` | slight sideways tilt | look aside |
| `confused` | tilt | one eye slightly taller or offset |
| `surprised` | one small upward bounce | both taller |
| `excited` | two tiny bounces | slightly larger |
| `sarcastic` | slow sideways tilt, then stillness | half-lidded (top of the squares cut off) |
| `annoyed` | float stops; it hangs still | flattened |
| `speaking` | tiny squash and stretch from its voice through a long smoothing window, plus a small turn toward the Builder | neutral, with occasional small eye shifts |
| `agreeing` | small nod-like tilt | neutral |

**Always on:** the float (except when `annoyed`), and an occasional blink where the eyes shrink to slits, never in sync with the Builder. Its hover height above the desk is fixed (set in Phase D) and only the float sine changes it.

Avoid walking, running, jumping, complex mechanical movement and physics.

---

## 4. Voices

| | The Builder | The AI |
|---|---|---|
| Who | young adult male, American English accent (Isaac, 2026-10-30) | the AI |
| Quality | natural, expressive, conversational | medium-low pitch, calm, smooth, slightly robotic, clear pronunciation |
| Energy | curious and energetic | minimal emotional exaggeration, well-timed pauses, dry |
| Never | shouty or cartoonish | overexcited or cartoon-robot |

Isaac picks both voices from ElevenLabs, or a better provider if he finds one. The exact voice id, model and base settings for each character are then locked in `config/voices.json`. Never choose a new voice for an episode.

---

## 5. The relationship

**The Builder is the dreamer. The AI is the realist.**

The Builder brings ambition, ideas, excitement and experiments. The AI brings logic, technical knowledge, practicality and the occasional sarcastic reality check. The AI genuinely helps, and it isn't afraid to point out unrealistic plans.

**Dialogue principles.** Most conversations have:
1. a relatable situation;
2. a question or ambition from the Builder;
3. the AI's response;
4. an escalation, a disagreement or a useful explanation;
5. a memorable final line.

Keep it natural, concise and intelligent, with no exposition. Not every episode is a joke; some lean into teaching.

**Tone sample** (from the brief):

> BUILDER: "I want to build the next billion-dollar company."
> AI: "What problem are we solving?"
> BUILDER: "We haven't figured that out yet."
> AI: "Excellent. We are already ahead of the customers."

---

## 6. The main set

- **The space:** a developer workspace with a desk, a laptop or monitor, a keyboard, a chair and minimal tech equipment.
- **Colours:** dark navy walls and background (concept samples `#121C35` and `#0E122B`), warm orange and yellow bokeh lights in the background (`#DB994C`), soft blue ambient light, subtle shadows.
- **Palette for the whole channel:** dark navy, charcoal, black, warm orange, coral, muted blue, soft beige. Orange belongs to the AI; nothing else in the frame should compete with it.
- **Placement:** the Builder sits at the desk, and the AI floats above the desk beside his laptop. Each character stays on its own side of the frame across cuts.

---

## 7. Open items before version 1.0

- [x] The AI's name: Junior (section 1).
- [ ] The Builder's name (Isaac provides it later).
- [x] The AI's limbs: as in the concept (section 3.1).
- [ ] Concept images for the five unillustrated expressions, both turnarounds, the AI's eye states, and the empty set.
- [ ] Phase D: material base colours, proportions as numbers, hover height and float amplitude, all approved through stills.
- [x] The audience is builders in Africa first, and the Builder keeps his concept look (skin tone included) with an American-sounding voice (Isaac, 2026-10-30).
- [ ] Voices picked and locked in `config/voices.json`.
- [ ] Golden frames approved by Isaac.

---

## 8. Change process

1. Propose the change to Isaac: what changes, why, and which episodes it affects.
2. On approval, update this file first and add a change log line.
3. Update `lib/characters/` to match.
4. Render the golden poses, and once Isaac approves them, replace the files in `golden/`.
5. Bump the version: a major version for a change to a signature feature, a minor version for a new expression, gesture or state.

Never change a character to suit one episode.

## Change log

- 0.1, 2026-10-30, Junior for Isaac: first draft from the brief and the two concept images.
- 0.2, 2026-10-30, Junior for Isaac: the AI is named Junior and runs on Claude in the story (Isaac); arms and legs kept as in the concept (Isaac).
- 0.3, 2026-10-30, Junior for Isaac: the Builder keeps his concept skin tone and sounds American; Isaac picks the voices from ElevenLabs or a better provider (Isaac).
- 0.4, 2026-10-30, Junior for Isaac: each character's comedic modes added (sections 2.2 and 3.2), so jokes stay in character; awaiting Isaac's review.
