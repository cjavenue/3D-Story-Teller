// Person rig checks (no browser): cloth never lets a leg or a hand through, gait curves are smooth.
import * as THREE from 'three';
import { makePerson, gaitAngles } from '../kit/person.js';
import { makeMat } from '../kit/materials.js';

const W = { mat: (c, s = 'standard', o = {}) => makeMat(s, c, o) };
// radius of the skirt surface at (angle, height) in skirt space, from the live geometry
function skirtRadius(skirt, a, y) {
  const P = skirt.geometry.attributes.position, p = skirt.geometry.parameters, RS = p.radialSegments, HS = p.heightSegments;
  const h = p.height, row = (h / 2 - y) / h * HS; if (row < 0 || row > HS) return null;
  const r0 = Math.floor(Math.min(HS - 1, row)), fr = row - r0;
  let col = ((a / (Math.PI * 2)) % 1 + 1) % 1 * RS; const c0 = Math.floor(col), fc = col - c0;
  const R = (r, c) => { const i = r * (RS + 1) + c; return Math.hypot(P.getX(i), P.getZ(i)); };
  const top = R(r0, c0) * (1 - fc) + R(r0, c0 + 1) * fc, bot = R(r0 + 1, c0) * (1 - fc) + R(r0 + 1, c0 + 1) * fc;
  return top * (1 - fr) + bot * fr;
}
export function personTests(ok) {
  const inv = new THREE.Matrix4(), v = new THREE.Vector3();
  let samples = 0, legOut = 0, handIn = 0;
  for (const outfit of ['saree', 'sarong', 'dress']) for (const climb of [0, 0.5, 1]) {
    const p = makePerson(W, { outfit });
    for (let ph = 0; ph < 1; ph += 0.025) {
      p.userData.gait(ph, { climb });
      const { skirt, legs, arms } = p.userData.probe(); inv.copy(skirt.matrixWorld).invert();
      // leg surface samples: along thigh and shin, 8 directions around the axis
      for (const L of legs) for (const [obj, len, r] of [[L.hip, 0.43, 0.072], [L.knee, 0.43, 0.053]]) for (let k = 0; k <= 6; k++) for (let j = 0; j < 8; j++) {
        const a = j / 8 * Math.PI * 2; v.set(Math.sin(a) * r, -len * k / 6, Math.cos(a) * r).applyMatrix4(obj.matrixWorld).applyMatrix4(inv);
        const R = skirtRadius(skirt, Math.atan2(v.x, v.z), v.y); if (R == null) continue; samples++;
        if (Math.hypot(v.x, v.z) > R + 0.004) legOut++;
      }
      for (const A of arms) { v.set(0, 0, 0).applyMatrix4(A.hand.matrixWorld).applyMatrix4(inv); const R = skirtRadius(skirt, Math.atan2(v.x, v.z), v.y); if (R != null && Math.hypot(v.x, v.z) < R + 0.02) handIn++; }
    }
  }
  ok(legOut === 0, `person: ${legOut} of ${samples} leg samples poke through the cloth`);
  ok(handIn === 0, `person: hands pass inside the skirt ${handIn} times`);
  // smooth, periodic curves
  let jump = 0;
  for (const climb of [0, 1]) for (let ph = 0; ph <= 1.001; ph += 0.005) {
    const a = gaitAngles(ph, climb), b = gaitAngles(ph + 0.005, climb);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) if (Math.abs(a.legs[i][k] - b.legs[i][k]) > 0.08) jump++;
  }
  ok(jump === 0, `person: ${jump} gait jumps`);
  const s0 = gaitAngles(0, 1), s1 = gaitAngles(1, 1);
  ok(s0.legs.flat().every((x, i) => Math.abs(x - s1.legs.flat()[i]) < 1e-9), 'person: gait loops seamlessly');
  // legs alternate: left forward when right is back
  const m = gaitAngles(0, 0); ok(m.legs[0][0] > 0.2 && m.legs[1][0] < 0, 'person: legs alternate');
  console.log(`person: ${samples} cloth samples, ${legOut} through, ${handIn} hand hits`);
}
