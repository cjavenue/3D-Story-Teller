// Plan + lint a shot list without opening a browser.
//   node tools/shotlist.mjs "Card 7 · P01 → P09 → P10"
//   node tools/shotlist.mjs "A09+M02+B12:3 → T02 → A04+M12 → B14@2" --card 4 --json out/shots.json
import fs from 'node:fs';
import { planShots, planTable } from '../kit/plan.js';
import { args } from './browser.mjs';
const a = args();
const rd = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const LIB = rd('camera_library.json'), STY = rd('styles.json');
const input = a._.join(' ') || 'Card 7 · P01 → P09 → P10';
const plan = planShots(input, LIB, STY, { card: a.card != null ? Number(a.card) : undefined });
const st = STY.cards.find((c) => c.card === plan.card);
console.log(`\n${st ? `Card ${st.card} · ${st.name} — ${st.look}` : 'No card set'}\n${plan.shots.length} shots · ${plan.dur.toFixed(1)} s\n`);
console.log(planTable(plan, LIB));
console.log(plan.warnings.length ? `\nWarnings:\n  - ${plan.warnings.join('\n  - ')}` : '\nAll mixing rules pass.');
if (a.json) { fs.writeFileSync(a.json, JSON.stringify(plan, null, 2)); console.log('\nwrote', a.json); }
process.exitCode = plan.warnings.some((w) => /rule 1|ignored|unknown/.test(w)) ? 1 : 0;
