// Contact sheet: every style card rendered with its own first shot.  node tools/cards_sheet.mjs [--scale 0.3] [--out guides/style-cards.jpg] [--cards 0-18] [--format 16:9]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import { findChrome, GL_ARGS, args } from './browser.mjs';
import { FORMAT_SIZE } from './formats.mjs';

const a = args(); const scale = Number(a.scale || 0.3), fmt = a.format || '16:9';
const [w, h] = FORMAT_SIZE(fmt, scale);
const [c0, c1] = String(a.cards || '0-18').split('-').map(Number);
const S = await serve(0); const browser = await chromium.launch({ executablePath: findChrome(), args: GL_ARGS(), headless: true });
const tmp = fs.mkdtempSync('/tmp/cards-'); const files = [];
const styles = JSON.parse(fs.readFileSync(new URL('../data/styles.json', import.meta.url))).cards;
for (let c = c0; c <= (c1 ?? c0); c++) {
  const st = styles.find((x) => x.card === c);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.log(`  card ${c} pageerror:`, e.message));
  const q = new URLSearchParams({ card: c, plan: (a.plan || st.firstShot) + ':4', scale, format: fmt, config: '/template/empty.json', title: '' });
  await page.goto(`${S.url}/template/?${q}`);
  await page.waitForFunction(() => window.READY || window.FAILED, null, { timeout: 120000 });
  const fl = await page.evaluate(() => window.FAILED); if (fl) { console.log('card', c, 'FAILED', fl.slice(0, 600)); await page.close(); continue; }
  const tt = Number(a.t || 2.2);
  const b64 = await page.evaluate((t) => { window.render(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.9).split(',')[1]; }, tt);
  const f = path.join(tmp, `card${String(c).padStart(2, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(b64, 'base64')); files.push([f, `${c}. ${st.name} · ${st.firstShot}`]);
  const warn = await page.evaluate(() => window.WARN); if (warn.length) console.log(`card ${c}:`, warn.join(' | '));
  await page.close(); console.log('card', c, 'ok');
}
await browser.close(); S.srv.close();
// label + tile with ffmpeg (drawtext) via python/opencv if available
const out = a.out || 'guides/style-cards.jpg'; fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(tmp + '/list.json', JSON.stringify(files));
execFileSync('python3', [new URL('./tile.py', import.meta.url).pathname, tmp + '/list.json', out, String(a.cols || 4)], { stdio: 'inherit' });
console.log('wrote', out);
