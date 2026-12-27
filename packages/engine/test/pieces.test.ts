// Work that was kept from a look stands in pieces. Every verb is shown to every shape, and what stands is read back from the records (proposals 082 and 083; the lead, 26 December).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { instant, keepAhead, lookAhead } from '@vidura/core';
import { IST } from '@vidura/core/demo';
import { begun, DAY } from './begun.ts';

const HOUR = 3_600_000, NAME = 'Meridian website', act = (x: object) => [x];
interface Piece { id: string; act: string; thing?: string; state?: string; when: { day: string; start?: string; minutes?: number } }
/** Monday 28 December, eight in the morning. `several`: 14 hours, Monday 8 and Tuesday 6. `one`: 6 hours on Monday. `ticked`: several, and Monday is done. `none`: a promise of 14 hours that has no hours yet. All are due on Friday 8 January. */
async function shape(kind: 'one' | 'several' | 'ticked' | 'none') {
  const l = await begun(true); l.go(-HOUR); const n = kind === 'one' ? 6 : 14, what = `${NAME}, ${n} hours`;
  if (kind === 'none') { const o = await l.say('Take on the Harbour flyer, 2 hours, due the 8th', act({ do: 'task', what: 'Harbour flyer, 2 hours', until: '2027-01-08' })); await l.say(`${what}, by the 8th`, act({ do: 'task', what, until: '2027-01-08' }), o.id); await l.tap(o.id, 'no'); await l.tap(o.id, 'leave'); } else   // told as what else is promised, so it is work
    { const t = await l.say(`Take on the ${what}, due the 8th`, act({ do: 'task', what, until: '2027-01-08' })); assert.equal((await l.tap(t.id, (await l.see(t.id)).keep!.key)).ok, true); }
  const id = l.e.store.things('task').find((t) => t.name === NAME)!.id; const pieces = (state = 'planned') => ([...l.e.store.haps()] as Piece[]).filter((h) => h.act === 'do' && h.thing === id && h.state === state).map((h) => `${h.when.day.slice(8)} ${h.when.minutes! / 60}h`).sort(); if (kind === 'ticked') await l.e.run({ do: 'tick', id: `plan:${id}:1`, done: true });
  let k = 0;
  return { ...l, id, pieces, task: () => l.e.store.find(id)!, due: () => l.e.store.find(id)!.due?.day,
    /** What a new look says is still to be done of it: what stands in the days ahead, and the room that is kept. In hours. */
    async counted() { const t = await l.say(`Take on the Harbour brochure ${++k}, 10 hours, due the 8th`, act({ do: 'task', what: `Harbour brochure ${k}, 10 hours`, until: '2027-01-08' })), v = await l.see(t.id), sum = v.days.rows.flatMap((d) => [.../Before:([\s\S]*?)After:/.exec(d.spoken)![1].matchAll(/(?:Room for )?Meridian website (?:(one hour)|(\d+) h (\d+) min|(\d+) min|([\d.]+) hours)/g)]).reduce((n, m) => n + (m[1] ? 1 : m[2] ? +m[2] + +m[3] / 60 : m[4] ? +m[4] / 60 : +m[5]), 0); await l.tap(t.id, 'no'); await l.tap(t.id, 'leave'); return Math.round(sum * 100) / 100; } };
}
const SHAPES = ['one', 'several', 'ticked', 'none'] as const, LEFT = { one: 6, several: 14, ticked: 6, none: 14 };

test('asked again on each of the next three days, all that is not done is counted: hours that went by unmarked too', async () => {
  for (const kind of SHAPES) { const l = await shape(kind); assert.equal(await l.counted(), LEFT[kind], `${kind}, the same day`); for (let d = 1; d <= 3; d++) { l.go(DAY); assert.equal(await l.counted(), LEFT[kind], `${kind}, ${d} days later`); } }
});
test('"It fits" is not said of what would only fit without a promise that went by', async () => { const l = await shape('several'); l.go(2 * DAY); const t = await l.say('Take on the Harbour catalogue, 60 hours, due the 8th', act({ do: 'task', what: 'Harbour catalogue, 60 hours', until: '2027-01-08' })), v = await l.see(t.id); assert.doesNotMatch(v.line, /It fits/); assert.equal(v.changes.rows.find((r) => r.id === 'free')!.from, '50'); });

// What stands after each verb: open pieces, done pieces, the last day, and what a new look counts.
const VERBS: { verb: string; stands: Record<(typeof SHAPES)[number], [open: string[], done: string[], due: string | undefined, counted: number]>; do(l: Awaited<ReturnType<typeof shape>>): Promise<unknown> }[] = [
  { verb: 'finish, by a tick on the work', do: (l) => l.e.run({ do: 'tick', id: l.id, done: true }), stands: { one: [[], [], '08', 0], several: [[], [], '08', 0], ticked: [[], ['28 8h'], '08', 0], none: [[], [], '08', 0] } },
  { verb: 'drop, said', do: (l) => l.say(`Drop the ${NAME}`, act({ do: 'drop', what: NAME })), stands: { one: [[], [], '08', 0], several: [[], [], '08', 0], ticked: [[], ['28 8h'], '08', 0], none: [[], [], '08', 0] } },
  { verb: 'move, said', do: (l) => l.say(`Move the ${NAME} to Friday`, act({ do: 'move', what: NAME, day: 'fri' })), stands: { one: [['01 6h'], [], '08', 6], several: [['01 8h', '29 6h'], [], '08', 14], ticked: [['01 6h'], ['28 8h'], '08', 6], none: [['01 14h'], [], '08', 14] } },
  { verb: 'move, by a tap', do: (l) => l.e.run({ do: 'move', id: l.id, day: '2027-01-01' }), stands: { one: [['01 6h'], [], '08', 6], several: [['01 8h', '29 6h'], [], '08', 14], ticked: [['01 6h'], ['28 8h'], '08', 6], none: [['01 14h'], [], '08', 14] } },
  { verb: 'no day, by a tap', do: (l) => l.e.run({ do: 'move', id: l.id, day: null }), stands: { one: [[], [], '08', 6], several: [[], [], '08', 14], ticked: [[], ['28 8h'], '08', 6], none: [[], [], '08', 14] } },
  { verb: 'another last day, said', do: (l) => l.say(`The ${NAME} is due on the 12th now`, act({ do: 'move', what: NAME, until: '2027-01-12' })), stands: { one: [['28 6h'], [], '12', 6], several: [['28 8h', '29 6h'], [], '12', 14], ticked: [['29 6h'], ['28 8h'], '12', 6], none: [[], [], '12', 0] } },
  { verb: 'another length, on its page', do: (l) => l.e.run({ do: 'edit', id: l.id, set: { minutes: 20 * 60 } }), stands: { one: [['28 6h'], [], '08', 20], several: [['28 8h', '29 6h'], [], '08', 20], ticked: [['29 6h'], ['28 8h'], '08', 12], none: [[], [], '08', 20] } },
];
for (const { verb, stands, do: act_ } of VERBS) test(`${verb}: what stands and what is counted, for every shape, and Undo brings all of it back`, async () => {
  for (const kind of SHAPES) {
    const l = await shape(kind), was = [l.pieces(), l.pieces('done'), l.due()], r = await act_(l) as { change?: string }; const [open, done, due, counted] = stands[kind];
    assert.deepEqual(l.pieces(), open, `${kind}: open`); assert.deepEqual(l.pieces('done').filter((x) => done.includes(x)), done, `${kind}: done`); assert.equal(l.due()?.slice(8), due, kind); assert.equal(await l.counted(), counted, `${kind}: counted`);
    if (JSON.stringify([open, was[2]]) === JSON.stringify([was[0], l.due()]) && !r.change) continue; assert.ok(r.change, `${kind}: with an Undo`); await l.e.run({ do: 'undo', change: r.change! }); assert.deepEqual([l.pieces(), l.pieces('done'), l.due()], was, `${kind}: undone`);
  }
});
test('a tick on one piece is that piece, and taken off again it stands as it did', async () => { const l = await shape('several'); await l.e.run({ do: 'tick', id: `plan:${l.id}:1`, done: true }); assert.deepEqual([l.pieces(), l.pieces('done')], [['29 6h'], ['28 8h']]); assert.equal(await l.counted(), 6); await l.e.run({ do: 'tick', id: `plan:${l.id}:1`, done: false }); assert.deepEqual([l.pieces(), l.pieces('done')], [['28 8h', '29 6h'], []]); });
test('who moves one piece of several is told which, and what stays where', async () => {
  for (const model of [true, false]) { const l = await shape('several'); if (!model) await l.e.run({ do: 'connect', source: 'model', on: false }); const t = await l.say(`Move the ${NAME} to Friday`, model ? act({ do: 'move', what: NAME, day: 'fri' }) : []); assert.equal(t.line, 'Fri 1 Jan now holds the 8 hours of today. The rest stays: Tue 29: 6 hours.', String(model)); }
  const l = await shape('several'), d = await l.e.run({ do: 'move', id: l.id, day: '2027-01-01' }); assert.equal(d.line, 'Fri 1 Jan now holds the 8 hours of today. 6 hours stay on Tue 29.');
  const one = await shape('one'), t = await one.say(`Move the ${NAME} to Friday`, act({ do: 'move', what: NAME, day: 'fri' })); assert.equal(t.line, 'Meridian website is now Fri 1 Jan.', 'the whole of it, so it is said as before');
  const u = await l.say(`The ${NAME} is due on the 12th now`, act({ do: 'move', what: NAME, until: '2027-01-12' })); assert.match(u.line!, /^Meridian website, by .*12/);
});
test('hours that were worked are never written over when the rest is laid anew', async () => {
  // "See how it fits" on the work itself, with one piece done and the rest without a day.
  const l = await shape('ticked'); await l.e.run({ do: 'move', id: l.id, day: null }); assert.deepEqual([l.pieces(), l.pieces('done')], [[], ['28 8h']]); const t = l.task(), a = lookAhead({ s: l.e.store, now: instant('2026-12-28T08:30', IST), zone: IST, me: 'me' } as never, [{ id: t.id, name: t.name, minutes: 360, due: '2027-01-08', mine: true }]); keepAhead(l.e.store, 'me', a); assert.deepEqual(l.pieces('done'), ['28 8h']); assert.equal(l.pieces().map((x) => +/ ([\d.]+)h/.exec(x)![1]).reduce((n, x) => n + x, 0), 6);
});
