# 3D-Story-Teller

Style-card driven 3D short films in **three.js** and **Blender**. Pick one of 19 looks, write a shot plan in camera codes, and the kit builds the world, moves the camera, grades, transitions, captions, checks and renders the film.

![Style cards](guides/style-cards.jpg)

## Install
```bash
curl -fsSL https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.sh | bash      # macOS / Linux
irm https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.ps1 | iex           # Windows
npx skills add cjavenue/3D-Story-Teller                                                         # any skills-compatible agent
/plugin marketplace add cjavenue/3D-Story-Teller                                                # Claude Code
gemini extensions install https://github.com/cjavenue/3D-Story-Teller                           # Gemini CLI
```
Claude apps, Codex, Copilot, Cursor, Windsurf, Cline, Roo, Goose, Amp, OpenCode, Kiro and more: **[INSTALL.md](INSTALL.md)**.

## Use
```bash
npm install
node tests/run.mjs                                   # 3,385 unit checks, no browser
node tools/shotlist.mjs "Card 7 · P01 → P09 → P10"   # plan + lint
node tools/preflight.mjs                             # must say READY
node tools/sweep.mjs --format 9:16                   # every card, blank/lost-subject check
node tools/still.mjs --mid --scale 0.5               # one still per shot
node tools/video.mjs --workers 2 --out out/film.mp4  # full render
node tools/serve.mjs                                 # browse http://127.0.0.1:8173/template/?play=1
```
Edit `template/film.json` (schema in `references/film-config.md`) or pass overrides: `?card=18&plan=P11→P10&palette=card18%2Bnight&format=9:16`.

## What's inside
| Folder | |
|---|---|
| `data/` | style cards, palettes + transforms, camera library (one source of truth for every tool and both engines) |
| `kit/` | camera rig, planner, renderer/grade/transitions, worlds, people (`person.js`), materials, B-roll, text, film engine, Blender export |
| `tools/` | server, stills, video, preflight, shotlist, camtrack, export_scene, readcheck, palette_check, cards_sheet, build_docs |
| `blender/` | `st_blender.py` — imports the exported world and renders it in Cycles with the exact same camera |
| `guides/` | `camera-guide.mp4` (every angle, move and transition with its camera path), `camera-guide.html`, `style-cards.jpg`, `transitions.json` |
| `references/` | styles, palettes, camera, transitions, B-roll, film config, Blender, robustness, sound & delivery, the original card 0 recipe |
| `examples/` | 9:16 leopard reel, Vesak night, two-worlds film |

Use it as a Claude skill: the folder is a skill (`SKILL.md`). Use it as a library: `import { makeFilm } from './kit/film.js'`.

Requires Node 18+, Chrome or Chromium (software GL is fine), ffmpeg; Blender 4.2–5.x or `bpy` for the Blender pass.
