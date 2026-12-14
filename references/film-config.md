# film.json

Place next to `template/index.html` (or pass `?config=/path/to.json`). Every field is optional except a card.

```jsonc
{
  "title": "Tea Country",              // used by B14 when broll.B14 is not given
  "subtitle": "How a leaf becomes a cup",
  "format": "16:9",                     // 16:9 | 9:16 | 1:1 | 4:5
  "scale": 1,                           // render scale (0.5 for drafts)
  "card": 7,                            // 0–18
  "palette": "card07+golden",           // any palette id + optional transforms
  "seed": 7,                            // world scatter seed
  "plan": "Card 7 · P01 → P09 → rest → T02 → A09+M05:4 → P10",
  "shots": [                            // optional per-shot extras, by index in the expanded plan
    {"set": "main", "subject": "hero", "params": {"M08": {"angle": 90}}, "look": [0, 1, -10], "path": [[0,5,20],[5,2,8],[0,1.5,2]]}
  ],
  "sets": {                             // extra worlds; "main" is the card's own world
    "night": {"card": 14, "palette": "card14", "atmos": "snow"},
    "custom": {"world": "studio", "build": "(W, THREE) => {...}  // JS configs only"}
  },
  "atmos": "auto",                      // auto | null | dust | rain | snow | fireflies | embers | bubbles | petals | mist
  "broll": {
    "B09": {"points": [[-30, 10], [-5, 2], [12, -8]]},
    "B10": {"title": "Tea exports", "unit": "%", "rows": [["2015", 0, 100]]},
    "B14": {"text": "THE END", "sub": "Everyday Frequency"}
  },
  "texts": [
    {"type": "title", "t0": 1, "t1": 4, "text": "TEA COUNTRY", "sub": "Kandy hills", "pos": "top"},
    {"type": "tag", "t0": 6, "t1": 9, "head": "Tea picker", "sub": "two leaves and a bud", "anchor": [0, 1.6, 0.8]},
    {"type": "chapter", "t0": 10, "t1": 13, "n": 2, "text": "The factory"},
    {"type": "data", "t0": 14, "t1": 18, "title": "...", "rows": [["label", 12, 20]]},
    {"type": "plate", "t0": 26, "t1": 28, "text": "..."}
  ],
  "captions": [{"t0": 0.6, "t1": 4.2, "text": "Mist sits on the hills until mid-morning."}],
  "fadeIn": 0.6, "fadeOut": 0.9, "fadeColor": "#000000"
}
```

`sets.<id>.build` and functions work when you write the config as a JS module (copy `template/js/main.js` and pass an object to `makeFilm`).

Caption rules: ≤ about 40 characters per chunk, ≥ 1.8 s each, hold across short gaps; preflight fails any text shorter than `0.6 s + words / 3.2`.
