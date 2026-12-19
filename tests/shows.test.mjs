import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createEpisode, createPart, createShow, loadVideo } from '../studio/core/shows.mjs';

const cli = path.resolve(import.meta.dirname, '../studio/cli.mjs');
const tmp = (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};
const show = (t) => { const root = tmp(t); createShow('s', root); return root; };
const has = (dir, ...files) => files.every((f) => fs.existsSync(path.join(dir, f)));

test('a new show and its first episode have everything in place', (t) => {
  const root = show(t);
  assert.ok(has(path.join(root, 's'), 'show.md', 'references', 'assets', 'episodes'));
  const dir = createEpisode('s', 'first-idea', root);
  assert.equal(dir, path.join(root, 's', 'episodes', '001-first-idea'));
  assert.ok(has(dir, 'brief.md', 'script.md', 'storyboard.yaml', 'video.yaml', 'references', 'assets', 'audio', 'scenes'));
  assert.equal(has(dir, 'part-1'), false, 'parts are optional');
  const video = loadVideo('s/001-first-idea', root);
  assert.equal(video.name, '001-first-idea');
  assert.ok(video.plan.scenes.length > 0);
});
test('episodes are numbered after the highest one', (t) => {
  const root = show(t);
  createEpisode('s', 'a', root);
  fs.mkdirSync(path.join(root, 's', 'episodes', '009-b'));
  assert.equal(path.basename(createEpisode('s', 'c', root)), '010-c');
});
test('splitting an episode keeps its work as part-1 and its shared files in place', (t) => {
  const root = show(t);
  const dir = createEpisode('s', 'a', root);
  fs.writeFileSync(path.join(dir, 'scenes', 'opening.blend'), 'master');
  fs.mkdirSync(path.join(dir, 'renders'));
  assert.equal(path.basename(createPart('s', '001-a', root)), 'part-2');
  assert.equal(fs.readFileSync(path.join(dir, 'part-1', 'scenes', 'opening.blend'), 'utf8'), 'master');
  assert.ok(has(dir, 'brief.md', 'references', 'assets', 'part-1/renders', 'part-2/video.yaml'));
  assert.equal(has(dir, 'video.yaml') || has(dir, 'scenes'), false);
  assert.equal(path.basename(createPart('s', '001-a', root)), 'part-3');
  assert.equal(loadVideo('s/001-a/part-2', root).name, '001-a-part-2');
  assert.throws(() => loadVideo('s/001-a', root), /has parts.*part-1.*part-3/);
});
test('a split that cannot finish puts everything back', (t) => {
  const root = show(t);
  const dir = createEpisode('s', 'a', root);
  const real = fs.renameSync;
  t.mock.method(fs, 'renameSync', (a, b) => {
    if (path.basename(a) === 'storyboard.yaml' && path.dirname(a) === dir) throw Object.assign(new Error('busy'), { code: 'EBUSY' });
    return real(a, b);
  });
  assert.throws(() => createPart('s', '001-a', root), /EBUSY.*Nothing was changed/);
  assert.equal(has(dir, 'part-1'), false);
  assert.ok(loadVideo('s/001-a', root));
});
test('never overwrites, and refuses unsafe names', (t) => {
  const root = show(t);
  createEpisode('s', 'a', root);
  assert.throws(() => createShow('s', root), /already exists/);
  assert.throws(() => createEpisode('s', 'a', root), /already exists/);
  assert.throws(() => createEpisode('nope', 'a', root), /no show/);
  for (const bad of ['../x', '_template', 'My Show', '', undefined]) {
    assert.throws(() => createShow(bad, root), /name/);
    assert.throws(() => createEpisode('s', bad, root), /name/);
    assert.throws(() => createPart('s', bad, root), /name/);
  }
});
test('broken YAML names the file and line', (t) => {
  const dir = createEpisode('s', 'v', show(t));
  fs.writeFileSync(path.join(dir, 'storyboard.yaml'), 'scenes:\n  - id: [a\n');
  assert.throws(() => loadVideo(dir), /storyboard\.yaml.*line/s);
});
test('narration outside the video folder is rejected', (t) => {
  const dir = createEpisode('s', 'v', show(t));
  fs.appendFileSync(path.join(dir, 'video.yaml'), '\nnarration: ../../secret.wav\n');
  assert.throws(() => loadVideo(dir), /narration.*inside the video/);
});
test('the command line prints a plain message and exits 1 for a bad storyboard', (t) => {
  const dir = createEpisode('s', 'v', show(t));
  fs.writeFileSync(path.join(dir, 'storyboard.yaml'), 'scenes:\n  - id: a\n    duration: none\n');
  const r = spawnSync(process.execPath, [cli, 'validate', dir], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /scenes\[0\]\.duration/);
  assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/);
});
