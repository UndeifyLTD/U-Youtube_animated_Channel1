import test from 'node:test';
import assert from 'node:assert/strict';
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
  assert.equal(checkVoice(null).errors.length, 3);
});
test('a take is reused until its words, voice or take number change', () => {
  const v = checkVoice(doc).voice, l = v.lines[0];
  assert.equal(takeKey(v, l), takeKey(v, { ...l, pause: 5 }));
  for (const [a, b] of [[v, { ...l, input: 'No.' }], [{ ...v, voice: 'brian' }, l], [v, { ...l, take: 2 }]]) assert.notEqual(takeKey(v, l), takeKey(a, b));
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
test('only missing lines are recorded, and one failure keeps the others', async (t) => {
  const dir = tmp(t), v = checkVoice(doc).voice;
  const send = async (_, o) => (JSON.parse(o.body).input === 'Oh.' ? new Response('busy', { status: 429 }) : reply());
  await assert.rejects(recordLines(dir, v, missingLines(dir, v), 'secret-key', send), (e) => /Oh\..*429/s.test(e.message) && !e.message.includes('secret-key'));
  assert.deepEqual(missingLines(dir, v).map((l) => l.say), ['Oh.']);
  await recordLines(dir, v, missingLines(dir, v), 'secret-key', async () => reply());
  assert.equal(missingLines(dir, v).length, 0);
  await assert.rejects(recordLines(dir, v, v.lines, undefined, send), /OPENROUTER_API_KEY/);
});
