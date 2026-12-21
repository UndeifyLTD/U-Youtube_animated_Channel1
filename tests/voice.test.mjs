import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkVoice, joinTakes, missingLines, recordLines, speechRange, spokenWords, takeKey, wav } from '../studio/voice/voice.mjs';

const doc = { model: 'm/x', voice: 'will', tone: '[deadpan]', pause: 1, lines: [{ who: 'her', say: 'In my dream.' }, { who: 'you', say: 'Oh.', pause: 2, tone: '' }] };
const rate = 1000;
// 0.5 s of silence, 1 s of tone, 0.5 s of silence
const take = () => Float32Array.from({ length: 2000 }, (_, i) => (i >= 500 && i < 1500 ? 0.3 * Math.sin(i) : 0));
const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const reply = () => Response.json({ audio: Buffer.from('mp3').toString('base64'), words: [{ text: 'Hi', start: 0, end: 1 }] });

test('a line uses the show tone and pause unless it sets its own', () => {
  const { voice, errors } = checkVoice(doc);
  assert.deepEqual(errors, []);
  assert.deepEqual(voice.lines.map((l) => [l.input, l.pause]), [['[deadpan] In my dream.', 1], ['Oh.', 2]]);
});
test('every mistake in voice.yaml is listed at once', () => {
  const { errors } = checkVoice({ voice: 'will', lines: [{ who: 'her' }, { who: 'you', say: 'Hi', pause: -1, speed: 2 }] });
  assert.equal(errors.length, 4);
  assert.equal(checkVoice(null).errors.length, 2);
});
test('a take is reused until its words, voice or take number change', () => {
  const v = checkVoice(doc).voice, l = v.lines[0];
  assert.equal(takeKey(v, l), takeKey(v, { ...l, pause: 5 }));
  for (const [a, b] of [[v, { ...l, input: 'No.' }], [v, { ...l, voice: 'brian' }], [v, { ...l, take: 2 }]]) assert.notEqual(takeKey(v, l), takeKey(a, b));
});
test('each speaker gets their own voice, and the default covers the rest', () => {
  const { voice, errors } = checkVoice({ model: 'm/x', voice: 'bill', voices: { him: 'will' }, lines: [{ who: 'him', say: 'Hi' }, { who: 'santa', say: 'Ho' }] });
  assert.deepEqual(errors, []);
  assert.deepEqual(voice.lines.map((l) => l.voice), ['will', 'bill']);
});
test('a line with no voice is reported with every other mistake', () => {
  const { errors } = checkVoice({ model: 'm/x', voices: { him: 'will' }, lines: [{ who: 'her', say: 'A' }, { who: 'santa', say: 'B', pause: -1 }, { who: 'him', say: 'C' }] });
  assert.equal(errors.length, 3);
  assert.equal(errors.filter((e) => /"her"/.test(e)).length, 1);
  assert.equal(errors.filter((e) => /"santa"/.test(e)).length, 1);
  assert.equal(errors.filter((e) => /pause/.test(e)).length, 1);
});
test('level must be a number from -20 to 10', () => {
  const run = (level) => checkVoice({ model: 'm/x', voice: 'will', lines: [{ who: 'him', say: 'Hi', level }] });
  for (const bad of ['loud', -21, 11]) {
    const { errors } = run(bad);
    assert.equal(errors.length, 1, `level ${bad}`);
    assert.match(errors[0], /-20 to 10/);
  }
  for (const ok of [0, -9, 10, -20]) assert.deepEqual(run(ok).errors, [], `level ${ok}`);
  assert.equal(run(undefined).voice.lines[0].level, 0);
  assert.equal(run(-9).voice.lines[0].level, -9);
});
test('episode 001 keeps its take keys', () => {
  const { voice: v, errors } = checkVoice({ model: 'm/x', voice: 'will', tone: '[deadpan]', lines: [{ who: 'her', say: 'In my dream.' }] });
  assert.deepEqual(errors, []);
  const before = crypto.createHash('sha256').update(JSON.stringify(['m/x', 'will', '[deadpan] In my dream.', 1])).digest('hex').slice(0, 16);
  assert.equal(takeKey(v, v.lines[0]), before);
});
test('a take is reused when only its level changes, and re-recorded when its voice changes', () => {
  const v = checkVoice(doc).voice, l = v.lines[0];
  assert.equal(takeKey(v, l), takeKey(v, { ...l, level: -9 }));
  assert.notEqual(takeKey(v, l), takeKey(v, { ...l, voice: 'liam' }));
});
test('delivery tags are not counted as spoken words', () => {
  const w = (s) => s.split(' ').map((text) => ({ text }));
  assert.deepEqual(spokenWords(w("[very dry] It's three - [sighs] fine.")).map((x) => x.text), ["It's", 'three', 'fine.']);
});
test('takes are trimmed, spaced by their pauses, and word times follow the trim', () => {
  const line = { who: 'her', say: 'Hi', words: [{ text: 'Hi', start: 0.5, end: 1.5 }] };
  const { timings, seconds, pcm } = joinTakes([{ ...line, pause: 1, pcm: take() }, { ...line, pause: 0.5, pcm: take() }], 0.2, rate);
  assert.deepEqual(speechRange(take(), rate), [470, 1580]);
  assert.equal(timings[0].start, 0.2);
  assert.equal(timings[0].words[0].start, 0.23);
  assert.equal(timings[0].words[0].end, 1.23);
  assert.equal(timings[1].start, 2.31);
  assert.ok(Math.abs(seconds - 3.92) < 0.002);
  assert.ok(pcm.slice(1320, 2300).every((x) => x === 0), 'the pause is silent');
  assert.throws(() => speechRange(new Float32Array(1000), rate), /silent/);
  assert.equal(wav(pcm, rate).length, 44 + pcm.length * 2);
});
test('level moves a line up or down from the standard speech level', () => {
  const rmsDb = (x) => 20 * Math.log10(Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length));
  const peakDb = (x) => 20 * Math.log10(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  const one = (level, pcm = take()) => joinTakes([{ who: 'him', say: 'Hi', level, pause: 0, pcm, words: [{ text: 'Hi', start: 0.5, end: 1.5 }] }], 0, rate).pcm;
  assert.ok(Math.abs(rmsDb(one(0)) - -21) < 0.5, 'level 0 is the standard -21 dBFS');
  assert.ok(Math.abs(rmsDb(one(-6)) - -27) < 0.5, 'level -6 is six decibels quieter');
  assert.ok(Math.abs(rmsDb(one(4)) - -17) < 0.5, 'level 4 is four decibels louder');
  const spiky = take();
  for (let i = 500; i < 1500; i++) spiky[i] *= 0.1;
  spiky[1000] = 0.9;
  assert.ok(peakDb(one(10, spiky)) <= -1.5 + 1e-6, 'a loud line never passes the -1.5 dB ceiling');
});
test('a very quiet take is still found', () => {
  const quiet = Float32Array.from({ length: 2000 }, (_, i) => (i >= 500 && i < 1500 ? 0.02 * Math.sin(i) : 0));
  assert.deepEqual(speechRange(quiet, rate), [470, 1580]);
});
test('each request uses the line\'s own voice', async (t) => {
  const dir = tmp(t);
  const { voice: v } = checkVoice({ model: 'm/x', voice: 'bill', voices: { him: 'will' }, lines: [{ who: 'him', say: 'Hi' }, { who: 'santa', say: 'Ho' }] });
  const sent = {};
  await recordLines(dir, v, v.lines, 'secret-key', async (_, o) => { const b = JSON.parse(o.body); sent[b.input] = b.voice; return reply(); });
  assert.deepEqual(sent, { Hi: 'will', Ho: 'bill' });
});
test('only missing lines are recorded, and one failure keeps the others', async (t) => {
  const dir = tmp(t), v = checkVoice(doc).voice;
  const send = async (_, o) => (JSON.parse(o.body).input === 'Oh.' ? new Response('busy', { status: 429 }) : reply());
  await assert.rejects(recordLines(dir, v, missingLines(dir, v), 'secret-key', send), (e) => /Oh\..*429/s.test(e.message) && !e.message.includes('secret-key'));
  assert.deepEqual(missingLines(dir, v).map((l) => l.say), ['Oh.']);
  await recordLines(dir, v, missingLines(dir, v), 'secret-key', async () => reply());
  assert.equal(missingLines(dir, v).length, 0);
  await assert.rejects(recordLines(dir, v, v.lines, undefined, send), /OPENROUTER_API_KEY/);
});
