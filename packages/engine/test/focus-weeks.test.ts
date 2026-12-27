// The offer at the hour of a task, and the two weeks of focus on Time (#191): one quiet question for one stretch, figures first, a sentence only where it is so, and one thing to try.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Happening, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { begin, stop } from './on-now.ts';

const TODAY = '2026-12-22';
async function life(at = `${TODAY}T10:00`) {
  let t = Date.parse(`${at}:00+05:30`); const e = createEngine({ rules: true, clock: () => t, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async () => ({ ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: false });
  const c = e.ctx(), write = (recs: Rec[]) => c.s.commit(c.w.me, recs), later = async (min: number) => { t += min * 60_000; e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 20); }); };
  return { e, write, later, day: () => e.once('day', { day: e.ctx().today }), weeks: async () => (await e.once('time', {})).focus, me: c.w.me, [Symbol.dispose]: () => e.stop() };
}
type Life = Awaited<ReturnType<typeof life>>;
const block = (l: Life, o: Partial<Happening> = {}, role: 'task' | 'rhythm' = 'task'): Rec[] => [{ id: 'k', role, name: 'Meridian deck', by: l.me, via: 'said', made: `${TODAY}T08:00`, ...(role === 'rhythm' ? { rule: { freq: 'day', from: TODAY, at: '10:00', minutes: 90 } } : {}) } as Rec, { id: 'b', act: 'do', by: l.me, via: 'said', thing: 'k', state: 'planned', when: { day: TODAY, start: `${TODAY}T10:00`, minutes: 90 }, effects: [], ...o } as Rec];

test('at the hour of a task one question stands in the day, a tap starts it, and it ends with the stretch', async () => {
  using l = await life(); l.write(block(l)); const o = (await l.day()).begin!; assert.match(o.text, /^Start focus on .*Meridian deck\?$/); assert.equal([...l.e.ctx().s.haps()].filter((h) => h.focus).length, 0, 'nothing starts without a tap');
  assert.ok((await l.e.run({ do: 'focus', id: o.id, how: 'start' })).ok); const v = await l.day(); assert.equal(v.begin, undefined); assert.match(v.focus!.text, /90 minutes to go/); await l.later(100); assert.equal((await l.day()).begin, undefined); assert.equal((await l.day()).focus, undefined);
});
test('once for one stretch: "Not now" is heard, and a focus that was broken off is not asked about again', async () => {
  using l = await life(); l.write(block(l)); await l.e.run({ do: 'focus', id: 'b', how: 'leave' }); assert.equal((await l.day()).begin, undefined); await l.later(20); assert.equal((await l.day()).begin, undefined);
  using m = await life(); m.write(block(m)); await m.e.run({ do: 'focus', id: 'b', how: 'start' }); await m.later(10); stop(m.e); assert.equal((await m.day()).begin, undefined);
});
test('no question for a meeting, a meal, what is short, what is not yet or is over, and none beside a focus', async () => {
  for (const [why, o, role] of [['a routine', {}, 'rhythm'], ['short', { when: { day: TODAY, start: `${TODAY}T10:00`, minutes: 15 } }], ['later', { when: { day: TODAY, start: `${TODAY}T11:00`, minutes: 90 } }], ['over', { when: { day: TODAY, start: `${TODAY}T08:00`, minutes: 60 } }], ['read from a calendar', { via: 'read' }], ['done', { state: 'done' }]] as [string, Partial<Happening>, 'rhythm'?][]) { using l = await life(); l.write(block(l, o, role)); assert.equal((await l.day()).begin, undefined, why); }
  using m = await life(); begin(m.e, 'budget', '12:00'); m.write(block(m)); assert.equal((await m.day()).begin, undefined);
});
/** One focus of an hour on each of the last days, and answers to what pulled. */
const past = (l: Life, days: number, why: (string | undefined)[]): Rec[] => [...Array.from({ length: days }, (_, i): Rec => { const d = addDays(TODAY, -i); return { id: `f${i}`, act: 'do', by: l.me, via: 'said', text: 'deck', state: 'done', when: { day: d, start: `${d}T09:00`, minutes: 60 }, focus: {}, effects: [] } as Rec; }),
  ...why.map((w, i): Rec => { const d = addDays(TODAY, -(i % days)); return { id: `pull:f${i % days}:${i}`, act: 'reading', by: l.me, via: 'said', state: 'done', when: { day: d, start: `${d}T09:${10 + i}` }, effects: [], pull: { focus: `f${i % days}`, app: 'app:x', ...(w && !w.startsWith('own:') ? { why: w } : {}) }, ...(w?.startsWith('own:') ? { pullWords: w.slice(4) } : {}) } as Rec; })];
test('nothing before the first focus, then only figures, and a sentence after two weeks and five answers', async () => {
  using l = await life(); assert.equal(await l.weeks(), undefined); l.write(past(l, 3, ['stuck', 'stuck', 'stuck', 'stuck', 'stuck', undefined])); let w = (await l.weeks())!; assert.deepEqual([w.hours, w.times, w.why?.line, w.try], ['3h', '6 times', undefined, undefined], 'three days are no pattern'); assert.deepEqual(w.why!.bars.map((b) => [b.label, b.text]), [['I got stuck', '5']], 'not answered is no reason');
  using m = await life(); m.write(past(m, 16, ['stuck', 'stuck', 'stuck', 'stuck'])); w = (await m.weeks())!; assert.deepEqual([w.hours, w.why?.line, w.try], ['14h', undefined, undefined], 'four answers are none either');
  using n = await life(); n.write(past(n, 16, ['stuck', 'habit', 'stuck', 'habit', 'break', 'break'])); assert.equal((await n.weeks())!.why?.line, undefined, 'and no reason that is not more than half');
});
test('own words count together, and one thing to try is tried for a week, or left', async () => {
  using l = await life(); l.write(past(l, 16, ['stuck', 'stuck', 'stuck', 'stuck', 'own:Waiting for Neha', 'own:waiting for neha', undefined])); let w = (await l.weeks())!; assert.deepEqual(w.why!.bars.map((b) => b.text), ['4', '2']); assert.equal(w.why!.line, 'You mostly leave when you are stuck.'); assert.equal(w.try!.id, 'stuck');
  const d = await l.e.run({ do: 'focus', id: 'stuck', how: 'try' }); assert.ok(d.line); assert.equal((await l.weeks())!.try, undefined); begin(l.e, 'deck', '11:00'); assert.match((await l.day()).focus!.try!, /first small step/); await l.e.run({ do: 'undo', change: d.change! }); assert.equal((await l.day()).focus!.try, undefined);
  await l.e.run({ do: 'focus', id: 'stuck', how: 'notNow' }); w = (await l.weeks())!; assert.equal(w.try, undefined); assert.equal((await l.day()).focus!.try, undefined);
});
test('what is said there blames nobody and counts no streak', async () => {
  using l = await life(); l.write(past(l, 16, ['habit', 'habit', 'habit', 'habit', 'habit'])); assert.doesNotMatch(JSON.stringify(await l.weeks()), /streak|score|fail|only|should|wasted|distract|better|worse|%/i);
});
