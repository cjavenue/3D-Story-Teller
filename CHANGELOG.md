# Changelog

## 2.1.2 — Empty world preset (2026-12-16)
- **`world: 'empty'`**: a blank preset for fully custom sets. Before this, a set with its own `build` but no matching preset fell back to the desert world and built it underneath. Found while making the Ravana Ep 1 test (four custom worlds: gorge, festival square + shrine cutaway, manuscript room, leaf map).

## 2.1.1 — Install anywhere (2026-12-15)
- Install for every popular coding agent: `install.sh` / `install.ps1` (16 agents, user or project scope, link or copy, uninstall), INSTALL.md, Claude Code plugin + marketplace manifest, Gemini CLI extension, AGENTS.md / CLAUDE.md / GEMINI.md / Copilot instructions, release workflow that publishes the Claude upload zip.

## 2.1.0 — People that walk (2026-12-15)
- **`kit/person.js` / `W.person()`**: jointed person rig (pelvis, spine, hip-knee-ankle legs, shoulder-elbow arms, head with hair and bun) in four outfits: trousers, sarong, saree, dress.
- **Cloth that wraps the legs:** the skirt is rebuilt on every pose as an envelope around the legs (a lifted knee pushes the saree out, the hem hangs from a lifted foot), with an elliptical waist that hugs the torso. Fixes legs and hands showing through clothes.
- **Realistic gait:** keyframed hip/knee/ankle curves for level walking and for climbing stairs (blend with `climb`), pelvis bob, lateral sway and yaw, counter-rotating shoulders, arms swinging opposite the legs, forward lean on stairs, walking stick hold. `stride` lets films drive the phase from distance so feet don't slide.
- **Tests:** `tests/person.mjs` (run by `node tests/run.mjs`) samples 64,426 points on the legs across the whole gait for every skirt outfit and checks none pass through the cloth, that hands stay clear of the skirt, and that the gait loops without jumps.
- **Palettes:** `sripadaNight`, `sripadaDawn` (card 14 recolours for a moonlit night and a sunrise above the clouds). 37 palettes, 259 looks.
- **Example:** `examples/sripada-poya-9x16/` — 60 s 9:16 film of a poya-night climb of Sri Pada: three custom worlds, a moon kept at infinity, a scripted sunrise with the peak's shadow on the cloud, and its code-made score (`score.py`).

## 2.0.0 — 3D-Story-Teller (2026-12-14)
Renamed from `real-time-3d-bleached-daylight` and rebuilt as a full film kit.
- **19 style cards** (original Bleached Daylight = card 0, plus cards 1–18 from the style picker), each with a world preset, surface family, first shot, fitting batches, default transition and atmosphere.
- **35 palettes × 6 mood transforms** (golden, bluehour, overcast, night, monsoon, highkey) = 245 looks, contrast-checked.
- **Camera library in code:** A01–A14, M01–M23, B01–B14, P01–P12 with a pure-math rig shared by three.js and Blender; mixing-rule planner and linter.
- **18 transitions** in one shader pass (dissolve, dips, whip blur, luma wipe, soft wipe, iris, zoom-through, ink bleed, paper tear, light leak, glitch, push, bloom flash, roll twist, match cut, wipe plate).
- **B-roll layers:** atmosphere particles, route map with pin, time-lapse sun, silhouette, hands at work, before→after wipe, foreground wipe plate, data card, title plate.
- **Lens:** depth of field for rack focus, tilt-shift for Toy Town, directional blur for whip pans, bloom, grain.
- **Unbreakable guards:** occlusion pull-in (back faces, self-exclusion), moving-subject framing, fog stretch, corridor clearing, ground clearance, re-aim, NaN fallback, context-loss handling, preset fallback, font timeout.
- **Tools:** shotlist, preflight, sweep (all cards × both formats), stills, video (multi-worker, deterministic), camtrack, scene export, readcheck, palette check, cards sheet, docs builder; unit tests.
- **Blender pipeline:** glTF + animation + camera track import, surface-aware materials, Freestyle ink, mist/bloom/grade compositor, Blender 4.2–5.x.
- **Guides:** camera-guide video with camera path lines for every code + all transitions; style-card contact sheet; interactive guide page.
- Formats: 16:9, 9:16, 1:1, 4:5.

## 1.0.0 — Real-time 3D, bleached desert daylight
Single look built for "The Sri Lankan leopard" (preserved in references/card00-bleached-daylight.md).
