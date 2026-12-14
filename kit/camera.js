// 3D-Story-Teller · camera rig
// Pure math (no three.js import) so it runs in the browser, in Node (tools/camtrack.mjs)
// and feeds Blender through camtrack.json. One rig, two engines, zero drift.
//
//   const cam = shotCamera(shot, tLocal, ctx)
//   shot = { code:'A09+M03+M17', dur:4, dir:1, side:1, seed:3, params:{}, easeIn:true, easeOut:true,
//            subject:{pos:[x,y,z], r:1, cy:1, eye:1.6, heading:0, vel:[0,0,0]}, anchor:{...same at shot start},
//            look:[x,y,z]?, path:[[x,y,z],...]? }
//   ctx  = { aspect:16/9, ground:(x,z)=>y, minClear:0.15 }
//   cam  = { pos, target, up, fov, roll, ortho, orthoH, near, far, focus, aperture, blur, blurDir,
//            objYaw, occluder, inFrame, ndc, warn:[] }

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- tables
// fill = fraction of the frame's short side the framed radius covers. frameR scales subject radius.
export const ANGLES = {
  A01: { fill: 0.07, el: 7, fov: 35, aim: 'center' },
  A02: { fill: 0.32, el: 9, fov: 38, aim: 'center' },
  A03: { fill: 0.80, el: 4, fov: 32, aim: 'upper', frameR: 0.55 },
  A04: { fill: 0.90, el: 2, fov: 28, aim: 'eye', frameR: 0.28, aperture: 0.6 },
  A05: { fill: 1.00, el: 0, fov: 22, aim: 'eye', frameR: 0.10, aperture: 1.0 },
  A06: { fill: 0.40, el: 89.2, fov: 40, aim: 'center' },
  A07: { fill: 0.42, el: 34, fov: 36, aim: 'center' },
  A08: { fill: 0.48, el: 0, fov: 34, aim: 'eye' },
  A09: { fill: 0.50, el: -14, fov: 36, aim: 'upper' },
  A10: { fill: 0.55, el: -38, fov: 42, aim: 'upper' },
  A11: { fill: 0.48, el: 4, fov: 34, aim: 'eye', roll: 16 },
  A12: { fill: 0.45, el: 6, fov: 32, aim: 'eye', special: 'ots' },
  A13: { fill: 0.45, el: 0, fov: 50, aim: 'eye', special: 'pov' },
  A14: { fill: 0.50, el: 35.264, fov: 30, aim: 'center', ortho: true, az: 45 },
};

export const BROLL_SHOT = {
  B01: 'A04+M03', B02: 'A06+M05', B03: 'A07+M15', B04: 'A08+M09', B05: 'A02+M21',
  B06: 'A02+M21', B07: 'A03+M17', B08: 'A09+M21', B09: 'A06+M06', B10: 'A02+M21',
  B11: 'A03+M16', B12: null, B13: 'A02+M21', B14: 'A02+M21',
};

// moves that are allowed to leave the subject off-centre (guard will not re-aim them)
const FREE_AIM = new Set(['M01', 'M02', 'M15', 'M16', 'M18', 'M23']);
const SMALL = new Set(['M02', 'M10', 'M12', 'M17', 'M23']);
export const MOVING = (m) => m !== 'M21';

// ---------------------------------------------------------------- vec helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v) => Array.isArray(v) ? v.every(Number.isFinite) : Number.isFinite(v);
function rotY(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
function rotAxis(v, k, a) { // Rodrigues
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
}
const sph = (az, el, d) => [d * Math.cos(el * D2R) * Math.sin(az * D2R), d * Math.sin(el * D2R), d * Math.cos(el * D2R) * Math.cos(az * D2R)];

// ---------------------------------------------------------------- easing + noise
// ease with extrapolation beyond [0,1] so cut-on-motion shots keep moving through a transition
export function ease(u, inn = true, out = true) {
  const s0 = inn ? 0 : (out ? Math.PI / 2 : 1), s1 = out ? 0 : (inn ? Math.PI / 2 : 1);
  if (u < 0) return s0 * u;
  if (u > 1) return 1 + s1 * (u - 1);
  if (inn && out) return 0.5 - 0.5 * Math.cos(Math.PI * u);
  if (inn) return 1 - Math.cos(Math.PI / 2 * u);
  if (out) return Math.sin(Math.PI / 2 * u);
  return u;
}
const easeWhip = (u) => { u = clamp(u, 0, 1); return u < 0.5 ? 16 * u ** 5 : 1 - (-2 * u + 2) ** 5 / 2; };
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, w = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), w) * 2 - 1;
}

// ---------------------------------------------------------------- code parsing
export function parseCode(code) {
  const parts = String(code || 'A08+M21').toUpperCase().replace(/\s+/g, '').split('+').filter(Boolean);
  let angle = null, broll = [], moves = [];
  for (const p of parts) {
    if (/^A\d\d$/.test(p)) angle = p;
    else if (/^M\d\d$/.test(p)) moves.push(p);
    else if (/^B\d\d$/.test(p)) broll.push(p);
  }
  // a lone B-roll code carries its own default shot
  const lead = broll.find((b) => BROLL_SHOT[b]);
  if (lead && (!angle || moves.length === 0)) {
    const d = parseCode(BROLL_SHOT[lead]);
    if (!angle) angle = d.angle;
    if (moves.length === 0) moves = d.moves;
  }
  if (!angle || !ANGLES[angle]) angle = 'A08';
  if (moves.length === 0) moves = ['M21'];
  return { angle, moves, broll };
}

// ---------------------------------------------------------------- the rig
export function shotCamera(shot, t, ctx = {}) {
  const warn = [];
  const aspect = ctx.aspect || 16 / 9;
  const P = shot.params || {};
  const dir = shot.dir ?? 1, side = shot.side ?? 1, seed = shot.seed ?? 1;
  const dur = Math.max(0.05, shot.dur || 3);
  const u = t / dur;
  const { angle, moves } = parseCode(shot.code);
  const A = { ...ANGLES[angle], ...(P.angle || {}) };
  const cur = normSubj(shot.subject);
  const anc = normSubj(shot.anchor || shot.subject);
  const following = moves.includes('M13') || moves.includes('M14');
  const movingSubj = Math.hypot(cur.pos[0] - anc.pos[0], cur.pos[1] - anc.pos[1], cur.pos[2] - anc.pos[2]) > 1e-4 || Math.hypot(...cur.vel) > 1e-3;
  // close framings (A03–A05) travel with a moving subject; wides keep their spot and pan the aim
  const closeTrack = movingSubj && !!ANGLES[angle].frameR && P.track !== false;
  const S0 = following || P.track || closeTrack ? cur : anc; // subject used for framing

  // ---- base framing
  const tanMin = (fovDeg) => { const tv = Math.tan(fovDeg * D2R / 2); return Math.min(tv, tv * aspect); };
  let fov = P.fov ?? A.fov;
  const frameR = S0.r * (A.frameR ?? 1);
  let d = P.dist ?? frameR / (A.fill * tanMin(fov));
  const aimY = { center: S0.cy, eye: S0.eye, upper: lerp(S0.cy, S0.eye, 0.6), ground: 0 }[A.aim] ?? S0.cy;
  const hf = S0.head ? [Math.sin(S0.heading) * S0.head, 0, Math.cos(S0.heading) * S0.head] : [0, 0, 0];
  const headK = { eye: 1, upper: 0.6 }[A.aim] ?? 0;
  let T = add(add(S0.pos, [0, aimY, 0]), mul(hf, headK));
  if (P.detail) T = P.detail.slice();
  let az = (P.az ?? (A.az != null ? A.az : S0.heading / D2R + (S0.az ?? 32) * side));
  let el = P.el ?? A.el;
  let roll = (P.roll ?? A.roll ?? 0) * (A.roll ? side : 1);

  if (A.special === 'ots' || A.special === 'pov') {
    const h = S0.heading, fwd = [Math.sin(h), 0, Math.cos(h)], right = [Math.cos(h), 0, -Math.sin(h)];
    const eyeP = add(add(S0.pos, [0, S0.eye, 0]), hf);
    const look = shot.look || add(eyeP, mul(fwd, 8));
    let cam;
    if (A.special === 'ots') cam = add(add(add(eyeP, mul(fwd, -S0.r * 1.1)), mul(right, S0.r * 0.55 * side)), [0, S0.r * 0.18, 0]);
    else cam = add(eyeP, mul(fwd, S0.r * (P.povAhead ?? S0.povAhead ?? 0.25)));
    T = look.slice();
    const v = sub(cam, T); d = len(v);
    el = Math.asin(clamp(v[1] / d, -1, 1)) / D2R;
    az = Math.atan2(v[0], v[2]) / D2R;
  }
  const el0 = el, d0 = d, fov0 = fov;
  const st = { az, el, d, fov, roll, T, camOff: [0, 0, 0], pan: 0, tilt: 0, objYaw: 0,
    focus: null, aperture: A.aperture ?? 0, blur: 0, blurDir: [1, 0], path: null, occluder: null };

  const right0 = [Math.cos(az * D2R), 0, -Math.sin(az * D2R)];

  // ---- moves
  for (const m of moves) {
    const ei = shot.easeIn ?? true, eo = shot.easeOut ?? true;
    const e = ease(u, ei, eo);
    const k = P[m] || {};
    switch (m) {
      case 'M01': { const a = k.angle ?? 36; st.pan = dir * lerp(-a / 2, a / 2, e) * D2R; break; }
      case 'M02': { const a = k.angle ?? 22, v = k.down ? -1 : 1; st.tilt = v * lerp(-a / 2, a / 2, e) * D2R; break; }
      case 'M03': st.d *= lerp(1, k.ratio ?? 0.62, e); break;
      case 'M04': st.d *= lerp(k.ratio ?? 0.62, 1, e); break;
      case 'M05': {
        const w = k.w ?? d0 * 0.35, o = mul(right0, dir * lerp(-w / 2, w / 2, e));
        st.camOff = add(st.camOff, o); st.T = add(st.T, mul(o, k.targetFollow ?? 0.7)); break;
      }
      case 'M06': {
        const h = k.h ?? Math.max(S0.r * 1.5, d0 * 0.25), v = k.down ? -1 : 1, dy = v * lerp(-h / 2, h / 2, e);
        st.camOff[1] += dy; st.T = add(st.T, [0, dy * (k.targetFollow ?? 0.8), 0]); break;
      }
      case 'M07': {
        const rise = k.rise ?? 28, up = k.up ? 1 : 0;
        st.el = el0 + (up ? lerp(0, rise, e) : lerp(rise, 0, e));
        st.d *= up ? lerp(1, 1.3, e) : lerp(1.3, 1, e);
        st.az += dir * 12 * e; break;
      }
      case 'M08': { const a = k.angle ?? 70; st.az += dir * lerp(-a / 2, a / 2, e); break; }
      case 'M09': st.objYaw = dir * (k.speed ?? 50) * D2R * ease(u, ei, eo) * dur; break;
      case 'M10': { const eo2 = ease(u, false, true); st.fov = fov0 * lerp(1, k.ratio ?? 0.62, eo2); st.d = st.d; break; }
      case 'M11': {
        const r = k.ratio ?? 1.9, f1 = k.reverse ? fov0 / r : fov0 * r;
        st.fov = clamp(lerp(fov0, f1, e), 8, 100);
        st.d = d0 * Math.tan(fov0 * D2R / 2) / Math.tan(st.fov * D2R / 2); break;
      }
      case 'M12': {
        const near = k.near ?? d0 * 0.35, far = d0;
        st.focus = k.reverse ? lerp(far, near, e) : lerp(near, far, e);
        st.aperture = Math.max(st.aperture, k.aperture ?? 1); break;
      }
      case 'M13': case 'M14': {
        const h = cur.heading / D2R;
        st.az = (m === 'M13' ? h + 180 + 22 * side : h + 12 * side) + (k.az ?? 0);
        st.el = k.el ?? (angle === 'A06' ? el0 : Math.max(el0, 6)); break;
      }
      case 'M15': {
        const base = add(st.T, sph(st.az, st.el, st.d));
        const pts = shot.path || autoPath(base, st.T, S0, dir, d0);
        const p = catmull(pts, clamp(e, 0, 1));
        const ahead = catmull(pts, clamp(e + 0.04, 0, 1));
        const lookAhead = add(p, mul(norm(sub(ahead, p)), d0 * 0.5));
        st.path = { pos: p, target: lerp3(lookAhead, st.T, k.lookAtSubject ?? 0.55) }; break;
      }
      case 'M16': {
        const base = add(st.T, sph(st.az, st.el, st.d));
        const f = norm(sub(st.T, base));
        const dist = st.d * (k.depth ?? 0.22);
        const hw = dist * Math.tan(st.fov * D2R / 2) * Math.min(1, aspect) * 1.25;
        const w = hw * 2.6;
        const o = mul(right0, dir * lerp(-w / 2, w / 2, e));
        st.camOff = add(st.camOff, o); st.T = add(st.T, mul(o, 0.35));
        const occPos = add(add(base, mul(f, dist)), mul(right0, -dir * w / 2 + dir * hw * 0.15));
        st.occluder = { pos: occPos, w: hw * 2.0, h: dist * Math.tan(st.fov * D2R / 2) * 2.6, normal: mul(f, -1) }; break;
      }
      case 'M17': break; // applied after framing
      case 'M18': {
        const a = k.angle ?? 75, w = easeWhip(u);
        st.pan += dir * a * w * D2R;
        const du = 0.01, vel = (easeWhip(u + du) - easeWhip(u - du)) / (2 * du) * a / dur; // deg/s
        st.blur = clamp(vel / 400, 0, 1); st.blurDir = [dir, 0]; break;
      }
      case 'M19': st.az += dir * (k.angle ?? 120) * e; st.el = el0 + (k.rise ?? 30) * e; st.d *= lerp(0.9, 1.25, e); break;
      case 'M20': {
        const f2 = k.fov ?? 20; st.fov = f2; st.d = st.d * Math.tan(fov0 * D2R / 2) / Math.tan(f2 * D2R / 2);
        const w = k.w ?? S0.r * 3, o = mul(right0, dir * lerp(-w / 2, w / 2, e));
        st.camOff = add(st.camOff, o); st.T = add(st.T, o); break;
      }
      case 'M21': break;
      case 'M22': st.el = lerp(88, el0, e); st.az += dir * 40 * e; st.d *= lerp(1.4, 1, e); break;
      case 'M23': { const a = k.angle ?? 40; st.roll += dir * lerp(-a / 2, a / 2, e); break; }
      default: warn.push('unknown move ' + m);
    }
  }

  // ---- solve position + look
  let pos, target;
  if (st.path) { pos = st.path.pos; target = st.path.target; }
  else {
    st.el = clamp(st.el, -80, 89.4);
    pos = add(add(st.T, sph(st.az, st.el, st.d)), st.camOff);
    target = st.T;
    // moving subject on a non-follow shot: camera stays put, the aim pans with the subject
    const dlt = sub(cur.pos, anc.pos);
    if (!following && !P.track && !closeTrack && P.aimTrack !== false && len(dlt) > 1e-4) target = add(target, dlt);
  }
  let f = norm(sub(target, pos));
  const right = norm(Math.abs(f[1]) > 0.999 ? [Math.cos(st.az * D2R), 0, -Math.sin(st.az * D2R)] : cross(f, [0, 1, 0]));
  if (st.pan) f = rotY(f, -st.pan);
  if (st.tilt) f = norm(rotAxis(f, right, st.tilt));

  // ---- M17 handheld drift (additive, deterministic)
  if (moves.includes('M17')) {
    const k = P.M17 || {}, a = (k.amount ?? 1), tt = t * (k.freq ?? 0.9);
    const yaw = noise1(tt, seed) * 0.7 * a * D2R, pit = noise1(tt + 17.3, seed + 3) * 0.5 * a * D2R;
    f = norm(rotAxis(rotY(f, yaw), right, pit));
    st.roll += noise1(tt * 0.7 + 5.1, seed + 7) * 0.6 * a;
    pos = add(pos, mul([noise1(tt * 0.6, seed + 11), noise1(tt * 0.6, seed + 13) * 0.6, noise1(tt * 0.6, seed + 17)], 0.006 * st.d * a));
  }

  // ---- guards (the "unbreakable" part)
  const g = ctx.ground || (() => 0);
  const clear = Math.max(ctx.minClear ?? 0.12, st.d * 0.012);
  const gy = g(pos[0], pos[2]);
  if (!(ctx.allowBelow || P.allowBelow) && pos[1] < gy + clear) { if (gy + clear - pos[1] > st.d * 0.3) warn.push('camera lifted above ground'); pos[1] = gy + clear; }
  let tgt = add(pos, mul(f, st.d));

  // framing: keep subject on screen unless the move is meant to roam
  const subjC = P.detail ? P.detail.slice() : add(add(P.aimTrack === false ? S0.pos : cur.pos, [0, A.frameR ? aimY : S0.cy, 0]), mul(hf, A.frameR ? headK : 0));
  let up = upFor(f, st.az);
  let nd = ndc(pos, tgt, up, subjC, st.fov, aspect, A.ortho, st);
  const roam = moves.some((m) => FREE_AIM.has(m)) || A.special;
  if (!roam && !P.noGuard) {
    for (let i = 0; i < 6 && Math.max(Math.abs(nd.x), Math.abs(nd.y)) > 0.82; i++) {
      tgt = lerp3(tgt, subjC, 0.35); f = norm(sub(tgt, pos)); up = upFor(f, st.az);
      nd = ndc(pos, tgt, up, subjC, st.fov, aspect, A.ortho, st);
      if (i === 0) warn.push('re-aimed to keep subject in frame');
    }
  }
  const inFrame = nd.z > 0 && Math.abs(nd.x) <= 1 && Math.abs(nd.y) <= 1;

  // NaN guard: return a safe default rather than a broken frame
  if (!fin(pos) || !fin(tgt) || !fin(st.fov)) {
    warn.push('non-finite camera, fell back to safe wide');
    return safeCam(S0, aspect, warn);
  }
  const dist = len(sub(subjC, pos));
  const orthoH = A.ortho ? (frameR / (A.fill * Math.min(1, aspect))) * (st.d / d0) : 0;
  return {
    pos, target: tgt, up, fov: clamp(st.fov, 4, 120), roll: st.roll * D2R,
    ortho: !!A.ortho, orthoH,
    near: clamp(Math.min(dist * 0.05, st.d * 0.05), 0.02, 2), far: Math.max(500, st.d * 40),
    focus: st.focus ?? dist, aperture: st.aperture, blur: st.blur, blurDir: st.blurDir,
    objYaw: st.objYaw, occluder: st.occluder, inFrame, ndc: [nd.x, nd.y], warn, code: shot.code, angle, moves,
  };
}

function normSubj(s = {}) {
  const r = s.r ?? 1;
  const vel = s.vel || [0, 0, 0];
  const heading = s.heading ?? (Math.hypot(vel[0], vel[2]) > 1e-4 ? Math.atan2(vel[0], vel[2]) : 0);
  return { pos: s.pos || [0, 0, 0], r, cy: s.cy ?? r, eye: s.eye ?? r * 1.6, heading, vel, az: s.az, povAhead: s.povAhead, head: s.head };
}
function upFor(f, az) {
  const a = smooth(0.9, 0.995, Math.abs(f[1]));
  const alt = [-Math.sin(az * D2R) * Math.sign(-f[1] || 1), 0, -Math.cos(az * D2R) * Math.sign(-f[1] || 1)];
  return norm(lerp3([0, 1, 0], alt, a));
}
function ndc(pos, tgt, up, p, fov, aspect, ortho, st) {
  const f = norm(sub(tgt, pos)), r = norm(cross(f, up)), u = cross(r, f), v = sub(p, pos);
  const z = dot(v, f);
  if (ortho) { const h = 1; return { x: 0, y: 0, z: 1, h }; }
  const tv = Math.tan(fov * D2R / 2);
  return { x: dot(v, r) / (z * tv * aspect), y: dot(v, u) / (z * tv), z };
}
function safeCam(S0, aspect, warn) {
  const sp = fin(S0.pos) ? S0.pos : [0, 0, 0], r = Number.isFinite(S0.r) && S0.r > 0 ? S0.r : 1;
  S0 = { ...S0, pos: sp, r, cy: Number.isFinite(S0.cy) ? S0.cy : r };
  const T = add(S0.pos, [0, S0.cy, 0]), d = S0.r / (0.35 * Math.tan(18 * D2R) * Math.min(1, aspect));
  const pos = add(T, sph(32, 10, d));
  return { pos, target: T, up: [0, 1, 0], fov: 36, roll: 0, ortho: false, orthoH: 0, near: 0.1, far: 1000,
    focus: d, aperture: 0, blur: 0, blurDir: [1, 0], objYaw: 0, occluder: null, inFrame: true, ndc: [0, 0], warn };
}
function autoPath(base, T, S0, dir, d0) {
  const off = sub(base, T);
  const p0 = add(T, add(rotY(off, -dir * 0.9), [0, d0 * 0.25, 0]));
  const p1 = add(T, add(rotY(mul(off, 0.55), -dir * 0.35), [0, d0 * 0.08, 0]));
  const p2 = add(T, add(rotY(mul(off, 0.5), dir * 0.35), [0, S0.eye * 0.6, 0]));
  const p3 = add(T, add(rotY(off, dir * 0.95), [0, d0 * 0.12, 0]));
  return [p0, p1, p2, p3];
}
export function catmull(pts, t) {
  const n = pts.length - 1, x = t * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const c = (a, b, c2, d) => 0.5 * ((2 * b) + (-a + c2) * f + (2 * a - 5 * b + 4 * c2 - d) * f * f + (-a + 3 * b - 3 * c2 + d) * f * f * f);
  return [0, 1, 2].map((k) => c(p0[k], p1[k], p2[k], p3[k]));
}

// ---------------------------------------------------------------- timeline
// shots: [{code, dur, trans:'T02', transDur}]  -> adds t0,t1 and transition windows
export function layoutShots(shots) {
  let t = 0;
  const out = shots.map((s, i) => { const o = { ...s, i, t0: t, t1: t + s.dur }; t += s.dur; return o; });
  for (let i = 0; i < out.length - 1; i++) {
    const tr = out[i + 1].trans || out[i].transOut || 'T01';
    const td = out[i + 1].transDur ?? TRANS_DUR[tr] ?? 0;
    const b = out[i].t1;
    out[i].tx = { type: tr, a: b - td / 2, b: b + td / 2, dur: td };
  }
  return { shots: out, dur: t };
}
export const TRANS_DUR = { T01: 0, T02: 0.8, T03: 1.0, T04: 1.2, T05: 0.5, T06: 1.0, T07: 0.7, T08: 0.9, T09: 0.6,
  T10: 1.1, T11: 0.9, T12: 0.9, T13: 0.4, T14: 0.6, T15: 0, T16: 0.7, T17: 0.8, T18: 0.8 };
export const TRANS_ID = { T01: 0, T02: 1, T03: 2, T04: 3, T05: 4, T06: 5, T07: 6, T08: 7, T09: 8, T10: 9,
  T11: 10, T12: 11, T13: 12, T14: 13, T15: 0, T16: 14, T17: 1, T18: 15 };

// which shot(s) are live at time t: {a, b, mix, type}
export function activeAt(lay, t) {
  const S = lay.shots;
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (s.tx && t >= s.tx.a && t < s.tx.b && s.tx.dur > 0) {
      const m = (t - s.tx.a) / s.tx.dur;
      return { a: s, b: S[i + 1], mix: m, type: s.tx.type };
    }
    if (t < s.t1 || i === S.length - 1) return { a: s, b: null, mix: 0, type: 'T01' };
  }
  return { a: S[S.length - 1], b: null, mix: 0, type: 'T01' };
}

export const SMALL_MOVES = SMALL;
