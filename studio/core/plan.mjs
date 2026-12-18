// Turns project.yaml + storyboard.yaml (already parsed) into an exact, frame-based plan.
// Collects every problem instead of stopping at the first.
import fs from 'node:fs';

export const FORMATS = JSON.parse(fs.readFileSync(new URL('../presets/formats.json', import.meta.url), 'utf8'));
// A scene's own first frame is 1001 in its .blend, so spare frames before it stay positive.
export const FIRST_FRAME = 1001;
export const ENGINES = ['eevee', 'cycles'];
// FFmpeg xfade names. Moves hidden in blur are animated in Blender; these join the spare frames.
export const TRANSITIONS = ['fade', 'fadeblack', 'fadewhite', 'dissolve', 'hblur', 'zoomin', 'circleopen', 'circleclose',
  'smoothleft', 'smoothright', 'smoothup', 'smoothdown'];
export const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function buildPlan(project, storyboard) {
  const errors = [];
  const bad = (where, why) => errors.push(`${where} ${why}`);
  const keys = (obj, allowed, where) => {
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) bad(`${where}:`, `unknown key "${k}" (allowed: ${allowed.join(', ')})`);
  };

  if (!isMap(project)) { bad('project.yaml:', 'must be a list of settings (key: value)'); project = {}; }
  if (!isMap(storyboard)) { bad('storyboard.yaml:', 'must contain "scenes:"'); storyboard = {}; }
  keys(project, ['title', 'format', 'fps', 'narration'], 'project.yaml');
  keys(storyboard, ['scenes', 'captions'], 'storyboard.yaml');

  if (typeof project.title !== 'string' || !project.title.trim()) bad('project.yaml: title', 'is required');
  const size = Object.hasOwn(FORMATS, String(project.format)) ? FORMATS[project.format] : null;
  if (!size) bad('project.yaml: format', `must be one of ${Object.keys(FORMATS).map((f) => `"${f}"`).join(', ')}`);
  const fpsOk = [24, 25, 30, 60].includes(project.fps);
  if (!fpsOk) bad('project.yaml: fps', 'must be 24, 25, 30 or 60');
  const fps = fpsOk ? project.fps : 30;
  if (project.narration !== undefined && typeof project.narration !== 'string') bad('project.yaml: narration', 'must be a file path');

  const frames = (seconds, where) => {
    if (!isNum(seconds) || seconds <= 0) { bad(where, 'must be a number of seconds above 0'); return null; }
    const n = Math.round(seconds * fps);
    if (n < 1 || Math.abs(n - seconds * fps) > 0.01) {
      bad(where, `must be a whole number of frames at ${fps} fps (nearest: ${+(Math.max(1, n) / fps).toFixed(4)})`);
      return null;
    }
    return n;
  };

  const list = Array.isArray(storyboard.scenes) ? storyboard.scenes : [];
  if (!list.length) bad('storyboard.yaml:', 'needs at least one scene');
  const seen = new Set();
  const scenes = list.map((s, i) => {
    const at = `scenes[${i}]`;
    if (!isMap(s)) { bad(at, 'must have an id and a duration'); s = {}; }
    keys(s, ['id', 'duration', 'engine', 'transition', 'notes'], at);
    if (typeof s.id !== 'string' || !ID.test(s.id)) bad(`${at}.id`, 'must be lowercase letters, numbers and hyphens');
    else if (seen.has(s.id)) bad(`${at}.id`, `"${s.id}" is used twice`);
    seen.add(s.id);
    const engine = s.engine ?? 'eevee';
    if (!ENGINES.includes(engine)) bad(`${at}.engine`, `must be ${ENGINES.join(' or ')}`);
    let transition = null;
    if (s.transition !== undefined) {
      if (!isMap(s.transition)) bad(`${at}.transition`, 'must have a type and a duration');
      else {
        keys(s.transition, ['type', 'duration'], `${at}.transition`);
        if (!TRANSITIONS.includes(s.transition.type)) bad(`${at}.transition.type`, `must be one of ${TRANSITIONS.join(', ')}`);
        const n = frames(s.transition.duration, `${at}.transition.duration`);
        if (n) transition = { type: s.transition.type, frames: n };
      }
      if (i === list.length - 1) bad(`${at}.transition`, 'is on the last scene, so there is nothing to move to');
    }
    return { id: s.id, engine, frames: frames(s.duration, `${at}.duration`) ?? 0, transition, headFrames: 0, tailFrames: 0 };
  });

  // Each side of a transition renders spare frames, so the video keeps its planned length.
  scenes.forEach((s, i) => {
    const next = scenes[i + 1];
    if (!s.transition || !next) return;
    s.tailFrames = Math.floor(s.transition.frames / 2);
    next.headFrames = s.transition.frames - s.tailFrames;
  });
  let cursor = 0;
  scenes.forEach((s, i) => {
    const overlap = (s.transition?.frames ?? 0) + (scenes[i - 1]?.transition?.frames ?? 0);
    if (s.frames && overlap > s.frames) bad(`scenes[${i}]`, `is shorter than the transition time around it (${overlap} frames)`);
    s.startFrame = cursor;
    s.firstFrame = FIRST_FRAME - s.headFrames;
    s.lastFrame = FIRST_FRAME + s.frames - 1 + s.tailFrames;
    if (s.firstFrame < 0) bad(`scenes[${i}]`, 'follows a transition that is too long');
    cursor += s.frames;
  });

  const raw = storyboard.captions ?? [];
  if (!Array.isArray(raw)) bad('captions:', 'must be a list');
  const captions = (Array.isArray(raw) ? raw : []).map((c, i, all) => {
    const at = `captions[${i}]`;
    if (!isMap(c)) { bad(at, 'must have start, end and text'); return null; }
    keys(c, ['start', 'end', 'text'], at);
    if (typeof c.text !== 'string' || !c.text.trim()) bad(`${at}.text`, 'is required');
    if (!isNum(c.start) || !isNum(c.end) || c.start < 0 || c.end <= c.start) bad(at, 'needs start and end in seconds, with end after start');
    else {
      if (c.end > cursor / fps + 1e-6) bad(at, 'runs past the end of the video');
      if (i && isNum(all[i - 1]?.end) && c.start < all[i - 1].end) bad(at, 'overlaps the caption before it');
    }
    return { start: c.start, end: c.end, text: c.text };
  });

  if (errors.length) return { plan: null, errors };
  return {
    errors,
    plan: { title: project.title.trim(), width: size[0], height: size[1], fps, narration: project.narration ?? null, totalFrames: cursor, scenes, captions },
  };
}
