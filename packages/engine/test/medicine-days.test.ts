// The days on which a medicine rings (#73): the ones that were said and no other. Said on Tuesday 22 December.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin } from './acted.ts';

const T: Act = { do: 'med_set', name: 'Thyroid tablet', times: ['18:00'] }, of = 'Thyroid tablet', DAYS = Array.from({ length: 22 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10)), wd = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay(), on = (...all: number[]) => DAYS.filter((d) => all.includes(wd(d)));
const life = async () => { const l = await begin('2026-12-22T09:40'); return { ...l, days: () => DAYS.filter((d) => l.open(d).length), twice: () => DAYS.filter((d) => l.open(d).length > 1) }; };

test('a medicine rings on the days that were said and on no other', async () => {
  for (const [more, days] of [[{}, DAYS], [{ every: 'day' }, DAYS], [{ every: 'week', on: [1, 4] }, on(1, 4)], [{ on: [1, 2, 3, 4, 5, 6], every: 'week' }, on(1, 2, 3, 4, 5, 6)], [{ every: 'day', each: 2 }, DAYS.filter((_, i) => i % 2 === 0)], [{ until: '2026-12-25' }, DAYS.slice(0, 4)], [{ day: '2026-12-24' }, DAYS.slice(2)], [{ day: '2026-12-26', until: '2026-12-26' }, ['2026-12-26']], [{ every: 'week', on: [2], each: 2 }, ['2026-12-22', '2027-01-05']], [{ every: 'week', on: [1], day: '2026-12-22', until: '2026-12-31' }, ['2026-12-28']]] as [Act, string[]][]) {
    const l = await life(), t = await l.say('x', [{ ...T, ...more }]); assert.deepEqual(l.days(), days, `${JSON.stringify(more)}: ${t.line}`); assert.deepEqual(l.twice(), []); await l.undo(t); assert.deepEqual(l.days(), [], 'and Undo takes them back');
  }
});
test('the same medicine at the same hour, now without Sundays: Sunday is quiet, and no other day changes', async () => {
  const l = await life(); await l.say('x', [T]); await l.say('not on Sundays', [{ do: 'med_set', of, every: 'week', on: [1, 2, 3, 4, 5, 6] }]); assert.deepEqual(l.days(), on(1, 2, 3, 4, 5, 6)); assert.deepEqual(l.twice(), []); await l.say('nine instead', [{ do: 'med_set', of, times: ['21:00'] }]); assert.deepEqual(l.days().slice(1), on(1, 2, 3, 4, 5, 6).slice(1), 'and another hour keeps the days');
});
test('the days were said and the hour was not: nothing rings before it is set, and then on these days', async () => {
  const l = await life(), t = await l.asks('x', [{ do: 'med_set', name: 'Thyroid tablet', every: 'week', on: [1, 4] }]); assert.deepEqual(t.medicines!.rows[0].lacks, ['times']); await l.right(t); assert.deepEqual(l.days(), []); await l.right(t, { key: t.medicines!.rows[0].key, times: ['18:00'] }); assert.deepEqual(l.days(), on(1, 4));
});
test('what fits no field is named on the card, word for word, before it rings', async () => {
  for (const what of ['three times a week', 'unless I fast', 'as long as it hurts']) { const l = await life(), t = await l.asks('x', [{ ...T, what }]); assert.match(JSON.stringify(t.medicines), new RegExp(what)); assert.deepEqual(l.days(), [], 'and nothing is filed meanwhile'); assert.ok((await l.agenda()).entries.some((x) => x.id.startsWith('hour@') && new Date(x.at + 19_800_000).toISOString().slice(11, 16) === '18:00'), 'the question rings at its hour'); }
});
