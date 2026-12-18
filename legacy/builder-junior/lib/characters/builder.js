// The Builder — geometry, joints, expression and gesture tables.
// Source of truth: CHARACTER_BIBLE.md section 2. Do not invent a look, expression or
// gesture that isn't in the bible's tables (SKILL.md rule 8). Colours below are the
// bible's "concept sample (lit, median)" values — provisional until Phase D locks a
// material base; see the TODO at the bottom of this file.
//
// API:
//   build()                         -> { root, parts }   (call once per episode process)
//   pose(parts, t, opts)             -> sets every transform for this frame (pure function of t)
//   EXPRESSIONS / GESTURES           -> the named tables scripts and timelines pick from
//
// `pose()` takes no clock and no Math.random — see lib/util.js. opts:
//   { expression='neutral', mouthEnv=0, seed=0, headTurn=0 }
// mouthEnv: 0..1 speech envelope value for this instant (lib/util drives smoothing upstream).
// headTurn: -1..1, small look-toward-AI turn; kept tiny, this is a seated character.

import * as THREE from 'three';
import { clamp, lerp, slowSine, blinkAmount } from '../util.js';

export const COLOR = {
  skin: 0x986552,
  skinHighlight: 0xb3775f,
  hair: 0x21212d,
  hoodie: 0x252531,
  tee: 0xcfcfd6, // "light grey tee visible at the neckline" — not sampled in the bible, kept neutral
  trousers: 0x1f2032,
  sneakerSole: 0x6e6f84,
  sneakerBody: 0x17171f,
  sneakerStripe: 0xf2f2f5,
};

// --- Expressions (CHARACTER_BIBLE.md 2.3) -----------------------------------------
// Numeric descriptors only; a timeline eases *between* these with key()/smootherstep,
// this module never animates a transition itself (SKILL.md 8.1.1).
//   brows: lift (both, -1..1), tilt (asymmetry, -1..1), drop (pulled down, 0..1)
//   eyes:  openL/openR (0..1, 1=normal open bible "open", >1 handled by widen), widen (0..1)
//   mouth: open (0..1), width (0.6..1.3), offsetX (-1..1 off-centre), frown (-1..1 smile<0<frown)
//   torso: lean (-1 back .. 1 forward), shoulderLift (0..1), chestUp (0..1)
//   head:  tiltExtra (-1..1, forward/back on top of the idle sway)
//   gesture: a key into GESTURES
export const EXPRESSIONS = {
  neutral: {
    brows: { lift: 0, tilt: 0, drop: 0 }, eyes: { openL: 1, openR: 1, widen: 0 },
    mouth: { open: 0, width: 1, offsetX: 0, frown: -0.15 },
    torso: { lean: 0, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: 0 }, gesture: 'relaxed',
  },
  curious: {
    brows: { lift: 0.5, tilt: 0.3, drop: 0 }, eyes: { openL: 1.1, openR: 1.1, widen: 0.1 },
    mouth: { open: 0, width: 0.85, offsetX: 0, frown: -0.1 },
    torso: { lean: 0.35, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: 0.35 }, gesture: 'relaxed',
  },
  confused: {
    brows: { lift: 0.1, tilt: 0.7, drop: 0.2 }, eyes: { openL: 1, openR: 1, widen: 0 },
    mouth: { open: 0.25, width: 0.8, offsetX: 0.4, frown: 0.1 },
    torso: { lean: 0, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: 0 }, gesture: 'scratchHead',
  },
  excited: {
    brows: { lift: 0.9, tilt: 0, drop: 0 }, eyes: { openL: 1.3, openR: 1.3, widen: 0.5 },
    mouth: { open: 0.75, width: 1.25, offsetX: 0, frown: -0.9 },
    torso: { lean: 0.2, shoulderLift: 0.3, chestUp: 0.2 }, head: { tiltExtra: 0 }, gesture: 'armsUp',
  },
  frustrated: {
    brows: { lift: -0.9, tilt: 0, drop: 0.9 }, eyes: { openL: 0.1, openR: 0.1, widen: 0 },
    mouth: { open: 0, width: 0.75, offsetX: 0, frown: 0.8 },
    torso: { lean: 0, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: -0.2 }, gesture: 'pinchNose',
  },
  surprised: {
    brows: { lift: 1, tilt: 0, drop: 0 }, eyes: { openL: 1.4, openR: 1.4, widen: 1 },
    mouth: { open: 0.4, width: 0.55, offsetX: 0, frown: -0.1 },
    torso: { lean: -0.5, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: -0.3 }, gesture: 'relaxed',
  },
  thinking: {
    brows: { lift: -0.3, tilt: 0.4, drop: 0.1 }, eyes: { openL: 0.6, openR: 0.6, widen: 0 },
    mouth: { open: 0, width: 0.7, offsetX: 0, frown: 0.2 },
    torso: { lean: 0.15, shoulderLift: 0, chestUp: 0 }, head: { tiltExtra: 0.15 }, gesture: 'handOnChin',
  },
  disappointed: {
    brows: { lift: 0.2, tilt: 0, drop: 0.1 }, eyes: { openL: 0.4, openR: 0.4, widen: 0 },
    mouth: { open: 0, width: 0.9, offsetX: 0, frown: 0.3 },
    torso: { lean: 0, shoulderLift: -0.4, chestUp: -0.3 }, head: { tiltExtra: -0.15 }, gesture: 'relaxed',
  },
  proud: {
    brows: { lift: 0.3, tilt: 0, drop: 0 }, eyes: { openL: 0.75, openR: 0.75, widen: 0 },
    mouth: { open: 0, width: 0.9, offsetX: 0, frown: -0.5 },
    torso: { lean: -0.1, shoulderLift: 0.1, chestUp: 0.6 }, head: { tiltExtra: 0.1 }, gesture: 'relaxed',
  },
  laughing: {
    brows: { lift: 0.6, tilt: 0, drop: 0 }, eyes: { openL: 0.1, openR: 0.1, widen: 0 },
    mouth: { open: 0.85, width: 1.3, offsetX: 0, frown: -1 },
    torso: { lean: 0.05, shoulderLift: 0.25, chestUp: 0 }, head: { tiltExtra: 0 }, gesture: 'relaxed',
  },
};

// --- Gestures: arm joint angles (radians), bible 2.3's "gesture (optional)" column --
// Shoulder/elbow are rotation.x (forward/back) and rotation.z (out to the side) on a
// simple two-bone arm: shoulder -> upperArm -> foreArm -> hand. No physics, no IK.
export const GESTURES = {
  relaxed: {
    L: { shoulderX: 0.05, shoulderZ: 0.08, elbowX: 0.2 },
    R: { shoulderX: 0.05, shoulderZ: -0.08, elbowX: 0.2 },
  },
  scratchHead: {
    // "hand scratching the back of the head" — right hand to the back/side of the head.
    L: { shoulderX: 0.05, shoulderZ: 0.08, elbowX: 0.2 },
    R: { shoulderX: -1.5, shoulderZ: -0.5, elbowX: 2.1 },
  },
  pinchNose: {
    // "fingers pinching the bridge of the nose" — right hand up to the face.
    L: { shoulderX: 0.05, shoulderZ: 0.08, elbowX: 0.2 },
    R: { shoulderX: -1.7, shoulderZ: -0.15, elbowX: 2.3 },
  },
  handOnChin: {
    // "hand on chin, other arm across the body"
    L: { shoulderX: 0.3, shoulderZ: 0.6, elbowX: 1.6 },
    R: { shoulderX: -1.6, shoulderZ: -0.1, elbowX: 2.2 },
  },
  armsUp: {
    // "both hands up, fingers open"
    L: { shoulderX: -2.2, shoulderZ: 0.3, elbowX: 0.3 },
    R: { shoulderX: -2.2, shoulderZ: -0.3, elbowX: 0.3 },
  },
};

const FLAT = { flatShading: true, roughness: 0.85, metalness: 0.02 };
const mat = (hex) => new THREE.MeshStandardMaterial({ color: hex, ...FLAT });

function box(w, h, d, hex) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex));
  return m;
}

function buildHair(skinHex) {
  // "messy, spiky, dark brown-black, built from faceted low-poly chunks" — a cluster of
  // low-detail cones/icosahedra, hand-placed (fixed numbers, not random) so a rebuild is
  // always identical. Numbers are provisional until Phase D turnaround images exist.
  const hair = new THREE.Group();
  hair.name = 'hair';
  const m = mat(COLOR.hair);
  // Sized and placed to sit on TOP of the head (back/upper), never in front of the
  // face — an earlier version was large enough to swallow the eyes/brows/nose entirely.
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), m);
  cap.scale.set(1, 0.65, 0.95);
  cap.position.set(0, 0.25, -0.05);
  hair.add(cap);
  const spikes = [
    [0.18, 0.52, 0.0, 0.55, -0.1, 0.1],
    [-0.15, 0.5, 0.03, 0.5, 0.15, -0.05],
    [0.0, 0.62, -0.15, 0.6, 0.0, 0.0],
    [0.32, 0.4, -0.17, 0.42, 0.3, 0.2],
    [-0.3, 0.38, -0.15, 0.4, -0.3, -0.2],
    [0.08, 0.45, 0.18, 0.4, -0.5, 0.0],
  ];
  for (const [x, y, z, h, rx, rz] of spikes) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, h, 5), m);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    hair.add(spike);
  }
  return hair;
}

function buildFace() {
  const face = new THREE.Group();
  face.name = 'face';

  const eyeL = box(0.07, 0.16, 0.05, 0x1b1420);
  eyeL.position.set(-0.17, 0.02, 0.48);
  const eyeR = box(0.07, 0.16, 0.05, 0x1b1420);
  eyeR.position.set(0.17, 0.02, 0.48);
  face.add(eyeL, eyeR);

  const browL = box(0.16, 0.045, 0.04, COLOR.hair);
  browL.position.set(-0.17, 0.14, 0.49);
  const browR = box(0.16, 0.045, 0.04, COLOR.hair);
  browR.position.set(0.17, 0.14, 0.49);
  face.add(browL, browR);

  // "small geometric wedge nose" — a 3-sided cone laid on its side reads as a wedge.
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), mat(COLOR.skin));
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI / 6;
  nose.position.set(0, -0.08, 0.52);
  face.add(nose);

  const mouth = box(0.18, 0.035, 0.03, 0x4a2f2f);
  mouth.position.set(0, -0.26, 0.48);
  face.add(mouth);

  return { face, eyeL, eyeR, browL, browR, mouth };
}

function buildArm(side) {
  const sign = side === 'L' ? 1 : -1;
  const shoulder = new THREE.Group();
  shoulder.name = `shoulder${side}`;
  shoulder.position.set(sign * 0.32, 0.55, 0);

  const upperArm = box(0.14, 0.4, 0.14, COLOR.hoodie);
  upperArm.position.y = -0.2;
  const upperPivot = new THREE.Group();
  upperPivot.add(upperArm);
  shoulder.add(upperPivot);

  const elbow = new THREE.Group();
  elbow.name = `elbow${side}`;
  elbow.position.y = -0.4;
  upperPivot.add(elbow);

  const foreArm = box(0.12, 0.38, 0.12, COLOR.skin);
  foreArm.position.y = -0.19;
  const forePivot = new THREE.Group();
  forePivot.add(foreArm);
  elbow.add(forePivot);

  const hand = box(0.14, 0.14, 0.1, COLOR.skin);
  hand.position.y = -0.4;
  forePivot.add(hand);

  return { shoulder, upperPivot, elbow, forePivot, hand };
}

function buildSeatedLegs() {
  // Static seated silhouette only (bible 2.3: "no walking, running or full-body acting").
  // Good enough for a wide/establishing shot; not animated.
  const legs = new THREE.Group();
  legs.name = 'legs';
  for (const sign of [-1, 1]) {
    const thigh = box(0.2, 0.16, 0.5, COLOR.trousers);
    thigh.position.set(sign * 0.16, -0.08, 0.28);
    const shin = box(0.18, 0.5, 0.18, COLOR.trousers);
    shin.position.set(sign * 0.16, -0.33, 0.5);
    const sole = box(0.2, 0.06, 0.34, COLOR.sneakerSole);
    sole.position.set(sign * 0.16, -0.61, 0.58);
    const shoe = box(0.19, 0.14, 0.32, COLOR.sneakerBody);
    shoe.position.set(sign * 0.16, -0.52, 0.58);
    const stripe = box(0.2, 0.03, 0.1, COLOR.sneakerStripe);
    stripe.position.set(sign * 0.16, -0.5, 0.52);
    legs.add(thigh, shin, sole, shoe, stripe);
  }
  return legs;
}

export function build() {
  const root = new THREE.Group();
  root.name = 'Builder';

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  root.add(pelvis);

  const legs = buildSeatedLegs();
  pelvis.add(legs);

  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'torso';
  torsoPivot.position.y = 0.3;
  pelvis.add(torsoPivot);

  const torsoMesh = box(0.62, 0.72, 0.4, COLOR.hoodie);
  torsoMesh.position.y = 0.32;
  torsoPivot.add(torsoMesh);

  const teeStripe = box(0.26, 0.08, 0.41, COLOR.tee);
  teeStripe.position.set(0, 0.66, 0);
  torsoPivot.add(teeStripe);

  const pocket = box(0.3, 0.14, 0.06, 0x202029);
  pocket.position.set(0, 0.1, 0.21);
  torsoPivot.add(pocket);

  for (const sign of [-1, 1]) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), mat(0x15151c));
    string.position.set(sign * 0.06, 0.58, 0.21);
    torsoPivot.add(string);
  }

  const headPivot = new THREE.Group();
  headPivot.name = 'head';
  headPivot.position.y = 0.72;
  torsoPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mat(COLOR.skin));
  headMesh.scale.set(0.82, 1, 0.88);
  headPivot.add(headMesh);

  const hair = buildHair();
  headPivot.add(hair);

  const { face, eyeL, eyeR, browL, browR, mouth } = buildFace();
  headPivot.add(face);

  const armL = buildArm('L');
  const armR = buildArm('R');
  torsoPivot.add(armL.shoulder, armR.shoulder);

  // Anchors: world-space points other modules (set, cameras, timeline) read after
  // scene.updateMatrixWorld(true) — see SKILL.md section 4, "Frame order inside setT".
  const anchors = { head: headPivot, handL: armL.hand, handR: armR.hand, root };

  const parts = {
    root, pelvis, legs, torsoPivot, torsoMesh, headPivot, hair,
    eyeL, eyeR, browL, browR, mouth,
    armL, armR,
    anchors,
  };

  return { root, parts };
}

// --- pose(): a pure function of (parts, t, opts). No clocks, no Math.random. ---------
export function pose(parts, t, opts = {}) {
  const expr = EXPRESSIONS[opts.expression] || EXPRESSIONS.neutral;
  const gest = GESTURES[expr.gesture] || GESTURES.relaxed;
  const seed = opts.seed ?? 11; // different from the AI's seed so blinks never sync
  const mouthEnv = clamp(opts.mouthEnv ?? 0, 0, 1);

  // Always-on life: breathing (chest), head sway, blink — bible 2.3 "Always on, never acted".
  const breathe = slowSine(t, 0.22, 1, seed); // ~0.22 Hz, one full cycle every ~4.5s
  parts.torsoMesh.scale.set(1, 1 + breathe * 0.012, 1 + breathe * 0.01);

  const sway = slowSine(t, 0.08, 0.04, seed * 2);
  const blink = blinkAmount(t, seed, 4.0, 0.12);

  // Eyes: expression openness, modulated by the involuntary blink (blink wins, min of the two).
  const eyeOpenL = Math.min(expr.eyes.openL, 1 - blink * 0.95);
  const eyeOpenR = Math.min(expr.eyes.openR, 1 - blink * 0.95);
  parts.eyeL.scale.y = Math.max(0.05, eyeOpenL);
  parts.eyeR.scale.y = Math.max(0.05, eyeOpenR);
  parts.eyeL.scale.x = parts.eyeR.scale.x = 1 + expr.eyes.widen * 0.4;

  // Brows.
  parts.browL.position.y = 0.14 + expr.brows.lift * 0.05 - expr.brows.drop * 0.03 - expr.brows.tilt * 0.02;
  parts.browR.position.y = 0.14 + expr.brows.lift * 0.05 - expr.brows.drop * 0.03 + expr.brows.tilt * 0.02;
  parts.browL.rotation.z = expr.brows.tilt * 0.3;
  parts.browR.rotation.z = -expr.brows.tilt * 0.3;

  // Mouth: expression base shape plus the live speech envelope (short window — a human
  // mouth uses a short smoothing window per SKILL.md 8.1.4; the caller is expected to
  // have already smoothed mouthEnv over ~0.06-0.1s before passing it in here).
  const mouthOpen = clamp(expr.mouth.open * 0.6 + mouthEnv * 0.7, 0, 1);
  parts.mouth.scale.y = 1 + mouthOpen * 4;
  parts.mouth.scale.x = expr.mouth.width;
  parts.mouth.position.x = expr.mouth.offsetX * 0.05;
  parts.mouth.rotation.z = expr.mouth.frown * 0.25;

  // Torso lean / shoulder lift / chest.
  parts.torsoPivot.rotation.x = -expr.torso.lean * 0.12;
  parts.torsoPivot.position.y = 0.3 + expr.torso.chestUp * 0.03;
  parts.armL.shoulder.position.y = 0.55 + expr.torso.shoulderLift * 0.03;
  parts.armR.shoulder.position.y = 0.55 + expr.torso.shoulderLift * 0.03;

  // Head: idle sway + expression tilt + a tiny deliberate turn toward/away from the AI.
  const headTurn = clamp(opts.headTurn ?? 0, -1, 1);
  parts.headPivot.rotation.z = sway + expr.head.tiltExtra * 0.18;
  parts.headPivot.rotation.y = headTurn * 0.22;

  // Gesture: arm joint angles from the table, both arms set every frame (no residual pose).
  parts.armL.upperPivot.rotation.x = gest.L.shoulderX;
  parts.armL.shoulder.rotation.z = gest.L.shoulderZ;
  parts.armL.elbow.rotation.x = gest.L.elbowX;
  parts.armR.upperPivot.rotation.x = gest.R.shoulderX;
  parts.armR.shoulder.rotation.z = gest.R.shoulderZ;
  parts.armR.elbow.rotation.x = gest.R.elbowX;
}

// TODO (Phase D, Isaac approves through stills before any of this is "locked"):
// - Material base colours (table says "open" for every part — concept-sample colours
//   used above are a lit, photographed guess, not the flat base colour).
// - Numeric proportions, hover height etc. don't apply to the Builder but his seated
//   height/eyeline relative to the AI and the desk does — set once the set exists.
// - The five un-illustrated expressions (curious, surprised, thinking... — bible 2.3
//   marks which are "spec" vs "concept") have no reference image yet; the numbers above
//   are Junior's best reading of the written description, not traced from art.
// - Hands are a single block each; fine for gestures, not enough to hold a prop
//   convincingly (SKILL.md 8.1.8 wants palm + 4 fingers + thumb) — revisit before any
//   shot where the Builder holds his laptop or phone.
