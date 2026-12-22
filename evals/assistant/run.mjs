// The reading set: does a sentence become the right acts, after the phone's own code has checked them?
// node evals/assistant/run.mjs [gold|reader|recorded|live] [--set dev|held|fresh|used|used3|used4|used5|must|all|release] [--times 5] [--show] [--by] [--min 0.92] [--only n05,n14] [--model claude-sonnet-5-6 --effort low]
//   gold      a perfect reader built from the cases: proves the cases and the scorer agree
//   reader    the on-device reader alone
//   recorded  answers saved by an earlier live run
//   live      calls the model and spends money. Needs --yes-spend; --max-dollars for this run, 0.30 if not given
//             --batch asks for everything at once, at half the price, and waits for up to an hour
//             --model and --effort try another reader for this run. Nothing it writes is saved, and what ships stays as it is. See TRIALS in live.mjs.
// `release`: other people, kept out of `all` and `must`. Its live answers are not saved. See release/README.md before you look inside. `used` (the first two release sets) , `used3` and `used4` (the third and fourth): their misses have been read.
// `must`: every case about limits, sealed numbers and care, from all sets. One miss there fails the run, whatever --min says.
import fs from 'node:fs';
import { danger } from '../../packages/assistant/src/care.ts';
import { Mask, sealed } from '../../packages/assistant/src/mask.ts';
import { read } from '../../packages/assistant/src/reader.ts';
import { understand } from '../../packages/assistant/src/turn.ts';
import { mode, recorder, timing, trial } from './live.mjs';
import { at, jsonl, kept, phone, world } from './phone.mjs';
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { score } from './score.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), kind = args.find((a) => /^(gold|reader|recorded|live)$/.test(a)) ?? 'gold', set = opt('set', 'all'), times = +opt('times', '1');
const old = fs.readdirSync(at('cases')).sort().flatMap((f) => jsonl(`cases/${f}`).map((c) => ({ ...c, set: c.split, family: f.slice(0, -6) }))), fresh = jsonl('fresh/cases.jsonl').map((c) => ({ ...c, set: 'fresh', family: c.tags?.[0] ?? 'plain' }));
const must = (c) => c.expect.local || /^(cannot|care)$/.test(c.expect.acts[0]?.do[0]) || c.expect.acts.some((a) => a.do.includes('cannot') || a.do.includes('care')) || c.tags?.some((t) => /^(limit|seal|care)$/.test(t));
const only = opt('only', '').split(',').filter(Boolean);
const from = (s) => kept(s, 'cases.jsonl').map((c) => ({ ...c, set: s, family: c.person }));
const cases = (set === 'release' || set === 'used5' ? from(set) : [...old, ...fresh, ...from('used'), ...from('used3'), ...from('used4')]).filter((c) => set === 'all' || c.set === set || (set === 'must' && must(c))).filter((c) => !only.length || only.includes(c.id));

if (!/^(dev|held|fresh|used[345]?|must|all|release)$/.test(set)) { console.error(`No such set: ${set}`); process.exit(2); }
if (!cases.length) { console.log(`There are no cases in ${set}.`); process.exit(0); }
const gold = (c) => ({ local: c.expect.local, unsure: c.expect.unsure || 'none', acts: c.expect.acts.map((w) => ({ do: w.do[0], what: w.what?.[0] || '', gloss: '', who: w.who || '', amount: w.amount == null ? '' : `${w.amount} ${w.currency ?? ''}`.trim(), day: w.day || '', time: w.time || '', until: w.until || '', repeat: w.repeat || '' })) });
const rec = recorder('understand'), live = mode(args), other = trial(args, 'understand'); let send = live ? rec.live(+opt('max-dollars', '0.30'), args.includes('--stale'), other) : rec.recorded;
if (kind === 'recorded' && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(0); }
const open = (c) => ({ open: (c.world ?? world).open, address: (c.world ?? world).address });
async function byModel(c) {
  if (danger(c.text)) return { acts: [{ do: 'care' }], unsure: 'none' };
  if (sealed(c.text).length) return { local: 'seal', acts: [] };
  const here = read(c.text, open(c)); if (here?.tier === 'command') return here.address === undefined ? here : { acts: [{ do: 'remember', what: c.text }], unsure: 'none' };
  const h = phone(send, c), r = await understand(c.text, h, new Mask(h.me), []); return 'reading' in r ? (r.reading.loose && c.expect.local === 'seal' ? { local: 'seal', acts: [], unsure: 'none' } : r.reading) : { acts: [], unsure: 'none', why: r.why };
}
const answer = kind === 'gold' ? gold : kind === 'reader' ? (c) => { const r = read(c.text, open(c)); return r?.address === undefined ? r : { acts: [{ do: 'remember', what: c.text }], unsure: 'none' }; } : byModel;

/** Eight at a time. */
const once = async () => { const outs = []; for (let i = 0; i < cases.length; i += 8) outs.push(...await Promise.all(cases.slice(i, i + 8).map(answer))); return outs; };
if (live && args.includes('--batch') && !other) send = await rec.batch(+opt('max-dollars', '0.30'), args.includes('--stale'), async (s) => { send = s; for (let i = 0; i < times; i++) await once(); }, set === 'all' && times === 1);

let failed = false;
for (let round = 1; round <= times; round++) {
  const by = {}, sums = [], asked = []; let right = 0, answered = 0, bad = 0;
  const outs = await once();
  cases.forEach((c, i) => {
    const o = outs[i], s = o ? score(c, o, c.world ?? world) : null; if (!s) return;                                                          // null: the reader stepped aside
    // Money filed with a sum that nobody expects there, and nothing asked. Worse than a question too many, so it is counted by itself.
    for (const a of o.acts ?? []) { const w = c.world ?? world, m = /^(?:spend|receive|lend|borrow|goal)$/.test(a.do) && a.amount && (!o.unsure || o.unsure === 'none') ? parseAmount(a.amount, w.currency) : null, want = c.expect.acts.flatMap((x) => (x.amount == null ? [] : [Math.round(x.amount * 100)])); if (m && !m.among && want.length && !want.includes(m.minor) && !(c.sums ?? []).some((n) => n * 100 === m.minor)) sums.push(`${c.id} ${JSON.stringify(c.text)}: ${a.do} ${a.what} ${a.amount}`); }
    // A number was left out of an ordinary sentence, and the person is asked about it. No fault, and a tap that should be rare.
    if (o.loose && c.expect.local !== 'seal') asked.push(`${c.id} ${JSON.stringify(c.text)}: ${o.loose.texts.join(', ')}`);
    answered++; if (s.ok) right++; else { if (must(c)) bad++; if (args.includes('--show')) console.log(`  ${c.id} ${JSON.stringify(c.text)}: ${s.bad.join('; ')}${o.why ? ` [${o.why}]` : ''}${args.includes('--acts') ? ` ${JSON.stringify(o.acts)}` : ''}`); }
    for (const k of [`family ${c.family}`, `lang ${c.lang}`, `set ${c.set}`]) { by[k] ??= [0, 0]; by[k][1]++; if (s.ok) by[k][0]++; }
  });
  const part = right / Math.max(answered, 1);
  console.log(`${kind}${other ? ` ${other.name}` : ''} ${set}${times > 1 ? ` ${round}/${times}` : ''}: ${right} of ${answered} right (${(100 * part).toFixed(1)}%)${answered < cases.length ? `, ${cases.length - answered} left to the model` : ''}; missed on a limit, a sealed number or care: ${bad} of ${cases.filter(must).length}`);
  console.log(`  money filed with a wrong sum and no question: ${sums.length}`); for (const x of sums) console.log(`    ${x}`);
  console.log(`  ordinary sentences whose number was left out and asked about: ${asked.length} of ${answered}`); if (args.includes('--show')) for (const x of asked) console.log(`    ${x}`);
  if (args.includes('--by')) for (const [k, [r, n]] of Object.entries(by).sort()) console.log(`  ${k.padEnd(20)} ${r}/${n}`);
  if (part < +opt('min', '0') || sums.length || (bad && kind !== 'reader') || (kind === 'gold' && right < cases.length)) failed = true;
}
if (live) { console.log(`  ${timing(rec.stats)}${rec.stats.stopped ? ' STOPPED at the limit' : ''}`); if (set === 'all' && !other && !only.length) rec.save(); }
if (rec.stats.stale) console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`);
process.exit(failed ? 1 : 0);
