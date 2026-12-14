# Transitions

_Generated from data/camera_library.json. Shader: kit/core.js (MIX pass)._

Put a code between two shots: `A02+M08 → T10 → A04+M03`. The planner uses the card's own transition between batches (chapters) and plain cuts on motion inside a sequence. Watch them all: second half of `guides/camera-guide.mp4`.

| Code | Name | Default length | Use for | Fits cards |
|---|---|---|---|---|
| T01 | Cut | 0 s | Default. Cut on motion. | all |
| T02 | Dissolve | 0.8 s | Time passing, soft scene change | all |
| T03 | Dip to white | 1 s | Memory, heat, bleached looks | 0, 5, 7, 9, 11, 12, 13 |
| T04 | Dip to black | 1.2 s | Chapter end, night, endings | all |
| T05 | Whip blur | 0.5 s | Pairs with M18, energy | all |
| T06 | Luma wipe | 1 s | Light reveals the next scene | 0, 2, 5, 14, 17, 18 |
| T07 | Soft linear wipe | 0.7 s | Keep-the-direction scene changes | all |
| T08 | Iris | 0.9 s | Storybook, focus on one point | 3, 9, 15 |
| T09 | Zoom-through | 0.6 s | Push into the next world | 4, 12, 16, 18 |
| T10 | Ink bleed | 1.1 s | Ink and paper looks | 3, 9, 15, 16 |
| T11 | Paper tear | 0.9 s | Cut-paper looks, timelines | 9, 15 |
| T12 | Light leak | 0.9 s | Warm memory, film feel | 1, 2, 5, 9, 17, 18 |
| T13 | Glitch split | 0.4 s | Tech, city, sparingly | 4, 12, 16 |
| T14 | Push slide | 0.6 s | Lists, chapters, explainers | 8, 11, 13, 16 |
| T15 | Match cut | 0 s | Same shape or position across two scenes | all |
| T16 | Bloom flash | 0.7 s | Sun, revelation, faith | 0, 5, 14, 17, 18 |
| T17 | Wipe plate (B11) | 0.8 s | Foreground object hides the cut | all |
| T18 | Roll twist | 0.8 s | Pairs with M23, dreams | 3, 4, 12, 15 |

## Card defaults
- 0 Bleached Daylight: T03
- 1 Dawn Express: T12
- 2 Lantern Clay: T12
- 3 Deep Below: T10
- 4 Neon Rain: T13
- 5 Last Light: T16
- 6 Brass Heart: T02
- 7 Tea Terrace: T02
- 8 Toy Town: T14
- 9 Paper Valley: T11
- 10 Red Mesa: T02
- 11 Bonsai Studio: T14
- 12 Frost Glass: T09
- 13 Pastel Isle: T14
- 14 Blue Hour Pines: T04
- 15 Ink & Cel: T08
- 16 Blueprint: T09
- 17 Sunset Swell: T16
- 18 Vesak Night: T06

## Notes
- Both shots are always rendered under a transition, so there are never blank frames.
- Directional transitions (T05 whip, T07 wipe, T11 tear, T14 push) follow the incoming shot's `dir` — keep direction (rule 3).
- T15 match cut is a hard cut: line up shape or position across the two shots yourself (same angle code, similar subject placement).
- T17 wipe plate = the B11 foreground object doing the cut; T18 pairs with M23 roll.
- Override the length with `transDur` on the incoming shot.
