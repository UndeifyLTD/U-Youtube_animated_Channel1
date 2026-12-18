// Shared math helpers for the character/set library and, later, the timeline and scene.
// No Math.random() anywhere in here on purpose: everything that needs pseudo-randomness
// takes an explicit seed so a pose is a pure function of (t, params) — see SKILL.md section 4.

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Ken Perlin's smootherstep: 6t^5 - 15t^4 + 10t^3, clamped to [0,1] first.
export function smootherstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

// A deterministic pseudo-random value in [0,1) from an integer index (or any number).
// Replaces Math.random() so the same (character, frame) always produces the same
// blink/sway/wobble — required for setT(t) to be a pure, resumable function.
export function hash01(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// Piecewise-linear-with-easing lookup: key(t, [[t0,v0],[t1,v1],...]).
// Times must be strictly increasing (a duplicate time is a divide-by-zero jump — see
// SKILL.md 8.1.1). Holds v0 before t0 and the last value after the last key.
export function key(t, points) {
  if (!points.length) return 0;
  if (t <= points[0][0]) return points[0][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [t0, v0] = points[i];
    const [t1, v1] = points[i + 1];
    if (t1 <= t0) throw new Error(`key(): times must be strictly increasing (${t0} >= ${t1})`);
    if (t >= t0 && t <= t1) {
      return lerp(v0, v1, smootherstep((t - t0) / (t1 - t0)));
    }
  }
  return points[points.length - 1][1];
}

// A slow sine with a fixed phase, used for breathing/sway/float. freqHz is cycles per second.
export function slowSine(t, freqHz, amplitude, phase = 0) {
  return Math.sin(t * freqHz * Math.PI * 2 + phase) * amplitude;
}

// Deterministic blink schedule: eyes closed for `closedFor` seconds, every `everySeconds`
// (+/- jitter from the seed), looping forever. Returns 0 (open) or 1 (closed) with a short
// smootherstep edge so it doesn't snap. seed must differ between characters so they never
// blink in sync (bible 2.3 / 3.3: "never in sync").
export function blinkAmount(t, seed, everySeconds = 4, closedFor = 0.12) {
  const period = everySeconds + hash01(seed) * 2 - 1; // +/- 1s jitter, fixed per seed
  const offset = hash01(seed + 1) * period; // fixed per-character phase
  const local = ((t + offset) % period + period) % period;
  const edge = 0.04;
  if (local < edge) return smootherstep(local / edge);
  if (local < closedFor - edge) return 1;
  if (local < closedFor) return 1 - smootherstep((local - (closedFor - edge)) / edge);
  return 0;
}
