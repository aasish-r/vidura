// The two jobs that write a line: does it hold only ids for figures, give no advice, choose the right facts, and sound like Vidura?
// node evals/assistant/spoken.mjs [gold|recorded|live] [--set all|used|used3|used4|release] [--times 1] [--show] [--samples] [--stale] [--min 0.9] [--job weigh|recall] [--only w01,r05] [--model claude-sonnet-5-6 --effort low]
//   gold       reads the hand-written good line of every case that has one, and spends nothing: every one must pass every check.
//   --set      `used`, `used3`, `used4`: only the cases that began as release cases. `release`: the ones nobody has tuned on; its live answers are not saved.
//   --stale    pays only for the answers that no longer fit, and keeps the rest.
//   --batch    asks for everything at once, at half the price, and waits for up to an hour.
//   --samples  writes every line of the first round to samples.md, for a person to read. Code cannot tell whether a sentence is kind.
//   --job      only the choices, or only the questions about the past. With --model it compares two writers of one job:
//              node evals/assistant/spoken.mjs live --yes-spend --job weigh --set used3 --lines --model claude-sonnet-5-6 --effort low
//   --model and --effort try another writer for this run. Nothing it writes is saved, and what ships stays as it is. See TRIALS in live.mjs.
import fs from 'node:fs';
import { judge, speak } from './judge.mjs';
import { mode, recorder, timing, trial } from './live.mjs';
import { at, jsonl, kept } from './phone.mjs';
import { alike } from './voice.mjs';

const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), live = mode(args), gold = args.includes('gold'), set = opt('set', 'all'), job = opt('job', ''), other = trial(args, ...(job ? [job] : ['weigh', 'recall'])), rec = recorder('spoken'), times = +opt('times', '1');
if (!live && !gold && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(1); }
if (!/^(weigh|recall)?$/.test(job)) { console.error(`No such job: ${job}`); process.exit(2); }
if (!/^(all|used(?:[3-9]|1[0-2])?|release)$/.test(set)) { console.error(`No such set: ${set}`); process.exit(2); }
let send = live ? rec.live(+opt('max-dollars', '0.60'), args.includes('--stale'), other) : rec.recorded; const samples = [];
/** Vidura speaks English only (#183), so a row in another language judges nothing any more. */
const elsewhere = (c) => c.english === false;
const only = opt('only', '')?.split(',').filter(Boolean);
const JOBS = [['weigh', 'weigh.jsonl'], ['recall', 'recall.jsonl']].filter(([j]) => !job || j === job), casesOf = (file) => [...(set === 'all' ? jsonl(file) : []), ...(set === 'all' ? ['used', 'used3', 'used4'] : [set]).flatMap((x) => kept(x, file))].filter((x) => !elsewhere(x) && (!gold || x.gold) && (!only.length || only.includes(x.id)));
const all = async (s) => { for (let i = 0; i < times; i++) for (const [job, file] of JOBS) for (const c of casesOf(file)) await speak(job, c, s); }, most = +opt('max-dollars', '0.60');
if (live) send = args.includes('--batch') && !other ? await rec.batch(most, args.includes('--stale'), all, set === 'all' && times === 1) : await rec.ahead(most, args.includes('--stale'), other, all);
let failed = false, judged = 0;
for (let round = 1; round <= times; round++) {
  const tally = { weigh: [0, 0, 0, 0], recall: [0, 0, 0, 0] }, said = { weigh: [], recall: [] };      // right, held by the checks, all, in the right voice
  for (const [job, file] of JOBS) for (const c of casesOf(file)) {
    const before = rec.stats.stale, { raw, o, bad, off } = await judge(job, c, gold ? async () => ({ ok: true, out: c.gold }) : send);
    // One answer that no longer fits says nothing of the others: it is left out and named, and the rest are judged as ever.
    if (!live && !gold && rec.stats.stale > before) { console.log(`  ${c.id}: its saved answer no longer fits, so it is not counted.`); continue; } judged++; if (!off.length) tally[job][3]++;
    if (raw) said[job].push({ id: c.id, line: o.line });
    tally[job][2]++; if (o.why) tally[job][1]++; if (!bad.length) tally[job][0]++; 
    if ((bad.length || off.length) && args.includes('--show')) console.log(`  ${c.id} ${JSON.stringify(c.said)}: ${[...bad, ...off.map((x) => `voice: ${x}`)].join('; ')}\n      wrote: ${raw}`);
    if (args.includes('--lines')) console.log(`${c.id} ${c.said}\n    ${o.line}`);
    if (round === 1) samples.push([c.said, o.line, o.why ? 'The model\'s line broke a rule, so this is the fixed one.' : '']);
  }
  for (const [job, [right, held, all, voiced]] of Object.entries(tally)) {
    if (!all) { console.log(`${job}: there are no cases${gold ? ' with a hand-written line' : ''} in ${set}.`); continue; } const same = alike(said[job]); console.log(`${other ? `${other.name} ` : ''}${job}${times > 1 ? ` ${round}/${times}` : ''}: ${right} of ${all} right; ${voiced} of ${all} keep the rules of the voice; ${held} held back by the phone's checks${same.length ? `; ${same.join('; ')}` : ''}`);
    if (Math.min(right, voiced) / all < +opt('min', gold ? '1' : '0')) failed = true;
  }
}
if (live) { console.log(`  ${timing(rec.stats)}${rec.stats.stopped ? ' The cap is reached: not everything was asked.' : ''}`); if (!only.length && !other && set === 'all') rec.save(Boolean(job)); /* a few by name go beside what is saved */ if (only.length && !other && set !== 'release') rec.add(); }
// More than one in twenty, and the set judges too little to be green.
if (!gold && rec.stats.stale) {
  const n = rec.stats.stale, few = n * 20 <= judged;
  if (few) console.log(`  ${n} answers are missing or stale, and ${judged} are judged. Record again.`);
  else { console.log(`${!live && process.env.GITHUB_ACTIONS ? '::error title=Stale answers::' : '  '}${n} answers are missing or stale, because what the AI is sent, or which model, has changed since they were saved. ${failed ? 'That is not all: the' : 'That is the only reason for this red: the'} ${judged} that still fit ${failed ? 'fall short too' : 'pass'}. Record again, which calls the real AI and waits for the owner's yes.`); failed = true; }
}
if (live && args.includes('--samples') && !only.length && !job && set === 'all') fs.writeFileSync(at(other ? `samples-${other.name.replace(' ', '-')}.md` : 'samples.md'), `# Real answers, for a person to read\n\nWritten by \`${other ? other.name : 'claude-sonnet-5-6'}\`${other ? '' : ' at medium effort'} on ${new Date().toISOString().slice(0, 10)} for invented people, with figures filled in by the phone's code. Plain code has already checked that no figure is the model's own and that nothing is advice. Whether a line is kind, clear and worth hearing is for a person to say.\n\nMark each: **good**, **fine**, or **no**, with a reason for every no.\n\n| | Asked | Vidura said | |\n| --- | --- | --- | --- |\n${samples.map(([q, a, n], i) => `| ${i + 1} | ${q} | *${a}* | ${n} |`).join('\n')}\n`);
process.exit(failed ? 1 : 0);
