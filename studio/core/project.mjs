import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { buildPlan, ID } from './plan.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const PROJECTS = path.join(ROOT, 'projects');

// A problem the person running the command can fix: shown without a stack trace.
export class StudioError extends Error {}

export function createProject(name, projectsDir = PROJECTS) {
  if (typeof name !== 'string' || !ID.test(name)) throw new StudioError('The project name must be lowercase letters, numbers and hyphens, such as "desert-water".');
  const dir = path.join(projectsDir, name);
  if (fs.existsSync(dir)) throw new StudioError(`${dir} already exists. Nothing was changed.`);
  fs.cpSync(path.join(PROJECTS, '_template'), dir, { recursive: true, errorOnExist: true, force: false });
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

export function loadProject(arg) {
  if (!arg) throw new StudioError('Name a project, such as "desert-water".');
  const dir = ID.test(arg) ? path.join(PROJECTS, arg) : path.resolve(arg);
  if (!fs.existsSync(dir)) throw new StudioError(`There is no project at ${dir}.`);
  const { plan, errors } = buildPlan(readYaml(dir, 'project.yaml'), readYaml(dir, 'storyboard.yaml'));
  if (errors.length) throw new StudioError(`${errors.length} problem(s) to fix:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  if (plan.narration) {
    const file = path.resolve(dir, plan.narration);
    const rel = path.relative(dir, file);
    if (rel.startsWith('..') || path.isAbsolute(rel)) throw new StudioError('project.yaml: narration must be a file inside the project folder.');
    if (!fs.existsSync(file)) throw new StudioError(`project.yaml: narration file ${plan.narration} does not exist.`);
    plan.narration = file;
  }
  return { dir, name: path.basename(dir), plan };
}
