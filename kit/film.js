// 3D-Story-Teller · film engine
// const film = await makeFilm(canvas, config)   — see template/js/main.js and references/film-config.md
// Exposes on window: DUR, READY, render(t), EV, TEXTS(), CAMTRACK(fps), WARN, PLAN
import * as THREE from 'three';
import { loadData, styleCard, resolvePalette, library } from './palette.js';
import { Stage, paletteEnv } from './core.js';
import { buildWorld } from './world.js';
import { exportSet } from './export.js';
import { shotCamera, layoutShots, activeAt, parseCode, TRANS_ID } from './camera.js';
import { planShots, CARD_ATMOS } from './plan.js';
import { atmosphere, routeLine, timeLapse, silhouette, hands, beforeAfter, occluder } from './broll.js';
import { TextLayer, loadFonts } from './text.js';

export async function makeFilm(canvas, cfg) {
  const t0 = performance.now();
  const data = await loadData();
  if (cfg.fonts !== false) await loadFonts(cfg.fontBase);
  const style = styleCard(cfg.card ?? 0);
  const pal = resolvePalette(cfg.palette || style.palette);
  const stage = new Stage({ canvas, format: cfg.format || '16:9', scale: cfg.scale ?? 1, pal, samples: cfg.samples ?? 4 });
  stage.renderer.localClippingEnabled = true;
  const WARN = [];
  const warn = (m) => { if (!WARN.includes(m)) { WARN.push(m); console.warn('[film]', m); } };

  // ---------------- plan
  let plan;
  if (cfg.plan) plan = planShots(cfg.plan, data.library, data.styles, { card: style.card });
  else plan = planShots((cfg.shots || []).map((s) => `${s.trans ? s.trans + ' → ' : ''}${s.code}${s.dur ? ':' + s.dur : ''}`).join(' → ') || style.firstShot, data.library, data.styles, { card: style.card });
  plan.warnings.forEach(warn);
  // merge per-shot extras (set, subject, params, text) from cfg.shots by index
  (cfg.shots || []).forEach((s, i) => { if (plan.shots[i]) Object.assign(plan.shots[i], { set: s.set, subject: s.subject, params: s.params, look: s.look, path: s.path }); });
  const lay = layoutShots(plan.shots);

  // ---------------- sets
  const needsEnv = ['gloss', 'metal', 'glass', 'wet', 'clay'].includes(style.surface);
  const env = needsEnv ? paletteEnv(stage.renderer, pal) : null;
  const setCfg = { main: {}, ...(cfg.sets || {}) };
  const sets = {};
  for (const [id, sc] of Object.entries(setCfg)) {
    const st = sc.card != null ? styleCard(sc.card) : style;
    const pl = sc.palette ? resolvePalette(sc.palette) : (sc.card != null ? resolvePalette(st.palette) : pal);
    const W = buildWorld(st, pl, { seed: cfg.seed ?? 7, env: sc.card != null ? paletteEnv(stage.renderer, pl) : env, world: sc.world });
    if (typeof sc.build === 'function') sc.build(W, THREE);
    const atm = sc.atmos ?? cfg.atmos ?? 'auto';
    const kind = atm === 'auto' ? (pl.atmos || CARD_ATMOS[st.card]) : atm;
    if (kind) W.atmos = atmosphere(W, kind, { center: W.subjects.hero.pos, area: Math.max(20, W.subjects.hero.r * 12) });
    if (W.atmos) W.atmos.userData.setPx(stage.H);
    sets[id] = W;
  }
  const S = (shot) => sets[shot.set || 'main'] || sets.main;

  // ---------------- per-shot bindings
  const subjAt = (W, name, t) => {
    const s = W.subjects[name] || W.subjects.hero;
    const pos = s.live ? s.live(t) : s.pos;
    return { ...s, pos };
  };
  const text = new TextLayer(stage, pal);
  (cfg.texts || []).forEach((it) => text.add(it));
  if (cfg.captions) text.captions(cfg.captions);
  const EV = [];
  for (const sh of lay.shots) {
    const W = S(sh), { moves, broll } = parseCode(sh.code);
    sh.subject = sh.subject || (broll.includes('B01') || broll.includes('B04') ? (W.subjects.detail ? 'detail' : 'hero') : 'hero');
    sh.fx = [];
    if (broll.includes('B05')) { const tl = timeLapse(W); sh.fx.push({ on: (u) => tl.update(u), off: () => tl.reset() }); }
    if (broll.includes('B08')) {
      const obj = W.subjects[sh.subject]?.obj; const sil = obj ? silhouette(W, obj) : null;
      sh.fx.push({ on: () => { sil?.set(true); }, off: () => sil?.set(false) });
      if (!obj) warn(`B08 silhouette: subject "${sh.subject}" has no object, used back-light only`);
    }
    if (broll.includes('B09')) {
      const h = W.subjects.hero; const pts = cfg.broll?.B09?.points || autoRoute(h);
      const rl = routeLine(W, pts, { color: pal.accent, width: Math.max(0.08, h.r * 0.08) });
      rl.visible = false;
      const c = rl.userData.curve, box = new THREE.Box3().setFromPoints(c.getPoints(30)), ctr = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
      W.subjects['route' + sh.i] = { pos: [ctr.x, ctr.y, ctr.z], r: r * 0.8, cy: 0, eye: 0, heading: 0, vel: [0, 0, 0] };
      sh.subject = 'route' + sh.i;
      sh.fx.push({ on: (u) => { rl.visible = true; rl.userData.update(u * 1.15); }, off: () => { rl.visible = false; } });
      EV.push({ t: sh.t0 + sh.dur * 0.87, type: 'pin' });
    }
    if (broll.includes('B10')) {
      const d = sh.data || cfg.broll?.B10;
      if (d) { text.add({ type: 'data', t0: sh.t0 + 0.2, t1: sh.t1 - 0.1, ...d }); EV.push({ t: sh.t0 + 0.3, type: 'blip' }); }
      else warn(`B10 data overlay at ${sh.t0.toFixed(1)}s has no data — add broll.B10 {title, rows}. Never invent figures.`);
    }
    if (broll.includes('B14')) {
      const p = sh.plate || cfg.broll?.B14 || (cfg.title ? { text: cfg.title, sub: cfg.subtitle } : null);
      if (p) { text.add({ type: 'plate', t0: Math.max(0, sh.t0 - 0.5), t1: sh.t1 + 0.4, ...p }); EV.push({ t: sh.t0 + 0.2, type: 'chime' }); }
      else warn(`B14 title plate at ${sh.t0.toFixed(1)}s has no text — set cfg.title or broll.B14`);
    }
    if (broll.includes('B02') && !sh.subjectSet) {
      // pattern / texture: look down on the densest patch of instanced vegetation near the hero
      const h = W.subjects.hero, P = []; const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
      for (const im of W.clearables) for (let k = 0; k < im.count; k += Math.max(1, Math.floor(im.count / 400))) { im.getMatrixAt(k, m4); v.setFromMatrixPosition(m4); if (Math.hypot(v.x - h.pos[0], v.z - h.pos[2]) < 45) P.push([v.x, v.y, v.z]); }
      if (P.length > 8) {
        let best = P[0], bn = -1; for (const p of P) { let n = 0; for (const q of P) if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 4) n++; if (n > bn) { bn = n; best = p; } }
        W.subjects['pattern' + sh.i] = { pos: best, r: 3.5, cy: 0.5, eye: 0.5, heading: 0, vel: [0, 0, 0] }; sh.subject = 'pattern' + sh.i;
      }
    }
    if (broll.includes('B07')) {
      const h = W.subjects.hero, hg = hands(W); const s = Math.max(0.6, h.r * 0.5);
      hg.scale.setScalar(s); hg.position.set(h.pos[0], h.pos[1] + h.cy * 0.6, h.pos[2] + h.r * 1.4); hg.visible = false; W.scene.add(hg);
      W.subjects['hands' + sh.i] = { pos: hg.position.toArray(), r: 0.5 * s, cy: 0, eye: 0, heading: Math.PI, vel: [0, 0, 0] };
      sh.subject = 'hands' + sh.i;
      sh.fx.push({ on: () => { hg.visible = true; }, off: () => { hg.visible = false; } });
    }
    if (broll.includes('B13')) {
      const obj = W.subjects.hero.obj;
      if (obj && !obj.userData.ba) {
        const after = obj.clone(true); after.traverse((c) => { if (c.isMesh && !c.userData.isOutline) { c.material = c.material.clone(); c.material.color?.set(pal.accent2); } });
        obj.parent.add(after); obj.userData.ba = beforeAfter(W, obj, after, { center: W.subjects.hero.pos, span: W.subjects.hero.r * 4 });
        obj.userData.after = after; after.visible = false;
      }
      if (obj) sh.fx.push({ on: (u) => { obj.userData.after.visible = true; obj.userData.ba.update(u); }, off: () => { if (obj.userData.after) { obj.userData.after.visible = false; obj.userData.ba.update(-10); } } });
      else warn('B13 before→after needs a hero object');
    }
    if (moves.includes('M16')) sh.needsOcc = true;
    if (moves.includes('M18') || sh.trans === 'T05') EV.push({ t: sh.t0, type: 'whip' });
    if (sh.i && sh.trans && !['T01', 'T15'].includes(sh.trans)) EV.push({ t: sh.t0, type: 'swell' });
  }

  // rig for a shot at absolute time t
  const rigAt = (sh, t) => {
    const W = S(sh); const tl = t - sh.t0;
    const spec = { ...sh, subject: subjAt(W, sh.subject, t), anchor: subjAt(W, sh.subject, sh.t0) };
    const r = shotCamera(spec, tl, { aspect: stage.aspect, ground: W.h });
    if (r.warn.length) r.warn.forEach((m) => warn(`shot ${sh.i + 1} ${sh.code}: ${m}`));
    return r;
  };
  // occluders + corridor clearing
  for (const sh of lay.shots) {
    const W = S(sh);
    if (sh.needsOcc) { const r0 = rigAt(sh, sh.t0); sh.occ = occluder(W, r0.occluder); if (sh.occ) sh.occ.visible = false; }
    const segs = [];
    for (let k = 0; k <= 6; k++) { const t = sh.t0 + sh.dur * k / 6, r = rigAt(sh, t), s = subjAt(W, sh.subject, t); segs.push([r.pos, [s.pos[0], s.pos[1] + s.cy, s.pos[2]], s.r * 1.3]); }
    const n = W.clearCorridor(segs, Math.max(0.8, W.subjects.hero.r * 0.6));
    if (n) console.info(`[film] shot ${sh.i + 1}: cleared ${n} instances from the camera corridor`);
  }

  // ---------------- guards: camera never ends up inside a wall, fog never swallows the subject
  const ray = new THREE.Raycaster(), _sph = new THREE.Sphere();
  for (const W of Object.values(sets)) {
    W.blockers = [];
    W.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.isOutline && o !== W.ground && o !== W.skyMesh && !o.isLineSegments2 && o.geometry?.boundingSphere !== undefined) W.blockers.push(o); });
    W.baseFog = W.scene.fog ? [W.scene.fog.near, W.scene.fog.far] : null;
  }
  const guardRig = (W, rig, sp, sh) => {
    const c = new THREE.Vector3(sp.pos[0], sp.pos[1] + sp.cy, sp.pos[2]), p = new THREE.Vector3(...rig.pos);
    const dir = p.clone().sub(c), dist = dir.length(); dir.normalize();
    if (!rig.occluder && W.blockers.length && dist > sp.r * 1.05) {
      ray.set(c.clone().addScaledVector(dir, sp.r * 1.05), dir); ray.far = dist - sp.r * 1.05;
      const sides = W.blockers.map((b) => { const m = b.material, o = m.side; m.side = THREE.DoubleSide; return [m, o]; }); // back faces count: camera inside a rock
      const own = sp.obj; const hits0 = ray.intersectObjects(W.blockers, false); sides.forEach(([m, o]) => { m.side = o; });
      const hits = hits0.filter((h) => {
        let o = h.object; while (o) { if (o === own) return false; o = o.parent; }
        const g = h.object.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        if (_sph.copy(g.boundingSphere).applyMatrix4(h.object.matrixWorld).containsPoint(c)) return false; // the subject itself (or its base)
        return h.object.visible;
      });
      if (hits.length) {
        const k = Math.max(sp.r * 1.2, hits[0].distance + sp.r * 1.05 - 0.25);
        const np = c.clone().addScaledVector(dir, k); const delta = np.clone().sub(p);
        rig.pos = np.toArray(); rig.target = [rig.target[0] + delta.x, rig.target[1] + delta.y, rig.target[2] + delta.z];
        warn(`shot ${sh.i + 1} ${sh.code}: camera was behind a wall/object — pulled in front of it`);
      }
    }
    if (W.baseFog) { const need = new THREE.Vector3(...rig.pos).distanceTo(c); const [n0, f0] = W.baseFog; const k = Math.max(1, need / (f0 * 0.42)); W.scene.fog.near = n0 * k; W.scene.fog.far = f0 * k; }
  };

  // ---------------- render
  const turntable = new Map();
  const prep = (sh, t) => {
    const W = S(sh), rig = rigAt(sh, t), u = (t - sh.t0) / sh.dur;
    W.update(t);
    for (const s2 of lay.shots) if (S(s2) === W) { if (s2.occ) s2.occ.visible = s2 === sh; }
    for (const fx of sh.fx) fx.on(Math.max(0, Math.min(1, u)));
    const subj = W.subjects[sh.subject];
    if (subj?.obj && rig.objYaw) { if (!turntable.has(subj.obj)) turntable.set(subj.obj, subj.obj.rotation.y); subj.obj.rotation.y = turntable.get(subj.obj) + rig.objYaw; }
    const sp = subjAt(W, sh.subject, t); guardRig(W, rig, sp, sh);
    const d = Math.hypot(rig.pos[0] - sp.pos[0], rig.pos[1] - sp.pos[1], rig.pos[2] - sp.pos[2]);
    W.fitShadow([sp.pos[0], sp.pos[1], sp.pos[2]], Math.min(140, Math.max(sp.r * 3, d * 0.7)));
    return { scene: W.scene, rig };
  };
  const unprep = (sh) => { for (const fx of sh.fx) fx.off(); const subj = S(sh).subjects[sh.subject]; if (subj?.obj && turntable.has(subj.obj)) subj.obj.rotation.y = turntable.get(subj.obj); };
  const fadeIn = cfg.fadeIn ?? 0.6, fadeOut = cfg.fadeOut ?? 0.9;
  stage.final.u.fadeCol.value.set(cfg.fadeColor || pal.ink);

  const render = (t) => {
    t = Math.max(0, Math.min(lay.dur - 1e-4, t));
    const act = activeAt(lay, t);
    for (const sh of lay.shots) if (sh !== act.a && sh !== act.b) unprep(sh);
    const A = prep(act.a, t);
    let B = null;
    if (act.b) { if (S(act.b) === S(act.a)) { const rB = rigAt(act.b, t); guardRig(S(act.b), rB, subjAt(S(act.b), act.b.subject, t), act.b); B = { scene: A.scene, rig: rB }; } else B = prep(act.b, t); }
    text.draw(t, stage.applyCam(A.rig, 0));
    stage.final.u.fade.value = Math.max(0, 1 - t / fadeIn, 1 - (lay.dur - t) / fadeOut) ** 1.5;
    const ok = stage.frame(A, B, { id: TRANS_ID[act.type] ?? 1, mix: act.mix, dir: act.b?.dir ?? 1 }, t);
    if (!ok) warn('frame skipped: WebGL context lost');
    return ok;
  };

  // ---------------- contract
  const W0 = window;
  W0.DUR = lay.dur; W0.render = render; W0.EV = EV.sort((a, b) => a.t - b.t); W0.WARN = WARN; W0.PLAN = { ...plan, shots: lay.shots.map(({ fx, occ, ...s }) => s) };
  W0.TEXTS = () => text.boxes;
  W0.TEXTS_AT = (t) => { const act = activeAt(lay, t); text.draw(t, stage.applyCam(rigAt(act.a, t), 0)); return text.boxes; };
  W0.CAMTRACK = (fps = 24) => {
    const out = [];
    for (let f = 0; f <= Math.floor(lay.dur * fps); f++) {
      const t = f / fps, act = activeAt(lay, t), r = rigAt(act.a, t);
      out.push({ f, t: +t.toFixed(4), shot: act.a.i, pos: r.pos, target: r.target, up: r.up, fov: r.fov, roll: r.roll, ortho: r.ortho, orthoH: r.orthoH, focus: r.focus, aperture: r.aperture, mix: act.b ? act.mix : 0, trans: act.b ? act.type : null });
    }
    return { fps, format: stage.format, w: stage.W, h: stage.H, card: style.card, palette: pal.id, shots: W0.PLAN.shots, frames: out };
  };
  // per-shot health check used by tools/preflight.mjs
  W0.CHECK = (n = 5) => lay.shots.map((sh) => {
    let inFrame = 0; const ws = [];
    for (let k = 0; k < n; k++) { const t = sh.t0 + sh.dur * (k + 0.5) / n, r = rigAt(sh, t); guardRig(S(sh), r, subjAt(S(sh), sh.subject, t), sh); if (r.inFrame) inFrame++; ws.push(...r.warn); }
    return { i: sh.i, code: sh.code, t0: sh.t0, dur: sh.dur, inFrame: inFrame / n, warn: [...new Set(ws)] };
  });
  W0.STATS = (t) => { // luminance stats of the final frame (blank / blown-out detection)
    render(t); const c = document.createElement('canvas'); c.width = 96; c.height = Math.round(96 / stage.aspect);
    const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data;
    let s = 0, s2 = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; s2 += l * l; }
    const m = s / n; return { mean: m, sd: Math.sqrt(Math.max(0, s2 / n - m * m)) };
  };
  W0.EXPORT = (setId = 'main', fps = 24, t0 = 0, t1 = lay.dur) => exportSet(sets[setId] || sets.main, { fps, t0, t1, pal, style });
  render(0);
  W0.READY = true;
  console.info(`[film] ready in ${((performance.now() - t0) / 1000).toFixed(1)}s · ${lay.shots.length} shots · ${lay.dur.toFixed(1)}s · card ${style.card} ${style.name} · ${pal.name}`);
  return { stage, sets, plan, lay, render, text, pal, style };
}

function autoRoute(h) {
  const R = Math.max(10, h.r * 10), p = h.pos;
  return [[p[0] - R, p[2] + R * 0.4], [p[0] - R * 0.4, p[2] - R * 0.2], [p[0] + R * 0.2, p[2] + R * 0.35], [p[0] + R * 0.8, p[2] - R * 0.3]];
}
