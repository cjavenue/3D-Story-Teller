# Camera library

_Generated from data/camera_library.json. Numeric behaviour lives in kit/camera.js._

Use a code on its own (`M08`), mix (`A09+M02+B12`), or call a batch (`Card 7 · P01 → P09 → P10`). Append `:3` or `@3s` for seconds, put `T02` between shots for a transition, `dir:-1` to flip screen direction, `side:-1` for the other side of the 180° line, `rest` for a breather shot. Watch every code with its camera path drawn: `guides/camera-guide.mp4`.

## Angles
| Code | Name | What | Use for | Length |
|---|---|---|---|---|
| A01 | Extreme wide | Subject is tiny inside a big landscape. | Openers, scale, sense of place | 4–8 s |
| A02 | Wide / establishing | Whole subject plus its surroundings. | Setting the scene, new location | 3–6 s |
| A03 | Medium | Subject from the waist up. | Action, explaining, talking | 2–5 s |
| A04 | Close-up | A face or one object fills the frame. | Emotion, the key detail | 2–4 s |
| A05 | Extreme close-up | Eyes, a texture, a tiny part. | Tension, craft, surprise | 1–3 s |
| A06 | Bird's-eye | Camera points straight down. | Maps, patterns, overviews | 3–6 s |
| A07 | High angle | Camera above, looking down. | Subject feels small or alone | 2–5 s |
| A08 | Eye level | Camera at the subject's eye height. | Neutral, honest, explainers | 2–5 s |
| A09 | Low angle | Camera below, looking up. | Power, awe, heroes | 2–5 s |
| A10 | Worm's-eye | Camera on the ground, steep up. | Giants, towers, huge scale | 2–4 s |
| A11 | Dutch tilt | Horizon tilted 10-25 degrees. | Unease, chaos, dreams | 1–3 s |
| A12 | Over-the-shoulder | Behind one subject, looking past them. | Conversations, what they see | 2–4 s |
| A13 | Point of view | Through the subject's own eyes. | Immersion, first-person moments | 2–5 s |
| A14 | Isometric | No perspective, angled from above. | Systems, diagrams, dioramas | 3–8 s |

## Moves
| Code | Name | What | Use for | Length | Kind |
|---|---|---|---|---|---|
| M01 | Pan | Camera turns left or right on the spot. | Surveying a place, following action | 3–6 s | main |
| M02 | Tilt | Camera turns up or down on the spot. | Revealing height, top to bottom | 2–5 s | small |
| M03 | Dolly in | Camera travels toward the subject. | Focus, emotion, look at this | 3–6 s | main |
| M04 | Dolly out | Camera travels away from the subject. | Revealing context, endings | 3–6 s | main |
| M05 | Truck | Camera slides sideways, parallel to the scene. | Parallax, walking past things | 3–6 s | main |
| M06 | Pedestal / boom | Camera rises or drops straight up or down. | Rising over a wall or a crowd | 2–5 s | main |
| M07 | Crane / jib | Camera sweeps in an arc, up or down. | Grand openings and endings | 4–8 s | main |
| M08 | Orbit | Camera circles around the subject. | Hero moments, showing 3D shape | 4–8 s | main |
| M09 | Turntable | Object spins, camera stays still. | Explaining an object, products | 4–8 s | main |
| M10 | Zoom | Lens gets tighter, camera doesn't move. | Quick emphasis, documentary feel | 1–3 s | small |
| M11 | Dolly zoom | Dolly in while zooming out, or the reverse. | Shock, realisation, vertigo | 2–3 s | main |
| M12 | Rack focus | Focus shifts from near to far. | Moving attention between two things | 1–3 s | small |
| M13 | Follow | Camera moves behind or beside the subject. | Journeys, chases, travel | 3–8 s | main |
| M14 | Lead | Camera moves backward ahead of the subject. | Walking toward the viewer | 3–6 s | main |
| M15 | Flythrough | Camera flies along a curved path through the scene. | Title sequences, tours | 5–12 s | main |
| M16 | Foreground reveal | Camera slides past an object to reveal the shot. | Hidden cuts, surprises | 2–4 s | main |
| M17 | Handheld drift | Small random shake added to any move. | Realism, tension, documentary | 0.5–60 s | small |
| M18 | Whip pan | Very fast pan with motion blur. | Energy, jump to a new scene | 0.3–1 s | main |
| M19 | Spiral rise | Orbit and rise at the same time. | Big finales, the whole picture | 5–10 s | main |
| M20 | Parallax slide | Flat layers slide at different speeds. | Paper and flat styles, photos | 3–6 s | main |
| M21 | Locked-off | No camera movement at all. | Let action play, rest the eye | 2–6 s | none |
| M22 | Top-down drop | From straight above, swing down to eye level. | Arriving in a place | 3–5 s | main |
| M23 | Roll | Camera rotates around its own lens. | Dreams, transitions, disorientation | 1–2 s | small |

## B-roll
| Code | Name | What | Use for | Length | Default shot |
|---|---|---|---|---|---|
| B01 | Detail insert | Close on one small thing that matters. | Proof, clues, emphasis | 1–3 s | A04+M03 |
| B02 | Pattern / texture | Repeating surface: leaves, tiles, fabric. | Mood, rhythm, cutaways | 2–3 s | A06+M05 |
| B03 | Aerial pass | Drone-style high pass over land. | Location, scale, travel | 3–6 s | A07+M15 |
| B04 | Object cutaway | One prop or tool shown on its own. | Explaining a thing, chapters | 2–3 s | A08+M09 |
| B05 | Time-lapse | Light, shadows or sky sweep fast. | Time passing, day to night | 2–4 s | A02+M21 |
| B06 | Ambient loop | Water, smoke, wind or leaves, looping. | Breathing room, under narration | 3–6 s | A02+M21 |
| B07 | Hands at work | Hands doing one step of a process. | How things are made | 2–4 s | A03+M17 |
| B08 | Silhouette | Dark figure against a bright sun or window. | Mood, faith, endings | 2–4 s | A09+M21 |
| B09 | Map & route | A line draws across a map to a pin. | Journeys, history, where | 3–5 s | A06+M06 |
| B10 | Data overlay | A chart or number sits on the scene. | Facts, comparisons | 3–5 s | A02+M21 |
| B11 | Wipe plate | Foreground object crosses the frame to cut. | Hidden scene changes | 0.5–1 s | A03+M16 |
| B12 | Atmosphere | Dust, rain, fireflies or snow drifting. | Depth and texture on any shot | 0.5–60 s | layer on any shot |
| B13 | Before -> after | Same frame, something changed. | Results, change over time | 2–4 s | A02+M21 |
| B14 | Title plate | Text card on a calm scene. | Chapter titles, quotes, end card | 2–4 s | A02+M21 |

## Batches
| Code | Name | Steps | Length | Fits cards |
|---|---|---|---|---|
| P01 | Grand opener — Start big, then come in close. | A01+M07 4s → A02+M03 3s → A03+M21 3s | 10 s | 1, 7, 10, 14, 17 |
| P02 | Arrival — Fly in from above and land in the story. | B03 3s → A06+M22 3s → A08+M13 2s | 8 s | 1, 7, 8, 13 |
| P03 | Hero object — Show the whole thing, then the part that matters. | A08+M08 4s → A04+M12 2s → B01 3s | 9 s | 6, 11, 12, 13, 16 |
| P04 | How it works — Spin it, push in, explain with numbers, pull back. | A14+M09 4s → A03+M03 3s → B10 3s → A02+M04 2s | 12 s | 6, 11, 13, 16 |
| P05 | Emotional beat — Slow and close, then a quiet image. | A03+M03 4s → A04+M12 2s → B08 2s | 8 s | 2, 5, 9, 14 |
| P06 | Journey montage — Keep moving the same way across four places. | A01+M05 3s → A02+M13 3s → B09 3s → A07+M01 3s | 12 s | 1, 7, 10, 17 |
| P07 | Mystery reveal — Hide it, then tilt up to something strange. | A09+M16 3s → A09+M02 3s → A11+M17 3s | 9 s | 4, 5, 18 |
| P08 | Scale shock — Start close, then show how huge it really is. | A04+M21 2s → A04+M11 3s → A06+M06 2s | 7 s | 3, 10, 13 |
| P09 | B-roll cutaways — Four short inserts to sit under narration. | B01 2s → B02 2s → B07 2s → B06 2s | 8 s | all |
| P10 | Ending — Pull back and rise, then the end card. | A03+M04 4s → A02+M19 4s → B14 2s | 10 s | all |
| P11 | Title sequence — Fly through, whip to the title. | A02+M15 5s → A02+M18 1s → B14 2s | 8 s | 4, 16, 18 |
| P12 | Paper story — Flat layers drifting, time passing, a wipe out. | A08+M20 4s → B05 3s → B11 1s | 8 s | 3, 9, 15 |

## Mixing rules (enforced by kit/plan.js)
1. One main move per shot; add at most one small extra (M02, M10, M12, M17, M23).
2. Ease in and out. Only whip pans and crash cuts start at full speed.
3. Keep the direction: if one shot moves right, the next keeps moving right.
4. Cut on motion: end a move while it is still moving, start the next already moving.
5. Speed sets the mood: slow drifts calm, fast pushes and whips urgent.
6. Rest the eye: after three or four moving shots, use M21 or a B-roll insert.
7. Don't cross the line: with two people, keep the camera on one side.
8. Mind the length: most shots 2-6 s; openers and endings can run longer.

## Per-move parameters (film.json → shots[i].params)
| Move | Params (defaults) |
|---|---|
| M01 Pan | angle 36° |
| M02 Tilt | angle 22°, down:false |
| M03/M04 Dolly | ratio 0.62 |
| M05 Truck | w = 0.35 × distance, targetFollow 0.7 |
| M06 Pedestal | h = max(1.5 r, 0.25 d), down:false, targetFollow 0.8 |
| M07 Crane | rise 28°, up:false |
| M08 Orbit | angle 70° |
| M09 Turntable | speed 50°/s |
| M10 Zoom | ratio 0.62 (ease-out) |
| M11 Dolly zoom | ratio 1.9, reverse:false |
| M12 Rack focus | near = 0.35 d, aperture 1, reverse:false |
| M13/M14 Follow/Lead | az offset, el |
| M15 Flythrough | shots[i].path = [[x,y,z]…] or automatic, lookAtSubject 0.55 |
| M16 Foreground reveal | depth 0.22 (occluder distance as share of d) |
| M17 Handheld | amount 1, freq 0.9 |
| M18 Whip | angle 75° |
| M19 Spiral rise | angle 120°, rise 30° |
| M20 Parallax slide | fov 20°, w = 3 r |
| M23 Roll | angle 40° |

Angle overrides: `params.angle = {fill, el, fov, aim}`, plus `params.az`, `params.el`, `params.fov`, `params.dist`, `params.detail=[x,y,z]` (aim point), `params.track` (follow a moving subject without M13).
