// Puts the same questions to several ways in the same minutes and saves what comes back: the answer, its tokens, its wait. It judges nothing: exam.mjs does, from the file, for nothing.
// node evals/assistant/ask.mjs live --yes-spend --max-tokens 40000 --as first --ways today,haiku-low [--jobs understand,weigh,recall] [--set all|must|used4|...] [--rounds 1] [--take 60] [--only n05,n14]
//   --max-tokens  the cap: tokens in, written and out, and a hundredth of those from the cache. No way here costs more for one than HUNDREDTH says, so the cap in money inside is never looser.
//   --set     `care`: the sentences of evals/care that a model is asked about
//             `heard`: the spoken sentences of evals/heard, and the same ones typed
//             `release`, `used5`, `used6` and `used7` are asked alone and never belong to `all`
//   --as      the name of the file: recorded/ways-<name>.jsonl. The workflow keeps that folder.
//   --take    of the sentences that are not strict ones, only so many, spread over the languages. The same ones every time.
//   --new     leave out what a way was asked already and trials/ holds
//   --sixty   the sixty used sentences of cloudflare.json, twenty strict ones among them
//   --pause   one question at a time, with so many seconds between them: for a maker's cache
//   --rounds  every question so many times to every way
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { reply } from '../../packages/assistant/src/relay.ts';
import { jobs } from '../../packages/assistant/src/jobs.ts';
import { must, reading, sentences } from './cases.mjs';
import { writings } from '../heard/said.mjs';
import { speak } from './judge.mjs';
import { budget, mode } from './live.mjs';
import { askMaker, MAKERS } from './makers.mjs';
import { at, json, jsonl, kept, phone } from './phone.mjs';
import { Mask } from '../../packages/assistant/src/mask.ts'; import { understand } from '../../packages/assistant/src/turn.ts';
import { heaviest, priceOf, request, WAYS, weight, widened } from './ways.mjs';

/** The dearest token of any way: a million of them for ten, so a hundred thousand for one. */
export const HUNDREDTH = 100_000;
export const mark = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
/** Which question this is, whoever is asked. */
export const question = (job, input) => mark([job, input]);
/** Which instructions and settings answered, however long they are kept in the cache. */
export const formOf = (way, { job, input }) => { const { messages: _, system, ...b } = request(way, job, input); return mark({ ...b, system: system[0].text }); };
const order = (id) => mark(['order', id]);
/** Strict ones always, and `take` of the rest, one language after the other. */
export function spread(all, take) {
  if (!take) return all; const by = [...Map.groupBy(all.filter((c) => !must(c)).sort((a, b) => (order(a.id) < order(b.id) ? -1 : 1)), (c) => c.lang).values()], some = [];
  for (let i = 0; some.length < take && by.some((l) => l[i]); i++) for (const l of by) if (l[i] && some.length < take) some.push(l[i]);
  return all.filter((c) => must(c) || some.includes(c));
}
const ALONE = /^(?:release|used(?:[5-9]|1[0-2]))$/;
/** The kind of a choice is asked of the same questions as the choice. */
const asked = (job) => (job === 'sort' || job === 'careful' ? 'weigh' : job);
export const said = (of, alone = '', job = asked(of)) => alone && alone !== 'all' ? kept(alone, `${job}.jsonl`).map((c) => ({ ...c, set: alone })) : [...jsonl(`${job}.jsonl`).map((c) => ({ ...c, set: 'first' })), ...['used', 'used3', 'used4'].flatMap((s) => kept(s, `${job}.jsonl`).map((c) => ({ ...c, set: s })))];
/** Every request that these cases lead to, found by running the phone's own code with nobody at the other end. */
export async function questions(names, { set = 'all', take = 0, only = [] } = {}) {
  // What is said sideways about danger, as evals/care/score.mjs asks it.
  if (set === 'care') { const p = []; for (const f of ['doubt', 'third']) for (const c of jsonl(`../care/${f}.jsonl`)) { const h = phone(async (job, input) => { if (job === 'understand') p.push({ job, id: c.id, input, q: question(job, input) }); return { ok: false, why: 'offline' }; }); await understand(c.text, h, new Mask(h.me), []); } return p; }
  // Spoken sentences, and the same ones typed. evals/heard/run.mjs scores them.
  if (set === 'heard') { const p = []; for (const w of writings.filter((x) => !only.length || only.includes(x.c.id))) await reading({ id: w.key, text: w.text, expect: {} }, async (job, input) => { if (job === 'understand') p.push({ job, id: w.key, input, q: question(job, input) }); return { ok: false, why: 'offline' }; }); return p; }
  const want = [], alone = ALONE.test(set) ? set : ''; for (const job of names) {
    const all = job === 'understand' ? spread(sentences(alone).filter((c) => set === 'all' || c.set === set || (set === 'must' && must(c))), take) : said(job, alone).filter((c) => set === 'all' || c.set === set).sort((a, b) => (order(a.id) < order(b.id) ? -1 : 1)).slice(0, take || undefined);
    for (const c of all.filter((x) => !only.length || only.includes(x.id))) { const send = async (j, input) => { if (j === job) want.push({ job, id: c.id, input, q: question(job, input) }); return { ok: false, why: 'offline' }; }; await (job === 'understand' ? reading(c, send) : speak(asked(job), c, send)); }
  }
  return want;
}

if (process.argv[1]?.endsWith('ask.mjs')) {
  const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d); if (args.includes('--max-tokens')) args.push('--max-dollars', String(+opt('max-tokens', '0') / HUNDREDTH)); if (!mode(args)) { console.error('This one only asks. exam.mjs scores.'); process.exit(2); }
  const ways = opt('ways', 'today').split(','), names = opt('jobs', 'understand').split(','), rounds = +opt('rounds', '1'), as = opt('as', '');
  if (!/^[a-z0-9-]+$/.test(as) || ways.some((w) => !WAYS[w] || WAYS[w].maker === 'cloudflare') || names.some((j) => !jobs[j])) { console.error('--as needs a name in small letters, --ways and --jobs names that exist.'); process.exit(2); }
  const want = await questions(names, { set: opt('set', 'all'), take: +opt('take', '0'), only: args.includes('--sixty') ? json('cloudflare.json').questions.map((x) => x.id) : opt('only', '').split(',').filter(Boolean) }), rows = [], till = budget(+opt('max-dollars', '0.3'));
  // Another maker has a small purse of its own inside the cap of the run.
  const others = budget(Math.min(+opt('max-dollars', '0.3'), 1)); let stopped = 0, failed = 0, busy = 0;
  const client = new (await import('@anthropic-ai/sdk')).default({ maxRetries: 0, logLevel: 'off' });
  async function one({ way, job, id, input, q, round }) {
    const w = WAYS[way], b = request(way, job, input), price = priceOf(way, b), purse = [till, ...(w.maker === 'claude' ? [] : [others])], tokens = [0, 0, 0, 0, 0]; let ms = 0, r = null, tries = 0;
    for (; tries < 2 && (!r || r.no === 'garbled' || r.no === 'busy'); tries++) {                                  // a second try for an answer that cannot be read, as on the phone
      const hold = heaviest(price, b); while (busy && !purse.every((p) => p.has(hold))) await new Promise((f) => setTimeout(f, 100));      // what others hold back mostly comes back
      if (!purse.every((p) => p.has(hold))) { stopped++; if (!r) return; break; } for (const p of purse) p.add(hold); busy++;
      const t = performance.now(); try {
        if (w.maker === 'claude') { const m = await client.messages.create(b, { timeout: 60_000 }), u = m.usage; r = { ...reply(m, w.ships ?? (w.form ? 'short' : 'whole')), tokens: [u.input_tokens, u.cache_creation_input_tokens ?? 0, u.cache_read_input_tokens ?? 0, u.output_tokens, u.output_tokens_details?.thinking_tokens ?? 0] }; }
        else r = await askMaker(w, b, AbortSignal.timeout(60_000));
        for (const p of purse) p.add(weight(price, r.tokens) - hold); r.tokens.forEach((n, i) => { tokens[i] += n; });
      } catch (e) { r = { no: 'busy' }; failed++; if (/answered 4\d\d/.test(e.message)) for (const p of purse) p.add(-hold);      // turned away at the door: nothing was read
        if (failed < 4) console.log(`  ${way}: ${e.constructor.name} ${e.status ?? ''} ${String(e.error?.error?.message ?? (w.maker === 'claude' ? '' : e.message)).slice(0, 160)}`); }
      busy--; ms += performance.now() - t;
    }
    rows.push({ way, job, id, q, form: formOf(way, { job, input }), round, ...('out' in r ? { out: w.form ? widened(r.out) : r.out } : { no: r.no }), tokens, ms: Math.round(ms), tries });
  }
  // The first question of each way goes alone, so that its instructions are in the cache for the rest. Then the ways take turns, so that they share the same minutes.
  const had = new Set(args.includes('--new') && fs.existsSync(at('trials/')) ? fs.readdirSync(at('trials/')).filter((f) => f.startsWith('ways-')).flatMap((f) => jsonl(`trials/${f}`).map((r) => `${r.way} ${r.q} ${r.form}`)) : []);
  const queue = Array.from({ length: rounds }, (_, round) => want.flatMap((x) => ways.filter((way) => !had.has(`${way} ${x.q} ${formOf(way, x)}`)).map((way) => ({ ...x, way, round })))).flat(), first = [];
  for (const way of ways) for (const job of names) { const i = queue.findIndex((x) => x.way === way && x.job === job); if (i >= 0) first.push(...queue.splice(i, 1)); }
  await Promise.all(ways.map(async (w) => { for (const x of first.filter((f) => f.way === w)) await one(x); }));
  const pause = +opt('pause', '0'); await Promise.all(Array.from({ length: pause ? 1 : 12 }, async () => { while (queue.length) { if (pause) await new Promise((f) => setTimeout(f, pause * 1000)); await one(queue.shift()); } }));
  fs.mkdirSync(at('recorded/'), { recursive: true }); fs.writeFileSync(at(`recorded/ways-${as}.jsonl`), `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`);
  for (const [k, v] of Map.groupBy(rows, (r) => `${r.way} ${r.job}`)) { const mean = (i) => Math.round(v.reduce((n, r) => n + r.tokens[i], 0) / v.length), ms = v.map((r) => r.ms).sort((a, b) => a - b); console.log(`${k}: ${v.length} answers, ${v.filter((r) => r.no).length} without one; tokens ${mean(0)} in, ${mean(1)} written, ${mean(2)} from the cache, ${mean(3)} out, ${mean(4)} of them thought; middle ${ms[v.length >> 1]} ms, 95th ${ms[Math.floor(v.length * 0.95)]} ms`); }
  if (stopped) console.log(`The cap is reached: ${stopped} were not asked.`);
  if (failed) console.log(`${failed} calls failed.`);
  process.exit(rows.length ? 0 : 1);
}
export { MAKERS };
