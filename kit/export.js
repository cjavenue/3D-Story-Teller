// 3D-Story-Teller · scene export for Blender
// exportSet(W) -> { glb: base64, anim: {fps, nodes:{name:[[px,py,pz,qx,qy,qz,qw,sx,sy,sz],...]}}, meta }
// Every exportable node gets a stable name (st_000123) so Blender can keyframe the same objects.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export async function exportSet(W, { fps = 24, t0 = 0, t1 = 10, pal, style }) {
  const root = new THREE.Group(); root.name = 'st_root';
  const skip = (o) => o.isPoints || o.isLineSegments2 || o.isLine || o.userData.isOutline || o === W.skyMesh || o.isLight || (o.material && o.material.isShaderMaterial);
  // clone-free: temporarily reparent exportable children
  const kids = W.scene.children.filter((o) => !skip(o));
  let id = 0; W.scene.traverse((o) => { if (!o.name || !o.name.startsWith('st_')) o.name = 'st_' + String(id++).padStart(6, '0'); });
  // hide non-exportables inside groups
  const hidden = []; W.scene.traverse((o) => { if (skip(o) && o.visible) { o.visible = false; hidden.push(o); } });
  kids.forEach((k) => root.add(k));
  // sample animation: record nodes whose local transform changes
  const nodes = []; root.traverse((o) => { if (o !== root) nodes.push(o); });
  const key = (o) => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].map((v) => +v.toFixed(5));
  W.update(t0); const base = new Map(nodes.map((o) => [o, key(o).join()]));
  const frames = Math.max(1, Math.round((t1 - t0) * fps)), tracks = new Map();
  for (let f = 0; f <= frames; f++) {
    W.update(t0 + f / fps);
    for (const o of nodes) { const k = key(o); if (tracks.has(o)) tracks.get(o).push(k); else if (k.join() !== base.get(o)) { const arr = []; for (let g = 0; g < f; g++) arr.push(null); arr.push(k); tracks.set(o, arr); } }
  }
  W.update(t0);
  const anim = { fps, t0, frames, nodes: {} };
  for (const [o, arr] of tracks) { const first = arr.find(Boolean); anim.nodes[o.name] = arr.map((k) => k || first); }
  // glTF has no per-instance colour: bake the mean instance colour into a material copy
  const restore = [];
  root.traverse((o) => { if (o.isInstancedMesh && o.instanceColor && o.material?.color) { const c = new THREE.Color(0, 0, 0), t = new THREE.Color(); for (let i = 0; i < o.count; i++) { o.getColorAt(i, t); c.add(t); } c.multiplyScalar(1 / o.count); restore.push([o, o.material]); o.material = o.material.clone(); o.material.color.multiply(c); } });
  const ex = new GLTFExporter();
  const glb = await ex.parseAsync(root, { binary: true, onlyVisible: true });
  restore.forEach(([o, m]) => { o.material = m; });
  kids.forEach((k) => W.scene.add(k)); hidden.forEach((o) => { o.visible = true; });
  let bin = ''; const u8 = new Uint8Array(glb); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  const sun = W.sun; const k = pal.key[2];
  return { glb: btoa(bin), anim, meta: { card: style.card, style: style.name, surface: style.surface, palette: pal, sunDir: k, subjects: W.subjects && Object.fromEntries(Object.entries(W.subjects).map(([n, s]) => [n, { pos: s.pos, r: s.r, cy: s.cy, eye: s.eye }])),
    fog: W.scene.fog ? [W.scene.fog.color.getHexString(), W.scene.fog.near, W.scene.fog.far] : null } };
}
