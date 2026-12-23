// "Forgotten" has to be true also for what a sentence had made and what was taken back: by Undo, or because another device had read the sentence otherwise.
// Looked for word by word in everything a device holds, on both devices, on its disk, and on one that is linked much later.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import * as fc from 'fast-check';
import { idsFrom } from '../src/deeds.ts';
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
  await a.d.e.run({ do: 'connect', source: 'model', on: true }); await meet();
  /** Days go by, and each device is opened on each of them. */
  const days = async (n: number) => { for (let i = 0; i < n; i += 5) { t.time += Math.min(5, n - i) * DAY; for (const x of all) { x.e.tick(); await x.e.idle(); } await meet(); } };
  const late = async () => { const c = await make(); await link(c); all.push(c.d); await meet(); return c.d; };
  return { a: a.d, b: b.d, t, meet, days, late, all };
}
type Pair = Awaited<ReturnType<typeof pair>>;
const everything = (d: Dev) => `${JSON.stringify(d.e.store.snapshot())}${whole(d.e.store)}${onDisk(d.sql)}${Buffer.from(d.sql.db.serialize()).toString('latin1')}`;
const clean = (d: Dev, why: string) => { const hits = [...d.e.store.recs.values()].filter((r) => HOLDS.test(JSON.stringify(r))); assert.deepEqual(hits, [], why); assert.doesNotMatch(everything(d), HOLDS, why); };
const reply = (d: Dev, id: string) => replyOf(d.e.store.get(id) as never)!;
const ok = async (p: Promise<{ ok: boolean }>, why = '') => { assert.ok((await p).ok, why); };
const said = async (p: Pair, id: string, text: string, acts: Act[]) => { p.a.acts = acts; await p.a.e.say(text, undefined, undefined, id); await p.a.e.idle(); p.a.acts = undefined; await p.meet(); };

const ROWS: [string, Act[]][] = [
  ['Paid 400 to the zorblax clinic', [A('spend', { what: 'zorblax clinic', amount: '400' })]], ['Remember that zorblax is in the attic', [A('remember', { what: 'zorblax is in the attic' })]], ['Ask the zorblax clinic about the test', [A('task', { what: 'ask the zorblax clinic about the test' })]],
  ['Dinner with Zorblax on Saturday at 8', [A('event', { what: 'dinner with Zorblax', who: 'Zorblax', day: 'sat', time: '20:00' })]], ['Save 5,000 a month for zorblax', [A('goal', { what: 'zorblax', amount: '5,000', repeat: 'monthly' })]], ['Lent Zorblax 2,000', [A('lend', { who: 'Zorblax', amount: '2,000' })]], ['zorblax tablet every day at 6 am', [A('task', { what: 'take zorblax tablet', time: '06:00', repeat: 'daily' })]],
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
  const pay = A('spend', { what: 'zorblax clinic', amount: '400' }), task = A('task', { what: 'pay the zorblax clinic' }), known = A('remember', { what: 'zorblax is a clinic' }), event = A('event', { what: 'zorblax visit', day: 'sat', time: '10:00' }), pill = A('task', { what: 'take zorblax tablet', time: '06:00', repeat: 'daily' });
  const p = await pair(); let n = 0;
  for (const [one, two] of [[pay, task], [task, pay], [task, known], [known, task], [event, known], [pay, pay], [pill, pill], [event, event], [known, known]]) for (const who of ['a', 'b'] as const) {
    const id = `two${n++}`, why = `${one.do} and ${two.do}, forgotten on ${who}`; p.a.acts = p.b.acts = undefined; await p.a.e.say('the zorblax thing, 400 it was, at 6', undefined, undefined, id); await p.meet(); p.a.cut = p.b.cut = true; p.t.time += 90 * 60_000;
    for (const [d, act] of [[p.a, one], [p.b, two]] as const) { d.acts = [act]; d.e.tick(); await d.e.idle(); d.acts = undefined; } await p.meet();
    const d = p[who]; for (const r of [...d.e.store.recs.values()].filter((x) => !x.gone && x.id !== id && HOLDS.test(JSON.stringify(x)))) if (d.e.store.get(r.id)) await ok(d.e.run({ do: 'forget', id: r.id }), why); await ok(d.e.run({ do: 'forget', id }), why); await p.meet();
    for (const x of [p.a, p.b]) clean(x, why);
  }
  await p.days(1); clean(await p.late(), 'on a device linked the next day');
});
