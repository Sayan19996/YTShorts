// Render a story JSON into a 1080x1920 MP4.
// Usage: node scripts/render.mjs stories/001-norse-fenrir.json [--fps 30] [--out out/]
// If build/<id>/vo_<n>.mp3 exist (from scripts/tts.py), scene timing follows the narration.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const storyPath = args.find(a => a.endsWith('.json'));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FPS = +opt('--fps', 30);
const OUT = path.resolve(opt('--out', path.join(ROOT, 'out')));
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
const BUILD = path.join(ROOT, 'build', story.id);
fs.mkdirSync(BUILD, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const probe = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// 1. narration timing
const vo = story.scenes.map((_, i) => path.join(BUILD, `vo_${i}.mp3`));
const hasVO = vo.every(f => fs.existsSync(f) && fs.statSync(f).size > 1000);
if (hasVO) story.scenes.forEach((s, i) => { const d = probe(vo[i]); s.speech = d; s.duration = d + 0.45; s.lead = 0.1; });
console.log(hasVO ? 'Using narration timing' : 'No narration found: captions-only timing');

// painted scene images from scripts/images.py, if present
const imgs = story.scenes.map((_, i) => path.join(BUILD, `img_${i}.jpg`)).map(f => (fs.existsSync(f) ? f : null));
const painted = imgs.filter(Boolean).length;
if (painted) {
  // never mix painted and cartoon scenes: a scene without its own painting borrows the nearest one
  story.scenes.forEach((s, i) => {
    let f = imgs[i];
    for (let d = 1; !f && d < imgs.length; d++) f = imgs[i - d] || imgs[i + d];
    s.imageUrl = pathToFileURL(f).href;
  });
}
console.log(painted ? `${painted}/${story.scenes.length} scenes painted (missing ones reuse a neighbour)` : 'No paintings: using cartoon props');

// 2. frames -> video
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(ROOT, 'template', 'short.html')).href);
await page.evaluate(() => document.fonts.ready);
const info = await page.evaluate(s => window.setup(s), story);
await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
const frames = Math.ceil(info.total * FPS);
console.log(`Duration ${info.total.toFixed(1)}s, ${frames} frames`);
if (info.total > 59) console.warn('WARNING: over 59s, YouTube may not treat this as a Short');

const silent = path.join(BUILD, 'video.mp4');
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < frames; f++) {
  await page.evaluate(t => window.renderAt(t), f / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frame ${f}/${frames}`);
}
ff.stdin.end();
await new Promise((res, rej) => ff.on('close', c => c ? rej(new Error('ffmpeg ' + c)) : res()));
await browser.close();

// 3. music bed: slow minor drone + a low hit on every scene cut (generated, so no licensing issues)
const T = info.total.toFixed(2);
const root = { Norse: 55, Greek: 58.27, Egyptian: 61.74, Hindu: 65.41, Japanese: 51.91, Chinese: 49, Celtic: 55, Aztec: 46.25, Mesopotamian: 43.65 }[story.culture] || 55;
const hits = info.scenes.map(s => `0.55*sin(2*PI*45*(t-${s.start.toFixed(2)}))*exp(-5*(t-${s.start.toFixed(2)}))*gte(t,${s.start.toFixed(2)})`).join('+');
const drone = `0.05*sin(2*PI*${root}*t)+0.035*sin(2*PI*${root * 1.189}*t)+0.03*sin(2*PI*${root * 1.498}*t)*(0.6+0.4*sin(2*PI*0.2*t))+0.02*sin(2*PI*${root * 2}*t)*(0.5+0.5*sin(2*PI*0.13*t))`;
const music = path.join(BUILD, 'music.wav');
const timingFile = path.join(BUILD, 'timing.json');
fs.writeFileSync(timingFile, JSON.stringify(info));
try {
  // fresh per-story score (scripts/music.py, needs numpy)
  const py = process.env.PYTHON || 'python3';
  console.log(execFileSync(py, [path.join(ROOT, 'scripts', 'music.py'), storyPath, timingFile, music]).toString().trim());
} catch (e) {
  console.warn('music.py failed, using fallback drone:', e.message.split('\n')[0]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `aevalsrc='${drone}+${hits}':s=44100:d=${T}`,
    '-af', `lowpass=f=1400,afade=t=in:d=1,afade=t=out:st=${(info.total - 1.2).toFixed(2)}:d=1.2,volume=1.6`, music]);
}

// 4. mix narration at scene starts
const out = path.join(OUT, `${story.id}.mp4`);
const inputs = ['-i', silent, '-i', music];
let filter = '';
if (hasVO) {
  vo.forEach(f => inputs.push('-i', f));
  const parts = info.scenes.map((s, i) => { const ms = Math.round((s.start + 0.1) * 1000); filter += `[${i + 2}:a]aresample=44100,adelay=${ms}|${ms},apad[v${i}];`; return `[v${i}]`; });
  filter += `${parts.join('')}amix=inputs=${parts.length}:normalize=0[vo];[1:a]volume=0.32[m];[vo][m]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]`;
} else filter = '[1:a]volume=1.0[a]';
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', T, '-movflags', '+faststart', out]);
console.log('Wrote', out);
