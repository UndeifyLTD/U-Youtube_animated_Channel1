// Records one hard line per role in three candidate voices, so Isaac can listen and pick.
//   node audition.mjs          shows the cost and records nothing
//   node audition.mjs --record pays for the recordings (OpenRouter, needs Isaac's approval)
// Files: audio/auditions/<role>-<voice>.mp3 (not committed; all audio stays on this computer)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '../../../../..');
const { loadVoice, recordLines, takeKey, pricePerCharacter } = await import(pathToFileURL(path.join(root, 'studio/voice/voice.mjs')).href);

const episode = path.resolve(import.meta.dirname, '..');
const script = loadVoice(episode);
const candidates = { her: ['jessica', 'laura', 'sarah'], santa: ['bill', 'brian', 'george'] };
const hardLine = { her: 'No. Did you get me something?', santa: 'Son. Seventeen hundred years. Nobody has ever meant that.' };

const jobs = Object.entries(candidates).flatMap(([who, names]) => {
  const line = script.lines.find((l) => l.who === who && l.say === hardLine[who]);
  if (!line) throw new Error(`The line "${hardLine[who]}" is not in voice.yaml for ${who}.`);
  return names.map((name) => ({ who, name, line: { ...line, voice: name } }));
});

const v = { model: script.model, lines: jobs.map((j) => j.line) };
const chars = jobs.reduce((n, j) => n + j.line.input.length, 0);
const price = (await pricePerCharacter(script.model)) ?? 0.00008;
console.log(`${jobs.length} auditions, ${chars} characters, about $${(chars * price).toFixed(3)}`);
if (!process.argv.includes('--record')) {
  console.log('Nothing was recorded. Add --record to pay for these.');
  process.exit(0);
}

process.loadEnvFile(path.join(root, '.env'));
const work = path.join(episode, 'audio/auditions/.work');
await recordLines(work, v, v.lines, process.env.OPENROUTER_API_KEY);
const out = path.join(episode, 'audio/auditions');
for (const j of jobs) {
  fs.copyFileSync(path.join(work, 'audio/vo', `${takeKey(v, j.line)}.mp3`), path.join(out, `${j.who}-${j.name}.mp3`));
  console.log(`${j.who}-${j.name}.mp3`);
}
