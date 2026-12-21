// Makes audio/mix.wav: Isaac's narration (audio/narration.wav), lightly evened out, plus generated sound effects.
// Every effect is generated here, so there is nothing to license. Run: node make-mix.mjs
// Effect times come from audio/timings.json, so rerun this whenever the audio or its timing changes.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RATE = 48000;
const dir = import.meta.dirname;
const work = path.join(dir, '.work');
fs.mkdirSync(work, { recursive: true });
const { lines } = JSON.parse(fs.readFileSync(path.join(dir, 'timings.json'), 'utf8'));
const line = (n) => lines[n - 1]; // line numbers as in script.md
const db = (x) => 10 ** (x / 20);

function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { cwd: dir, input, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error(r.error?.message ?? r.stderr.toString());
  return r;
}
const f32 = (buf) => new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
const writeF32 = (file, data) => ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-c:a', 'pcm_f32le', file], Buffer.from(data.buffer));

// 1. Voice: a limiter only, no compressor, so the whispers and shouts stay as different as the performance made them.
//    (Tested on this audio: a compressor on top cost another 2 dB of contrast for 0.4 LUFS. Isaac's loud lines already
//    peak at -0.4 dBFS, so every dB of extra loudness has to come from the quiet lines.)
const voice = f32(ffmpeg(['-i', 'narration.wav', '-af', 'alimiter=limit=-4dB:attack=2:release=60:level=false',
  '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']).stdout);
const n = voice.length;
const fx = new Float32Array(n);

// Repeatable noise, so the mix is identical every time.
let seed = 11;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 31 - 1; };
const add = (at, i, v) => { const k = Math.round(at * RATE) + i; if (k >= 0 && k < n) fx[k] += v; };

// 2. Room bed: soft low noise and a faint 120 Hz tree-light buzz at night; a lighter room from the Christmas-morning shot (line 20).
const MORNING = line(20).start - 0.1;
let low = 0, lower = 0;
for (let i = 0; i < n; i++) {
  const t = i / RATE;
  low += (noise() - low) * 0.02;
  lower += (low - lower) * 0.05;
  const m = Math.min(1, Math.max(0, (t - MORNING) / 0.25));
  const fade = Math.min(1, t / 0.5, (n / RATE - t) / 0.6);
  fx[i] += fade * ((1 - m) * (lower * db(-27) + db(-58) * Math.sin(2 * Math.PI * 120 * t)) + m * lower * db(-31));
}

// 3. Effects, each tied to a line so the picture can be cut to the same moment.
function thud(at, level) { // he trips over a box
  let phase = 0, hiss = 0;
  for (let i = 0; i < RATE * 0.4; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * (45 + 40 * Math.exp(-t / 0.05))) / RATE;
    hiss += (noise() - hiss) * 0.08;
    add(at, i, db(level) * Math.exp(-t / 0.09) * Math.min(1, t / 0.002) * (Math.sin(phase) + 0.5 * hiss));
  }
}
function tone(at, freq, len, level) {
  for (let i = 0; i < RATE * len; i++) {
    const t = i / RATE;
    add(at, i, db(level) * Math.min(1, t / 0.003, (len - t) / 0.015) * Math.sin(2 * Math.PI * freq * t));
  }
}
function click(at, level, freq, decay) { // phone click
  let last = 0;
  for (let i = 0; i < RATE * 0.08; i++) {
    const t = i / RATE;
    last += (noise() - last) * 0.45;
    add(at, i, db(level) * Math.exp(-t / decay) * Math.min(1, t / 0.0004) * (0.55 * Math.sin(2 * Math.PI * freq * t) + 0.6 * last));
  }
}
function crunch(at, level) { // Santa bites the cookie
  for (const dt of [0, 0.07, 0.15, 0.2]) {
    let last = 0;
    for (let i = 0; i < RATE * 0.06; i++) {
      const t = i / RATE;
      const x = noise();
      last += (x - last) * 0.6;
      add(at + dt, i, db(level) * Math.exp(-t / 0.018) * (x - last));
    }
  }
}
function bells(at, level) { // Santa's sleigh bells
  [1, 1.26, 1.5].forEach((pitch, b) => {
    for (let i = 0; i < RATE * 0.7; i++) {
      const t = i / RATE, f = 1568 * pitch;
      const s = Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.76 * t) + 0.25 * Math.sin(2 * Math.PI * f * 5.4 * t);
      add(at + b * 0.11, i, db(level) * Math.exp(-t / 0.22) * Math.min(1, t / 0.002) * s);
    }
  });
}
thud(line(6).end - 0.2, -29);       // line 6: he flails, trips over a box
crunch(line(9).end + 0.12, -31);    // line 9: Santa takes a bite of cookie
tone(line(10).end + 0.03, 1175, 0.07, -33); tone(line(10).end + 0.14, 1568, 0.09, -33); // line 10: the call connects
click(line(15).end + 0.04, -31, 1500, 0.007); // line 15: her phone clicks off
bells(line(19).end - 0.45, -37);    // line 19: bells jingle as the box appears

// 4. Add the effects, then one fixed gain and a limiter. loudnorm's dynamic mode was tried first: it lifts the quiet
//    lines by different amounts (the biggest shift against the other lines was 4.7 dB here, against 1.9 dB for a fixed gain)
//    and so blurs the performance. The gain is the same for every line; the limiter only shaves the loudest peaks.
//    If the audio is ever replaced, rerun check-mix.mjs: it says whether GAIN and CEILING still fit.
const GAIN = 6;     // dB. About -15 LUFS here: Isaac's loud lines already peak near 0 dBFS, so more would mean more limiting.
const CEILING = -2; // dB. Keeps the true peak under -1.5 dB.
writeF32(path.join(work, 'effects.wav'), fx);
const premix = new Float32Array(n);
for (let i = 0; i < n; i++) premix[i] = voice[i] + fx[i];
writeF32(path.join(work, 'premix.wav'), premix);
ffmpeg(['-i', path.join(work, 'premix.wav'), '-af', `volume=${GAIN}dB,alimiter=limit=${CEILING}dB:attack=2:release=50:level=false`,
  '-ar', String(RATE), '-ac', '1', '-c:a', 'pcm_s16le', 'mix.wav']);
console.log(`${path.join(dir, 'mix.wav')}\n${(n / RATE).toFixed(1)} s, gain ${GAIN} dB, limiter ${CEILING} dB`);
