// 3D-Story-Teller · palettes
// resolvePalette('card07'), resolvePalette('card07+golden'), resolvePalette('mood03+night+monsoon')
import * as THREE from 'three';

let DATA = null, STYLES = null, LIB = null;
const base = new URL('../data/', import.meta.url);

export async function loadData() {
  if (DATA) return { palettes: DATA, styles: STYLES, library: LIB };
  const get = async (f) => { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error('missing data/' + f); return r.json(); };
  [DATA, STYLES, LIB] = await Promise.all([get('palettes.json'), get('styles.json'), get('camera_library.json')]);
  return { palettes: DATA, styles: STYLES, library: LIB };
}
export function setData(d) { DATA = d.palettes; STYLES = d.styles; LIB = d.library; }
export const styleCard = (n) => STYLES.cards.find((c) => c.card === Number(n)) || STYLES.cards[0];
export const library = () => LIB;

const C = (h) => new THREE.Color(h);
function mixHex(a, b, t) { return '#' + C(a).lerp(C(b), t).getHexString(); }

export function resolvePalette(spec = 'card00') {
  const [id, ...tf] = String(spec).split('+');
  const src = DATA.palettes[id];
  if (!src) { console.warn('[palette] unknown', id, '- using card00'); return resolvePalette('card00'); }
  const p = JSON.parse(JSON.stringify(src));
  p.id = spec; p.grade = { expo: 1, sat: 1, contrast: 1, lift: '#000000', hi: '#FFFFFF', hiAmt: 0, vig: 0.2, bloom: 0, grain: 0, ...p.grade };
  p.atmos = null;
  for (const name of tf) {
    const T = DATA.transforms[name];
    if (!T) { console.warn('[palette] unknown transform', name); continue; }
    p.key[0] = mixHex(p.key[0], T.keyTint, 0.7);
    p.key[1] *= T.keyMul;
    if (T.keyDir) p.key[2] = T.keyDir;
    const [h, z, a] = T.skyBlend;
    p.sky = [mixHex(p.sky[0], h, a), mixHex(p.sky[1], z, a)];
    p.fog[0] = mixHex(p.fog[0], T.fogBlend[0], T.fogBlend[1]);
    p.grade.sat *= T.sat; p.grade.expo *= T.expo; p.grade.bloom = Math.max(p.grade.bloom, T.bloom);
    if (T.fillMul) p.fill[2] *= T.fillMul;
    if (T.atmos) p.atmos = T.atmos;
    p.name += ' · ' + T.name;
  }
  return p;
}

export function listPalettes() { return Object.keys(DATA.palettes); }
export function listTransforms() { return Object.keys(DATA.transforms).filter((k) => !k.startsWith('_')); }

// WCAG contrast (used by guard + palette_check)
export function contrast(a, b) {
  const L = (h) => { const c = C(h); const f = (v) => v; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  // THREE.Color stores linear after ColorManagement; convert from sRGB hex manually
  const lin = (h) => { const n = parseInt(h.slice(1), 16); const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]; };
  const x = lin(a), y = lin(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const hexToLift = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
