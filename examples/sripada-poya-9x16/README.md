# Sri Pada · a poya night climb (60 s, 9:16)

Card 14 (Blue Hour Pines) recoloured with `sripadaNight` and `sripadaDawn`. Three worlds built in `main.js`:
the moonlit mountain with its lamp-lit path, the stone steps with climbing pilgrims (`W.person()` with the stair gait),
and the summit at sunrise with the peak's triangular shadow on the cloud.

```bash
node tools/preflight.mjs --page /examples/sripada-poya-9x16/ --format 9:16
node tools/still.mjs --page /examples/sripada-poya-9x16/ --format 9:16 --mid --scale 0.5
node tools/video.mjs --page /examples/sripada-poya-9x16/ --format 9:16 --workers 2 --out out/sripada.mp4
python3 examples/sripada-poya-9x16/score.py out/score.wav   # music made in code, cut to the shot plan
```
Facts on screen (checked Dec 2026): 2,243 m; about 5,500 steps on the Hatton–Nallathanni route; the climb is made at night to reach the top by sunrise; the triangular shadow on the cloud at sunrise; the 2026/27 season opens on Unduvap Poya, 23 December.
