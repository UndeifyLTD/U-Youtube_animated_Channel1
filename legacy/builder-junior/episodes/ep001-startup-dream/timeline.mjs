// EP001 "The Startup Dream": the single source of truth for lines, rhythm, acting and shots.
// Lines are Isaac's draft in script.md, word for word.

// PROTOTYPE voices (Kokoro, free, local). Placeholders until Isaac picks the real ones;
// config/voices.json is deliberately left untouched.
export const VOICES = {
  B: { voice: 'am_puck', speed: 1.08, fx: 'highpass=f=85,lowpass=f=9500' },
  A: { voice: 'am_onyx', speed: 0.95, fx: 'highpass=f=80,lowpass=f=8000,flanger=delay=2:depth=1:speed=0.3' },
};

// gap = silence before the line (rhythm). b = Builder expression, a = Junior state.
// shot = a framing in lib/scene.js.
export const LINES = [
  { id: 'l01', who: 'B', gap: 0.12, text: "Junior, we're building Africa's next unicorn. This weekend.", b: 'excited', a: 'listening', shot: 'hook' },
  { id: 'l02', who: 'A', gap: 0.28, text: 'Love the energy. What problem are we solving?', b: 'neutral', a: 'agreeing', a2: 'listening', shot: 'juniorSingle' },
  { id: 'l03', who: 'B', gap: 0.45, text: "Problem... we'll find one after we launch.", b: 'thinking', a: 'listening', shot: 'builderSingle' },
  { id: 'l04', who: 'A', gap: 0.55, text: 'Ah. The surprise strategy.', b: 'neutral', a: 'sarcastic', shot: 'juniorClose' },
  { id: 'l05', who: 'B', gap: 0.65, text: 'Step one, build the app. Step two, launch. Step three, billion dollars.', b: 'excited', a: 'listening', shot: 'twoShot' },
  { id: 'l06', who: 'A', gap: 0.3, text: 'You skipped a step.', b: 'neutral', a: 'thinking', shot: 'juniorSingle' },
  { id: 'l07', who: 'B', gap: 0.3, text: 'Which one?', b: 'confused', a: 'listening', shot: 'builderClose' },
  { id: 'l08', who: 'A', gap: 0.45, text: 'The one where someone wants it.', b: 'confused', a: 'speaking', shot: 'juniorClose' },
  // the beat: 1.5 s of nothing, far wide, Junior's float stops
  { id: 'l09', who: 'B', gap: 1.6, text: "That's step four.", b: 'proud', a: 'listening', shot: 'builderSingle' },
  { id: 'l10', who: 'A', gap: 0.6, text: "Excellent. We're already ahead of the customers.", b: 'proud', a: 'sarcastic', shot: 'pullback' },
];

export const BEAT = { after: 'l08', hold: 0.15, b: 'neutral', a: 'annoyed', shot: 'far' };
export const TAIL = 0.35; // hard cut shortly after the last word
