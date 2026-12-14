// Sweep every style card through a realistic plan and report blank frames, lost subjects and page errors.
//   node tools/sweep.mjs [--cards 0-18] [--format 16:9] [--scale 0.25] [--plan "{first} → {b0} → P09 → P10"]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { serve } from './serve.mjs';
import { findChrome, GL_ARGS, args } from './browser.mjs';
import { FORMAT_SIZE } from './formats.mjs';
const a = args(); const scale = Number(a.scale || 0.25), fmt = a.format || '16:9'; const [w, h] = FORMAT_SIZE(fmt, scale);
const [c0, c1] = String(a.cards || '0-18').split('-').map(Number);
const STY = JSON.parse(fs.readFileSync(new URL('../data/styles.json', import.meta.url))).cards;
const S = await serve(0); const br = await chromium.launch({ executablePath: findChrome(), args: GL_ARGS(), headless: true });
let total = 0;
for (let c = c0; c <= (c1 ?? c0); c++) {
  const st = STY.find((x) => x.card === c);
  const plan = (a.plan || `Card {n} · {first} → {b0} → P09 → P10`).replace('{n}', c).replace('{first}', st.firstShot).replace('{b0}', st.batches.find((b) => !['P09', 'P10'].includes(b)) || 'P05');
  const page = await br.newPage({ viewport: { width: w, height: h } }); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${S.url}/template/?${new URLSearchParams({ card: c, plan, scale, format: fmt, config: '/template/empty.json', fonts: 0 })}`);
  await page.waitForFunction(() => window.READY || window.FAILED, null, { timeout: 180000 });
  const res = await page.evaluate(() => {
    if (window.FAILED) return { failed: window.FAILED };
    const chk = window.CHECK(4), flat = [];
    let t = 0; for (const s of window.PLAN.shots) { const m = t + s.dur / 2; const st = window.STATS(m); if (st.sd < 2.0) flat.push(`${m.toFixed(1)}s ${s.code} sd ${st.sd.toFixed(1)}`); t += s.dur; }
    return { shots: chk.length, lost: chk.filter((x) => x.inFrame < 0.5 && !/M01|M02|M15|M16|M18|M23|A12|A13/.test(x.code)).map((x) => `${x.i + 1} ${x.code}`), flat, fixes: [...new Set(window.WARN.filter((m) => m.startsWith('shot')).map((m) => m.replace(/^shot \d+ \S+: /, '')))] };
  });
  const bad = res.failed || errs.length || res.lost?.length || res.flat?.length;
  total += bad ? 1 : 0;
  console.log(`${bad ? 'FAIL' : ' ok '} card ${String(c).padStart(2)} ${st.name.padEnd(18)} ${plan.padEnd(44)} ${res.failed ? 'BOOT ' + res.failed.slice(0, 120) : `${res.shots} shots${res.lost.length ? ' · lost: ' + res.lost.join(', ') : ''}${res.flat.length ? ' · flat: ' + res.flat.join(', ') : ''}${errs.length ? ' · errors: ' + errs.join(' | ').slice(0, 160) : ''}${res.fixes.length ? ' · auto-fixed: ' + res.fixes.join('; ') : ''}`}`);
  await page.close();
}
await br.close(); S.srv.close();
console.log(`\n${total ? total + ' card(s) need attention' : 'all cards pass'}`); process.exit(total ? 1 : 0);
