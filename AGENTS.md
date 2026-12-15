# AGENTS.md — 3D-Story-Teller

This repository is an agent skill. **Read `SKILL.md` first and follow its workflow** whenever the task is a 3D short film, explainer reel, camera plan, style card, palette, transition or Blender render.

## Commands
```bash
npm install                                        # once: three.js, fonts, playwright-core
node tests/run.mjs                                 # unit checks (no browser)
node tools/shotlist.mjs "Card 7 · P01 → P09 → P10" # plan + lint camera codes
node tools/preflight.mjs                           # must print READY before any render
node tools/sweep.mjs --format 9:16                 # every card, after editing kit/ or data/
node tools/still.mjs --mid --scale 0.5             # one still per shot
node tools/video.mjs --workers 2 --out out/film.mp4
```
Needs Node 18+, Chrome/Chromium (software GL is fine) and ffmpeg. Blender 4.2–5.x or `bpy` only for `blender/st_blender.py`.

## Layout
- `data/` single source of truth (styles, palettes, camera library) — edit JSON, then `node tools/build_docs.mjs`.
- `kit/` three.js runtime; `kit/camera.js` and `kit/plan.js` are pure JS and run in Node.
- `references/` detailed docs; `guides/` visual guides; `template/` the film page and `film.json`.

## Rules
- Never invent figures for data overlays (B10) or map routes (B09).
- Do not ship a render if preflight reports a FAIL.
- Keep `data/` and `references/` in sync (`tools/build_docs.mjs`).
