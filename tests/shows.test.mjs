import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createProject, loadProject } from '../studio/core/project.mjs';

const cli = path.resolve(import.meta.dirname, '../studio/cli.mjs');
const tmp = (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};

test('a new project from the template is valid', (t) => {
  const dir = createProject('my-video', tmp(t));
  assert.equal(loadProject(dir).plan.scenes.length > 0, true);
});
test('never overwrites a project, and refuses unsafe names', (t) => {
  const root = tmp(t);
  createProject('my-video', root);
  assert.throws(() => createProject('my-video', root), /already exists/);
  for (const bad of ['../x', '_template', 'My Video', '', undefined]) assert.throws(() => createProject(bad, root), /name/);
});
test('broken YAML names the file and line', (t) => {
  const dir = createProject('v', tmp(t));
  fs.writeFileSync(path.join(dir, 'storyboard.yaml'), 'scenes:\n  - id: [a\n');
  assert.throws(() => loadProject(dir), /storyboard\.yaml.*line/s);
});
test('narration outside the project is rejected', (t) => {
  const dir = createProject('v', tmp(t));
  fs.appendFileSync(path.join(dir, 'project.yaml'), '\nnarration: ../../secret.wav\n');
  assert.throws(() => loadProject(dir), /narration.*inside the project/);
});
test('the command line prints a plain message and exits 1 for a bad storyboard', (t) => {
  const dir = createProject('v', tmp(t));
  fs.writeFileSync(path.join(dir, 'storyboard.yaml'), 'scenes:\n  - id: a\n    duration: none\n');
  const r = spawnSync(process.execPath, [cli, 'validate', dir], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /scenes\[0\]\.duration/);
  assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/);
});
