// Whole lives by dice: whatever is said, answered with a tap, taken back and taken back again, nothing that stands points at something that is gone.
// What a person forgets on purpose is another matter: there the name goes, and what was paid or lent stays without it (forget.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Id, isThing, type Rec } from '@vidura/core';
import { createEngine, type Host } from '../src/host.ts';
import { out, type Said } from './read-as.ts';

const ASHA = { who: 'Asha' }, FRI = '2026-12-18';
/** What is about something on record is a remark where that does not stand there. */
const SAY: [string, Said[]][] = [
  ['Dinner with Asha on Friday at eight', [{ do: 'event', what: 'Dinner with Asha', ...ASHA, day: FRI, time: '20:00' }]], ['Lent Asha 500', [{ do: 'lend', ...ASHA, sum: '500' }]], ['Asha gave me 200 back', [{ do: 'receive', ...ASHA, sum: '200', kind: 'back' }]], ['Remember that Asha is vegetarian', [{ do: 'remember', what: 'Asha is vegetarian', ...ASHA }]],
  ['Remind me to call the landlord', [{ do: 'task', what: 'Call the landlord' }]], ['Water the plants every day at 7 pm', [{ do: 'task', what: 'Water the plants', time: '19:00', every: 'day' }]], ['Paid 600 for dinner', [{ do: 'spend', what: 'Dinner', sum: '600' }]], ['Paid 1200 at Zara', [{ do: 'spend', what: 'Zara', sum: '1200' }]], ['Got 50,000 salary', [{ do: 'receive', what: 'Salary', sum: '50000' }]],
  ['Save 60,000 for a trip by March', [{ do: 'goal', what: 'Trip', sum: '60000', until: '2027-03-31' }]], ['Save 5,000 every month for the trip', [{ do: 'goal', what: 'Trip', sum: '5000', every: 'month' }]], ['Count my headaches', [{ do: 'track', what: 'Headaches' }]], ['Headache today', [{ do: 'log', what: 'Headaches' }]], ['Weight 64 kg', [{ do: 'log', what: 'Weight', n: 64, unit: 'kg' }]],
  ['Thyronorm at 6 am every day', [{ do: 'med_set', name: 'Thyronorm', times: ['06:00'], every: 'day' }]], ['Note: blue tiles for the trip', [{ do: 'note', what: 'Blue tiles for the trip' }]], ['Rent is 22,000 on the 1st', [{ do: 'spend', what: 'Rent', sum: '22000', day: '2027-01-01', every: 'month' }]], ['Rent is 24,000 now', [{ do: 'spend', what: 'Rent', sum: '24000', day: '2027-01-01', every: 'month' }]],
  ['Move the plants to Saturday', [{ do: 'move', of: 'Water the plants', day: '2026-12-19' }]], ['Called the landlord', [{ do: 'done', of: 'Call the landlord' }]], ['Cancel the dinner', [{ do: 'drop', of: 'Dinner with Asha' }]], ['Dinner 300, Asha owes me half', [{ do: 'spend', what: 'Dinner', sum: '300' }, { do: 'lend', ...ASHA, sum: '300/2', kind: 'share' }]], ['Asha gave me 100', [{ do: 'spend', what: 'Tea', sum: '300' }, { do: 'receive', ...ASHA, sum: '100' }]],
];
const names = (r: Rec): (Id | null | undefined)[] => isThing(r) ? [r.parent, r.about, r.with, r.holder, r.serves, ...(r.does ?? []).map((x) => x.thing), ...(r.members ?? [])] : [r.thing, r.about, r.with, ...r.effects.filter((x) => x.kind !== 'uses').map((x) => x.thing)];
/** A day of something that came again, left out or moved, may stay behind when all of it is taken back. It stands on no day and rings no more, and it leaves with the tidying. */
const nowhere = (e: Host, r: Rec): boolean => !isThing(r) && !!r.slot && !e.store.between(r.when.day, r.when.day).some((x) => x.id === r.id && x.state !== 'skipped');
const loose = (e: Host): string[] => [...e.store.recs.values()].filter((r) => !r.gone && !nowhere(e, r)).flatMap((r) => names(r).filter((id) => id && e.store.recs.get(id)?.gone).map((id) => `${isThing(r) ? `${r.role} ${r.name}` : `${r.act} ${r.text ?? ''}`} -> ${id}`));
const dice = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('dice over whole lives: nothing that stands points at what an Undo or a better answer took away', async () => {
  let undone = 0, taps = 0;
  for (let seed = 1; seed <= 220; seed++) {
    const roll = dice(seed), pick = <T,>(xs: T[]) => xs[Math.floor(roll() * xs.length)]; let acts: Said[] = [], now = Date.UTC(2026, 11, 17, 5, 0);
    const e = createEngine({ clock: () => (now += 7), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job, input) => (job === 'act' ? { ok: true, out: out(input && (input as { open?: string }).open !== undefined && acts.some((a) => a.of && !new RegExp(`^T\\d+ ${a.of}(?:,|$)`, 'm').test((input as { open: string }).open)) ? [{ do: 'words', what: 'x' }] : acts, input) } as never : { ok: false, why: 'late' }) }); await e.run({ do: 'connect', source: 'model', on: true });
    const log: string[] = [], changes: string[] = [], asks: Id[] = [];
    // In half of the lives the vault answers somewhere in the middle, and everything said so far gets another number.
    const joins = roll() < 0.5 ? 1 + Math.floor(roll() * 7) : -1;
    for (let i = 0; i < 9; i++) {
      if (i === joins) { e.change(() => { e.store.renumber('zzzzzz', e.store.retold()); }); log.push('the vault answers'); }
      const d = roll(); now += 60_000;
      if (d < 0.55 || !changes.length) { const [w, a] = pick(SAY); acts = a; const t = await e.say(w); if (t.medicines) { const m = await e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1' }] }); if (m.change) changes.push(m.change); taps++; } else if (t.question) asks.push(t.id); if (t.change) changes.push(t.change); log.push(w); }
      else if (d < 0.68 && asks.length) { const t = await e.once('turn', { id: pick(asks) }); if (!t.question?.options.length) continue; const o = pick(t.question.options), r = await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.doesNotMatch(r.line ?? '', /could not write/, `life ${seed}: ${log.join(' · ')} · tap ${o.label}`); if (r.change) changes.push(r.change); taps++; log.push(`tap ${o.label}`); }
      else { const r = await e.run({ do: 'undo', change: pick(changes) }); assert.ok(r.ok, `life ${seed}: ${log.join(' · ')} · undo: ${r.line}`); if (r.change) changes.push(r.change); undone++; log.push('undo'); }
      assert.deepEqual(loose(e), [], `life ${seed}: ${log.join(' · ')}`);
    }
    e.stop();
  }
  assert.ok(undone > 150 && taps > 20, `${undone} undone, ${taps} taps`);
});
