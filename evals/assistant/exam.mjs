// Scores saved answers and compares two ways on the same sentences. No key, no net, no money: run it as often as you like. The bar is in docs/decisions/120.
// node evals/assistant/exam.mjs [--than today] [--ways haiku-low,...] [--job understand] [--files first,strict] [--show] [--by] [--set release]
//   A way may be a chain, "haiku-low~unsure~twice>today": the first answers, and the second is asked where one of its checks (doubts.mjs) finds a reason. Tokens and waits of both are counted.
//   "saved" is today's setting too: the answers in recorded/ that every branch is checked with. They cost nothing, cover every sentence, and have no waits. A few were asked again after a mend, so they flatter today a little.
//   --files is not needed for a chain over several files: everything that is saved is read.
import fs from 'node:fs';
import { jobs } from '../../packages/assistant/src/jobs.ts';
import { body } from '../../packages/assistant/src/relay.ts';
import { must, reading, sentences, wrongSums } from './cases.mjs';
import { question, said } from './ask.mjs';
import { doubts, TIMES } from './doubts.mjs';
import { judge } from './judge.mjs';
import { key } from './live.mjs';
import { at, jsonl, world } from './phone.mjs';
import { score } from './score.mjs';

// ---- How sure

/** A share with its 95% interval (Wilson). */
export function wilson(k, n) { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(m - s) / d, (m + s) / d]; }
/** Numbers that look drawn by lot and are the same every time. */
const lot = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The mean of the differences, one for each sentence, and its 95% interval: the sentences are drawn again, not the answers. */
export function between(d, times = 10_000) {
  if (!d.length) return [0, -1, 1]; const next = lot(7), mean = (f) => { let s = 0; for (let i = 0; i < d.length; i++) s += f(i); return s / d.length; }, all = Array.from({ length: times }, () => mean(() => d[Math.floor(next() * d.length)])).sort((a, b) => a - b);
  return [mean((i) => d[i]), all[Math.floor(times * 0.025)], all[Math.floor(times * 0.975)]];
}
/** Two-sided sign test: how often a split at least as uneven comes by chance. */
export function sign(up, down) { const n = up + down; if (!n) return 1; let c = 1, s = 0; const k = Math.min(up, down); for (let i = 0; i <= k; i++) { s += c; c = c * (n - i) / (i + 1); } return Math.min(1, 2 * s / 2 ** n); }
export const at95 = (v) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * 0.95))] : 0; };
export const middle = (v) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// ---- What was saved

export function load(names) {
  const by = new Map(); for (const dir of ['trials/', 'recorded/']) for (const f of fs.existsSync(at(dir)) ? fs.readdirSync(at(dir)).sort() : []) {
    const m = /^ways-([a-z0-9-]+)\.jsonl$/.exec(f); if (!m || (names.length && !names.includes(m[1])) || (dir === 'recorded/' && fs.existsSync(at(`trials/${f}`)))) continue;
    for (const l of fs.readFileSync(at(dir + f), 'utf8').trim().split('\n')) { const r = JSON.parse(l), k = `${r.way} ${r.q}`; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  }
  return by;
}
const shelf = { understand: 'understand', weigh: 'spoken', recall: 'spoken' }, kept = {};
/** What is saved in recorded/ for exactly this request. */
function saved(job, input) { const f = shelf[job]; kept[f] ??= new Map(jsonl(`recorded/${f}.jsonl`).map((r) => [r.key, r])); const r = kept[f].get(key(body(job, input))); return r ? [{ job, ...(r.out === null ? { no: 'refused' } : { out: r.out }), tokens: [0, 0, 0, 0, 0], ms: Number.NaN }] : undefined; }
const LATE = (r) => r.ms > jobs[r.job].timeoutMs;
/** What one way answers to one question in one round, with what it took. A chain is put together here from the answers of its parts. */
export function answerOf(by, way, q, round, told) {
  const [head, ...rest] = way.split('>'), [first, ...checks] = head.split('~'), rows = first === 'saved' ? saved(told.job, told.input) : by.get(`${first} ${q}`), r = rows?.[round]; if (!r) return null;
  // Asked more than once at the same time: all are paid for, and the slowest is waited for.
  const times = Math.max(1, ...checks.map((k) => TIMES[k] ?? 1)); if (rows.length < times) return null; const more = Array.from({ length: times - 1 }, (_, i) => rows[(round + 1 + i) % rows.length]), all = [r, ...more];
  const mine = { out: r.out, no: all.find((x) => x.no)?.no ?? (all.some(LATE) ? 'late' : undefined), tokens: { [first]: [0, 1, 2, 3, 4].map((i) => all.reduce((n, x) => n + (x.tokens[i] ?? 0), 0)) }, ms: Math.max(...all.map((x) => x.ms)), asked: [first] }; if (!rest.length) return mine;
  const why = mine.no ? mine.no : doubts(r, more, told, checks); if (!why) return mine;
  const next = answerOf(by, rest.join('>'), q, round % (by.get(`${rest[0]} ${q}`)?.length || 1), told); if (!next) return null;
  return { ...next, tokens: { ...mine.tokens, ...next.tokens }, ms: mine.ms + next.ms, asked: [first, ...next.asked], why };
}
const lang = (c) => (c.lang === 'en' || !c.lang ? 'English' : c.lang === 'hi-Latn' || c.lang === 'hi' ? 'Hindi in Latin letters' : 'all others');
/** One case, one way, one round. Null when something it needs was never asked. */
async function sit(by, way, job, c, round) {
  let gone = false; const used = [], send = async (j, input) => { if (j !== job) return { ok: false, why: 'broken' }; const a = answerOf(by, way, question(j, input), round, { c, input, job: j }); if (!a) { gone = true; return { ok: false, why: 'broken' }; } used.push(a); return a.no ? { ok: false, why: a.no === 'garbled' ? 'broken' : a.no } : { ok: true, out: a.out }; };
  if (job === 'understand') { const o = await reading(c, send); if (gone || !used.length) return null; const s = score(c, o, c.world ?? world); return { ok: s.ok, bad: s.bad, used, strict: Boolean(must(c)), sums: wrongSums(c, o), o }; }
  const { o, raw, bad, off } = await judge(job, c, send); if (gone || !used.length) return null; return { ok: !bad.length && !off.length, bad: [...bad, ...off.map((x) => `voice: ${x}`)], used, strict: false, sums: [], o, raw };
}
export async function sitting(by, way, job, alone = '') {
  const cases = job === 'understand' ? sentences(alone) : said(job, alone), out = new Map();
  for (const c of cases) { const rounds = []; for (let i = 0; i < 20; i++) { const s = await sit(by, way, job, c, i); if (!s) break; rounds.push(s); } if (rounds.length) out.set(`${c.set} ${c.id}`, { c, rounds }); }
  return out;
}

// ---- The page

const pc = (x) => `${(100 * x).toFixed(1)}%`, pts = (x) => `${x > 0 ? '+' : ''}${(100 * x).toFixed(1)}`;
export function sheet(s) {
  const all = [...s.values()], rounds = all.flatMap((x) => x.rounds.map((r) => ({ ...r, c: x.c }))), strict = rounds.filter((r) => r.strict), used = rounds.flatMap((r) => r.used), right = rounds.filter((r) => r.ok).length, ways = [...new Set(used.flatMap((u) => u.asked))];
  return { cases: all.length, answers: rounds.length, right, share: right / rounds.length, range: wilson(right, rounds.length), strict: [strict.filter((r) => !r.ok).length, strict.length], sums: rounds.flatMap((r) => r.sums), none: used.filter((u) => u.no).length, why: Object.fromEntries([...Map.groupBy(used.filter((u) => u.no), (u) => u.no)].map(([k, v]) => [k, v.length])), mid: middle(used.map((u) => u.ms)), slow: at95(used.map((u) => u.ms)),
    tokens: Object.fromEntries(ways.map((w) => { const t = used.filter((u) => u.tokens[w]).map((u) => u.tokens[w]); return [w, { share: t.length / used.length, mean: [0, 1, 2, 3, 4].map((i) => Math.round(t.reduce((n, x) => n + x[i], 0) / t.length)) }]; })) };
}
/** `b` less `a`, on the sentences that both were asked. */
export function pair(a, b) {
  const rate = (x) => x.rounds.filter((r) => r.ok).length / x.rounds.length, both = [...b].filter(([k]) => a.has(k)).map(([k, x]) => ({ c: x.c, d: rate(x) - rate(a.get(k)) })), of = (v) => ({ n: v.length, better: v.filter((x) => x.d > 0).length, worse: v.filter((x) => x.d < 0).length, diff: between(v.map((x) => x.d)) });
  return { all: of(both), langs: Object.fromEntries([...Map.groupBy(both, (x) => lang(x.c))].map(([k, v]) => [k, of(v)])) };
}
/** The bar of decision 120, without the readers and the unseen set. */
export function bar(job, a, b, p) {
  const no = []; if (job === 'understand' && b.strict[0]) no.push(`${b.strict[0]} missed on a strict row`); if (b.sums.length) no.push(`${b.sums.length} wrong sums`); if (p.all.diff[1] < -0.015) no.push('may be worse by more than 1.5 points');
  for (const [k, x] of Object.entries(p.langs)) if (x.worse > x.better && sign(x.better, x.worse) < 0.05) no.push(`worse in ${k}`); if (a.slow && b.slow > a.slow) no.push('the 95th wait is longer'); if (b.none / b.answers > a.none / a.answers + 0.005) no.push('more answers that do not come');
  return no;
}

if (process.argv[1]?.endsWith('exam.mjs')) {
  const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), by = load(opt('files', '').split(',').filter(Boolean)), names = [...new Set([...by.values()].flat().map((r) => `${r.way} ${r.job}`))], than = opt('than', 'today');
  if (!names.length) { console.log('Nothing is saved to score.'); process.exit(0); }
  for (const job of opt('job', 'understand,weigh,recall').split(',')) {
    const ways = opt('ways', '') ? opt('ways').split(',') : names.filter((n) => n.endsWith(` ${job}`)).map((n) => n.split(' ')[0]).filter((w) => w !== than), base = await sitting(by, than, job, opt('set', '')), a = base.size ? sheet(base) : null;
    for (const way of [...(a ? [than] : []), ...ways.filter((w) => w !== than)]) {
      const s = way === than ? base : await sitting(by, way, job, opt('set', '')); if (!s.size) continue; const x = way === than ? a : sheet(s);
      console.log(`\n${job}, ${way}: ${x.right} of ${x.answers} right, ${pc(x.share)} (${pc(x.range[0])} to ${pc(x.range[1])}), ${x.cases} sentences${job === 'understand' ? `; strict rows missed ${x.strict[0]} of ${x.strict[1]}; wrong sums ${x.sums.length}` : ''}; no answer ${x.none} ${x.none ? JSON.stringify(x.why) : ''}\n  waits: middle ${x.mid} ms, 95th ${x.slow} ms`);
      for (const [w, t] of Object.entries(x.tokens)) console.log(`  ${w}: asked for ${pc(t.share)}; tokens ${t.mean[0]} in, ${t.mean[1]} written, ${t.mean[2]} from the cache, ${t.mean[3]} out, ${t.mean[4]} of them thought`);
      if (way !== than && a) { const p = pair(base, s), say = (v) => `${pts(v.diff[0])} points (${pts(v.diff[1])} to ${pts(v.diff[2])}), better on ${v.better}, worse on ${v.worse} of ${v.n}, by chance ${sign(v.better, v.worse).toFixed(3)}`; console.log(`  against ${than}: ${say(p.all)}`); for (const [k, v] of Object.entries(p.langs)) console.log(`    ${k}: ${say(v)}`); const no = bar(job, a, x, p); console.log(`  the bar: ${no.length ? `NOT met: ${no.join('; ')}` : 'met, before the readers and the unseen set'}`); }
      if (args.includes('--by')) { const g = Map.groupBy([...s.values()], (y) => y.c.lang ?? 'en'); console.log(`  ${[...g].map(([k, v]) => `${k} ${v.reduce((n, y) => n + y.rounds.filter((r) => r.ok).length, 0)}/${v.reduce((n, y) => n + y.rounds.length, 0)}`).join(', ')}`); }
      if (args.includes('--show')) { for (const { c, rounds } of s.values()) { const off = rounds.filter((r) => !r.ok); if (off.length) console.log(`  ${job === 'understand' && must(c) ? 'STRICT ' : ''}${c.id} [${c.lang ?? ''}] ${off.length}/${rounds.length} ${JSON.stringify(c.text ?? c.said)}: ${off[0].bad.join('; ')}`); } for (const y of x.sums) console.log(`  WRONG SUM ${y}`); }
    }
  }
}
