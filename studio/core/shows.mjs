// Where everything lives:
//   projects/<show>/episodes/<001-episode>/            an episode that is one video
//   projects/<show>/episodes/<001-episode>/part-1/     an episode split into parts
// Whatever folder holds video.yaml is a "video": the thing the studio renders.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { buildPlan, ID } from './plan.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const PROJECTS = path.join(ROOT, 'projects');
const TEMPLATES = path.join(ROOT, 'studio/templates');
const PART = /^part-(\d+)$/;

// A problem the person running the command can fix: shown without a stack trace.
export class StudioError extends Error {}

// Copies item by item, because an episode is made from two templates in one folder.
function copy(template, dir) {
  const from = path.join(TEMPLATES, template);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(from)) fs.cpSync(path.join(from, f), path.join(dir, f), { recursive: true, errorOnExist: true, force: false });
}
const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const partsOf = (dir) => fs.readdirSync(dir).filter((f) => PART.test(f) && isDir(path.join(dir, f))).map((f) => Number(f.match(PART)[1])).sort((a, b) => a - b);

function checkName(name, what) {
  if (typeof name !== 'string' || !ID.test(name)) throw new StudioError(`The ${what} name must be lowercase letters, numbers and hyphens, such as "desert-water".`);
}

function showDir(show, root) {
  checkName(show, 'show');
  const dir = path.join(root, show);
  if (!isDir(dir)) throw new StudioError(`There is no show "${show}". Start it with: node studio/cli.mjs new-show ${show}`);
  return dir;
}

export function createShow(show, root = PROJECTS) {
  checkName(show, 'show');
  const dir = path.join(root, show);
  if (fs.existsSync(dir)) throw new StudioError(`${dir} already exists. Nothing was changed.`);
  copy('show', dir);
  return dir;
}

// Episodes are numbered in the order they are created: 001-first-idea, 002-next-idea.
export function createEpisode(show, name, root = PROJECTS) {
  const episodes = path.join(showDir(show, root), 'episodes');
  checkName(name, 'episode');
  const taken = fs.existsSync(episodes) ? fs.readdirSync(episodes) : [];
  const same = taken.find((f) => f.replace(/^\d+-/, '') === name);
  if (same) throw new StudioError(`${path.join(episodes, same)} already exists. Nothing was changed.`);
  const next = Math.max(0, ...taken.map((f) => Number(f.match(/^(\d+)-/)?.[1] ?? 0))) + 1;
  const dir = path.join(episodes, `${String(next).padStart(3, '0')}-${name}`);
  copy('episode', dir);
  copy('video', dir);
  return dir;
}

// Adds the next part. The first time, the episode's existing video becomes part-1.
export function createPart(show, episode, root = PROJECTS) {
  checkName(episode, 'episode');
  const dir = path.join(showDir(show, root), 'episodes', episode);
  if (!isDir(dir)) throw new StudioError(`There is no episode at ${dir}.`);
  if (fs.existsSync(path.join(dir, 'video.yaml'))) {
    const first = path.join(dir, 'part-1');
    if (fs.existsSync(first)) throw new StudioError(`${dir} has both video.yaml and part-1. Move one of them, then try again. Nothing was changed.`);
    const own = [...fs.readdirSync(path.join(TEMPLATES, 'video')), 'renders'].filter((f) => fs.existsSync(path.join(dir, f)));
    const moved = [];
    fs.mkdirSync(first);
    try {
      for (const f of own) {
        fs.renameSync(path.join(dir, f), path.join(first, f));
        moved.push(f);
      }
    } catch (e) {
      for (const f of moved) fs.renameSync(path.join(first, f), path.join(dir, f));
      fs.rmdirSync(first);
      throw new StudioError(`Could not move the episode into part-1 (${e.code}). Close anything using its files, such as Blender, and try again. Nothing was changed.`);
    }
  }
  const part = path.join(dir, `part-${Math.max(0, ...partsOf(dir)) + 1}`);
  copy('video', part);
  return part;
}

export function findVideo(arg, root = PROJECTS) {
  if (!arg) throw new StudioError('Name a video, such as "my-show/001-first-idea" or "my-show/001-first-idea/part-2".');
  const given = path.resolve(arg);
  if (fs.existsSync(path.join(given, 'video.yaml'))) return given;
  const bits = arg.split(/[\\/]/);
  const named = [2, 3].includes(bits.length) && bits.every((b) => ID.test(b));
  const dir = named ? path.join(root, bits[0], 'episodes', ...bits.slice(1)) : given;
  if (!isDir(dir)) throw new StudioError(`There is no video at ${dir}.`);
  if (!fs.existsSync(path.join(dir, 'video.yaml'))) {
    const parts = partsOf(dir);
    if (parts.length) throw new StudioError(`This episode has parts. Choose one: ${parts.map((n) => `${arg}/part-${n}`).join(', ')}`);
  }
  return dir;
}

function readYaml(dir, name) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) throw new StudioError(`${file} is missing.`);
  try {
    return parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new StudioError(`${name} is not valid YAML: ${e.message}`);
  }
}

export function loadVideo(arg, root = PROJECTS) {
  const dir = findVideo(arg, root);
  const { plan, errors } = buildPlan(readYaml(dir, 'video.yaml'), readYaml(dir, 'storyboard.yaml'));
  if (errors.length) throw new StudioError(`${errors.length} problem(s) to fix:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  if (plan.narration) {
    const file = path.resolve(dir, plan.narration);
    const rel = path.relative(dir, file);
    if (rel.startsWith('..') || path.isAbsolute(rel)) throw new StudioError('video.yaml: narration must be a file inside the video folder.');
    if (!fs.existsSync(file)) throw new StudioError(`video.yaml: narration file ${plan.narration} does not exist.`);
    plan.narration = file;
  }
  const base = path.basename(dir);
  return { dir, name: PART.test(base) ? `${path.basename(path.dirname(dir))}-${base}` : base, plan };
}
