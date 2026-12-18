import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createProject, loadProject, StudioError } from './core/project.mjs';
import { checkGpu, frameSet, renderScene, sceneFrames } from './blender/blender.mjs';
import { findBadFrames, framePath } from './core/frames.mjs';
import { assemble } from './ffmpeg/assemble.mjs';

const HELP = `Usage: node studio/cli.mjs <command>

  new <name>                     start a project from the template
  validate <project>             check project.yaml and storyboard.yaml
  gpu                            show the graphics hardware Blender can use
  stills <project> [--scene id]  one full-quality frame from the middle of each scene
  render <project> [--scene id] [--quality preview|final]
                                 render missing or damaged frames (default: preview)
  assemble <project> [--quality preview|final]
                                 join the frames into an MP4 and check it; final quality
                                 also makes a ProRes .mov master
`;

const pick = (plan, id) => {
  if (!id) return plan.scenes;
  const found = plan.scenes.filter((s) => s.id === id);
  if (!found.length) throw new StudioError(`There is no scene "${id}". Scenes: ${plan.scenes.map((s) => s.id).join(', ')}`);
  return found;
};

function nextVersion(dir, name, quality) {
  let v = 1;
  const base = () => path.join(dir, `${name}-${quality}-v${v}`);
  while (['.mp4', '.mov'].some((ext) => fs.existsSync(base() + ext))) v++;
  return base();
}

const commands = {
  new(target) { console.log(`Created ${createProject(target)}`); },
  validate(target) {
    const { plan } = loadProject(target);
    console.log(`Valid: ${plan.width}x${plan.height}, ${plan.fps} fps, ${(plan.totalFrames / plan.fps).toFixed(2)} s`);
    for (const s of plan.scenes) console.log(`  ${s.id}: ${+(s.frames / plan.fps).toFixed(3)} s, ${s.engine}, Blender frames ${s.firstFrame}-${s.lastFrame}${s.transition ? `, then ${s.transition.type}` : ''}`);
  },
  async gpu() {
    const g = await checkGpu();
    console.log(`Blender ${g.blender}\nEevee: ${g.eevee ?? `unknown (${g.eevee_error})`}\nCycles OptiX: ${g.optix.join(', ') || 'none'}`);
    if (!g.optix.length) throw new StudioError('No OptiX card: Cycles scenes cannot render on this computer.');
  },
  async stills(target, { scene }) {
    const project = loadProject(target);
    const files = [];
    for (const s of pick(project.plan, scene)) {
      const frame = sceneFrames(s)[s.headFrames + Math.floor(s.frames / 2)];
      const { dir } = await renderScene(project, s, 'final', [frame]);
      files.push(framePath(dir, frame));
    }
    console.log(files.join('\n'));
  },
  async render(target, { scene, quality }) {
    const project = loadProject(target);
    for (const s of pick(project.plan, scene)) await renderScene(project, s, quality);
  },
  assemble(target, { quality }) {
    const project = loadProject(target);
    const frames = {};
    let size;
    for (const s of project.plan.scenes) {
      const set = frameSet(project, s, quality);
      size = set.settings;
      const bad = findBadFrames(set.dir, sceneFrames(s), size.width, size.height);
      if (bad.length) throw new StudioError(`Scene "${s.id}" has ${bad.length} missing or damaged frame(s). Run: node studio/cli.mjs render ${target} --quality ${quality}`);
      frames[s.id] = set.dir;
    }
    const dir = path.join(project.dir, 'renders');
    const base = nextVersion(dir, project.name, quality);
    const out = `${base}.mp4`;
    const master = quality === 'final' ? `${base}.mov` : undefined;
    const report = assemble({ plan: project.plan, frames, width: size.width, height: size.height, out, master, workDir: dir });
    const commit = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: project.dir, encoding: 'utf8' }).stdout?.trim() || null;
    fs.writeFileSync(`${base}.json`, JSON.stringify({ ...report, commit, sceneFrames: frames }, null, 2));
    console.log(`${out}\n${report.frames} frames, ${report.width}x${report.height}`);
    if (master) console.log(`${master}\n${report.master.frames} frames, ${report.master.width}x${report.master.height}, ProRes master`);
    for (const w of new Set([...report.warnings, ...(report.master?.warnings ?? [])])) console.log(`  note: ${w}`);
    const problems = [...report.problems.map((p) => `MP4 ${p}`), ...(report.master?.problems ?? []).map((p) => `ProRes master ${p}`)];
    if (problems.length) throw new StudioError(`The video failed its checks:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  },
};

function readArgs() {
  try {
    return parseArgs({ allowPositionals: true, options: { scene: { type: 'string' }, quality: { type: 'string', default: 'preview' }, help: { type: 'boolean', short: 'h' } } });
  } catch (e) {
    throw new StudioError(`${e.message}\n\n${HELP}`);
  }
}

try {
  const { values, positionals: [command, target] } = readArgs();
  if (values.help || !command) console.log(HELP);
  else if (!Object.hasOwn(commands, command)) throw new StudioError(`Unknown command "${command}".\n\n${HELP}`);
  else if (!['preview', 'final'].includes(values.quality)) throw new StudioError('--quality must be preview or final.');
  else await commands[command](target, values);
} catch (e) {
  if (!(e instanceof StudioError)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
