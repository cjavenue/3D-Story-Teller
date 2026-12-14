// Render the film to MP4 by stepping its clock (deterministic, no dropped frames).
//   node tools/video.mjs [--page /template/] [--fps 24] [--workers 2] [--scale 1] [--from 0 --to 10] [--audio mix.wav] [--out out/film.mp4]
//   plus any film override: --card 7 --plan "P01→P10" --palette card07+golden --format 9:16
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { open, args } from './browser.mjs';
import { serve } from './serve.mjs';
import { FORMAT_SIZE } from './formats.mjs';

const a = args(); const fps = Number(a.fps || 24), workers = Math.max(1, Number(a.workers || 2)), scale = Number(a.scale || 1);
const query = { scale }; for (const k of ['card', 'plan', 'palette', 'format', 'config', 'atmos', 'seed']) if (a[k] !== undefined) query[k] = a[k];
const [w, h] = FORMAT_SIZE(a.format || '16:9', scale);
const out = a.out || 'out/film.mp4'; fs.mkdirSync(path.dirname(out), { recursive: true });
const S = await serve(0);
const probe = await open(a.page || '/template/', { query, w, h, server: S });
const DUR = await probe.page.evaluate(() => window.DUR); await probe.close();
const f0 = Math.round(Number(a.from || 0) * fps), f1 = Math.round(Number(a.to ?? DUR) * fps);
const n = f1 - f0, per = Math.ceil(n / workers), tmp = fs.mkdtempSync('/tmp/st-video-');
console.log(`rendering ${n} frames (${(n / fps).toFixed(1)} s) at ${w}x${h} with ${workers} workers`);
const t0 = Date.now(); let done = 0;
const job = async (k) => {
  const a0 = f0 + k * per, a1 = Math.min(f1, a0 + per); if (a0 >= a1) return null;
  const seg = path.join(tmp, `seg${k}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', a.preset || 'veryfast', '-crf', String(a.crf || 17), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', seg]);
  const ended = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));
  const { page, close } = await open(a.page || '/template/', { query, w, h, server: S });
  for (let f = a0; f < a1; f++) {
    const b64 = await page.evaluate((t) => { window.render(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.94).split(',')[1]; }, f / fps);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    done++; if (done % 48 === 0) { const el = (Date.now() - t0) / 1000; console.log(`  ${done}/${n} frames · ${(done / el).toFixed(2)} fps · eta ${((n - done) / (done / el) / 60).toFixed(1)} min`); }
  }
  ff.stdin.end(); await ended; await close(); return seg;
};
const segs = (await Promise.all(Array.from({ length: workers }, (_, k) => job(k)))).filter(Boolean);
fs.writeFileSync(path.join(tmp, 'list.txt'), segs.map((s) => `file '${s}'`).join('\n'));
const cat = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt')];
if (a.audio) cat.push('-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest');
cat.push('-c:v', 'copy', '-movflags', '+faststart', out);
execFileSync('ffmpeg', cat, { stdio: 'inherit' });
S.srv.close();
console.log(`wrote ${out} in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
