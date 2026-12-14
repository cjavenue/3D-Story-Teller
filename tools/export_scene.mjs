// Export a film's world for Blender: world.glb + anim.json + meta.json + camtrack.json in one folder.
//   node tools/export_scene.mjs --out out/blender_in [--set main] [--fps 24] (+ film overrides --card 2 --plan "...")
//   blender -b -P blender/st_blender.py -- --in out/blender_in --render out/blender_frames
import fs from 'node:fs';
import path from 'node:path';
import { open, args } from './browser.mjs';
const a = args(); const fps = Number(a.fps || 24);
const query = { scale: 0.25, fonts: 0 }; for (const k of ['card', 'plan', 'palette', 'format', 'config', 'seed']) if (a[k] !== undefined) query[k] = a[k];
const { page, close } = await open(a.page || '/template/', { query, w: 480, h: 270 });
const out = a.out || 'out/blender_in'; fs.mkdirSync(out, { recursive: true });
const track = await page.evaluate((fps) => window.CAMTRACK(fps), fps);
const ex = await page.evaluate(([s, fps]) => window.EXPORT(s, fps), [a.set || 'main', fps]);
fs.writeFileSync(path.join(out, 'world.glb'), Buffer.from(ex.glb, 'base64'));
fs.writeFileSync(path.join(out, 'anim.json'), JSON.stringify(ex.anim));
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(ex.meta, null, 1));
fs.writeFileSync(path.join(out, 'camtrack.json'), JSON.stringify(track));
console.log(`wrote ${out}: world.glb ${(fs.statSync(path.join(out, 'world.glb')).size / 1e6).toFixed(1)} MB, ${Object.keys(ex.anim.nodes).length} animated nodes, ${track.frames.length} camera frames`);
await close();
