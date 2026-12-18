import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, FIRST_FRAME } from '../studio/core/plan.mjs';

const project = () => ({ title: 'T', format: '9:16', fps: 30 });
const board = () => ({
  scenes: [
    { id: 'desert', duration: 4, transition: { type: 'smoothup', duration: 0.4 } },
    { id: 'map', duration: 3 },
    { id: 'facts', duration: 2, engine: 'cycles' },
  ],
  captions: [{ start: 0.5, end: 1.2, text: 'Nine days' }],
});
const errors = (p, b) => buildPlan(p, b).errors.join('\n');

test('a valid storyboard gives exact frame counts', () => {
  const { plan, errors } = buildPlan(project(), board());
  assert.deepEqual(errors, []);
  assert.deepEqual([plan.width, plan.height, plan.totalFrames], [1080, 1920, 270]);
  assert.deepEqual(plan.scenes.map((s) => [s.id, s.frames, s.headFrames, s.tailFrames]),
    [['desert', 120, 0, 6], ['map', 90, 6, 0], ['facts', 60, 0, 0]]);
  assert.equal(plan.scenes[1].firstFrame, FIRST_FRAME - 6);
  assert.equal(plan.scenes[1].lastFrame, FIRST_FRAME + 89);
  assert.equal(plan.scenes[2].engine, 'cycles');
  assert.equal(plan.scenes[0].engine, 'eevee');
});

test('every problem is reported at once, with its location', () => {
  const b = board();
  b.scenes[1].id = 'desert';
  b.scenes[2].duration = -1;
  b.scenes[0].transition.type = 'explode';
  const e = errors({ ...project(), format: '4:3' }, b);
  assert.match(e, /project\.yaml: format/);
  assert.match(e, /scenes\[1\]\.id "desert" is used twice/);
  assert.match(e, /scenes\[2\]\.duration/);
  assert.match(e, /scenes\[0\]\.transition\.type/);
});

for (const [name, change, want] of [
  ['misspelt keys', (b) => { b.scenes[0].durration = 3; }, /scenes\[0\]: unknown key "durration"/],
  ['ids that could escape the folder', (b) => { b.scenes[0].id = '../x'; }, /scenes\[0\]\.id/],
  ['a transition on the last scene', (b) => { b.scenes[2].transition = { type: 'fade', duration: 0.2 }; }, /last scene/],
  ['transitions longer than the scene', (b) => { b.scenes[1].duration = 0.1; }, /scenes\[1\].*transition/],
  ['durations that are not whole frames', (b) => { b.scenes[0].duration = 1.01; }, /whole number of frames/],
  ['overlapping captions', (b) => { b.captions.push({ start: 1, end: 2, text: 'x' }); }, /captions\[1\].*overlap/],
  ['captions past the end', (b) => { b.captions[0].end = 99; }, /captions\[0\].*end of the video/],
  ['an empty scene list', (b) => { b.scenes = []; }, /at least one scene/],
]) {
  test(`rejects ${name}`, () => {
    const b = board();
    change(b);
    assert.match(errors(project(), b), want);
  });
}

test('survives files that are empty or the wrong shape', () => {
  assert.ok(buildPlan(null, null).errors.length);
  assert.ok(buildPlan([], 'text').errors.length);
  assert.ok(buildPlan(project(), { scenes: [null] }).errors.length);
});
