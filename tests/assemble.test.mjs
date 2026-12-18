import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildPlan } from '../studio/core/plan.mjs';
import { assemble, captionsAss } from '../studio/ffmpeg/assemble.mjs';
import { framePath } from '../studio/core/frames.mjs';
import { makePng } from './helpers.mjs';

const board = {
  scenes: [
    { id: 'a', duration: 0.5, transition: { type: 'fade', duration: 0.2 } },
    { id: 'b', duration: 0.5 },
    { id: 'c', duration: 0.5 },
  ],
  captions: [{ start: 0.1, end: 0.4, text: 'Hello {\\b1} there' }],
};

test('captions cannot inject subtitle commands', () => {
  const { plan } = buildPlan({ title: 'T', format: '9:16', fps: 30 }, board);
  const ass = captionsAss(plan);
  assert.match(ass, /0:00:00\.10,0:00:00\.40/);
  assert.doesNotMatch(ass.split('[Events]')[1], /\{|\\b1/);
});

test('joins scenes with a blended transition at the exact planned length', (t) => {
  const { plan } = buildPlan({ title: 'T', format: '9:16', fps: 30 }, board);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio test ')); // space on purpose
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const w = 54, h = 96;
  const frames = {};
  plan.scenes.forEach((s, i) => {
    frames[s.id] = path.join(dir, s.id);
    fs.mkdirSync(frames[s.id]);
    const png = makePng(w, h, [[220, 30, 30], [30, 220, 30], [30, 30, 220]][i]);
    for (let f = s.firstFrame; f <= s.lastFrame; f++) fs.writeFileSync(framePath(frames[s.id], f), png);
  });
  const out = path.join(dir, 'v.mp4');
  const report = assemble({ plan, frames, width: w, height: h, out, workDir: dir });
  assert.equal(report.frames, 45);
  assert.equal(report.width, w);
  assert.deepEqual(report.problems, []);

  // The same video with narration shorter than the picture: full length, at -14 LUFS.
  plan.narration = path.join(dir, 'voice.wav');
  execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=1.2', '-af', 'volume=-20dB', plan.narration]);
  const spoken = assemble({ plan, frames, width: w, height: h, out: path.join(dir, 'n.mp4'), workDir: dir });
  assert.deepEqual(spoken.problems, []);
  assert.equal(spoken.audio, true);
  assert.ok(Math.abs(spoken.lufs + 14) <= 1, `${spoken.lufs} LUFS`);

  // A scene whose frames go missing must not pass quietly.
  fs.rmSync(framePath(frames.c, plan.scenes[2].lastFrame));
  assert.match(assemble({ plan: { ...plan, narration: null }, frames, width: w, height: h, out: path.join(dir, 'm.mp4'), workDir: dir }).problems.join(), /44 frames, planned 45/);
});

test('a final video also gets a 10-bit ProRes master, and both keep the rendered colours', (t) => {
  const { plan } = buildPlan({ title: 'T', format: '9:16', fps: 30 }, { scenes: [{ id: 'a', duration: 0.5 }] });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio master '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const colour = [118, 151, 183]; // the desert sky, where rounding errors show as bands
  const [w, h] = [54, 96];
  const frames = { a: path.join(dir, 'a') };
  fs.mkdirSync(frames.a);
  for (let f = plan.scenes[0].firstFrame; f <= plan.scenes[0].lastFrame; f++) fs.writeFileSync(framePath(frames.a, f), makePng(w, h, colour));
  plan.narration = path.join(dir, 'voice.wav');
  execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=0.5', '-af', 'volume=-20dB', plan.narration]);

  const out = path.join(dir, 'v.mp4');
  const master = path.join(dir, 'v.mov');
  const report = assemble({ plan, frames, width: w, height: h, out, master, workDir: dir });
  assert.deepEqual(report.problems, []);
  assert.deepEqual(report.master.problems, []);
  assert.equal(report.master.frames, 15);
  assert.equal(report.master.audio, true);
  assert.equal(report.master.codec, 'prores');
  assert.equal(report.master.pixelFormat, 'yuv422p10le');
  assert.equal(report.codec, 'h264');

  for (const file of [out, master]) {
    const tags = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=color_space,color_transfer,color_primaries', '-of', 'json', file])).streams[0];
    assert.deepEqual(tags, { color_space: 'bt709', color_transfer: 'bt709', color_primaries: 'bt709' }, file);
    const rgb = execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', file, '-frames:v', '1',
      '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int,format=rgb24,crop=1:1:20:40', '-f', 'rawvideo', '-']);
    colour.forEach((c, i) => assert.ok(Math.abs(rgb[i] - c) <= 1, `${path.basename(file)} shows ${[...rgb]}, rendered ${colour}`));
  }
});
