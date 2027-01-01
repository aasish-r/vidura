// "No yoga next week" never ends yoga, and a yoga that is moved is the one that was named. What the answer says is what stands afterwards, and one Undo puts all of it back (#75, 11 to 13).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Day, dow } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';

const NOW: Day = '2026-12-28';
/** Monday 28 December 2026, noon in India. */
async function person() {
  let clock = Date.parse(`${NOW}T12:00:00+05:30`); const h = hearing(), e = createEngine({ clock: () => clock, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const all = (name = 'Yoga', to: Day = '2027-02-10') => e.ctx().s.between(NOW, to).filter((x) => x.act === 'do' && x.state === 'planned' && (x.text ?? e.store.find(x.thing)?.name) === name);
  return { e, say: (...acts: Said[]) => h.say(e, 'said', ...acts), days: (name?: string) => all(name).map((x) => x.when.day.slice(5)), full: (name?: string, to?: Day) => all(name, to).map((x) => `${x.when.day} ${x.when.start?.slice(11) ?? ''}`).sort(), at: (t: string) => { clock = Date.parse(`${t}:00+05:30`); } };
}
const YOGA: Said = { do: 'event', what: 'Yoga', day: '2026-12-30', time: '19:00', every: 'week', on: [3] }, ALL = ['12-30', '01-06', '01-13', '01-20', '01-27', '02-03', '02-10'], no = (x: Partial<Said> = {}): Said => ({ do: 'drop', of: 'Yoga', ...x }), move = (x: Partial<Said>): Said => ({ do: 'move', of: 'Yoga', ...x });

test('"no yoga" with days of its own takes off those days and leaves the rest, the line says which, and one Undo brings them back', async () => {
  for (const [act, left, line] of [
    [no({ day: '2027-01-04', until: '2027-01-10' }), ALL.filter((d) => d !== '01-06'), 'Yoga is off from Mon 4 Jan, until Sun 10 Jan.'], [no({ day: '2027-01-01', until: '2027-01-31' }), ['12-30', '02-03', '02-10'], 'Yoga is off from Fri 1 Jan, until Sun 31 Jan.'], [no({ until: '2027-01-10' }), ALL.slice(2), 'Yoga is off until Sun 10 Jan.'], [no({ day: '2026-12-30' }), ALL.slice(1), 'Yoga is off Wed 30.'], [no(), [], 'Yoga is off.'],
  ] as const) { const p = await person(); await p.say(YOGA); const t = await p.say(act); assert.deepEqual(p.days(), left, line); assert.equal(t.line, line); await p.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(p.days(), ALL, `${line} And back`); p.e.stop(); }
});
test('no yoga on a day that has none: nothing changes, and nothing is said to have', async () => {
  for (const act of [no({ day: '2026-12-29' }), no({ day: '2027-01-07', until: '2027-01-08' })]) { const p = await person(); await p.say(YOGA); const t = await p.say(act); assert.match(t.line!, /could not change|changed nothing/); assert.equal(t.change, undefined); assert.deepEqual(p.days(), ALL); p.e.stop(); }
});
test('the yoga of the day that was named goes to another hour, the next one to another day, and no other one moves', async () => {
  const at = (d: string, h = '19:00') => `${d.startsWith('12') ? '2026' : '2027'}-${d} ${h}`, plain = ALL.map((d) => at(d));
  for (const [act, want] of [[move({ day: '2027-01-06', time: '20:00' }), plain.map((x) => (x === at('01-06') ? at('01-06', '20:00') : x))], [move({ day: '2026-12-31' }), [at('12-31'), ...plain.slice(1)]], [move({ day: '2026-12-31', time: '08:00' }), [at('12-31', '08:00'), ...plain.slice(1)]], [move({ every: 'week', on: [4] }), ['12-31', '01-07', '01-14', '01-21', '01-28', '02-04'].map((d) => at(d))]] as [Said, string[]][]) { const p = await person(); await p.say(YOGA); const t = await p.say(act); assert.deepEqual(p.full(), want, t.line); await p.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(p.full(), plain); p.e.stop(); }
});
test('of two of one name the one behind the sign is meant, and the other keeps all of its days', async () => {
  const p = await person(); await p.say(YOGA); await p.say({ ...YOGA, what: 'Yoga with Asha', day: '2027-01-01', on: [5], time: '08:00' }); const other = p.full('Yoga with Asha'); await p.say(no({ day: '2027-01-06' })); assert.deepEqual(p.days(), ALL.filter((d) => d !== '01-06')); assert.deepEqual(p.full('Yoga with Asha'), other); await p.say({ do: 'drop', of: 'Yoga with Asha' }); assert.deepEqual(p.days('Yoga with Asha'), []); assert.deepEqual(p.days(), ALL.filter((d) => d !== '01-06'));
});
test('ended for good, what was moved to another day by itself goes with it, and an Undo brings both back', async () => {
  const p = await person(); await p.say(YOGA); await p.e.run({ do: 'move', id: p.e.ctx().s.between('2027-01-06', '2027-01-06').find((x) => x.act === 'do')!.id, day: '2027-02-05' }); const was = p.full(), t = await p.say(no()); assert.deepEqual(p.days(), []); await p.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(p.full(), was);
});
test('an appointment is moved to another day, to another hour, to both, or called off, and one Undo puts it back', async () => {
  for (const [act, want] of [[{ do: 'move', day: '2027-01-02' }, ['2027-01-02 13:00']], [{ do: 'move', day: '2027-01-01', time: '14:00' }, ['2027-01-01 14:00']], [{ do: 'move', day: '2027-01-02', time: '15:00' }, ['2027-01-02 15:00']], [{ do: 'drop' }, []]] as [Said, string[]][]) {
    const p = await person(); await p.say(YOGA); await p.say({ do: 'event', what: 'Lunch', day: '2027-01-01', time: '13:00' }); const t = await p.say({ ...act, of: 'Lunch' }); assert.deepEqual(p.full('Lunch'), want, t.line); assert.deepEqual(p.days(), ALL); await p.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(p.full('Lunch'), ['2027-01-01 13:00']); p.e.stop();
  }
});
test('two days of every month are both kept, each with its hour', async () => {
  for (const act of [{ do: 'task', what: 'Pay the EMI', every: 'month', on: [15, 30], time: '09:00' }, { do: 'event', what: 'Pay the EMI', every: 'month', on: [15, 30], day: '2027-01-15', time: '09:00' }] as Said[]) { const p = await person(); const t = await p.say(act); const want = ['2026-12-30 09:00', '2027-01-15 09:00', '2027-01-30 09:00', '2027-02-15 09:00', '2027-02-28 09:00']; assert.deepEqual(p.full('Pay the EMI', '2027-03-10'), act.day ? want.slice(1) : want); await p.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(p.full('Pay the EMI', '2027-03-10'), []); p.e.stop(); }
});
const roller = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('dice: cancelling never adds a day and never takes one that was not named, a move takes one away and brings one, and each Undo brings all of it back', async () => {
  let did = 0, not = 0; for (let seed = 1; seed <= 120; seed++) {
    const roll = roller(seed), n = (k: number) => Math.floor(roll() * k), p = await person(), on = [...new Set([n(7), n(7)])].sort(), name = 'Yoga', first = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(NOW, i + 1)).find((d) => on.includes(dow(d)))!; await p.say({ ...YOGA, on, day: first }); const log = [`every ${on.join()} from ${first}`];
    for (let k = 0; k < 4; k++) {
      const was = p.full(name), a = addDays(NOW, 1 + n(30)), b = addDays(a, n(12)), d = roll(), day = (x: string) => x.slice(0, 10); if (!was.length) break; let act: Said, want: string[];
      if (d < 0.35) { act = no({ day: a, until: b }); want = was.filter((x) => day(x) < a || day(x) > b); } else if (d < 0.6) { act = no({ day: a }); const at = was.findIndex((x) => day(x) === a); want = was.filter((_, i) => i !== at); }
      else if (d < 0.7) { act = no({ until: b }); want = was.filter((x) => day(x) > b); } else if (was.some((x) => day(x) === a)) { act = move({ day: a, time: '20:30' }); const at = was.findIndex((x) => day(x) === a); want = was.map((x, i) => (i === at ? `${a} 20:30` : x)); } else { act = move({ day: a }); want = [...was.slice(1), `${a} ${was[0].slice(11)}`].sort(); }
      log.push(JSON.stringify(act)); const t = await p.say(act), is = p.full(name); if (!t.change) { assert.deepEqual(is, was, `life ${seed}: ${log.join(' · ')}`); assert.deepEqual(was, want.sort(), `not done, and it could be, life ${seed}: ${log.join(' · ')}: ${t.line}`); not++; continue; }
      did++; assert.deepEqual(is, want.sort(), `life ${seed}: ${log.join(' · ')}: ${t.line}`); if (roll() < 0.4) { assert.ok((await p.e.run({ do: 'undo', change: t.change })).ok); assert.deepEqual(p.full(name), was, `Undo in life ${seed}: ${log.join(' · ')}`); log.push('undo'); }
    } p.e.stop();
  } assert.ok(did > 150 && not > 20, `${did} done, ${not} not`);
});
