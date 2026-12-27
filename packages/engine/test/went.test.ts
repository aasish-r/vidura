// What leaves this device for a sentence is written down before it goes, whatever happens afterwards, and what came back is kept with it and goes with it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { jobs } from '@vidura/assistant';
import type { Happening } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { createEngine, type Host } from '../src/host.ts';
import * as relays from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';
import { sentOf as allSent } from '../src/went.ts';
import { meeting } from './meeting.ts';
import type { Said } from './read-as.ts';
import { type NodeSql, nodeSql, onDisk, whole } from './node-sql.ts';
import { stands } from './stands.ts';

const { relayOver } = relays;
/** Nothing left. On code that does not know the difference it is an error like any other. */
const notSent = () => new ((relays as { NotSent?: new (m: string) => Error }).NotSent ?? Error)('no way out');
const BY = 'some-model low 1a2b3c4d', HARD = 'The thing with the landlord, you know', NOON = Date.UTC(2026, 11, 17, 6, 30);
const A = (d: Said['do'], m: Partial<Said> = {}): Said => ({ do: d, ...m });
const reading = (...acts: Said[]) => ({ out: { acts, sure: true }, by: BY }), task = reading(A('task', { what: 'Talk to the landlord' }));
type Body = { job: string; input: Record<string, string> };
/** A device with our own way to the relay, and a relay that answers as it is told. `went` is what truly left. */
function made(answer: (b: Body, n: number) => unknown, o: { sql?: NodeSql; tickets?: () => string[] | 'full'; reaches?: () => boolean; clock?: () => number } = {}) {
  const went: Body[] = [], way = { on: answer };
  const relay = relayOver({ tickets: async () => (o.tickets ?? (() => Array.from({ length: 50 }, (_, i) => `t${i}`)))(), ...(o.reaches ? { reaches: o.reaches } : {}), post: async (b) => { const out = way.on(b as Body, went.length + 1); if (out instanceof Error && out.name === 'NotSent') throw out; went.push(b as Body); if (out instanceof Error) throw out; return out; } });
  const e = createEngine({ clock: o.clock ?? (() => NOON), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, ...(o.sql ? { sql: o.sql } : {}) }); return { e, went, way };
}
const yes = (e: Host) => e.run({ do: 'connect', source: 'model', on: true });
const sentOf = (e: Host, id: string) => { const all = allSent(e.store.get(id)); return all.length ? all : undefined; };
/** The three places that promise it. */
const listed = async (e: Host, id: string) => { const used = await e.once('used', { answer: id }), log = (await e.once('leaves', {})).log.some((r) => r.id === id), f = await e.say('Forget everything'); return { request: used.request, log, forget: /provider/.test(f.line ?? '') }; };
const shows = async (e: Host, id: string, words: string, why: string) => { const l = await listed(e, id); assert.ok(l.request?.includes(words), `${why}: "What I used"`); assert.ok(l.log, `${why}: the list of what left`); assert.ok(l.forget, `${why}: "Forget everything"`); };
const hides = async (e: Host, id: string, why: string) => assert.deepEqual(await listed(e, id), { request: undefined, log: false, forget: false }, why);

const broken = { out: { get acts(): never { throw new TypeError('the landlord, in a message of ours'); }, sure: true } };
const ENDS: [string, (b: Body, n: number) => unknown][] = [
  ['answered', () => task], ['late', () => ({ no: 'late' })], ['the connection broke on the way back', () => new Error('cut')], ['nonsense', () => ({ out: 42 })], ['nonsense for the relay', () => ({ no: 'garbled' })],
  ['nothing but words', () => reading(A('words', { what: HARD }))], ['refused', () => ({ no: 'refused' })], ['our relay rests', () => ({ no: 'resting' })], ['the app is too old', () => ({ no: 'version' })], ['no answer that anybody can read', () => null], ['our own code fails', () => broken],
];
for (const [name, end] of ENDS) test(`what went out is in all three places: ${name}`, async () => {
  const { e, went } = made(end); await yes(e); const t = await e.say(HARD); assert.ok(went.length); await shows(e, t.id, went[0].input.said, name);
});
for (const [name, end] of ENDS) test(`the same for what is read later, after it was said offline: ${name}`, async () => {
  let at = NOON; const { e, went, way } = made(() => notSent(), { clock: () => at }); await yes(e); const t = await e.say('Call 98480 22338 for lunch'); assert.equal(went.length, 0); await hides(e, t.id, 'not yet');
  way.on = end === ENDS[0][1] ? () => reading(A('task', { what: 'Call X1 for lunch' })) : end; at += 3_600_000; e.tick(); await e.idle(); assert.ok(went.length); await shows(e, t.id, went[0].input.said, name); assert.equal(went[0].input.said, 'Call X1 for lunch', 'word for word is what went, and not what was said');
});
test('the connection broke on the way back: the words had left', async () => { const { e, went } = made(() => new Error('cut')); await yes(e); const t = await e.say(HARD); assert.equal(went.length, 1); assert.equal(sentOf(e, t.id)!.length, 1); });
test('our relay rests, and no model was asked: the words had left this device', async () => { const { e, went } = made(() => ({ no: 'resting' })); await yes(e); const t = await e.say(HARD); assert.equal(went.length, 1); assert.equal(sentOf(e, t.id)!.length, 1); });
test('what did not go is never listed as sent', async () => {
  const cases: [string, Parameters<typeof made>[1], () => unknown][] = [['no connection was made', {}, notSent], ['the device knows that it is offline', { reaches: () => false }, () => task], ["the day's tickets are gone", { tickets: () => 'full' }, () => task], ['no ticket could be had', { tickets: () => { throw new Error('cut'); } }, () => task]];
  for (const [why, o, answer] of cases) { const { e, went } = made(answer, o); await yes(e); const t = await e.say(HARD); assert.equal(went.length, 0, why); await hides(e, t.id, why); assert.ok(!JSON.stringify([...e.store.recs.values()]).includes('"sent"'), why); }
  const { e } = made(() => task), t = await e.say(HARD); await hides(e, t.id, 'before a yes'); const s = made(() => task); await yes(s.e); const p = await s.e.say('My card pin is 4471'); assert.equal(s.went.length, 0); await hides(s.e, p.id, 'a PIN');
});
test('a ticket was stale and there is no other: the words had left with the first', async () => {
  let n = 0; const { e, went } = made(() => ({ no: 'stale' }), { tickets: () => (n++ ? 'full' : ['a']) }); await yes(e); const t = await e.say(HARD); assert.equal(went.length, 1); await shows(e, t.id, HARD, 'stale');
});
test('while there is no connection, trying again writes nothing', async () => {
  let at = NOON; const { e } = made(() => notSent(), { reaches: () => false, clock: () => at }); await yes(e); await e.say(HARD); const n = e.store.log.size; for (let i = 0; i < 90; i++) { at += 60_000; e.tick(); await e.idle(); } assert.equal(e.store.log.size, n);
});
test('offline, not reached, too busy and turned away are four answers, and each is true', async () => {
  const lines: string[] = [], real = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), no = () => new TypeError('no');
  const said = async (onLine: boolean, answer: () => unknown) => { Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true }); const { e } = made(answer); await yes(e); const t = await e.say(HARD), kept = e.store.get(t.id); assert.ok(kept && 'text' in kept && kept.text === HARD, 'the words are kept'); return t.line!; };
  try { lines.push(await said(false, no), await said(true, no), await said(true, () => ({ no: 'busy' })), await said(true, () => new Error('status 403'))); } finally { if (real) Object.defineProperty(globalThis, 'navigator', real); }
  assert.match(lines[0], /when I can ask the AI/); assert.match(lines[1], /could not reach the server/); assert.doesNotMatch(lines[1], /when I can ask the AI/); assert.match(lines[2], /The reader is busy/); assert.match(lines[3], /Our server turned me away/);
});
test('two sentences of one minute that waited: what goes with the first holds nothing of the second, and the second knows of the first', async () => {
  let at = NOON; const { e, went, way } = made(() => notSent(), { clock: () => (at += 1) }); await yes(e); await e.say('The first thing'); await e.say('The second thing'); assert.equal(went.length, 0); way.on = (b) => reading(A('task', { what: b.input.said })); at += 3_600_000; for (let i = 0; i < 4; i++) { e.tick(); await e.idle(); at += 60_000; }
  const of = (said: string) => went.find((b) => b.input.said === said)!; assert.doesNotMatch(JSON.stringify(of('The first thing')), /second/); assert.match(of('The second thing').input.before ?? '', /The first thing/); assert.equal([...e.store.things('task')].length, 2);
});

// ---- before it goes
test('it is on the disk before the first letter goes: an app that is killed while it waits knows it afterwards, and so does the tab that takes over', async () => {
  const sql = nodeSql(); let onIt = ''; const { e } = made(() => { onIt = onDisk(sql); return new Promise(() => {}); }, { sql }); await yes(e); void e.say(HARD, undefined, undefined, 'one'); while (!onIt) await new Promise((r) => setTimeout(r, 1)); assert.match(onIt, /"job":"act"/); e.stop();
  const next = made(() => task, { sql, reaches: () => false }); next.e.tick(); await next.e.idle(); await shows(next.e, 'one', HARD, 'killed'); const third = made(() => task, { sql }); third.e.tick(); await third.e.idle(); assert.equal((await third.e.once('turn', { id: 'one' })).state, 'done'); assert.deepEqual(sentOf(third.e, 'one')!.map((x) => [x.job, !!x.got]), [['act', true]], 'the same words twice are one entry'); assert.equal(onDisk(sql), whole(third.e.store));
});
test('if it cannot be written down, it does not go', async () => {
  const sql = nodeSql(), { e, went } = made(() => task, { sql }); await yes(e); let kept = false; sql.step = (s) => { if (s === 'after' && e.store.get('one')) kept = true; else if (kept) throw new Error('full'); }; await e.say(HARD, undefined, undefined, 'one').catch(() => undefined); delete sql.step; assert.ok(kept, 'the words are there'); assert.equal(went.length, 0); assert.match(onDisk(sql), /landlord/);
});
test('a no, or a forget, while a question waits for its turn: it does not go', async () => {
  for (const how of ['no', 'forget'] as const) {
    let go = () => {}; const gate = new Promise<void>((r) => { go = r; }); let first = true; const { e, went } = made(() => task, { tickets: (() => { if (first) { first = false; return gate.then(() => ['a', 'b']); } return ['c']; }) as never }); await yes(e);
    const p = e.say(HARD, undefined, undefined, 'one'); await new Promise((r) => setTimeout(r, 5)); if (how === 'no') await e.run({ do: 'connect', source: 'model', on: false }); else await e.run({ do: 'forget', id: 'one' }); go(); await p; assert.equal(went.length, 0, how); assert.equal([...e.store.things('task')].length, 0);
  }
});
test('forgotten while the answer is on its way: nothing is made of it, no word stays, and "Forget everything" still names it', async () => {
  let go = () => {}; const sql = nodeSql(), { e, went } = made(() => new Promise((r) => { go = () => r(task); }), { sql }); await yes(e); const p = e.say(HARD, undefined, undefined, 'one'); while (!went.length) await new Promise((r) => setTimeout(r, 1)); await e.run({ do: 'forget', id: 'one' }); go(); await p;
  assert.doesNotMatch(whole(e.store) + onDisk(sql) + Buffer.from(sql.db.serialize()).toString('latin1'), /landlord/); assert.match((await e.say('Forget everything')).line!, /provider/);
});

// ---- what came back
test('what came back stands beside it, with the mark of what wrote it; nothing of it is shown', async () => {
  const { e } = made(() => task); await yes(e); const t = await e.say(HARD), [s] = sentOf(e, t.id)!; assert.deepEqual([s.job, JSON.parse(s.got!), s.by, s.fault], ['act', task.out, BY, undefined]);
  const kept = JSON.parse(stands(e)) as ({ id: string } & Record<string, unknown>)[]; assert.deepEqual(kept.find((r) => r.id === t.id)![`sent_${e.store.device}`], [s]);
  for (const page of [await e.once('turn', { id: t.id }), await e.once('used', { answer: t.id }), await e.once('leaves', {})]) assert.doesNotMatch(JSON.stringify(page), /some-model|"sure"/);
});
test('nonsense is kept as it came, and after a mistake of ours its kind and its place, never its message', async () => {
  const a = made(() => ({ out: { hello: 'world' }, by: BY })); await yes(a.e); assert.deepEqual(sentOf(a.e, (await a.e.say(HARD)).id)!.map((x) => [x.got, x.by]), [['{"hello":"world"}', BY]]);
  const b = made(() => broken); await yes(b.e); const t = await b.e.say(HARD), [s] = sentOf(b.e, t.id)!; assert.match(t.line!, /did not work/); assert.match(s.fault!, /^TypeError [\w.-]+\.ts:\d+:\d+$/); assert.doesNotMatch(JSON.stringify(s), /message of ours/);
});
test('a mistake of ours in a sentence that is read later is tried again after a while, and not every minute', async () => {
  let at = NOON; const { e, went, way } = made(() => notSent(), { clock: () => at }); await yes(e); const t = await e.say('Lunch 400'); way.on = () => broken; for (let i = 0; i < 60; i++) { at += 60_000; e.tick(); await e.idle(); } assert.ok(went.length >= 2 && went.length <= 8, String(went.length)); assert.equal(sentOf(e, t.id)!.length, 1); assert.ok(sentOf(e, t.id)![0].fault);
});
test('a mark that is no mark is not believed', async () => { for (const by of [42, 'x'.repeat(81), 'a\nb', '<b>', { a: 1 }]) { const { e } = made(() => ({ ...task, by })); await yes(e); assert.equal(sentOf(e, (await e.say(HARD)).id)![0].by, undefined); } });
test('no PIN, password, code or sealed number is kept, also when it was the answer that held it, in one piece, in two, or as a name', async () => {
  const secrets = [['card pin 4471', '4471'], ['the PAN is ABCPE1234F', 'ABCPE1234F'], ['card 4111 1111 1111 1111', '1111 1111'], ['password is Mangotr33!x', 'Mangotr33'], ['my aadhaar is 2345 6789 0124', '6789'], ['OTP 883921', '883921']];
  for (const [what, secret] of secrets) for (const out of [{ acts: [A('remember', { what })], sure: true }, { what }, [what], what, { [what]: 'x' }]) {
    const sql = nodeSql(), { e } = made(() => ({ out }), { sql }); await yes(e); const t = await e.say(HARD), s = sentOf(e, t.id)!; assert.ok(s[0].got, what); assert.ok(!JSON.stringify(s).includes(secret), `${what}: ${s[0].got}`);
  }
  for (const out of [{ acts: [A('remember', { what: 'card pin', sum: '4471' })], sure: true }, { a: 'atm pin', b: 4471 }]) { const { e } = made(() => ({ out })); await yes(e); assert.doesNotMatch(sentOf(e, (await e.say(HARD)).id)![0].got!, /4471/); }
  const kept = async (out: unknown) => { const { e } = made(() => ({ out })); await yes(e); return sentOf(e, (await e.say(HARD)).id)![0].got!; };
  const split = await kept({ acts: [A('remember', { what: 'my password is', name: 'grumblefish' })], sure: true }); assert.doesNotMatch(split, /grumblefish/); assert.match(split, /"acts":\[\{"do":"•••"/, 'its shape stays');
  const beside = await kept({ acts: [A('task', { what: 'oil the gate' }), A('remember', { what: 'card pin 4471' })], sure: true }); assert.doesNotMatch(beside, /4471/); assert.match(beside, /oil the gate/, 'what is no secret stays');
  const { e } = made(() => reading(A('spend', { what: 'Lunch', sum: '400', day: '2026-12-16', time: '13:30' }))); await yes(e); assert.deepEqual(JSON.parse(sentOf(e, (await e.say('Lunch was 400 or so, yesterday at half past one')).id)![0].got!).acts[0], A('spend', { what: 'Lunch', sum: '400', day: '2026-12-16', time: '13:30' }), 'an ordinary answer is kept as it is');
});
test('an answer without end is not kept, and holds nothing up', async () => { const { e } = made(() => ({ out: { x: 'y'.repeat(400_000) } })); await yes(e); const t = await e.say(HARD); assert.ok(sentOf(e, t.id)![0].got!.length < 20); await shows(e, t.id, HARD, 'long'); });
test('whatever the answers are, and however often it is tried: what went is listed, what did not is not', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.oneof(fc.constant('away' as const), fc.nat(ENDS.length - 1)), { minLength: 1, maxLength: 6 }), fc.constantFrom(HARD, 'Lunch 400', 'Should I go to the film tonight?', 'What did I say about the film?'), async (ends, said) => {
    let at = NOON, i = 0; const { e, went } = made(() => { const x = ends[Math.min(i++, ends.length - 1)]; return x === 'away' ? notSent() : ENDS[x][1]({ job: '', input: {} }, i); }, { clock: () => at }); await yes(e); const t = await e.say(said);
    for (let k = 0; k < 6; k++) { at += 3_600_000; e.tick(); await e.idle(); }
    const texts = sentOf(e, t.id)?.map((x) => x.text) ?? []; for (const w of went) assert.ok(texts.some((x) => Object.values(w.input).every((v) => x.includes(v))), JSON.stringify(ends)); assert.equal(texts.length, new Set(went.map((w) => w.job + JSON.stringify(w.input))).size);
    // One that came back and could not be read, and then no connection: the second try leaves the first one in the list. Sixty throws miss that now and then, so it is always among them.
  }), { numRuns: 60, examples: [[[1, 'away'], HARD], [[7, 'away'], HARD]] });
});

// ---- two devices
const wallet = (): Seeds => { const kept = new Map<string, Uint8Array>(); return { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } }; };
async function town() {
  let time = Date.UTC(2026, 11, 17, 11, 12); const met = meeting(), server = new MemoryServer(() => time), cut = new Set<string>(), clock = () => (time += 1000), sql = { a: nodeSql(), b: nodeSql() };
  const device = async (name: string, on: NodeSql, answer: () => unknown) => {
    const { e, went, way } = made(answer, { sql: on, clock }), transport = server.transport((call, _, after) => { met.heard(call, after); if (cut.has(name)) throw new Offline('cut'); });
    const v = await e.vault({ seeds: wallet(), transport, host: 'app.example', clockwork: { now: () => time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: met.waits() }); return { e, went, way, v };
  };
  const link = async (from: typeof a, to: typeof a) => { const secret = newLinkSecret(), [old, fresh] = await Promise.all([from.v.account.linkOther(secret), to.v.account.linkHere(secret)]); await Promise.all([old.letIn(), fresh.come()]); };
  const a = await device('a', sql.a, () => task), b = await device('b', sql.b, () => task); await a.v.account.begin(server.invite()); await a.v.go(); await a.v.account.newPaper(); await a.v.account.wroteDown(); await link(a, b); await b.v.go(); await yes(a.e); await a.v.go(); await b.v.go();
  return { a, b, sql, cut, device, link, later: (ms: number) => { time += ms; } };
}
test('on the other device and in the locked copy it is the same, and one forget takes it from everywhere', async () => {
  const { a, b, sql, device, link, later } = await town(), t = await a.e.say(HARD); await a.v.go(); await b.v.go(); assert.deepEqual(sentOf(b.e, t.id), sentOf(a.e, t.id)); assert.ok(sentOf(b.e, t.id)![0].got);
  await b.e.run({ do: 'forget', id: t.id }); for (const x of b.e.store.things('task')) await b.e.run({ do: 'forget', id: x.id }); later(3 * 86_400_000); for (let i = 0; i < 3; i++) { await b.v.go(); await a.v.go(); }
  const c = await device('c', nodeSql(), () => task); await link(a, c); await c.v.go();                       // it is given nothing but the locked copy
  for (const x of [whole(a.e.store), whole(b.e.store), whole(c.e.store), onDisk(sql.a), onDisk(sql.b), Buffer.from(sql.a.db.serialize()).toString('latin1'), Buffer.from(sql.b.db.serialize()).toString('latin1')]) assert.doesNotMatch(x, /landlord/);
  for (const e of [a.e, b.e, c.e]) assert.match((await e.say('Forget everything')).line!, /provider/);
});
test('forgotten on one device while the other was offline and had just been answered: it is gone from both, and both still say that something went', async () => {
  const { a, b, sql, cut } = await town(); a.way.on = () => new Error('cut'); cut.add('a'); a.way.on = () => notSent(); const t = await a.e.say(HARD); cut.delete('a'); await a.v.go(); await b.v.go(); assert.ok(b.e.store.get(t.id)); assert.equal(sentOf(b.e, t.id), undefined, 'here nobody knows of anything that went');
  cut.add('a'); a.way.on = () => task; await a.e.wake(); a.e.tick(); await a.e.idle(); assert.equal(a.went.length, 1); assert.ok(sentOf(a.e, t.id)![0].got); await b.e.run({ do: 'forget', id: t.id }); await b.v.go();
  cut.delete('a'); for (let i = 0; i < 3; i++) { await a.v.go(); await b.v.go(); } for (const x of [a, b]) { assert.equal(x.e.store.get(t.id), undefined); assert.ok(!whole(x.e.store).includes('"got"')); assert.match((await x.e.say('Forget everything')).line!, /provider/); } assert.doesNotMatch(Buffer.from(sql.a.db.serialize()).toString('latin1'), /you know/);
});
test('with a vault too, nothing says that something went when nothing did', async () => {
  // Once the vault is reached it is tried again. While that is on its way it stands written down as leaving, and is taken back when nothing went: so that try is over first.
  const { a, b } = await town(); a.way.on = () => notSent(); const t = await a.e.say(HARD); await a.v.go(); await b.v.go(); await a.e.idle(); for (const x of [a, b]) { assert.equal(sentOf(x.e, t.id), undefined); assert.doesNotMatch((await x.e.say('Forget everything')).line!, /provider/); }
});
test('every job there is has a mark', async () => { const { by } = await import('../../assistant/src/relay.ts'), all = Object.keys(jobs).map((j) => by(j as keyof typeof jobs)); for (const m of all) assert.match(m, /^[\w.-]+ (?:off|low|medium) [0-9a-f]{8}$/); assert.equal(new Set(all.map((m) => m.split(' ')[2])).size, all.length); });
test('while the service has no key for the model: asked again after a minute, then two, and never later than an hour, and read once the key is there', async () => {
  let now = NOON; const { e, way, went } = made(() => ({ no: 'resting' }), { clock: () => now }); await yes(e); const t = await e.say(HARD), at: number[] = [];
  for (let minute = 0; minute < 8 * 60; minute++) { const had = went.length; now += 60_000; e.tick(); await e.idle(); if (went.length > had) at.push(minute); }
  const gaps = at.slice(1).map((m, i) => m - at[i]); assert.deepEqual(gaps, [1, 2, 4, 8, 16, 32, ...Array(gaps.length - 6).fill(60)]); assert.ok(gaps.length > 10);
  way.on = () => task; now += 3_600_000; e.tick(); await e.idle(); assert.notEqual((e.store.get(t.id) as { reply?: { state?: string } } | undefined)?.reply?.state, 'kept'); assert.ok(JSON.stringify(await e.once('tasks', { side: 'personal' })).toLowerCase().includes('landlord'));
});
