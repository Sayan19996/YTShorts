// Contact sheet of every scene: node scripts/preview.mjs stories/x.json out/x-sheet.jpg
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [storyPath, outPath] = process.argv.slice(2);
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
story.scenes.forEach((s, i) => { const f = path.join(ROOT, 'build', story.id, `img_${i}.jpg`); if (fs.existsSync(f)) s.imageUrl = pathToFileURL(f).href; });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet-'));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(pathToFileURL(path.join(ROOT, 'template', 'short.html')).href);
const info = await p.evaluate(s => window.setup(s), story);
await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
for (const [k, sc] of info.scenes.entries()) {
  await p.evaluate(t => window.renderAt(t), sc.start + sc.dur * 0.8);
  await p.screenshot({ path: path.join(tmp, `s${k}.jpg`), type: 'jpeg', quality: 70 });
}
await b.close();
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(tmp, 's%d.jpg'), '-vf', `scale=270:480,tile=${info.scenes.length}x1`, outPath]);
console.log(story.id, info.total.toFixed(1) + 's', errs.length ? 'ERRORS: ' + errs.join('; ') : 'ok');
