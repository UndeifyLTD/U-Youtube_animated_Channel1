// Reusable shot types, written relative to anchors — SKILL.md section 7.
// An episode's timeline.mjs picks a shot type and two anchor-relative points (from/to),
// this module does the interpolation, the handheld wobble and the focus-distance math
// every frame. It never hardcodes a world position: if a character moves, the shot
// follows, because V() re-reads the anchor's world position each call.
//
// Reference scale: the Builder's seated head sits about 1.5 world units off the floor
// (see lib/characters/builder.js) — call that one character-height H for the "shot
// distance in multiples of H" guidance in SKILL.md 7.1. Provisional until Phase D.

import * as THREE from 'three';
import { clamp, smootherstep, slowSine } from '../util.js';

export const CHAR_HEIGHT_H = 1.5;

// V(anchor, [dx,dy,dz]) -> a function that returns a fresh world-space Vector3 each call,
// the anchor's current world position plus a fixed world-axis offset. Call it after
// scene.updateMatrixWorld(true) so the anchor's matrix is current for this frame.
export function V(anchor, offset = [0, 0, 0]) {
  const tmp = new THREE.Vector3();
  return () => {
    anchor.getWorldPosition(tmp);
    return new THREE.Vector3(tmp.x + offset[0], tmp.y + offset[1], tmp.z + offset[2]);
  };
}

// Named shot types: distance (in multiples of CHAR_HEIGHT_H), vertical fov range and a
// typical duration range, straight from SKILL.md 7.1/7.2. These are guidance numbers for
// whoever writes an episode's timeline.mjs, not automatically applied — a shot is still
// built explicitly with `from`/`to` anchor points (see buildShot below).
export const SHOT_TYPES = {
  hook: { distanceH: [1.5, 2.5], fov: [26, 30], duration: [2, 3.5], note: 'Opening line. Frame 1 already shows the speaker + first subtitle. No fade-in from black.' },
  wide: { distanceH: [4, 6], fov: [28, 34], duration: [2, 3], note: 'Establish the set once, early or at a reveal. Slow push-in.' },
  far: { distanceH: [6, 10], fov: [28, 34], duration: [2, 4], note: 'Isolation / awkward silence. Characters small, almost no motion.' },
  twoShot: { distanceH: [2.5, 3], fov: [26, 30], duration: [2, 4], note: 'Fast back-and-forth; keep both faces clear of the subtitle band.' },
  single: { distanceH: [1.5, 2], fov: [24, 28], duration: [1.5, 4], note: 'Cut to it on the first word of the line.' },
  reaction: { distanceH: [1.5, 2], fov: [24, 28], duration: [0.6, 2], note: "Cut on the end of the line, or hold through the pause." },
  closeup: { distanceH: [0.7, 1], fov: [22, 26], duration: [2, 5], note: 'Smallest fov, shallow DOF (higher aperture). Face stays out of the subtitle band.' },
  insert: { distanceH: [0.3, 0.5], fov: [22, 26], duration: [0.8, 2], note: 'A prop/notification detail. Never a long hold, never readable screen text.' },
  pullback: { distanceH: [2, 4], fov: [26, 30], duration: [2, 4], note: 'Closing line: slow pull-out, then hard cut after the last word.' },
};

/**
 * buildShot(id, t0, t1, from, to, opts)
 *   from/to: { p: V(...), l: V(...), fov }   (p = camera position fn, l = look-at fn)
 *   opts: { focus: V(...) (optional, defaults to `to.l`), ap=1500, shift=0 }
 * Returns { id, t0, t1, type, apply(camera, t) }.
 */
export function buildShot(id, t0, t1, from, to, opts = {}) {
  if (t1 <= t0) throw new Error(`buildShot(${id}): t1 must be > t0`);
  const focusFn = opts.focus || to.l;
  const ap = opts.ap ?? 1500;
  const shift = opts.shift ?? 0;

  function apply(camera, t) {
    const u = smootherstep((clamp(t, t0, t1) - t0) / (t1 - t0));
    const p0 = from.p(), p1 = to.p();
    const l0 = from.l(), l1 = to.l();
    const fov0 = from.fov ?? 28, fov1 = to.fov ?? fov0;

    const pos = p0.clone().lerp(p1, u);
    const look = l0.clone().lerp(l1, u);
    camera.fov = fov0 + (fov1 - fov0) * u;

    // Tiny handheld life (SKILL.md 7.1): two slow sines on x/y, scaled by distance, plus
    // a hint of roll. Barely visible on purpose — this is not a shaky-cam effect.
    const dist = pos.distanceTo(look);
    const wobbleX = slowSine(t, 0.37, 0.07 * dist * 0.08, id.length);
    const wobbleY = slowSine(t, 0.29, 0.03 * dist * 0.08, id.length * 2);
    const roll = slowSine(t, 0.21, 0.006, id.length * 3);

    camera.position.set(pos.x + wobbleX, pos.y + wobbleY, pos.z);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(look);
    camera.updateProjectionMatrix();

    const focusPoint = focusFn();
    const focusDistance = focusDistanceAlongView(camera, focusPoint);

    if (shift) {
      // Slide the framing up/down without changing the camera, to keep faces clear of
      // the subtitle band (SKILL.md 4, "subtitle band is a no-go zone for faces").
      camera.setViewOffset(1080, 1920, 0, -shift * 1920, 1080, 1920);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }

    return { focusDistance, aperture: ap };
  }

  return { id, t0, t1, apply };
}

// Distance from the camera to a world point, measured along the camera's view
// direction (not straight-line distance) — what the DOF shader's uFocus wants
// (SKILL.md 4: "camera-to-focus-point distance along the view direction").
export function focusDistanceAlongView(camera, worldPoint) {
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  const camPos = new THREE.Vector3();
  camera.getWorldPosition(camPos);
  const toPoint = worldPoint.clone().sub(camPos);
  return toPoint.dot(camDir);
}

// Pick the active shot for time t from an ordered shot list (as timeline.mjs would
// build with buildShot). Returns null if t falls in a gap (shouldn't happen if the
// shot list covers [0, END_T] with no overlaps/holes — that's a timeline lint, not
// this module's job).
export function activeShot(shots, t) {
  for (const s of shots) {
    if (t >= s.t0 && t <= s.t1) return s;
  }
  return shots[shots.length - 1] || null;
}

// TODO (episode work, not this library): a real timeline.mjs builds the actual shot
// list per episode (which anchors, which SHOT_TYPES, in what order, with reasons per
// SKILL.md 7.2's edit rules). This file only provides the reusable machinery.
