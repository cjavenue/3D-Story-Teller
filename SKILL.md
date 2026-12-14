---
name: 3d-story-teller
description: "Make 3D short films and explainer reels from CJ's 18 style cards (plus the original Bleached Daylight look) in three.js and Blender: 35 palettes × 6 mood transforms, A/M/B/P camera codes, 18 transitions, B-roll layers, preflight safety checks, camera-path guide video."
---

# 3D-Story-Teller

A style-card driven film kit. CJ picks **one style card (0–18)**; Claude chooses the palette, the camera plan (angles, moves, B-roll, batches), the transitions and the atmosphere, then builds, checks and renders the film. One camera rig drives both engines, so a shot planned in three.js lands identically in Blender.

Formerly `real-time-3d-bleached-daylight`. That look lives on as **card 0** (full recipe in `references/card00-bleached-daylight.md`).

## 0. Setup (once per session)
```bash
# work on a copy of this skill folder (or: git clone https://github.com/cjavenue/3d-story-teller)
cp -r <this skill folder> ~/st && cd ~/st && npm install
node tests/run.mjs          # unit checks: rig, planner, palettes, data (no browser needed)
```
- No GPU is fine: tools launch headless Chrome with SwiftShader (`ST_ANGLE=swiftshader`, the default). Set `CHROME=/path/to/chrome` if Chrome is not auto-found.
- Blender (optional): Blender 4.2–5.x, or `pip install bpy` in a Python 3.11 venv for headless use.
- Speed guide on 2 CPU cores: ~12–14 fps at 1440×810 for simple sets, ~3–6 fps at 1920×1080 for dense worlds. Always preflight before a full render.

## 1. Workflow (follow in order)
1. **Card.** CJ names a card (or a look like "Tea Terrace"). If he only gives a topic, show 2–3 fitting cards from `references/styles.md` (use `guides/style-cards.jpg`) and let him pick. Never pick for him when he has not said.
2. **Story first, then lock.** Draft narration, captions and on-screen text. Before locking, run the `/humanizer` skill on all of it and check every fact, name and number (and pronunciation for voice). Data overlays (B10) need real figures — never invent them.
3. **Plan the shots yourself** from the card's batches and the camera library, e.g. `Card 7 · P01 → P09 → rest → P06 → P10`. Write it as a code string; the planner applies the mixing rules (one main move, ease, keep direction, cut on motion, rest the eye, length windows). Run:
   `node tools/shotlist.mjs "Card 7 · P01 → P09 → P10"` and fix every warning that is not intentional.
4. **Colour.** Start from the card palette; pick an alt palette or stack a transform (`card07+golden`, `card14+night`) to fit the mood. `node tools/palette_check.mjs` must show 0 fails.
5. **Write `film.json`** (schema: `references/film-config.md`): card, palette, plan, captions, texts, B-roll data, extra sets.
6. **Preflight:** `node tools/preflight.mjs --report out/preflight.md`. It must say READY. It catches blank frames, cameras inside walls, subjects leaving frame, unreadable text, missing data. After editing `kit/` or `data/`, also run `node tools/sweep.mjs` (all 19 cards, add `--format 9:16` for reels).
7. **Stills, then video.** `node tools/still.mjs --mid --scale 0.5` (one still per shot) → look at them → `node tools/video.mjs --workers 2 --out out/film.mp4`.
8. **Blender pass (optional, for the hero look):** `node tools/export_scene.mjs --out out/blender_in` then `blender -b -P blender/st_blender.py -- --in out/blender_in --render out/frames` (or `--save out/film.blend` to art-direct). See `references/blender.md`.
9. **Sound and delivery:** `references/sound-and-delivery.md` (music in code, ducking, loudnorm −14 LUFS, two-pass x264, blackdetect, contact sheet, cover frame).

## 2. Where things live
| Need | File |
|---|---|
| 19 style cards, their world, palette, alt palettes, first shot, batches, default transition, atmosphere | `data/styles.json` · `references/styles.md` |
| 35 palettes + 6 transforms (245 looks), grade settings | `data/palettes.json` · `references/palettes.md` |
| Angles A01–A14, moves M01–M23, B-roll B01–B14, batches P01–P12, rules | `data/camera_library.json` · `references/camera.md` |
| 18 transitions T01–T18 | `references/transitions.md` |
| B-roll layers (atmosphere, route map, time-lapse, silhouette, hands, before→after, wipe plate) | `kit/broll.js` · `references/broll.md` |
| People (cloth that wraps the legs, walk and stair gait) | `kit/person.js` · example `examples/sripada-poya-9x16/` |
| Safety guards and checks ("unbreakable") | `references/robustness.md` |
| Film config schema | `references/film-config.md` |
| Blender pipeline | `blender/st_blender.py` · `references/blender.md` |
| Visual guides | `guides/camera-guide.mp4` (every code with its camera path line — in the git repo), `guides/style-cards.jpg`, `guides/camera-guide.html?play=1` (live, any card: `&card=7`) |

## 3. The kit (three.js r170)
- `kit/camera.js` — pure-math rig. `shotCamera(shot, t, ctx)` turns any code like `A09+M03+M17` into position, aim, fov, roll, focus and blur. Framing is computed from the subject radius and the *narrower* field of view, so 9:16 and 16:9 both frame correctly. Guards: ground clearance, NaN fallback, subject re-aim, top-down up-vector, extrapolated easing for cut-on-motion.
- `kit/plan.js` — code-string planner + mixing-rule linter.
- `kit/core.js` — Stage: MSAA HDR targets → per-source DOF / tilt-shift / whip blur → transition shader → bloom → grade (ACES, saturation, contrast, lift, highlight roll, vignette, grain) → 2D overlay. Formats 16:9, 9:16, 1:1, 4:5.
- `kit/world.js` — 19 world presets built from primitives (terrain, rocks, instanced trees/grass, figure and quadruped rigs, houses, lanterns, gears, paper ridges, boats, faceted water, studio cyclorama…). Add your own with `sets.<id>.build(W, THREE)`.
- `kit/person.js` — people: `W.person({outfit:'saree'|'sarong'|'trousers'|'dress', cloth, skin, hair, scale, lean, stick, shawl})`. Jointed legs (hip, knee, ankle) and arms; skirts are rebuilt every frame to wrap the legs, so no limb shows through the cloth. `p.userData.gait(phase, {climb})` walks (climb 0) or climbs stairs (climb 1) with pelvis bob, sway and yaw, counter-rotating shoulders and arm swing; drive `phase` from distance travelled ÷ `p.userData.stride` (stairs: 2 × step depth) so feet don't slide. `p.userData.pose('stand'|'pray')`. Use it for any human subject; the old `figure()` stays for toy/cel looks.
- `kit/materials.js` — surface families: facet, clay, stone, gloss, wet, metal, glass, paper, ink, toon (+ ink outline), line (fat-line blueprint), glow.
- `kit/text.js` — titles, tags with 3D leader lines, captions, data cards, chapter numbers, title plates, all clamped to the focus area.
- `kit/film.js` — ties it together and exposes the page contract: `DUR`, `READY`, `render(t)`, `EV` (sound cues), `TEXTS()`, `CAMTRACK(fps)`, `EXPORT()`, `CHECK()`, `STATS(t)`, `WARN`, `PLAN`.

## 4. Choosing shots (Claude decides)
- Open on the card's `firstShot` or a batch that fits it (`batches` in styles.json). End with P10 or a card-appropriate ending.
- Between chapters use the card's own transition (planner default); inside a sequence cut on motion (T01).
- After 3–4 moving shots: `rest` (B06), an M21 shot or a B-roll insert.
- Small subjects (a figure in a big world): A01/A02 for place, A03/A04 to connect, B01/B07 for proof.
- Explainers: P04 (turntable + data) and B10 with real numbers; maps: B09 with real coordinates (`broll.B09.points`).
- Portrait reels: same codes; the rig uses the narrow horizontal fov automatically. Keep text inside the 9:16 focus area (x 162–918, y 288–1536).

## 5. Rules that keep films from breaking
- Never skip preflight. Never ship with a FAIL.
- Never invent figures for B10/B09; leave the overlay out and say so.
- `WARN` lists every auto-fix (re-aim, lifted camera, pulled-in-front-of-wall, fog stretched). Read them; if a fix changed the intent, change the shot instead.
- Test stills at 3–4 times per shot before the full render on portrait formats.
- One palette per film for the grade; extra sets may have their own palette for the world.
- See `references/robustness.md` for the full list and the watch-outs learned the hard way.
