// Whole lives by dice: whatever is said, answered with a tap, taken back and taken back again, nothing that stands points at something that is gone.
// What a person forgets on purpose is another matter: there the name goes, and what was paid or lent stays without it (forget.test.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { type Id, isThing, type Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const SAY: [string, Act[]][] = [
 ['Dinner with Asha on Friday at eight', [A('event', { what: 'dinner with P1', who: 'P1', day: 'fri', time: '20:00' })]], ['Lent Asha 500', [A('lend', { who: 'P1', amount: '500', day: 'today' })]], ['Asha gave me 200 back', [A('receive', { who: 'P1', amount: '200', day: 'today' })]], ['Remember that Asha is vegetarian', [A('remember', { what: 'P1 is vegetarian', who: 'P1' })]],
 ['Remind me to call the landlord', [A('task', { what: 'call the landlord' })]], ['Water the plants every day at 7 pm', [A('task', { what: 'water the plants', time: '19:00', repeat: 'daily' })]], ['Paid 600 for dinner', [A('spend', { what: 'dinner', amount: '600', day: 'today' })]], ['Paid 1200 at Zara', [A('spend', { what: 'Zara', amount: '1200', day: 'today' })]], ['Got 50,000 salary', [A('receive', { what: 'salary', amount: '50,000', day: 'today' })]],
 ['Save 60,000 for a trip by March', [A('goal', { what: 'trip', amount: '60,000', day: '2027-03' })]], ['Save 5,000 every month for the trip', [A('goal', { what: 'trip', amount: '5,000', repeat: 'monthly', day: 'today' })]], ['Count my headaches', [A('track', { what: 'headaches' })]], ['Headache today', [A('log', { what: 'headaches', day: 'today' })]], ['Weight 64 kg', [A('log', { what: 'weight', amount: '64 kg', day: 'today' })]],
 ['Thyronorm at 6 am every day', [A('task', { what: 'Thyronorm', time: '06:00', repeat: 'daily' })]], ['Note: blue tiles for the trip', [A('note', { what: 'blue tiles for the trip' })]], ['Rent is 22,000 on the 1st', [A('spend', { what: 'rent', amount: '22,000', day: '2027-01-01', repeat: 'monthly' })]],
];
const names = (r: Rec): (Id | null | undefined)[] => isThing(r) ? [r.parent, r.about, r.with, r.holder, r.serves, ...(r.does ?? []).map((x) => x.thing), ...(r.members ?? [])] : [r.thing, r.about, r.with, ...r.effects.filter((x) => x.kind !== 'uses').map((x) => x.thing)];
const loose = (e: Host): string[] => [...e.store.recs.values()].filter((r) => !r.gone).flatMap((r) => names(r).filter((id) => id && e.store.recs.get(id)?.gone).map((id) => `${isThing(r) ? `${r.role} ${r.name}` : `${r.act} ${r.text ?? ''}`} -> ${id}`));
const dice = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('dice over whole lives: nothing that stands points at what an Undo or a better answer took away', async () => {
  let undone = 0, taps = 0;
  for (let seed = 1; seed <= 220; seed++) {
    const roll = dice(seed), pick = <T,>(xs: T[]) => xs[Math.floor(roll() * xs.length)]; let acts: Act[] = [], now = Date.UTC(2026, 11, 17, 5, 0);
    const e = createEngine({ clock: () => (now += 7), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' } }); await e.run({ do: 'connect', source: 'model', on: true });
    const log: string[] = [], changes: string[] = [], asks: Id[] = [];
    // In half of the lives the vault answers somewhere in the middle, and everything said so far gets another number.
    const joins = roll() < 0.5 ? 1 + Math.floor(roll() * 7) : -1;
    for (let i = 0; i < 9; i++) {
      if (i === joins) { e.change(() => { e.store.renumber('zzzzzz', e.store.retold()); }); log.push('the vault answers'); }
      const d = roll(); now += 60_000;
      if (d < 0.55 || !changes.length) { const [w, a] = pick(SAY); acts = a; const t = await e.say(w); if (t.question) asks.push(t.id); if (t.change) changes.push(t.change); log.push(w); }
      else if (d < 0.68 && asks.length) { const t = await e.once('turn', { id: pick(asks) }); if (!t.question?.options.length) continue; const o = pick(t.question.options), r = await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.doesNotMatch(r.line ?? '', /could not write/, `life ${seed}: ${log.join(' · ')} · tap ${o.label}`); if (r.change) changes.push(r.change); taps++; log.push(`tap ${o.label}`); }
      else { const r = await e.run({ do: 'undo', change: pick(changes) }); assert.ok(r.ok, `life ${seed}: ${log.join(' · ')} · undo: ${r.line}`); if (r.change) changes.push(r.change); undone++; log.push('undo'); }
      assert.deepEqual(loose(e), [], `life ${seed}: ${log.join(' · ')}`);
    }
    e.stop();
  }
  assert.ok(undone > 150 && taps > 20, `${undone} undone, ${taps} taps`);
});
