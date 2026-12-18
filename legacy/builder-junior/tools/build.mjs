// Voices -> timing -> subtitles -> mouth data -> audio mix.
// Usage: node tools/build.mjs episodes/ep001-startup-dream
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ep = path.resolve(process.argv[2]);
const { VOICES, LINES, BEAT, TAIL } = await import(pathToFileURL(path.join(ep, 'timeline.mjs')));
const vo = path.join(ep, 'vo');
const out = path.join(ep, 'out');
fs.mkdirSync(vo, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const RATE = 44100;
const ff = (...a) => execFileSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', ...a]);

// 1. Takes (cached: keyed on text + voice settings).
let tts;
for (const l of LINES) {
  const v = VOICES[l.who];
  const raw = path.join(vo, `${l.id}.raw.wav`);
  const stamp = path.join(vo, `${l.id}.json`);
  const want = JSON.stringify([l.text, v.voice, v.speed]);
  if (!fs.existsSync(raw) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== want) {
    if (!tts) {
      const { KokoroTTS } = await import('kokoro-js');
      tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
    }
    const audio = await tts.generate(l.text, { voice: v.voice, speed: v.speed });
    await audio.save(raw);
    fs.writeFileSync(stamp, want);
    console.log('voiced', l.id);
  }
}

// 2. Trim silence, apply the voice chain, read samples.
const takes = {};
for (const l of LINES) {
  const pcm = path.join(vo, `${l.id}.f32`);
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse';
  ff('-i', path.join(vo, `${l.id}.raw.wav`), '-af', `${trim},${VOICES[l.who].fx}`, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', pcm);
  const b = fs.readFileSync(pcm);
  const s = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  // level: match speech RMS between the two voices
  let sum = 0, n = 0;
  for (const x of s) if (Math.abs(x) > 0.02) { sum += x * x; n++; }
  const gain = Math.pow(10, (l.who === 'A' ? -21 : -22) / 20) / Math.sqrt(sum / Math.max(1, n));
  const fade = Math.round(RATE * 0.012);
  for (let i = 0; i < s.length; i++) s[i] *= gain * Math.min(1, i / fade, (s.length - 1 - i) / fade);
  takes[l.id] = s;
}

// 3. Timeline.
let cursor = 0;
const cues = LINES.map((l) => {
  const t0 = cursor + l.gap;
  const t1 = t0 + takes[l.id].length / RATE;
  cursor = t1;
  return { id: l.id, who: l.who, t0, t1 };
});
const total = cursor + TAIL;

// 4. Subtitles: split on sentence ends / commas into short chunks, timed by character share.
function chunks(text) {
  const parts = text.match(/[^.?!,]+[.?!,]*\s*/g).map((s) => s.trim());
  const res = [];
  for (const p of parts) {
    const last = res[res.length - 1];
    if (last && (last + ' ' + p).length <= 46) res[res.length - 1] = last + ' ' + p;
    else res.push(p);
  }
  return res;
}
const subs = [];
LINES.forEach((l, i) => {
  const { t0, t1 } = cues[i];
  const cs = chunks(l.text);
  const len = cs.reduce((n, c) => n + c.length, 0);
  let at = t0;
  cs.forEach((c, k) => {
    const d = (t1 - t0) * (c.length / len);
    subs.push({ who: l.who, text: c, t0: i === 0 && k === 0 ? 0 : at, t1: at + d + (k === cs.length - 1 ? 0.25 : 0) });
    at += d;
  });
});
for (let i = 0; i < subs.length - 1; i++) subs[i].t1 = Math.min(subs[i].t1, subs[i + 1].t0 - 0.02);
subs[subs.length - 1].t1 = total;

// 5. Speech envelope, 60 values a second, normalised per take.
const env = {};
for (const c of cues) {
  const s = takes[c.id];
  const vals = [];
  for (let k = 0; k * (RATE / 60) < s.length; k++) {
    const a = Math.round(k * (RATE / 60));
    let sum = 0, n = 0;
    for (let i = a; i < Math.min(s.length, a + RATE * 0.03); i++) { sum += s[i] * s[i]; n++; }
    vals.push(Math.sqrt(sum / Math.max(1, n)));
  }
  const p95 = [...vals].sort((x, y) => x - y)[Math.floor(vals.length * 0.95)] || 1;
  env[c.id] = vals.map((v) => +Math.min(1, v / p95).toFixed(3));
}

const beatCue = cues.find((c) => c.id === BEAT.after);
const next = cues[cues.indexOf(beatCue) + 1];
const beat = { t0: beatCue.t1 + BEAT.hold, t1: next.t0, b: BEAT.b, a: BEAT.a, shot: BEAT.shot };
const lines = cues.map((c, i) => ({ ...c, b: LINES[i].b, a: LINES[i].a, a2: LINES[i].a2, shot: LINES[i].shot, env: env[c.id] }));
fs.writeFileSync(path.join(out, 'film.json'), JSON.stringify({ total, lines, beat, subs }));

// 6. Mix: one bus, a faint generated room tone, two-pass loudness to -14 LUFS.
const bus = new Float32Array(Math.ceil(total * RATE));
for (const c of cues) {
  const s = takes[c.id];
  const at = Math.round(c.t0 * RATE);
  for (let i = 0; i < s.length && at + i < bus.length; i++) bus[at + i] += s[i];
}
const busFile = path.join(out, 'voices.f32');
fs.writeFileSync(busFile, Buffer.from(bus.buffer));
const inputs = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', busFile,
  '-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.012:seed=7:r=${RATE}:d=${total.toFixed(3)}`];
const chain = '[1:a]highpass=f=60,lowpass=f=4000[room];[0:a][room]amix=inputs=2:normalize=0:duration=first';
const norm = 'loudnorm=I=-14:TP=-1.5:LRA=9';
const pass1 = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', ...inputs, '-filter_complex', `${chain},${norm}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(pass1.stderr.slice(pass1.stderr.lastIndexOf('{'), pass1.stderr.lastIndexOf('}') + 1));
ff(...inputs, '-filter_complex', `${chain},${norm}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,alimiter=limit=0.84`,
  '-ar', '48000', '-ac', '2', path.join(out, 'mix.wav'));
console.log('total', total.toFixed(2), 's');
console.log(lines.map((l) => `${l.id} ${l.who} ${l.t0.toFixed(2)}-${l.t1.toFixed(2)}`).join('\n'));
