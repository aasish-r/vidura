// A change of something that repeats, by dice: a task and a medicine go one way (docs/decisions/255). What should ring is worked out here in the plainest way, day by day, and compared with what stands on record.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Clock, type Day, dayNo, dow } from '@vidura/core';
import { type Act, life } from './acted.ts';

const D = '2027-01-04' as Day, N = 40, RUNS = Number(process.env.RUNS ?? 60), SEED = Number(process.env.SEED ?? 1);
const dice = (seed: number) => { let x = seed * 2_654_435_761 >>> 0 || 1; const next = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; return { n: (k: number) => Math.floor(next() * k), of: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] }; };
const HOURS = ['07:00', '09:00', '13:00', '18:00', '21:00', '23:00'] as Clock[];
type Days = { every?: 'day' | 'week'; on?: number[]; each?: number };
const falls = (p: Days, from: Day, d: Day): boolean => (p.on ? p.on.includes(dow(d)) : (dayNo(d) - dayNo(from)) % (p.each ?? 1) === 0);

for (const pill of [true, false]) test(`${pill ? 'a medicine' : 'a task'} that repeats rings at the hours of each day that were said last, once each, after any changes`, async () => {
  let did = 0; for (let seed = SEED; seed < SEED + RUNS; seed++) {
    const d = dice(seed), l = await life(`${D}T12:00`), name = pill ? 'Zorvex' : 'Water the plants', days: Days = d.of([{}, { every: 'week', on: [1, 4] }, { every: 'day', each: 2 }] as Days[]), trail: string[] = [], kind = { medicine: pill ? 'yes' as const : 'no' as const };
    /** Every day with its hours. Today only what is still to come. */
    const plan = new Map<Day, Set<Clock>>(), all = Array.from({ length: N }, (_, i) => addDays(D, i)), put = (day: Day, hs: Clock[]) => { plan.set(day, new Set(hs.filter((t) => day > D || t > '12:00'))); };
    const say = async (act: Act) => { trail.push(JSON.stringify(act)); const t = await l.say(trail.at(-1)!, [{ ...act, ...kind }]); assert.ok(t.state === 'done' || /stands already/.test(t.line ?? ''), `${seed}: ${trail.join(' / ')}: ${t.state} ${t.line} ${t.question?.text}`); did++; };
    const first = [...new Set(pill ? [d.of(HOURS), d.of(HOURS)] : [d.of(HOURS)])].sort(); let hours = first; const from = first.every((t) => t <= '12:00') && days.each ? addDays(D, 1) : D;
    // Two hours of which one is over today are counted from different days: each from its own.
    if (days.each && first.some((t) => t <= '12:00') && first.some((t) => t > '12:00')) continue;
    await say(pill ? { do: 'task', name, times: first, ...days } : { do: 'task', what: name, time: first[0], ...(days.every ? days : { every: 'day' }) }); for (const x of all) put(x, falls(days, from, x) ? first : []);
    for (let i = 0; i < 4; i++) {
      const a = d.n(20), x = addDays(D, a), y = addDays(x, d.n(5)), live = (day: Day) => (plan.get(day)?.size ?? 0) > 0, now = d.of(HOURS), of = { of: name };
      if (![...plan.values()].some((s) => s.size)) break; const what = d.n(6);
      if (what === 0) { const was = [...plan.get(D)!]; await say({ do: 'move', ...of, ...(pill ? { times: [now] } : { time: now }) }); for (const day of all) if (live(day)) put(day, [now]); hours = [now]; if (now <= '12:00' && was.length) { /* an hour that is over today takes nothing of tonight: one that was there stays */ const today = l.e.store.between(D, D).filter((h) => h.act === 'do' && h.slot && h.state === 'planned').map((h) => h.when.start!.slice(11, 16) as Clock); assert.ok(today.length <= 1 && today.every((x) => was.includes(x)), `${seed}: ${trail.join(' / ')}: ${today}`); put(D, today); } }
      else if (what === 1 && a > 0) { await say({ do: 'move', ...of, ...(pill ? { times: [now] } : { time: now }), from: x }); for (const day of all) if (day >= x && live(day)) put(day, [now]); hours = [...new Set([...hours, now])]; }
      else if (what === 2 && a > 0 && hours.length === 1 && live(x)) { await say({ do: 'move', ...of, time: now, day: x, until: y > x ? y : addDays(x, 1) }); for (const day of all) if (day >= x && day <= (y > x ? y : addDays(x, 1)) && live(day)) put(day, [now]); }
      else if (what === 3) { const z = y > x ? y : addDays(x, 1); await say({ do: 'drop', ...of, day: x, until: z }); for (const day of all) if (day >= x && day <= z) plan.set(day, new Set()); }
      else if (what === 4 && a > 0) { await say({ do: 'drop', ...of, from: x }); for (const day of all) if (day >= x) plan.set(day, new Set()); break; }
      else { const before = new Map(plan), t = await l.say('away', [{ do: 'drop', ...of, ...kind }]); await l.undo(t); trail.push('dropped, and undone'); assert.deepEqual([...plan], [...before]); }
      const is = l.e.store.between(D, addDays(D, N - 1)).filter((h) => h.act === 'do' && h.slot && h.state === 'planned' && h.when.start! > `${D}T12:00`).map((h) => h.when.start!.slice(0, 16)).sort(), want = all.flatMap((day) => [...plan.get(day)!].map((t) => `${day}T${t}`)).sort(); assert.deepEqual(is, want, `${seed}: ${trail.join(' / ')}`);
    }
  }
  assert.ok(did > RUNS, `only ${did} changes`);
});
