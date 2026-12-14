# Card 0 · Bleached Daylight (original recipe)

> Preserved from the original `real-time-3d-bleached-daylight` skill (built for "The Sri Lankan leopard", Everyday Frequency, Dec 2026). In 3D-Story-Teller this look is **card 0**: `palette card00`, `world desert`. The kit now does most of this automatically (grade shader in kit/core.js, quadruped rig in kit/world.js, guards in kit/film.js); this page keeps the full hand recipe, the 9:16 reel rules and the sound design for reference.


# Real-time 3D, bleached desert daylight

A custom film style first built for "The Sri Lankan leopard" (Everyday Frequency, Dec 2026). A game-engine world drawn entirely in three.js code: hard sun shadows, simple PBR, low-poly instanced vegetation, primitive-rigged animals with a procedural coat shader, HUD field-guide labels, all under a blown-out noon sky with a bleached grade. It works with the 9:16 Explainer Reels project rules (focus area, dissolves, captions, audio rules, posting) and the lemo-opuscar render tools.

## 0. Setup
- Bootstrap lemo-opuscar as its skill says (`$HOME/lemo-opuscar`, `setup.sh deps voice music`). Render tools live in `$LIB/core/render/` (still.mjs, video.mjs, events.mjs, readcheck.mjs, sheet.py, srt.py).
- No GPU: always run with `LEMO_ANGLE=swiftshader`. Speed is about 1.5 fps per worker at 1080×1920; budget about 15 min for a 95 s film with `--workers 2`.
- Fonts: `npm i @fontsource/barlow @fontsource/barlow-condensed`, then copy the latin 500/600/700 (Barlow) and 600/700/800 (Barlow Condensed) woff2 files into `fonts/`. Load them with @font-face as families `B` and `BC`, and `await document.fonts.load(...)` for each weight before READY.
- Coastlines: `npm i world-atlas@2 topojson-client`, then extract the country polygon from countries-10m into `data/<country>.json` (largest ring only).

## 1. Page contract
`index.html` holds an import map `{"three":"/node_modules/three/build/three.module.js"}` (needed by BufferGeometryUtils) and one module, `js/main.js`, which imports builders from `js/kit.js`.
It exposes:
- `window.DUR`, `window.READY = true`
- `window.render(t)`: draws the frame for time t, deterministic, with no clock of its own
- `window.EV`: sound cues `[{t, type, ...}]` (tick, pin, swell, paw, leaf, twang, lift, pop, jeep, chime)
- `window.TEXTS()`: on-screen texts with boxes (alpha > 0.55), for readcheck.mjs

`timeline.json` (from `tools/timeline.py`) holds the line start and end times, caption chunks and scene windows. A new scene starts at the midpoint of the gap before its first line. Gaps: 0.45 s inside a scene, 0.85 s between scenes, 2.1 s before the turning point. Tail hold 3.4 s.

## 2. Renderer and composite (the core of the look)
- `WebGLRenderer({antialias:false, preserveDrawingBuffer:true})`, pixelRatio 1, `shadowMap PCFSoft`, `toneMapping = NoToneMapping`, `outputColorSpace = LinearSRGB`.
- Two render targets: `HalfFloatType, samples: 4`. Render scene A to rtA and, during a dissolve, scene B to rtB. Then draw a fullscreen quad with the grade shader:

```glsl
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 grade(vec3 c){
  c = aces(c*expo);                                   // expo = 1.0
  float l = dot(c, vec3(.2126,.7152,.0722));
  c = mix(vec3(l), c, .78);                           // bleach: pull saturation down
  c = c*.9 + vec3(.075,.068,.055);                    // lifted warm blacks (dust in the air)
  c = mix(c, vec3(.985,.965,.925), smoothstep(.72,1.,l)*.45); // highlights roll to ivory
  return c; }
// main: c = mix(grade(A), grade(B), mixv); vignette c *= 1. - dot(q,q)*.22; then linear->sRGB
```
- Dissolve: 0.8 s, `mixv = smoothstep` across the cut. Both scenes are always rendered under it, so there are never blank frames. Each scene's overlay draws at alpha (1−m) and m respectively.

## 3. World recipe (kit.js)
**Light**
- Sun: DirectionalLight `#FFF8EA`, intensity 3.4, direction about (0.45, 1, 0.55), castShadow, map 2048, bias −0.0004, normalBias 0.03.
- Keep the shadow box tight around the subject: size 6 for close-ups, 12–16 for medium shots, 26–60 for wide and map shots.
- Fill: HemisphereLight sky `#FFFBF2`, ground `#C8B48C`, intensity 1.25.

**Sky and haze**
- Sky: a back-facing sphere (r 900) with a gradient shader, horizon `#F7F1E4` → zenith `#E4E2D8`, `pow(h,.55)`.
- Fog: `THREE.Fog('#F1E9DA')`, near 20–40 and far 120–190 for ground scenes; 120–320 for map and aerial shots.

**Palette**
- Ground: sand `#E4D4B2`, dust `#D9C49A`, straw `#D6BF86`.
- Rock: granite `#B6A891`, dark tone `#7E725F`.
- Plants: scrub `#9A9A6C`, forest `#6F7D52`, tea `#7F9152`.
- Water: sea `#A8C3BF`.
- Animals: leopard coat `#C98B3D` / `#DEAE6A`, belly `#F0E5CF`, rosettes `#2A1C11`, deer `#B9773F`.
- Accents: ochre `#C98B3D`, signal red `#C2412D` (danger only), corridor green `#7F9A5A`.
- Type: umber `#2E2216`, ivory `#FBF6EC`.
- Keep rocks a step darker than the ground, or they vanish into the bleached sky.

**Terrain**
- A PlaneGeometry of 260–360 units with about 160 segments, raised by fbm value noise (freq 0.03–0.07, amplitude 0.3–0.6).
- Vertex colours mix three ground tones on a second noise.
- Keep a `userData.h(x,z)` height function so props and animals can sit on the ground.

**Boulders**
- IcosahedronGeometry(r, 6), pushed out by fbm on the normal (±16%).
- Scale (1.55, 0.85, 1.2) and flatten the base.
- Vertex colours darken the underside and add streaks.
- To place an animal on top, raycast down onto the mesh.

**Vegetation (InstancedMesh)**
- Scrub tree: five merged icospheres (detail 1, flatShading), scaled y 0.62, on a thin cylinder trunk. Give each instance a small colour shift with offsetHSL.
- Rainforest tree: 9.5 m trunk with a big canopy.
- Tea: rows of flattened spheres (0.62 × 0.62 × 1.25) following the slope on contour lines.
- Grass: tufts of six thin 3-sided cones (r 0.022, height about 0.35–0.55). Always clear grass from the space between the camera and the subject, or it turns into giant spikes.

**Quadruped rig (leopard or deer)**
- Hierarchy: root → torso group (at shoulder height h) → capsule body + chest sphere + hip sphere → neck capsule → head group (skull sphere + muzzle + nose + ears + eyes).
- Each of the four legs: hip group → upper capsule (+ shoulder or thigh mass) → knee group → lower capsule → paw.
- Tail: nine chained groups.
- Leopard sizes: len .82, r .165, h .62, neck .24, legs .27 + .26, legR .06, head .135.
- Deer: longer legs and neck, thin legs, antlers on even seeds.
- `pose({phase, amp, crouch, yaw, pitch, t, graze})`:
  - Walk: hip rotation z = sin(phase + offset) × 0.42 × amp; knee = max(0, cos(...)) × 0.7.
  - Offset per leg: front 0, back π/2, plus π for the far side.
  - Crouch: lowers the torso (×(1 − 0.34·crouch)) and folds the elbows and hocks.
  - Tail: the first segment points down (+1.05 rad); the tip curls up; a sine wave travels down the chain.

**Coat shader (MeshStandardMaterial + onBeforeCompile)**
- Pass the object-space position (`vLoc`) and the world normal (`vWN`).
- Prepend the GLSL with a `'\n'`. Without it, the shader fails because the code runs into `#define`.
- Replace `vec4 diffuseColor = vec4( diffuse, opacity );` with `vec4(coat(), opacity)`.
- coat() uses 3D Worley noise (F1, F2):
  - Rosettes (mode 0, scale about 14): ring where F1 is 0.18–0.44, broken by an angle gap, with a darker tan centre.
  - Solid spots (mode 1, scale 22–34) for legs, head and tail.
  - Deer spots (mode 2): small white flank spots.
  - Belly: blend to cream where `vWN.y` is below −0.15 … −0.55.
- Give each material a unique `customProgramCacheKey`.

**Island or country relief**
- Project lon/lat to x/z (north = −z, about 10 units per degree).
- Build a 150-segment grid over the bounding box. Height = signed distance to the coastline (inside test + segment distance), with a smoothstep beach, plus Gaussian hills at the real highland coordinates.
- Colour by zone: lowland, wet, highland, a pale beach band, and sea outside.
- A sea plane sits just below. No borders.
- Markers: a pin (stem + sphere) that drops in from above with ease-out. Show parks as simplified translucent ellipses labelled "simplified".

**Props**
- Jeep: boxes + cylinder wheels.
- Livestock pen: posts, rails, shed and a pyramid roof.
- Wire snare: a metallic TubeGeometry loop on a stake.
- Data grids: thin box strips. 1-px LineSegments vanish on software rendering.

## 4. Camera for 9:16
- fov 30–40 vertical. In portrait the horizontal view is only about 15–22°, so aim straight at the subject (check that the angle between look direction and subject is under half the horizontal fov).
- Ground hero shots: camera 0.5–1 m high, looking up at the subject against the sky, with a slow push-in and a 10–20° orbit across the scene (eased in and out).
- Data and map shots: high, near top-down, with a slow descent.
- Stalking shot: over the shoulder from behind and above (about 2 m), long lens, prey in the background.
- Lateral crane (habitats): linear motion, so each zone gets equal screen time for its label.

## 5. Text layer (2D canvas over WebGL)
- Titles: `800 {size}px BC`, umber, ivory halo (stroke width size × 0.16 + shadowBlur size × 0.35), 84–120 px, slide up 22 px with ease-out.
- Tags: ivory box at 88% opacity, 9 px accent bar on the left, head `700 38px BC`, sub `500 27px B`, with an optional leader line and dot to a 3D anchor via `vector.project(camera)`.
- Data panels: ivory card, bars in red (the number) against pale tan (the rest).
- Clamp all text inside the focus area, x 162–918 and y 288–1536.
- Captions: `600 46px B` (shrink to fit 756 px, minimum 34), ivory with a dark halo, centred at y 1600. Hand-author the caption chunks (≤ about 40 characters, ≥ 1.8 s each). Hold a caption across short gaps so it never flickers.
- Run `readcheck.mjs --step 0.1` and fix every BAD line: start the text earlier or shorten its wording.

## 6. Sound to match the style
- Ambience: hot wind (brown noise low-passed at 500 Hz plus a mid band, slow sway) and cicadas (noise band-passed 4.2–6.5 kHz, pulsing at 38 Hz). Cut the cicadas during the problem section; add birds in the ending.
- Foley: grass rustles for paws, soft wood taps for pins, a 1.85 kHz click for labels, a blip for bars, a wire twang for snares, an air swell for dissolves (never a whoosh).
- Music made in code at 76 bpm:
  - Setup, D major: nylon-guitar arpeggios, pizzicato bass, kalimba motif, soft pad.
  - Turn: silence, wind only.
  - Problem, D minor: drone, frame-drum heartbeat, sparse harp.
  - Ending: the theme returns fuller, with shaker and harp, and resolves on D.
- Mix: duck the music by 45% under the voice, then set the music so the voice sits 9.5 dB above it. Check the low end (20–120 Hz) is at least 3 dB under the rest.

## 7. Delivery
- Master: two-pass loudnorm to I −14 and TP −1.6 (ffmpeg 6 compatible), mux AAC 192k at 48 kHz.
- The raw render runs about 170 MB, so always two-pass re-encode with x264 veryfast at about 7.55 Mbps to land around 94 MB.
- Verify with ebur128 on the final MP4, blackdetect (expect 0) and a contact sheet with fps=1/4 tiled 8×3.
- Cover: an end-card frame about 1.5 s before the end (no caption). Its time is `cover_ms`.
- Then follow the project's POST rules and the reels-autopost skill. If one network fails at publish time, re-post that network alone a few minutes later with the same file.

## Watch-outs (learned the hard way)
- `onBeforeCompile` text needs a newline before three.js's `#define`.
- BufferGeometryUtils imports bare `three`, so an import map is required.
- Fill both renderer and EV before READY. Re-export events.mjs after any timing change, then re-mix.
- Portrait cameras drop subjects out of frame easily: test stills at 3–4 times per scene before the full render.
- Pale on pale: darken rocks, give the sea a clear aqua (`#A8C3BF`), and use dark umber grid strips.
- Long lenses with grass near the lens give spike walls: filter tufts within 2–4 m of the camera path.