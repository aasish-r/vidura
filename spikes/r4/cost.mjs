// What a person costs per day, by use and by model. Prices read from platform.claude.com on 21 December 2026.
// Token counts are estimates: characters / 2.5, the ratio Anthropic gives for these models. Run count_tokens to replace them.
import fs from 'node:fs';
const P = { // dollars per million tokens: input, 5-minute cache write, cache read, output
  haiku: [0.10, 0.125, 0.01, 0.50], sonnet: [2, 2.5, 0.10, 10], opus: [4, 5, 0.20, 20] };
const size = f => fs.readFileSync(new URL('../../evals/assistant/' + f, import.meta.url), 'utf8').length;
const tok = c => Math.round(c / 2.5);
const shared = n => tok(size(`prompts/${n}.md`) + size(`schemas/${n}.json`)) + 100; // 100: the format note the API adds, a guess
export const JOB = { // shared prompt, this person's part, output (thinking included, it is billed as output)
  understand: { shared: shared('understand'), own: 200, out: 170 },
  weigh: { shared: shared('weigh'), own: 800, out: 550 },
  recall: { shared: shared('recall'), own: 900, out: 450 },
  read_paper: { shared: 1500, own: 900, out: 150 },  // one mail or receipt
  day_line: { shared: 1200, own: 500, out: 80 } };
export const cost = (m, j, hit = 0, cache = false) => { const [i, w, r, o] = P[m], k = JOB[j];
  return ((cache ? k.shared * (hit * r + (1 - hit) * w) : k.shared * i) + k.own * i + k.out * o) / 1e6; };
const USE = { // sentences a day; share the phone answers itself; then calls that need words, papers read in the background
  light: { say: 6, local: .15, weigh: .5, recall: .5, paper: 4, day: 1 },
  normal: { say: 20, local: .15, weigh: 1.5, recall: 1.5, paper: 8, day: 1 },
  heavy: { say: 60, local: .15, weigh: 5, recall: 5, paper: 20, day: 1 } };
const MIX = { 'A: Haiku reads, Sonnet speaks (recommended)': ['haiku', 'sonnet'], 'B: Haiku for everything': ['haiku', 'haiku'], 'C: Sonnet for everything': ['sonnet', 'sonnet'], 'D: Haiku reads, Opus speaks': ['haiku', 'opus'] };
export function day(u, [rd, sp], hit, cache) { const x = USE[u];
  return x.say * (1 - x.local) * cost(rd, 'understand', hit, cache) + x.weigh * cost(sp, 'weigh', hit, cache) + x.recall * cost(sp, 'recall', hit, cache) + x.paper * cost(rd, 'read_paper', hit, cache) + x.day * cost(rd, 'day_line', hit, cache); }
if (import.meta.url === 'file://' + process.argv[1]) {
  const c = x => (x * 100).toFixed(2).padStart(7);
  console.log('Tokens per call:', JSON.stringify(JOB));
  console.log('\nCents per call, no cache | cache always hit'); for (const [m, j] of [['haiku', 'understand'], ['sonnet', 'understand'], ['sonnet', 'weigh'], ['opus', 'weigh'], ['sonnet', 'recall'], ['haiku', 'read_paper']]) console.log(`  ${(m + ' ' + j).padEnd(20)}${(cost(m, j) * 100).toFixed(3).padStart(8)} |${(cost(m, j, 1, true) * 100).toFixed(3).padStart(8)}`);
  console.log('\nCents per person per day: light, normal, heavy | dollars per 30 days, normal');
  for (const [n, mix] of Object.entries(MIX)) for (const [lab, h, ca] of [['no cache', 0, false], ['cache, all hits', 1, true]]) { const d = Object.keys(USE).map(u => day(u, mix, h, ca)); console.log(`  ${n.padEnd(46)}${lab.padEnd(16)}${d.map(c).join('')} | ${(d[1] * 30).toFixed(2)}`); }
  console.log('\nWhen caching pays: hit rate h must satisfy h*read + (1-h)*write < input');
  for (const m of ['haiku', 'sonnet', 'opus']) { const [i, w, r] = P[m], h = (w - i) / (w - r); console.log(`  ${m}: above ${(h * 100).toFixed(0)}% hits, which random arrivals reach at ${(-Math.log(1 - h) * 12).toFixed(1)} calls an hour of that job`); }
  const loop = n => { let t = 0; for (let k = 0; k < n; k++) t += (2500 + 800 + k * 500) * 2 + 200 * 10; return t / 1e6; };
  console.log('\nAn agent loop on Sonnet, 2,500 tokens of tools and prompt, 500 more per round, no cache: cents');
  for (const n of [2, 3, 4, 5]) console.log(`  ${n} rounds: ${(loop(n) * 100).toFixed(2)}`);
  console.log(`\nWorst case at the daily limit (150 readings, 25 worded answers, 60 papers): $${(150 * cost('haiku', 'understand') + 25 * cost('sonnet', 'weigh') + 60 * cost('haiku', 'read_paper')).toFixed(2)} a day`);
}
