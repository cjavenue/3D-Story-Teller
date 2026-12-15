// Sri Pada · a poya night climb · 60 s · 9:16 · Card 14 Blue Hour Pines, recoloured (sripadaNight / sripadaDawn)
import { makeFilm } from '../../kit/film.js';
import { fbm } from '../../kit/world.js';
import { makeMat } from '../../kit/materials.js';

const q = new URLSearchParams(location.search);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const subj = (pos, r, o = {}) => ({ pos, r, cy: o.cy ?? r, eye: o.eye ?? r * 1.6, heading: o.heading ?? 0, vel: o.vel ?? [0, 0, 0], obj: o.obj || null, ...o });
const reset = (W) => { W.scene.clear(); W.clearables = []; W.updaters = []; W.subjects = {}; W.sun = null; W.skyMesh = null; W.scene.fog = null; };

// ------------------------------------------------------------ pilgrims: the kit's person rig (kit/person.js)
const SKIN = ['#7A4E35', '#8D5B3E', '#6A422C', '#9A6848'];
const pilgrim = (W, c) => W.person({ ...c, outfit: c.female ? 'saree' : c.sarong ? 'sarong' : 'trousers' });
const STAIR = 0.56; // step depth: one cycle of the climbing gait = two steps
const CAST = [
  { cloth: '#EDE9E2', stick: true, lean: 0.16, hair: '#DAD5CD', skin: SKIN[2], sarong: true }, { cloth: '#F2EEE6', female: true, skin: SKIN[1] }, { cloth: '#E9E4DA', scale: 0.62, skin: SKIN[3] },
  { cloth: '#EFECE4', sarong: true }, { cloth: '#F0ECE4', female: true, shawl: '#E6A24A', skin: SKIN[0] },
  { cloth: '#DCE3EA', skin: SKIN[1] }, { cloth: '#F2EEE6', female: true, skin: SKIN[3], hair: '#A9A49E', lean: 0.1 }, { cloth: '#EAE6DD', skin: SKIN[2] },
  { cloth: '#EFEBE3', female: true, skin: SKIN[1] }, { cloth: '#E8E3D9', sarong: true, skin: SKIN[0] }, { cloth: '#F1EDE5', scale: 0.7, skin: SKIN[1] },
  { cloth: '#EDE9E1', female: true, skin: SKIN[2] },
];

// ------------------------------------------------------------ 1. valley: moonlit Sri Pada with the lamp path
function valley(W, THREE) {
  reset(W);
  const PK = 78;
  const H = (x, z) => {
    const d = Math.hypot(x, z);
    const peak = PK * Math.pow(Math.max(0, 1 - d / 72), 1.55);
    const ridge = 26 * Math.exp(-(((z + 10) / 34) ** 2)) * Math.max(0, 1 - Math.abs(x) / 260);
    return peak + ridge * (1 - sm(0, 40, peak)) + fbm(x * 0.018, z * 0.018, 3, 4) * 9 + fbm(x * 0.07, z * 0.07, 9, 2) * 1.4 * (1 - sm(40, 70, peak));
  };
  W.sky({ stars: true, r: 1600 }); W.lights({ shadow: 2048 }); W.fog(2.2);
  W.skyMesh.material.uniforms.hz.value.set('#3E5894'); W.sun.intensity = 1.5; W.hemi.intensity = 1.2;
  const T = W.terrain({ size: 900, seg: 230, height: H });
  const P = T.geometry.attributes.position, C = T.geometry.attributes.color, rk = new THREE.Color(W.pal.rock[0]), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); const k = sm(48, 66, y); if (k > 0) { c.fromBufferAttribute(C, i).lerp(rk, k * 0.85); C.setXYZ(i, c.r, c.g, c.b); } }
  // the lamp-lit path: switchbacks from Nallathanni side up to the summit
  const pts = [];
  for (let i = 0; i <= 520; i++) { const u = i / 520, d = 118 * (1 - u) + 1.5, th = 0.42 + 0.16 * Math.sin(u * Math.PI * 11) * (1 - u * 0.6); const x = Math.sin(th) * d, z = Math.cos(th) * d; pts.push([x, H(x, z) + 0.6, z]); }
  const lampG = new THREE.SphereGeometry(0.24, 6, 4), lamps = new THREE.InstancedMesh(lampG, makeMat('glow', W.pal.glow, { power: 5 }), pts.length), m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); lamps.setMatrixAt(i, m4); }); lamps.castShadow = false; W.scene.add(lamps);
  const near = (x, z) => { for (let i = 0; i < pts.length; i += 4) if (Math.abs(pts[i][0] - x) < 6 && Math.abs(pts[i][2] - z) < 6) return true; return false; };
  W.trees(1100, { kind: 'pine', area: 320, inner: 4, scale: [1.2, 2.6], ok: (x, z) => H(x, z) < 52 && !near(x, z) });
  W.trees(500, { kind: 'round', area: 320, inner: 4, scale: [1.4, 2.8], ok: (x, z) => H(x, z) < 44 && !near(x, z) });
  // summit shrine light
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2, 2.6), makeMat('glow', '#FFE2B0', { power: 2.2 })); top.position.set(0, H(0, 0) + 1, 0); W.scene.add(top);
  // Nallathanni: town lights at the foot
  for (let i = 0; i < 70; i++) { const a = 0.25 + W.r() * 0.5, d = 125 + W.r() * 40, x = Math.sin(a) * d, z = Math.cos(a) * d; const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), makeMat('glow', W.r() > 0.3 ? '#FFC27A' : '#FFE9C4', { power: 3 })); b.position.set(x, H(x, z) + 0.5, z); W.scene.add(b); }
  // full moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.MeshBasicMaterial({ color: "#FFF4DC", fog: false })); moon.position.set(18, 177, -264); W.scene.add(moon);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(26, 24, 16), new THREE.MeshBasicMaterial({ color: "#8FA6D8", transparent: true, opacity: 0.08, fog: false, depthWrite: false })); W.scene.add(halo);
  // the moon sits at "infinity": a fixed world direction, taken from the opening frame, kept at a fixed distance from the lens
  moon.geometry = new THREE.SphereGeometry(6.5, 32, 20); halo.geometry = new THREE.SphereGeometry(19, 24, 16);
  let mdir = null; const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  W.scene.onBeforeRender = (r, sc, cam) => {
    if (!mdir) { cam.matrixWorld.extractBasis(_r, _u, _f); mdir = _f.clone().negate().addScaledVector(_r, -0.2).addScaledVector(_u, 0.36).normalize(); }
    moon.position.copy(cam.position).addScaledVector(mdir, 420); halo.position.copy(moon.position);
  };
  W.subjects.hero = subj([0, 34, 0], 30, { cy: 8, eye: 8 });
  const mid = pts[250]; W.subjects.path = subj([mid[0], mid[1] - 2, mid[2]], 12, { cy: 4, eye: 4 });
}

// ------------------------------------------------------------ 2. the steps at night
const xc = (z) => 1.6 * Math.sin(z * 0.06), yp = (z) => -z * 0.42;
function steps(W, THREE) {
  reset(W);
  const H = (x, z) => { const dx = Math.abs(x - xc(z)); const bank = Math.pow(Math.max(0, dx - 1.5), 1.25) * 0.55 + fbm(x * 0.12, z * 0.12, 4, 3) * 1.6 * sm(1.5, 5, dx); return yp(z) - 0.18 + bank; };
  W.sky({ stars: true }); W.lights({ shadow: 2048 }); W.fog(0.35);
  W.terrain({ size: 320, seg: 170, height: H });
  // stone steps
  const stepG = new THREE.BoxGeometry(2.3, 0.26, 0.62), sz = []; for (let z = 18; z > -150; z -= 0.56) sz.push(z);
  const st = new THREE.InstancedMesh(stepG, W.mat(W.pal.rock[0], 'stone', { flat: true }), sz.length), o = new THREE.Object3D(), col = new THREE.Color();
  sz.forEach((z, i) => { const zq = z; o.position.set(xc(zq), yp(zq) - 0.06, zq); o.rotation.set(0, Math.atan(1.6 * 0.06 * Math.cos(zq * 0.06)) * -1, 0); o.updateMatrix(); st.setMatrixAt(i, o.matrix); col.set(W.pal.rock[0]).offsetHSL(0, 0, (W.r() - 0.5) * 0.06); st.setColorAt(i, col); });
  st.castShadow = st.receiveShadow = true; W.scene.add(st);
  // lamp posts + rail
  const postM = W.mat('#2B2F36', 'metal', { rough: 0.5 }), bulbM = makeMat('glow', W.pal.glow, { power: 6 }), lampPos = [];
  for (let k = 0, z = 14; z > -150; z -= 4.6, k++) {
    const s = k % 2 ? 1 : -1, x = xc(z) + s * 1.45, y = yp(z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.5, 6), postM); post.position.set(x, y + 1.25, z); W.scene.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.035), postM); arm.position.set(x - s * 0.18, y + 2.45, z); W.scene.add(arm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbM); b.position.set(x - s * 0.36, y + 2.36, z); W.scene.add(b); lampPos.push(b.position.toArray());
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.65, 5), postM); const z2 = z - 2.3; rail.position.set(xc(z2) + s * 1.3, yp(z2) + 0.95, z2); rail.rotation.x = Math.PI / 2 - Math.atan(0.42); W.scene.add(rail);
  }
  for (const [i, z0] of [[0, 6], [1, 1.4], [2, -3.2], [3, -7.8], [4, -12.4], [5, -17], [6, -26.2]]) { const pl = new THREE.PointLight(W.pal.glow, 9, 13, 1.6); const k = Math.round((14 - z0) / 4.6), z = 14 - k * 4.6, s = k % 2 ? 1 : -1; pl.position.set(xc(z) + s * 1.1, yp(z) + 2.3, z); W.scene.add(pl); }
  const off = (x, z) => Math.abs(x - xc(z)) > 3.6 && z < 24 && z > -160;
  W.trees(420, { kind: 'pine', area: 150, inner: 0, scale: [1.1, 2.4], ok: off });
  W.trees(260, { kind: 'round', area: 150, inner: 0, scale: [1.2, 2.2], ok: off });
  W.rocks(40, { area: 90, inner: 0, r: [0.3, 1.1], exclude: [] });
  // pilgrims climbing
  const people = CAST.map((c, i) => { const p = pilgrim(W, c); W.scene.add(p); return { p, c, s0: 2 + i * 1.55 + (i % 3) * 0.3, lane: [(-0.45), 0.4, -0.1, 0.35, -0.4, 0.1, -0.3, 0.45, -0.2, 0.3, 0.15, -0.35][i], v: 0.46 + (i % 4) * 0.03 - (c.stick ? 0.1 : 0) }; });
  people[2].s0 = people[1].s0 + 0.6; people[2].lane = people[1].lane + 0.42; // child beside mother
  const zOf = (P, t) => 6 - P.s0 - P.v * (t - 12);
  const place = (P, t) => { const z = zOf(P, t), x = xc(z) + P.lane; P.p.position.set(x, yp(z) - 0.05, z); P.p.rotation.y = Math.PI + Math.atan(1.6 * 0.06 * Math.cos(z * 0.06)); P.p.userData.gait((6 - z) / (2 * STAIR) + P.s0 * 0.37, { climb: 1 }); };
  W.onUpdate((t) => people.forEach((P) => place(P, t)));
  const live = (P, dy = 0) => (t) => { const z = zOf(P, t); return [xc(z) + P.lane, yp(z) + dy, z]; };
  const lead = people[1], elder = people[0];
  W.subjects.hero = subj(live(lead)(12), 0.9, { cy: 0.95, eye: 1.55, heading: Math.PI, vel: [0, 0.18, -0.44], obj: lead.p, live: live(lead) });
  const lb = lampPos[3]; W.subjects.detail = subj([lb[0], lb[1] - 0.2, lb[2]], 0.6, { cy: 0.2, eye: 0.2, heading: Math.PI });
  W.subjects.elder = subj(live(elder)(30), 0.85, { cy: 1.0, eye: 1.45, heading: Math.PI, obj: elder.p, live: live(elder) });
  W.subjects.group = subj(live(people[5])(23), 4.2, { cy: 1, eye: 1.6, heading: Math.PI, live: live(people[5]) });
  W.subjects.line = subj([xc(-28), yp(-28), -28], 7, { cy: 3, eye: 3, heading: Math.PI });
  const lp = lampPos[6]; W.subjects.lamp = subj([lp[0], lp[1] - 1.0, lp[2]], 1.3, { cy: 1, eye: 1, heading: Math.PI });
}

// ------------------------------------------------------------ 3. summit at sunrise
function summit(W, THREE) {
  reset(W);
  const H = (x, z) => { const d = Math.hypot(x, z); if (d < 9.5) return 0; const k = d - 9.5; return -Math.pow(k, 1.22) * 1.25 + fbm(x * 0.05, z * 0.05, 6, 3) * 3 * sm(0, 12, k); };
  W.sky({ sun: true, r: 1600 }); W.lights({ shadow: 2048 }); W.fog();
  W.terrain({ size: 260, seg: 150, height: (x, z) => Math.max(-60, H(x, z)) });
  // sea of cloud
  const cg = new THREE.PlaneGeometry(2400, 2400, 150, 150).rotateX(-Math.PI / 2); const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i); cp.setY(i, fbm(x * 0.012, z * 0.012, 2, 4) * 5 + fbm(x * 0.05, z * 0.05, 8, 2) * 1.2); }
  const cg2 = cg.toNonIndexed(); cg2.computeVertexNormals();
  const cloud = new THREE.Mesh(cg2, makeMat('facet', '#F3E4DC', { rough: 1 })); cloud.position.y = -26; cloud.receiveShadow = true; W.scene.add(cloud);
  // far peaks above the cloud
  for (const [x, z, h, r] of [[-260, -380, 30, 70], [180, -520, 22, 60], [-520, 160, 26, 80], [420, 360, 18, 60]]) { const pk = new THREE.Mesh(new THREE.ConeGeometry(r, h + 26, 7).toNonIndexed(), W.mat(W.pal.ground[2], 'facet')); pk.position.set(x, -26 + (h + 26) / 2 - 8, z); W.scene.add(pk); }
  // the shadow of the peak: a triangle on the cloud, pointing west, away from the sun
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-24, 0, 42, -24, 0, -42, -520, 0, 0], 3)); sg.computeVertexNormals();
  const shM = new THREE.MeshBasicMaterial({ color: '#33406B', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const shadow = new THREE.Mesh(sg, shM); shadow.position.y = -19.5; shadow.renderOrder = 3; W.scene.add(shadow);
  // shrine, wall, bell
  const white = W.mat('#EFEAE0', 'clay'), roofM = W.mat('#6E3A2C', 'clay');
  const hall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 4), white); hall.position.set(-2.5, 1.4, -1); W.add(hall, { ink: false });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.6, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 1); roof.position.set(-2.5, 3.6, -1); W.add(roof, { ink: false });
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), W.mat('#D9B35A', 'metal')); fin.position.set(-2.5, 4.8, -1); W.add(fin, { ink: false });
  for (const dz of [-0.6, 0.6]) { const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.7), makeMat('glow', '#FFD9A0', { power: 1.2 })); door.position.set(0.11, 0.85, -1 + dz * 1.3); door.rotation.y = Math.PI / 2; W.scene.add(door); }
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(9.3, 9.3, 0.85, 56, 1, true), W.mat('#E6E0D4', 'clay', { extra: { side: THREE.DoubleSide } })); wall.position.y = 0.42; W.add(wall, { ink: false });
  const bell = new THREE.Group(); const bp = (z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 0.2), white); m.position.set(0, 1.3, z); return m; };
  bell.add(bp(-0.8), bp(0.8)); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 1.9), white); bar.position.y = 2.6; bell.add(bar);
  const bpts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bpts.push(new THREE.Vector2(0.12 + 0.28 * t * t, -t * 0.55)); }
  const bl = new THREE.Mesh(new THREE.LatheGeometry(bpts, 18), W.mat('#B8893A', 'metal', { rough: 0.35 })); bl.position.y = 2.45; bell.add(bl);
  bell.position.set(2.6, 0, -6.2); W.add(bell, { ink: false });
  // pilgrims facing the sunrise
  const crowd = new THREE.Group(); W.scene.add(crowd);
  const spots = [[6.2, -3.5], [6.6, -2.2], [6.1, -0.8], [6.8, 0.5], [6.3, 1.9], [7.0, 3.1], [5.0, -2.8], [5.2, -0.1], [5.1, 1.2], [4.9, 2.6], [5.6, 4.2], [7.3, -1.4]];
  const ppl = CAST.map((c, i) => { const p = pilgrim(W, { ...c, stick: false }); const [x, z] = spots[i]; p.position.set(x, 0, z); p.rotation.y = Math.PI / 2 + (W.r() - 0.5) * 0.3; p.userData.pose(i % 3 === 1 ? 'pray' : 'stand'); crowd.add(p); return p; });
  // sunrise: sky warms, sun climbs from below the horizon, shadow appears on the cloud
  const U = W.skyMesh.material.uniforms, hz1 = U.hz.value.clone(), zn1 = U.zn.value.clone();
  const hz0 = new THREE.Color('#5B5A86'), zn0 = new THREE.Color('#0F1834'), k1 = W.sun.intensity, fogC = W.scene.fog.color.clone(), fog0 = new THREE.Color('#3A3E62');
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFE2B2', fog: false })); W.scene.add(sunDisc);
  const lamp = new THREE.PointLight('#FFD39A', 10, 14, 1.6); lamp.position.set(1.2, 2.2, -1); W.scene.add(lamp);
  W.onUpdate((t) => {
    const u = sm(34, 43, t), el = (-2.5 + 9 * sm(34, 50, t)) * Math.PI / 180;
    const d = new THREE.Vector3(Math.cos(el), Math.sin(el), 0.22).normalize();
    W.pal.key[2] = d.toArray(); U.sd.value.copy(d); sunDisc.position.copy(d).multiplyScalar(1400);
    U.hz.value.copy(hz0).lerp(hz1, u); U.zn.value.copy(zn0).lerp(zn1, u); W.scene.fog.color.copy(fog0).lerp(fogC, u);
    W.sun.intensity = k1 * (0.08 + 0.92 * sm(37, 45, t)); W.hemi.intensity = W.pal.fill[2] * (0.35 + 0.65 * u);
    lamp.intensity = 10 * (1 - u * 0.8);
    shM.opacity = 0.62 * sm(42.5, 47, t);
    ppl.forEach((p, i) => { p.position.y = Math.sin(t * 0.8 + i) * 0.0; });
  });
  W.subjects.hero = subj([0, 0, 0], 5.5, { cy: 2.2, eye: 2.2, heading: Math.PI / 2 });
  W.subjects.crowd = subj([6, 0, 0.3], 3.6, { cy: 1.2, eye: 1.6, heading: Math.PI / 2, obj: crowd });
  W.subjects.shadow = subj([-150, -22, 6], 40, { cy: 0, eye: 0, heading: -Math.PI / 2 });
}

// ------------------------------------------------------------ film
const cfg = {
  title: 'Sri Pada', format: q.get('format') || '9:16', scale: Number(q.get('scale') || 1), card: 14, palette: 'sripadaNight', seed: 11,
  plan: 'Card 14 · A01+M07:8 → A02+M03:4 → T04 → A08+M13:5 → B01:3 → A09+M02:4 → A07+M05:4 → B06:3 → A08+M03:4 → T04 → A01+M05:4 → B08:4 → A02+M19:7 → A01+M04:6 → B14:4',
  shots: [
    { set: 'main', subject: 'hero', params: { az: 16, el: 6, dist: 175, M07: { rise: 12 } } },
    { set: 'main', subject: 'path', params: { az: 28, el: 16, dist: 210 } },
    { set: 'steps', subject: 'hero', params: { dist: 4.2, el: 8 } },
    { set: 'steps', subject: 'detail', params: { az: 45, el: 6, dist: 2.0 } },
    { set: 'steps', subject: 'line', params: { az: 8, el: -8, dist: 24 } },
    { set: 'steps', subject: 'group', params: { az: 205, el: 38, dist: 15 } },
    { set: 'steps', subject: 'lamp', params: { az: 70, el: 10, dist: 8.5 } },
    { set: 'steps', subject: 'elder', params: { az: 15, el: 10, dist: 5.5 } },
    { set: 'summit', subject: 'hero', params: { az: -60, el: 14, dist: 70 } },
    { set: 'summit', subject: 'crowd', params: { az: -90, el: -6, dist: 13 } },
    { set: 'summit', subject: 'hero', params: { az: -150, el: 10, dist: 36, M19: { angle: 100, rise: 22 } } },
    { set: 'summit', subject: 'shadow', params: { az: 90, el: 14, dist: 240, M04: { ratio: 0.75 } } },
    { set: 'summit', subject: 'shadow', params: { az: 90, el: 12, dist: 200 } },
  ],
  sets: {
    main: { build: valley, atmos: false },
    steps: { card: 14, palette: 'sripadaNight', build: steps, atmos: 'mist' },
    summit: { card: 14, palette: 'sripadaDawn', build: summit, atmos: false },
  },
  broll: { B14: { text: 'SRI PADA', sub: 'Season opens on Unduvap Poya, 23 Dec' } },
  texts: [{ type: 'title', t0: 0.8, t1: 4.8, text: 'SRI PADA', sub: 'A poya night climb', pos: 'top', dark: false }],
  captions: [
    { t0: 5.0, t1: 7.8, text: 'Full moon over the hill country.' },
    { t0: 8.3, t1: 11.7, text: 'Pilgrims start the climb late at night.' },
    { t0: 12.4, t1: 16.6, text: 'About 5,500 steps, lit all the way up.' },
    { t0: 23.2, t1: 26.9, text: 'Whole families climb, grandparents too.' },
    { t0: 31.3, t1: 34.8, text: 'The air gets colder near the top.' },
    { t0: 35.4, t1: 38.9, text: '2,243 metres up, they wait for the sun.' },
    { t0: 45.4, t1: 48.6, text: 'At sunrise the peak throws a shadow.' },
    { t0: 48.9, t1: 52.9, text: 'It falls on the clouds as a triangle.' },
  ],
  fadeIn: 0.8, fadeOut: 1.2,
};
for (const k of ['scale']) if (q.has(k)) cfg[k] = Number(q.get(k));
try { await makeFilm(document.getElementById('c'), cfg); }
catch (e) { console.error('[film] failed to start', e); window.FAILED = String(e && e.stack || e); }
