// Two medicines in one breath that must not borrow from each other: whose it is, and at what hour (#114, point 2). On Wednesday 23 December at 15:26.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

type Some = Partial<Act> & Pick<Act, 'what'>;
const LAST = '2027-01-20';
/** `acts`: what the reader made of it. Without them no model is asked. */
async function tell(said: string, acts?: Some[], known: Rec[] = []) {
  let first = true; const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const e = createEngine({ clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: first ? [act({ do: 'note', what: 'a first line' })] : acts!.map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  if (known.length) e.change(() => e.store.commit('meera', known)); await e.run({ do: 'connect', source: 'model', on: !!acts }); await e.say('Note: a first line'); first = false; let { id } = await e.say(said); await e.idle();
  /** Every name with its hour, and on how many of the coming 28 days it stands: "Telma H 21:00 x4". */
  const stands = () => { const all = new Map<string, number>(); for (const x of e.store.between('2026-12-24', LAST)) { const n = x.thing && x.state === 'planned' ? e.store.find(x.thing)?.name : undefined; if (n) { const k = `${n} ${(x.when.start ?? '').slice(11, 16)}`.trim(); all.set(k, (all.get(k) ?? 0) + 1); } } return [...all].map(([k, n]) => `${k} x${n}`).sort(); };
  const asked: string[] = [], turn = () => e.once('turn', { id });
  /** Yes to each question that has a yes; `hour` is typed where one is asked for. */
  const yes = async (hour?: string) => { for (let i = 0; i < 6; i++) { const q = (await turn()).question; if (!q || q.options.every((o) => o.key === 'once')) return; asked.push(q.text); if (q.options.some((o) => o.key === 'right')) await e.run({ do: 'choose', turn: id, key: 'right' }); else if (hour) { ({ id } = await e.say(hour)); hour = undefined; } else return; await e.idle(); } assert.fail(`it asks without end: ${asked.join(' / ')}`); };
  return { stands, yes, asked, turn };
}
const daily = (what: string, time: string, m: Partial<Act> = {}): Some => ({ what, time: time as Act['time'], repeat: 'daily', ...m }), sundays = (what: string, time: string): Some => ({ what, time: time as Act['time'], repeat: 'weekly', day: 'sun' });

test("beside Amma's tablet my own stays my own, however it was read, and Amma's keeps its days", async () => {
  for (const [hers, mine] of [['Telma', 'Telma H'], ['Thyronorm', 'Metformin'], ['Telma', 'Telma']]) for (const turned of [false, true]) {
    const a = `Amma's ${hers} every day at 8 pm`, b = `my ${mine} every Sunday at 9 pm`, said = `Take ${turned ? b : a} and ${turned ? a : b}`, want = [`Amma's ${hers} 20:00 x28`, `${mine} 21:00 x4`].sort();
    const readings: (Some[] | undefined)[] = [undefined, [daily(hers, '20:00', { who: 'Amma' }), sundays(mine, '21:00')], [daily(`Amma's ${hers}`, '20:00'), sundays(mine, '21:00')]];
    for (const acts of readings) { const t = await tell(said, turned ? acts?.toReversed() : acts); await t.yes(); assert.deepEqual(t.stands(), want, `${said} ${JSON.stringify(acts)}: ${t.asked.join(' / ')}`); }
  }
});
test("where only the first is called Amma's and the second is not called mine, nothing here makes it mine", async () => {
  const t = await tell("Take Amma's Telma every day at 8 am and Telma every Sunday at 9 pm"); await t.yes(); assert.ok(!t.stands().some((x) => x.startsWith('Telma ')), t.stands().join());
});
test('an hour that may be meant for both still is', async () => {
  for (const said of ['Take Metformin every day and Telma every day at 9 am', 'Take Metformin and Telma every day at 9 am']) { const t = await tell(said, [daily('Metformin', '09:00'), daily('Telma', '09:00')]); await t.yes(); assert.deepEqual(t.stands(), ['Metformin 09:00 x28', 'Telma 09:00 x28'], said); }
});
test("the hour of one person's tablet is never lent to the other: it is asked for", async () => {
  for (const [said, hers, own] of [["Take Amma's Telma every day at 9 am and my Metformin every day", "Amma's Telma 09:00 x28", 'Metformin'], ["Take my Telma every day at 9 am and Amma's Metformin every day", 'Telma 09:00 x28', "Amma's Metformin"]] as const) {
    const theirs = said.startsWith("Take Amma's"), t = await tell(said, [daily('Telma', '09:00', theirs ? { who: 'Amma' } : {}), daily('Metformin', '09:00', theirs ? {} : { who: 'Amma' })]), name = `${said}: ${t.stands().join()}`;
    assert.ok(!t.stands().some((x) => x.startsWith(own)), name); await t.yes('10 pm'); assert.deepEqual(t.stands(), [hers, `${own} 22:00 x28`].sort(), `${said}: ${t.asked.join(' / ')}`);
  }
});
test('one day and no hour, beside the tablet of another person: it is asked about and never a silent line', async () => {
  for (const [said, one, two] of [["Take my Vitamin D every day at 9 am and Amma's Vitamin B12 tomorrow", daily('Vitamin D', '09:00'), { what: 'Vitamin B12', who: 'Amma', day: 'tomorrow' }], ["Take Amma's Vitamin D and my Vitamin B12 tomorrow", { what: 'Vitamin D', who: 'Amma', day: 'tomorrow' }, { what: 'Vitamin B12', day: 'tomorrow' }]] as [string, Some, Some][]) {
    const t = await tell(said, [one, two]), q = (await t.turn()).question; assert.ok(q, `${said}: nothing is asked`); assert.ok(!t.stands().some((x) => !/\d\d:\d\d/.test(x)), `${said}: ${t.stands().join()}`);
  }
});
