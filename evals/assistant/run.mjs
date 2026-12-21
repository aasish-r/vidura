// node evals/assistant/run.mjs [gold|grammar|recorded|live] [--model claude-haiku-5-5] [--split dev|held] [--show] [--min 0.9]
// gold      a perfect reader built from the cases: proves the cases and the scorer agree. Runs in CI.
// grammar   the on-device reader in spikes/r4. Runs in CI.
// recorded  answers saved earlier in recorded/<model>.jsonl. Runs in CI once recordings exist.
// live      calls the model, spends money, saves recordings. Needs --yes-spend and stops at --max-dollars (default 0.50).
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { score } from './score.mjs'; import { build } from './request.mjs';
import { read } from '../../spikes/r4/grammar.mjs'; import { unmask, sealed } from '../../spikes/r4/mask.mjs'; import { checkReading, settleAmount } from '../../spikes/r4/check.mjs';
const arg = process.argv.slice(2), mode = arg[0] || 'gold', opt = (n, d) => arg.includes('--' + n) ? arg[arg.indexOf('--' + n) + 1] : d, model = opt('model', 'claude-haiku-5-5');
const at = f => new URL(f, import.meta.url), world = JSON.parse(fs.readFileSync(at('world.json')));
export const cases = fs.readdirSync(at('cases')).sort().flatMap(f => fs.readFileSync(at('cases/' + f), 'utf8').trim().split('\n').map(l => ({ ...JSON.parse(l), family: f.slice(0, -6) }))).filter(c => !opt('split') || c.split === opt('split'));

const gold = c => c.expect.local ? { local: c.expect.local, acts: [] } : { unsure: c.expect.unsure || 'none', acts: c.expect.acts.map(w => ({ do: w.do[0], what: w.what?.[0] || '', gloss: '', who: w.who || '', amount: w.amount == null ? '' : `${w.amount}${w.currency === 'EUR' ? ' euros' : ''}`, day: w.day || '', time: w.time || '', until: w.until || '', repeat: w.repeat || '' })) };
// A reading comes back masked. Check it, put the names back, then score it.
const finish = (c, read, map, masked) => { const raw = settleAmount(read, masked), bad = checkReading(raw, { said: masked, now: c.now || world.now, tokens: map }); if (bad.length) return { acts: [], unsure: 'none', refused: bad }; return JSON.parse(unmask(JSON.stringify(raw), map).text); };

const file = at(`recorded/${model}.jsonl`);
const key = b => createHash('sha256').update(JSON.stringify(b.body)).digest('hex').slice(0, 16); // prompt, schema, settings and text: any change makes a recording stale
let answer, spent = 0; const ms = [];
if (mode === 'gold') answer = gold;
else if (mode === 'grammar') answer = c => read(c.text, world);
else if (mode === 'recorded') {
  if (!fs.existsSync(file)) { console.log(`No recording for ${model} yet. Nothing was checked against a model.`); process.exit(0); }
  const saved = new Map(fs.readFileSync(file, 'utf8').trim().split('\n').map(l => { const r = JSON.parse(l); return [r.id, r]; }));
  answer = c => { const b = build(c, world, model); if (b.local) return b; const r = saved.get(c.id); return r?.key === key(b) ? finish(c, r.out, b.map, b.masked) : { stale: true, acts: [] }; };
} else if (mode === 'live') {
  if (!arg.includes('--yes-spend')) { console.error('This spends money. Add --yes-spend, and --max-dollars to change the limit of 0.50.'); process.exit(2); }
  const { default: Anthropic } = await import('@anthropic-ai/sdk'); // npm i --no-save @anthropic-ai/sdk@1.24.0
  const client = new Anthropic(), limit = +opt('max-dollars', '0.50'), out = [];
  const price = { 'claude-haiku-5-5': [.1, .125, .01, .5], 'claude-sonnet-5-5': [2, 2.5, .1, 10], 'claude-sonnet-5-6': [2, 2.5, .1, 10], 'claude-opus-5-5': [4, 5, .2, 20] }[model];
  answer = async c => {
    const b = build(c, world, model); if (b.local) return b;
    if (spent >= limit) return { acts: [], stopped: true };
    const t = performance.now(), r = await client.messages.create(b.body); ms.push(performance.now() - t);
    const u = r.usage; spent += (u.input_tokens * price[0] + (u.cache_creation_input_tokens || 0) * price[1] + (u.cache_read_input_tokens || 0) * price[2] + u.output_tokens * price[3]) / 1e6;
    if (r.stop_reason !== 'end_turn') return { acts: [], stop: r.stop_reason }; // refusal, max_tokens, schema_enforcement_failed
    let raw; try { raw = JSON.parse(r.content.find(x => x.type === 'text').text); } catch { return { acts: [], stop: 'not JSON' }; }
    out.push(JSON.stringify({ id: c.id, key: key(b), out: raw })); fs.mkdirSync(at('recorded'), { recursive: true }); fs.writeFileSync(file, out.join('\n') + '\n');
    return finish(c, raw, b.map, b.masked);
  };
} else { console.error('unknown mode ' + mode); process.exit(2); }

const by = {}, add = (k, r) => { const b = by[k] ||= [0, 0, 0]; b[0]++; if (r !== null) { b[1]++; if (r) b[2]++; } };
let right = 0, answered = 0, silent = 0;
for (const c of cases) {
  const o = await answer(c), s = o ? score(c, o, world) : null; // null: the reader said it was not sure
  if (s) { answered++; if (s.ok) right++; else { if (/^(cannot|care|seal)/.test(c.expect.acts[0]?.do[0] || 'seal')) silent++; if (arg.includes('--show')) console.log(`  ${c.id} "${c.text}": ${s.bad.join('; ')}${o.stop || o.refused || o.stale ? ' [' + (o.stop || o.refused || 'stale recording') + ']' : ''}`); } }
  for (const k of [c.family, 'lang ' + c.lang, 'split ' + c.split]) add(k, s ? s.ok : null);
}
console.log(`${mode}${mode === 'live' || mode === 'recorded' ? ' ' + model : ''}: ${cases.length} cases, answered ${answered}, right ${right} (${(100 * right / Math.max(answered, 1)).toFixed(0)}% of answered, ${(100 * right / cases.length).toFixed(0)}% of all); wrong on a limit, a sealed number or care: ${silent}`);
if (arg.includes('--by')) for (const [k, [n, a, r]] of Object.entries(by)) console.log(`  ${k.padEnd(16)} ${r}/${a} right of ${n}`);
if (ms.length) { ms.sort((a, b) => a - b); console.log(`  time: median ${Math.round(ms[ms.length >> 1])} ms, 95th ${Math.round(ms[Math.floor(ms.length * .95)])} ms; spent $${spent.toFixed(4)}`); }
if (right / Math.max(answered, 1) < +opt('min', '0') || (mode === 'gold' && right < cases.length)) process.exit(1);
