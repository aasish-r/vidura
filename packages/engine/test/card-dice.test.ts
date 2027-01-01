// Dice for the card of a medicine (#192): whatever is changed after whatever, each day rings as the card said, once, and the days before and after it as they did. Invented medicines. `SEED` and `LIVES` in the environment play others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MedicineAct } from '@vidura/assistant';
import { medicineAct } from '../../assistant/src/medicine-act.ts';
import { addDays, type Day, dow } from '@vidura/core';
import { moved } from '../src/commands.ts';
import { createEngine } from './ai.ts';
import { calledOf, fileCard, forNow, later, onRecord, rowsFor } from '../src/medicine-card.ts';

const D = '2026-12-28' as Day, LAST = 40, HOURS = ['06:30', '08:00', '09:00', '13:00', '14:30', '20:00', '21:00', '22:30'], SEED = +(process.env.SEED ?? 192), LIVES = +(process.env.LIVES ?? 150);
const dice = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const DAYS = Array.from({ length: LAST }, (_, i) => addDays(D, i + 1));

test('after any changes in any order each day rings as the card said, no dose twice, and an Undo brings back all of it', async () => {
  let written = 0, refused = 0;
  for (let n = 0; n < LIVES; n++) {
    const r = dice(SEED * 1000 + n), pick = <T>(x: readonly T[]): T => x[Math.floor(r() * x.length)], some = (k: number) => [...new Set(Array.from({ length: k }, () => pick(HOURS)))].sort(), day = (from = 1, to = 25) => addDays(D, from + Math.floor(r() * (to - from)));
    const e = createEngine({ clock: () => Date.parse(`${D}T12:00:00+05:30`), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }), c = () => e.ctx(), log: string[] = [];
    const rings = (): Map<Day, string[]> => { const m = new Map(DAYS.map((d) => [d, [] as string[]])); for (const h of c().s.between(DAYS[0], DAYS.at(-1)!)) if (h.act === 'do' && h.state === 'planned' && h.slot) m.get(h.when.day)?.push(`${h.when.start!.slice(11, 16)} ${c().s.find(h.thing)!.name}`); for (const x of m.values()) x.sort(); return m; };
    const act = (a: Partial<MedicineAct>) => {
      const rows = rowsFor(c(), [medicineAct({ do: 'medicine', how: 'set', ...a })!]), [row] = rows; if (row.lacks.length) return; const before = rings(), face = e.store.face(), recs = fileCard(c(), rows, `said${log.length}`, 'INR'); log.push(JSON.stringify(a)); if (!recs) { refused++; assert.equal(e.store.face(), face); return; } if (!recs.length) return;
      const { now } = row, name = calledOf(row.before ?? now), from = now.from > D ? now.from : D, on = (d: Day) => !now.on.length || now.on.includes(dow(d)), change = e.change(() => e.store.commit(c().w.me, recs, { from: `said${log.length}` })) as unknown as { at: string }; written++;
      const want = new Map([...before].map(([d, was]) => {
        const names = [name, ...(row.how === 'change' ? [calledOf(now)] : [])], ours = (x: string) => names.includes(x.slice(6)), others = was.filter((x) => !ours(x)), mine = was.filter(ours), of = (x: string) => `${x} ${calledOf(now)}`; let is = mine;
        if (row.how === 'end') is = now.until && now.until !== row.before?.until && d <= now.until ? mine : []; else if (row.how === 'pause') is = d < row.pause!.first || (row.pause!.last && d > row.pause!.last) ? mine : mine.filter((x) => !!row.pause!.at && !row.pause!.at.includes(x.slice(0, 5) as never));
        else if (d >= from && (!now.until || d <= now.until)) is = on(d) ? now.times.map(of) : []; else if (d > from && !forNow(row)) is = [];
        return [d, [...others, ...is].sort()] as const;
      }));
      assert.deepEqual([...rings()], [...want], `life ${n}, seed ${SEED}:\n${log.join('\n')}`);
      // Every third one is taken back, and a pause always: what was left out of an old hour is no matter for the next change.
      if (row.how === 'pause' || r() < 0.33) { assert.ok(e.change(() => e.store.undo(change.at, c().w.me))); assert.deepEqual([...rings()], [...before], `Undo in life ${n}:\n${log.join('\n')}`); log.push('undo'); }
    };
    act({ name: 'Telma', times: some(1 + Math.floor(r() * 3)) as never }); act({ name: 'Pan', times: some(1) as never });
    for (let k = 0; k < 6; k++) {
      const all = onRecord(c()).filter((x) => x.of.length); if (!all.length) break; const m = pick(all), a = day(), until = r() < 0.5 ? addDays(a, Math.floor(r() * 9)) : undefined, dates = { ...(r() < 0.6 ? { from: a } : {}), ...(until ? { until } : {}) }, kind = r(), at = { ref: m.sign };
      if (kind < 0.6) act({ how: 'change', ...at, times: some(1 + Math.floor(r() * 3)) as never, ...(r() < 0.25 ? { on: [...new Set([1, 3, Math.floor(r() * 7)])] } : {}), ...dates });
      else if (kind < 0.7) act({ how: 'change', ...at, dose: pick(['1 tablet', '2 tablets']), ...dates }); else if (kind < 0.88) act({ how: 'pause', ...at, from: a, until: until ?? addDays(a, 2), ...(r() < 0.5 ? { times: [pick(m.is.times)] } : {}) }); else act({ how: 'end', ...at, ...(until ? { until } : {}), ...(r() < 0.4 ? { times: [pick(m.is.times)] } : {}) });
    }
    e.stop();
  }
  assert.ok(written > LIVES * 3, `only ${written} were written`); assert.ok(refused < written / 20, `${refused} of ${written + refused} were refused`);
});

test('between midnight and four every card that can be filed is filed, a new one and a change, and each of its hours that is still to come rings', () => {
  // By the calendar it is the 18th already, and the day as lived is still the 17th. What is said for the 17th alone is over, and stays out.
  let filed = 0; for (const now of ['00:00', '00:10', '01:00', '03:55']) for (const was of [undefined, ['21:00'], ['00:30'], ['08:00', '20:00'], ['00:30', '03:30']]) for (const times of [['00:00'], ['00:30'], ['00:30', '12:00'], ['03:30'], ['21:00'], ['04:00']]) for (const more of [{}, { until: '2026-12-20' }, { from: '2026-12-18' }, { from: '2026-12-19' }, { on: [5] }] as Partial<MedicineAct>[]) {
    let at = '2026-12-15T12:00', n = 0; const e = createEngine({ clock: () => Date.parse(`${at}:00+05:30`), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }), c = () => e.ctx();
    const act = (a: Partial<MedicineAct>) => { const rows = rowsFor(c(), [medicineAct({ do: 'medicine', how: 'set', ...a })!]).map((r) => ({ ...r, unsure: [] })), recs = fileCard(c(), rows, `said${++n}`, 'INR'), what = JSON.stringify([now, was, a]); assert.ok(recs, what); e.change(() => e.store.commit(c().w.me, recs)); return { rows, what }; };
    if (was) act({ name: 'Telma', times: was as never }); at = `2026-12-18T${now}`; const { rows: [row], what } = act({ ...(was ? { ref: 'M1', how: 'change' } : { name: 'Telma' }), times: times as never, ...more }); filed++;
    const end = (was && more.until) || '2026-12-24' as Day, want = Array.from({ length: 7 }, (_, i) => addDays('2026-12-18' as Day, i)).filter((d) => d >= (more.from ?? '') && d <= (more.until ?? '9') && (!more.on || more.on.includes(dow(d)))).flatMap((d) => row.now.times.map((t) => `${d}T${t}`)).filter((x) => x > at);
    const is = c().s.between('2026-12-17' as Day, end).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot && h.when.start! > at).map((h) => h.when.start!), late = later(c(), [row]);
    // This night and the day after it may keep a dose of before, and where the first hour of the card gives way to it, the answer says so. From then on it is the card alone.
    assert.deepEqual(is.filter((x) => x > '2026-12-19T04'), want.filter((x) => x > '2026-12-19T04'), what); if (!was) assert.deepEqual(is, want, what); else if (!late.length && want.length) assert.ok(is.includes(want[0]), what); e.stop();
  }
  assert.equal(filed, 4 * 5 * 6 * 5);
});

/** One medicine on an empty app, and what rings of it. */
function telma(times: string[]) {
  const e = createEngine({ clock: () => Date.parse(`${D}T12:00:00+05:30`), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }), c = () => e.ctx(); let n = 0;
  const card = (a: Partial<MedicineAct>) => { const recs = fileCard(c(), rowsFor(c(), [medicineAct({ do: 'medicine', how: 'set', ...a })!]), `said${++n}`, 'INR'); assert.ok(recs?.length, `not filed: ${JSON.stringify(a)}`); e.change(() => e.store.commit(c().w.me, recs, { from: `said${n}` })); };
  const doses = (d: number) => c().s.between(addDays(D, d), addDays(D, d)).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot), rings = (d: number) => doses(d).map((h) => h.when.start!.slice(11, 16)).sort();
  card({ name: 'Telma', times: times as never }); return { e, c, card, doses, rings, ref: () => onRecord(c())[0].sign };
}

test('a single day that was put to another hour follows a new word about it', () => {
  const t = telma(['08:00']), [h] = t.doses(5); t.e.change(() => t.e.store.commit(t.c().w.me, moved(t.c(), h.id, addDays(D, 5), '11:00'), { from: 'moved' })); assert.deepEqual(t.rings(5), ['11:00']);
  t.card({ how: 'change', ref: t.ref(), times: ['09:00'] as never, from: addDays(D, 3) }); assert.deepEqual([2, 4, 5, 6].map(t.rings), [['08:00'], ['09:00'], ['09:00'], ['09:00']]); t.e.stop();
});
test('the hour of today, said again for good, takes the place of what was set from a later day on', () => {
  const t = telma(['08:00']); t.card({ how: 'change', ref: t.ref(), times: ['20:00'] as never, from: addDays(D, 6) }); assert.deepEqual([5, 6].map(t.rings), [['08:00'], ['20:00']]);
  t.card({ how: 'change', ref: t.ref(), times: ['08:00'] as never }); assert.deepEqual([5, 6, 7].map(t.rings), [['08:00'], ['08:00'], ['08:00']]); t.e.stop();
});
test('a dose that was left out stays left out behind a change for some days', () => {
  const t = telma(['08:00']); t.card({ how: 'pause', ref: t.ref(), from: addDays(D, 12), until: addDays(D, 13) }); assert.deepEqual([11, 12, 13, 14].map(t.rings), [['08:00'], [], [], ['08:00']]);
  t.card({ how: 'change', ref: t.ref(), times: ['10:00'] as never, from: addDays(D, 3), until: addDays(D, 5) }); assert.deepEqual([2, 3, 5, 6, 12, 13, 14].map(t.rings), [['08:00'], ['10:00'], ['10:00'], ['08:00'], [], [], ['08:00']]); t.e.stop();
});
