// Joins rendered scenes, adds captions and narration, then checks the finished file.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { StudioError } from '../core/project.mjs';

function tool(name, args, cwd) {
  const r = spawnSync(name, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new StudioError(`${name} could not start: ${r.error.message}`);
  if (r.status !== 0) throw new StudioError(`${name} failed:\n${r.stderr.trim().split('\n').slice(-8).join('\n')}`);
  return r;
}

const stamp = (s) => {
  const cs = Math.round(s * 100);
  const two = (n) => String(n).padStart(2, '0');
  return `${Math.floor(cs / 360000)}:${two(Math.floor(cs / 6000) % 60)}:${two(Math.floor(cs / 100) % 60)}.${two(cs % 100)}`;
};

export function captionsAss(plan) {
  const size = Math.round(Math.min(plan.width, plan.height) * 0.085);
  const bottom = Math.round(plan.height * 0.2); // text sits at about 78% of the frame height
  const clean = (t) => t.replace(/[{}\\]/g, '').replace(/\s+/g, ' ').trim();
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${plan.width}
PlayResY: ${plan.height}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: Caption,Arial,${size},&H00FFFFFF,&H00000000,&H80000000,-1,1,${Math.round(size * 0.05)},${Math.round(size * 0.03)},2,60,60,${bottom}

[Events]
Format: Layer, Start, End, Style, Text
${plan.captions.map((c) => `Dialogue: 0,${stamp(c.start)},${stamp(c.end)},Caption,${clean(c.text)}`).join('\n')}
`;
}

function loudness(file) {
  const { stderr } = tool('ffmpeg', ['-nostdin', '-hide_banner', '-i', file, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json', '-vn', '-f', 'null', '-']);
  return JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1));
}

const TAGS = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];

// Writes the MP4 and, when "master" is given, a 10-bit ProRes copy from the same joined picture.
export function assemble({ plan, frames, width, height, out, master, workDir, crf = 18 }) {
  const { fps, scenes } = plan;
  const count = (s) => s.lastFrame - s.firstFrame + 1;
  const inputs = [];
  const graph = [];
  scenes.forEach((s, i) => {
    // "%" in a folder name would be read as part of the frame number pattern.
    const pattern = `${frames[s.id].replaceAll('%', '%%')}${path.sep}f_%04d.png`;
    inputs.push('-framerate', String(fps), '-start_number', String(s.firstFrame), '-i', pattern);
    // 10 bits until the very end: rounding to 8 twice puts visible bands in a clear sky.
    graph.push(`[${i}:v]trim=end_frame=${count(s)},scale=out_color_matrix=bt709:out_range=tv,format=yuv444p10le,setsar=1,fps=${fps},settb=1/${fps}[s${i}]`);
  });
  let length = count(scenes[0]);
  let last = 's0';
  for (let i = 1; i < scenes.length; i++) {
    const tr = scenes[i - 1].transition;
    const join = tr
      ? `xfade=transition=${tr.type}:duration=${tr.frames / fps}:offset=${(length - tr.frames) / fps}`
      : 'concat=n=2:v=1:a=0';
    graph.push(`[${last}][s${i}]${join},fps=${fps},settb=1/${fps}[j${i}]`);
    length += count(scenes[i]) - (tr?.frames ?? 0);
    last = `j${i}`;
  }
  let captions = '';
  if (plan.captions.length) {
    // FFmpeg runs inside workDir so the filter never sees a Windows path, whose ":" it can't parse.
    fs.writeFileSync(path.join(workDir, 'captions.ass'), captionsAss(plan));
    captions = 'ass=captions.ass,';
  }
  graph.push(`[${last}]${captions}setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv${master ? ',split[v0][m0]' : '[v0]'}`);
  graph.push('[v0]format=yuv420p[v]');
  if (master) graph.push('[m0]format=yuv422p10le[m]');

  const audio = [];
  const masterAudio = [];
  if (plan.narration) {
    const m = loudness(plan.narration);
    if (!Number.isFinite(Number(m.input_i))) throw new StudioError('The narration file is silent.');
    inputs.push('-i', plan.narration);
    graph.push(`[${scenes.length}:a]loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000,apad,atrim=end=${plan.totalFrames / fps}${master ? ',asplit[a][ma]' : '[a]'}`);
    audio.push('-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ac', '2');
    if (master) masterAudio.push('-map', '[ma]', '-c:a', 'pcm_s24le', '-ac', '2');
  }
  tool('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', graph.join(';'), '-map', '[v]', ...audio,
    '-c:v', 'libx264', '-crf', String(crf), '-preset', 'medium', '-profile:v', 'high', '-aq-mode', '3', ...TAGS, out,
    ...(master ? ['-map', '[m]', ...masterAudio, '-c:v', 'prores_ks', '-profile:v', '3', '-vendor', 'apl0', ...TAGS, master] : [])], workDir);
  const report = inspect(out, { plan, width, height });
  if (master) report.master = inspect(master, { plan, width, height });
  return report;
}

export function inspect(file, { plan, width, height }) {
  const { streams } = JSON.parse(tool('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,pix_fmt,width,height,avg_frame_rate,nb_read_frames', '-of', 'json', file]).stdout);
  const v = streams.find((s) => s.codec_type === 'video');
  const hasAudio = streams.some((s) => s.codec_type === 'audio');
  const report = { file, codec: v.codec_name, pixelFormat: v.pix_fmt, width: v.width, height: v.height, fps: v.avg_frame_rate, frames: Number(v.nb_read_frames), audio: hasAudio, problems: [], warnings: [] };
  if (report.frames !== plan.totalFrames) report.problems.push(`has ${report.frames} frames, planned ${plan.totalFrames}`);
  if (v.width !== width || v.height !== height) report.problems.push(`is ${v.width}x${v.height}, expected ${width}x${height}`);
  if (v.avg_frame_rate !== `${plan.fps}/1`) report.problems.push(`runs at ${v.avg_frame_rate} fps, planned ${plan.fps}`);
  if (Boolean(plan.narration) !== hasAudio) report.problems.push(plan.narration ? 'lost its narration' : 'has unexpected audio');
  if (hasAudio) {
    const m = loudness(file);
    report.lufs = Number(m.input_i);
    report.truePeak = Number(m.input_tp);
    if (!(Math.abs(report.lufs + 14) <= 1)) report.warnings.push(`loudness is ${report.lufs} LUFS, target -14`);
    if (!(report.truePeak <= -1)) report.warnings.push(`true peak is ${report.truePeak} dBTP, target below -1`);
  } else report.warnings.push('the video has no sound');
  const { stderr } = tool('ffmpeg', ['-nostdin', '-hide_banner', '-i', file, '-vf', 'blackdetect=d=0.5,freezedetect=d=1', '-an', '-f', 'null', '-']);
  for (const m of stderr.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)) report.warnings.push(`black from ${m[1]} to ${m[2]} s`);
  for (const m of stderr.matchAll(/freeze_start: ([\d.]+)/g)) report.warnings.push(`picture frozen from ${m[1]} s`);
  return report;
}
