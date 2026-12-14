# B-roll

B-roll codes either carry their own default shot (a lone `B03` becomes `A07+M15+B03`) or ride on a shot (`A02+M08+B12`). `kit/film.js` binds each code to a layer in `kit/broll.js`.

| Code | What the kit does | Needs from you |
|---|---|---|
| B01 Detail insert | A05 + dolly in on subject `detail` if the world has one, else hero | optional `shots[i].subject` |
| B02 Pattern / texture | top-down truck over the set's repeating surface | — |
| B03 Aerial pass | A07 + M15 flythrough over the set | optional `shots[i].path` |
| B04 Object cutaway | turntable on `detail` or hero | — |
| B05 Time-lapse | sun direction, colour, intensity and sky sweep across the shot; reset afterwards | — |
| B06 Ambient loop | close locked-off on water / particles / swaying things; `rest` token inserts one | — |
| B07 Hands at work | two simple hands tapping at the hero, framed close with handheld drift | — |
| B08 Silhouette | hero turns to ink colour against the sky; pair with a sunset/dusk palette | hero with an object |
| B09 Map & route | glowing route draws along the ground, pin drops at 87 % (sound cue `pin`) | `broll.B09.points` = [[x,z]…] (real places only) |
| B10 Data overlay | data card with animated bars (sound cue `blip`) | `broll.B10 = {title, rows:[[label, value, max?]], unit}` — **real figures only**; missing data = no overlay + warning |
| B11 Wipe plate | A03 + M16: a foreground plate (trunk, wall, paper, glass by surface) slides past to hide a cut | — |
| B12 Atmosphere | dust, rain, snow, fireflies, embers, bubbles, petals, mist (Points shader) | `atmos` in film.json or per set; `auto` uses the card default |
| B13 Before → after | clipping-plane wipe between the hero and a recoloured copy | for real before/after states, build both in `sets.<id>.build` and call `beforeAfter(W, a, b)` |
| B14 Title plate | centred plate text on a calm locked-off shot (sound cue `chime`) | `broll.B14 = {text, sub}` or `title` |

Card default atmospheres: see `references/styles.md`. Turn off with `"atmos": null`.
