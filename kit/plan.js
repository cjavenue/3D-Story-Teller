// 3D-Story-Teller · shot planner + mixing-rule linter (pure JS: browser and Node)
//   planShots('Card 7 · P01 → P09 → P10', LIB, STYLES)            -> {card, shots, warnings, dur}
//   planShots('A09+M02+B12:3 → T02 → A04+M12 → B14@2', LIB, STYLES)
// Token grammar (separators: → -> , | ;):
//   Card N            set the style card            P01..P12      expand a batch
//   A..+M..+B..       one shot  (:3 or @3s sets seconds)            T01..T18      transition into the next shot
//   dir:-1            flip screen direction          side:-1      other side of the 180-degree line
//   rest              insert a locked-off rest shot (B06 ambient)
// Rules enforced (camera library "Mixing rules"):
//   1 one main move (+1 small)  2 ease in/out (whips excepted)  3 keep direction  4 cut on motion
//   6 rest the eye after 4 moving shots  8 length windows  + card fit for batches
import { parseCode, MOVING, SMALL_MOVES, TRANS_DUR } from './camera.js';

export const CARD_TRANSITION = { 0: 'T03', 1: 'T12', 2: 'T12', 3: 'T10', 4: 'T13', 5: 'T16', 6: 'T02', 7: 'T02', 8: 'T14', 9: 'T11',
  10: 'T02', 11: 'T14', 12: 'T09', 13: 'T14', 14: 'T04', 15: 'T08', 16: 'T09', 17: 'T16', 18: 'T06' };
// suggested B12 atmosphere per card
export const CARD_ATMOS = { 0: 'dust', 1: 'dust', 2: 'fireflies', 3: 'bubbles', 4: 'rain', 5: 'dust', 6: 'dust', 7: 'mist', 8: null, 9: null,
  10: 'dust', 11: null, 12: null, 13: null, 14: 'snow', 15: 'petals', 16: null, 17: null, 18: 'embers' };

export function planShots(input, LIB, STYLES, o = {}) {
  const warnings = [], shots = [];
  let card = o.card ?? null, dir = o.dir ?? 1, side = o.side ?? 1, pendingT = null, seed = 1, group = 0;
  const tokens = String(input).split(/→|->|,|\||;|\n/).map((s) => s.trim()).filter(Boolean);
  const pushShot = (code, dur, extra = {}) => {
    const { angle, moves, broll } = parseCode(code);
    shots.push({ code: [angle, ...moves, ...broll].join('+'), dur, dir, side, seed: seed++, trans: pendingT, group, ...extra });
    pendingT = null;
  };
  for (const raw of tokens) {
    let tk = raw.replace(/·/g, ' ').trim();
    const cm = tk.match(/card\s*(\d+)/i); if (cm) { card = Number(cm[1]); tk = tk.replace(cm[0], '').trim(); if (!tk) continue; }
    const parts = tk.split(/\s+/);
    for (const p of parts) {
      if (/^dir:/i.test(p)) { dir = Number(p.split(':')[1]) < 0 ? -1 : 1; continue; }
      if (/^side:/i.test(p)) { side = Number(p.split(':')[1]) < 0 ? -1 : 1; continue; }
      if (/^rest$/i.test(p)) { pushShot('B06', 2.5, { rest: true }); continue; }
      if (/^T\d\d$/i.test(p)) { pendingT = p.toUpperCase(); continue; }
      const bm = p.match(/^(P\d\d)$/i);
      if (bm) {
        const B = LIB.batches[bm[1].toUpperCase()]; if (!B) { warnings.push(`unknown batch ${p}`); continue; }
        if (card != null && B.fits !== 'all' && !B.fits.includes(card)) warnings.push(`${bm[1]} "${B.name}" is not listed for card ${card} (fits ${B.fits.join(', ')}) — kept, check the look`);
        group++;
        B.steps.forEach(([code, d], i) => pushShot(code, d, { batch: bm[1].toUpperCase(), step: i }));
        continue;
      }
      const sm = p.match(/^([ABM]\d\d(?:\+[ABM]\d\d)*)(?:[:@](\d+(?:\.\d+)?)s?)?$/i);
      if (sm) { pushShot(sm[1].toUpperCase(), sm[2] ? Number(sm[2]) : null); continue; }
      warnings.push(`ignored token "${p}"`);
    }
  }
  if (!shots.length) { warnings.push('no shots found — using the card first shot'); pushShot((STYLES?.cards?.find((c) => c.card === card) || {}).firstShot || 'A02+M03', null); }

  // ---- durations + rule 8 (length windows)
  for (const s of shots) {
    const { angle, moves, broll } = parseCode(s.code);
    const bw = broll.map((b) => (LIB.broll[b]?.layer ? null : LIB.broll[b]?.len)).filter(Boolean);
    const win = bw.length ? intersect(bw) : intersect([LIB.angles[angle]?.len, ...moves.map((m) => LIB.moves[m]?.len)]);
    if (s.dur == null) s.dur = +(((win[0] + win[1]) / 2).toFixed(2));
    if (!s.batch && (s.dur < win[0] * 0.7 || s.dur > win[1] * 1.5)) warnings.push(`shot ${s.code} ${s.dur}s is outside its ${win[0]}–${win[1]}s window (rule 8)`);
    s.dur = Math.max(0.3, s.dur);
  }
  // ---- rule 1: one main move (+ at most one small)
  for (const s of shots) {
    const { angle, moves, broll } = parseCode(s.code);
    const main = moves.filter((m) => m !== 'M21' && !SMALL_MOVES.has(m)), small = moves.filter((m) => SMALL_MOVES.has(m));
    let keep = moves;
    if (main.length > 1 && !(main.length === 2 && main.includes('M17'))) { warnings.push(`shot ${s.code}: ${main.length} main moves — kept ${main[0]} (rule 1)`); keep = [main[0], ...small.slice(0, 1)]; }
    else if (small.length > 1 && main.length) { warnings.push(`shot ${s.code}: more than one small extra — kept ${small[0]} (rule 1)`); keep = [main[0], small[0]]; }
    s.code = [angle, ...keep, ...broll].join('+');
  }
  // ---- rule 2 + 4: easing, cut on motion
  shots.forEach((s, i) => {
    const mv = moving(s), prev = shots[i - 1], next = shots[i + 1];
    s.easeIn = true; s.easeOut = true;
    const whip = parseCode(s.code).moves.includes('M18');
    if (whip) { s.easeIn = false; s.easeOut = false; }
    const cutIn = !s.trans || s.trans === 'T01' || s.trans === 'T15';
    if (mv && prev && moving(prev) && cutIn) s.easeIn = false;
    const nCut = next && (!next.trans || next.trans === 'T01' || next.trans === 'T15');
    if (mv && next && moving(next) && nCut) s.easeOut = false;
    if (i === 0) s.easeIn = !whip; if (i === shots.length - 1) s.easeOut = true;
  });
  // ---- rule 3: keep direction (reported when user flips mid-sequence without a chapter break)
  for (let i = 1; i < shots.length; i++) if (shots[i].dir !== shots[i - 1].dir && shots[i].group === shots[i - 1].group) warnings.push(`direction flips at shot ${i + 1} inside one sequence (rule 3)`);
  // ---- rule 6: rest the eye
  let run = 0;
  shots.forEach((s, i) => { run = moving(s) && !isInsert(s) ? run + 1 : 0; if (run === 5) warnings.push(`5 moving shots in a row ending at shot ${i + 1} — add "rest", an M21 shot or a B-roll insert (rule 6)`); });
  // ---- transitions: default between batches = the card's own transition
  shots.forEach((s, i) => { if (i && !s.trans) s.trans = (s.group !== shots[i - 1].group && card != null) ? (CARD_TRANSITION[card] || 'T02') : 'T01'; if (i) s.transDur = TRANS_DUR[s.trans] ?? 0; });
  const dur = shots.reduce((a, s) => a + s.dur, 0);
  return { card, shots, warnings, dur };
}

function moving(s) { return parseCode(s.code).moves.some(MOVING); }
function isInsert(s) { return /B0[1246]|B1[01]/.test(s.code); }
function intersect(ws) {
  const L = ws.filter(Boolean); if (!L.length) return [2, 5];
  let a = Math.max(...L.map((w) => w[0])), b = Math.min(...L.map((w) => w[1]));
  if (a > b) { a = Math.min(...L.map((w) => w[0])); b = Math.max(...L.map((w) => w[1])); }
  return [a, Math.min(b, 12)];
}

export function planTable(plan, LIB) {
  let t = 0; const rows = ['| # | t | code | what | dur | in | out | trans |', '|---|---|---|---|---|---|---|---|'];
  plan.shots.forEach((s, i) => {
    const { angle, moves, broll } = parseCode(s.code);
    const what = [LIB.angles[angle]?.name, ...moves.map((m) => LIB.moves[m]?.name), ...broll.map((b) => LIB.broll[b]?.name)].filter(Boolean).join(' + ');
    rows.push(`| ${i + 1} | ${t.toFixed(1)} | ${s.code} | ${what} | ${s.dur}s | ${s.easeIn ? 'ease' : 'moving'} | ${s.easeOut ? 'ease' : 'moving'} | ${s.trans || '—'} |`); t += s.dur;
  });
  return rows.join('\n');
}
