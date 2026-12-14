// Film entry. Edit film.json (next to index.html) or override with URL params for quick tests:
//   ?card=7&plan=P01→P09→P10&palette=card07%2Bgolden&format=9:16&scale=0.5&play=1
import { makeFilm } from '../../kit/film.js';

const q = new URLSearchParams(location.search);
let cfg = {};
try { const r = await fetch(q.get('config') || './film.json'); if (r.ok) cfg = await r.json(); } catch {}
for (const k of ['card', 'scale', 'seed']) if (q.has(k)) cfg[k] = Number(q.get(k));
for (const k of ['plan', 'palette', 'format', 'atmos', 'title']) if (q.has(k)) cfg[k] = q.get(k);
if (q.has('plan')) delete cfg.shots;
if (q.get('fonts') === '0') cfg.fonts = false;

try {
  const film = await makeFilm(document.getElementById('c'), cfg);
  if (q.get('play') === '1') { const t0 = performance.now(); const loop = () => { window.render(((performance.now() - t0) / 1000) % window.DUR); requestAnimationFrame(loop); }; loop(); }
} catch (e) { console.error('[film] failed to start', e); window.FAILED = String(e && e.stack || e); }
