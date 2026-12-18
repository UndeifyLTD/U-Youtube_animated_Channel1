// Runs Blender without a window. Scenes are built live through MCP; this only renders them.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { StudioError } from '../core/project.mjs';
import { findBadFrames } from '../core/frames.mjs';

const HERE = import.meta.dirname;
const QUALITY = JSON.parse(fs.readFileSync(path.join(HERE, '../presets/quality.json'), 'utf8'));
const LOCK = path.join(os.tmpdir(), 'undeify-studio-render.lock');

export function findBlender() {
  if (process.env.BLENDER) {
    if (!fs.existsSync(process.env.BLENDER)) throw new StudioError(`BLENDER points to ${process.env.BLENDER}, which does not exist.`);
    return process.env.BLENDER;
  }
  const base = 'C:/Program Files/Blender Foundation';
  const found = (fs.existsSync(base) ? fs.readdirSync(base) : [])
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    .map((d) => path.join(base, d, 'blender.exe')).find((p) => fs.existsSync(p));
  if (!found) throw new StudioError('Blender was not found. Set the BLENDER environment variable to the full path of the program.');
  return found;
}

function run(args, logFile, onLine) {
  return new Promise((resolve, reject) => {
    const child = spawn(findBlender(), ['--factory-startup', '--disable-autoexec', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    child.on('error', reject);
    try { os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
    const log = fs.createWriteStream(logFile);
    let rest = '', error = null;
    child.stderr.on('data', (d) => log.write(d));
    child.stdout.on('data', (d) => {
      log.write(d);
      const lines = (rest + d).split(/\r?\n/);
      rest = lines.pop();
      for (const l of lines) {
        if (l.startsWith('STUDIO_ERROR ')) error = l.slice(13);
        onLine(l);
      }
    });
    child.on('close', (code) => log.end(() => resolve({ code, error })));
  });
}

// The card has 6 GB of memory, so only one studio render runs at a time.
function takeLock() {
  for (let i = 0; i < 2; i++) {
    try {
      fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' });
      return () => fs.rmSync(LOCK, { force: true });
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const pid = Number(fs.readFileSync(LOCK, 'utf8'));
      let alive = false;
      try { alive = pid > 0 && process.kill(pid, 0); } catch (err) { alive = err.code === 'EPERM'; }
      if (alive) throw new StudioError(`Another studio render is running (process ${pid}). Wait for it to finish.`);
      fs.rmSync(LOCK, { force: true });
    }
  }
  throw new StudioError('Could not start: another render took its place.');
}

export async function checkGpu() {
  let result = null;
  const log = path.join(os.tmpdir(), `studio-gpu-${process.pid}.log`);
  await run(['-b', '-P', path.join(HERE, 'gpu_check.py')], log, (l) => { if (l.startsWith('STUDIO_GPU ')) result = JSON.parse(l.slice(11)); });
  if (!result) throw new StudioError(`Blender did not report its graphics hardware. See ${log}`);
  fs.rmSync(log, { force: true });
  return result;
}

// Frames live in a folder named after everything that affects them. Change the .blend or the
// settings and a new folder is used; run the same render again and it resumes.
export function frameSet(project, scene, quality) {
  const blend = path.join(project.dir, 'scenes', `${scene.id}.blend`);
  if (!fs.existsSync(blend)) throw new StudioError(`Scene "${scene.id}" has no file yet. Build it in Blender and save it as ${blend}`);
  const bytes = fs.readFileSync(blend);
  if (bytes.toString('latin1', 0, 40).startsWith('version https://git-lfs')) throw new StudioError(`${blend} is only a Git LFS placeholder. Run "git lfs pull".`);
  const q = QUALITY[quality];
  const settings = {
    width: Math.round(project.plan.width * q.percent / 100),
    height: Math.round(project.plan.height * q.percent / 100),
    fps: project.plan.fps,
    engine: scene.engine,
    samples: q[scene.engine],
  };
  const hash = crypto.createHash('sha256').update(bytes).update(JSON.stringify(settings))
    .update(fs.readFileSync(path.join(HERE, 'render.py'))).digest('hex').slice(0, 12);
  return { blend, settings, dir: path.join(project.dir, 'renders', quality, scene.id, hash) };
}

export const sceneFrames = (s) => Array.from({ length: s.lastFrame - s.firstFrame + 1 }, (_, i) => s.firstFrame + i);

export async function renderScene(project, scene, quality, frames = sceneFrames(scene), say = console.log) {
  const set = frameSet(project, scene, quality);
  const { width, height } = set.settings;
  fs.mkdirSync(set.dir, { recursive: true });
  const release = takeLock();
  try {
    const todo = findBadFrames(set.dir, frames, width, height);
    const damaged = todo.filter((b) => b.why !== 'missing');
    if (damaged.length) say(`${scene.id}: replacing ${damaged.map((b) => `${b.frame} (${b.why})`).join(', ')}`);
    say(`${scene.id}: ${frames.length - todo.length} of ${frames.length} frames already done`);
    const rendered = todo.map((b) => b.frame);
    if (!rendered.length) return { ...set, rendered };

    const job = path.join(set.dir, 'job.json');
    const log = path.join(set.dir, 'blender.log');
    fs.writeFileSync(job, JSON.stringify({ ...set.settings, dir: set.dir, frames: rendered }));
    const t0 = Date.now();
    let n = 0;
    const { code, error } = await run(['-b', set.blend, '-P', path.join(HERE, 'render.py'), '--', job], log, (l) => {
      if (l.startsWith('STUDIO_FRAME ') && (++n % 10 === 0 || n === rendered.length)) say(`${scene.id}: ${n}/${rendered.length}, ${((Date.now() - t0) / 1000 / n).toFixed(2)} s per frame`);
    });
    if (error) throw new StudioError(`${scene.id}: ${error}`);
    const left = findBadFrames(set.dir, frames, width, height).length;
    if (code !== 0 || left) throw new StudioError(`${scene.id}: Blender stopped early (exit code ${code}), with ${left} frame(s) still to do. Run the same command to resume. Log: ${log}`);
    return { ...set, rendered };
  } finally {
    release();
  }
}
