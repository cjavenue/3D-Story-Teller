// Render test stills.  node tools/still.mjs [--page /template/] [--t 1,3.5,7 | --mid] [--card 7] [--plan "P01→P10"]
//                      [--palette card07+golden] [--format 9:16] [--scale 0.5] [--out out/stills]
// --mid renders the middle of every shot (fast framing check before a full render).
import fs from 'node:fs';
import path from 'node:path';
import { open, frameAt, args } from './browser.mjs';
import { FORMAT_SIZE } from './formats.mjs';

const a = args();
const query = {}; for (const k of ['card', 'plan', 'palette', 'format', 'scale', 'config', 'atmos', 'seed']) if (a[k] !== undefined) query[k] = a[k];
const [w, h] = FORMAT_SIZE(a.format || '16:9', Number(a.scale || 1));
const out = a.out || 'out/stills'; fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(a.page || '/template/', { query, w, h });
const plan = await page.evaluate(() => window.PLAN);
let times = a.t ? String(a.t).split(',').map(Number) : [];
if (a.mid || !times.length) { let t = 0; times = plan.shots.map((s) => { const m = t + s.dur / 2; t += s.dur; return +m.toFixed(2); }); }
for (const t of times) {
  const buf = await frameAt(page, t, 'image/jpeg', 0.9);
  const f = path.join(out, `${a.name || 'still'}_t${String(t.toFixed(2)).padStart(6, '0')}.jpg`); fs.writeFileSync(f, buf); console.log('wrote', f);
}
const warn = await page.evaluate(() => window.WARN);
if (warn.length) console.log('warnings:\n  ' + warn.join('\n  '));
await close();
