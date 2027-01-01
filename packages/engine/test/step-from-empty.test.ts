// Who writes the records that the coach and the sealed guess read? The person, by saying things: both walks begin on an empty app (#128, decision 210).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, at = (d: string, h: string) => Date.parse(`${d}T${h}:00+05:30`);
async function empty(from: string) {
  let now = at(from, '10:00'), acts: object[] = []; const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (job === 'understand' && acts.length ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  return { e, go: async (d: string, h = '10:00') => { now = at(d, h); e.tick(); await e.idle(); }, async say(words: string, a: object) { acts = [a]; now += 60_000; const t = await e.say(words); await e.idle(); return t; }, bell: () => e.once('bell', {}) };
}
test('from an empty app: an aim is said, days are said, a step is offered, taken on, and asked about in the evening', async () => {
  const l = await empty('2026-12-01'); let t = await l.say('Deep work 3 hours a day by 31 January', { do: 'goal', what: 'deep work', amount: '3h', until: '2027-01-31' }); assert.equal(t.state, 'done');
  for (let i = 1; i <= 14; i++) { await l.go(`2026-12-${String(i).padStart(2, '0')}`, i % 2 ? '12:00' : '18:00'); t = await l.say(`deep work ${i % 2 ? 2 : 1} hours`, { do: 'log', what: 'deep work', amount: `${i % 2 ? 2 : 1}h` }); }
  await l.go('2026-12-15'); const row = (await l.bell()).tasks.find((x) => /one small step/.test(x.name)); assert.ok(row, JSON.stringify((await l.bell()).tasks)); const id = (row.go as { id: string }).id, v = await l.e.once('line', { id }); assert.ok(v.offer!.ideas.length > 0);
  const d = await l.e.run({ do: 'answer', id: v.offer!.id, key: v.offer!.ideas[0].key }); assert.equal(d.ok, true); await l.go('2026-12-15', '20:30'); const asks = (await l.e.once('day', { day: '2026-12-15' })).asks; assert.equal(asks?.[0].text, 'Was it kept today?');
});
test('from an empty app: a subscription is said with its sum, and three days before it comes it is asked about', async () => {
  const l = await empty('2026-12-01'), t = await l.say('Hotstar 1499 every year on 18 December', { do: 'spend', what: 'Hotstar', amount: '1499', day: '2026-12-18', repeat: 'yearly' }); assert.equal(t.state, 'done', t.line); await l.go('2026-12-14'); assert.equal((await l.bell()).questions.length, 0);
  await l.go('2026-12-15'); const q = (await l.bell()).questions[0]; assert.match(q.title, /^Hotstar renews on .*18.*1,?499/); await l.e.run({ do: 'answer', id: q.id, key: 'way:1' }); assert.match((await l.bell()).questions[0].title, /^You let Hotstar go\. Cancel it there/);
});
