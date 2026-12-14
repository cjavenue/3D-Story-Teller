// 3D-Story-Teller · person rig
// const p = W.person({ outfit: 'saree', cloth: '#F2EEE6', skin: '#8D5B3E' })   (or makePerson(W, opts))
//   p.userData.gait(phase, { climb = 0, amp = 1 })   phase in cycles (1 = two steps); climb 0 = level walk, 1 = stairs
//   p.userData.pose('stand' | 'pray')
//   p.userData.stride                                 metres per cycle on level ground (stairs: 2 × step depth)
// Outfits: trousers | sarong | saree | dress. Skirts are rebuilt every pose so they always wrap the legs:
// each ring of the skirt takes the larger of its rest radius and the legs' support distance in that direction,
// so a knee lifted for a stair pushes the cloth out instead of poking through it.
// Gait: keyframed hip/knee/ankle curves for walking and for climbing stairs (blended by `climb`), with pelvis bob,
// lateral sway and yaw, counter-rotating shoulders, arm swing opposite the legs and a forward lean on stairs.
import * as THREE from 'three';

const TAU = Math.PI * 2;
// [phase, hip flex (+ forward), knee flex, ankle (+ toes up)]
const WALK = [[0, 0.32, 0.05, 0.08], [0.12, 0.27, 0.22, -0.04], [0.3, 0.06, 0.1, 0.02], [0.48, -0.16, 0.05, 0.12], [0.6, -0.22, 0.5, -0.32],
  [0.72, 0.02, 1.0, -0.12], [0.85, 0.3, 0.6, 0.06], [0.95, 0.35, 0.14, 0.1]];
const STAIRS = [[0, 0.95, 1.1, 0.12], [0.15, 0.72, 0.78, 0.06], [0.35, 0.3, 0.25, 0.04], [0.55, 0.0, 0.05, -0.18], [0.63, -0.05, 0.38, -0.36],
  [0.75, 0.42, 1.3, -0.05], [0.88, 0.9, 1.45, 0.14], [0.95, 0.98, 1.28, 0.14]];

function sample(tab, p) { // periodic cubic (Catmull-Rom) through the keyframes
  p = ((p % 1) + 1) % 1; const n = tab.length;
  let i = n - 1; for (let k = 0; k < n; k++) if (tab[k][0] <= p) i = k;
  const k0 = (i - 1 + n) % n, k2 = (i + 1) % n, k3 = (i + 2) % n;
  const t0 = tab[i][0], t1 = k2 === 0 ? 1 : tab[k2][0], u = (p - t0) / (t1 - t0);
  const out = [];
  for (let c = 1; c < 4; c++) {
    const a = tab[k0][c], b = tab[i][c], d = tab[k2][c], e = tab[k3][c];
    out.push(0.5 * (2 * b + (-a + d) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (-a + 3 * b - 3 * d + e) * u * u * u));
  }
  return out;
}
// pure gait curves (also used by tests)
export function gaitAngles(phase, climb = 0, amp = 1) {
  const legs = [0, 0.5].map((off) => {
    const w = sample(WALK, phase + off), s = sample(STAIRS, phase + off);
    return w.map((v, k) => (v + (s[k] - v) * climb) * amp);
  });
  const c = Math.cos(TAU * phase);
  return {
    legs, // [ [hip, knee, ankle] left, right ]
    arms: [0, 0.5].map((off) => { const f = -Math.cos(TAU * (phase + off)) * (0.32 - 0.12 * climb) * amp; return [f, (0.22 + 0.18 * climb + 0.16 * Math.max(0, f)) * Math.max(0.4, amp)]; }),
    bob: -Math.cos(2 * TAU * phase) * (0.022 - 0.012 * climb) * amp,
    sway: -Math.cos(TAU * (phase - 0.25)) * 0.02 * amp,
    yaw: c * 0.07 * amp,
    lean: 0.03 + 0.14 * climb,
  };
}

const SKIRT = { // waist / hem heights (from the ground, scale 1), rest radii at waist and hem
  sarong: { top: 1.04, hem: 0.16, r0: 0.165, r1: 0.2 },
  saree: { top: 1.06, hem: 0.08, r0: 0.165, r1: 0.24 },
  dress: { top: 1.08, hem: 0.5, r0: 0.165, r1: 0.23 },
};

export function makePerson(W, o = {}) {
  const outfit = o.outfit || (o.female ? 'saree' : o.sarong ? 'sarong' : 'trousers');
  const sk = SKIRT[outfit];
  const M = (c, rough = 0.8) => W.mat(c, o.surface || 'clay', { rough });
  const clothM = M(o.cloth || '#EDEBE4', 0.88), skinM = M(o.skin || '#8D5B3E', 0.6), hairM = M(o.hair || '#17120F', 0.7), shoeM = M(o.shoe || '#3A2E26');
  const legM = sk ? (outfit === 'sarong' ? skinM : clothM) : clothM;
  const cap = (r, L, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, L, 4, 12), m); x.castShadow = x.receiveShadow = true; return x; };
  const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };

  const g = new THREE.Group();
  const pelvis = new THREE.Group(); pelvis.position.y = 0.93; g.add(pelvis);
  const hipsM = mesh(new THREE.SphereGeometry(0.16, 16, 12), clothM); hipsM.scale.set(1.05, 0.62, 0.8); pelvis.add(hipsM);
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.095, -0.02, 0); pelvis.add(hip);
    const th = cap(0.072, 0.33, clothM); th.position.y = -0.21; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -0.43; hip.add(knee);
    const sh = cap(0.053, 0.31, legM); sh.position.y = -0.2; knee.add(sh);
    const ankle = new THREE.Group(); ankle.position.y = -0.43; knee.add(ankle);
    const ft = mesh(new THREE.BoxGeometry(0.09, 0.055, 0.22), shoeM); ft.position.set(0, -0.03, 0.055); ankle.add(ft);
    return { hip, knee, ankle };
  });
  const spine = new THREE.Group(); spine.position.y = 0.05; pelvis.add(spine);
  const torso = cap(0.15, 0.33, clothM); torso.position.y = 0.27; torso.scale.set(1.12, 1, 0.76); spine.add(torso);
  const neck = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 10), skinM); neck.position.y = 0.58; spine.add(neck);
  const head = new THREE.Group(); head.position.y = 0.7; spine.add(head);
  const hd = mesh(new THREE.SphereGeometry(0.105, 20, 16), skinM); hd.scale.set(0.92, 1.1, 1); head.add(hd);
  const nose = mesh(new THREE.ConeGeometry(0.018, 0.04, 6), skinM); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.005, 0.105); head.add(nose);
  const hr = mesh(new THREE.SphereGeometry(0.112, 20, 12, 0, TAU, 0, Math.PI * 0.5), hairM); hr.scale.set(0.95, 1.05, 1.04); hr.position.set(0, 0.012, -0.012); hr.rotation.x = -0.42; head.add(hr);
  if (outfit === 'saree' || o.bun) { const bun = mesh(new THREE.SphereGeometry(0.055, 12, 10), hairM); bun.position.set(0, -0.02, -0.11); head.add(bun); }
  if (o.shawl) { const sw = mesh(new THREE.BoxGeometry(0.33, 0.48, 0.025), M(o.shawl)); sw.position.set(0.02, 0.3, 0.125); sw.rotation.z = 0.5; spine.add(sw); }
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.205, 0.5, 0); spine.add(sh);
    const up = cap(0.047, 0.23, clothM); up.position.y = -0.15; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    const fa = cap(0.04, 0.21, skinM); fa.position.y = -0.14; el.add(fa);
    const hand = mesh(new THREE.SphereGeometry(0.044, 10, 8), skinM); hand.scale.set(0.8, 1.15, 0.6); hand.position.y = -0.29; el.add(hand);
    return { sh, el, s, hand };
  });
  let stick = null;
  if (o.stick) { stick = mesh(new THREE.CylinderGeometry(0.017, 0.021, 1.15, 6), M('#6B4A2E')); stick.position.set(0, -0.3, 0.02); arms[1].el.add(stick); }

  // ---- skirt that wraps the legs
  let skirt = null, ring = null;
  if (sk) {
    const H = sk.top - sk.hem, RS = 28, HS = 10;
    const geo = new THREE.CylinderGeometry(sk.r0, sk.r1, H, RS, HS, true);
    skirt = mesh(geo, W.mat(o.cloth || '#EDEBE4', o.surface || 'clay', { rough: 0.88, extra: { side: THREE.DoubleSide } }));
    skirt.position.y = (sk.top + sk.hem) / 2 - 0.93; pelvis.add(skirt);
    const P = geo.attributes.position; ring = [];
    for (let i = 0; i < P.count; i++) { // waist is an ellipse that hugs the torso, opening to a round hem
      const x = P.getX(i), y = P.getY(i), u = (H / 2 - y) / H, zk = 0.74 + 0.26 * Math.min(1, u * 1.6), z = P.getZ(i) * zk;
      ring.push([y, Math.atan2(x, z), Math.hypot(x, z)]);
    }
    skirt.userData.rest = ring;
  }
  const _v = new THREE.Vector3(), inv = new THREE.Matrix4();
  const legChain = (L) => { // leg axis points in skirt space: hip, knee, ankle, toe
    const pts = [];
    for (const [obj, off] of [[L.hip, [0, 0, 0]], [L.knee, [0, 0, 0]], [L.ankle, [0, -0.02, 0]]]) { /* toes may peek out under the hem */ _v.set(...off).applyMatrix4(obj.matrixWorld).applyMatrix4(inv); pts.push([_v.x, _v.y, _v.z]); }
    return pts;
  };
  const wrap = () => {
    if (!skirt) return;
    g.updateMatrixWorld(true); inv.copy(skirt.matrixWorld).invert();
    const chains = legs.map(legChain), P = skirt.geometry.attributes.position;
    const sc = 1; // radii are in skirt space (scale is applied by the parent)
    for (let i = 0; i < P.count; i++) {
      const [y, a, r0] = ring[i], dx = Math.sin(a), dz = Math.cos(a);
      let r = r0;
      for (const ch of chains) {
        // point on the leg polyline at this height (or the lowest point if the leg is lifted above the ring)
        let best = null, low = ch[0];
        for (let k = 0; k < ch.length - 1; k++) {
          const A = ch[k], B = ch[k + 1]; if (B[1] < low[1]) low = B;
          if ((A[1] - y) * (B[1] - y) <= 0 && A[1] !== B[1]) {
            const t = (y - A[1]) / (B[1] - A[1]), px = A[0] + (B[0] - A[0]) * t, pz = A[2] + (B[2] - A[2]) * t;
            const seg = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, cosT = Math.abs(B[1] - A[1]) / seg;
            const rad = (k === 0 ? 0.072 : 0.053) / Math.max(0.35, cosT) + 0.026;
            const sup = px * dx + pz * dz + rad; if (!best || sup > best) best = sup;
          }
        }
        if (best == null) { // ring is above the hip (waist) or below a lifted foot (hem hangs from it)
          const top = Math.max(...ch.map((q) => q[1]));
          if (y >= top + 0.1) continue;
          best = y >= top ? ch[0][0] * dx + ch[0][2] * dz + 0.095 : low[0] * dx + low[2] * dz + 0.07; // round top of the thigh / lifted foot
        }
        r = Math.max(r, best * sc);
      }
      P.setXYZ(i, dx * r, y, dz * r);
    }
    // smooth each column a little so the hem reads as cloth, not a hull
    P.needsUpdate = true; skirt.geometry.computeVertexNormals(); skirt.geometry.computeBoundingSphere();
  };

  const lean0 = o.lean ?? 0;
  const ud = g.userData;
  ud.stride = 1.3; ud.outfit = outfit;
  ud.gait = (phase, { climb = 0, amp = 1 } = {}) => {
    const G = gaitAngles(phase, climb, amp);
    legs.forEach((L, i) => { const [h, k, a] = G.legs[i]; L.hip.rotation.set(-h, 0, 0); L.knee.rotation.x = k; L.ankle.rotation.x = -a; });
    arms.forEach((A, i) => { const [f, e] = G.arms[i]; A.sh.rotation.set(-f, 0, A.s * (0.12 + 0.14 * climb + (sk ? 0.04 : 0))); A.el.rotation.x = -e; });
    if (stick) { const A = arms[1]; A.sh.rotation.set(-0.42 - 0.12 * Math.sin(TAU * phase), 0, 0.14); A.el.rotation.x = -0.55; stick.rotation.x = 0.55; }
    pelvis.position.set(G.sway, 0.93 + G.bob - 0.04 * climb * amp, 0); pelvis.rotation.set(0, G.yaw, 0);
    spine.rotation.set(G.lean + lean0, -G.yaw * 1.6, 0); head.rotation.set(-(G.lean + lean0) * 0.5, G.yaw * 0.5, 0);
    wrap();
  };
  ud.pose = (name = 'stand') => {
    legs.forEach((L) => { L.hip.rotation.set(0, 0, 0); L.knee.rotation.x = 0; L.ankle.rotation.x = 0; });
    pelvis.position.set(0, 0.93, 0); pelvis.rotation.set(0, 0, 0); spine.rotation.set(lean0 * 0.5, 0, 0); head.rotation.set(-lean0 * 0.3, 0, 0);
    if (name === 'pray') arms.forEach((A) => { A.sh.rotation.set(-1.22, 0, -A.s * 0.32); A.el.rotation.x = -1.22; });
    else arms.forEach((A) => { A.sh.rotation.set(0.04, 0, A.s * 0.09); A.el.rotation.x = -0.14; });
    if (stick) { arms[1].sh.rotation.set(-0.25, 0, 0.14); arms[1].el.rotation.x = -0.4; stick.rotation.x = 0.4; }
    wrap();
  };
  // debug / tests: world-space points that must stay inside the cloth
  ud.probe = () => { g.updateMatrixWorld(true); return { skirt, legs, arms }; };
  g.scale.setScalar(o.scale ?? 1);
  ud.stride *= o.scale ?? 1;
  ud.pose('stand');
  return g;
}
