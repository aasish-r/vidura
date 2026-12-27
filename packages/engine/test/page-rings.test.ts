// What the pages show with an hour ahead of it is what the phone is told to ring, no less and no more. Whole lives by dice: said, tapped, moved, ticked, taken back, with hours and days going by.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Happening, type Id, isDose, isThing } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const SAY: [string, Act[]][] = [
 ['Dinner with Asha on Friday at eight', [A('event', { what: 'dinner with P1', who: 'P1', day: 'fri', time: '20:00' })]], ['Lent Asha 500', [A('lend', { who: 'P1', amount: '500', day: 'today' })]], ['Asha gave me 200 back', [A('receive', { who: 'P1', amount: '200', day: 'today' })]], ['Remember that Asha is vegetarian', [A('remember', { what: 'P1 is vegetarian', who: 'P1' })]],
 ['Remind me to call the landlord', [A('task', { what: 'call the landlord' })]], ['Water the plants every day at 7 pm', [A('task', { what: 'water the plants', time: '19:00', repeat: 'daily' })]], ['Remind me to call the bank tomorrow at 5 pm', [A('task', { what: 'call the bank', day: 'tomorrow', time: '17:00' })]], ['Move the bank to Saturday', [A('move', { what: 'call the bank', day: 'sat' })]], ['Move the bank to 6 pm', [A('move', { what: 'call the bank', time: '18:00' })]], ['Move the plants to 8 pm', [A('move', { what: 'water the plants', time: '20:00' })]], ['Move the tablet to 7 am', [A('move', { what: 'Thyronorm', time: '07:00' })]], ['Called the bank', [A('done', { what: 'call the bank', day: 'today' })]], ['Forget the plants', [A('drop', { what: 'water the plants' })]], ['Stop Thyronorm', [A('drop', { what: 'Thyronorm' })]], ['Took my Thyronorm', [A('log', { what: 'Thyronorm', day: 'today' })]], ['Remind me to buy milk', [A('task', { what: 'buy milk' })]], ['Telma at 9 pm every day', [A('task', { what: 'Telma', time: '21:00', repeat: 'daily' })]], ['Gym every Monday at 7 am', [A('task', { what: 'gym', day: 'mon', time: '07:00', repeat: 'weekly' })]],
 ['Paid 600 for dinner', [A('spend', { what: 'dinner', amount: '600', day: 'today' })]], ['Paid 1200 at Zara', [A('spend', { what: 'Zara', amount: '1200', day: 'today' })]], ['Got 50,000 salary', [A('receive', { what: 'salary', amount: '50,000', day: 'today' })]],
 ['Save 60,000 for a trip by March', [A('goal', { what: 'trip', amount: '60,000', day: '2027-03' })]], ['Save 5,000 every month for the trip', [A('goal', { what: 'trip', amount: '5,000', repeat: 'monthly', day: 'today' })]], ['Count my headaches', [A('track', { what: 'headaches' })]], ['Headache today', [A('log', { what: 'headaches', day: 'today' })]], ['Weight 64 kg', [A('log', { what: 'weight', amount: '64 kg', day: 'today' })]],
 ['Thyronorm at 6 am every day', [A('task', { what: 'Thyronorm', time: '06:00', repeat: 'daily' })]], ['Note: blue tiles for the trip', [A('note', { what: 'blue tiles for the trip' })]], ['Rent is 22,000 on the 1st', [A('spend', { what: 'rent', amount: '22,000', day: '2027-01-01', repeat: 'monthly' })]],
];

const dice = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Both sides as lines, "2026-12-18T19:00 Water the plants", for the next six days. A tablet stands without its name, as on a locked phone. An appointment has its row and rings nowhere, and so has a payment. */
async function both(e: Host): Promise<{ page: string[]; phone: string[] }> {
  const c = e.ctx(), soon = addDays(c.today, 6), local = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(0, 16), page = new Set<string>(), phone = new Set<string>();
  const { entries } = await new Promise<Agenda>((yes) => { e.agenda(yes); });
  for (const x of entries) { const at = local(x.at); if (x.after || !x.about || x.about.startsWith('hour@') || at <= c.now || at.slice(0, 10) > soon) continue; if (x.about.startsWith('dose@')) { if (x.id.endsWith('/0')) phone.add(`${at} a tablet`); } else if (x.id.endsWith(`/${at}`)) phone.add(`${at} ${x.title}`); }
  for (let day = c.today; day <= soon; day = addDays(day, 1)) {
    const v = await e.once('day', { day }), there = new Map(c.s.between(day, day).map((h) => [h.id, h]));
    for (const r of [...v.above, ...v.today, ...v.below]) { const h: Happening | undefined = there.get(r.id), t = c.s.find(h?.thing), at = `${day}T${r.time?.from}`; if (!r.time || !h || !t || h.state !== 'planned' || at <= c.now) continue; if (isDose(c.s, h)) page.add(`${at} a tablet`); else if (t.role === 'task' || (t.give !== 'fixed' && !t.does?.length)) page.add(`${at} ${r.name}`); }
  }
  return { page: [...page].sort(), phone: [...phone].sort() };
}
/** The first line of the day against the rows below it: "nothing" is said only when nothing that was asked for is open or to come. */
async function lineIsTrue(e: Host, life: string) {
  const c = e.ctx(), v = await e.once('day', { day: c.today }), there = new Map(c.s.between(c.today, addDays(c.today, 1)).map((h) => [h.id, h])), line = v.line ?? ''; if (!/Nothing is waiting|Nothing else/.test(line)) return;
  const open = [...v.above, ...v.today, ...v.below].filter((r) => { const h = there.get(r.id), t = c.s.find(h?.thing); return h?.state === 'planned' && (!t || t.role === 'task' || t.role === 'rhythm') && !line.startsWith(`${r.name} at `); });
  if (/Nothing is waiting|Nothing else is waiting/.test(line)) assert.deepEqual(open.map((r) => r.name), [], `"${line}" · ${life}`); else assert.deepEqual(open.filter((r) => r.time && `${c.today}T${r.time.from}` > c.now).map((r) => r.name), [], `"${line}" · ${life}`);
}
test('dice over whole lives: what a page shows with an hour is what the phone is told, after every step', async () => {
  let rings = 0, ticks = 0;
  for (let seed = 1; seed <= 160; seed++) {
    const roll = dice(seed), pick = <T,>(xs: T[]) => xs[Math.floor(roll() * xs.length)]; let acts: Act[] = [], now = Date.UTC(2026, 11, 17, 5, 0);
    const e = createEngine({ clock: () => (now += 7), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' } }); await e.run({ do: 'connect', source: 'model', on: true });
    const log: string[] = [], changes: string[] = [], asks: Id[] = [], did = (r: { change?: string }, what: string) => { if (r.change) changes.push(r.change); log.push(what); };
    for (let i = 0; i < 10; i++) {
      const d = roll(), own = [...e.store.things()].filter((t) => t.role === 'task' || t.role === 'rhythm'); now += 60_000;
      if (d < 0.5 || !own.length) { const [w, a] = pick(SAY); acts = a; const t = await e.say(w); if (t.question) asks.push(t.id); did(t, w); }
      else if (d < 0.62 && asks.length) { const t = await e.once('turn', { id: pick(asks) }); if (t.question?.options.length) { const o = pick(t.question.options); did(await e.run({ do: 'choose', turn: t.id, key: o.key }), `tap ${o.label}`); } }
      else if (d < 0.76) { const t = pick(own); ticks++; const done = roll() < 0.7; did(await e.run({ do: 'tick', id: t.id, done }), `${done ? 'done' : 'open again'}: ${t.name}`); }
      else if (d < 0.86) { const t = pick(own.filter((x) => x.state !== 'done')) ?? own[0]; if (t.state !== 'done') did(await e.run({ do: 'move', id: t.id, day: roll() < 0.3 ? null : addDays('2026-12-17', Math.floor(roll() * 6)), ...(roll() < 0.5 ? { at: '15:00' as const } : {}) }), `move ${t.name}`); }
      else if (d < 0.94 && changes.length) did(await e.run({ do: 'undo', change: pick(changes) }), 'undo');
      else { const h = 1 + Math.floor(roll() * 30); now += h * 3_600_000; log.push(`${h} hours`); }
      await lineIsTrue(e, `life ${seed}: ${log.join(' · ')}`); const { page, phone } = await both(e); assert.deepEqual(phone, page, `life ${seed}: ${log.join(' · ')}`); rings += phone.length;
    }
    e.stop();
  }
  assert.ok(rings > 1000 && ticks > 80, `${rings} rings looked at, ${ticks} ticks`);
});
