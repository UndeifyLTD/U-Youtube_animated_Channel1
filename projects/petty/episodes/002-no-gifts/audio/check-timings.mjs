// Checks audio/timings.json against the lines in voice.yaml. Run: node check-timings.mjs
// Fails (exit 1) and lists every problem if the lines, their order, or their times are wrong.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const dir = import.meta.dirname;
const script = parse(fs.readFileSync(path.join(dir, '../voice.yaml'), 'utf8')).lines;
const { seconds, lines } = JSON.parse(fs.readFileSync(path.join(dir, 'timings.json'), 'utf8'));
const problems = [];

if (lines.length !== script.length) problems.push(`timings.json has ${lines.length} lines, voice.yaml has ${script.length}`);
lines.forEach((l, i) => {
  const at = `line ${i + 1} ("${l.say?.slice(0, 30)}")`;
  if (l.say !== script[i]?.say) problems.push(`${at}: the words differ from voice.yaml`);
  if (!l.words?.length) problems.push(`${at}: no words`);
  if (!(l.start >= 0 && l.end > l.start && l.end <= seconds + 0.001)) problems.push(`${at}: start ${l.start} and end ${l.end} are not inside 0 to ${seconds}`);
  if (i && l.start < lines[i - 1].end) problems.push(`${at}: starts before the line before it ends`);
  let last = l.start - 0.001;
  for (const w of l.words ?? []) {
    if (w.start < last || w.end < w.start || w.start < l.start - 0.001 || w.end > l.end + 0.001) problems.push(`${at}: word "${w.text}" (${w.start} to ${w.end}) is out of order or outside the line`);
    last = w.start;
  }
});

if (problems.length) {
  console.error(`${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
const gaps = lines.slice(1).map((l, i) => l.start - lines[i].end);
console.log(`OK: ${lines.length} lines in order, ${lines.reduce((n, l) => n + l.words.length, 0)} words, ${seconds} s, gaps ${Math.min(...gaps).toFixed(2)} to ${Math.max(...gaps).toFixed(2)} s`);
