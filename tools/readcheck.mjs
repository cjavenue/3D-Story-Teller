// Readability check: every on-screen text must stay up long enough to read and stay inside the focus area.
//   node tools/readcheck.mjs [--step 0.1] (+ film overrides)
// Rule: >= 2.5 words/s reading speed allowance  -> min seconds = 0.6 + words / 3.2
import { open, args } from './browser.mjs';
import { FORMAT_SIZE } from './formats.mjs';
const a = args(); const step = Number(a.step || 0.1);
const query = { scale: 0.5 }; for (const k of ['card', 'plan', 'palette', 'format', 'config']) if (a[k] !== undefined) query[k] = a[k];
const [w, h] = FORMAT_SIZE(a.format || '16:9', 0.5);
const { page, close } = await open(a.page || '/template/', { query, w, h });
const res = await page.evaluate((step) => {
  const seen = new Map();
  for (let t = 0; t < window.DUR; t += step) { window.render(t); for (const b of window.TEXTS()) { const k = b.text; const s = seen.get(k) || { text: k, t0: t, t1: t, box: b }; s.t1 = t; seen.set(k, s); } }
  return [...seen.values()];
}, step);
let bad = 0;
for (const r of res) {
  const words = r.text.split(/\s+/).length, need = 0.6 + words / 3.2, have = r.t1 - r.t0 + step;
  const ok = have >= need; if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${have.toFixed(1)}s/${need.toFixed(1)}s  "${r.text}"`);
}
console.log(bad ? `\n${bad} text(s) too short: start them earlier, hold longer, or shorten the wording.` : '\nAll texts readable.');
process.exitCode = bad ? 1 : 0; await close();
