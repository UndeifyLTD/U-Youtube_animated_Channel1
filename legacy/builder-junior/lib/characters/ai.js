// Junior (the AI) — geometry, eye states, motion tables.
// Source of truth: CHARACTER_BIBLE.md section 3. Junior runs on Claude in the story but
// is never drawn, named or branded as "Claude" — see the bible section 1 and SKILL.md
// rule 9. No logo, no screen-face, no antenna: a plain orange box with two eyes.
//
// API mirrors lib/characters/builder.js:
//   build()               -> { root, parts }
//   pose(parts, t, opts)  -> pure function of t; opts: { state='listening', mouthEnv=0, seed=0 }
//   STATES                -> the motion table from CHARACTER_BIBLE.md 3.3

import * as THREE from 'three';
import { clamp, slowSine, blinkAmount } from '../util.js';

export const COLOR = {
  body: 0xab461c,
  bodyHighlight: 0xb94e22,
  eyes: 0x251b2a,
};

// --- States (CHARACTER_BIBLE.md 3.3) ------------------------------------------------
// bodyTilt: a static-ish lean (radians) the float sine rides on top of.
// bounce: { count, amp } small upward bounces layered on the float (0 = none).
// eyes: { heightL, heightR } eye box scale.y, 1 = "neutral squares"; taller/flattened/half.
// eyeShift: small lateral look (thinking "look aside").
// floatOn: false only for `annoyed` ("float stops; it hangs still" — bible 3.3).
export const STATES = {
  listening: { bodyTilt: 0, bounce: { count: 0, amp: 0 }, eyes: { heightL: 1, heightR: 1 }, eyeShift: 0, floatOn: true },
  thinking: { bodyTilt: 0.12, bounce: { count: 0, amp: 0 }, eyes: { heightL: 1, heightR: 1 }, eyeShift: 0.5, floatOn: true },
  confused: { bodyTilt: 0.18, bounce: { count: 0, amp: 0 }, eyes: { heightL: 1.25, heightR: 0.85 }, eyeShift: 0, floatOn: true },
  surprised: { bodyTilt: 0, bounce: { count: 1, amp: 0.06 }, eyes: { heightL: 1.3, heightR: 1.3 }, eyeShift: 0, floatOn: true },
  excited: { bodyTilt: 0, bounce: { count: 2, amp: 0.05 }, eyes: { heightL: 1.15, heightR: 1.15 }, eyeShift: 0, floatOn: true },
  sarcastic: { bodyTilt: 0.2, bounce: { count: 0, amp: 0 }, eyes: { heightL: 0.5, heightR: 0.5 }, eyeShift: 0, floatOn: true },
  annoyed: { bodyTilt: 0, bounce: { count: 0, amp: 0 }, eyes: { heightL: 0.15, heightR: 0.15 }, eyeShift: 0, floatOn: false },
  speaking: { bodyTilt: 0, bounce: { count: 0, amp: 0 }, eyes: { heightL: 1, heightR: 1 }, eyeShift: 0, floatOn: true },
  agreeing: { bodyTilt: 0, bounce: { count: 0, amp: 0 }, eyes: { heightL: 1, heightR: 1 }, eyeShift: 0, floatOn: true, nod: true },
};

const FLAT = { flatShading: true, roughness: 0.6, metalness: 0.05 };
const mat = (hex) => new THREE.MeshStandardMaterial({ color: hex, ...FLAT });

function box(w, h, d, hex) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex));
}

// Bible 3.1 size ratios, in world units with the Builder's head height (including hair)
// taken as ~1.0 (see builder.js: head icosahedron radius 0.46 -> roughly 1.0 tall with
// hair). These are Junior's best reading of the hero concept, provisional until Phase D.
const BODY_W = 0.46; // "about equal to the Builder's head width including hair"
const BODY_H = 0.36; // "0.6 of his head height" x a little wider-than-tall ratio
const BODY_D = 0.36;

export function build() {
  const root = new THREE.Group();
  root.name = 'Junior';

  // `root` is for the caller to place in the scene (desk position, marks, parenting) —
  // pose() below never touches it. `motion` is the idle-animation layer (float, tilt,
  // bounce) that rides on top of wherever the caller put `root`. Mixing the two was an
  // earlier bug here: pose() was overwriting root.position.y outright, so anything that
  // positioned Junior (e.g. "float above the desk") got silently stomped every frame.
  const motion = new THREE.Group();
  motion.name = 'motion';
  root.add(motion);

  const body = box(BODY_W, BODY_H, BODY_D, COLOR.body);
  motion.add(body);

  const eyeL = box(0.08, 0.1, 0.02, COLOR.eyes);
  eyeL.position.set(-0.1, 0.03, BODY_D / 2 + 0.005);
  const eyeR = box(0.08, 0.1, 0.02, COLOR.eyes);
  eyeR.position.set(0.1, 0.03, BODY_D / 2 + 0.005);
  motion.add(eyeL, eyeR);

  // Arms: "one small blocky arm on each side at mid-height... no joints or hands."
  const armL = box(0.07, 0.2, 0.07, COLOR.body);
  armL.position.set(-BODY_W / 2 - 0.04, 0, 0);
  const armR = box(0.07, 0.2, 0.07, COLOR.body);
  armR.position.set(BODY_W / 2 + 0.04, 0, 0);
  motion.add(armL, armR);

  // Legs: "four short blocky legs underneath, two at the front and two at the back."
  const legs = [];
  const legY = -BODY_H / 2 - 0.09;
  for (const [x, z, name] of [
    [-0.12, 0.1, 'legFrontL'], [0.12, 0.1, 'legFrontR'],
    [-0.12, -0.1, 'legBackL'], [0.12, -0.1, 'legBackR'],
  ]) {
    const leg = box(0.06, 0.18, 0.06, COLOR.body);
    leg.name = name;
    leg.position.set(x, legY, z);
    legs.push(leg);
    motion.add(leg);
  }

  const anchors = { body, root };
  const parts = { root, motion, body, eyeL, eyeR, armL, armR, legs, anchors, legRestY: legY };
  return { root, parts };
}

// --- pose(): a pure function of (parts, t, opts). No clocks, no Math.random. ---------
export function pose(parts, t, opts = {}) {
  const state = STATES[opts.state] || STATES.listening;
  const seed = opts.seed ?? 29; // different from the Builder's seed — never blink in sync
  const mouthEnv = clamp(opts.mouthEnv ?? 0, 0, 1); // no mouth; drives squash/stretch instead

  // Float: slow sine, small amplitude, off only when annoyed (bible 3.3). Applied to
  // `motion`, never `root` — see the comment in build().
  const floatPhase = slowSine(t, 0.18, 1, seed);
  const floatY = state.floatOn ? floatPhase * 0.05 : 0;
  parts.motion.position.y = floatY;

  // Speech: tiny squash/stretch through a LONG smoothing window (the caller passes an
  // already-long-windowed envelope — SKILL.md 8.1.4, "no mouth: drive only a tiny
  // squash/stretch... from envAvg(who, t, 0.3)"), plus a small turn toward the Builder.
  const speakScale = opts.state === 'speaking' ? mouthEnv * 0.02 : 0;
  parts.body.scale.set(1 - speakScale, 1 + speakScale, 1 - speakScale * 0.5);
  parts.motion.rotation.y = opts.state === 'speaking' ? -0.15 : 0;

  // Body tilt (thinking / sarcastic / confused), with a tiny deliberate bounce on top
  // (surprised / excited). Bounces are expressed as extra sine cycles at a higher rate,
  // damped to `count` repeats via a key() envelope the timeline would normally drive;
  // here we approximate with a fast-decaying sine so the module stays self-contained.
  let bounce = 0;
  if (state.bounce.count > 0) {
    bounce = Math.sin(t * Math.PI * 2 * 2.2) * state.bounce.amp * Math.exp(-((t % 1) * 3));
  }
  const nod = state.nod ? Math.sin(t * Math.PI * 2 * 1.5) * 0.08 : 0;
  parts.motion.position.y += bounce + (state.nod ? Math.max(0, nod) * 0.3 : 0);
  parts.motion.rotation.z = state.bodyTilt + (state.nod ? nod : 0);

  // Legs hang straight down and follow the body with a slight delay — approximated here
  // as a damped fraction of the current float/bounce rather than a true delay line,
  // since setT(t) must stay stateless. Good enough until Phase D measures the real lag.
  const legFollow = (floatY + bounce) * 0.4;
  for (const leg of parts.legs) {
    leg.position.y = parts.legRestY + legFollow;
  }
  // Arms move only with the body's tilt/bounce, never on their own (bible 3.1).
  parts.armL.rotation.z = state.bodyTilt * 0.5;
  parts.armR.rotation.z = state.bodyTilt * 0.5;

  // Eyes: per-state height (square -> taller/flattened/half), plus the involuntary blink
  // ("an occasional blink where the eyes shrink to slits") and the look-aside shift.
  const blink = blinkAmount(t, seed, 5.5, 0.1);
  parts.eyeL.scale.y = Math.max(0.08, state.eyes.heightL * (1 - blink * 0.85));
  parts.eyeR.scale.y = Math.max(0.08, state.eyes.heightR * (1 - blink * 0.85));
  parts.eyeL.position.x = -0.1 - state.eyeShift * 0.05;
  parts.eyeR.position.x = 0.1 - state.eyeShift * 0.05;
}

// TODO (Phase D, Isaac approves through stills before any of this is "locked"):
// - Material base colours ("open" in the bible) — concept-sample colours used as-is.
// - BODY_W/BODY_H/BODY_D and the hover height are measured off the hero concept image
//   by eye, not with a ruler; bible 3.1 explicitly calls these "approximate... get
//   locked as numbers in Phase D." Treat every number in this file as provisional.
// - The landing pose ("if it lands, all four feet touch the surface exactly") isn't
//   implemented — Junior only floats today. Add it if a script ever needs Junior
//   standing on the desk.
