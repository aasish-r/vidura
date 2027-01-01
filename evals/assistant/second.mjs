// Asks everything that a choice asks of a model, in the order in which the phone does: the line, the second look at it, and the new try where one is needed. What comes back is saved by its question, so choices.mjs shows the same afterwards for nothing.
// node evals/assistant/second.mjs live --yes-spend --max-tokens 60000 --as nine [--set used10] [--take 15] [--only ey01] [--from o10: answers that are saved already] [--model claude-opus-5-5]
import fs from 'node:fs';
import { jobs } from '../../packages/assistant/src/jobs.ts';
import { reply } from '../../packages/assistant/src/relay.ts';
import { formOf, HUNDREDTH, mark, question, said } from './ask.mjs';
import { speak } from './judge.mjs';
import { budget, mode } from './live.mjs';
import { at, jsonl } from './phone.mjs';
import { priceOf, request, weight } from './ways.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d); args.push('--max-dollars', String(+opt('max-tokens', '0') / HUNDREDTH));
if (!mode(args)) { console.error('This one only asks. choices.mjs shows what is saved.'); process.exit(2); }
const as = opt('as', ''), only = opt('only', '').split(',').filter(Boolean), other = opt('model', ''), purse = budget(+opt('max-dollars', '0')); if (!/^[a-z0-9-]+$/.test(as) || (other && other !== 'claude-opus-5-5')) process.exit(2);
const saved = new Map(); for (const f of opt('from', '').split(',').filter(Boolean)) for (const r of jsonl(`recorded/ways-${f}.jsonl`)) if (r.out && (r.job !== 'look' || r.flow)) saved.set(`${r.q} ${r.form}`, r.out);
const client = new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1, logLevel: 'off' }), rows = [], spent = {}; let stopped = 0, busy = 0;
/** What one choice may cost at the most: the kind, two lines and a look. A careful one costs less. It is put aside before the choice begins, so a call never waits for the purse, and the seconds that are counted are those a phone would wait. */
const WHOLE = 2 * jobs.weigh.units + jobs.look.units + jobs.sort.units;
async function send(id, job, input) {
  const q = question(job, input), form = formOf('today', { job, input }); if (saved.has(`${q} ${form}`)) return { ok: true, out: saved.get(`${q} ${form}`) };
  const b = { ...request('today', job, input), ...(other ? { model: other } : {}) }, price = priceOf('today', request('today', job, input));
  const t = performance.now();
  try {
    const m = await client.messages.create(b, { timeout: jobs[job].timeoutMs }), u = m.usage, tokens = [u.input_tokens, u.cache_creation_input_tokens ?? 0, u.cache_read_input_tokens ?? 0, u.output_tokens, u.output_tokens_details?.thinking_tokens ?? 0], r = reply(m); spent[id] = (spent[id] ?? 0) + weight(price, tokens);
    rows.push({ way: 'today', job, id, q, form, flow: true, round: 0, ...r, tokens, ms: Math.round(performance.now() - t), tries: 1 }); return 'out' in r ? { ok: true, out: r.out } : { ok: false, why: 'garbled' };
  } catch (e) { rows.push({ way: 'today', job, id, q, form, flow: true, round: 0, no: 'busy', tokens: [0, 0, 0, 0, 0], ms: Math.round(performance.now() - t), tries: 1 }); console.log(`  ${job}: ${e.constructor.name} ${e.status ?? ''}`); return { ok: false, why: 'late' }; }
}
const cases = said('weigh', opt('set', 'all')).filter((c) => !only.length || only.includes(c.id)).sort((a, b) => (mark(['order', a.id]) < mark(['order', b.id]) ? -1 : 1)).slice(0, +opt('take', '0') || undefined), waits = [];
const go = async (c) => {
  while (busy && !purse.has(WHOLE)) await new Promise((f) => setTimeout(f, 100)); if (!purse.has(WHOLE)) { stopped++; return; } purse.add(WHOLE); busy++;
  const t = performance.now(), o = await speak('weigh', c, (j, i) => send(c.id, j, i)); waits.push(performance.now() - t); purse.add((spent[c.id] ?? 0) - WHOLE); busy--; if (o.why) console.log(`  ${c.id}: ${o.why}`);
}, n = cases.length;
if (n) await go(cases.shift()); await Promise.all(Array.from({ length: 6 }, async () => { while (cases.length) await go(cases.shift()); }));
fs.mkdirSync(at('recorded/'), { recursive: true }); fs.writeFileSync(at(`recorded/ways-${as}.jsonl`), `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`); waits.sort((a, b) => a - b);
console.log(`${n} choices, ${rows.length} calls: ${rows.filter((r) => r.job === 'weigh').length} lines, ${rows.filter((r) => r.job === 'look').length} looks, ${rows.filter((r) => r.out?.ok === false).length} of them found something; the whole of it: middle ${Math.round(waits[waits.length >> 1])} ms, 95th ${Math.round(waits[Math.floor(waits.length * 0.95)])} ms${stopped ? `; the cap is reached: ${stopped} choices not asked` : ''}`); process.exit(rows.length ? 0 : 1);
