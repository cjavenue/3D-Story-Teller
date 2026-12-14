// Preflight: run every safety check before a full render. Exit code 1 if anything would break the film.
//   node tools/preflight.mjs [--page /template/] (+ film overrides)  [--report out/preflight.md]
// 1 data integrity (cards → palettes → worlds)   2 shot plan + mixing rules   3 page boots with no errors
// 4 every shot keeps its subject in frame        5 no blank / blown-out frames at shot midpoints and cuts
// 6 every text is on screen long enough to read
import fs from 'node:fs';
import path from 'node:path';
import { open, args } from './browser.mjs';
import { FORMAT_SIZE } from './formats.mjs';
import { WORLD_NAMES } from '../kit/world.js';

const a = args(); const out = []; let fail = 0, warnN = 0;
const log = (lvl, m) => { out.push(`- ${lvl} ${m}`); if (lvl === 'FAIL') fail++; if (lvl === 'warn') warnN++; console.log(lvl.padEnd(4), m); };
const rd = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const PAL = rd('palettes.json'), STY = rd('styles.json');
// 1
for (const c of STY.cards) {
  if (!PAL.palettes[c.palette]) log('FAIL', `card ${c.card} palette ${c.palette} missing`);
  for (const p of c.alt) if (!PAL.palettes[p]) log('FAIL', `card ${c.card} alt palette ${p} missing`);
  if (!WORLD_NAMES.includes(c.world)) log('FAIL', `card ${c.card} world ${c.world} missing`);
}
log('ok', `data: ${STY.cards.length} cards, ${Object.keys(PAL.palettes).length} palettes, ${WORLD_NAMES.length} worlds`);
// 2-6 in the page
const query = { scale: Number(a.scale || 0.35) }; for (const k of ['card', 'plan', 'palette', 'format', 'config', 'seed']) if (a[k] !== undefined) query[k] = a[k];
const [w, h] = FORMAT_SIZE(a.format || '16:9', query.scale);
let o;
try { o = await open(a.page || '/template/', { query, w, h }); } catch (e) { log('FAIL', 'page did not boot: ' + e.message); finish(); }
const { page, logs, close } = o;
const plan = await page.evaluate(() => window.PLAN);
log('ok', `plan: ${plan.shots.length} shots, ${plan.dur.toFixed(1)} s, card ${plan.card}`);
for (const wmsg of plan.warnings) log('warn', 'plan: ' + wmsg);
const errs = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); for (const e of errs) log('FAIL', e);
const chk = await page.evaluate(() => window.CHECK(6));
for (const c of chk) {
  if (c.inFrame < 0.5 && !/M01|M02|M15|M16|M18|M23|A12|A13/.test(c.code)) log('FAIL', `shot ${c.i + 1} ${c.code}: subject in frame only ${(c.inFrame * 100).toFixed(0)}% of the time`);
  for (const wm of c.warn) log('warn', `shot ${c.i + 1} ${c.code}: ${wm} (auto-fixed)`);
}
const times = []; for (const s of plan.shots) { times.push(s.t0 + s.dur / 2); if (s.tx && !['T03', 'T04', 'T16'].includes(s.tx.type)) times.push(s.t1); } // dips are meant to be flat at the cut
for (const t of times) {
  const st = await page.evaluate((t) => window.STATS(t), t);
  if (st.sd < 2.0) log('FAIL', `frame at ${t.toFixed(2)}s is flat (mean ${st.mean.toFixed(0)}, sd ${st.sd.toFixed(1)}) — blank, fogged out or camera inside geometry`);
  else if (st.sd < 3.5) log('warn', `frame at ${t.toFixed(2)}s has very little detail (sd ${st.sd.toFixed(1)}) — check it is not a wall filling the frame`);
  else if (st.mean < 6 || st.mean > 250) log('warn', `frame at ${t.toFixed(2)}s is very ${st.mean < 6 ? 'dark' : 'bright'} (mean ${st.mean.toFixed(0)})`);
}
log('ok', `checked ${times.length} frames (shot midpoints + cuts)`);
const texts = await page.evaluate(() => { const seen = new Map(); for (let t = 0; t < window.DUR; t += 0.1) { for (const b of window.TEXTS_AT(t)) { const s = seen.get(b.text) || { text: b.text, t0: t }; s.t1 = t; seen.set(b.text, s); } } return [...seen.values()]; });
for (const r of texts) { const need = 0.6 + r.text.split(/\s+/).length / 3.2, have = r.t1 - r.t0 + 0.1; if (have < need) log('FAIL', `text "${r.text}" readable for ${have.toFixed(1)}s, needs ${need.toFixed(1)}s`); }
log('ok', `${texts.length} texts checked for reading time`);
const fw = await page.evaluate(() => window.WARN); for (const m of fw.filter((m) => !m.startsWith('shot '))) log('warn', m);
await close(); finish();
function finish() {
  const rep = `# Preflight\n\n${fail ? `**${fail} blocking issue(s)**` : '**Ready to render**'} · ${warnN} warning(s)\n\n${out.join('\n')}\n`;
  if (a.report) { fs.mkdirSync(path.dirname(a.report), { recursive: true }); fs.writeFileSync(a.report, rep); }
  console.log(`\n${fail ? 'NOT READY' : 'READY'} · ${fail} fail · ${warnN} warn`); process.exit(fail ? 1 : 0);
}
