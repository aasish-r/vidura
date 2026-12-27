// The whole table of hours (table.mjs), said for a medicine, a reminder, something weekly and an appointment, and held against what stands in the records. It calls no model and needs no key: where a reader is wanted, one is played.
// node evals/hours/run.mjs [words|phone|reader|several|all] [--show] [--part 1/4]
//   words    every way of saying every hour, as the phone reads it out of a sentence
//   phone    the same in English through the whole engine, with no model: medicine, reminder, weekly, appointment
//   several  two and three hours in one sentence, each written in its own way, and beside them one that leaves open which half of the day it is
//   reader   with a reader who writes the right hour, the hour twelve hours off, or none
// One wrong hour fails the run. A question is no mistake, and neither is a sentence that was kept and not read.
import { createEngine } from '../../packages/engine/src/host.ts';
import { hoursSaid } from '../../packages/assistant/src/dose-alone.ts';
import { all, spoken, written } from './table.mjs';

const args = process.argv.slice(2), what = args.find((a) => !a.startsWith('--') && !a.includes('/')) ?? 'all', show = args.includes('--show'), [nth, of] = (args.find((a) => /^\d\/\d$/.test(a)) ?? '1/1').split('/').map(Number);
const mine = (list) => list.filter((_, i) => i % of === nth - 1), wrong = [], count = {}, add = (set, is) => { (count[set] ??= { right: 0, asked: 0, unread: 0, wrong: 0 })[is]++; };
const NOW = '2026-12-22T09:40', ZONE = '+05:30', A = (a) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...a }), mirror = (at) => `${String((+at.slice(0, 2) + 12) % 24).padStart(2, '0')}${at.slice(2)}`;
/** What stands in the records after one sentence: each day and hour it gives in the six weeks that follow. */
export async function records(text, acts, now = NOW) {
  const e = createEngine({ rules: true, clock: () => Date.parse(`${now}:00${ZONE}`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts: acts.map(A), unsure: 'none' } } : { ok: false, why: 'late' }) });
  await e.run({ do: 'connect', source: 'model', on: !!acts }); const first = await e.say(text), t = acts ? await e.once('turn', { id: first.id }) : first;
  const days = e.store.between('2026-12-22', '2027-01-31').filter((h) => h.when.start?.length > 10).map((h) => h.when.start), tasks = e.store.things('task').filter((x) => x.due?.at || x.at || x.when?.at), rules = e.store.things('rhythm').map((r) => r.rule); e.stop?.(); return { t, days, tasks, rules, all: [...e.store.things('task'), ...e.store.things('rhythm')] };
}
if (process.argv[1]?.endsWith('hours/run.mjs')) {
  if (what === 'words' || what === 'all') for (const x of mine(all())) for (const text of [`BP tablet ${x.lang === 'en' ? 'at ' : ''}${x.said}`, `${x.said} BP tablet`]) {
    const got = hoursSaid(text), is = !got.length ? 'unread' : got.length > 1 || !got[0].includes(x.at) ? 'wrong' : got[0].length > 1 ? 'asked' : 'right'; add(`words ${x.lang}`, is); if (is === 'wrong') wrong.push(`${text}: ${x.at} was meant, ${JSON.stringify(got)}`);
  }
  // Through the whole engine. What stands in the records decides, and never the line.
  const LEAD = [['medicine', 'BP tablet every day at X'], ['medicine', 'X BP tablet'], ['reminder', 'Remind me to call Asha tomorrow at X'], ['weekly', 'Remind me to call Asha every Sunday at X'], ['appointment', 'Dentist on Friday at X']];
  const hold = async (set, text, at, acts) => { const { t, days } = await records(text, acts), got = [...new Set(days.filter((d) => d !== `${NOW}`).map((d) => d.slice(11)))], is = got.length ? (got.length === 1 && got[0] === at ? 'right' : 'wrong') : t.state === 'asking' ? 'asked' : 'unread'; add(set, is); if (is === 'wrong') wrong.push(`${set}: ${text}${acts ? `, read as ${acts[0].time || 'no hour'}` : ''}: ${at} was meant, ${got.join()} | ${t.line ?? t.question?.text}`); };
  // One way of each kind for every hour and minute: the ways are all tried above, and here the roads are.
  const few = (list, n) => { const seen = {}; return list.filter((x) => { const k = `${x.lang} ${x.at}`; seen[k] = (seen[k] ?? 0) + 1; return seen[k] <= n; }); };
  if (what === 'phone' || what === 'all') for (const x of mine(written().filter((x) => x.lang === 'en').concat(spoken().filter((x) => x.lang === 'en')))) for (const [set, lead] of LEAD) await hold(`phone ${set}`, lead.replace(/X/, x.said), x.at);
  if (what === 'reader' || what === 'all') for (const x of mine(few(spoken().filter((_, i) => i % 3 === 0), 1).concat(few(written().filter((_, i) => i % 5 === 0), 1)))) for (const time of [x.at, mirror(x.at), '']) {
    await hold('reader medicine', `BP tablet ${x.said}`, x.at, [{ what: 'BP tablet', time, repeat: 'daily' }]); await hold('reader reminder', `Asha, call, ${x.said}`, x.at, [{ what: 'call Asha', day: 'tomorrow', time }]);
  }
  if (what === 'several' || what === 'all') {
    const ways = written().filter((x) => x.lang === 'en' && !/hours|hrs|noon|midnight/.test(x.said)).concat(spoken().filter((x) => x.lang === 'en')), at = (i) => ways[(i * 7919) % ways.length], glue = [[' and '], [', ', ' and '], [' ', ' '], [', '], [' and at ']];
    for (let i = 0; i < 1500; i++) {
      if (i % of !== nth - 1) continue; const join = glue[i % glue.length], all = Array.from({ length: join.length + 1 }, (_, k) => at(i * 3 + k + 1)), want = [...new Set(all.map((x) => x.at))].sort(), open = i % 4 === 3, text = `BP tablet every day at ${all.map((x, k) => `${k ? join[k - 1] : ''}${x.said}`).join('')}${open ? ' and at 7' : ''}`;
      const { t, rules } = await records(text), got = rules.map((r) => r.at).sort(), is = got.length ? (!open && got.join() === want.join() ? 'right' : 'wrong') : t.state === 'asking' ? 'asked' : 'unread'; add(`several${open ? ', one open' : ''}`, is); if (is === 'wrong') wrong.push(`several: ${text}: ${want.join()} was meant, ${got.join()}`);
    }
  }
  for (const [set, c] of Object.entries(count)) console.log(set.padEnd(24), Object.entries(c).map(([k, n]) => `${k} ${n}`).join(', '));
  // A set in which nothing is read at all has no wrong hour either.
  for (const [set, c] of Object.entries(count)) if (c.right + c.asked < (c.right + c.asked + c.unread) / 2) wrong.push(`${set}: ${c.unread} were not read at all`);
  console.log(`${wrong.length} wrong of ${Object.values(count).flatMap((c) => Object.values(c)).reduce((a, b) => a + b, 0)}`); for (const w of show ? wrong : wrong.slice(0, 40)) console.log(`X ${w}`); process.exit(wrong.length ? 1 : 0);
}
