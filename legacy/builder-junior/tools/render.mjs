// Usage: node tools/render.mjs episodes/ep001-startup-dream stills 0,2.5,7
//        node tools/render.mjs episodes/ep001-startup-dream full
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch } from './cdp.mjs';

const ep = path.resolve(process.argv[2]);
const mode = process.argv[3] || 'stills';
const root = path.resolve(import.meta.dirname, '..');
const name = path.basename(ep);
const out = path.join(ep, 'out');
const FPS = 30;

const { server, url } = await serve(root);
const b = await launch();
try {
  await b.open(`${url}/lib/film.html?ep=${name}`);
  console.log(await b.probeGPU());
  const total = await b.eval('window.TOTAL');
  const draw = async (t, fmt) => { await b.eval(`window.setT(${t.toFixed(4)})`); return b.shot(fmt); };
  if (mode === 'stills') {
    const dir = path.join(ep, 'stills');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir);
    const times = process.argv[4] ? process.argv[4].split(',').map(Number) : [];
    let k = 0;
    for (const t of times) fs.writeFileSync(path.join(dir, `s${String(k++).padStart(2, '0')}.png`), await draw(t, 'png'));
    execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-framerate', '1', '-i', path.join(dir, 's%02d.png'),
      '-vf', `scale=360:-1,tile=4x${Math.ceil(k / 4)}:padding=6`, '-frames:v', '1', path.join(out, 'sheet.png')]);
  } else {
    const dir = path.join(ep, 'frames');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir);
    const n = Math.round(total * FPS);
    for (let f = 0; f < n; f++) {
      const img = await draw(f / FPS, 'jpeg');
      if (img.length < 15000) throw new Error(`blank frame ${f}`);
      fs.writeFileSync(path.join(dir, `f${String(f).padStart(4, '0')}.jpg`), img);
      if (f % 150 === 0) console.log(`frame ${f}/${n}`);
    }
    let v = 1;
    while (fs.existsSync(path.join(out, `${name}-v${v}.mp4`))) v++;
    const mp4 = path.join(out, `${name}-v${v}.mp4`);
    execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'),
      '-i', path.join(out, 'mix.wav'), '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4]);
    console.log(mp4);
  }
} finally {
  if (b.logs.length) console.log(b.logs.filter((l) => !l.includes('favicon')).join('\n'));
  await b.close();
  server.close();
}
