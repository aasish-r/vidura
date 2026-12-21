// The arithmetic behind "right 19 of the last 20". node spikes/r4/trust.mjs
const lf = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
export const atLeast = (k, n, p) => { let t = 0; for (let i = k; i <= n; i++) t += Math.exp(lf(n) - lf(i) - lf(n - i) + i * Math.log(p) + (n - i) * Math.log(1 - p)); return t; };
export const lower = (k, n, a = .05) => { let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; atLeast(k, n, m) < a ? lo = m : hi = m; } return lo; };
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// Chance that a window of n reaches k right at some point within `total` questions, looking after every answer.
export const ever = (p, total, k = 19, n = 20, runs = 20000) => { let hit = 0; for (let r = 0; r < runs; r++) { const w = []; let s = 0; for (let i = 0; i < total; i++) { const x = rnd() < p ? 1 : 0; w.push(x); s += x; if (w.length > n) s -= w[w.length - 1 - n]; if (w.length >= n && s >= k) { hit++; break; } } } return hit / runs; };
if (import.meta.url === 'file://' + process.argv[1]) {
  const pc = x => (x * 100).toFixed(1) + '%';
  console.log('19 of 20: true rate is above', pc(lower(19, 20)), 'with 95% confidence; 20 of 20:', pc(lower(20, 20)), '; 38 of 40:', pc(lower(38, 40)));
  console.log('\ntrue rate | one look at 20 | looking after every answer, 40 asked | 100 asked');
  for (const p of [.7, .8, .85, .9, .95]) console.log(`  ${p}     ${pc(atLeast(19, 20, p)).padStart(7)} ${pc(ever(p, 40)).padStart(16)} ${pc(ever(p, 100)).padStart(22)}`);
  console.log('\nSame, but only one look every 20 answers, on that block alone');
  for (const p of [.7, .8, .85, .9, .95]) { const a = atLeast(19, 20, p); console.log(`  ${p}     40 asked ${pc(1 - (1 - a) ** 2)}   100 asked ${pc(1 - (1 - a) ** 5)}`); }
  console.log('\nAfter permission: her taste changes and guesses fall to 30% right. Chance the change is still unseen');
  for (const n of [1, 2, 3, 5, 10]) console.log(`  after ${n} checks (${n * 20} questions at one in twenty): ${pc(.3 ** n)}`);
  console.log('\nMonths to 20 answers: ' + [['renewals, 2 a month', 2], ['what is this payment, 12 a month', 12], ['where should this go, 25 a month', 25]].map(([n, r]) => `${n}: ${(20 / r).toFixed(1)}`).join('; '));
}
