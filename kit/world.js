// 3D-Story-Teller · worlds
// buildWorld(style, pal, {seed, env}) -> { scene, subjects:{hero,...}, ground(x,z), update(t), clearCorridor(segs), sun }
// Every style card names a preset in data/styles.json ("world"). Presets are built from the primitives below,
// so you can also compose your own set: const W = new World(pal, style); W.terrain(...); W.trees(...); ...
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMat, groundSurface, outline, lineArt } from './materials.js';
import { makePerson } from './person.js';

// ------------------------------------------------------------------ noise
function h2(x, y, s) { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
export function vnoise(x, y, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy, s), b = h2(ix + 1, iy, s), c = h2(ix, iy + 1, s), d = h2(ix + 1, iy + 1, s);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}
export function fbm(x, y, s = 0, o = 4) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { v += a * vnoise(x * f, y * f, s + i * 13); f *= 2.03; a *= 0.5; } return v; }
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const SEG = { big: 22, mid: 56, fine: 110, smooth: 150, flat: 60, line: 40 };

export class World {
  constructor(pal, style, o = {}) {
    this.pal = pal; this.style = style; this.seed = o.seed ?? 7; this.r = rng(this.seed); this.env = o.env || null;
    this.scene = new THREE.Scene(); this.subjects = {}; this.updaters = []; this.clearables = []; this.h = () => 0;
    this.surface = style.surface; this.facet = style.facets;
    this.flat = ['facet', 'paper', 'ink'].includes(style.surface);
    this.outlined = ['toon', 'ink'].includes(style.surface) || style.card === 15;
  }
  mat(color, surface = this.surface, o = {}) {
    const m = makeMat(surface === 'line' ? 'line' : surface, color, o);
    if (this.env && (m.isMeshStandardMaterial)) { m.envMap = this.env; m.envMapIntensity = o.envI ?? (['gloss', 'metal', 'glass', 'wet'].includes(surface) ? 1 : 0.25); }
    return m;
  }
  add(o, { cast = true, receive = true, ink = this.outlined, inkW } = {}) {
    const meshes = [];
    o.traverse?.((c) => { if (c.isMesh && !c.userData.isOutline && !c.isLineSegments2) meshes.push(c); });
    for (const c of meshes) { c.castShadow = cast; c.receiveShadow = receive; }
    if (ink) for (const c of meshes) if (!c.userData.noInk) outline(c, { width: inkW ?? 0.025, color: this.pal.ink });
    if (this.surface === 'line') for (const c of meshes) if (!c.userData.noLine) c.add(lineArt(c.geometry, { color: c.userData.lineColor || this.pal.plant[0], width: 1.6 }));
    this.scene.add(o); return o;
  }
  onUpdate(f) { this.updaters.push(f); }
  update(t) { for (const f of this.updaters) f(t); }

  // ---------------- sky, light, fog
  sky({ sun = null, stars = false, r = 900 } = {}) {
    const p = this.pal, k = new THREE.Vector3(...p.key[2]).normalize();
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { hz: { value: new THREE.Color(p.sky[0]) }, zn: { value: new THREE.Color(p.sky[1]) }, fg: { value: new THREE.Color(p.fog[0]) },
        sd: { value: k }, sc: { value: new THREE.Color(p.key[0]).multiplyScalar(4) }, sun: { value: sun ? 1 : 0 }, stars: { value: stars ? 1 : 0 } },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); vec4 q = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = q.xyww; }',
      fragmentShader: `uniform vec3 hz,zn,fg,sd,sc; uniform float sun, stars; varying vec3 vp;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ float y = vp.y; vec3 c = y > 0. ? mix(hz, zn, pow(clamp(y,0.,1.), .55)) : mix(hz, fg, smoothstep(0., -.15, y));
          if (sun > .5) { float d = max(dot(vp, sd), 0.); c += sc * (pow(d, 900.) * 3. + pow(d, 12.) * .25); }
          if (stars > .5 && y > .05) { vec3 g = floor(vp * 220.); float s = step(.996, h(g)); c += vec3(s) * .9 * smoothstep(.05,.3,y); }
          gl_FragColor = vec4(c, 1.); }` });
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), m); s.renderOrder = -1; s.frustumCulled = false;
    this.scene.add(s); this.skyMesh = s; return s;
  }
  lights({ shadow = 2048 } = {}) {
    const p = this.pal;
    const sun = new THREE.DirectionalLight(p.key[0], p.key[1]);
    sun.position.set(...p.key[2]).normalize().multiplyScalar(60);
    sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    const sc = sun.shadow.camera; sc.left = sc.bottom = -20; sc.right = sc.top = 20; sc.near = 0.5; sc.far = 300;
    this.scene.add(sun, sun.target);
    const hemi = new THREE.HemisphereLight(p.fill[0], p.fill[1], p.fill[2]); this.scene.add(hemi);
    this.sun = sun; this.hemi = hemi; return sun;
  }
  // keep the shadow box tight around what the camera sees
  fitShadow(center, radius) {
    if (!this.sun) return;
    const k = new THREE.Vector3(...this.pal.key[2]).normalize();
    const c = new THREE.Vector3(...center);
    this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(k, Math.max(60, radius * 3));
    const s = this.sun.shadow.camera, R = Math.max(3, Math.min(radius, 120));
    s.left = s.bottom = -R; s.right = s.top = R; s.far = Math.max(300, radius * 8); s.updateProjectionMatrix();
    this.sun.target.updateMatrixWorld();
  }
  fog(scale = 1) { const f = this.pal.fog; this.scene.fog = new THREE.Fog(f[0], f[1] * scale, f[2] * scale); }

  // ---------------- terrain
  terrain({ size = 300, seg, amp = 0.5, freq = 0.05, flatR = 0, flatH = 0, colors, surface, seed = this.seed, height } = {}) {
    seg = seg ?? SEG[this.facet] ?? 100;
    const cols = (colors || this.pal.ground).map((c) => new THREE.Color(c));
    const hfun = height || ((x, z) => { const f = fbm(x * freq, z * freq, seed) * amp; if (!flatR) return f; const d = Math.hypot(x, z); return flatH + (f - flatH) * Math.min(1, Math.max(0, (d - flatR) / (flatR * 0.8))); });
    let g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i), y = hfun(x, z); P.setY(i, y);
      const n = (fbm(x * 0.09 + 31, z * 0.09, seed + 5, 3) + 1) / 2;
      const c = n < 0.5 ? cols[0].clone().lerp(cols[1], n * 2) : cols[1].clone().lerp(cols[2], (n - 0.5) * 2);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (this.flat || this.facet === 'big' || this.facet === 'mid' || this.facet === 'fine') g = g.toNonIndexed();
    g.computeVertexNormals();
    const m = this.mat('#ffffff', surface || groundSurface(this.style), { extra: { vertexColors: true, flatShading: this.flat || ['big', 'mid', 'fine'].includes(this.facet) } });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.userData.noInk = true; mesh.userData.noLine = true;
    this.scene.add(mesh); this.h = hfun; this.ground = mesh;
    if (this.surface === 'line') { this.scene.add(this.gridLines(size, 2)); }
    return mesh;
  }
  gridLines(size, step) {
    const pts = [];
    for (let v = -size / 2; v <= size / 2; v += step) { pts.push(-size / 2, 0.02, v, size / 2, 0.02, v, v, 0.02, -size / 2, v, 0.02, size / 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    // thin boxes would cost more; LineSegments2 handles width robustly
    const L = lineArt(new THREE.BoxGeometry(0.001, 0.001, 0.001), { color: this.pal.plant[1] });
    L.geometry.setPositions(pts); L.material.opacity = 0.35; L.material.transparent = true; L.material.linewidth = 1;
    return L;
  }

  // ---------------- scatter helpers
  scatter(n, { area = 60, inner = 0, exclude = [], ok } = {}) {
    const out = [];
    for (let i = 0, tries = 0; out.length < n && tries < n * 40; tries++) {
      const a = this.r() * Math.PI * 2, d = inner + Math.sqrt(this.r()) * (area - inner);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (exclude.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er)) continue;
      if (ok && !ok(x, z)) continue;
      out.push([x, this.h(x, z), z, this.r()]); i++;
    }
    return out;
  }
  instanced(geo, mat, pts, { scale = [1, 1], yaw = true, tilt = 0, tint = 0.06 } = {}) {
    const im = new THREE.InstancedMesh(geo, mat, pts.length), o = new THREE.Object3D(), c = new THREE.Color();
    const base = mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1);
    pts.forEach(([x, y, z, r], i) => {
      const s = scale[0] + (scale[1] - scale[0]) * r;
      o.position.set(x, y, z); o.rotation.set((this.r() - 0.5) * tilt, yaw ? this.r() * 6.283 : 0, (this.r() - 0.5) * tilt); o.scale.setScalar(s); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      if (tint) { c.copy(base).offsetHSL((this.r() - 0.5) * tint * 0.3, (this.r() - 0.5) * tint, (this.r() - 0.5) * tint); im.setColorAt(i, c); }
    });
    if (tint && mat.color) mat.color.set('#ffffff');
    if (im.instanceColor && tint) { /* colours carry tint */ } else if (tint && mat.color) mat.color.copy(base);
    im.userData.pts = pts; im.castShadow = true; im.receiveShadow = true;
    this.clearables.push(im);
    return im;
  }
  // hide instances that sit between camera samples and their targets (kills "grass spike walls")
  clearCorridor(segs, radius = 1.2) {
    const o = new THREE.Object3D(), m = new THREE.Matrix4(), p = new THREE.Vector3();
    const dseg = (q, a, b) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], aq = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
      const L = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, t = Math.max(0, Math.min(1, (aq[0] * ab[0] + aq[1] * ab[1] + aq[2] * ab[2]) / L));
      return Math.hypot(aq[0] - ab[0] * t, aq[1] - ab[1] * t, aq[2] - ab[2] * t); };
    let hidden = 0;
    for (const im of this.clearables) {
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m); p.setFromMatrixPosition(m);
        const q = [p.x, p.y + 0.5, p.z];
        for (const [a, b, keep] of segs) { if (dseg(q, a, b) < radius && Math.hypot(q[0] - b[0], q[2] - b[2]) > keep) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); hidden++; break; } }
      }
      im.instanceMatrix.needsUpdate = true;
    }
    return hidden;
  }

  // ---------------- vegetation & rocks
  trees(n, { kind = 'round', area = 80, inner = 6, scale = [0.8, 1.4], colors, exclude = [], ok } = {}) {
    const pts = this.scatter(n, { area, inner, exclude, ok });
    const cols = colors || this.pal.plant;
    const det = this.flat || this.facet !== 'smooth' ? 0 : 2;
    let crown;
    if (kind === 'pine') crown = mergeGeometries([0, 1, 2].map((i) => new THREE.ConeGeometry(1.3 - i * 0.32, 1.8, this.flat ? 6 : 10).translate(0, 1.6 + i * 1.0, 0)));
    else if (kind === 'oak') crown = mergeGeometries([[0, 2.6, 0, 1.4], [0.9, 2.3, 0.3, 1.0], [-0.8, 2.4, -0.4, 1.05], [0.2, 3.3, -0.2, 0.9]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, det).translate(x, y, z)));
    else crown = mergeGeometries([[0, 2.2, 0, 1.1], [0.7, 1.9, 0.2, 0.8], [-0.6, 2.0, -0.3, 0.85]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, det).translate(x, y, z)));
    if (this.flat) crown = crown.toNonIndexed();
    crown.computeVertexNormals();
    const trunk = new THREE.CylinderGeometry(0.09, 0.16, kind === 'pine' ? 1.4 : 2.0, 6).translate(0, kind === 'pine' ? 0.7 : 1.0, 0);
    const g = new THREE.Group();
    g.add(this.instanced(crown, this.mat(cols[0], this.surface === 'gloss' ? 'gloss' : this.surface, {}), pts, { scale, tint: 0.12 }));
    g.add(this.instanced(trunk, this.mat(this.pal.rock[1]), pts, { scale, tint: 0 }));
    return this.add(g);
  }
  grass(n, { area = 30, inner = 2, colors, exclude = [] } = {}) {
    const blades = []; for (let i = 0; i < 6; i++) { const b = new THREE.ConeGeometry(0.022, 0.45, 3).translate(0, 0.22, 0); b.rotateZ((i / 6 - 0.5) * 0.6); b.rotateY(i * 1.05); blades.push(b); }
    const g = mergeGeometries(blades);
    return this.add(this.instanced(g, this.mat((colors || this.pal.plant)[2]), this.scatter(n, { area, inner, exclude }), { scale: [0.7, 1.3], tint: 0.1 }), { ink: false });
  }
  rocks(n, { area = 60, inner = 4, r = [0.5, 2.5], colors, exclude = [], squash = 0.7 } = {}) {
    const g = new THREE.Group(), cols = colors || this.pal.rock;
    const det = { big: 0, mid: 1, fine: 1, flat: 1 }[this.facet] ?? 4;
    for (const [x, y, z, k] of this.scatter(n, { area, inner, exclude })) {
      let geo = new THREE.IcosahedronGeometry(1, det); const P = geo.attributes.position, s = this.r() * 100;
      for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i); const f = 1 + fbm(v.x * 1.4, v.z * 1.4 + v.y, s, 3) * 0.32; v.multiplyScalar(f); if (v.y < -0.3) v.y = -0.3; P.setXYZ(i, v.x, v.y, v.z); }
      if (det < 2) geo = geo.toNonIndexed(); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, this.mat(k > 0.5 ? cols[0] : cols[1], this.surface === 'line' ? 'line' : (this.surface === 'gloss' ? 'stone' : this.surface), { flat: det < 2 }));
      const rr = r[0] + (r[1] - r[0]) * k; m.scale.set(rr * 1.4, rr * squash, rr); m.position.set(x, y + rr * 0.1, z); m.rotation.y = k * 6;
      g.add(m);
    }
    return this.add(g);
  }

  // ---------------- props & characters
  figure({ color, accent, scale = 1, head } = {}) {
    const p = this.pal, g = new THREE.Group(), M = (c) => this.mat(c);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 4, 10), M(color || p.hero)); body.position.y = 1.05;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(head ?? 0.17, 14, 10), M(accent || p.ink)); hd.position.y = 1.62;
    const limb = (x, y, L, c) => { const pv = new THREE.Group(); pv.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, L, 3, 8), M(c)); m.position.y = -L / 2 - 0.05; pv.add(m); g.add(pv); return pv; };
    const legs = [limb(-0.1, 0.72, 0.52, p.ink), limb(0.1, 0.72, 0.52, p.ink)], arms = [limb(-0.27, 1.3, 0.42, color || p.hero), limb(0.27, 1.3, 0.42, color || p.hero)];
    g.add(body, hd); g.scale.setScalar(scale);
    g.userData.walk = (ph, amp = 1) => { legs[0].rotation.x = Math.sin(ph) * 0.5 * amp; legs[1].rotation.x = -Math.sin(ph) * 0.5 * amp; arms[0].rotation.x = -Math.sin(ph) * 0.4 * amp; arms[1].rotation.x = Math.sin(ph) * 0.4 * amp; body.position.y = 1.05 + Math.abs(Math.cos(ph)) * 0.03 * amp; };
    g.userData.arms = arms;
    return g;
  }
  // jointed person with cloth that wraps the legs and a walking / stair-climbing gait (see kit/person.js)
  person(o = {}) { return makePerson(this, o); }
  quadruped({ coat, h = 0.62, len = 0.82 } = {}) { // simplified big-cat / deer rig from the original bleached-daylight skill
    const p = this.pal, g = new THREE.Group(), M = this.mat(coat || p.hero), D = this.mat(p.rock[1]);
    const torso = new THREE.Group(); torso.position.y = h; g.add(torso);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, len, 6, 12), M); body.rotation.z = Math.PI / 2; torso.add(body);
    const head = new THREE.Group(); head.position.set(len * 0.62, 0.18, 0); torso.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), M)); const mz = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M); mz.position.set(0.11, -0.03, 0); head.add(mz);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 6), M); e.position.set(-0.02, 0.12, 0.07 * s); head.add(e); }
    const legs = [];
    for (const [x, z, ph] of [[0.36, 0.1, 0], [0.36, -0.1, Math.PI], [-0.36, 0.1, Math.PI / 2], [-0.36, -0.1, Math.PI * 1.5]]) {
      const hip = new THREE.Group(); hip.position.set(x * len / 0.82, -0.05, z); torso.add(hip);
      const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 3, 8), M); up.position.y = -0.15; hip.add(up);
      const knee = new THREE.Group(); knee.position.y = -0.29; hip.add(knee);
      const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 3, 8), M); lo.position.y = -0.13; knee.add(lo);
      legs.push({ hip, knee, ph });
    }
    let prev = torso; const tail = [];
    for (let i = 0; i < 7; i++) { const s = new THREE.Group(); s.position.set(i ? -0.1 : -len * 0.6, 0, 0); prev.add(s); const m = new THREE.Mesh(new THREE.SphereGeometry(0.04 - i * 0.003, 8, 6), i > 4 ? D : M); s.add(m); tail.push(s); prev = s; }
    g.userData.walk = (ph, amp = 1) => {
      for (const L of legs) { L.hip.rotation.z = Math.sin(ph + L.ph) * 0.42 * amp; L.knee.rotation.z = -Math.max(0, Math.cos(ph + L.ph)) * 0.7 * amp; }
      tail.forEach((s, i) => { s.rotation.z = (i === 0 ? 1.05 : -0.12) + Math.sin(ph * 0.5 - i * 0.6) * 0.12; });
      torso.position.y = h + Math.sin(ph * 2) * 0.012 * amp;
    };
    g.userData.walk(0, 0);
    return g;
  }
  house({ w = 2, d = 2, h = 1.6, wall, roof, glow, roofKind = 'gable' } = {}) {
    const p = this.pal, g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(wall || p.hero)); b.position.y = h / 2; g.add(b);
    let r;
    if (roofKind === 'flat') { r = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 0.12, d * 1.05), this.mat(roof || p.rock[1])); r.position.y = h + 0.06; }
    else { r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.6, 4), this.mat(roof || p.accent2)); r.position.y = h + h * 0.3; r.rotation.y = Math.PI / 4; }
    g.add(r);
    if (glow) for (const s of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.22, h * 0.28), makeMat('glow', glow, { power: 3 })); win.position.set(s * w * 0.22, h * 0.55, d / 2 + 0.01); win.userData.noInk = true; g.add(win); }
    return g;
  }
  lantern({ color, size = 0.35, power = 3 } = {}) {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * size * 0.8 + 0.02, (t - 0.5) * size * 1.6)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, this.flat ? 8 : 16), makeMat('glow', color || this.pal.glow, { power }));
    m.userData.noInk = true; return m;
  }
  gear({ teeth = 16, r = 1, w = 0.25, hole = 0.25, color } = {}) {
    const s = new THREE.Shape(), n = teeth * 4;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * 0.86; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const hp = new THREE.Path(); hp.absarc(0, 0, r * hole, 0, Math.PI * 2, true); s.holes.push(hp);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -w / 2);
    return new THREE.Mesh(g, this.mat(color || this.pal.hero));
  }
  ridge({ width = 80, base = -2, top = 4, amp = 2, freq = 0.08, seed = 1, depth = 0.08 } = {}) {
    const s = new THREE.Shape(); s.moveTo(-width / 2, base);
    for (let i = 0; i <= 120; i++) { const x = -width / 2 + width * i / 120; s.lineTo(x, top + fbm(x * freq, seed, seed, 3) * amp); }
    s.lineTo(width / 2, base); s.lineTo(-width / 2, base);
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 2 });
  }
  boat({ hull, sail } = {}) {
    const p = this.pal, g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(-1.4, 0.35); s.lineTo(1.6, 0.35); s.lineTo(1.0, -0.25); s.lineTo(-1.1, -0.25); s.lineTo(-1.4, 0.35);
    const hg = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false }); hg.translate(0, 0, -0.45);
    g.add(new THREE.Mesh(hg, this.mat(hull || p.hero)));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), this.mat(p.rock[1])); mast.position.set(0.1, 1.9, 0); g.add(mast);
    const ss = new THREE.Shape(); ss.moveTo(0, 0); ss.lineTo(1.5, 0); ss.lineTo(0, 2.8);
    const sm = new THREE.Mesh(new THREE.ShapeGeometry(ss), this.mat(sail || p.accent2, this.surface, { extra: { side: THREE.DoubleSide } })); sm.position.set(0.15, 0.5, 0); g.add(sm);
    return g;
  }
  water({ size = 400, seg = 120, color, amp = 0.25, speed = 0.6, y = 0 } = {}) {
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const m = this.mat(color || this.pal.water, this.facet === 'fine' || this.flat ? 'facet' : 'wet', { rough: 0.25, extra: { flatShading: this.facet === 'fine' || this.flat } });
    const U = { uT: { value: 0 } };
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT; sh.vertexShader = '\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n vec2 q = (modelMatrix * vec4(position,1.)).xz; transformed.y += (sin(q.x*.35 + uT*${speed.toFixed(2)}*1.7) * .55 + sin(q.y*.47 - uT*${speed.toFixed(2)}*1.3) * .45 + sin((q.x+q.y)*.9 + uT*${speed.toFixed(2)}*2.3)*.25) * ${amp.toFixed(3)};`); };
    m.customProgramCacheKey = () => 'water' + amp + speed;
    const w = new THREE.Mesh(g, m); w.position.y = y; w.receiveShadow = true; w.userData.noInk = true;
    this.onUpdate((t) => { U.uT.value = t; });
    this.scene.add(w); return w;
  }
}

// ------------------------------------------------------------------ presets (one per style card)
const subj = (pos, r, o = {}) => ({ pos, r, cy: o.cy ?? r, eye: o.eye ?? r * 1.6, heading: o.heading ?? 0, vel: o.vel ?? [0, 0, 0], obj: o.obj || null, ...o });

const PRESETS = {
  desert(W) {
    W.sky(); W.lights(); W.fog(); W.terrain({ amp: 0.45, freq: 0.05 });
    W.rocks(26, { area: 70, inner: 5 }); W.trees(70, { area: 110, inner: 10 }); W.grass(500, { area: 30, inner: 3 });
    const cat = W.quadruped(); cat.position.set(0, W.h(0, 0), 0); W.add(cat, { ink: false });
    const big = W.rocks(1, { area: 0.01, r: [2.2, 2.2] }); big.position.set(-5, 0, -6);
    const cx = (t) => -2 + t * 0.35;
    W.onUpdate((t) => { cat.userData.walk(t * 5, 1); cat.position.x = cx(t); cat.position.y = W.h(cx(t), 0); cat.rotation.y = 0; });
    W.subjects.hero = subj([0, W.h(0, 0), 0], 0.7, { cy: 0.55, eye: 0.8, head: 0.5, heading: Math.PI / 2, povAhead: 0.4, vel: [0.35, 0, 0], obj: cat, live: (t) => [cx(t), W.h(cx(t), 0), 0] });
  },
  valley(W) {
    W.sky({ sun: true }); W.lights(); W.fog();
    W.terrain({ amp: 7, freq: 0.022, flatR: 14, flatH: 0 });
    const curve = new THREE.CatmullRomCurve3([[-90, 0, 30], [-40, 0, 8], [0, 0, 0], [40, 0, -10], [90, 0, 10]].map((p) => new THREE.Vector3(p[0], W.h(p[0], p[2]) + 0.05, p[2])));
    const track = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.18, 4), W.mat(W.pal.rock[1])); W.add(track, { cast: false });
    W.trees(160, { area: 120, inner: 8, exclude: curve.getPoints(40).map((p) => [p.x, p.z, 4]) }); W.rocks(20, { area: 100, inner: 15 });
    const cars = []; for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.0), W.mat(i ? W.pal.ground[0] : W.pal.accent)); c.geometry.translate(0, 0.65, 0); cars.push(c); W.add(c); }
    const at = (t) => (0.48 + t * 0.006) % 1;
    W.onUpdate((t) => cars.forEach((c, i) => { const u = Math.max(0, at(t) - i * 0.0135); const p = curve.getPointAt(u), q = curve.getPointAt(Math.min(1, u + 0.002)); c.position.copy(p); c.lookAt(q); c.rotateY(Math.PI / 2); }));
    const p0 = curve.getPointAt(at(0));
    W.subjects.hero = subj([p0.x, p0.y, p0.z], 1.4, { cy: 0.7, eye: 1.0, heading: Math.PI / 2, obj: cars[0], live: (t) => curve.getPointAt(at(t)).toArray() });
  },
  village(W) {
    W.sky({ sun: true }); W.lights(); W.fog(); W.terrain({ amp: 1.2, freq: 0.04, flatR: 10 });
    const P = [[0, 0, 0, 2.4, 2.0], [-4.5, 0, 2.5, 1.8, 1.5], [4.2, 0, 2.2, 2, 1.6], [-2, 0, -5, 1.6, 1.3], [3, 0, -5.5, 1.7, 1.4]];
    for (const [x, , z, w, h] of P) { const ho = W.house({ w, d: w * 0.9, h, wall: W.pal.hero, roof: W.pal.rock[1], glow: W.pal.glow }); ho.position.set(x, W.h(x, z), z); ho.rotation.y = Math.atan2(-x, 8 - z) * 0.4; W.add(ho); }
    W.trees(40, { area: 50, inner: 9, kind: 'round' }); W.grass(200, { area: 20, inner: 4 });
    const f = W.figure({ color: W.pal.accent2, scale: 0.8 }); f.position.set(0.8, W.h(0.8, 3.5), 3.5); W.add(f);
    const l = W.lantern({ size: 0.12, power: 4 }); l.position.set(0.3, 1.0, 0.1); f.add(l);
    const pl = new THREE.PointLight(W.pal.glow, 6, 8, 2); pl.position.set(1.1, 1.0, 3.6); W.scene.add(pl);
    W.onUpdate((t) => f.userData.walk(t * 4, 0.6));
    W.subjects.hero = subj([0, W.h(0, 0), 0], 2.2, { cy: 1.4, eye: 1.6 }); W.subjects.figure = subj([0.8, W.h(0.8, 3.5), 3.5], 0.7, { cy: 0.7, eye: 1.2, obj: f });
  },
  deep(W) {
    W.sky(); W.lights(); W.fog(); W.terrain({ amp: 3, freq: 0.03, seg: 60 });
    W.rocks(30, { area: 80, inner: 10 });
    const kelp = new THREE.CylinderGeometry(0.15, 0.25, 6, 5).translate(0, 3, 0);
    W.add(W.instanced(kelp, W.mat(W.pal.plant[0]), W.scatter(70, { area: 70, inner: 12 }), { scale: [0.6, 1.8], tint: 0.15 }));
    const whale = new THREE.Group(), M = W.mat(W.pal.rock[0]);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), M); body.scale.set(9, 3, 3.4); whale.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3, 4), M); tail.rotation.z = Math.PI / 2; tail.scale.set(1, 1, 0.25); tail.position.x = -10; whale.add(tail);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), W.mat(W.pal.hero)); belly.scale.set(7, 1.6, 2.6); belly.position.y = -1.4; whale.add(belly);
    whale.position.set(0, 14, -4); W.add(whale, { inkW: 0.05 });
    const diver = W.figure({ color: W.pal.accent, scale: 0.7 }); diver.position.set(3, 1.5 + W.h(3, 6), 6); diver.rotation.z = 0.5; W.add(diver);
    W.onUpdate((t) => { whale.position.x = -6 + t * 0.6; whale.rotation.z = Math.sin(t * 0.5) * 0.04; tail.rotation.y = Math.sin(t * 1.3) * 0.3; diver.userData.walk(t * 2, 0.5); });
    W.subjects.hero = subj([0, 14 - 3, -4], 9, { cy: 3, eye: 3, heading: Math.PI / 2, vel: [0.6, 0, 0], obj: whale, live: (t) => [-6 + t * 0.6, 11, -4] });
    W.subjects.tiny = subj([3, 1.5 + W.h(3, 6), 6], 0.6, { cy: 0.6, eye: 1 });
  },
  street(W) {
    W.sky({ stars: false }); W.lights(); W.fog(0.8);
    W.terrain({ amp: 0.02, freq: 0.1, size: 200, seg: 40, surface: 'wet' });
    const neon = [W.pal.accent, W.pal.accent2, W.pal.glow];
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const h = 6 + W.r() * 10, b = W.house({ w: 5, d: 6, h, wall: W.pal.rock[0], roof: W.pal.rock[1], roofKind: 'flat' });
      b.position.set(s * 7.5, 0, -i * 6.5 + 10); W.add(b);
      if (W.r() > 0.3) { const sg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6 + W.r(), 0.7 + W.r()), makeMat('glow', neon[i % 3], { power: 2.2 })); sg.position.set(s * 4.9, 3 + W.r() * 3, -i * 6.5 + 10 + 1); W.add(sg, { cast: false }); }
    }
    for (let i = 0; i < 5; i++) { const pl = new THREE.PointLight(neon[i % 3], 45, 22, 1.6); pl.position.set((i % 2 ? 1 : -1) * 3.5, 4.5, 8 - i * 10); W.scene.add(pl); }
    const rim = new THREE.DirectionalLight(W.pal.accent2, 1.2); rim.position.set(0, 6, -20); W.scene.add(rim);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) if (W.r() > 0.45) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), makeMat('glow', W.r() > 0.5 ? W.pal.glow : '#FFD9A0', { power: 1.6 })); win.position.set(s * 4.98, 2.5 + k * 1.8, -i * 6.5 + 10 + (W.r() - 0.5) * 3); win.rotation.y = -s * Math.PI / 2; W.scene.add(win); }
    const f = W.figure({ color: '#8A93B8', accent: '#2A2438' }); W.add(f);
    const um = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.35, 12, 1, true), W.mat(W.pal.hero, 'gloss', { extra: { side: THREE.DoubleSide } })); um.position.y = 2.15; f.add(um);
    const z = (t) => 6 - t * 0.9;
    W.onUpdate((t) => { f.position.set(0.5, 0, z(t)); f.rotation.y = Math.PI; f.userData.walk(t * 5, 1); });
    W.subjects.hero = subj([0.5, 0, 6], 0.9, { cy: 1, eye: 1.6, heading: Math.PI, vel: [0, 0, -0.9], obj: f, az: 14, live: (t) => [0.5, 0, z(t)] });
  },
  ruins(W) {
    W.sky({ sun: true }); W.lights(); W.fog(); W.terrain({ amp: 0.8, freq: 0.05, flatR: 8 });
    const M = W.mat(W.pal.rock[0], 'stone');
    const pill = (x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9, 1.4), M); p.position.set(x, 4.5, -6); return p; };
    const arch = new THREE.Group(); arch.add(pill(-3.5), pill(3.5)); const lint = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 1.6), M); lint.position.set(0, 9.6, -6); arch.add(lint);
    W.add(arch);
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(8 - i, 0.3, 1.2), M); st.position.set(0, 0.15 + i * 0.3, -3.6 - i * 1.0); W.add(st); }
    W.rocks(24, { area: 60, inner: 10 }); W.trees(18, { area: 60, inner: 14, kind: 'oak' });
    const f = W.figure({ scale: 0.9 }); f.position.set(0, 1.2, -6.5); f.rotation.y = Math.PI; W.add(f);
    W.subjects.hero = subj([0, 1.2, -6.5], 0.85, { cy: 0.8, eye: 1.4, heading: Math.PI, obj: f }); W.subjects.arch = subj([0, 0, -6], 5, { cy: 5, eye: 5 });
  },
  clockwork(W) {
    W.sky(); W.lights(); W.fog();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), W.mat(W.pal.ground[0], 'stone')); floor.receiveShadow = true; W.scene.add(floor); W.h = () => 0;
    const rig = new THREE.Group(); rig.position.y = 2.2; W.add(rig);
    const specs = [[0, 0, 1.6, 24, 1], [2.35, 0.9, 0.9, 14, -1.71], [-2.1, -0.6, 0.75, 12, -2.0], [0.9, 2.1, 0.6, 10, -2.4], [-1.1, 1.9, 0.5, 8, 3]];
    const gs = specs.map(([x, y, r, n, sp], i) => { const g = W.gear({ teeth: n, r, w: 0.22, color: i === 3 ? W.pal.accent2 : W.pal.hero }); g.position.set(x, y, i % 2 ? 0.25 : 0); rig.add(g); return [g, sp]; });
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), W.mat(W.pal.accent, 'metal', { rough: 0.2 })); heart.position.set(0, 0, 0.3); rig.add(heart);
    W.rocks(10, { area: 30, inner: 8, r: [0.4, 1.2] });
    W.onUpdate((t) => { gs.forEach(([g, sp]) => { g.rotation.z = t * sp * 0.6; }); heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 6)) ** 8 * 0.12); });
    W.subjects.hero = subj([0, 0.4, 0], 2.4, { cy: 1.8, eye: 2.9, obj: rig, az: 18 }); W.subjects.detail = subj([0, 1.9, 0.3], 0.5, { cy: 0.3, eye: 0.3 });
  },
  terrace(W) {
    W.sky({ sun: true }); W.lights(); W.fog();
    const hf = (x, z) => z * -0.35 + fbm(x * 0.03, z * 0.03, 3) * 3;
    W.terrain({ height: hf, size: 240 });
    const bush = new THREE.SphereGeometry(1, W.flat ? 6 : 12, 8).scale(0.62, 0.62, 1.25);
    const pts = [];
    for (let row = -16; row < 40; row++) for (let i = -60; i < 60; i++) { const x = i * 0.95 + (row % 2) * 0.45, z = row * 1.15 + Math.sin(i * 0.12) * 0.5; if (Math.abs(z - 0.8) < 0.5) continue; pts.push([x, hf(x, z) + 0.2, z, W.r()]); }
    W.add(W.instanced(bush, W.mat(W.pal.plant[1], 'clay'), pts, { scale: [0.48, 0.58], yaw: false, tint: 0.12 }));
    W.trees(26, { kind: 'oak', area: 90, inner: 20, colors: [W.pal.hero, W.pal.hero, W.pal.hero] });
    const f = W.figure({ color: W.pal.accent, scale: 0.85 }); f.position.set(0, hf(0, 0.8) + 0.05, 0.8); W.add(f);
    W.onUpdate((t) => { f.position.x = -2 + t * 0.4; f.position.y = hf(f.position.x, 0.8) + 0.05; f.rotation.y = Math.PI / 2; f.userData.walk(t * 4, 0.7); });
    W.subjects.hero = subj([0, hf(0, 0.8), 0.8], 0.8, { cy: 0.8, eye: 1.3, heading: Math.PI / 2, vel: [0.4, 0, 0], obj: f, live: (t) => [-2 + t * 0.4, hf(-2 + t * 0.4, 0.8), 0.8] });
  },
  toytown(W) {
    W.sky(); W.lights(); W.fog(); W.terrain({ amp: 0.0, size: 220, seg: 10 });
    const cols = [W.pal.hero, W.pal.accent, W.pal.accent2, W.pal.plant[0], '#F7F7F2'];
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      if (gx === 0 && gz === 0) continue;
      const k = W.r(), h = 1 + k * 3.5, b = W.house({ w: 2.6, d: 2.6, h, wall: cols[(gx * 7 + gz * 3 + 40) % 5], roof: cols[(gx + gz + 40) % 5], roofKind: k > 0.5 ? 'flat' : 'gable' });
      b.position.set(gx * 5, 0, gz * 5); W.add(b);
    }
    const hero = W.house({ w: 3, d: 3, h: 5, wall: W.pal.hero, roof: W.pal.accent }); W.add(hero);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 1.6).rotateX(-Math.PI / 2), W.mat(W.pal.rock[1], 'gloss')); road.position.set(0, 0.01, 2.5); W.add(road, { cast: false });
    const cars = [0, 1, 2, 3].map((i) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.6, 4, 8).rotateZ(Math.PI / 2), W.mat(cols[i])); c.position.y = 0.32; W.add(c); return c; });
    W.trees(60, { area: 60, inner: 25 });
    W.onUpdate((t) => cars.forEach((c, i) => { c.position.x = ((t * 3 + i * 11) % 44) - 22; c.position.z = 2.5 + (i % 2 ? 0.4 : -0.4); }));
    W.subjects.hero = subj([0, 0, 0], 3, { cy: 2.5, eye: 3, obj: hero }); W.subjects.car = subj([0, 0, 2.5], 0.6, { cy: 0.3, eye: 0.4, vel: [3, 0, 0] });
  },
  paper(W) {
    W.sky({ sun: true }); W.lights(); W.fog(0.7); W.h = () => 0;
    const cols = [W.pal.ground[0], W.pal.ground[1], W.pal.plant[0], W.pal.ground[2], W.pal.rock[1]];
    cols.forEach((c, i) => { const g = W.ridge({ width: 140, base: -4, top: 1 + i * 1.6, amp: 1.6 + i * 0.4, freq: 0.06 - i * 0.006, seed: i * 3 + 1 }); const m = new THREE.Mesh(g, W.mat(c, 'paper')); m.position.z = -4 - i * 7; m.position.y = -1; W.add(m); });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 40).rotateX(-Math.PI / 2), W.mat(W.pal.ground[0], 'paper')); ground.position.set(0, -0.6, 4); W.add(ground, { cast: false });
    const sun = new THREE.Mesh(new THREE.CircleGeometry(4, 40), W.mat(W.pal.accent2 === '#6E8B74' ? '#F2B880' : W.pal.glow, 'basic')); sun.position.set(-10, 9, -45); W.scene.add(sun);
    const ho = W.house({ w: 1.6, d: 0.2, h: 1.4, wall: W.pal.paper, roof: W.pal.accent }); ho.position.set(1.5, -0.6, 0.5); W.add(ho);
    const tr = W.trees(1, { area: 0.01, inner: 0, scale: [0.6, 0.6] }); tr.position.set(-1.8, -0.6, 0.2);
    W.subjects.hero = subj([1.5, -0.6, 0.5], 1.2, { cy: 0.9, eye: 1.1 });
  },
  mesa(W) {
    W.sky({ sun: true }); W.lights(); W.fog(); W.terrain({ amp: 0.6, freq: 0.03, size: 500, seg: 40 });
    const M = W.mat(W.pal.rock[0], 'facet');
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.28 + W.r(), d = 30 + W.r() * 60, r = 6 + W.r() * 14, h = 10 + W.r() * 18;
      let g = new THREE.CylinderGeometry(r * 0.8, r, h, 6 + (i % 3), 3); const P = g.attributes.position;
      for (let k = 0; k < P.count; k++) if (Math.abs(P.getY(k)) < h / 2 - 0.01) { P.setX(k, P.getX(k) * (1 + (W.r() - 0.5) * 0.25)); P.setZ(k, P.getZ(k) * (1 + (W.r() - 0.5) * 0.25)); }
      g = g.toNonIndexed(); g.computeVertexNormals();
      const m = new THREE.Mesh(g, M); m.position.set(Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d - 20); W.add(m);
    }
    W.rocks(30, { area: 50, inner: 4, r: [0.3, 1.6] }); W.trees(20, { area: 60, inner: 8, scale: [0.4, 0.7] });
    const f = W.figure({ color: W.pal.hero, accent: W.pal.ink }); W.add(f);
    W.onUpdate((t) => { f.position.set(-1 + t * 0.5, W.h(-1 + t * 0.5, 0), 0); f.rotation.y = Math.PI / 2; f.userData.walk(t * 4, 1); });
    W.subjects.hero = subj([0, W.h(0, 0), 0], 0.9, { cy: 0.9, eye: 1.6, heading: Math.PI / 2, vel: [0.5, 0, 0], obj: f, live: (t) => [-1 + t * 0.5, W.h(-1 + t * 0.5, 0), 0] });
  },
  studio(W) {
    W.lights(); W.scene.background = new THREE.Color(W.pal.sky[0]); W.h = () => 0;
    // cyclorama: flat floor (z 30 -> -6), quarter curve r=8, back wall up to y 40
    const R = 8, Lf = 36, Lc = R * Math.PI / 2, Lw = 32, L = Lf + Lc + Lw;
    const cyc = new THREE.PlaneGeometry(90, L, 1, 80); const P = cyc.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const v = P.getY(i) + L / 2; let y, z;
      if (v < Lf) { y = 0; z = 30 - v; }
      else if (v < Lf + Lc) { const a = (v - Lf) / R; y = R - Math.cos(a) * R; z = -6 - Math.sin(a) * R; }
      else { y = R + (v - Lf - Lc); z = -6 - R; }
      P.setXYZ(i, P.getX(i), y, z);
    }
    cyc.computeVertexNormals();
    const cm = new THREE.Mesh(cyc, W.mat(W.pal.ground[0], 'clay')); cm.receiveShadow = true; W.scene.add(cm);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.6, 48), W.mat(W.pal.ground[2], 'clay')); plinth.position.y = 0.3; W.add(plinth);
    const bonsai = new THREE.Group(); bonsai.position.y = 0.6;
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.3, 0.6, 0.1], [-0.2, 1.2, 0], [0.4, 1.8, -0.1], [0.9, 2.1, 0.1]].map((p) => new THREE.Vector3(...p)));
    bonsai.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.13, 8), W.mat(W.pal.hero, 'clay')));
    for (const [x, y, z, r] of [[0.9, 2.3, 0.1, 0.55], [0.2, 2.1, 0, 0.5], [-0.4, 1.5, 0.1, 0.42], [0.7, 1.7, -0.3, 0.38]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), W.mat(W.pal.plant[0], 'clay')); c.scale.y = 0.55; c.position.set(x, y, z); bonsai.add(c); }
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.35, 32), W.mat(W.pal.accent, 'clay')); pot.position.y = 0.17; bonsai.add(pot);
    W.add(bonsai);
    W.subjects.hero = subj([0, 0.6, 0], 1.4, { cy: 1.2, eye: 1.35, obj: bonsai }); W.subjects.detail = subj([0.9, 2.9, 0.1], 0.4, { cy: 0, eye: 0 });
  },
  glass(W) {
    W.lights(); W.scene.background = new THREE.Color(W.pal.sky[0]); W.fog(); W.h = () => 0;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), W.mat(W.pal.ground[0], 'clay')); floor.receiveShadow = true; W.scene.add(floor);
    const G = [new THREE.SphereGeometry(1, 48, 32), new THREE.IcosahedronGeometry(1, 0), new THREE.TorusGeometry(1, 0.35, 24, 64), new THREE.TorusKnotGeometry(1, 0.32, 160, 24), new THREE.CylinderGeometry(0.8, 0.8, 2, 6)];
    const objs = [];
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(G[i % G.length], W.mat(W.pal.plant[i % 3], 'glass')); const k = i - 3; m.position.set(k * 2.6, 1.4 + (i % 2) * 0.6, -k * 1.6); m.scale.setScalar(i === 3 ? 1.4 : 0.8); W.add(m); objs.push(m); }
    W.onUpdate((t) => objs.forEach((o, i) => { o.rotation.y = t * 0.25 * (i % 2 ? 1 : -1); o.position.y = 1.4 + (i % 2) * 0.6 + Math.sin(t * 0.8 + i) * 0.12; }));
    W.subjects.hero = subj([0, 0.4, 0], 1.6, { cy: 1.2, eye: 1.4, obj: objs[3] });
  },
  isle(W) {
    W.sky(); W.lights(); W.fog(); W.h = (x, z) => Math.hypot(x, z) < 10 ? fbm(x * 0.12, z * 0.12, 2) * 0.5 : -50;
    let top = new THREE.CircleGeometry(10, 9, 0).rotateX(-Math.PI / 2); top = top.toNonIndexed();
    W.add(new THREE.Mesh(top, W.mat(W.pal.ground[0])), { cast: false });
    let base = new THREE.ConeGeometry(10, 12, 9, 3); base.rotateX(Math.PI); base.translate(0, -6, 0); const P = base.attributes.position;
    for (let i = 0; i < P.count; i++) if (P.getY(i) < -0.1) { P.setX(i, P.getX(i) * (0.8 + W.r() * 0.4)); P.setZ(i, P.getZ(i) * (0.8 + W.r() * 0.4)); }
    base = base.toNonIndexed(); base.computeVertexNormals(); W.add(new THREE.Mesh(base, W.mat(W.pal.rock[0])));
    W.trees(14, { area: 8, inner: 3, scale: [0.5, 0.8] });
    const ho = W.house({ w: 1.6, d: 1.4, h: 1.3, wall: '#FFFFFF', roof: W.pal.accent }); ho.position.set(-1.5, 0, 1); W.add(ho);
    const mill = new THREE.Group(); const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 3, 8), W.mat('#FFFFFF')); tw.position.y = 1.5; mill.add(tw);
    const blades = new THREE.Group(); blades.position.set(0, 2.9, 0.5); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.05), W.mat(W.pal.hero)); b.position.y = 0.8; const pv = new THREE.Group(); pv.rotation.z = i * Math.PI / 2; pv.add(b); blades.add(pv); }
    mill.add(blades); mill.position.set(3, 0, -2); W.add(mill);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), W.mat(W.pal.water)); sea.position.y = -30; W.scene.add(sea);
    W.onUpdate((t) => { blades.rotation.z = t * 1.2; });
    W.subjects.hero = subj([0, -2, 0], 9, { cy: 2, eye: 3 }); W.subjects.house = subj([-1.5, 0, 1], 1.2, { cy: 0.9, eye: 1.2 });
  },
  pines(W) {
    W.sky({ stars: true }); W.lights(); W.fog(); W.terrain({ amp: 2.2, freq: 0.03, flatR: 8 });
    W.trees(180, { kind: 'pine', area: 120, inner: 7, scale: [0.9, 2.2] }); W.rocks(14, { area: 60, inner: 8, r: [0.4, 1.2] });
    const cab = W.house({ w: 3, d: 2.6, h: 2, wall: '#6E4A3A', roof: W.pal.ground[0], glow: W.pal.glow }); cab.position.set(0, W.h(0, 0), 0); W.add(cab);
    const pl = new THREE.PointLight(W.pal.glow, 14, 12, 2); pl.position.set(0, 1.2, 2.2); W.scene.add(pl);
    W.subjects.hero = subj([0, W.h(0, 0), 0], 2, { cy: 1.4, eye: 1.4, obj: cab });
  },
  meadow(W) {
    W.sky(); W.lights(); W.fog(); W.terrain({ amp: 2.5, freq: 0.025, flatR: 8 });
    W.trees(40, { area: 90, inner: 10, kind: 'round' });
    const big = W.trees(1, { area: 0.01, scale: [2.2, 2.2] }); big.position.set(-5, 0, -4);
    const f = W.figure({ color: W.pal.hero, accent: W.pal.accent, head: 0.32 }); f.position.set(0, W.h(0, 0), 0); W.add(f, { inkW: 0.03 });
    W.onUpdate((t) => { f.userData.walk(t * 6, 0.8); f.userData.arms[1].rotation.z = 0.6 + Math.sin(t * 5) * 0.3; });
    W.subjects.hero = subj([0, W.h(0, 0), 0], 1, { cy: 1, eye: 1.62, obj: f });
  },
  blueprint(W) {
    W.scene.background = new THREE.Color(W.pal.sky[1]); W.lights(); W.fog(); W.h = () => 0;
    W.scene.add(W.gridLines(120, 2));
    const eng = new THREE.Group(); eng.position.y = 1.8;
    const block = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 2.2), W.mat(W.pal.ground[0], 'line')); eng.add(block);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 16), W.mat(W.pal.ground[0], 'line')); c.position.set(-1.35 + i * 0.9, 1.5, 0); eng.add(c); }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 12).rotateZ(Math.PI / 2), W.mat(W.pal.ground[0], 'line')); shaft.position.set(1, -0.6, 0); eng.add(shaft);
    const fly = W.gear({ teeth: 20, r: 1.3, w: 0.3 }); fly.material = W.mat(W.pal.ground[0], 'line'); fly.rotation.y = Math.PI / 2; fly.position.set(3.8, -0.6, 0); eng.add(fly);
    const hot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.45, 16), makeMat('glow', W.pal.accent, { power: 1.6 })); hot.position.set(-0.45, 1.5, 0); hot.userData.lineColor = W.pal.accent; eng.add(hot);
    W.add(eng, { ink: false });
    W.onUpdate((t) => { fly.rotation.x = t * 1.5; });
    W.subjects.hero = subj([0, 0, 0], 3, { cy: 2, eye: 2.4, obj: eng }); W.subjects.detail = subj([-0.45, 3.3, 0], 0.8, { cy: 0, eye: 0 });
  },
  sea(W) {
    W.sky({ sun: true }); W.lights(); W.fog(); W.h = () => 0;
    W.water({ amp: 0.35, speed: 0.8, seg: 160, size: 500 });
    const b = W.boat(); W.add(b);
    const x = (t) => -3 + t * 1.2;
    W.onUpdate((t) => { b.position.set(x(t), 0.1 + Math.sin(t * 1.4) * 0.12, 0); b.rotation.z = Math.sin(t * 1.1) * 0.06; b.rotation.x = Math.sin(t * 0.9) * 0.05; });
    for (let i = 0; i < 3; i++) { const isl = W.rocks(1, { area: 0.01, r: [6 + i * 3, 6 + i * 3], squash: 0.5 }); isl.position.set(-60 + i * 50, -2, -120 - i * 20); }
    W.subjects.hero = subj([0, 0, 0], 1.8, { cy: 1.4, eye: 1.8, heading: Math.PI / 2, vel: [1.2, 0, 0], obj: b, live: (t) => [x(t), 0, 0] });
  },
  // blank world for fully custom sets: sets.<id> = { world: 'empty', build(W, THREE) {...} } builds nothing first
  empty(W) { W.h = () => 0; },
  lanterns(W) {
    W.sky({ stars: true }); W.lights(); W.fog(); W.terrain({ amp: 0.02, size: 200, seg: 20 });
    const cols = [W.pal.accent, W.pal.accent2, W.pal.glow, '#FFE6A8'];
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const h = 3 + W.r() * 2.5; const b = W.house({ w: 4, d: 4.5, h, wall: W.pal.rock[0], roof: W.pal.rock[1], roofKind: W.r() > 0.5 ? 'flat' : 'gable', glow: W.r() > 0.4 ? W.pal.glow : null }); b.position.set(s * 5.5, 0, -i * 5); b.rotation.y = s * -Math.PI / 2; W.add(b); }
    const strings = [];
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) { const L = W.lantern({ color: cols[(i + k) % 4], size: 0.28, power: 1.7 }); const x = -3.2 + k * 1.07; L.position.set(x, 4.6 - Math.sin((k / 6) * Math.PI) * 0.6, -i * 5 + 1); W.add(L, { cast: false }); strings.push(L); }
    const big = W.lantern({ color: W.pal.accent, size: 1.4, power: 2 }); big.position.set(0, 3.2, -46); W.add(big, { cast: false });
    for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(cols[i], 8, 16, 2); pl.position.set(0, 4, -i * 12); W.scene.add(pl); }
    for (let i = 0; i < 6; i++) { const f = W.figure({ color: cols[i % 4], scale: 0.9 }); f.position.set(-2 + (i % 3) * 2, 0, -8 - i * 5); f.rotation.y = Math.PI; W.add(f); }
    W.onUpdate((t) => strings.forEach((L, i) => { L.rotation.z = Math.sin(t * 1.2 + i) * 0.08; }));
    W.subjects.hero = subj([0, 0, -22], 5, { cy: 2.4, eye: 1.7, az: 0 }); W.subjects.lantern = subj([0, 0, -46], 2, { cy: 3.2, eye: 3.2, az: 0 });
  },
};
export const WORLD_NAMES = Object.keys(PRESETS);

export function buildWorld(style, pal, o = {}) {
  const W = new World(pal, style, o);
  const fn = PRESETS[o.world || style.world] || PRESETS.desert;
  try { fn(W); }
  catch (e) { console.error('[world] preset failed, using fallback', e); const F = new World(pal, style, o); PRESETS.desert(F); return finish(F); }
  return finish(W);
}
function finish(W) {
  if (!W.sun) W.lights();
  if (!W.subjects.hero) W.subjects.hero = subj([0, 0, 0], 1);
  return W;
}
