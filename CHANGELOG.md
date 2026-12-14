# Changelog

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
