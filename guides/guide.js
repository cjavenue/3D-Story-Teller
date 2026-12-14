// 3D-Story-Teller · camera guide (director view with path lines + camera view), one segment per code.
//   open http://localhost:8173/guides/camera-guide.html?play=1    or render: node tools/video.mjs --page /guides/camera-guide.html
//   ?only=M08  shows one code;  ?card=7 changes the set
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { loadData, styleCard, resolvePalette } from '../kit/palette.js';
import { World } from '../kit/world.js';
import { paletteEnv } from '../kit/core.js';
import { shotCamera, ANGLES } from '../kit/camera.js';
import { setLineResolution } from '../kit/materials.js';
import { loadFonts } from '../kit/text.js';

const q = new URLSearchParams(location.search);
const OW = Math.round(1920 * Number(q.get('scale') || 1)), OH = Math.round(OW * 9 / 16), K = OW / 1920;
const data = await loadData(); await loadFonts();
const style = styleCard(Number(q.get('card') ?? 0)), pal = resolvePalette(q.get('palette') || style.palette);
const out = document.getElementById('out'); out.width = OW; out.height = OH; const cx = out.getContext('2d');
const gl = document.getElementById('gl'); const PW = Math.round(880 * K), PH = Math.round(495 * K); gl.width = PW * 2; gl.height = PH;
const R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(PW * 2, PH, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; setLineResolution(PW, PH);
const W = new World(pal, style, { seed: 11, env: paletteEnv(R, pal) });
W.sky({ sun: pal.light !== 'day' }); W.lights(); W.fog(1.4); W.terrain({ amp: 0.35, freq: 0.04, flatR: 14 });
W.trees(70, { area: 140, inner: 24 }); W.rocks(12, { area: 120, inner: 26 }); W.grass(260, { area: 40, inner: 9 });
const cat = W.quadruped(); W.add(cat, { ink: false });
const walkX = (tt) => -1.2 + ((tt * 0.5) % 6);
let walking = false;
W.onUpdate((tt) => { const x = walking ? walkX(tt) : 0; cat.userData.walk(tt * 6, walking ? 1 : 0.12); cat.position.set(x, W.h(x, 0), 0); });
const hero = { pos: [0, 0, 0], r: 0.6, cy: 0.55, eye: 0.8, head: 0.5, heading: Math.PI / 2, povAhead: 0.4, vel: [0.5, 0, 0], obj: cat, live: (tt) => [walkX(tt), W.h(walkX(tt), 0), 0] };
const live = hero.live;
const LIB = data.library;

// ---------------- segments
let SEG = [];
for (const a of Object.keys(LIB.angles)) SEG.push({ code: a + '+M21', kind: 'angle', key: a, dur: 2.6 });
for (const m of Object.keys(LIB.moves)) {
  const angle = { M09: 'A08', M13: 'A08', M14: 'A08', M22: 'A08', M11: 'A04', M12: 'A04', M10: 'A03', M15: 'A02', M18: 'A02', M20: 'A08', M06: 'A03', M02: 'A08', M23: 'A03', M17: 'A03' }[m] || 'A02';
  SEG.push({ code: `${angle}+${m}`, kind: 'move', key: m, dur: m === 'M18' ? 2.2 : m === 'M23' || m === 'M10' ? 3 : 4.2 });
}
if (q.get('only')) SEG = SEG.filter((s) => s.key === q.get('only'));
let t = 0; SEG.forEach((s) => { s.t0 = 0.6 + t; t += s.dur + 0.6; }); const DUR = t + 0.6;
const subjFor = (s, tt) => {
  const moving = /M13|M14/.test(s.code);
  const p = moving && live ? live(tt) : hero.pos;
  return { ...hero, pos: p, vel: moving ? hero.vel : [0, 0, 0] };
};
const rig = (s, tl) => shotCamera({ code: s.code, dur: s.dur, dir: 1, side: 1, seed: 3, subject: subjFor(s, s.t0 + tl), anchor: subjFor(s, s.t0), params: { M12: { near: 1.2 } } }, tl, { aspect: PW / PH, ground: W.h });

// ---------------- gizmos (layer 1: director only)
const giz = new THREE.Group(); W.scene.add(giz);
const lm = (c, w, o = 1, dash = false) => { const m = new LineMaterial({ color: new THREE.Color(c), linewidth: w * K, transparent: o < 1, opacity: o, dashed: dash, dashSize: 0.25, gapSize: 0.18 }); m.resolution.set(PW, PH); return m; };
const pathAll = new Line2(new LineGeometry(), lm(pal.ink, 3, 0.55)), pathDone = new Line2(new LineGeometry(), lm(pal.accent, 5));
const aim = new Line2(new LineGeometry(), lm(pal.accent2 || '#3D8BFF', 2, 0.9, true)), frus = new Line2(new LineGeometry(), lm('#1A1A1A', 3));
const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.7), new THREE.MeshBasicMaterial({ color: pal.accent }));
const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.25, 16).rotateX(Math.PI / 2).translate(0, 0, -0.45), new THREE.MeshBasicMaterial({ color: '#111' }));
body.add(lens); const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: pal.accent, transparent: true, opacity: 0.8 }));
[pathAll, pathDone, aim, frus, body, ring].forEach((o) => { giz.add(o); o.traverse((c) => c.layers.set(1)); });
const camShot = new THREE.PerspectiveCamera(35, PW / PH, 0.1, 2000), camOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000), camDir = new THREE.PerspectiveCamera(40, PW / PH, 0.1, 3000);
camDir.layers.enable(1);
const pos = (v) => v.flatMap((p) => p);
let lastSeg = null, samples = [];
function setSegment(s) {
  if (lastSeg === s) return; lastSeg = s;
  samples = []; for (let k = 0; k <= 60; k++) samples.push(rig(s, (k / 60) * s.dur));
  const P = samples.map((r) => r.pos);
  pathAll.geometry.dispose(); pathAll.geometry = new LineGeometry().setPositions(pos(P.length > 1 ? P : [P[0], P[0]]));
  W.clearCorridor(samples.map((r) => [r.pos, r.target, hero.r * 1.3]), Math.max(0.8, hero.r));
  // director camera frames path + subject
  const box = new THREE.Box3(); P.forEach((p) => box.expandByPoint(new THREE.Vector3(...p))); box.expandByPoint(new THREE.Vector3(...hero.pos)).expandByScalar(hero.r * 1.5);
  const c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
  const d = rad / Math.tan((camDir.fov * Math.PI) / 360) * 1.05, az = Math.atan2(P[0][0] - hero.pos[0], P[0][2] - hero.pos[2]) + 2.2;
  s.dir0 = { c, d, az };
}
function setRig(cam, r) {
  let C = cam;
  if (r.ortho) { C = camOrtho; const h = r.orthoH, w = h * PW / PH; Object.assign(C, { left: -w, right: w, top: h, bottom: -h }); }
  else { C.fov = r.fov; C.near = r.near; C.far = r.far; }
  C.position.set(...r.pos); C.up.set(...r.up); C.lookAt(...r.target); if (r.roll) C.rotateZ(r.roll); C.updateProjectionMatrix(); return C;
}
function frustumPts(r, len) {
  const f = new THREE.Vector3(...r.target).sub(new THREE.Vector3(...r.pos)).normalize(), up = new THREE.Vector3(...r.up);
  const rt = new THREE.Vector3().crossVectors(f, up).normalize(), u = new THREE.Vector3().crossVectors(rt, f);
  if (r.roll) { rt.applyAxisAngle(f, -r.roll); u.applyAxisAngle(f, -r.roll); }
  const th = r.ortho ? r.orthoH / len : Math.tan((r.fov * Math.PI) / 360), tw = th * PW / PH, o = new THREE.Vector3(...r.pos);
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => o.clone().addScaledVector(f, len).addScaledVector(rt, a * tw * len).addScaledVector(u, b * th * len));
  const L = []; cs.forEach((p) => L.push(o, p, p)); return [o, cs[0], cs[1], cs[2], cs[3], cs[0], o, cs[1], o.clone(), cs[2], o.clone(), cs[3]].map((v) => v.toArray());
}
const seg = (time) => SEG.find((s) => time >= s.t0 - 0.6 && time < s.t0 + s.dur) || SEG[SEG.length - 1];

// ---------------- frame
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
window.DUR = DUR;
window.render = (time) => {
  const s = seg(time); setSegment(s); const tl = Math.max(0, Math.min(s.dur, time - s.t0)), u = tl / s.dur;
  walking = /M13|M14/.test(s.code);
  const r = rig(s, tl); W.update(s.t0 + tl);
  const objYaw = r.objYaw || 0; if (hero.obj) { hero.obj.userData.y0 ??= hero.obj.rotation.y; hero.obj.rotation.y = hero.obj.userData.y0 + objYaw; }
  const sp = subjFor(s, s.t0 + tl); W.fitShadow(sp.pos, 30);
  // gizmos
  const k = Math.max(1, Math.floor(u * 60)); pathDone.geometry.dispose(); pathDone.geometry = new LineGeometry().setPositions(pos(samples.slice(0, k + 1).map((x) => x.pos).concat(samples.length < 2 ? [samples[0].pos] : [])));
  aim.geometry.dispose(); aim.geometry = new LineGeometry().setPositions([...r.pos, ...r.target]); aim.computeLineDistances();
  frus.geometry.dispose(); frus.geometry = new LineGeometry().setPositions(frustumPts(r, Math.max(1.2, s.dir0.d * 0.08)).flat());
  body.position.set(...r.pos); body.up.set(...r.up); body.lookAt(...r.target); body.rotateY(Math.PI); if (r.roll) body.rotateZ(-r.roll); body.scale.setScalar(Math.max(1, s.dir0.d * 0.045));
  ring.position.set(sp.pos[0], sp.pos[1] + 0.05, sp.pos[2]); ring.scale.setScalar(hero.r * 1.3);
  // director cam (slow drift)
  const D = s.dir0, a = D.az + Math.sin(time * 0.15) * 0.08; camDir.position.set(D.c.x + Math.sin(a) * D.d * 0.8, D.c.y + D.d * 0.62, D.c.z + Math.cos(a) * D.d * 0.8); camDir.lookAt(D.c); camDir.near = 0.1; camDir.far = D.d * 6; camDir.updateProjectionMatrix();
  // render both views
  W.scene.fog && (W.scene.fog.far = Math.max(pal.fog[2], D.d * 3), W.scene.fog.near = Math.max(pal.fog[1], D.d * 1.2));
  R.setScissorTest(true);
  R.setViewport(0, 0, PW, PH); R.setScissor(0, 0, PW, PH); R.render(W.scene, camDir);
  W.scene.fog && (W.scene.fog.near = pal.fog[1], W.scene.fog.far = pal.fog[2]);
  const C = setRig(camShot, r); R.setViewport(PW, 0, PW, PH); R.setScissor(PW, 0, PW, PH); R.render(W.scene, C);
  // compose 2D
  const bg = '#141414'; cx.fillStyle = bg; cx.fillRect(0, 0, OW, OH);
  const px = Math.round(64 * K), py = Math.round(250 * K), gap = Math.round(32 * K);
  cx.drawImage(gl, 0, 0, PW, PH, px, py, PW, PH); cx.drawImage(gl, PW, 0, PW, PH, px + PW + gap, py, PW, PH);
  if (r.blur > 0.05) { cx.globalAlpha = 0.35; for (let i = -3; i <= 3; i++) cx.drawImage(gl, PW, 0, PW, PH, px + PW + gap + i * r.blur * 18 * K, py, PW, PH); cx.globalAlpha = 1; }
  const T = (txt, x, y, size, col, w = 700, fam = 'BC, "Barlow Condensed", sans-serif', al = 'left') => { cx.font = `${w} ${Math.round(size * K)}px ${fam}`; cx.fillStyle = col; cx.textAlign = al; cx.fillText(txt, x, y); };
  const info = s.kind === 'angle' ? LIB.angles[s.key] : LIB.moves[s.key];
  const fa = ease((time - (s.t0 - 0.6)) / 0.4);
  cx.globalAlpha = fa;
  T(s.key, px, 120 * K, 96, pal.accent, 800); T(info.name.toUpperCase(), px + 190 * K, 120 * K, 64, '#F4F1EA', 800);
  T(info.what, px + 192 * K, 172 * K, 30, '#CFCAC0', 500, 'B, Barlow, sans-serif');
  T(`Use for ${info.use} · ${info.len[0]}–${info.len[1]} s${info.kind ? ' · ' + info.kind + ' move' : ''}`, px + 192 * K, 214 * K, 26, '#9A958C', 500, 'B, Barlow, sans-serif');
  T(`shot code ${s.code}`, OW - px, 120 * K, 30, '#9A958C', 600, 'B, Barlow, sans-serif', 'right');
  cx.globalAlpha = 1;
  T('DIRECTOR VIEW · camera path', px, py + PH + 44 * K, 26, '#8C877F', 700); T('CAMERA VIEW · what the shot sees', px + PW + gap, py + PH + 44 * K, 26, '#8C877F', 700);
  // legend + progress
  const ly = py + PH + 96 * K; let lx = px;
  for (const [c, l] of [[pal.accent, 'travelled path'], [pal.ink, 'full path'], [pal.accent2 || '#3D8BFF', 'aim line'], ['#1A1A1A', 'frustum']]) { cx.fillStyle = '#5A5650'; cx.fillRect(lx - 2 * K, ly - 12 * K, 44 * K, 12 * K); cx.fillStyle = c; cx.fillRect(lx, ly - 10 * K, 40 * K, 8 * K); T(l, lx + 52 * K, ly, 24, '#B9B4AA', 500, 'B, Barlow, sans-serif'); lx += 250 * K; }
  const bx = px + PW + gap, bw = PW; cx.fillStyle = '#2A2A2A'; cx.fillRect(bx, ly - 12 * K, bw, 10 * K); cx.fillStyle = pal.accent; cx.fillRect(bx, ly - 12 * K, bw * u, 10 * K);
  T(`${tl.toFixed(1)} / ${s.dur.toFixed(1)} s`, bx + bw, ly + 30 * K, 22, '#8C877F', 500, 'B, Barlow, sans-serif', 'right');
  const inB = Object.entries(LIB.batches).filter(([, b]) => b.steps.some(([c]) => c.split('+').includes(s.key))).map(([k, b]) => `${k} ${b.name}`);
  T(inB.length ? 'In batches: ' + inB.join(' · ') : 'Pair it with any ' + (s.kind === 'angle' ? 'move (M01–M23)' : 'angle (A01–A14)'), px, OH - 84 * K, 26, '#CFCAC0', 500, 'B, Barlow, sans-serif');
  T(s.kind === 'move' && info.kind === 'small' ? 'Small extra: may ride on one main move (rule 1).' : s.key === 'M18' ? 'Starts at full speed: the only move with no ease (rule 2).' : 'Ease in and out; keep the direction of the previous shot (rules 2–3).', px, OH - 44 * K, 24, '#8C877F', 500, 'B, Barlow, sans-serif');
  T('3D-Story-Teller · camera library', OW - px, OH - 44 * K, 22, '#5E5A54', 600, 'B, Barlow, sans-serif', 'right');
};
window.PLAN = { shots: SEG.map((s) => ({ code: s.code, dur: s.dur + 0.6 })), dur: DUR, warnings: [] };
window.WARN = []; window.TEXTS_AT = () => [];
window.render(0.7); window.READY = true;
if (q.get('play') === '1') { const t0 = performance.now(); const loop = () => { window.render(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; loop(); }
