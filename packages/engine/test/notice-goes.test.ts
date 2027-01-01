// A notice that lies on the phone's screen goes when what rang is undone, deleted, done or moved, here or on another device. And one that still stands never goes by itself:
// a tablet whose notice disappears is a tablet that nobody takes. The phone's side of it is `withdrawn` in Rings.kt; `tray` here follows the same rule.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { agenda, medicine } from './medicines.ts';

const ms = (at: string) => Date.parse(`${at}:00+05:30`), D = '2026-12-22', NEXT = '2026-12-23';
function phone(...recs: Rec[]) {
  const t = { now: ms(`${D}T06:00`) }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); if (recs.length) e.change(() => e.store.commit(e.ctx().w.me, recs));
  let plan: Agenda | undefined; const shown = new Map<string, { at: number; key: string }>(), lies = new Map<string, string>(), answered = new Set<string>();
  const ring = () => { for (const x of plan?.entries ?? []) { const key = x.about ?? `#${x.id}`; if (x.at <= t.now && t.now < x.until && !shown.has(x.id) && !answered.has(key) && !x.after) { shown.set(x.id, { at: x.at, key }); lies.set(key, x.title); } } };
  /** The app is opened, or something changed in it: the phone hears the new agenda. */
  const open = async () => { const a = await agenda(e), stands = [...a.entries.map((x) => x.id), ...a.rang.open], last = new Map<string, [string, number]>(); for (const [id, s] of shown) if (s.at >= (last.get(s.key)?.[1] ?? 0)) last.set(s.key, [id, s.at]);
    for (const [key, [id, at]] of last) if (at >= a.rang.since && !stands.some((x) => id === x || id.startsWith(`${x}/`))) lies.delete(key); for (const key of a.over) lies.delete(key); plan = a; ring(); return [...lies.values()].sort(); };
  return { e, open, to: (at: string) => { t.now = ms(at); ring(); }, lies: () => [...lies.values()].sort() };
}
const reminder = async (p: ReturnType<typeof phone>, words = 'Remind me to stretch at 4 pm') => { await p.e.run({ do: 'connect', source: 'model', on: false }); const s = await p.e.say(words); assert.ok(s.change, `${words}: ${s.state}`); await p.open(); return { change: s.change!, id: [...p.e.store.things('task')].find((x) => /stretch/i.test(x.name))!.id }; };
const TELMA = 'telma', dose = (e: Host) => e.store.between(D, D).find((h) => h.act === 'do' && h.state !== 'done' && h.slot)!.id;

const ENDS: [string, (e: Host, r: { change: string; id: string }) => Promise<unknown>][] = [
  ['undone', (e, r) => e.run({ do: 'undo', change: r.change })], ['deleted', (e, r) => e.run({ do: 'forget', id: r.id })],
  ['done', (e, r) => e.run({ do: 'tick', id: r.id, done: true })], ['moved', (e, r) => e.run({ do: 'move', id: r.id, day: D, at: '21:00' })],
];
for (const [what, end] of ENDS) test(`a reminder that rang and is ${what} in the app takes its notice away`, async () => {
  for (const later of [`${D}T16:05`, `${D}T20:30`, `${NEXT}T09:00`]) {                      // at once; when it rings no more; and the next morning
    const p = phone(), r = await reminder(p); p.to(`${D}T16:01`); assert.deepEqual(p.lies(), ['Stretch']); p.to(later); assert.deepEqual(await p.open(), ['Stretch'], `${later}: opened, and nothing done`);
    await end(p.e, r); assert.deepEqual(await p.open(), [], `${what} at ${later}`);
  }
});
test('moved to a later hour it rings there once more, and that notice stays', async () => {
  const p = phone(), r = await reminder(p); p.to(`${D}T16:01`); await ENDS[3][1](p.e, r); assert.deepEqual(await p.open(), []); p.to(`${D}T21:01`); assert.deepEqual(p.lies(), ['Stretch']); assert.deepEqual(await p.open(), ['Stretch']);
});
test('a tablet that rang goes from the screen when it is taken, moved or deleted in the app', async () => {
  const start = async () => { const p = phone(...medicine('Telma', '07:00')); await p.open(); p.to(`${D}T07:05`); assert.equal((await p.open()).length, 1); return p; }, rhythm = (e: Host) => [...e.store.things('rhythm')].find((x) => /telma/i.test(x.name))!.id;
  const ways: [string, (e: Host) => Promise<unknown>][] = [['taken', (e) => e.run({ do: 'tick', id: dose(e), done: true })], ['moved', (e) => e.run({ do: 'move', id: dose(e), day: D, at: '09:00' })], ['deleted', (e) => e.run({ do: 'forget', id: rhythm(e) })], [`"${TELMA} taken"`, (e) => e.say('I took Telma')]];
  for (const [what, way] of ways) { const p = await start(); await way(p.e); assert.deepEqual(await p.open(), [], what); }
});
test('what still has to be taken stays on the screen, however often the app is opened', async () => {
  const p = phone(...medicine('Telma', '07:00'), ...medicine('Pantop', '07:00')); await p.open(); p.to(`${D}T07:05`);
  for (const at of ['07:05', '07:29', '07:31', '09:30', '15:00', '23:30']) { p.to(`${D}T${at}`); assert.equal((await p.open()).length, 2, at); }
  await p.e.run({ do: 'tick', id: dose(p.e), done: true }); assert.equal((await p.open()).length, 1, 'one of the two is still to be taken'); await p.e.run({ do: 'tick', id: dose(p.e), done: true }); assert.deepEqual(await p.open(), [], 'and now none');
});
test('a tablet that was moved away and back is still to be taken, and its notice stays', async () => {
  const p = phone(...medicine('Telma', '07:00')); await p.open(); p.to(`${D}T07:05`); const id = dose(p.e); await p.e.run({ do: 'move', id, day: D, at: '09:00' }); await p.e.run({ do: 'move', id, day: D, at: '07:00' }); assert.equal((await p.open()).length, 1);
});
test('another name, or another thing undone, takes no notice away', async () => {
  const p = phone(), r = await reminder(p), other = await p.e.say('Remind me to call Asha at 5 pm'); await p.open(); p.to(`${D}T16:01`); await p.e.run({ do: 'edit', id: r.id, set: { name: 'Stretch well' } }); await p.e.run({ do: 'undo', change: other.change! }); assert.deepEqual(await p.open(), ['Stretch']);
});
for (const [what, end] of ENDS) test(`said and ${what} on another device, it goes as soon as this one has heard of it`, async () => {
  const p = phone(), far = phone(), r = await reminder(far); p.e.change(() => p.e.store.join(far.e.store.snapshot())); await p.open(); p.to(`${D}T16:01`); far.to(`${D}T16:03`); await end(far.e, r); assert.deepEqual(await p.open(), ['Stretch'], 'not heard yet');
  p.to(`${D}T16:10`); p.e.change(() => p.e.store.join(far.e.store.snapshot())); assert.deepEqual(await p.open(), []);
});
test('an hour that the person gave rings at that very minute, like an alarm; one that Vidura thought of may drift', async () => {
  const of = async (words: string) => { const p = phone(); await p.e.run({ do: 'connect', source: 'model', on: false }); await p.e.say(words); return (await agenda(p.e)).entries.filter((x) => !x.after && !x.id.startsWith('open/')); };
  for (const said of ['Remind me to call Asha at 6 pm', 'Remind me to water the plants every day at 7 am']) { const all = await of(said); assert.ok(all.length > 0 && all.every((x) => x.exact && x.soft && !x.quiet && x.at % 60_000 === 0), said); }
  const own = await of('Pay the electricity bill by Friday'); assert.ok(own.length > 0 && own.every((x) => !x.exact), 'nobody gave it an hour'); assert.ok((await of('Metformin every day at 8 am')).every((x) => x.exact && !x.soft && !x.quiet), 'a tablet rings');
});
