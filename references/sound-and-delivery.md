# Sound and delivery

## Sound cues
`window.EV` lists cues the film generates: `swell` (non-cut transitions — an air swell, never a whoosh), `whip` (M18/T05), `pin` (B09), `blip` (B10), `chime` (B14). Add your own in film.json texts or by pushing to `EV` in a JS config.

## Music made in code, by card mood
| Cards | Tempo | Palette of sounds |
|---|---|---|
| 0, 10 desert / mesa | 76 bpm | nylon guitar arpeggios, pizzicato bass, kalimba, hot-wind bed, cicadas (cut in the problem section) |
| 1, 7, 13 journeys / hills / isles | 84–92 bpm | marimba, soft strings pad, shaker; birds in the ending |
| 2, 5, 14, 18 dusk / night / faith | 60–70 bpm | warm pad, music box or bells, low drone; temple bell for 18 |
| 3 deep | 56 bpm | sub drone, whale-like glides (FM), bubbles |
| 4, 16 city / tech | 96–110 bpm | plucked synth, soft kick, rain bed (4), clicks (16) |
| 6, 11, 12 craft / studio / ideas | 90 bpm | clock ticks in time, glass tones, felt piano |
| 8, 15 toy / fable | 100–112 bpm | ukulele or toy piano, claps, light glockenspiel |
| 9 paper | 72 bpm | harp, paper rustle foley on wipes |
| 17 sea | 66 bpm | wave bed, low strings swell, gull calls |

Mix: duck music 45 % under voice, then set the music so the voice sits 9.5 dB above it; keep 20–120 Hz at least 3 dB under the rest.

## Delivery
- Master: two-pass `loudnorm` to I −14 LUFS, TP −1.6 on your mix (ffmpeg), then mux it while rendering: `node tools/video.mjs --audio mix.wav` (AAC 192k / 48 kHz).
- Size: two-pass x264 veryfast at about 7.5 Mbps for 1080p reels (~95 MB for 95 s).
- Verify: ebur128 on the final MP4, `blackdetect` (expect 0), contact sheet `fps=1/4,tile=8x3`.
- Cover: an end-card frame about 1.5 s before the end, no caption.
- Social posting: follow the project's POST rules and the reels-autopost skill; if one network fails, re-post that network alone a few minutes later with the same file.
