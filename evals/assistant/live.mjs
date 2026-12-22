// The only file here that calls a model. It does what the relay does, with the same table and the same prompts, and it keeps a ledger.
//   recorded: answers saved earlier, found by a fingerprint of the whole request. Any change to a case, the masking, a prompt or a schema makes one stale.
//   live:     spends money. It takes the worst case of every call out of the ledger before the call, and stops by itself.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { body, reply, units, worst } from '../../packages/assistant/src/relay.ts';
import { at } from './phone.mjs';

/** Dollars for all runs together, on this machine. Raising it is a decision, so it is not an option of the command. */
const CEILING = 3;
const LEDGER = at('.spent.json');                 // not committed
const spent = () => (fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')).units : 0);
const add = (n) => fs.writeFileSync(LEDGER, JSON.stringify({ units: spent() + n }));
export const dollars = () => spent() / 1e4;
const key = (b) => createHash('sha256').update(JSON.stringify(b)).digest('hex').slice(0, 16);

/** What may be tried in place of the model that ships, in a test and nowhere else. Shapes and prices are from platform.claude.com, read on 22 December 2026:
 *  dollars per million tokens for input, cache write, cache read and output. Haiku 5.5 may stop thinking ("disabled"). Sonnet 5.6 and Opus 5.5 always think:
 *  "disabled" is refused, so `thinking` is left out and `output_config.effort` is the only control. Thinking counts towards max_tokens, so there has to be room for it. */
const TRIALS = {
  'claude-haiku-5-5': { price: [0.1, 0.125, 0.01, 0.5], efforts: ['off', 'low', 'medium'] },
  'claude-sonnet-5-6': { price: [2, 2.5, 0.1, 10], efforts: ['low', 'medium'] },
  'claude-opus-5-5': { price: [4, 5, 0.2, 20], efforts: ['low', 'medium'] },
};
const ROOM = { off: 0, low: 1600, medium: 3200 };
export function trial(args, ...jobs) {
  const opt = (n) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined), model = opt('model'), effort = opt('effort'); if (!model && !effort) return undefined;
  const t = TRIALS[model]; if (!t?.efforts.includes(effort) || !args.includes('live')) { console.error(`Only in a live run, and one of: ${Object.entries(TRIALS).map(([m, x]) => `--model ${m} --effort ${x.efforts.join('|')}`).join(', ')}`); process.exit(2); }
  const cost = (u) => Math.ceil((u.input_tokens * t.price[0] + (u.cache_creation_input_tokens ?? 0) * t.price[1] + (u.cache_read_input_tokens ?? 0) * t.price[2] + u.output_tokens * t.price[3]) / 100);
  return {
    name: `${model} ${effort}`, takes: (job) => jobs.includes(job), cost,
    body: (b) => { const { thinking: _, ...rest } = b; return { ...rest, model, max_tokens: Math.max(b.max_tokens, ROOM[effort]), ...(effort === 'off' ? { thinking: { type: 'disabled' } } : {}), output_config: { format: b.output_config.format, ...(effort === 'off' ? {} : { effort }) } }; },
    worst: (b) => cost({ input_tokens: b.messages[0].content.length + 200, cache_creation_input_tokens: Math.ceil((b.system[0].text.length + JSON.stringify(b.output_config).length) / 2.5) + 300, output_tokens: b.max_tokens }),
  };
}

export function recorder(set) {
  const file = at(`recorded/${set}.jsonl`), saved = new Map(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return [r.key, r]; }) : []);
  const used = new Map(), stats = { ms: [], units: 0, calls: 0, stale: 0, stopped: false, broken: 0 };
  return {
    stats, exists: saved.size > 0,
    recorded: async (job, input) => { const r = saved.get(key(body(job, input))); if (!r) { stats.stale++; return { ok: false, why: 'broken' }; } return r.out === null ? { ok: false, why: 'refused' } : { ok: true, out: r.out }; },
    /** With `keep`, an answer that is saved for exactly this request is used again, so only the stale ones are paid for. */
    live(limit, keep = false, other = undefined) {
      let client; const max = Math.min(CEILING, dollars() + limit);
      return async (job, input) => {
        client ??= new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1 });
        const swap = other?.takes(job) ? other : undefined, b = swap ? swap.body(body(job, input)) : body(job, input), had = keep && saved.get(key(b)); if (had) { used.set(had.key, had); return had.out === null ? { ok: false, why: 'refused' } : { ok: true, out: had.out }; }
        for (let tries = 0; tries < 2; tries++) {                          // one more try for an answer that cannot be read, as on the phone
          const hold = swap ? swap.worst(b) : worst(job); if (dollars() + hold / 1e4 > max) { stats.stopped = true; return { ok: false, why: 'limit' }; }
          add(hold); const t = performance.now(), m = await client.messages.create(b), cost = swap ? swap.cost(m.usage) : units(job, m.usage); add(cost - hold);   // if the call throws, the worst case stays on the ledger
          stats.ms.push(performance.now() - t); stats.units += cost; stats.calls++;
          const r = reply(m); if ('out' in r) { used.set(key(b), { key: key(b), job, out: r.out }); return { ok: true, out: r.out }; }
          stats.broken++; if (r.no === 'refused') { used.set(key(b), { key: key(b), job, out: null }); return { ok: false, why: 'refused' }; }
        }
        return { ok: false, why: 'broken' };
      };
    },
    save() { fs.mkdirSync(at('recorded/'), { recursive: true }); fs.writeFileSync(file, `${[...used.values()].map((r) => JSON.stringify(r)).join('\n')}\n`); },
  };
}
export const timing = (s) => { const v = [...s.ms].sort((a, b) => a - b); return v.length ? `${s.calls} calls, median ${Math.round(v[v.length >> 1])} ms, 95th ${Math.round(v[Math.floor(v.length * 0.95)])} ms, $${(s.units / 1e4).toFixed(4)}; all runs so far $${dollars().toFixed(3)} of $${CEILING}` : ''; };
export const mode = (args) => { const live = args.includes('live'); if (live && !args.includes('--yes-spend')) { console.error('This spends money. Add --yes-spend, and --max-dollars to change the limit of 0.30 for this run.'); process.exit(2); } return live; };
