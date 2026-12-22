// Do the instructions stay in the maker's cache, and does a small call keep them there? Prints tokens, and nothing else.
// node evals/assistant/warm.mjs live --yes-spend --max-dollars 0.15 [--model claude-sonnet-5-6 --effort low] [--wait 390] [--long]
//   --wait  seconds between the writing and the reading of the two that are left alone
//   --long  one keeping call, always for the same instructions: run it again within the hour, and later, and see whether they are still there
// Every trial has a first line of its own in its instructions, so that no other run can have warmed them.
import { body } from '../../packages/assistant/src/relay.ts';
import { randomUUID } from 'node:crypto';
import { budget, mode } from './live.mjs';
import { weight } from './ways.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d); if (!mode(args)) process.exit(2);
const model = opt('model', 'claude-sonnet-5-6'), effort = opt('effort', 'low'), price = model.includes('haiku') ? [0.1, 0.2, 0.01, 0.5] : [2, 4, 0.1, 10], till = budget(+opt('max-dollars', '0.15'));
const client = new (await import('@anthropic-ai/sdk')).default({ maxRetries: 1, logLevel: 'off' });
const SAID = ['Paid 600 for dinner with P1', 'Remind me to water the plants tomorrow', 'Slept at 2, tired today', 'Should I buy the lamp for 900?'];
const real = (name, i, ttl) => { const { thinking: _, ...b } = body('understand', { now: 'Thursday 17 December 2026 at 16:40', hours: '', currency: 'INR', people: 'P1 friend', said: SAID[i % SAID.length] }); return { ...b, model, max_tokens: 400, output_config: { ...b.output_config, effort }, system: [{ type: 'text', text: `(${name})\n${b.system[0].text}`, cache_control: { type: 'ephemeral', ...(ttl === '1h' ? { ttl } : {}) } }] }; };
/** The keeping call: the same request, one token of answer, and nobody's words in it. */
const keep = (name) => ({ ...real(name, 0, '1h'), max_tokens: 1, messages: [{ role: 'user', content: 'said: .' }] });
const bare = (name) => { const b = keep(name); return { ...b, max_tokens: 0, output_config: { effort } }; };
async function call(what, b) {
  const hold = weight(price, [200, 4000, 0, b.max_tokens]); if (!till.has(hold)) { console.log('The cap is reached.'); return; } till.add(hold);
  try { const m = await client.messages.create(b), u = m.usage; till.add(weight(price, [u.input_tokens, u.cache_creation_input_tokens, u.cache_read_input_tokens, u.output_tokens]) - hold); console.log(`${model} ${what}: ${u.input_tokens} in, ${u.cache_creation?.ephemeral_5m_input_tokens ?? 0} written for five minutes, ${u.cache_creation?.ephemeral_1h_input_tokens ?? 0} for an hour, ${u.cache_read_input_tokens} read, ${u.output_tokens} out (${m.stop_reason})`); }
  catch (e) { console.log(`${model} ${what}: refused, ${e.status ?? ''} ${String(e.error?.error?.message ?? e.message).slice(0, 200)}`); }
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), id = () => randomUUID().slice(0, 8);
if (args.includes('--long')) { await call('the long trial, a keeping call', keep('the long trial')); process.exit(0); }
const trials = [
  async () => { const n = id(); await call('A1, a call without the form and with no answer', bare(n)); await call('A2, a real call after it', real(n, 1, '1h')); },
  async () => { const n = id(); await call('B1, a keeping call with the form and one token', keep(n)); await call('B2, a real call after it', real(n, 1, '1h')); await call('B3, another real call', real(n, 2, '1h')); },
  async () => { const n = id(); await call('C1, a real call kept for an hour', real(n, 0, '1h')); await wait(+opt('wait', '390')); await call('C2, a real call after the wait', real(n, 1, '1h')); },
  async () => { const n = id(); await call('D1, a real call kept for five minutes, as today', real(n, 0, '5m')); await wait(+opt('wait', '390')); await call('D2, a real call after the wait', real(n, 1, '5m')); },
];
await Promise.all(trials.map((t) => t()));
