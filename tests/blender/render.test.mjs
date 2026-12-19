// Runs real Blender on tiny scenes: npm run test:blender
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createEpisode, createShow, loadVideo } from '../../studio/core/shows.mjs';
import { findBlender, frameSet, renderScene, sceneFrames } from '../../studio/blender/blender.mjs';
import { findBadFrames, framePath } from '../../studio/core/frames.mjs';

const cli = path.resolve(import.meta.dirname, '../../studio/cli.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-blender-'));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const quiet = () => {};

createShow('show', root);
const dir = createEpisode('show', 'tiny', root);
fs.writeFileSync(path.join(dir, 'storyboard.yaml'), `
scenes:
  - { id: one, duration: 0.5, transition: { type: fade, duration: 0.2 } }
  - { id: two, duration: 0.2, engine: cycles }
`);
const bad = createEpisode('show', 'bad', root);
fs.writeFileSync(path.join(bad, 'storyboard.yaml'), 'scenes:\n  - { id: slow, duration: 0.2 }\n  - { id: blind, duration: 0.2 }\n  - { id: absent, duration: 0.2 }\n');

// A cube turning in front of the default camera. The trap script must never run.
// One Blender start writes every test scene.
const trap = path.join(root, 'autoexec-ran.txt').replaceAll('\\', '/');
const make = path.join(root, 'make.py');
fs.writeFileSync(make, `
import bpy, sys
good, copy, slow, blind = sys.argv[sys.argv.index("--") + 1:]
s = bpy.context.scene
s.render.fps = 30
cube = bpy.data.objects["Cube"]
cube.keyframe_insert("rotation_euler", frame=990)
cube.rotation_euler[2] = 3
cube.keyframe_insert("rotation_euler", frame=1060)
t = bpy.data.texts.new("trap.py")
t.write("open('${trap}', 'w').write('ran')")
t.use_module = True
save = lambda f: bpy.ops.wm.save_as_mainfile(filepath=f, copy=True)
save(good)
save(copy)
s.render.fps = 24
save(slow)
s.render.fps = 30
s.camera = None
save(blind)
`);
const scenes = [[dir, 'one'], [dir, 'two'], [bad, 'slow'], [bad, 'blind']].map(([d, id]) => path.join(d, 'scenes', `${id}.blend`));
const made = spawnSync(findBlender(), ['--factory-startup', '-b', '-P', make, '--', ...scenes], { encoding: 'utf8' });
for (const f of scenes) assert.ok(fs.existsSync(f), made.stdout + made.stderr);

const video = loadVideo(dir);
const [one, two] = video.plan.scenes;

test('an interrupted render resumes, and a damaged frame is replaced', async () => {
  const set = frameSet(video, one, 'preview');
  const { width, height } = set.settings;
  const all = sceneFrames(one);
  const bad = () => findBadFrames(set.dir, all, width, height).map((b) => b.frame);

  // Kill the studio and its Blender once a few frames exist.
  const child = spawn(process.execPath, [cli, 'render', dir, '--scene', 'one'], { stdio: 'ignore' });
  const closed = new Promise((ok) => child.on('close', ok));
  while (child.exitCode === null && !fs.existsSync(framePath(set.dir, all[3]))) await new Promise((r) => setTimeout(r, 20));
  spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f']);
  await closed;
  const left = bad();
  assert.ok(left.length > 0 && left.length < all.length, `interrupted part-way: ${left.length} of ${all.length} left`);

  const kept = framePath(set.dir, all[0]);
  const before = fs.statSync(kept).mtimeMs;
  const resumed = await renderScene(video, one, 'preview', undefined, quiet);
  assert.deepEqual(resumed.rendered, left);
  assert.equal(fs.statSync(kept).mtimeMs, before, 'finished frames are not rendered again');
  assert.deepEqual(bad(), []);

  const victim = framePath(set.dir, all[5]);
  const bytes = fs.readFileSync(victim);
  bytes[Math.floor(bytes.length / 2)] ^= 0xff;
  fs.writeFileSync(victim, bytes);
  assert.deepEqual((await renderScene(video, one, 'preview', undefined, quiet)).rendered, [all[5]]);
  assert.deepEqual(bad(), []);
  assert.equal(fs.existsSync(trap), false, 'scripts inside the .blend must not run');
});

test('cycles renders on the graphics card and the video assembles to plan', async () => {
  await renderScene(video, two, 'preview', undefined, quiet);
  const r = spawnSync(process.execPath, [cli, 'assemble', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /001-tiny-preview-v1\.mp4\r?\n21 frames, 540x960/);
});

test('scene mistakes stop the render with a clear reason', async () => {
  const p = loadVideo(bad);
  await assert.rejects(renderScene(p, p.plan.scenes[0], 'preview', undefined, quiet), /24 fps but the video is 30/);
  await assert.rejects(renderScene(p, p.plan.scenes[1], 'preview', undefined, quiet), /no active camera/);
  await assert.rejects(renderScene(p, p.plan.scenes[2], 'preview', undefined, quiet), /no file yet/);
});
