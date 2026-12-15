// Unit checks that need no browser.  node tests/run.mjs
import fs from 'node:fs';
import { shotCamera, ANGLES, parseCode, layoutShots, activeAt, ease } from '../kit/camera.js';
import { planShots } from '../kit/plan.js';
import { WORLD_NAMES } from '../kit/world.js';
import { personTests } from './person.mjs';
const rd = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const LIB = rd('camera_library.json'), STY = rd('styles.json'), PAL = rd('palettes.json');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// rig: every angle x move x aspect x time
const moves = Object.keys(LIB.moves);
let n = 0, out = 0;
for (const aspect of [16 / 9, 9 / 16]) for (const a of Object.keys(ANGLES)) for (const m of moves) {
  const shot = { code: `${a}+${m}`, dur: 4, subject: { pos: [2, 0, -3], r: 1, eye: 1.6, heading: 0.4, vel: [0.5, 0, 0.8] } };
  for (const t of [0, 1, 2, 3, 4]) {
    const c = shotCamera(shot, t, { aspect, ground: (x) => 0.2 * Math.sin(x * 0.3) }); n++;
    ok([...c.pos, ...c.target, c.fov].every(Number.isFinite), `finite ${a}+${m} t${t}`);
    if (!c.inFrame && !/M01|M02|M15|M16|M18|M23/.test(m) && !/A12|A13/.test(a)) out++;
  }
}
ok(out === 0, `${out} rig samples lost the subject`);
console.log(`rig: ${n} samples, ${out} out of frame`);
// NaN guard
const bad = shotCamera({ code: 'A02+M03', dur: 3, subject: { pos: [NaN, 0, 0], r: 1 } }, 1, {});
ok([...bad.pos].every(Number.isFinite) && bad.warn.length, 'NaN subject falls back to a safe camera');
// parse
ok(parseCode('B03').moves[0] === 'M15', 'lone B03 expands to its default shot');
ok(parseCode('a09+m02+b12').angle === 'A09', 'codes are case-insensitive');
// ease extrapolation
ok(ease(1.1, true, false) > 1 && ease(1.1, true, true) === 1, 'cut-on-motion easing keeps moving past the end');
// planner
const p = planShots('Card 7 · P01 → P09 → P10', LIB, STY);
ok(p.card === 7 && p.shots.length === 10, 'P01+P09+P10 expands to 10 shots');
ok(Math.abs(p.dur - 28) < 1e-6, 'batch lengths add up (28 s)');
ok(p.shots[0].easeIn && !p.shots[0].easeOut, 'first shot eases in, cuts on motion out');
const r1 = planShots('A02+M03+M08+M05:4', LIB, STY); ok(r1.warnings.some((w) => /rule 1/.test(w)), 'rule 1 fires on three main moves');
const r6 = planShots('A02+M03 → A02+M08 → A02+M05 → A02+M01 → A02+M19', LIB, STY); ok(r6.warnings.some((w) => /rule 6/.test(w)), 'rule 6 fires after five moving shots');
const rf = planShots('Card 3 · P01', LIB, STY); ok(rf.warnings.some((w) => /not listed for card 3/.test(w)), 'batch/card fit warning');
const lay = layoutShots([{ code: 'A02+M03', dur: 3 }, { code: 'A02+M08', dur: 3, trans: 'T02' }]);
ok(activeAt(lay, 3).b && activeAt(lay, 1).b === null, 'transition window is centred on the cut');
// data
for (const c of STY.cards) { ok(PAL.palettes[c.palette], `card ${c.card} palette`); c.alt.forEach((a) => ok(PAL.palettes[a], `card ${c.card} alt ${a}`)); ok(WORLD_NAMES.includes(c.world), `card ${c.card} world`); ok(parseCode(c.firstShot).angle, `card ${c.card} first shot`); }
for (const [k, b] of Object.entries(LIB.batches)) b.steps.forEach(([code]) => ok(parseCode(code).angle, `${k} step ${code}`));
personTests(ok);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
