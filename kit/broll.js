// 3D-Story-Teller · B-roll layers and helpers
//   atmosphere(W, kind)        B12  dust | rain | snow | fireflies | embers | bubbles | petals | mist
//   routeLine(W, pts, o)       B09  line draws along a path, pin drops at the end   -> .update(u)
//   timeLapse(W)               B05  sun and sky sweep                                -> .update(u)
//   silhouette(W, obj)         B08  back-light + darken subject                      -> .set(on)
//   hands(W)                   B07  two simple hands doing a tapping/working step    -> group
//   beforeAfter(W, a, b)       B13  clipping-plane wipe between two states           -> .update(u)
//   occluder(W, spec)          B11/M16 foreground plate that the camera slides past
import * as THREE from 'three';
import { makeMat } from './materials.js';

const ATMOS = {
  dust: { n: 1400, size: 0.06, color: '#FFF4DE', speed: [0.05, 0.02, 0.03], alpha: 0.55, h: 8 },
  rain: { n: 4000, size: 0.035, color: '#CFE0FF', speed: [0.4, -14, 0], alpha: 0.5, h: 14, streak: 6 },
  snow: { n: 2600, size: 0.07, color: '#FFFFFF', speed: [0.2, -0.8, 0.1], alpha: 0.9, h: 14 },
  fireflies: { n: 220, size: 0.09, color: '#FFE27A', speed: [0.1, 0.05, 0.1], alpha: 1, h: 4, glow: 3 },
  embers: { n: 500, size: 0.05, color: '#FF9A3C', speed: [0.1, 0.9, 0.05], alpha: 1, h: 10, glow: 3 },
  bubbles: { n: 600, size: 0.08, color: '#CFF6F2', speed: [0.02, 0.7, 0.02], alpha: 0.6, h: 18 },
  petals: { n: 500, size: 0.09, color: '#F7A1B8', speed: [0.6, -0.5, 0.2], alpha: 0.95, h: 10 },
  mist: { n: 160, size: 3.5, color: '#FFFFFF', speed: [0.15, 0.0, 0.05], alpha: 0.08, h: 2.5 },
};
export const ATMOS_KINDS = Object.keys(ATMOS);

export function atmosphere(W, kind = 'dust', { center = [0, 0, 0], area = 30, color } = {}) {
  const A = ATMOS[kind] || ATMOS.dust, n = A.n;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([(W.r() - 0.5) * area * 2, W.r() * A.h, (W.r() - 0.5) * area * 2], i * 3); seed[i] = W.r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const col = new THREE.Color(color || (kind === 'fireflies' || kind === 'embers' ? W.pal.glow : A.color));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: A.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uT: { value: 0 }, uC: { value: col.multiplyScalar(A.glow || 1) }, uS: { value: A.size }, uV: { value: new THREE.Vector3(...A.speed) }, uH: { value: A.h }, uA: { value: A.alpha }, uArea: { value: area }, uStreak: { value: A.streak || 1 }, uPx: { value: 1080 } },
    vertexShader: `attribute float seed; uniform float uT,uS,uH,uArea,uStreak,uPx; uniform vec3 uV; varying float vA; varying float vS;
      void main(){ vec3 p = position + uV * uT * (0.6 + seed*0.8);
        p.x += sin(uT*0.7 + seed*40.)*0.3; p.z += cos(uT*0.5 + seed*30.)*0.3;
        p.y = mod(p.y, uH); p.x = mod(p.x + uArea, uArea*2.) - uArea; p.z = mod(p.z + uArea, uArea*2.) - uArea;
        vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uS * uPx / max(-mv.z, .1), 1.5, 220.); vA = 0.6 + 0.4*sin(uT*3. + seed*60.); vS = uStreak; }`,
    fragmentShader: `uniform vec3 uC; uniform float uA; varying float vA; varying float vS;
      void main(){ vec2 q = gl_PointCoord - .5; q.x *= vS; float d = length(q); if (d > .5) discard; gl_FragColor = vec4(uC, uA * vA * smoothstep(.5, .1, d)); }` });
  const pts = new THREE.Points(g, m); pts.position.set(center[0], center[1], center[2]); pts.frustumCulled = false; pts.renderOrder = 5;
  W.scene.add(pts); W.onUpdate((t) => { m.uniforms.uT.value = t; });
  pts.userData.setPx = (h) => { m.uniforms.uPx.value = h; };
  return pts;
}

export function routeLine(W, pts, { color, width = 0.22, lift = 0.15, pin = true } = {}) {
  const v = pts.map((p) => new THREE.Vector3(p[0], (p.length > 2 ? p[1] : W.h(p[0], p[1])) + lift, p.length > 2 ? p[2] : p[1]));
  const curve = new THREE.CatmullRomCurve3(v);
  const geo = new THREE.TubeGeometry(curve, 240, width, 6);
  const tube = new THREE.Mesh(geo, makeMat('glow', color || W.pal.accent, { power: 1.2 })); tube.userData.noInk = true;
  const total = geo.index.count; geo.setDrawRange(0, 0);
  const grp = new THREE.Group(); grp.add(tube);
  let pinG = null;
  if (pin) {
    pinG = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(width * 4, 16, 12), makeMat('standard', color || W.pal.accent)); head.position.y = width * 14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.6, width * 0.3, width * 14, 8), makeMat('standard', W.pal.ink)); stem.position.y = width * 7;
    pinG.add(head, stem); pinG.position.copy(v[v.length - 1]); pinG.visible = false; grp.add(pinG);
  }
  W.scene.add(grp);
  grp.userData.update = (u) => {
    const k = Math.max(0, Math.min(1, u));
    geo.setDrawRange(0, Math.floor(total * k / 3) * 3);
    if (pinG) { const p = Math.max(0, Math.min(1, (u - 0.85) / 0.15)); pinG.visible = p > 0; pinG.position.y = v[v.length - 1].y + (1 - p * (2 - p)) * 3; }
  };
  grp.userData.curve = curve; grp.userData.end = v[v.length - 1].toArray();
  return grp;
}

export function timeLapse(W, { from, to } = {}) {
  const s = W.sun, k0 = new THREE.Vector3(...(from || [-0.9, 0.25, 0.3])).normalize(), k1 = new THREE.Vector3(...(to || [0.9, 0.2, -0.3])).normalize();
  const i0 = s.intensity, c0 = s.color.clone(), warm = new THREE.Color('#FFB066');
  const sky = W.skyMesh?.material.uniforms;
  const hz0 = sky?.hz.value.clone(), zn0 = sky?.zn.value.clone();
  return { update(u) {
    const d = new THREE.Vector3().copy(k0).lerp(k1, u); d.y = Math.sin(Math.PI * u) * 0.9 + 0.12; d.normalize();
    s.position.copy(s.target.position).addScaledVector(d, 80);
    const edge = 1 - Math.sin(Math.PI * u);
    s.color.copy(c0).lerp(warm, edge * 0.7); s.intensity = i0 * (0.45 + 0.55 * Math.sin(Math.PI * u));
    if (sky) { sky.hz.value.copy(hz0).lerp(warm, edge * 0.35); sky.zn.value.copy(zn0).multiplyScalar(0.6 + 0.4 * Math.sin(Math.PI * u)); sky.sd.value.copy(d); }
  }, reset() { s.color.copy(c0); s.intensity = i0; if (sky) { sky.hz.value.copy(hz0); sky.zn.value.copy(zn0); } } };
}

export function silhouette(W, obj) {
  const dark = new THREE.MeshBasicMaterial({ color: W.pal.ink }), saved = new Map();
  return { set(on) {
    obj.traverse((c) => { if (!c.isMesh || c.userData.isOutline) return; if (on) { if (!saved.has(c)) saved.set(c, c.material); c.material = dark; } else if (saved.has(c)) c.material = saved.get(c); });
  } };
}

export function hands(W, { skin, sleeve } = {}) {
  const g = new THREE.Group(), S = W.mat(skin || '#C98E6A'), C = W.mat(sleeve || W.pal.accent2);
  const make = (s) => {
    const h = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.6, 4, 10), C); arm.rotation.x = Math.PI / 2; arm.position.z = 0.45; h.add(arm);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.24), S); h.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.08 + i * 0.054, 0, -0.12); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1, 3, 6), S); m.rotation.x = Math.PI / 2; m.position.z = -0.06; f.add(m); h.add(f); fingers.push(f); }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 3, 6), S); th.position.set(-0.13 * s, 0, -0.03); th.rotation.z = s * 0.9; h.add(th);
    h.position.x = s * 0.32; h.rotation.y = -s * 0.25; h.userData.fingers = fingers; return h;
  };
  const L = make(-1), R = make(1); g.add(L, R);
  W.onUpdate((t) => { [L, R].forEach((h, k) => { h.position.y = Math.max(0, Math.sin(t * 5 + k * Math.PI)) * 0.06; h.userData.fingers.forEach((f, i) => { f.rotation.x = Math.sin(t * 5 + k * Math.PI + i * 0.3) * 0.25; }); }); });
  return g;
}

export function beforeAfter(W, objA, objB, { axis = [1, 0, 0], span = 6, center = [0, 0, 0] } = {}) {
  const n = new THREE.Vector3(...axis).normalize(), pa = new THREE.Plane(n.clone().negate(), 0), pb = new THREE.Plane(n.clone(), 0);
  const set = (o, p) => o.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.clippingPlanes = [p]; } });
  set(objA, pa); set(objB, pb);
  return { update(u) { const d = new THREE.Vector3(...center).dot(n) + (u - 0.5) * span; pa.constant = d; pb.constant = -d; } };
}

export function occluder(W, spec, { kind = 'auto' } = {}) {
  if (!spec) return null;
  const k = kind === 'auto' ? ({ facet: 'trunk', clay: 'wall', paper: 'paper', ink: 'trunk', toon: 'trunk', gloss: 'pillar', glass: 'glass', line: 'pillar', metal: 'pillar', stone: 'pillar' }[W.surface] || 'trunk') : kind;
  let mesh;
  const w = spec.w, h = spec.h;
  if (k === 'trunk') mesh = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.55, h, 12), W.mat(W.pal.rock[1]));
  else if (k === 'glass') mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.3), W.mat(W.pal.plant[1], 'glass'));
  else if (k === 'paper') mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), W.mat(W.pal.plant[1], 'paper', { extra: { side: THREE.DoubleSide } }));
  else mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.4), W.mat(W.pal.rock[1]));
  mesh.position.set(...spec.pos); mesh.lookAt(mesh.position.clone().add(new THREE.Vector3(...spec.normal)));
  mesh.castShadow = false; mesh.userData.noInk = true;
  W.scene.add(mesh); return mesh;
}
