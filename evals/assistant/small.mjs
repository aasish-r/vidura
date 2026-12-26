// The short jobs, a few real answers each: enough to know a prompt works, not enough for a score to mean much.
// node evals/assistant/small.mjs [recorded|live --yes-spend --max-dollars 0.10 --stale] [--show]
import { fileEntry } from '../../packages/assistant/src/background.ts';
import { guess } from '../../packages/assistant/src/guess.ts';
import { mode, recorder, timing } from './live.mjs';
import { phone, world } from './phone.mjs';

const args = process.argv.slice(2), live = mode(args), rec = recorder('small');
if (!live && !rec.exists) { console.log('Nothing is recorded yet, so nothing was checked against a model.'); process.exit(1); }
const h = phone(live ? rec.live(args.includes('--max-dollars') ? +args[args.indexOf('--max-dollars') + 1] : 0.1, args.includes('--stale')) : rec.recorded), raw = async (job, input) => { const r = await h.send(job, input); return r.ok ? r.out : null; };
const titles = world.open.map((t, i) => `T${i + 1} ${t}`).join('\n'), kinds = ['Food', 'Eating out', 'Getting around', 'Home', 'Health', 'Subscriptions', 'Gifts', 'Clothes'].map((name) => ({ id: name, name }));
const match = (words, want) => ['match_thing', words, async () => { const o = await raw('match_thing', { words, things: titles }); const t = world.open[+String(o?.id).slice(1) - 1] ?? ''; return [t === want, t]; }];
const widen = (question, any) => ['widen_search', question, async () => { const o = await raw('widen_search', { question }); return [any.some((w) => o?.words?.some((x) => x.toLowerCase().includes(w))), o?.words]; }];
const file = (shop, want, before = []) => ['file_entry', shop, async () => { const o = await fileEntry({ shop, size: 'small', before }, kinds, h); return [want.includes(o), o]; }];
const guessed = (text, options, past, facts, want) => ['guess', text, async () => { const o = await guess({ text, kind: 'renewal · tv · small', options: options.map((x) => ({ key: x, label: x })) }, past.map((answer) => ({ kind: 'renewal · tv · small', day: '2026-10-01', answer })), facts, h); return [o === want, o]; }];

const cases = [
  match('the tooth appointment', 'Book the dentist'), match('bijli wala payment', 'Pay the electricity bill'), match('the tax papers', 'Investment proofs'), match('travel document', 'Passport form'), match('the thing', ''), match('swimming', ''), match('jogging', 'Morning run'),
  widen('when did I last go to the dentist', ['tooth', 'teeth', 'dant', 'daant', 'dental']), widen('how much on cabs', ['uber', 'ola', 'taxi', 'auto']), widen('doctor ne kya kaha tha', ['clinic', 'hospital', 'daktar', 'checkup', 'medic', 'appointment', 'prescription', 'diagnos']),
  file('Green Leaf Pharmacy', ['Health']), file('Metro Card Recharge', ['Getting around']), file('Shree Balaji Stores', ['Food', 'Home', null]), file('Corner Books', ['Gifts'], ['Corner Books: Gifts', 'Corner Books: Gifts']),
  guessed('Renew the film service for another year?', ['Renew', 'Let it lapse'], ['Let it lapse', 'Let it lapse'], ['Wants to spend less on subscriptions'], 'Let it lapse'),
];
let right = 0; const by = {};
for (const [job, asked, go] of cases) { const [ok, got] = await go(); by[job] ??= [0, 0]; by[job][1]++; if (ok) { right++; by[job][0]++; } if (!ok || args.includes('--show')) console.log(`  ${ok ? 'right' : 'WRONG'} ${job} ${JSON.stringify(asked)}: ${JSON.stringify(got)}`); }
console.log(`short jobs: ${right} of ${cases.length} right; ${Object.entries(by).map(([k, [r, n]]) => `${k} ${r}/${n}`).join(', ')}`);
if (live) { console.log(`  ${timing(rec.stats)}`); rec.save(); } if (rec.stats.stale) console.log(`  ${rec.stats.stale} answers are missing or stale. Record again.`);
process.exit(right < cases.length * 0.9 || rec.stats.stale || rec.stats.stopped ? 1 : 0);
