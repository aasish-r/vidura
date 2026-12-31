// The only file here that calls a model. It does what the relay does, with the same table and the same prompts, and it keeps a ledger.
//   recorded: answers saved earlier, found by a fingerprint of the whole request. Any change to a case, the masking, a prompt or a schema makes one stale.
//   live:     spends money. It takes the worst case of every call out of the ledger before the call, and stops by itself.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { jobs } from '../../packages/assistant/src/jobs.ts'; import { body, reply, units } from '../../packages/assistant/src/relay.ts';
import { at } from './phone.mjs';

/** Dollars for all runs together, on this machine. Raising it is a decision, so it is not an option of the command. */
const CEILING = 12;
const LEDGER = at('.spent.json');                 // not committed
const worst = (job) => jobs[job].units;
const spent = () => (fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')).units : 0);
const add = (n) => fs.writeFileSync(LEDGER, JSON.stringify({ units: spent() + n }));
export const dollars = () => spent() / 1e4;
/** A purse for one run, on the same ledger and under the same ceiling. The worst case goes out before a call, and what is left of it comes back after. */
export const budget = (limit) => { let own = 0; return { has: (n) => (own + n) / 1e4 <= limit && dollars() + n / 1e4 <= CEILING, add: (n) => { own += n; add(n); } }; };
// How long the instructions are kept in the cache changes no answer, so it is no part of the fingerprint.
export const key = (b) => createHash('sha256').update(JSON.stringify({ ...b, system: b.system.map((s) => ({ ...s, cache_control: { type: 'ephemeral' } })) })).digest('hex').slice(0, 16);

/** What may be tried in place of the model that ships, in a test and nowhere else. Shapes and prices are from platform.claude.com, read on 22 December 2026:
 *  dollars per million tokens for input, cache write, cache read and output. Haiku 5.5 may stop thinking ("disabled"). Sonnet 5.6, Opus 5.5 and Opus 5.6 always think:
 *  "disabled" is refused, so `thinking` is left out and `output_config.effort` is the only control. Thinking counts towards max_tokens, so there has to be room for it. */
const TRIALS = {
  'claude-haiku-5-5': { price: [0.1, 0.125, 0.01, 0.5], efforts: ['off', 'low', 'medium'] },
  'claude-sonnet-5-6': { price: [2, 2.5, 0.1, 10], efforts: ['low', 'medium'] },
  'claude-opus-5-5': { price: [4, 5, 0.2, 20], efforts: ['low', 'medium', 'high'] },
  'claude-opus-5-6': { price: [4, 5, 0.2, 20], efforts: ['low', 'medium', 'high'] },
};
const ROOM = { off: 0, low: 1600, medium: 3200, high: 6400 };
export function trial(args, ...jobs) {
  const opt = (n) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined), model = opt('model'), effort = opt('effort'); if (!model && !effort) return undefined;
  const t = TRIALS[model]; if (!t?.efforts.includes(effort) || !args.includes('live')) { console.error(`Only in a live run, and one of: ${Object.entries(TRIALS).map(([m, x]) => `--model ${m} --effort ${x.efforts.join('|')}`).join(', ')}`); process.exit(2); }
  const cost = (u) => Math.ceil((u.input_tokens * t.price[0] + (u.cache_creation_input_tokens ?? 0) * t.price[0] * 2 + (u.cache_read_input_tokens ?? 0) * t.price[2] + u.output_tokens * t.price[3]) / 100);
  return {
    name: `${model} ${effort}`, takes: (job) => jobs.includes(job), cost,
    body: (b) => { const { thinking: _, ...rest } = b; return { ...rest, model, max_tokens: Math.max(b.max_tokens, ROOM[effort]), ...(effort === 'off' ? { thinking: { type: 'disabled' } } : {}), output_config: { format: b.output_config.format, ...(effort === 'off' ? {} : { effort }) } }; },
    worst: (b) => cost({ input_tokens: b.messages[0].content.length + 200, cache_creation_input_tokens: Math.ceil((b.system[0].text.length + JSON.stringify(b.output_config).length) / 2.5) + 300, output_tokens: b.max_tokens }),
  };
}

export function recorder(set) {
  const file = at(`recorded/${set}.jsonl`), saved = new Map(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return [r.key, r]; }) : []);
  const used = new Map(), stats = { ms: [], units: 0, calls: 0, stale: 0, stopped: false, broken: 0, tokens: [] };
  /** Input, written to the cache, read from it, and output. */
  const tally = (job, u) => { stats.calls++; stats.tokens.push([job, u.input_tokens, u.cache_creation_input_tokens ?? 0, u.cache_read_input_tokens ?? 0, u.output_tokens]); };
  const write = (m) => { fs.mkdirSync(at('recorded/'), { recursive: true }); fs.writeFileSync(file, `${[...m.values()].map((r) => JSON.stringify(r)).join('\n')}\n`); };
  return {
    stats, exists: saved.size > 0,
    recorded: async (job, input) => { const r = saved.get(key(body(job, input))); if (!r) { stats.stale++; return { ok: false, why: 'broken', stale: true }; } return r.out === null ? { ok: false, why: 'refused' } : { ok: true, out: r.out }; },
    /** With `keep`, an answer that is saved for exactly this request is used again, so only the stale ones are paid for. */
    live(limit, keep = false, other = undefined) {
      let client; const max = Math.min(CEILING, dollars() + limit), warm = new Map(), away = new Set();
      /** The first call of a job goes alone. Eight at once would each write the instructions into the cache and pay for that, and none would read them. */
      const alone = async (job, make) => { const first = warm.get(job); if (first) { await first; return make(); } let open; warm.set(job, new Promise((f) => { open = f; })); try { return await make(); } finally { open(); } };
      return async (job, input) => {
        client ??= new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1 });
        const swap = other?.takes(job) ? other : undefined, b = swap ? swap.body(body(job, input)) : body(job, input), had = keep && saved.get(key(b)); if (had) { used.set(had.key, had); return had.out === null ? { ok: false, why: 'refused' } : { ok: true, out: had.out }; }
        for (let tries = 0; tries < 2; tries++) {                          // one more try for an answer that cannot be read, as on the phone
          const hold = swap ? swap.worst(b) : worst(job); // What other calls have set aside comes back in a moment: nobody stops for that, or a small cap ends a run that costs a tenth of it.
          while (dollars() + hold / 1e4 > max && away.size) await Promise.race(away); if (dollars() + hold / 1e4 > max) { stats.stopped = true; return { ok: false, why: 'limit' }; }
          add(hold); let back; const mine = new Promise((f) => { back = f; }); away.add(mine); const over = () => { away.delete(mine); back(); }; try { const t = performance.now(), m = await alone(job, () => client.messages.create(b)), cost = swap ? swap.cost(m.usage) : units(job, m.usage); add(cost - hold); over();   // if the call throws, the worst case stays on the ledger
          stats.ms.push(performance.now() - t); stats.units += cost; tally(job, m.usage);
          const r = reply(m); if ('out' in r) { used.set(key(b), { key: key(b), job, out: r.out }); return { ok: true, out: r.out }; }
          stats.broken++; if (r.no === 'refused') { used.set(key(b), { key: key(b), job, out: null }); return { ok: false, why: 'refused' }; } } finally { over(); }
        }
        return { ok: false, why: 'broken' };
      };
    },
    /** An ordinary live run, eight questions at a time instead of one after the other. The first of each job goes alone, so that its prompt is in the cache for the rest.
     *  `ask(send)` as in `batch`. What a run asks beyond that, such as a second try, goes one by one. */
    async ahead(limit, keep, other, ask) {
      const live = this.live(limit, keep, other), want = [], answers = new Map(), one = async (x) => { const r = await live(x.job, x.input); answers.set(x.k, [...(answers.get(x.k) ?? []), r]); };
      await ask(async (job, input) => { want.push({ job, input, k: key(body(job, input)) }); return { ok: false, why: 'offline' }; });
      for (const job of new Set(want.map((x) => x.job))) await one(want.splice(want.findIndex((x) => x.job === job), 1)[0]);
      await Promise.all(Array.from({ length: 8 }, async () => { while (want.length) await one(want.shift()); }));
      return async (job, input) => answers.get(key(body(job, input)))?.shift() ?? live(job, input);
    },
    /** `--batch`: every request of a run at once, at half the price, and up to an hour to wait. `ask(send)` runs the cases with whatever `send` it is given: here only to see what they ask.
     *  A batch is only as large as the money left for this run can pay for at its worst, so a long run goes in several.
     *  `whole`: write what has come back after each one, so that a run that is cut short can go on with --stale. */
    async batch(limit, keep, ask, whole = false) {
      const max = Math.min(CEILING, dollars() + limit), live = this.live(limit, keep), want = [], answers = new Map();
      await ask(async (job, input) => { const b = body(job, input), k = key(b); if (!(keep && saved.get(k))) want.push({ job, input, b, k }); return { ok: false, why: 'offline' }; });
      const client = new (await import('@anthropic-ai/sdk')).default({ maxRetries: 2 }), put = (x, r) => answers.set(x.k, [...(answers.get(x.k) ?? []), r]);
      // One ordinary call for each job first, so that its prompt is in the cache.
      for (const job of new Set(want.map((x) => x.job))) { const [first] = want.splice(want.findIndex((x) => x.job === job), 1); put(first, await live(first.job, first.input)); }
      while (want.length) {
        const half = (x) => Math.ceil(worst(x.job) / 2), some = []; let hold = 0;
        while (want.length && dollars() + (hold + half(want[0])) / 1e4 <= max) { hold += half(want[0]); some.push(want.shift()); }
        if (some.length < 8 && want.length) { stats.stopped = true; break; }
        add(hold); let b = await client.messages.batches.create({ requests: some.map((x, i) => ({ custom_id: `r${i}`, params: x.b })) });
        while (b.processing_status !== 'ended') { await new Promise((r) => setTimeout(r, 10_000)); b = await client.messages.batches.retrieve(b.id); }
        let cost = 0; for await (const row of await client.messages.batches.results(b.id)) {
          const x = some[+row.custom_id.slice(1)]; if (row.result.type !== 'succeeded') { put(x, null); continue; }
          const m = row.result.message, r = reply(m), known = 'out' in r; cost += units(x.job, m.usage) / 2; tally(x.job, m.usage); if (!known) stats.broken++;
          put(x, known ? { ok: true, out: r.out } : r.no === 'refused' ? { ok: false, why: 'refused' } : null);
        }
        add(Math.ceil(cost) - hold); stats.units += Math.ceil(cost); console.log(`  a batch of ${some.length}`);
        if (whole) { for (const x of some) { const r = answers.get(x.k)?.at(-1); if (r && (r.ok || r.why === 'refused')) saved.set(x.k, { key: x.k, job: x.job, out: r.ok ? r.out : null }); } write(saved); }
      }
      // What came back broken is asked once more in the ordinary way, as on the phone.
      return async (job, input) => { const k = key(body(job, input)), r = answers.get(k)?.shift() ?? await live(job, input); if (r.ok || r.why === 'refused') used.set(k, { key: k, job, out: r.ok ? r.out : null }); return r; };
    },
    /** `part`: only one job was run, and what is saved for the others stays. */
    /** After a part of a set: what was asked now goes beside what is saved, and nothing is lost. */
    add() { write(new Map([...saved, ...used])); },
    save(part = false) { const jobs = new Set([...used.values()].map((r) => r.job)); write(part ? new Map([...[...saved].filter(([, r]) => !jobs.has(r.job)), ...used]) : used); },
  };
}
const perJob = (rows) => [...Map.groupBy(rows, (r) => r[0])].map(([job, r]) => { const mean = (i) => Math.round(r.reduce((n, x) => n + x[i], 0) / r.length); return `${job} ${r.length}x, tokens ${mean(1)} in, ${mean(2)} written, ${mean(3)} from the cache, ${mean(4)} out`; }).join('; ');
/** Calls, tokens and waits. No sum of money: the log of a run is public. The ledger and the caps stay in here, and a run that meets one says only that it did. */
export const timing = (s) => { const v = [...s.ms].sort((a, b) => a - b); return v.length ? `${perJob(s.tokens)}\n  ${s.calls} calls, median ${Math.round(v[v.length >> 1])} ms, 95th ${Math.round(v[Math.floor(v.length * 0.95)])} ms` : ''; };
export const mode = (args) => { const live = args.includes('live'); if (live && !args.includes('--yes-spend')) { console.error('This spends money. Add --yes-spend, and --max-dollars for the cap of this run.'); process.exit(2); } return live; };
