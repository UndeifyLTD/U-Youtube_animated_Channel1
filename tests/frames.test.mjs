import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkPng, findBadFrames } from '../studio/core/frames.mjs';
import { makePng } from './helpers.mjs';

const tmp = (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};

test('accepts a complete PNG of the right size', () => {
  assert.equal(checkPng(makePng(8, 6), 8, 6), null);
});
test('rejects wrong size, truncation, flipped bytes, empty files and non-PNGs', () => {
  const good = makePng(8, 6);
  assert.match(checkPng(good, 9, 6), /8x6/);
  assert.match(checkPng(good.subarray(0, good.length - 14), 8, 6), /incomplete/);
  const flipped = Buffer.from(good);
  flipped[45] ^= 0xff;
  assert.match(checkPng(flipped, 8, 6), /damaged/);
  assert.match(checkPng(Buffer.alloc(0), 8, 6), /not a PNG/);
  assert.match(checkPng(Buffer.from('hello there, not an image'), 8, 6), /not a PNG/);
});
test('lists only missing and damaged frames, so a render can resume', (t) => {
  const dir = tmp(t);
  for (const f of [1001, 1002, 1004]) fs.writeFileSync(path.join(dir, `f_${f}.png`), makePng(8, 6));
  fs.writeFileSync(path.join(dir, 'f_1002.png'), makePng(8, 6).subarray(0, 40));
  assert.deepEqual(findBadFrames(dir, [1001, 1002, 1003, 1004], 8, 6).map((b) => b.frame), [1002, 1003]);
});
