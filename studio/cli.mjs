import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createEpisode, createPart, createShow, findVideo, loadVideo, ROOT, StudioError } from './core/shows.mjs';
import { checkGpu, frameSet, renderScene, sceneFrames } from './blender/blender.mjs';
import { findBadFrames, framePath } from './core/frames.mjs';
import { assemble } from './ffmpeg/assemble.mjs';
import { buildNarration, loadVoice, missingLines, pricePerCharacter, recordLines } from './voice/voice.mjs';

const HELP = `Usage: node studio/cli.mjs <command>

  new-show <show>                start a show in projects/
  new-episode <show>/<name>      add the next numbered episode to a show
  new-part <show>/<episode>      add a part; the first time, the existing video becomes part-1

  validate <video>               check video.yaml and storyboard.yaml
  voice <video> [--record]       list the lines in voice.yaml that need recording and their cost;
                                 --record pays for them through OpenRouter and joins the narration
  gpu                            show the graphics hardware Blender can use
  stills <video> [--scene id]    one full-quality frame from the middle of each scene
  render <video> [--scene id] [--quality preview|final]
                                 render missing or damaged frames (default: preview)
  assemble <video> [--quality preview|final]
                                 join the frames into an MP4 and check it; final quality
                                 also makes a ProRes .mov master

  <video> is <show>/<episode>, or <show>/<episode>/part-2 when the episode has parts.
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

const pair = (target) => {
  const bits = target?.split(/[\\/]/) ?? [];
  if (bits.length !== 2) throw new StudioError('Give the show and the episode, such as "my-show/first-idea".');
  return bits;
};

const commands = {
  'new-show'(target) { console.log(`Created ${createShow(target)}`); },
  'new-episode'(target) { console.log(`Created ${createEpisode(...pair(target))}`); },
  'new-part'(target) { console.log(`Created ${createPart(...pair(target))}`); },
  validate(target) {
    const { plan } = loadVideo(target);
    console.log(`Valid: ${plan.width}x${plan.height}, ${plan.fps} fps, ${(plan.totalFrames / plan.fps).toFixed(2)} s`);
    for (const s of plan.scenes) console.log(`  ${s.id}: ${+(s.frames / plan.fps).toFixed(3)} s, ${s.engine}, Blender frames ${s.firstFrame}-${s.lastFrame}${s.transition ? `, then ${s.transition.type}` : ''}`);
  },
  async voice(target, { record }) {
    const dir = findVideo(target);
    const v = loadVoice(dir);
    const todo = missingLines(dir, v);
    if (todo.length) {
      const characters = todo.reduce((n, l) => n + l.input.length, 0);
      const price = await pricePerCharacter(v.model);
      console.log(`${todo.length} of ${v.lines.length} line(s) to record, ${characters} characters, ${price === null ? 'cost unknown' : `about $${(characters * price).toFixed(2)}`}`);
      if (!record) return console.log('Nothing was recorded. Add --record to pay for these and join the narration.');
      const env = path.join(ROOT, '.env');
      if (fs.existsSync(env)) process.loadEnvFile(env);
      await recordLines(dir, v, todo, process.env.OPENROUTER_API_KEY);
    }
    const { file, seconds } = buildNarration(dir, v);
    console.log(`${file}\n${v.lines.length} lines, ${seconds.toFixed(1)} s`);
  },
  async gpu() {
    const g = await checkGpu();
    console.log(`Blender ${g.blender}\nEevee: ${g.eevee ?? `unknown (${g.eevee_error})`}\nCycles OptiX: ${g.optix.join(', ') || 'none'}`);
    if (!g.optix.length) throw new StudioError('No OptiX card: Cycles scenes cannot render on this computer.');
  },
  async stills(target, { scene }) {
    const video = loadVideo(target);
    const files = [];
    for (const s of pick(video.plan, scene)) {
      const frame = sceneFrames(s)[s.headFrames + Math.floor(s.frames / 2)];
      const { dir } = await renderScene(video, s, 'final', [frame]);
      files.push(framePath(dir, frame));
    }
    console.log(files.join('\n'));
  },
  async render(target, { scene, quality }) {
    const video = loadVideo(target);
    for (const s of pick(video.plan, scene)) await renderScene(video, s, quality);
  },
  assemble(target, { quality }) {
    const video = loadVideo(target);
    const frames = {};
    let size;
    for (const s of video.plan.scenes) {
      const set = frameSet(video, s, quality);
      size = set.settings;
      const bad = findBadFrames(set.dir, sceneFrames(s), size.width, size.height);
      if (bad.length) throw new StudioError(`Scene "${s.id}" has ${bad.length} missing or damaged frame(s). Run: node studio/cli.mjs render ${target} --quality ${quality}`);
      frames[s.id] = set.dir;
    }
    const dir = path.join(video.dir, 'renders');
    const base = nextVersion(dir, video.name, quality);
    const out = `${base}.mp4`;
    const master = quality === 'final' ? `${base}.mov` : undefined;
    const report = assemble({ plan: video.plan, frames, width: size.width, height: size.height, out, master, workDir: dir });
    const commit = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: video.dir, encoding: 'utf8' }).stdout?.trim() || null;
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
    return parseArgs({ allowPositionals: true, options: { scene: { type: 'string' }, record: { type: 'boolean', default: false }, quality: { type: 'string', default: 'preview' }, help: { type: 'boolean', short: 'h' } } });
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
