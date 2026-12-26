// "Forgotten" has to be true also for what a sentence had made and what was taken back: by Undo, or because another device had read the sentence otherwise.
// Looked for word by word in everything a device holds, on both devices, on its disk, and on one that is linked much later.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { History, type Rec, Store } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import * as fc from 'fast-check';
import { idsFrom } from '../src/made-of.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { meeting } from './meeting.ts';
import { type NodeSql, nodeSql, onDisk, whole } from './node-sql.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), DAY = 86_400_000;
/** The word that stands in one sentence and nowhere else. */
const HOLDS = /zorblax/i;
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
interface Dev { e: Host; sql: NodeSql; acts: Act[] | undefined; cut: boolean; go(): Promise<void>; reopen(): void }
async function pair() {
  const t = { time: Date.UTC(2026, 11, 17, 11, 12) }, server = new MemoryServer(() => t.time), m = meeting(); type V = Awaited<ReturnType<Host['vault']>>;
  const make = async (): Promise<{ d: Dev; v: V }> => {
    const d = { acts: undefined, cut: false, sql: nodeSql() } as unknown as Dev, relay: Relay = async (job) => (job === 'understand' && d.acts ? { ok: true, out: { acts: d.acts, unsure: 'none' } } : { ok: false, why: 'offline' });
    d.e = createEngine({ clock: () => (t.time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, sql: d.sql });
    const v = await d.e.vault({ seeds: wallet(), host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, after) => { m.heard(call, after); if (d.cut) throw new Offline('cut'); }) });
    d.go = async () => { await v.go(); await d.e.idle(); }; return { d, v };
  };
  const a = await make(), b = await make(), all = [a.d, b.d]; await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown();
  const link = async (to: { d: Dev; v: V }) => { const secret = newLinkSecret(), [old, fresh] = await Promise.all([a.v.account.linkOther(secret), to.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); };
  await link(b); const meet = async () => { for (const x of all) x.cut = false; for (let i = 0; i < 4; i++) for (const x of all) { await x.go(); await new Promise((r) => { setImmediate(r); }); } assert.equal(new Set(all.map((x) => x.e.store.face())).size, 1, 'the same records on all'); };
  await a.d.e.run({ do: 'connect', source: 'model', on: true }); a.d.e.change(() => a.d.e.store.commit(a.d.e.ctx().w.me, [{ id: 'garden', role: 'project', name: 'Garden', by: a.d.e.ctx().w.me, via: 'said' }] as never)); await meet();   // money is counted for a plan alone (#142)
  /** Days go by, and each device is opened on each of them. */
  const days = async (n: number) => { for (let i = 0; i < n; i += 5) { t.time += Math.min(5, n - i) * DAY; for (const x of all) { x.e.tick(); await x.e.idle(); } await meet(); } };
  const late = async () => { const c = await make(); await link(c); all.push(c.d); await meet(); return c.d; };
  return { a: a.d, b: b.d, t, meet, days, late, all };
}
type Pair = Awaited<ReturnType<typeof pair>>;
/** All that can be read out of it: the records, the history, and the tables on its disk. Not the raw bytes of the file: what SQLite gives up there is a matter of its own. */
const everything = (d: Dev) => `${JSON.stringify(d.e.store.snapshot())}${whole(d.e.store)}${onDisk(d.sql)}${(d.sql.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map(({ name }) => JSON.stringify(d.sql.db.prepare(`SELECT * FROM "${name}"`).all())).join('')}`;
const clean = (d: Dev, why: string) => { const hits = [...d.e.store.recs.values()].filter((r) => HOLDS.test(JSON.stringify(r))); assert.deepEqual(hits, [], why); assert.doesNotMatch(everything(d), HOLDS, why); };
const reply = (d: Dev, id: string) => replyOf(d.e.store.get(id) as never)!;
const ok = async (p: Promise<{ ok: boolean }>, why = '') => { assert.ok((await p).ok, why); };
const said = async (p: Pair, id: string, text: string, acts: Act[]) => { p.a.acts = acts; await p.a.e.say(text, undefined, undefined, id); await p.a.e.idle(); p.a.acts = undefined; await p.meet(); };

const ROWS: [string, Act[]][] = [
  ['Paid 400 for zorblax seeds for the garden', [A('spend', { what: 'zorblax seeds for the garden', amount: '400' })]], ['Remember that zorblax is in the attic', [A('remember', { what: 'zorblax is in the attic' })]], ['Ask the zorblax clinic about the test', [A('task', { what: 'ask the zorblax clinic about the test' })]],
  ['Dinner with Zorblax on Saturday at 8', [A('event', { what: 'dinner with Zorblax', who: 'Zorblax', day: 'sat', time: '20:00' })]], ['Save 5,000 every month for zorblax', [A('goal', { what: 'zorblax', amount: '5,000', repeat: 'monthly' })]], ['Lent Zorblax 2,000', [A('lend', { who: 'Zorblax', amount: '2,000' })]], ['zorblax tablet every day at 6 am', [A('task', { what: 'take zorblax tablet', time: '06:00', repeat: 'daily' })]], ['Paid 400 to the zorblax clinic', [A('spend', { what: 'zorblax clinic', amount: '400' })]],
];
test('said, taken back, and the sentence forgotten: nothing of it is left, at once, on both devices, and on one that is linked later', async () => {
  const p = await pair(); let n = 0;
  for (const [text, acts] of ROWS) {
    const id = `one${n++}`; await said(p, id, text, acts); assert.match(everything(p.b), HOLDS, text); await ok(p.a.e.run({ do: 'undo', change: reply(p.a, id).change! }), text); await p.meet();
    await ok(p.a.e.run({ do: 'forget', id }), text); clean(p.a, `${text}: here, at once`); await p.meet(); clean(p.a, text); clean(p.b, `${text}: on the other device`);
  }
  await p.days(1); clean(await p.late(), 'on a device linked the next day'); for (const d of p.all) clean(d, 'afterwards');
});
test('two devices read one sentence differently, and then it and all that can be seen of it is forgotten: what had been taken off goes too', async () => {
  const pay = A('spend', { what: 'zorblax seeds for the garden', amount: '400' }), task = A('task', { what: 'pay the zorblax clinic' }), known = A('remember', { what: 'zorblax is a clinic' }), event = A('event', { what: 'zorblax visit', day: 'sat', time: '10:00' }), pill = A('task', { what: 'take zorblax tablet', time: '06:00', repeat: 'daily' });
  const p = await pair(); let n = 0;
  for (const [one, two] of [[pay, task], [task, pay], [task, known], [known, task], [event, known], [pay, pay], [pill, pill], [event, event], [known, known]]) for (const who of ['a', 'b'] as const) {
    const id = `two${n++}`, why = `${one.do} and ${two.do}, forgotten on ${who}`; p.a.acts = p.b.acts = undefined; await p.a.e.say('the zorblax thing for the garden, 400 it was, at 6', undefined, undefined, id); await p.meet(); p.a.cut = p.b.cut = true; p.t.time += 90 * 60_000;
    for (const [d, act] of [[p.a, one], [p.b, two]] as const) { d.acts = [act]; d.e.tick(); await d.e.idle(); d.acts = undefined; } await p.meet();
    const d = p[who]; for (const r of [...d.e.store.recs.values()].filter((x) => !x.gone && x.id !== id && HOLDS.test(JSON.stringify(x)))) if (d.e.store.get(r.id)) await ok(d.e.run({ do: 'forget', id: r.id }), why); await ok(d.e.run({ do: 'forget', id }), why); await p.meet();
    for (const x of [p.a, p.b]) clean(x, why);
  }
  await p.days(1); clean(await p.late(), 'on a device linked the next day');
});
test('what is taken back can be brought back for thirty days, whole and on both devices; after that its words are gone everywhere, and only the id is left', async () => {
  for (const [text, acts] of ROWS) {
    const p = await pair(); await said(p, 'one', text, acts); const face = p.a.e.store.face(), made = [...p.a.e.store.recs.values()].filter((r) => !r.gone && r.id !== 'one' && HOLDS.test(JSON.stringify(r))).map((r) => r.id); assert.ok(made.length, text);
    const back = await p.a.e.run({ do: 'undo', change: reply(p.a, 'one').change! }); assert.ok(back.ok); await p.meet(); await p.days(29); for (const id of made) assert.ok(p.b.e.store.recs.get(id)?.gone && p.b.e.store.recs.get(id), text);
    assert.ok((await p.b.e.run({ do: 'undo', change: back.change! })).ok, `${text}: undone on the other device, on the 29th day`); await p.meet(); assert.equal(p.a.e.store.face(), face, `${text}: as before`); await p.days(40); assert.equal(p.a.e.store.face(), face, `${text}: and it stays`);
    // Once more, and this time nobody wants it back. The sentence is theirs and stays.
    assert.ok((await p.b.e.run({ do: 'forget', id: made[0] })).ok);
    const q = await pair(); await said(q, 'one', text, acts); const all = [...q.a.e.store.recs.values()].filter((r) => r.id !== 'one' && HOLDS.test(JSON.stringify(r))).map((r) => r.id); await ok(q.a.e.run({ do: 'undo', change: reply(q.a, 'one').change! })); await q.meet(); await q.days(32); const c = await q.late();
    for (const d of [q.a, q.b, c]) { assert.equal((d.e.store.get('one') as { text?: string }).text, text); for (const id of all) { assert.ok(d.e.store.forgotten.has(id), text); assert.ok(!d.e.store.recs.has(id) && !d.e.store.regs.has(id)); assert.ok([...d.e.store.log.values()].every((x) => x.ops.every((o) => o.id !== id))); } }
  }
});
test('what can still be seen stays when its sentence is forgotten, and so does what something in sight hangs on', async () => {
  const p = await pair(); await said(p, 'first', 'Paid 400 for zorblax seeds for the garden', ROWS[0][1]); await said(p, 'other', 'Paid 90 for soil for the garden', [A('spend', { what: 'soil for the garden', amount: '90' })]);
  // The first payment had made the account. It is taken back with its account in use by the second.
  await ok(p.a.e.run({ do: 'undo', change: reply(p.a, 'first').change! })); await p.meet(); await ok(p.b.e.run({ do: 'forget', id: 'first' })); await p.meet(); for (const d of p.all) { clean(d, 'the first'); assert.ok(!d.e.store.forgotten.has('account'), 'the account of the other payment'); }
  await ok(p.a.e.run({ do: 'forget', id: 'other' })); await p.meet(); for (const d of p.all) { const left = [...d.e.store.haps()].filter((h) => h.effects.some((e) => e.kind === 'moves')); assert.equal(left.length, 1, 'the money that moved'); assert.equal(left[0].effects[0].thing, 'account'); }
  await p.days(40); await said(p, 'third', 'Paid 20 for pots for the garden', [A('spend', { what: 'pots for the garden', amount: '20' })]); for (const d of p.all) assert.equal(new Set([...d.e.store.haps()].flatMap((h) => h.effects.filter((e) => e.kind === 'moves' && e.n! < 0).map((e) => e.thing))).size, 1, 'one account for both');
});
test('one device forgets the sentence before it has heard what the other had made of it and taken back: the other says so', async () => {
  const p = await pair(), pay = [A('spend', { what: 'zorblax seeds for the garden', amount: '400' })], id = 'apart'; await p.a.e.say('the zorblax thing for the garden, 400 it was', undefined, undefined, id); await p.meet(); p.a.cut = p.b.cut = true; p.t.time += 90 * 60_000;
  p.b.acts = pay; p.b.e.tick(); await p.b.e.idle(); p.b.acts = undefined; await ok(p.b.e.run({ do: 'undo', change: reply(p.b, id).change! })); assert.match(everything(p.b), HOLDS); await ok(p.a.e.run({ do: 'forget', id })); await p.meet(); for (const d of p.all) clean(d, 'after they have met');
});
test('the device that took it back is away again: the one that forgot the sentence sees it on hearing of the Undo, and does not wait for the other', async () => {
  for (const [text, acts] of ROWS) {
    const p = await pair(); await said(p, 'one', text, acts); const change = reply(p.b, 'one').change!; p.a.cut = true; await ok(p.b.e.run({ do: 'undo', change }), text); await p.b.go(); p.b.cut = true;
    p.t.time += 60_000; await ok(p.a.e.run({ do: 'forget', id: 'one' }), text); p.a.cut = false; for (let i = 0; i < 3; i++) await p.a.go(); clean(p.a, text); await p.meet(); for (const d of p.all) clean(d, text);
  }
});
test('words that a sentence had written into something else, and that were taken back, leave the history with it', async () => {
  const p = await pair(); await said(p, 'note', 'Note: keys are in the drawer', [A('note', { what: 'keys are in the drawer' })]); const note = p.a.e.store.things('note')[0].id; p.a.acts = [A('note', { what: 'zorblax has the other one' })]; await p.a.e.say('add zorblax has the other one', { to: 'note', id: note }, undefined, 'add'); await p.a.e.idle(); p.a.acts = undefined; await p.meet();
  assert.match(p.b.e.store.find(note)!.text!, HOLDS); await ok(p.a.e.run({ do: 'undo', change: reply(p.a, 'add').change! })); await p.meet(); assert.doesNotMatch(p.b.e.store.find(note)!.text!, HOLDS); await ok(p.b.e.run({ do: 'forget', id: 'add' })); await p.meet(); for (const d of p.all) { clean(d, 'the history of the note'); assert.match(d.e.store.find(note)!.text!, /keys are in the drawer/i); }
});
test('records that an older version left in this state are cleaned at the next opening, and never on a guess', async () => {
  const p = await pair(); await said(p, 'old', ...ROWS[3]); await ok(p.a.e.run({ do: 'undo', change: reply(p.a, 'old').change! })); await p.meet();
  // The older version: it forgets the sentence, and nothing else.
  const now = p.all.map((d) => d.e.store), kept = now.map((s) => s.leavings.bind(s)); for (const s of now) s.leavings = () => []; await ok(p.a.e.run({ do: 'forget', id: 'old' })); await p.meet(); assert.match(everything(p.a), HOLDS); assert.match(everything(p.b), HOLDS); now.forEach((s, i) => { s.leavings = kept[i]; });
  await p.days(1); for (const d of p.all) clean(d, 'a day later'); clean(await p.late(), 'and on a new device');
});
test('the ids that are left say nothing: not which kind of record a forgotten sentence had made', async () => {
  const KINDS = ['person', 'do', 'goal', 'line', 'task', 'known', 'note', 'rhythm', 'project', 'more', 'file', 'side', 'card', 'answer', 'reading', 'comment', 'said', 'event', 'habit', 'rule'], p = await pair(); let n = 0, tried = 0;
  for (const [text, acts] of ROWS) for (const undo of [true, false]) {
    const id = `ids${n++}`, before = new Set(p.a.e.store.recs.keys()); await said(p, id, text, acts); const made = [...p.a.e.store.recs.keys()].filter((x) => !before.has(x) && x !== id && /^[0-9a-v]{16}$/.test(x)); assert.ok(made.length, text); if (undo) await ok(p.a.e.run({ do: 'undo', change: reply(p.a, id).change! })); else for (const x of made) if (p.a.e.store.get(x)) await ok(p.a.e.run({ do: 'forget', id: x }));
    if (p.a.e.store.get(id)) await ok(p.a.e.run({ do: 'forget', id })); assert.ok(p.a.e.store.forgotten.has(id), 'a note of the same words had taken its sentence along'); await p.meet(); const left = p.b.e.store.forgotten; for (const x of made) assert.ok(left.has(x), text);
    // Everything that lies there, as somebody would try it who has the program. `recs` and `forgotten` are empty, so that no number is left out.
    for (const from of left) for (const kind of KINDS) { const next = idsFrom({ s: { recs: new Map(), forgotten: new Set() } } as never, from); for (let i = 0; i < 12; i++) { tried++; assert.ok(!left.has(next(kind)), `${text}: ${from} made a ${kind}`); } }
  }
  assert.ok(tried > 10_000);
});
test('a phone whose clock has jumped does not take an Undo away, and what a source had brought does not go by its age', () => {
  let at = Date.UTC(2026, 11, 17, 11), open = 0; const s = new Store('aaaa', () => at); s.history.open = () => open; const old = () => s.leavings({ before: History.before(at) });
  s.commit('me', [{ id: 'one', act: 'said', by: 'me', via: 'said', text: 'x', state: 'done', effects: [], when: { day: '2026-12-17' } }] as never); const T = (id: string, via: string, from: string) => ({ id, role: 'known', name: `zorblax ${id}`, by: 'me', via, from: [{ id: from, as: 'said' }] }) as never;
  const c = s.commit('me', [T('mine', 'said', 'one'), T('paper', 'read', 'bill')], { from: 'one' }); s.undo(c.at, 'me'); assert.ok(s.recs.get('mine')!.gone && s.recs.get('paper')!.gone); assert.deepEqual(old(), []);
  at += 40 * DAY; open += 60_000; assert.deepEqual(old(), [], 'a minute later, by a clock that says forty days'); open += 31 * DAY; assert.deepEqual(old(), ['mine'], 'the paper may be handed over once more');
  assert.deepEqual(s.leavings({ of: new Set(['bill']) }), ['paper'], 'and it goes with the paper');
});
test('what was taken back goes in one and the same change as its sentence: a device that stops right afterwards has left nothing', () => {
  const s = new Store('aaaa', () => Date.UTC(2026, 11, 17, 11));
  s.commit('me', [{ id: 'one', act: 'said', by: 'me', via: 'said', text: 'x', state: 'done', effects: [], when: { day: '2026-12-17' } }] as never); const c = s.commit('me', [{ id: 'mine', role: 'known', name: 'zorblax', by: 'me', via: 'said', from: [{ id: 'one', as: 'said' }] }] as never, { from: 'one' }); s.undo(c.at, 'me');
  assert.deepEqual([...s.forget('one', 'me').forget!].sort(), ['mine', 'one']); assert.ok(!s.recs.has('mine') && !JSON.stringify([...s.log]).includes('zorblax'));
});
test('taken back on one device that has not heard yet that its sentence is forgotten on the other: the words go as well, whichever came first', async () => {
  for (const [text, acts] of ROWS) for (const [forgets, undoes] of [['a', 'b'], ['b', 'a']] as const) {
    const p = await pair(), why = `${text}, forgotten on ${forgets}`; await said(p, 'one', text, acts); const change = reply(p.a, 'one').change!;
    p.a.cut = p.b.cut = true; await ok(p[forgets].e.run({ do: 'forget', id: 'one' }), why); p.t.time += 60_000; assert.ok((await p[undoes].e.run({ do: 'undo', change })).ok, why); await p.meet(); for (const d of [p.a, p.b]) clean(d, why);
  }
});
test('a payment that outlived its sentence and is taken back later can still be brought back', () => {
  let at = Date.UTC(2026, 11, 17, 11); const s = new Store('aaaa', () => at);
  s.commit('me', [{ id: 'one', act: 'said', by: 'me', via: 'said', text: 'x', state: 'done', effects: [], when: { day: '2026-12-17' } }] as never); const c = s.commit('me', [{ id: 'mine', role: 'known', name: 'zorblax', by: 'me', via: 'said', from: [{ id: 'one', as: 'said' }] }] as never, { from: 'one' });
  s.forget('one', 'me'); at += 60_000; const back = s.undo(c.at, 'me').change; assert.deepEqual([...s.owes(), ...s.leavings()], []); s.undo(back.at, 'me'); assert.ok(!s.recs.get('mine')!.gone);
});
test('a task that hours belong to is taken back and its sentence forgotten: it stays gone, and keeps its words for as long as the hours are in sight', () => {
  const s = new Store('aaaa', () => Date.UTC(2026, 11, 17, 11)), N = { by: 'me', via: 'said', state: 'done', effects: [], when: { day: '2026-12-17' } };
  s.commit('me', [{ id: 'one', act: 'said', text: 'x', ...N }] as never); const c = s.commit('me', [{ id: 'job', role: 'task', name: 'zorblax', by: 'me', via: 'said', from: [{ id: 'one', as: 'said' }] }] as never, { from: 'one' });
  s.commit('me', [{ id: 'hours', act: 'do', text: 'y', thing: 'job', ...N, via: 'said' }] as never); s.undo(c.at, 'me'); assert.ok(s.recs.get('job')!.gone); s.forget('one', 'me'); assert.ok(s.recs.has('job')); s.forget('hours', 'me'); assert.deepEqual(s.leavings(), ['job']);
});
type Step = ['say' | 'undo' | 'redo' | 'forget sentence' | 'forget record' | 'meet' | 'five days', 'a' | 'b', number, number];
async function played(steps: Step[]): Promise<void> {
  const p = await pair(), ids: string[] = [], undone: { id: string; at: string; time: number }[] = [], forgot = new Set<string>(); let n = 0; const why = JSON.stringify(steps);
  p.a.cut = p.b.cut = true;
  for (const [what, w, row, k] of steps) {
    const d = p[w], id = ids[k % (ids.length || 1)], seen = () => new Set([...d.e.store.recs.values()].filter((r) => !r.gone && r.id !== id).map((r) => r.id)), before = seen();
    if (what === 'say') { const x = `dice${n++}`; d.acts = ROWS[row][1]; await d.e.say(ROWS[row][0], undefined, undefined, x); await d.e.idle(); d.acts = undefined; ids.push(x); }
    else if (what === 'meet') { await p.meet(); p.a.cut = p.b.cut = true; } else if (what === 'five days') { p.t.time += 5 * DAY; for (const x of p.all) { x.e.tick(); await x.e.idle(); } }
    else if (!id) continue;
    else if (what === 'undo') { const at = d.e.store.get(id) && reply(d, id)?.change; if (at) { const u = await d.e.run({ do: 'undo', change: at }); if (u.ok && u.change) undone.push({ id, at: u.change, time: p.t.time }); } }
    else if (what === 'redo') { const u = undone.find((x) => x.id === id && d.e.store.history.get(x.at) && p.t.time - x.time < 29 * DAY); if (u && !forgot.has(id)) { const before = d.e.store.log.size; assert.ok((await d.e.run({ do: 'undo', change: u.at })).ok || d.e.store.log.size === before, why); } }
    else if (what === 'forget sentence') { if (d.e.store.get(id)) { await ok(d.e.run({ do: 'forget', id }), why); forgot.add(id); const after = seen(); assert.deepEqual([...before].filter((x) => !after.has(x)), [], `something in sight went with the sentence: ${why}`); } }
    else for (const r of [...d.e.store.recs.values()]) if (!r.gone && r.from?.some((x) => x.id === id) && d.e.store.get(r.id)) { await ok(d.e.run({ do: 'forget', id: r.id }), why); break; }
  }
  await p.meet(); await p.days(1);
  for (const d of p.all) {
    const all = [...d.e.store.recs.values()], hangs = (id: string) => all.some((x) => !x.gone && x.id !== id && JSON.stringify(x).includes(`"${id}"`));
    for (const r of all) if (r.gone && r.from?.length && r.from.every((x) => forgot.has(x.id))) assert.ok(hangs(r.id), `left behind: ${JSON.stringify(r)} ${why}`);
    for (const id of forgot) assert.ok(!d.e.store.recs.has(id), why);
  }
}
test('a sentence and the forgetting of what it names come in one round: the words go on both devices', async () => {
  // Found by the dice below, seed 1089567087, path 0:1:2:2:2:3:3:3:5:5:8:8:8.
  await played([['say', 'a', 0, 0], ['say', 'a', 0, 0], ['meet', 'a', 0, 0], ['undo', 'a', 0, 1], ['say', 'b', 0, 0], ['say', 'a', 0, 0], ['forget record', 'b', 0, 5]]);
});
test('dice: said, taken back, brought back, forgotten, on two devices that meet now and then: no word outlives the forgetting unless it can be seen, and nothing in sight is lost', async () => {
  const step = fc.constantFrom<Step[0]>('say', 'say', 'undo', 'redo', 'forget sentence', 'forget record', 'meet', 'five days'), who = fc.constantFrom('a' as const, 'b' as const);
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(step, who, fc.nat(ROWS.length - 1), fc.nat(5)), { minLength: 4, maxLength: 14 }), played), { numRuns: Number(process.env.RUNS ?? 25) });
});
