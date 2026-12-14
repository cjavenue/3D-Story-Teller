# Style cards

_Generated from data/styles.json by tools/build_docs.mjs — edit the JSON, not this page._

Pick a card by number or name. It sets the world preset, surface, palette, first shot, the batches that fit, the default chapter transition and the atmosphere layer. Visual overview: `guides/style-cards.jpg`.

| # | Card | Engine | Look | Surface · facets | Composition | First shot | Palette (alts) | Batches | Transition | Atmos | Best for |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | **Bleached Daylight** | three.js | Game-engine desert world under a white-hot noon sun, bleached grade. | standard · smooth | Hero against sky | A09+M03 | card00 (mood05, mood06, mood10) | P01 P03 P05 P06 P09 P10 | T03 | dust | nature, wildlife, field guides |
| 1 | **Dawn Express** | three.js | Low-poly valley, peach haze, one red accent. | facet · mid | S-curve | A01+M01 | card01 (mood11, mood13, mood03) | P01 P02 P06 P09 P10 | T12 | dust | journeys, places, history |
| 2 | **Lantern Clay** | Blender | Hand-pressed clay, lit windows, dusk sky. | clay · smooth | Triangle | A02+M03 | card02 (mood03, mood13, mood07) | P05 P09 P10 | T12 | fireflies | folk tales, family, warmth |
| 3 | **Deep Below** | three.js | Flat ink colour, bold outline, huge against tiny. | ink · flat | Big against small | A06+M07 | card03 (mood14, mood07, mood16) | P08 P12 P09 P10 | T10 | bubbles | nature, myth, scale |
| 4 | **Neon Rain** | three.js | Wet street, coloured light, one red umbrella. | gloss · smooth | Radiating lines | A09+M13 | card04 (mood16, mood07, mood09) | P07 P11 P09 P10 | T13 | rain | mystery, city, music |
| 5 | **Last Light** | Blender | Plum stone, amber sun, one small figure. | stone · smooth | Frame in a frame | A01+M03 | card05 (mood13, mood03, mood10) | P05 P07 P09 P10 | T16 | dust | faith, memory, solitude |
| 6 | **Brass Heart** | Blender | Warm metal, teal shadow, shallow focus. | metal · smooth | Golden spiral | A04+M08 | card06 (mood09, mood07, mood05) | P03 P04 P09 P10 | T02 | dust | science, craft, how it works |
| 7 | **Tea Terrace** | Blender | Clay tea rows, morning mist, silver oaks. | clay · smooth | Leading lines | A09+M05 | card07 (mood11, mood01, mood12) | P01 P02 P06 P09 P10 | T02 | mist | places, culture, hill country |
| 8 | **Toy Town** | Blender | Glossy toy plastic, tilt-shift blur. | gloss · smooth | High-angle grid | A06+M05 | card08 (mood08, mood12, mood02) | P02 P04 P09 P10 | T14 | — | cities, money, how places work |
| 9 | **Paper Valley** | Blender | Cut-paper layers, soft shadows, low sun. | paper · flat | Layered depth | A08+M20 | card09 (mood06, mood10, mood04) | P05 P12 P09 P10 | T11 | — | storybook, history, timelines |
| 10 | **Red Mesa** | Blender | Big rock facets, long shadows, dusty sky. | facet · big | Rule of thirds | A10+M03 | card10 (mood13, mood05, mood10) | P01 P06 P08 P09 P10 | T02 | dust | journeys, survival, ancient history |
| 11 | **Bonsai Studio** | Blender | One hero object, soft studio light. | clay · smooth | Centre hero | A08+M09 | card11 (mood04, mood06, mood12) | P03 P04 P09 P10 | T14 | — | explainers, objects, what-is-it |
| 12 | **Frost Glass** | Blender | Frosted glass shapes, tinted light. | glass · smooth | Diagonal flow | A03+M05 | card12 (mood04, mood14, mood16) | P03 P11 P09 P10 | T09 | — | ideas, tech, titles and intros |
| 13 | **Pastel Isle** | three.js | Floating low-poly island, iso view. | facet · mid | Isometric island | A14+M08 | card13 (mood08, mood04, mood02) | P02 P03 P04 P08 P09 P10 | T14 | — | explainers, systems, maps |
| 14 | **Blue Hour Pines** | three.js | Snow facets, teal pines, one warm cabin. | facet · mid | Rule of thirds | A01+M07 | card14 (mood07, mood04, mood09) | P01 P05 P09 P10 | T04 | snow | endings, quiet stories, seasons |
| 15 | **Ink & Cel** | three.js | Three-tone toon shading, ink outline. | toon · smooth | Low-angle hero | A09+M02 | card15 (mood08, mood02, mood03) | P12 P09 P10 | T08 | petals | fables, kids, light humour |
| 16 | **Blueprint** | three.js | Glowing line drawing, one part in amber. | line · line | Two-point perspective | A07+M08 | card16 (mood07, mood09, mood16) | P03 P04 P11 P09 P10 | T09 | — | how it works, engineering, science |
| 17 | **Sunset Swell** | three.js | Faceted sea, low sun, red-hulled sail. | facet · fine | Low horizon, small subject | A08+M13 | card17 (mood13, mood03, mood14) | P01 P06 P09 P10 | T16 | — | adventure, exploration, myth |
| 18 | **Vesak Night** | three.js | Glowing paper lanterns, dark street. | facet · mid | One-point perspective | A08+M03 | card18 (mood07, mood16, mood13) | P07 P11 P09 P10 | T06 | embers | festivals, faith, celebration |

## World presets
Each card names a preset in `kit/world.js` (`world`). The preset decides the subjects the camera frames: `hero` always exists; some presets add `detail` (B01/B04 use it), `figure`, `tiny`, `arch`, `car`, `house`, `lantern`.

| Card | World | Subjects |
|---|---|---|
| 0 Bleached Daylight | desert | hero (walking leopard) |
| 1 Dawn Express | valley | hero (moving train) |
| 2 Lantern Clay | village | hero (house group), figure |
| 3 Deep Below | deep | hero (whale), tiny (diver) |
| 4 Neon Rain | street | hero (walker with red umbrella) |
| 5 Last Light | ruins | hero (figure in arch), arch |
| 6 Brass Heart | clockwork | hero (gear rig), detail |
| 7 Tea Terrace | terrace | hero (walking picker) |
| 8 Toy Town | toytown | hero (yellow block), car |
| 9 Paper Valley | paper | hero (paper house) |
| 10 Red Mesa | mesa | hero (walking traveller) |
| 11 Bonsai Studio | studio | hero (bonsai), detail |
| 12 Frost Glass | glass | hero (torus knot) |
| 13 Pastel Isle | isle | hero (island), house |
| 14 Blue Hour Pines | pines | hero (cabin) |
| 15 Ink & Cel | meadow | hero (toon figure) |
| 16 Blueprint | blueprint | hero (engine), detail (amber part) |
| 17 Sunset Swell | sea | hero (sailing boat) |
| 18 Vesak Night | lanterns | hero (lantern street), lantern |
