// Export the camera track (every frame) for Blender or any other tool.
//   node tools/camtrack.mjs [--page /template/] [--fps 24] [--out out/camtrack.json]  (+ film overrides)
//   then: blender -b -P blender/st_blender.py -- --camtrack out/camtrack.json --card 7 --render out/blender
import fs from 'node:fs';
import path from 'node:path';
import { open, args } from './browser.mjs';
const a = args(); const query = { scale: 0.25, fonts: 0 }; for (const k of ['card', 'plan', 'palette', 'format', 'config', 'seed']) if (a[k] !== undefined) query[k] = a[k];
const { page, close } = await open(a.page || '/template/', { query, w: 480, h: 270 });
const track = await page.evaluate((fps) => window.CAMTRACK(fps), Number(a.fps || 24));
const out = a.out || 'out/camtrack.json'; fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(track));
console.log(`wrote ${out}: ${track.frames.length} frames, ${track.shots.length} shots, card ${track.card}`);
await close();
