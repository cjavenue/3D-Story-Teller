// 3D-Story-Teller · 2D text layer (drawn into the stage overlay, composited after the grade)
// Items: {type:'title'|'tag'|'caption'|'card'|'plate'|'data'|'chapter', t0, t1, ...}
//   title  {text, sub?, pos:'center'|'top'|'bottom'}
//   tag    {head, sub?, anchor:[x,y,z] (3D) | at:[x,y] (px), side:1|-1}
//   caption{text}           (or pass captions[] separately)
//   plate  {text, sub?}     B14 title plate, centred, calm
//   data   {title, rows:[[label,value,max]], unit?}  B10 data card
//   chapter{n, text}
// Everything is clamped to the format's focus area. TEXTS() returns boxes for tools/readcheck.mjs.
import * as THREE from 'three';

const FONT = { head: '"BC", "Barlow Condensed", "Arial Narrow", sans-serif', body: '"B", "Barlow", "Helvetica Neue", Arial, sans-serif' };
export async function loadFonts(base = '/node_modules/@fontsource/') {
  const faces = [['B', 'barlow/files/barlow-latin-500-normal.woff2', 500], ['B', 'barlow/files/barlow-latin-600-normal.woff2', 600], ['B', 'barlow/files/barlow-latin-700-normal.woff2', 700],
    ['BC', 'barlow-condensed/files/barlow-condensed-latin-600-normal.woff2', 600], ['BC', 'barlow-condensed/files/barlow-condensed-latin-700-normal.woff2', 700], ['BC', 'barlow-condensed/files/barlow-condensed-latin-800-normal.woff2', 800]];
  const jobs = faces.map(async ([fam, f, w]) => { try { const ff = new FontFace(fam, `url(${base}${f})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); return true; } catch { return false; } });
  const ok = await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(() => r(null), 4000))]);
  if (!ok || ok.includes(false)) console.warn('[text] some fonts missing, using fallbacks');
}

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const fade = (t, t0, t1, fi = 0.35, fo = 0.3) => Math.min(ease((t - t0) / fi), ease((t1 - t) / fo));

export class TextLayer {
  constructor(stage, pal) { this.S = stage; this.ctx = stage.octx; this.pal = pal; this.F = stage.F; this.items = []; this.caps = []; this.boxes = []; this.sx = stage.W / stage.F.w; }
  add(item) { this.items.push(item); return this; }
  captions(list) { this.caps = list; return this; }
  draw(t, camera) {
    const c = this.ctx, s = this.sx; this.boxes = [];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.S.W, this.S.H); c.setTransform(s, 0, 0, s, 0, 0);
    for (const it of this.items) { if (t < it.t0 || t > it.t1) continue; const a = fade(t, it.t0, it.t1); if (a <= 0.01) continue; this[it.type]?.(it, a, t, camera); }
    const cap = this.caps.find((k) => t >= k.t0 && t <= k.t1); if (cap) this.caption(cap, fade(t, cap.t0, cap.t1, 0.15, 0.15));
  }
  _box(text, x, y, w, h, a) { if (a > 0.55) this.boxes.push({ text, x, y, w, h, a }); }
  _clamp(x, y, w, h) { const f = this.F.focus; return [Math.min(Math.max(x, f.x0), f.x1 - w), Math.min(Math.max(y, f.y0), f.y1 - h)]; }
  _halo(text, x, y, size, fill, halo) {
    const c = this.ctx; c.lineJoin = 'round';
    c.shadowColor = halo; c.shadowBlur = size * 0.35; c.lineWidth = size * 0.16; c.strokeStyle = halo; c.strokeText(text, x, y);
    c.shadowBlur = 0; c.fillStyle = fill; c.fillText(text, x, y);
  }
  _fit(text, font, max) { const c = this.ctx; let sz = font.size; do { c.font = `${font.w} ${sz}px ${font.fam}`; if (c.measureText(text).width <= max) break; sz -= 2; } while (sz > font.min); return sz; }

  title(it, a) {
    const c = this.ctx, f = this.F.focus, W = f.x1 - f.x0, p = this.pal;
    const size = this._fit(it.text, { w: 800, size: it.size || (this.F.w > this.F.h ? 104 : 96), fam: FONT.head, min: 48 }, W);
    c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const yy = { top: f.y0 + size, center: (f.y0 + f.y1) / 2, bottom: f.y1 - size * 0.9 }[it.pos || 'center'] + (1 - ease(a)) * 22;
    const dark = it.dark ?? true;
    this._halo(it.text, (f.x0 + f.x1) / 2, yy, size, dark ? p.ink : p.paper, dark ? p.paper : p.ink);
    if (it.sub) { c.font = `600 ${Math.round(size * 0.36)}px ${FONT.body}`; this._halo(it.sub, (f.x0 + f.x1) / 2, yy + size * 0.62, size * 0.36, dark ? p.ink : p.paper, dark ? p.paper : p.ink); }
    this._box(it.text, (f.x0 + f.x1) / 2 - W / 2, yy - size, W, size * 1.3, a); c.globalAlpha = 1;
  }
  plate(it, a) { this.title({ ...it, pos: 'center', size: it.size || 120 }, a); }
  chapter(it, a) {
    const c = this.ctx, f = this.F.focus, p = this.pal; c.globalAlpha = a; c.textAlign = 'left';
    c.font = `800 150px ${FONT.head}`; this._halo(String(it.n).padStart(2, '0'), f.x0, f.y0 + 140, 150, p.accent, p.paper);
    c.font = `700 56px ${FONT.head}`; this._halo(it.text, f.x0 + 8, f.y0 + 210, 56, p.ink, p.paper); c.globalAlpha = 1;
    this._box(it.text, f.x0, f.y0, 600, 220, a);
  }
  tag(it, a, t, camera) {
    const c = this.ctx, p = this.pal; let ax, ay;
    if (it.anchor && camera) { const v = new THREE.Vector3(...it.anchor).project(camera); if (v.z > 1) return; ax = (v.x * 0.5 + 0.5) * this.F.w; ay = (-v.y * 0.5 + 0.5) * this.F.h; }
    else [ax, ay] = it.at || [this.F.w / 2, this.F.h / 2];
    c.font = `700 38px ${FONT.head}`; const w1 = c.measureText(it.head).width; c.font = `500 27px ${FONT.body}`; const w2 = it.sub ? c.measureText(it.sub).width : 0;
    const w = Math.max(w1, w2) + 52, h = it.sub ? 92 : 58, side = it.side ?? 1;
    let [x, y] = this._clamp(ax + side * 90 - (side < 0 ? w : 0), ay - 140, w, h);
    c.globalAlpha = a;
    c.strokeStyle = p.paper; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay); c.lineTo(x + (side > 0 ? 0 : w), y + h / 2); c.stroke();
    c.fillStyle = p.paper; c.beginPath(); c.arc(ax, ay, 7, 0, 7); c.fill(); c.fillStyle = p.accent; c.beginPath(); c.arc(ax, ay, 4, 0, 7); c.fill();
    c.globalAlpha = a * 0.88; c.fillStyle = p.paper; c.fillRect(x, y, w, h); c.globalAlpha = a; c.fillStyle = p.accent; c.fillRect(x, y, 9, h);
    c.textAlign = 'left'; c.fillStyle = p.ink; c.font = `700 38px ${FONT.head}`; c.fillText(it.head, x + 26, y + 44);
    if (it.sub) { c.font = `500 27px ${FONT.body}`; c.fillText(it.sub, x + 26, y + 78); }
    c.globalAlpha = 1; this._box(it.head, x, y, w, h, a);
  }
  data(it, a) {
    const c = this.ctx, p = this.pal, f = this.F.focus, rows = it.rows || [];
    const w = Math.min(760, f.x1 - f.x0), h = 110 + rows.length * 70; const [x, y] = this._clamp(it.x ?? f.x1 - w, it.y ?? f.y0, w, h);
    c.globalAlpha = a * 0.92; c.fillStyle = p.paper; c.fillRect(x, y, w, h); c.globalAlpha = a;
    c.fillStyle = p.ink; c.textAlign = 'left'; c.font = `800 46px ${FONT.head}`; c.fillText(it.title, x + 32, y + 64);
    rows.forEach(([label, val, max], i) => {
      const yy = y + 110 + i * 70, bw = w - 64, k = Math.min(1, ease(a)) * (val / (max || Math.max(...rows.map((r) => r[1])) || 1));
      c.font = `600 27px ${FONT.body}`; c.fillStyle = p.ink; c.fillText(label, x + 32, yy);
      c.fillStyle = p.ground[1]; c.fillRect(x + 32, yy + 12, bw, 22); c.fillStyle = p.accent; c.fillRect(x + 32, yy + 12, bw * k, 22);
      c.textAlign = 'right'; c.font = `700 30px ${FONT.head}`; c.fillText(`${Math.round(val * Math.min(1, ease(a)))}${it.unit || ''}`, x + w - 32, yy); c.textAlign = 'left';
    });
    c.globalAlpha = 1; this._box(it.title, x, y, w, h, a);
  }
  caption(it, a) {
    const c = this.ctx, p = this.pal, F = this.F;
    const size = this._fit(it.text, { w: 600, size: F.capSize, fam: FONT.body, min: 34 }, F.capW);
    c.globalAlpha = a; c.textAlign = 'center'; c.font = `600 ${size}px ${FONT.body}`;
    this._halo(it.text, F.w / 2, F.capY, size, it.color || p.paper, p.ink);
    c.globalAlpha = 1; const w = c.measureText(it.text).width; this._box(it.text, F.w / 2 - w / 2, F.capY - size, w, size * 1.3, a);
  }
}
