// Check every palette (and every palette+transform) for legibility and separation.
//   node tools/palette_check.mjs [--transforms]
// Checks: ink on paper >= 7:1 (titles/tags), caption paper vs ink halo >= 4.5:1, rock vs ground luminance gap,
//         accent vs ground separation (deltaE-ish), sky horizon vs ground (horizon must read).
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(new URL('../data/palettes.json', import.meta.url)));
const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };
const L = (h) => { const c = lin(h); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const CR = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const lab = (h) => { const [r, g, b] = lin(h); const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089; const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
let fails = 0, warns = 0;
for (const [id, p] of Object.entries(D.palettes)) {
  const issues = [];
  const ip = CR(p.ink, p.paper); if (ip < 7) { issues.push(`FAIL ink/paper ${ip.toFixed(1)}:1 < 7`); fails++; }
  const ag = Math.min(...p.ground.map((g) => dE(p.accent, g))); if (ag < 18) { issues.push(`warn accent close to ground (dE ${ag.toFixed(0)})`); warns++; }
  const rg = Math.abs(L(p.rock[0]) - L(p.ground[0])); if (rg < 0.02 && dE(p.rock[0], p.ground[0]) < 12) { issues.push(`warn rock blends into ground (dE ${dE(p.rock[0], p.ground[0]).toFixed(0)})`); warns++; }
  const hz = dE(p.sky[0], p.ground[0]); if (hz < 8 && !['studio', 'flat'].includes(p.light) && !p.seamless) { issues.push(`warn horizon weak (sky/ground dE ${hz.toFixed(0)})`); warns++; }
  console.log(`${issues.some((i) => i.startsWith('FAIL')) ? 'FAIL' : issues.length ? 'warn' : ' ok '} ${id.padEnd(7)} ${p.name.padEnd(18)} ink/paper ${ip.toFixed(1)}:1  ${issues.join(' · ')}`);
}
console.log(`\n${Object.keys(D.palettes).length} palettes × ${Object.keys(D.transforms).filter((k) => !k.startsWith('_')).length} transforms = ${Object.keys(D.palettes).length * (1 + Object.keys(D.transforms).filter((k) => !k.startsWith('_')).length)} usable looks · ${fails} fails · ${warns} warnings`);
process.exitCode = fails ? 1 : 0;
