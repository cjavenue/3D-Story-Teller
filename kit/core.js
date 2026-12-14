// 3D-Story-Teller · stage: renderer, render targets, transitions, DOF, whip blur, bloom, grade, overlay
// Pipeline per frame:
//   scene A -> rtA (MSAA + depth)   [scene B -> rtB during a transition]
//   MIX pass  : DOF / tilt-shift / whip blur per source, then transition T01..T18   -> rtMix (HDR)
//   BLOOM     : 1/4-res bright pass + 2x separable blur                             -> rtBloom
//   FINAL     : grade (ACES, bleach/sat, contrast, lift, highlight roll), vignette, grain, 2D overlay, sRGB
import * as THREE from 'three';
import { hexToLift } from './palette.js';
import { setLineResolution } from './materials.js';

export const FORMATS = {
  '16:9': { w: 1920, h: 1080, focus: { x0: 192, x1: 1728, y0: 108, y1: 972 }, capY: 968, capW: 1400, capSize: 46 },
  '9:16': { w: 1080, h: 1920, focus: { x0: 162, x1: 918, y0: 288, y1: 1536 }, capY: 1600, capW: 756, capSize: 46 },
  '1:1': { w: 1080, h: 1080, focus: { x0: 108, x1: 972, y0: 108, y1: 972 }, capY: 960, capW: 860, capSize: 42 },
  '4:5': { w: 1080, h: 1350, focus: { x0: 108, x1: 972, y0: 135, y1: 1215 }, capY: 1210, capW: 860, capSize: 42 },
};

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const MIX_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB, dA, dB;
uniform float mixv, hasB, aspect, time, seed;
uniform int ttype;
uniform vec2 txDir;
uniform vec3 inkCol, paperCol;
// per-source camera + lens
uniform vec4 camA, camB;     // near, far, ortho, focusDist
uniform vec4 lensA, lensB;   // aperture, blurAmt, blurDirX, blurDirY
uniform float tiltA, tiltB;  // tilt-shift strength
uniform float dofOn;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=.5; } return s; }
float linZ(float d, vec4 c){ if(c.z>.5) return c.x + d*(c.y-c.x); float z=d*2.-1.; return 2.*c.x*c.y/(c.y+c.x-z*(c.y-c.x)); }

vec3 lens(sampler2D t, sampler2D dt, vec2 uv, vec4 cam, vec4 ln, float tilt){
  vec3 c = texture2D(t, uv).rgb;
  // whip / motion blur
  if (ln.y > 0.001) {
    vec3 acc = vec3(0.); vec2 dir = ln.zw * ln.y * 0.07;
    for (int i=0;i<16;i++){ float k = float(i)/15. - .5; acc += texture2D(t, uv + dir*k).rgb; }
    c = acc/16.;
  }
  // depth of field / tilt-shift (gather)
  float coc = 0.;
  if (dofOn > .5 && ln.x > 0.001) {
    float z = linZ(texture2D(dt, uv).r, cam);
    coc = clamp(abs(z - cam.w) / max(z, 1e-3) * ln.x * 2.2, 0., 1.);
  }
  if (tilt > 0.001) coc = max(coc, smoothstep(.12, .48, abs(uv.y - .5)) * tilt);
  if (coc > 0.02) {
    vec3 acc = c; float wsum = 1.;
    float R = coc * 0.012;
    for (int i=0;i<16;i++){
      float a = float(i) * 2.39996; float r = sqrt(float(i)+.5)/4.;
      vec2 o = vec2(cos(a), sin(a)*aspect) * r * R;
      acc += texture2D(t, uv + o).rgb; wsum += 1.;
    }
    c = acc / wsum;
  }
  return c;
}
vec3 A(vec2 uv){ return lens(tA, dA, uv, camA, lensA, tiltA); }
vec3 B(vec2 uv){ return lens(tB, dB, uv, camB, lensB, tiltB); }
vec2 rot(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }

void main(){
  vec2 uv = vUv; float m = clamp(mixv, 0., 1.);
  if (hasB < .5) { gl_FragColor = vec4(A(uv), 1.); return; }
  vec3 a, b, o;
  float sm = smoothstep(0., 1., m);
  if (ttype == 0) { o = m < .5 ? A(uv) : B(uv); }
  else if (ttype == 1) { o = mix(A(uv), B(uv), sm); }
  else if (ttype == 2 || ttype == 3) {
    vec3 dip = ttype == 2 ? vec3(1.6) : vec3(0.);
    o = m < .5 ? mix(A(uv), dip, smoothstep(0., .5, m)) : mix(dip, B(uv), smoothstep(.5, 1., m));
  }
  else if (ttype == 4) { // whip blur
    float bell = sin(3.14159*m); vec2 d = txDir * bell * 0.12; vec3 accA=vec3(0.), accB=vec3(0.);
    for (int i=0;i<12;i++){ float k=float(i)/11.-.5; accA += texture2D(tA, uv + d*k + vec2(txDir.x*m*.35,0.)).rgb; accB += texture2D(tB, uv + d*k - vec2(txDir.x*(1.-m)*.35,0.)).rgb; }
    o = mix(accA/12., accB/12., smoothstep(.42, .58, m));
  }
  else if (ttype == 5) { // luma wipe driven by B's light
    b = B(uv); float l = dot(b, vec3(.2126,.7152,.0722));
    float th = 1. - m*1.6; o = mix(A(uv), b, smoothstep(th, th + .25, l + m*.3));
  }
  else if (ttype == 6) { // soft linear wipe in travel direction
    float x = txDir.x >= 0. ? uv.x : 1. - uv.x; float e = m*1.2 - .1;
    o = mix(B(uv), A(uv), smoothstep(e - .06, e + .06, x));
  }
  else if (ttype == 7) { // iris
    vec2 p = (uv - .5) * vec2(aspect, 1.); float r = m * length(vec2(aspect, 1.)) * .55;
    o = mix(A(uv), B(uv), 1. - smoothstep(r - .01, r + .01, length(p)));
    o *= mix(1., smoothstep(0., .04, abs(length(p) - r)) * .6 + .4, step(.02, m) * step(m, .98));
  }
  else if (ttype == 8) { // zoom-through
    vec2 c = uv - .5; vec3 accA=vec3(0.), accB=vec3(0.);
    for (int i=0;i<10;i++){ float k = float(i)/9.;
      accA += texture2D(tA, .5 + c / (1. + m*1.4 + k*m*.25)).rgb;
      accB += texture2D(tB, .5 + c * (1.3 - .3*m + k*(1.-m)*.12)).rgb; }
    o = mix(accA/10., accB/10., smoothstep(.35, .65, m));
  }
  else if (ttype == 9) { // ink bleed
    float n = fbm(uv * vec2(aspect, 1.) * 3.2 + seed);
    float e = m * 1.35 - .2; float k = smoothstep(e - .05, e + .05, n);
    float rim = smoothstep(.0, .05, abs(n - e)); o = mix(B(uv), A(uv), k);
    o = mix(inkCol, o, rim * .85 + .15 * step(.98, m) + .15 * step(m, .02));
  }
  else if (ttype == 10) { // paper tear
    float x = txDir.x >= 0. ? uv.x : 1. - uv.x;
    float e = m*1.25 - .12 + (vnoise(vec2(uv.y*28., seed))-.5)*.035 + (vnoise(vec2(uv.y*6., seed+3.))-.5)*.05;
    float s = smoothstep(e, e + .004, x);
    vec3 base = mix(B(uv), A(uv), s);
    float rim = (1. - smoothstep(0., .012, abs(x - e))) * step(.01, m) * step(m, .99);
    float shade = (1. - smoothstep(e, e + .05, x)) * .25 * s;
    o = mix(base * (1. - shade), paperCol, rim);
  }
  else if (ttype == 11) { // light leak
    vec2 p = uv - vec2(m*1.4 - .2, .55); float g = exp(-dot(p*vec2(aspect*.6, 1.4), p*vec2(aspect*.6,1.4)) * 3.);
    o = mix(A(uv), B(uv), smoothstep(.35, .65, m)) + vec3(1.4, .75, .35) * g * sin(3.14159*m) * 1.6;
  }
  else if (ttype == 12) { // glitch split
    float on = step(.15, m) * step(m, .85); float blk = step(.7, hash(vec2(floor(uv.y*24.), floor(m*12.)))) * on;
    vec2 off = vec2((hash(vec2(floor(uv.y*24.), floor(m*20.)))-.5) * .08 * blk, 0.);
    vec2 sh = vec2(.012 * on, 0.);
    o = m < .5 ? vec3(A(uv+off+sh).r, A(uv+off).g, A(uv+off-sh).b) : vec3(B(uv+off+sh).r, B(uv+off).g, B(uv+off-sh).b);
  }
  else if (ttype == 13) { // push slide
    float s = txDir.x >= 0. ? 1. : -1.; float k = sm;
    vec2 ua = uv + vec2(s*k, 0.), ub = uv + vec2(s*(k - 1.), 0.);
    o = (ua.x >= 0. && ua.x <= 1.) ? A(ua) : B(ub);
  }
  else if (ttype == 14) { // bloom flash
    float f = exp(-pow((m - .5) * 5., 2.)) * 6.;
    o = (m < .5 ? A(uv) : B(uv)) * (1. + f) + vec3(f * .3);
  }
  else if (ttype == 15) { // roll twist
    vec2 p = (uv - .5) * vec2(aspect, 1.);
    vec2 pa = rot(p, m * 1.2) / (1. + m * .6), pb = rot(p, (m - 1.) * 1.2) / (1. + (1.-m) * .6);
    o = mix(A(pa / vec2(aspect,1.) + .5), B(pb / vec2(aspect,1.) + .5), smoothstep(.4, .6, m));
  }
  else { o = mix(A(uv), B(uv), sm); }
  gl_FragColor = vec4(o, 1.);
}`;

const BRIGHT_FS = `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform float th;
void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .6, l), 1.); }`;
const BLUR_FS = `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 dir;
void main(){ vec3 c = texture2D(t, vUv).rgb * .227027;
  c += texture2D(t, vUv + dir*1.384615).rgb * .316216; c += texture2D(t, vUv - dir*1.384615).rgb * .316216;
  c += texture2D(t, vUv + dir*3.230769).rgb * .070270; c += texture2D(t, vUv - dir*3.230769).rgb * .070270;
  gl_FragColor = vec4(c, 1.); }`;

const FINAL_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tMix, tBloom, tOver;
uniform float expo, sat, contrast, hiAmt, vig, bloom, grain, time, overOn, aspect, fade;
uniform vec3 lift, hiCol, fadeCol;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
void main(){
  vec3 c = texture2D(tMix, vUv).rgb + texture2D(tBloom, vUv).rgb * bloom;
  c = aces(c * expo);
  float l = dot(c, vec3(.2126,.7152,.0722));
  c = mix(vec3(l), c, sat);
  c = (c - .5) * contrast + .5;
  c = c * (1. - (lift.r+lift.g+lift.b)/3. * 1.3) + lift;
  c = mix(c, hiCol, smoothstep(.72, 1., l) * hiAmt);
  vec2 q = (vUv - .5) * vec2(aspect, 1.) / max(aspect, 1.);
  c *= 1. - dot(q, q) * vig * 2.;
  c = clamp(c, 0., 1.);
  c = mix(c, fadeCol, fade);
  vec3 s = toSRGB(c);
  s += (hash(vUv * 1000. + time) - .5) * grain;
  if (overOn > .5) { vec4 ov = texture2D(tOver, vUv); s = mix(s, ov.rgb, ov.a); }
  gl_FragColor = vec4(clamp(s, 0., 1.), 1.);
}`;

function quad(fs, uniforms) {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(mesh);
  return { scene: sc, mat: m, u: m.uniforms };
}

export class Stage {
  constructor({ canvas, format = '16:9', scale = 1, pal, samples = 4 }) {
    const F = FORMATS[format] || FORMATS['16:9'];
    this.format = format; this.F = F;
    this.W = Math.round(F.w * scale); this.H = Math.round(F.h * scale); this.aspect = this.W / this.H;
    canvas.width = this.W; canvas.height = this.H;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(this.W, this.H, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    setLineResolution(this.W, this.H);
    const mk = (w, h, ms, depth) => {
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: ms, depthBuffer: !!depth });
      if (depth) { rt.depthTexture = new THREE.DepthTexture(w, h); rt.depthTexture.type = THREE.UnsignedIntType; }
      return rt;
    };
    this.rtA = mk(this.W, this.H, samples, true); this.rtB = mk(this.W, this.H, samples, true);
    this.rtMix = mk(this.W, this.H, 0, false);
    const bw = Math.max(2, this.W >> 2), bh = Math.max(2, this.H >> 2);
    this.rtB1 = mk(bw, bh, 0, false); this.rtB2 = mk(bw, bh, 0, false);
    this.mix = quad(MIX_FS, {
      tA: { value: this.rtA.texture }, tB: { value: this.rtB.texture }, dA: { value: this.rtA.depthTexture }, dB: { value: this.rtB.depthTexture },
      mixv: { value: 0 }, hasB: { value: 0 }, aspect: { value: this.aspect }, time: { value: 0 }, seed: { value: 1 }, ttype: { value: 1 },
      txDir: { value: new THREE.Vector2(1, 0) }, inkCol: { value: new THREE.Color('#111') }, paperCol: { value: new THREE.Color('#fff') },
      camA: { value: new THREE.Vector4(0.1, 500, 0, 10) }, camB: { value: new THREE.Vector4(0.1, 500, 0, 10) },
      lensA: { value: new THREE.Vector4() }, lensB: { value: new THREE.Vector4() }, tiltA: { value: 0 }, tiltB: { value: 0 }, dofOn: { value: 1 },
    });
    this.bright = quad(BRIGHT_FS, { t: { value: this.rtMix.texture }, th: { value: 0.85 } });
    this.blur = quad(BLUR_FS, { t: { value: null }, dir: { value: new THREE.Vector2() } });
    this.overlay = document.createElement('canvas'); this.overlay.width = this.W; this.overlay.height = this.H;
    this.octx = this.overlay.getContext('2d');
    this.otex = new THREE.CanvasTexture(this.overlay); this.otex.flipY = true; this.otex.colorSpace = THREE.NoColorSpace;
    this.final = quad(FINAL_FS, {
      tMix: { value: this.rtMix.texture }, tBloom: { value: this.rtB2.texture }, tOver: { value: this.otex },
      expo: { value: 1 }, sat: { value: 1 }, contrast: { value: 1 }, hiAmt: { value: 0 }, vig: { value: 0.2 }, bloom: { value: 0 }, grain: { value: 0 },
      time: { value: 0 }, overOn: { value: 1 }, aspect: { value: this.aspect }, lift: { value: new THREE.Vector3() }, hiCol: { value: new THREE.Color('#fff') },
      fade: { value: 0 }, fadeCol: { value: new THREE.Color('#000') },
    });
    this.camOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    this.camPersp = [new THREE.PerspectiveCamera(35, this.aspect, 0.1, 1000), new THREE.PerspectiveCamera(35, this.aspect, 0.1, 1000)];
    this.camOrthoB = this.camOrtho.clone();
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; console.error('[stage] WebGL context lost'); });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });
    if (pal) this.setGrade(pal);
  }

  setGrade(pal) {
    const g = pal.grade, u = this.final.u;
    u.expo.value = g.expo; u.sat.value = g.sat; u.contrast.value = g.contrast; u.hiAmt.value = g.hiAmt; u.vig.value = g.vig;
    u.bloom.value = g.bloom; u.grain.value = g.grain; u.lift.value.set(...hexToLift(g.lift)); u.hiCol.value.set(g.hi);
    this.mix.u.inkCol.value.set(pal.ink); this.mix.u.paperCol.value.set(pal.paper);
    this.tilt = g.tiltShift || 0; this.dof = g.dof || 0;
  }

  // apply a rig result (kit/camera.js) to a three camera; slot 0 = A, 1 = B
  applyCam(rig, slot = 0) {
    let cam;
    if (rig.ortho) {
      cam = slot ? this.camOrthoB : this.camOrtho;
      const h = rig.orthoH, w = h * this.aspect;
      Object.assign(cam, { left: -w, right: w, top: h, bottom: -h, near: 0.1, far: 4000 });
    } else {
      cam = this.camPersp[slot]; cam.fov = rig.fov; cam.aspect = this.aspect; cam.near = rig.near; cam.far = rig.far;
    }
    cam.position.set(...rig.pos); cam.up.set(...rig.up); cam.lookAt(...rig.target);
    if (rig.roll) cam.rotateZ(rig.roll);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return cam;
  }

  // draw one frame. A/B = {scene, rig}; tr = {type id, mix, dir}
  frame(A, B, tr, t) {
    if (this.lost) return false;
    const r = this.renderer, u = this.mix.u;
    const camA = this.applyCam(A.rig, 0);
    r.setRenderTarget(this.rtA); r.clear(); r.render(A.scene, camA);
    this._lens(u.camA.value, u.lensA.value, A.rig, camA); u.tiltA.value = A.tilt ?? this.tilt;
    if (B) {
      const camB = this.applyCam(B.rig, 1);
      r.setRenderTarget(this.rtB); r.clear(); r.render(B.scene, camB);
      this._lens(u.camB.value, u.lensB.value, B.rig, camB); u.tiltB.value = B.tilt ?? this.tilt;
      u.hasB.value = 1; u.mixv.value = tr.mix; u.ttype.value = tr.id; u.txDir.value.set(tr.dir ?? 1, 0);
    } else u.hasB.value = 0;
    u.time.value = t; u.dofOn.value = 1;
    r.setRenderTarget(this.rtMix); r.render(this.mix.scene, this.camOrtho);
    // bloom
    if (this.final.u.bloom.value > 0.001) {
      r.setRenderTarget(this.rtB1); r.render(this.bright.scene, this.camOrtho);
      const bw = this.rtB1.width, bh = this.rtB1.height;
      for (let i = 0; i < 2; i++) {
        this.blur.u.t.value = this.rtB1.texture; this.blur.u.dir.value.set((1 + i) / bw, 0); r.setRenderTarget(this.rtB2); r.render(this.blur.scene, this.camOrtho);
        this.blur.u.t.value = this.rtB2.texture; this.blur.u.dir.value.set(0, (1 + i) / bh); r.setRenderTarget(this.rtB1); r.render(this.blur.scene, this.camOrtho);
      }
      this.final.u.tBloom.value = this.rtB1.texture;
    }
    this.otex.needsUpdate = true; this.final.u.time.value = t;
    r.setRenderTarget(null); r.render(this.final.scene, this.camOrtho);
    return true;
  }
  _lens(cv, lv, rig, cam) {
    cv.set(cam.near, cam.far, rig.ortho ? 1 : 0, rig.focus ?? 10);
    const ap = Math.max(rig.aperture || 0, this.dof ? 0.35 : 0);
    lv.set(ap, rig.blur || 0, rig.blurDir?.[0] ?? 1, rig.blurDir?.[1] ?? 0);
  }
}

// environment map for gloss / metal / glass, built from the palette (no HDR files needed)
export function paletteEnv(renderer, pal) {
  const sc = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 32, 16);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { h: { value: new THREE.Color(pal.sky[0]) }, z: { value: new THREE.Color(pal.sky[1]) }, g: { value: new THREE.Color(pal.ground[0]) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 h,z,g; varying vec3 p; void main(){ vec3 c = p.y > 0. ? mix(h, z, pow(p.y,.5)) : mix(h, g*.6, pow(-p.y,.4)); gl_FragColor = vec4(c*1.2,1.); }' });
  sc.add(new THREE.Mesh(geo, mat));
  const panel = (col, pos, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(4), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); sc.add(m); };
  const k = pal.key[2]; panel(pal.key[0], [k[0] * 30, Math.max(k[1], 0.3) * 30, k[2] * 30], 22);
  panel(pal.glow || '#fff', [-k[0] * 25, 15, -k[2] * 25], 10);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(sc, 0.03).texture; pm.dispose(); geo.dispose(); mat.dispose();
  return env;
}
