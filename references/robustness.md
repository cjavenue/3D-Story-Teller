# Robustness — what keeps a film from breaking

## Guards that run on every frame (auto-fix + entry in `WARN`)
| Guard | Where | What it prevents |
|---|---|---|
| Framing from the narrow fov | camera.js | subject cropped in 9:16 portrait |
| Subject re-aim (up to 6 passes) | camera.js | subject drifting out of frame on non-roaming moves |
| Ground clearance | camera.js | camera under the terrain on low / worm's-eye angles |
| Top-down up-vector blend | camera.js | camera flip / spin at bird's-eye |
| NaN fallback | camera.js | a broken frame from bad params → safe wide shot instead |
| Extrapolated easing | camera.js | dead stops inside cut-on-motion transitions |
| Occlusion pull-in (raycast subject → camera, back faces count, the subject's own meshes ignored) | film.js | camera inside or behind a house, wall, rock or mesa |
| Moving-subject framing | camera.js | close framings (A03–A05) travel with a walking subject; wides stay put and pan the aim, so nobody walks into the lens or out of frame |
| Fog stretch | film.js | far cameras (aerial, bird's-eye) seeing only fog |
| Corridor clearing | world.js / film.js | instanced grass and trees turning into spike walls in front of the lens |
| Shadow box fit | world.js | blurry or missing shadows on wide shots, wasted resolution on close ones |
| Context-lost handler | core.js | silent black frames after a WebGL reset |
| Preset fallback | world.js | a broken world preset falls back to the desert world rather than a blank page |
| Font timeout | text.js | a missing font never blocks READY (falls back to system fonts) |

## Checks before rendering (`tools/preflight.mjs`)
1. Data integrity: every card → palette, alt palettes and world exist.
2. Plan + mixing rules (rule violations listed; rule 1 conflicts auto-trimmed).
3. Page boots with no errors.
4. Each shot keeps its subject in frame ≥ 50 % of the time (roaming moves excepted).
5. No flat (blank / fogged / inside-geometry) or extreme frames at shot midpoints and cuts.
6. Every text is on screen long enough to read (0.6 s + words / 3.2).
Flat frames: sd < 2 fails, 2–3.5 warns ("a wall filling the frame?").

`tools/sweep.mjs` runs every card through first shot → its main batch → P09 → P10 in 16:9 and `--format 9:16`; run it after changing kit/ or data/. Current status: all 19 cards pass in both formats.

Plus `tools/palette_check.mjs` (ink/paper ≥ 7:1, accent vs ground, rock vs ground, horizon) and `tools/readcheck.mjs`.

## Unit tests (`node tests/run.mjs`)
- 3,220 rig samples: 14 angles × 23 moves × 2 aspects × 5 times — all finite, subject in frame.
- Planner: batches expand, rules fire, durations land in windows.
- Palettes and data cross-references.

## Watch-outs (learned the hard way)
- People: never make a skirt or sarong a rigid cylinder over swinging legs, the thighs and hands poke through. Use `W.person()` (cloth envelope rebuilt per pose; `tests/person.mjs` checks 64k leg samples and the hands every run). Keep the arms slightly out from the body when the outfit has a skirt.
- Gait speed: drive the gait phase from distance travelled, not from time, or the feet skate.
- The camera far plane is `max(500, distance × 40)`: a moon or sun disc placed 1,000+ units away is silently clipped. Keep it at a fixed world direction and a fixed distance from the lens (`scene.onBeforeRender`), see the Sri Pada example.
- `onBeforeCompile` text needs a newline before three.js's `#define`.
- Import map must map both `three` and `three/addons/`.
- 1-px `LineSegments` vanish on software rendering: use fat lines (`lineArt`, `LineSegments2`).
- Never add children while traversing (infinite recursion) — collect meshes first.
- Pale on pale: keep rocks a step darker than the ground; give water a clear hue.
- Long lenses with grass near the lens give spike walls: corridor clearing handles it; keep it on.
- Render-on-demand: everything is deterministic in `render(t)`; never read the clock inside the scene.
- Fill `EV` and texts before `READY`; re-export sound cues after any timing change.
