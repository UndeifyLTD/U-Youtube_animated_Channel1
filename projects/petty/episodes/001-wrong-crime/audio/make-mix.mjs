// Makes audio/mix.wav: the narration, evened out, plus a room hum, a ticking clock and the lamp click.
// Every effect is generated here, so there is nothing to license. Run: node make-mix.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RATE = 48000;
const LAMP_OFF = 63.15; // seconds; the same moment the lights change in scenes/bedroom.blend
const dir = import.meta.dirname;
const db = (x) => 10 ** (x / 20);

function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { cwd: dir, input, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error(r.error?.message ?? r.stderr.toString());
  return r.stdout;
}

// Gentle compression and a limiter: without them the loudest words stop the video reaching -14 LUFS.
const raw = ffmpeg(['-i', 'narration.wav', '-af', 'acompressor=threshold=-26dB:ratio=3:attack=4:release=120:makeup=4dB,alimiter=limit=-5dB:attack=2:release=60:level=false',
  '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']);
const voice = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const out = Float32Array.from(voice);

// Repeatable noise, so the mix is identical every time.
let seed = 7;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 31 - 1; };

// Room hum: soft low noise with a faint mains tone. It drops when the lamp goes off.
let low = 0, lower = 0;
for (let i = 0; i < out.length; i++) {
  const t = i / RATE;
  low += (noise() - low) * 0.02;
  lower += (low - lower) * 0.05;
  const lamp = t < LAMP_OFF ? 1 : 0;
  const fade = Math.min(1, t / 0.5, (out.length / RATE - t) / 0.6);
  out[i] += fade * (lower * db(-27) + lamp * db(-56) * Math.sin(2 * Math.PI * 100 * t));
}

// A short filtered knock. Used for the clock and, louder and doubled, for the lamp switch.
function knock(at, level, tone, decay) {
  let last = 0;
  for (let i = 0; i < RATE * 0.08; i++) {
    const k = Math.round(at * RATE) + i;
    if (k >= out.length) return;
    const t = i / RATE, env = Math.exp(-t / decay) * Math.min(1, t / 0.0004);
    last += (noise() - last) * 0.45;
    out[k] += db(level) * env * (0.55 * Math.sin(2 * Math.PI * tone * t) + 0.6 * last);
  }
}
for (let s = 0, n = 0; s < out.length / RATE - 0.7; s++, n++) knock(s + 0.35, -37, n % 2 ? 2100 : 2500, 0.006);
knock(LAMP_OFF - 0.045, -26, 1500, 0.007);
knock(LAMP_OFF, -20, 1100, 0.010);

ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', 'mix.wav'], Buffer.from(out.buffer));
console.log(`${path.join(dir, 'mix.wav')}\n${(fs.statSync(path.join(dir, 'mix.wav')).size / RATE / 2).toFixed(1)} s`);
