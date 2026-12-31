// Two things of one name stay two: each with its own hour, its own ring and its own mark, also after two devices have met (docs/decisions/229). What the model says is invented here.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Done } from '../../assistant/src/acting.ts';
import { act } from '../../assistant/src/prompts/act.ts';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine, type Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { meeting } from './meeting.ts';

const D = '2026-12-28', N = '2026-12-29', NAME = 'Water the plants', open: (() => void)[] = []; after(() => { for (const stop of open) stop(); });
type Said = Partial<Done>; type Told = { id: string; line: string; change?: string; state: string; question?: { options: { key: string; label: string }[] } }; type One = { e: Host; heard: Record<string, string>[]; say(text: string, acts: Said[], more?: object): Promise<Told>; tap(id: string, key: string, acts: Said[]): Promise<Told>; stands(): string[]; rings(): Promise<string[]> };
const T = (more: Said): Said => ({ do: 'task', what: NAME, medicine: 'no', ...more }), at = (time: string, day = D): Said => T({ day: day as never, time: time as never }), move = (id: string, more: Said): Said => ({ do: 'move', id, medicine: 'no', ...more });
function device(t: { time: number }): One {
  let next: unknown; const heard: One['heard'] = [], e = createEngine({ clock: () => ++t.time, random: (x) => crypto.getRandomValues(new Uint8Array(x)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job, input) => { if (job !== 'act') return { ok: false, why: 'late' } as never; heard.push(input as never); return { ok: true, out: next } as never; } }); open.push(() => e.stop());
  return { e, heard,
    async say(text, acts, more = {}) { if (!heard.length) await e.run({ do: 'connect', source: 'model', on: true }); next = { acts, sure: true, ...more }; const { id } = await e.say(text); await e.idle(); return await e.once('turn', { id }) as never; },
    async tap(id, key, acts) { next = { acts, sure: true }; await e.run({ do: 'choose', turn: id, key }); await e.idle(); return await e.once('turn', { id }) as never; },
    /** Every open one with its hour, or with its day, and what is done. */
    stands: () => [...e.store.things('task')].map((x) => { const h = e.store.touching(x.id).find((y) => y.act === 'do' && y.thing === x.id); return `${x.state === 'done' ? 'done' : h?.when.start?.slice(5) ?? 'no day'}`; }).sort(),
    async rings() { const a = await new Promise<Agenda>((yes) => { e.agenda(yes); }), all = a.entries.filter((x) => x.title === NAME && x.at < Date.parse(`${N}T23:59:00+05:30`)); assert.equal(new Set(all.map((x) => x.id)).size, all.length); return all.map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(5, 16)); } };
}
const one = (): One => device({ time: Date.parse(`${D}T16:00:00+05:30`) });
/** The same person in two places. They are linked first, and then out of reach of each other until they meet. */
async function two() {
  const t = { time: Date.parse(`${D}T16:00:00+05:30`) }, server = new MemoryServer(() => t.time), m = meeting(), all = await Promise.all([0, 1].map(async () => {
    const d = device(t), kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }, net = { cut: false };
    const v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, later) => { m.heard(call, later); if (net.cut) throw new Offline('cut'); }) }); return { ...d, net, v };
  })), go = async (d: (typeof all)[number]) => { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 1); }); };
  const cut = () => { for (const d of all) d.net.cut = true; }, meet = async () => { for (const d of all) d.net.cut = false; for (let i = 0; i < 4; i++) for (const d of all) await go(d); assert.equal(all[0].e.store.face(), all[1].e.store.face(), 'the same records on both'); };
  await all[0].v.account.begin(server.invite()); await go(all[0]); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); const s = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(s), all[1].v.account.linkHere(s)]); await Promise.all([old.letIn(), fresh.come()]); await meet(); cut();
  return { all, meet, cut };
}

test('a second one of the same name stays beside the first, with its own hour, ring and mark, and it is said that the first stays', async () => {
  for (const [b, stands, rings] of [[at('18:00'), [`12-28T17:00`, `12-28T18:00`], [`12-28T17:00`, `12-28T18:00`]], [at('17:00', N), ['12-28T17:00', '12-29T17:00'], ['12-28T17:00', '12-29T17:00']], [T({}), ['12-28T17:00', 'no day'], ['12-28T17:00']]] as const) {
    const o = one(); await o.say('one', [at('17:00')]); const r = await o.say('and one more', [b]); assert.deepEqual(o.stands(), stands); assert.deepEqual(await o.rings(), rings); assert.match(r.line, /The one today at 17:00 stays as well\./);
    const [first, second] = [...o.e.store.things('task')].sort((x, y) => ((x.made ?? '') < (y.made ?? '') ? -1 : 1)); await o.e.run({ do: 'tick', id: first.id, done: true }); assert.equal(o.e.store.find(first.id)?.state, 'done'); assert.equal(o.e.store.find(second.id)?.state, 'open', 'the mark is of the one that was tapped');
  }
  const both = one(); await both.say('at 5 and at 6', [at('17:00'), at('18:00')]); assert.deepEqual(both.stands(), ['12-28T17:00', '12-28T18:00'], 'in one sentence too');
  const daily = one(); await daily.say('every day at 5', [T({ every: 'day', time: '17:00' as never })]); const r = await daily.say('and today at 6', [at('18:00')]); assert.match(r.line, /The one today at 17:00 stays as well\./); assert.deepEqual(await daily.rings(), ['12-28T17:00', '12-28T18:00', '12-29T17:00']);
  const done = one(); await done.say('one', [at('17:00')]); await done.e.run({ do: 'tick', id: [...done.e.store.things('task')][0].id, done: true }); const again = await done.say('one more', [at('18:00')]); assert.deepEqual(done.stands(), ['12-28T18:00', 'done']); assert.doesNotMatch(again.line, /stays as well/, 'what is done is over');
});
test('a browser gets a ring of its own for each of them, and none takes the place of the other', async () => {
  const o = one(); await o.say('one', [at('17:00')]); await o.say('two', [at('17:00')]); await o.say('three', [at('18:00')]);
  const a = await new Promise<Agenda>((yes) => { o.e.agenda(yes); }), mine = a.entries.filter((x) => x.title === NAME); assert.equal(new Set(mine.map((x) => x.about)).size, 3, 'a name of its own on the screen');
});
test('a sentence that changes the one that is there still changes it, and the hour that is gone is named; Undo brings it back', async () => {
  const o = one(); await o.say('one', [at('17:00')]); const r = await o.say('move it to 6', [move('T1', { day: D as never, time: '18:00' as never })]); assert.deepEqual(o.stands(), ['12-28T18:00']); assert.match(r.line, /is now today at 18:00\. Before, it was today at 17:00\./);
  assert.ok((await o.e.run({ do: 'undo', change: r.change! })).ok); assert.deepEqual(o.stands(), ['12-28T17:00']); assert.deepEqual(await o.rings(), ['12-28T17:00']);
  const same = await o.say('at 5', [move('T1', { day: D as never, time: '17:00' as never })]); assert.deepEqual(o.stands(), ['12-28T17:00'], 'said again it is no second one'); assert.doesNotMatch(same.line, /Before/);
  const day = one(); await day.say('every day at 5', [T({ every: 'day', time: '17:00' as never })]); assert.match((await day.say('at 6 from now on', [move('T1', { time: '18:00' as never })])).line, /Before, it was 17:00\./);
  const fresh = one(); await fresh.say('no day', [T({})]); assert.doesNotMatch((await fresh.say('today at 6', [move('T1', { day: D as never, time: '18:00' as never })])).line, /Before/, 'it had no hour that could be lost'); assert.deepEqual(fresh.stands(), ['12-28T18:00']);
});
test('of two with one name the model is given each with its hour, and where it asks which one, nothing is changed before the tap', async () => {
  const o = one(); await o.say('one', [at('17:00')]); await o.say('two', [at('18:00')]); const q = await o.say('move the plants to 8', [], { sure: false, ask: 'Which one shall move to 20:00?', options: ['The one at 17:00', 'The one at 18:00'] });
  assert.match(o.heard.at(-1)!.open, /T1 Water the plants, 2026-12-28 17:00\nT2 Water the plants, 2026-12-28 18:00/); assert.equal(q.state, 'asking'); assert.deepEqual(q.question?.options.slice(0, 2).map((x) => x.label), ['The one at 17:00', 'The one at 18:00']); assert.deepEqual(o.stands(), ['12-28T17:00', '12-28T18:00']);
  const p = await o.tap(q.id, q.question!.options[1].key, [move('T2', { day: D as never, time: '20:00' as never })]); assert.deepEqual(o.stands(), ['12-28T17:00', '12-28T20:00']); assert.match(p.line, /Before, it was today at 18:00\./); assert.match(o.heard.at(-1)!.before, /Which one shall move to 20:00\?/); assert.equal(o.heard.at(-1)!.said, 'The one at 18:00');
});
test('the instructions say that a second one is a task of its own, and that it is asked where two would fit', () => { assert.match(act, /Two things may have one name\..*is a task or an event of its own, and the one in the list stays/); assert.match(act, /fits two in the list and nothing says which, ask/); });
test('on the page of tasks two of one name that would read the same have their hour, and nothing else gets one', async () => {
  const right = async (o: One) => (await o.e.once('tasks', {})).groups.flatMap((g) => g.rows).map((r) => `${r.name}: ${r.right}`).sort();
  const o = one(); await o.say('one', [at('17:00', N)]); assert.deepEqual(await right(o), [`${NAME}: Tue 29`]);
  await o.say('two', [at('18:00', N)]); await o.say('another', [{ ...at('19:00', N), what: 'Call Asha' }]); assert.deepEqual(await right(o), ['Call Asha: Tue 29', `${NAME}: Tue 29 17:00`, `${NAME}: Tue 29 18:00`]);
  const daily = one(); await daily.say('one', [T({ every: 'day', time: '11:00' as never })]); await daily.say('two', [T({ every: 'day', time: '15:00' as never })]); assert.deepEqual(await right(daily), [`${NAME}: every day 11:00`, `${NAME}: every day 15:00`]);
});
test('told on two devices apart, two of one name are two on both, and a move on one leaves the other alone', async () => {
  const { all: [a, b], meet, cut } = await two(); await a.say('here at 5', [at('17:00')]); await b.say('there at 6', [at('18:00')]); await meet(); for (const d of [a, b]) { assert.deepEqual(d.stands(), ['12-28T17:00', '12-28T18:00']); assert.deepEqual(await d.rings(), ['12-28T17:00', '12-28T18:00']); }
  cut(); await a.say('the first to 7', [move('T1', { day: D as never, time: '19:00' as never })]); const later = [...b.e.store.things('task')].find((x) => b.e.store.touching(x.id).some((h) => h.when.start?.endsWith('18:00')))!; await b.e.run({ do: 'tick', id: later.id, done: true }); await meet(); for (const d of [a, b]) { assert.deepEqual(d.stands(), ['12-28T19:00', 'done']); assert.deepEqual(await d.rings(), ['12-28T19:00']); }
});
