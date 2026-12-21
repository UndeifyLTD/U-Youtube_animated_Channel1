// Records a script line by line through OpenRouter, then joins the takes into one narration file.
//   voice.yaml            the lines, the voice and the pause after each line
//   audio/vo/<key>.*      one saved take per line; a line is only recorded again when it changes
//   audio/narration.wav   the joined recording
//   audio/timings.json    when every line and word is spoken, for shot lengths and captions
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { StudioError } from '../core/shows.mjs';

const API = 'https://openrouter.ai/api/v1';
const RATE = 48000;
const SPEECH_DB = -21;
const PEAK_DB = -1.5;
const AT_ONCE = 3;
const db = (x) => 10 ** (x / 20);
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

export function checkVoice(doc) {
  const errors = [];
  const d = doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : {};
  if (typeof d.model !== 'string' || !d.model.trim()) errors.push('model: must be text');
  if (d.voice !== undefined && (typeof d.voice !== 'string' || !d.voice.trim())) errors.push('voice: must be text');
  let voices = d.voices ?? {};
  if (typeof voices !== 'object' || voices === null || Array.isArray(voices)) {
    errors.push('voices: must list each speaker and their voice, such as "him: liam"');
    voices = {};
  }
  for (const [who, name] of Object.entries(voices)) if (typeof name !== 'string' || !name.trim()) errors.push(`voices.${who}: must be text`);
  if (d.tone !== undefined && typeof d.tone !== 'string') errors.push('tone: must be text, such as "[deadpan]"');
  const ok = (n) => isNum(n) && n >= 0 && n <= 10;
  for (const k of ['lead', 'pause']) if (d[k] !== undefined && !ok(d[k])) errors.push(`${k}: must be 0 to 10 seconds`);
  if (!Array.isArray(d.lines) || !d.lines.length) errors.push('lines: must be a list with at least one line');
  const lines = (Array.isArray(d.lines) ? d.lines : []).map((l, i) => {
    const at = `lines[${i}]`;
    if (typeof l?.say !== 'string' || !l.say.trim()) errors.push(`${at}: "say" must be text`);
    if (typeof l?.who !== 'string' || !l.who.trim()) errors.push(`${at}: "who" must be text`);
    if (l?.pause !== undefined && !ok(l.pause)) errors.push(`${at}: pause must be 0 to 10 seconds`);
    if (l?.tone !== undefined && typeof l.tone !== 'string') errors.push(`${at}: tone must be text`);
    if (l?.take !== undefined && !(Number.isInteger(l.take) && l.take > 0)) errors.push(`${at}: take must be 1, 2, 3...`);
    if (l?.level !== undefined && !(isNum(l.level) && l.level >= -20 && l.level <= 10)) errors.push(`${at}: level must be a number from -20 to 10 (decibels against a normal line)`);
    for (const k of Object.keys(l ?? {})) if (!['who', 'say', 'pause', 'tone', 'take', 'level'].includes(k)) errors.push(`${at}: unknown setting "${k}"`);
    const voice = typeof l?.who === 'string' ? (Object.hasOwn(voices, l.who) ? voices[l.who] : d.voice) : undefined;
    if (typeof l?.who === 'string' && l.who.trim() && !voice) errors.push(`${at}: no voice for "${l.who}". Add them under voices: or set a default voice:`);
    const tone = l?.tone ?? d.tone ?? '';
    return { who: l?.who, say: String(l?.say ?? '').trim(), input: `${tone} ${l?.say ?? ''}`.trim(), pause: l?.pause ?? d.pause ?? 0.7, take: l?.take ?? 1, voice, level: isNum(l?.level) ? l.level : 0 };
  });
  return { voice: { model: d.model, voice: d.voice, lead: d.lead ?? 0.2, lines }, errors };
}

export function loadVoice(dir) {
  const file = path.join(dir, 'voice.yaml');
  if (!fs.existsSync(file)) throw new StudioError(`${file} is missing.`);
  let doc;
  try { doc = parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new StudioError(`voice.yaml is not valid YAML: ${e.message}`); }
  const { voice, errors } = checkVoice(doc);
  if (errors.length) throw new StudioError(`voice.yaml has ${errors.length} problem(s) to fix:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  return voice;
}

export const takeKey = (v, line) => crypto.createHash('sha256').update(JSON.stringify([v.model, line.voice, line.input, line.take])).digest('hex').slice(0, 16);
const takeFile = (dir, v, line, ext) => path.join(dir, 'audio/vo', `${takeKey(v, line)}.${ext}`);
const recorded = (dir, v, line) => ['mp3', 'json'].every((ext) => fs.existsSync(takeFile(dir, v, line, ext)));
export const missingLines = (dir, v) => v.lines.filter((l) => !recorded(dir, v, l));

// Delivery tags such as "[deadpan]" can come back as words. They are never spoken, so drop them.
export function spokenWords(words) {
  let tag = false;
  return words.filter((w) => {
    const opens = w.text.startsWith('[');
    const skip = tag || opens;
    if (skip) tag = !/\][.,!?]?$/.test(w.text);
    return !skip && /[\p{L}\p{N}]/u.test(w.text);
  });
}

// The model's public price, in dollars per character. Null when it is priced another way.
export async function pricePerCharacter(model, get = fetch) {
  try {
    const r = await get(`${API}/models?output_modalities=speech`, { signal: AbortSignal.timeout(20000) });
    const p = (await r.json()).data.find((m) => m.id === model)?.pricing;
    return p && Number(p.completion) === 0 ? Number(p.prompt) : null;
  } catch { return null; }
}

export async function recordLines(dir, v, lines, key, send = fetch) {
  if (!key) throw new StudioError('OPENROUTER_API_KEY is not set. Add it to the .env file in the main project folder.');
  fs.mkdirSync(path.join(dir, 'audio/vo'), { recursive: true });
  const queue = [...new Map(lines.map((l) => [takeKey(v, l), l])).values()];
  const failed = [];
  const worker = async () => {
    for (let line; (line = queue.shift());) {
      try {
        const r = await send(`${API}/audio/speech`, {
          method: 'POST',
          signal: AbortSignal.timeout(60000),
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: v.model, voice: line.voice, input: line.input, response_format: 'mp3', timestamp_granularities: ['word'] }),
        });
        if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
        const { audio, words } = await r.json();
        if (!audio || !spokenWords(words ?? []).length) throw new Error('the reply had no audio or no word timings');
        fs.writeFileSync(takeFile(dir, v, line, 'mp3'), Buffer.from(audio, 'base64'));
        // Written last: a take only counts as recorded when both files exist.
        fs.writeFileSync(takeFile(dir, v, line, 'json'), JSON.stringify({ input: line.input, words }, null, 1));
      } catch (e) {
        failed.push(`"${line.say}": ${e.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  if (failed.length) throw new StudioError(`${failed.length} line(s) were not recorded. The rest are saved; run the command again for these:\n${failed.map((f) => `  - ${f}`).join('\n')}`);
}

function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new StudioError(`FFmpeg could not read ${file}: ${r.error?.message ?? r.stderr.toString().trim()}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}

// Finds the speech in a take: everything between the first and last 10 ms louder than -45 dB.
export function speechRange(pcm, rate = RATE) {
  const step = Math.round(rate / 100);
  let first = -1, last = -1;
  for (let i = 0; i < pcm.length; i += step) {
    let sum = 0;
    const end = Math.min(i + step, pcm.length);
    for (let j = i; j < end; j++) sum += pcm[j] ** 2;
    if (Math.sqrt(sum / (end - i)) > db(-45)) { if (first < 0) first = i; last = end; }
  }
  if (first < 0) throw new StudioError('A recorded line is silent.');
  return [Math.max(0, first - step * 3), Math.min(pcm.length, last + step * 8)];
}

// Trims, levels and fades each take, then lays them out with the pause after each line.
export function joinTakes(lines, lead, rate = RATE) {
  const parts = [];
  const timings = [];
  let at = Math.round(lead * rate);
  for (const { who, say, pause, pcm, words, level = 0 } of lines) {
    const [from, to] = speechRange(pcm, rate);
    const cut = pcm.slice(from, to);
    const rms = Math.sqrt(cut.reduce((s, x) => s + x * x, 0) / cut.length);
    const peak = cut.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    // "level" moves a line up or down from the standard speech level, so a whisper stays quiet and a shout stays loud.
    const gain = Math.min(db(SPEECH_DB + level) / rms, db(PEAK_DB) / peak);
    const fade = Math.round(rate * 0.012);
    for (let i = 0; i < cut.length; i++) cut[i] *= gain * Math.min(1, i / fade, (cut.length - 1 - i) / fade);
    const start = at / rate, end = (at + cut.length) / rate;
    const time = (t) => +Math.min(end, Math.max(start, start + t - from / rate)).toFixed(3);
    timings.push({ who, say, start: +start.toFixed(3), end: +end.toFixed(3), words: spokenWords(words).map((w) => ({ text: w.text, start: time(w.start), end: time(w.end) })) });
    parts.push([at, cut]);
    at += cut.length + Math.round(pause * rate);
  }
  const pcm = new Float32Array(at);
  for (const [i, p] of parts) pcm.set(p, i);
  return { pcm, timings, seconds: at / rate };
}

export function wav(pcm, rate = RATE) {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2);
  return b;
}

export function buildNarration(dir, v) {
  const lines = v.lines.map((l) => ({ ...l, pcm: decode(takeFile(dir, v, l, 'mp3')), words: JSON.parse(fs.readFileSync(takeFile(dir, v, l, 'json'), 'utf8')).words }));
  const { pcm, timings, seconds } = joinTakes(lines, v.lead);
  const file = path.join(dir, 'audio/narration.wav');
  fs.writeFileSync(file, wav(pcm));
  fs.writeFileSync(path.join(dir, 'audio/timings.json'), `${JSON.stringify({ seconds: +seconds.toFixed(3), lines: timings }, null, 1)}\n`);
  return { file, seconds, timings };
}
