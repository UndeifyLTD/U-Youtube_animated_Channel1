// GPU render benchmark — SKILL.md section 3 (the headless-Chrome driver) and rule 1
// ("be gentle with the user's computer... if WebGL falls back to CPU rendering, stop").
// Not part of the render pipeline itself (that doesn't exist yet) — this answers one
// question: can this machine render our scene on the GPU, and roughly how fast.
//
// Usage: node tools/gpu-benchmark.mjs [staticServerPort]
// Expects a static file server already serving the repo root at that port (the real
// render.mjs will start its own; for this standalone benchmark we point at whichever
// one is already running — see the report for the exact command used).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch {}

const PORT = Number(process.argv[2] || 8743);
const CDP_PORT = 9451;
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('No Chrome or Edge found at the expected paths.');

const ANGLE = process.platform === 'win32' ? 'd3d11' : process.platform === 'darwin' ? 'metal' : 'gl';
const W = 1080, H = 1920;

function percentile(sorted, p) {
  const idx = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
  return sorted[idx];
}

async function launch() {
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-bench-'));
  const proc = spawn(CHROME, [
    `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${udd}`,
    '--headless=new', '--no-first-run', '--disable-extensions',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio',
    `--window-size=${W},${H}`, '--use-gl=angle', `--use-angle=${ANGLE}`,
    '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank',
  ], { stdio: 'ignore' });

  // Pin the browser to one logical core, per rule 1 — a render (or this benchmark)
  // can never take more than ~1/N of the machine while the person is using it.
  if (process.platform === 'win32') {
    try {
      spawn('powershell', ['-NoProfile', '-Command',
        `Start-Sleep -Milliseconds 300; try { (Get-Process -Id ${proc.pid}).ProcessorAffinity = 1 } catch {}`],
        { stdio: 'ignore' });
    } catch {}
  }

  let list;
  for (let i = 0; i < 100 && !list?.length; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json(); }
    catch { await new Promise((r) => setTimeout(r, 150)); }
  }
  const target = list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

  async function evalExpr(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async function waitFor(expr, ms = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      try { if (await evalExpr(expr)) return true; } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('timeout waiting for: ' + expr);
  }

  return {
    send, evalExpr, waitFor,
    async goto(url) { await send('Page.navigate', { url }); await waitFor('document.readyState === "complete"', 15000); },
    async screenshot() {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      return r.data;
    },
    async close() { try { ws.close(); } catch {} try { proc.kill(); } catch {} setTimeout(() => fs.rmSync(udd, { recursive: true, force: true }), 500); },
  };
}

async function main() {
  console.log(`Launching ${path.basename(CHROME)} headless, ANGLE=${ANGLE}, pinned to 1 logical core...`);
  const api = await launch();

  try {
    await api.goto(`http://127.0.0.1:${PORT}/tools/bench.html`);
    await api.waitFor('window.__ready === true', 20000);

    const gpu = await api.evalExpr('window.__gpuInfo');
    console.log(`\nWebGL renderer: ${gpu}`);
    if (/swiftshader|software|basic render|microsoft basic/i.test(gpu) || !gpu) {
      console.log('\nSTOP: this is CPU software rendering, not the GPU. Per the reel skill\'s rule 1,');
      console.log('a full render in this mode can peg every core for tens of minutes and freeze');
      console.log('the machine. Not benchmarking further. Fix the GPU path before rendering anything.');
      await api.close();
      process.exit(1);
    }

    // Warm-up: shader compilation and first-use costs are much higher than steady state.
    // Discarded from the stats, same as a real render would want to do.
    const WARMUP = 6, SAMPLE = 60; // 60 frames = 2s of film at 30fps — enough to be stable, short enough to be polite
    for (let i = 0; i < WARMUP; i++) {
      await api.evalExpr(`window.setT(${(i / 30).toFixed(4)})`);
    }

    const setTMs = [], shotMs = [], totalMs = [];
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-bench-frames-'));
    let savedSample = null;

    for (let i = 0; i < SAMPLE; i++) {
      const t = (WARMUP + i) / 30;
      const f0 = performance.now();
      await api.evalExpr(`window.setT(${t.toFixed(4)})`);
      const f1 = performance.now();
      const data = await api.screenshot();
      const f2 = performance.now();

      setTMs.push(f1 - f0);
      shotMs.push(f2 - f1);
      totalMs.push(f2 - f0);

      const bytes = Buffer.from(data, 'base64');
      if (bytes.length < 8 * 1024) console.log(`  warning: frame ${i} is only ${bytes.length} bytes (possible blank/lost context)`);
      if (i === Math.floor(SAMPLE / 2)) {
        savedSample = path.join(outDir, `sample-f${i}.jpg`);
        fs.writeFileSync(savedSample, bytes);
      }
    }

    const stats = (arr) => {
      const sorted = [...arr].sort((a, b) => a - b);
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      return { mean, median: percentile(sorted, 0.5), p95: percentile(sorted, 0.95), min: sorted[0], max: sorted[sorted.length - 1] };
    };

    const sSetT = stats(setTMs), sShot = stats(shotMs), sTotal = stats(totalMs);
    const fmt = (n) => n.toFixed(1);

    console.log(`\nSampled ${SAMPLE} frames (after ${WARMUP} warm-up frames, discarded):`);
    console.log(`  setT(t) [pose+render]  mean ${fmt(sSetT.mean)}ms  median ${fmt(sSetT.median)}ms  p95 ${fmt(sSetT.p95)}ms`);
    console.log(`  screenshot capture     mean ${fmt(sShot.mean)}ms  median ${fmt(sShot.median)}ms  p95 ${fmt(sShot.p95)}ms`);
    console.log(`  total per frame        mean ${fmt(sTotal.mean)}ms  median ${fmt(sTotal.median)}ms  p95 ${fmt(sTotal.p95)}ms  (min ${fmt(sTotal.min)} / max ${fmt(sTotal.max)})`);

    const FILM_FRAMES = 1500; // ~50s at 30fps, a typical episode per SKILL.md
    const estMinutes = (FILM_FRAMES * sTotal.mean) / 1000 / 60;
    console.log(`\nA ~50s (1500-frame) episode at this rate: about ${estMinutes.toFixed(1)} minutes.`);
    console.log(`(The reel skill's reference is 0.15-0.3s/frame = 4-7 minutes on "a mid-range GPU" —`);
    console.log(` that number assumes the full DOF/bloom post chain, which isn't built yet, so it`);
    console.log(` isn't directly comparable to the number above. This scene has NO post-processing.)`);
    if (savedSample) console.log(`\nA mid-sample frame was saved for a quick look: ${savedSample}`);

    await api.close();
  } catch (err) {
    console.error('\nBenchmark failed:', err.message);
    await api.close();
    process.exit(1);
  }
}

main();
