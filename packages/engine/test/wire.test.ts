import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MessageChannel as Channel } from 'node:worker_threads';
import { canon } from '@vidura/core';
import type { Command, Engine, In, Out, ViewName } from '../src/api.ts';
import type { Bytes, Fact } from '../src/phone.ts';
import { demoEngine } from '../src/demo.ts';
import { connect, nothingYet, serve, type Port } from '../src/wire.ts';

const TODAY = '2026-12-17', rest = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms));
const VIEWS: { [K in ViewName]?: In<K>[] } = { day: [{ day: TODAY }, { day: '2026-12-19' }], tasks: [{ filter: 'tag:work' }, {}], task: [{ id: 'electricity' }], track: [{ page: 'goals' }, { page: 'money' }] };
const each = Object.entries(VIEWS).flatMap(([v, ins]) => ins.map((i) => [v as ViewName, i] as const));
const DO: Command[] = [{ do: 'tick', id: 'electricity', done: true }, { do: 'move', id: 'call1', day: '2026-12-18' }, { do: 'tick', id: 'nothing', done: true }, { do: 'move', id: 'flights', day: '2026-12-22', at: '19:00' }];

/** Every channel is closed after its test, also after one that failed: an open one keeps the whole run waiting for ever. */
const opened: Channel[] = [];
class MessageChannel extends Channel { constructor() { super(); opened.push(this); } }
afterEach(() => { for (const c of opened.splice(0)) { c.port1.close(); c.port2.close(); } });
/** A busy machine takes longer than any wait that is written down. */
const until = async (is: () => boolean) => { for (let i = 0; i < 500 && !is(); i++) await rest(10); };

function pair() { const { port1, port2 } = new MessageChannel(); const s = serve(port2 as unknown as Port), client = connect(port1 as unknown as Port); return { s, client, close: () => { port1.close(); port2.close(); } }; }
/** Play the same evening on any engine, and write down everything it answers and draws. */
async function play(e: Engine): Promise<string[]> {
  const heard: string[] = [];
  for (const [i, [v, input]] of each.entries()) e.watch(v, input as never, (out: Out<ViewName>) => heard.push(`${i} ${canon(out)}`)); e.status((s) => heard.push(`status ${canon(s)}`)); await rest();
  for (const c of DO) { const d = await e.run(c); heard.push(canon({ ...d, change: d.change ? 'yes' : 'no' })); await rest(); if (c.do === 'move' && d.change) await e.run({ do: 'undo', change: d.change }); await rest(); }
  for (const [v, input] of each) heard.push(canon(await e.once(v, input as never)));
  const facts: Fact[] = [{ id: 'a', at: Date.UTC(2026, 11, 17, 11), source: 'share', kind: 'text', body: { text: 'Pots, second hand' } }, { id: 'b', at: Date.UTC(2026, 11, 17, 11), source: 'share', kind: 'file', body: { name: 'bill.pdf', type: 'application/pdf', size: 2 } }];
  e.agenda((a) => heard.push(`agenda ${canon(a)}`)); heard.push(canon(await e.take(facts, async () => new Uint8Array([1, 2]) as Bytes)), canon((await e.once('notes', {})).items.map((n) => n.title))); await rest();
  return heard.sort();
}
test('the client and the engine give the same answers, and draw the same number of times', async () => {
  const { s, client, close } = pair(); s.attach(demoEngine()); const far = await play(client), near = await play(demoEngine()); close();
  assert.ok(near.length > 25); assert.deepEqual(far, near);
});
test('what is asked before the database is open is answered when it is; a change of engine draws nothing that did not change', async () => {
  const { s, client, close } = pair(); let draws = 0; const stop = client.watch('day', { day: TODAY }, () => { draws++; }), early = client.once('tasks', { filter: 'tag:work' }); await rest(); assert.equal(draws, 0);
  s.attach(demoEngine()); assert.equal((await early).filters.find((f) => f.key === 'tag:work')!.count, 4); await rest(); assert.equal(draws, 1);
  s.detach(); const held = client.run({ do: 'tick', id: 'review1', done: true }); await rest(); s.attach(demoEngine()); assert.ok((await held).ok); await rest(); assert.equal(draws, 2, 'the same day after the move, then the tick'); stop(); close();
});
test('today goes along with the first look: drawn at once for whoever asks, before or after, and once; when the engine is there only it says the day', async () => {
  for (const early of [true, false]) {
    const { s, client, close } = pair(), e = demoEngine(), day = await e.once('day', { day: TODAY }), drawn: string[] = [], other: string[] = []; let worked = 0;
    const watch = () => client.watch('day', { day: TODAY }, (out) => { drawn.push(canon(out)); }); client.status(() => {}); if (early) watch(); await rest();
    s.look(nothingYet({ locale: 'en-IN', zone: 'Asia/Kolkata' }, { dayAt: TODAY }), async (d) => { worked++; return d === TODAY ? day : { other: d }; }); await rest(); assert.equal(worked, 1, 'worked out before anybody asked');
    if (!early) watch(); await rest(); assert.deepEqual(drawn, [canon(day)], `asked ${early ? 'before' : 'after'}`); assert.equal(worked, 1, 'and only once');
    client.watch('day', { day: '2026-12-18' }, (out) => { other.push(canon(out)); }); await rest(); assert.deepEqual(other, [canon({ other: '2026-12-18' })], 'another day is asked for as before');
    await e.run({ do: 'tick', id: 'electricity', done: true }); s.attach(e); await until(() => drawn.length > 1); assert.equal(drawn[1], canon(await e.once('day', { day: TODAY })));
    const again: string[] = []; client.watch('day', { day: TODAY }, (out) => { again.push(canon(out)); }); await until(() => again.length > 0); await rest(); assert.deepEqual(again, [drawn[1]], 'what was sent along is not shown any more'); close();
  }
});
test('a window that is told that everything is forgotten keeps no day: whoever asks for today afterwards gets nothing, also when it was asked a moment before', async () => {
  const { s, client, close } = pair(), day = await demoEngine().once('day', { day: TODAY }), drawn: unknown[] = [], watch = () => client.watch('day', { day: TODAY }, (out) => { drawn.push(out); }), start = { locale: 'en-IN', zone: 'Asia/Kolkata' }; client.status(() => {});
  s.look(nothingYet(start, { dayAt: TODAY }), async () => day); await rest(); watch(); await rest(); assert.equal(drawn.length, 1, 'until then it is drawn at once');
  watch(); client.end(nothingYet(start, { trouble: 'forgetting' })); await rest(); assert.equal(drawn.length, 1, 'asked just before'); watch(); await rest(); assert.equal(drawn.length, 1, 'asked afterwards');
  client.end(nothingYet(start, { trouble: 'held' })); watch(); await rest(); assert.equal(drawn.length, 1); close();
});
test('a worker that never spoke did not load: the page is told, and nothing waits for ever. One that spoke is not called broken', async () => {
  const { s, client, close } = pair(), troubles: unknown[] = []; client.status((x) => troubles.push(x.trouble)); const asked = assert.rejects(client.once('tasks', { filter: 'tag:work' }), /NotOpen/); client.broken(nothingYet({ locale: 'en-IN', zone: 'Asia/Kolkata' }, { trouble: 'broken' })); await asked; assert.deepEqual(troubles, ['broken']); await assert.rejects(client.run(DO[0]), /NotOpen/, 'nor what is asked later'); const later: unknown[] = []; client.status((x) => later.push(x.trouble)); assert.deepEqual(later, ['broken'], 'and who comes late is told');
  s.attach(demoEngine()); await until(() => troubles.length > 1); client.broken(nothingYet({ locale: 'en-IN', zone: 'Asia/Kolkata' }, { trouble: 'broken' })); assert.deepEqual(troubles, ['broken', undefined]); close();
});
test('a fault crosses with its kind only', async () => {
  const { s, client, close } = pair(); s.attach(demoEngine()); await assert.rejects(client.once('a secret name' as 'task', { id: 'x' }), (e: Error) => !e.message.includes('secret')); close();
});
test('another worker takes over: watches go on, a question is asked again, and a command that was under way is not sent twice', async () => {
  const one = new MessageChannel(), two = new MessageChannel(), client = connect(one.port1 as unknown as Port), days: unknown[] = [], ran: Command[] = []; client.watch('day', { day: TODAY }, (d) => days.push(d));
  const asked = client.once('tasks', { filter: 'tag:work' }), run = client.run(DO[0]), stopped = assert.rejects(run, /Stopped/), said = client.say('hello', undefined, undefined, 'one-id'); client.move(undefined); const late = client.run(DO[1]); await stopped;
  const e = demoEngine(), s = serve(two.port2 as unknown as Port); s.attach({ ...e, run: (c) => { ran.push(c); return e.run(c); } }); client.move(two.port1 as unknown as Port);
  assert.equal((await asked).filters.find((f) => f.key === 'tag:work')!.count, 4); assert.equal((await said).id, 'one-id'); assert.ok((await late).ok); assert.deepEqual(ran, [DO[1]]); await rest(); assert.ok(days.length >= 1); for (const c of [one, two]) { c.port1.close(); c.port2.close(); }
});
test('on the phone the page fetches and keeps the seeds, and a phone that cannot open its lock is an error and not "none"', async (t) => {
  const { port1, port2 } = new MessageChannel(), kept = new Map<string, Bytes>(); let broken = false; t.after(() => { port1.close(); port2.close(); });
  const s = serve(port2 as unknown as Port), client = connect(port1 as unknown as Port, { load: async (w) => { if (broken) throw new Error('changed'); return kept.get(w) ?? null; }, save: async (w, x) => { kept.set(w, x); } });
  assert.equal(await s.shell.load('vault'), null); await s.shell.save('vault', new Uint8Array(32).fill(7)); assert.deepEqual(await s.shell.load('vault'), new Uint8Array(32).fill(7)); assert.equal(await s.shell.load('sealed'), null);
  broken = true; await assert.rejects(s.shell.load('vault'), /could not open its lock/); assert.equal(await s.shell.prove!(), 'no', 'a page that cannot ask has no yes'); void client;
});
test('a prompt that was closed is told apart from a key that has gone, and what the phone says of its lock comes through as it is', async () => {
  const { port1, port2 } = new MessageChannel(), s = serve(port2 as unknown as Port); let says = async (): Promise<'yes' | 'no' | 'none'> => 'yes'; const no = async () => { throw new Error('cancelled'); };
  connect(port1 as unknown as Port, { load: no, save: no, prove: () => says() }); await assert.rejects(s.shell.load('sealed'), /^Error: cancelled$/); await assert.rejects(s.shell.save('sealed', new Uint8Array(32)), /^Error: cancelled$/);
  assert.equal(await s.shell.prove!(), 'yes'); says = async () => 'none'; assert.equal(await s.shell.prove!(), 'none'); says = async () => { throw new Error('gone'); }; assert.equal(await s.shell.prove!(), 'no'); port1.close(); port2.close();
});
test('a page without a shell never says that there is no seed: it says that it cannot', async () => {
  const { port1, port2 } = new MessageChannel(), s = serve(port2 as unknown as Port); connect(port1 as unknown as Port); await assert.rejects(s.shell.load('vault')); port1.close(); port2.close();
});
test('a question about keys that was on its way when the records moved is answered no, and is not asked again', async () => {
  const { port1, port2 } = new MessageChannel(), s = serve(port2 as unknown as Port), client = connect(port1 as unknown as Port); let asked = 0; s.attach({ ...demoEngine({ at: Date.UTC(2026, 11, 17, 11, 12) }), keys: () => { asked++; return new Promise(() => {}); } } as never); const q = client.keys({ step: 'paper' }); for (let i = 0; i < 500 && !asked; i++) await rest(); assert.equal(asked, 1);
  const two = new MessageChannel(); client.move(two.port1 as unknown as Port); await assert.rejects(q); for (const p of [port1, port2, two.port1, two.port2]) p.close();
});
test('when the page is covered, the worker is told to send what is waiting, and it does not ask for the records', async (t) => {
  const { openEngine } = await import('../src/client.ts'), told: string[] = [], heard = new Map<string, () => void>(), page = { visibilityState: 'visible', addEventListener: (k: string, f: () => void) => { heard.set(k, f); } }, g = globalThis as Record<string, unknown>;
  g.document = page; g.addEventListener = () => {}; t.after(() => { delete g.document; delete g.addEventListener; });
  openEngine(() => ({ addEventListener() {}, postMessage(m: { k: string }) { told.push(m.k); }, terminate() {} }) as unknown as Worker, { locale: 'en-IN', zone: 'Asia/Kolkata' });
  heard.get('visibilitychange')!(); page.visibilityState = 'hidden'; heard.get('visibilitychange')!(); assert.deepEqual(told.filter((k) => k === 'front' || k === 'away'), ['front', 'away']);
});
