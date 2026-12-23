// The whole table of hours (table.mjs), said for a medicine, a reminder, something weekly and an appointment, and held against what stands in the records. It calls no model and needs no key: where a reader is wanted, one is played.
// node evals/hours/run.mjs [words|phone|reader|all] [--show] [--part 1/4]
//   words    every way of saying every hour, as the phone reads it out of a sentence
//   phone    the same in English through the whole engine, with no model: medicine, reminder, weekly, appointment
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
  const e = createEngine({ clock: () => Date.parse(`${now}:00${ZONE}`), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts: acts.map(A), unsure: 'none' } } : { ok: false, why: 'late' }) });
  await e.run({ do: 'connect', source: 'model', on: !!acts }); const first = await e.say(text), t = acts ? await e.once('turn', { id: first.id }) : first;
  const days = e.store.between('2026-12-22', '2027-01-31').filter((h) => h.when.start?.length > 10).map((h) => h.when.start), tasks = e.store.things('task').filter((x) => x.due?.at || x.at || x.when?.at), rules = e.store.things('rhythm').map((r) => r.rule); e.stop?.(); return { t, days, tasks, rules, all: [...e.store.things('task'), ...e.store.things('rhythm')] };
}
if (process.argv[1]?.endsWith('hours/run.mjs')) {
  if (what === 'words' || what === 'all') for (const x of mine(all())) for (const text of [`BP tablet ${x.lang === 'en' ? 'at ' : ''}${x.said}`, `${x.said} BP tablet`]) {
    const got = hoursSaid(text), is = !got.length ? 'unread' : got.length > 1 || !got[0].includes(x.at) ? 'wrong' : got[0].length > 1 ? 'asked' : 'right'; add(`words ${x.lang}`, is); if (is === 'wrong') wrong.push(`${text}: ${x.at} was meant, ${JSON.stringify(got)}`);
  }
}
