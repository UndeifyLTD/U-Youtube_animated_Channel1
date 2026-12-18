// Frame checks. A frame counts as done only if the whole file is intact, so an interrupted
// render can resume and a damaged frame is replaced.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');

export const framePath = (dir, frame) => path.join(dir, `f_${String(frame).padStart(4, '0')}.png`);

// Returns null when the PNG is sound, otherwise the reason it isn't.
export function checkPng(buf, width, height) {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(SIGNATURE)) return 'not a PNG';
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  if (w !== width || h !== height) return `is ${w}x${h}, expected ${width}x${height}`;
  for (let at = 8; at + 12 <= buf.length;) {
    const end = at + 12 + buf.readUInt32BE(at);
    if (end > buf.length) return 'incomplete';
    if (zlib.crc32(buf.subarray(at + 4, end - 4)) !== buf.readUInt32BE(end - 4)) return 'damaged';
    if (buf.toString('latin1', at + 4, at + 8) === 'IEND') return null;
    at = end;
  }
  return 'incomplete';
}

export function findBadFrames(dir, frames, width, height) {
  const bad = [];
  for (const frame of frames) {
    const file = framePath(dir, frame);
    const why = fs.existsSync(file) ? checkPng(fs.readFileSync(file), width, height) : 'missing';
    if (why) bad.push({ frame, why });
  }
  return bad;
}
