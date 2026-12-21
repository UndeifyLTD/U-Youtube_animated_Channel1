// Checks audio/mix.wav. Run: node check-mix.mjs   (fails with exit 1 if a check fails)
//   1. overall loudness is between -15.5 and -13 LUFS (aiming at -14; the -1.5 dB true-peak ceiling stops it
//      a little short because Isaac's loud lines already peak at -0.4 dBFS) and the true peak is at or below -1.5 dB
//   2. the mix has not squashed Isaac's performance: the loudest line is at least 10 dB above the quietest, and no
//      line has moved more than 3 dB against the others compared with narration.wav
//   3. the generated effects are at least 12 dB below the speech
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RATE = 48000;
const dir = import.meta.dirname;
const { lines } = JSON.parse(fs.readFileSync(path.join(dir, 'timings.json'), 'utf8'));

function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { cwd: dir, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(r.stderr.toString());
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}
const power = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / Math.max(1, b - a); };
const dB = (p) => 10 * Math.log10(p);
const spread = (v) => Math.max(...v) - Math.min(...v);

const meter = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path.join(dir, 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const summary = meter.slice(meter.lastIndexOf('Summary'));
const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]);

const src = decode(path.join(dir, 'narration.wav'));
const mix = decode(path.join(dir, 'mix.wav'));
const fx = decode(path.join(dir, '.work/effects.wav'));
const win = (l) => [Math.round(l.start * RATE), Math.round(l.end * RATE)];
const lineDb = (x) => lines.map((l) => dB(power(x, ...win(l))));
const a = lineDb(src), b = lineDb(mix);

// How far each line moved against the others: its change in loudness minus the average change.
const shifts = b.map((v, i) => v - a[i]);
const meanShift = shifts.reduce((s, v) => s + v, 0) / shifts.length;
const biggestShift = Math.max(...shifts.map((s) => Math.abs(s - meanShift)));

// Loudest effect: the highest 400 ms average over the whole effects track, against the average of the speech.
let fxMax = -Infinity;
for (let i = 0; i + 0.4 * RATE <= fx.length; i += 0.1 * RATE) fxMax = Math.max(fxMax, dB(power(fx, i, i + 0.4 * RATE)));
let speech = 0, count = 0;
for (const l of lines) { const [x, y] = win(l); speech += power(src, x, y) * (y - x); count += y - x; }
const speechDb = dB(speech / count);

console.log('line  source dB   mix dB');
lines.forEach((l, i) => console.log(`${String(i + 1).padStart(3)}   ${a[i].toFixed(1).padStart(8)}  ${b[i].toFixed(1).padStart(8)}   ${l.say.slice(0, 40)}`));
const results = [
  ['loudness', loud >= -15.5 && loud <= -13, `${loud} LUFS (want -15.5 to -13)`],
  ['true peak', peak <= -1.5 + 0.05, `${peak} dBFS (want -1.5 or lower)`],
  ['performance kept', spread(b) >= 10 && biggestShift <= 3, `loudest to quietest line: ${spread(a).toFixed(1)} dB in the audio, ${spread(b).toFixed(1)} dB in the mix (want 10 or more); the biggest shift of one line against the others is ${biggestShift.toFixed(1)} dB (want 3 or less)`],
  ['effects under speech', speechDb - fxMax >= 12, `loudest effect is ${(speechDb - fxMax).toFixed(1)} dB below the speech (want 12 or more)`],
];
for (const [name, ok, text] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${text}`);
if (results.some((r) => !r[1])) process.exit(1);
