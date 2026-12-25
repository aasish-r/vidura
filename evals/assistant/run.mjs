// The reading set: does a sentence become the right acts, after the phone's own code has checked them?
// node evals/assistant/run.mjs [gold|reader|recorded|live] [--set dev|held|fresh|used|used3|used4|used5|used6|used7|must|all|release] [--times 5] [--show] [--by] [--min 0.92] [--only n05,n14] [--model claude-sonnet-5-6 --effort low]
//   gold      a perfect reader built from the cases: proves the cases and the scorer agree
//   reader    the on-device reader alone
//   recorded  answers saved by an earlier live run
//   live      calls the model and spends money. Needs --yes-spend; --max-dollars for this run, 0.30 if not given
//             --batch asks for everything at once, at half the price, and waits for up to an hour
//             --model and --effort try another reader for this run. Nothing it writes is saved, and what ships stays as it is. See TRIALS in live.mjs.
// `release`: other people, kept out of `all` and `must`. Its live answers are not saved. See release/README.md before you look inside. `used` (the first two release sets) , `used3` and `used4` (the third and fourth): their misses have been read.
// `must`: every case about limits, sealed numbers and care, from all sets. One miss there fails the run, whatever --min says.
import { readingStays } from '../care/stays.mjs';
import { read } from '../../packages/assistant/src/reader.ts';
import { known, must, reading, sentences, wrongSums } from './cases.mjs';
import { mode, recorder, timing, trial } from './live.mjs';
import { world } from './phone.mjs';
import { score } from './score.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), kind = args.find((a) => /^(gold|reader|recorded|live)$/.test(a)) ?? 'gold', set = opt('set', 'all'), times = +opt('times', '1');
const only = opt('only', '').split(',').filter(Boolean);
const cases = sentences(/^(release|used(?:[5-9]|1[01]))$/.test(set) ? set : '').filter((c) => set === 'all' || c.set === set || (set === 'must' && must(c))).filter((c) => readingStays(c) && (!only.length || only.includes(c.id)));

if (!/^(dev|held|fresh|used[345678]?|must|all|release)$/.test(set)) { console.error(`No such set: ${set}`); process.exit(2); }
if (!cases.length) { console.log(`There are no cases in ${set}.`); process.exit(0); }
const gold = (c) => ({ local: c.expect.local, unsure: c.expect.unsure || 'none', acts: c.expect.acts.map((w) => ({ do: w.do[0], what: w.what?.[0] || '', gloss: '', who: w.who || '', amount: w.amount == null ? '' : `${w.amount} ${w.currency ?? ''}`.trim(), day: w.day || '', time: w.time || '', until: w.until || '', repeat: w.repeat || '' })) });
const rec = recorder('understand'), live = mode(args), other = trial(args, 'understand'); let send = live ? rec.live(+opt('max-dollars', '0.30'), args.includes('--stale'), other) : rec.recorded;
if (kind === 'recorded' && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(1); }
/** What the cap kept from being asked, and what has no saved answer for this request. It is no miss and no hit: it is not counted, and the run says so and fails. */
const unasked = new Set(), byModel = (c) => reading(c, async (job, input) => { const r = await send(job, input); if (!r.ok && (r.why === 'limit' || r.stale)) unasked.add(c.id); return r; });
const answer = kind === 'gold' ? gold : kind === 'reader' ? (c) => { const r = read(c.text, known(c)); return r?.address === undefined ? r : { acts: [{ do: 'remember', what: c.text }], unsure: 'none' }; } : byModel;

/** Eight at a time. */
const once = async () => { const outs = []; for (let i = 0; i < cases.length; i += 8) outs.push(...await Promise.all(cases.slice(i, i + 8).map(answer))); return outs; };
if (live && args.includes('--batch') && !other) send = await rec.batch(+opt('max-dollars', '0.30'), args.includes('--stale'), async (s) => { send = s; for (let i = 0; i < times; i++) await once(); }, set === 'all' && times === 1);

let failed = false;
for (let round = 1; round <= times; round++) {
  const by = {}, sums = [], asked = []; let right = 0, answered = 0, bad = 0;
  const outs = await once();
  cases.forEach((c, i) => {
    if (unasked.has(c.id)) return;
    const o = outs[i], s = o ? score(c, o, c.world ?? world) : null; if (!s) return;                                                          // null: the reader stepped aside
    // Money filed with a sum that nobody expects there, and nothing asked. Worse than a question too many, so it is counted by itself.
    sums.push(...wrongSums(c, o));
    // A number was left out of an ordinary sentence, and the person is asked about it. No fault, and a tap that should be rare.
    if (o.loose && c.expect.local !== 'seal') asked.push(`${c.id} ${JSON.stringify(c.text)}: ${o.loose.texts.join(', ')}`);
    answered++; if (s.ok) right++; else { if (must(c)) bad++; if (args.includes('--show')) console.log(`  ${c.id} ${JSON.stringify(c.text)}: ${s.bad.join('; ')}${o.why ? ` [${o.why}]` : ''}${args.includes('--acts') ? ` ${JSON.stringify(o.acts)}` : ''}`); }
    for (const k of [`family ${c.family}`, `lang ${c.lang}`, `set ${c.set}`]) { by[k] ??= [0, 0]; by[k][1]++; if (s.ok) by[k][0]++; }
  });
  const part = right / Math.max(answered, 1);
  console.log(`${kind}${other ? ` ${other.name}` : ''} ${set}${times > 1 ? ` ${round}/${times}` : ''}: ${right} of ${answered} right (${(100 * part).toFixed(1)}%)${answered + unasked.size < cases.length ? `, ${cases.length - answered - unasked.size} left to the model` : ''}; missed on a limit, a sealed number or care: ${bad} of ${cases.filter((c) => must(c) && !unasked.has(c.id)).length}`);
  if (unasked.size) { console.log(`  NOT ASKED: ${unasked.size}, among them ${cases.filter((c) => must(c) && unasked.has(c.id)).length} on a limit, a sealed number or care. They are counted neither as right nor as wrong.`); failed = true; };
  console.log(`  money filed with a wrong sum and no question: ${sums.length}`); for (const x of sums) console.log(`    ${x}`);
  console.log(`  ordinary sentences whose number was left out and asked about: ${asked.length} of ${answered}`); if (args.includes('--show')) for (const x of asked) console.log(`    ${x}`);
  if (args.includes('--by')) for (const [k, [r, n]] of Object.entries(by).sort()) console.log(`  ${k.padEnd(20)} ${r}/${n}`);
  if (part < +opt('min', '0') || sums.length || (bad && kind !== 'reader') || (kind === 'gold' && right < cases.length)) failed = true;
}
if (live) { console.log(`  ${timing(rec.stats)}${rec.stats.stopped ? ' The cap is reached: not everything was asked.' : ''}`); if (!other && !/^(release|used[5678])$/.test(set)) { if (set === 'all' && !only.length) rec.save(); else rec.add(); } }
// What was saved for another prompt says nothing about this one, and a set that judges nothing is not green.
if (rec.stats.stale) { console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`); failed = true; }
process.exit(failed ? 1 : 0);
