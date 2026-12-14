// Headless Chrome with software GL (SwiftShader) — works on machines with no GPU.
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const CANDIDATES = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
export function findChrome() {
  const c = CANDIDATES.find((p) => p && fs.existsSync(p));
  if (c) return c;
  try { return chromium.executablePath(); } catch { return null; }
}
export const GL_ARGS = (angle = process.env.ST_ANGLE || 'swiftshader') => [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--no-sandbox'];

// open(pagePath, {query, w, h}) -> {page, close}
export async function open(pagePath = '/template/', { query = {}, w = 1920, h = 1080, timeout = 180000, server } = {}) {
  const exe = findChrome(); if (!exe) throw new Error('No Chrome found. Set CHROME=/path/to/chrome');
  const S = server || await serve(0);
  const browser = await chromium.launch({ executablePath: exe, args: GL_ARGS(), headless: true });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const logs = [];
  page.on('console', (m) => { const t = m.text(); logs.push(`[${m.type()}] ${t}`); if (process.env.ST_VERBOSE || m.type() === 'error') console.log('  page:', t); });
  page.on('pageerror', (e) => { logs.push('[pageerror] ' + e.message); console.log('  pageerror:', e.message); });
  const qs = new URLSearchParams(query).toString();
  await page.goto(`${S.url}${pagePath}${qs ? '?' + qs : ''}`);
  await page.waitForFunction(() => window.READY === true || window.FAILED, null, { timeout, polling: 250 });
  const failed = await page.evaluate(() => window.FAILED);
  if (failed) throw new Error('page failed: ' + failed);
  return { page, logs, browser, server: S, close: async () => { await browser.close(); if (!server) S.srv.close(); } };
}

// grab the canvas as JPEG/PNG bytes at time t
export async function frameAt(page, t, type = 'image/jpeg', q = 0.92) {
  const b64 = await page.evaluate(([t, type, q]) => { window.render(t); return document.querySelector('canvas').toDataURL(type, q).split(',')[1]; }, [t, type, q]);
  return Buffer.from(b64, 'base64');
}
export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; o[k] = v; } else o._.push(a); }
  return o;
}
