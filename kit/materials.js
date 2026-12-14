// 3D-Story-Teller · surface families
// makeMat(surface, color, opts) -> THREE.Material   surfaces:
//   standard | facet | clay | stone | gloss | wet | metal | glass | paper | ink | toon | line | glow | basic
// outline(mesh, {width, color}) adds an inverted-hull ink outline (works on InstancedMesh too)
// lineArt(geometry, {color, width}) -> LineSegments2 (fat lines: never vanish on software GL)
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const toonMaps = {};
function toonGradient(steps = 3) {
  if (toonMaps[steps]) return toonMaps[steps];
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) { const v = Math.round((i / (steps - 1)) ** 0.8 * 255); data.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return (toonMaps[steps] = t);
}

export const LINE_MATS = new Set();
export function makeMat(surface, color, o = {}) {
  const c = new THREE.Color(color);
  switch (surface) {
    case 'facet': return new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.92, metalness: 0, flatShading: true, ...o.extra });
    case 'clay': return new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.72, sheen: 0.35, sheenRoughness: 0.8, sheenColor: c.clone().offsetHSL(0, -0.1, 0.15), ...o.extra });
    case 'stone': return new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.95, flatShading: !!o.flat, ...o.extra });
    case 'gloss': return new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.28, clearcoat: 1, clearcoatRoughness: 0.08, ...o.extra });
    case 'wet': return new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.12, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, ...o.extra });
    case 'metal': return new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.38, metalness: 0.78, ...o.extra });
    case 'glass': return new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.42, transmission: 1, thickness: o.thickness ?? 1.2, ior: 1.42,
      attenuationColor: c, attenuationDistance: 2.5, metalness: 0, transparent: false, ...o.extra });
    case 'paper': return new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o.extra });
    case 'ink': return new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(2), ...o.extra });
    case 'toon': return new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient(o.steps ?? 3), ...o.extra });
    case 'glow': return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: o.power ?? 2.5, roughness: 0.6, ...o.extra });
    case 'basic': return new THREE.MeshBasicMaterial({ color: c, ...o.extra });
    case 'line': return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o.fill ?? 0.07, depthWrite: false, ...o.extra });
    default: return new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.85, ...o.extra });
  }
}

// surface for the *ground* of a card (some families look wrong on terrain)
export function groundSurface(style) {
  return { gloss: 'wet', glass: 'clay', metal: 'stone', line: 'line', ink: 'ink', toon: 'toon' }[style.surface] || style.surface;
}

// inverted hull outline. Merges vertices so flat-shaded meshes do not crack.
export function outline(mesh, { width = 0.03, color = '#111' } = {}) {
  let g = mesh.geometry.clone();
  g.deleteAttribute('normal'); if (g.attributes.uv) g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = { value: width };
    sh.vertexShader = '\nuniform float uW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(objectNormal) * uW;');
  };
  m.customProgramCacheKey = () => 'outline';
  let o;
  if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(g, m, mesh.count); o.instanceMatrix = mesh.instanceMatrix; }
  else o = new THREE.Mesh(g, m);
  o.castShadow = false; o.receiveShadow = false; o.userData.isOutline = true;
  mesh.add(o);
  return o;
}

export function lineArt(geometry, { color = '#EEF4ED', width = 2, threshold = 20, opacity = 1 } = {}) {
  const edges = new THREE.EdgesGeometry(geometry, threshold);
  const g = new LineSegmentsGeometry().fromEdgesGeometry(edges);
  const m = new LineMaterial({ color: new THREE.Color(color), linewidth: width, transparent: opacity < 1, opacity, worldUnits: false });
  m.resolution.set(1920, 1080);
  LINE_MATS.add(m);
  return new LineSegments2(g, m);
}
export function setLineResolution(w, h) { for (const m of LINE_MATS) m.resolution.set(w, h); }
