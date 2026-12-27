// The one short job, other words to search for, with a few real answers: enough to know that the instructions work, not enough for a score to mean much.
// node evals/assistant/small.mjs [recorded|live --yes-spend --max-dollars 0.10 --stale] [--show]
import { mode, recorder, timing } from './live.mjs';
import { phone } from './phone.mjs';

const args = process.argv.slice(2), live = mode(args), rec = recorder('small');
if (!live && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(1); }
const h = phone(live ? rec.live(args.includes('--max-dollars') ? +args[args.indexOf('--max-dollars') + 1] : 0.1, args.includes('--stale')) : rec.recorded), raw = async (job, input) => { const r = await h.send(job, input); return r.ok ? r.out : null; };
const widen = (question, any) => ['widen_search', question, async () => { const o = await raw('widen_search', { question }); return [any.some((w) => o?.words?.some((x) => x.toLowerCase().includes(w))), o?.words]; }];

const cases = [
  widen('when did I last go to the dentist', ['tooth', 'teeth', 'dant', 'daant', 'dental']), widen('how much on cabs', ['uber', 'ola', 'taxi', 'auto']), widen('doctor ne kya kaha tha', ['clinic', 'hospital', 'daktar', 'checkup', 'medic', 'appointment', 'prescription', 'diagnos']),
];
let right = 0; const by = {};
for (const [job, asked, go] of cases) { const [ok, got] = await go(); by[job] ??= [0, 0]; by[job][1]++; if (ok) { right++; by[job][0]++; } if (!ok || args.includes('--show')) console.log(`  ${ok ? 'right' : 'WRONG'} ${job} ${JSON.stringify(asked)}: ${JSON.stringify(got)}`); }
console.log(`the short job: ${right} of ${cases.length} right; ${Object.entries(by).map(([k, [r, n]]) => `${k} ${r}/${n}`).join(', ')}`);
if (live) { console.log(`  ${timing(rec.stats)}`); rec.save(); } if (rec.stats.stale) console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`);
process.exit(right < cases.length * 0.9 || rec.stats.stale || rec.stats.stopped ? 1 : 0);
