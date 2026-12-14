# Blender pipeline

Same world, same camera, Blender's renderer. The three.js scene is exported (glTF + per-frame animation + camera track) and `blender/st_blender.py` rebuilds the look with Cycles.

```bash
node tools/export_scene.mjs --out out/blender_in            # + any film override: --card 2 --plan "P05" --config ...
blender -b -P blender/st_blender.py -- --in out/blender_in --render out/frames --samples 32 --scale 1
blender -b -P blender/st_blender.py -- --in out/blender_in --save out/film.blend       # open and art-direct in the GUI
ffmpeg -framerate 24 -i out/frames/f_%04d.jpg -c:v libx264 -crf 17 -pix_fmt yuv420p out/blender.mp4
```
Headless without installing Blender: `uv venv -p 3.11 bpyenv && VIRTUAL_ENV=bpyenv uv pip install bpy`, then `bpyenv/bin/python blender/st_blender.py -- ...`.

## What the script does
1. Imports `world.glb` (instanced vegetation keeps a baked mean colour; outlines, particles and fat lines are left to Blender's own tools).
2. Upgrades materials by the card's surface family: clay → sheen, gloss → clear coat, metal → metallic, glass → transmission, facet/paper/ink/toon → matte; emissive windows and lanterns get a stronger emission.
3. Builds the sky gradient, the sun (palette key colour and direction), mist from the palette fog.
4. Keys the camera from `camtrack.json` — the exact three.js rig — including ortho for A14, fov for zooms and dolly zooms, focus for rack focus.
5. Keys every animated node from `anim.json` (walk cycles, trains, boats, gears).
6. Freestyle ink lines for ink, toon and line cards (or `--ink`).
7. Compositor: mist on geometry only (sky keeps its gradient), bloom glare, lift, saturation; AgX view transform with the palette exposure.

Flags: `--frames 0-120`, `--samples 32`, `--scale 0.5`, `--engine CYCLES|BLENDER_EEVEE_NEXT|BLENDER_WORKBENCH`, `--palette mood03`, `--ink`, `--no-comp`, `--card N` (test world without an export).

## Notes
- Blender 5 moved the compositor to node groups; the script handles 4.2–5.x and skips the compositor with a warning if an API differs (the render still works).
- Shots cut between keyframes: transitions are a three.js feature. In Blender, render shot ranges separately and join them with the three.js transition render, or cut in an editor.
- Cycles on 2 CPU cores: ~10–15 s per 1080p frame at 32 samples for these scenes. Use `--scale 0.5` and 16 samples for drafts.
