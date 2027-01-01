// Everything about keys, as a page asks for it: whole engines with files of their own, one server in memory, and a browser that has no lock of its own.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { b64, hash, rand } from '@vidura/crypto';
import { deviceOf, stampOf, timeOf } from '@vidura/core';
import { Account, Offline, Outdated, Refused } from '@vidura/sync';
import { MemoryServer, type Space } from '@vidura/sync/memory';

type Row = { seq: number; dev: number; n: number; box: Uint8Array };
import { createEngine as bare, type Host, type Joins } from '../src/host.ts';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';
import type { KeyBack, KeyStep, Status } from '../src/api.ts';
import type { Touched } from '../src/keys.ts';
import { STEPS } from '../src/keys.ts';
import { deviceName } from '../src/device-name.ts';
import { nodeSql, type NodeSql, whole } from './node-sql.ts';
import { accountPdf } from '../../money/test/make/index.ts';
import { month } from '../../money/test/make/month.ts';
import { forgetAll } from './twice.ts';

type Seeds = Joins['seeds'];
/** `web`: a browser, which cannot keep a key behind a fingerprint. */
const wallet = (web: boolean): Seeds & { kept: Map<string, Uint8Array> } => { const kept = new Map<string, Uint8Array>(); return { kept, load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); }, ...(web ? { drop: async (w: string) => { kept.delete(w); } } : {}) }; };
/** A passkey that goes with the person: the same two values for the same two questions. */
class Finger {
  secret = rand(32); vault = new Uint8Array(32);
  touch(ask: NonNullable<KeyBack['ask']>): Touched { if (ask.user) this.vault = new Uint8Array(ask.user); const of = (x: Uint8Array) => new Uint8Array(hash(new Uint8Array([...this.secret, ...x]))); return { credential: new Uint8Array(16), host: 'app.example', vault: this.vault, prf: { vault: of(ask.input.vault), sealed: of(ask.input.sealed) } } as Touched; }
}
const NOON = Date.UTC(2026, 11, 17, 11, 12);
/** A device that was shut out listens for ever, and would keep this file from ending. */
const open = new Set<Host>(); after(() => { for (const e of open) e.stop(); });
class Town {
  time = NOON; server = new MemoryServer(() => this.time); sent: string[] = []; constructor() { this.server.tickets = () => ['one', 'two']; } asked: unknown[] = []; told: [string, string][] = []; answer: () => unknown = () => ({ out: { acts: [], sure: true } }); ai = mind();
  /** `bare`: what is said goes the way that it goes in the app, by the ticket and the post, and only after the yes. Else the acts come from `ai`. */
  device(name: string, o: { medicines?: true; bare?: true; files?: boolean; off?: number; web?: boolean; phone?: boolean; sql?: NodeSql; seeds?: ReturnType<typeof wallet>; wipe?: (line: string) => Promise<boolean>; own?: 'finger' | 'face' | 'computer' | 'google' } = {}) {
    const d: { cut: boolean; no?: string; lines: number } = { cut: false, lines: 0 }, sql = o.sql ?? nodeSql(), seeds = o.seeds ?? wallet(o.web ?? true);
    const real = this.server.transport((_, b) => { this.sent.push(Buffer.from(b).toString('latin1')); if (d.cut) throw new Offline('cut'); });
    // `no`: a call that the server does not take, as one does that is older than the page.
    const transport: typeof real = { ...real, call: ((c, b, as) => (c === d.no ? Promise.resolve({ no: 'bad' }) : real.call(c, b, as))) as typeof real.call, ...(real.listen ? { listen: (...a: Parameters<NonNullable<typeof real.listen>>) => { d.lines++; return real.listen!(...a); } } : {}) };
    const joins: Joins & { transport: typeof transport } = { base: 'https://app.example', host: 'app.example', name, seeds, transport, wait: async (ms) => { await new Promise((r) => { setTimeout(r, ms / 1000); }); }, clockwork: { now: () => this.time + (o.off ?? 0), random: () => 0.5, after: () => 0, cancel: () => {} },
      post: async (body) => { if (d.cut) throw new Error('cut'); this.asked.push(body); return this.answer(); }, send: async (to, body) => { if (d.cut) throw new Error('cut'); this.told.push([to, body]); return { ok: true }; } };
    const e = (o.bare ? bare : createEngine)({ ...(o.bare ? {} : { relay: this.ai.relay }), clock: () => { this.time += 1000; return this.time + (o.off ?? 0); }, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins, ...(o.files ? { files: true } : {}), ...(o.medicines ? { medicines: true } : {}), papers: { thread: () => 'here' }, ...(o.wipe ? { wipe: o.wipe } : {}), ...(o.phone || o.own ? { place: () => ({ kind: o.phone ? 'phone' as const : 'web' as const, ...(o.own ? { own: o.own } : {}) }) } : {}) });
    open.add(e); return { e, d, sql, seeds, joins };
  }
}
type Dev = ReturnType<Town['device']>;
const step = async (x: Dev, s: KeyStep) => x.e.keys(s), ok = async (x: Dev, s: KeyStep): Promise<KeyBack> => { const b = await x.e.keys(s); assert.ok(b.ok, `${s.step}: ${b.line ?? b.need ?? ''}`); return b; };
const status = (x: { e: Host }): Promise<Status> => new Promise((done) => { const stop = x.e.status((s) => { queueMicrotask(() => { stop(); }); done(s); }); });
const round = async (...xs: Dev[]) => { for (let i = 0; i < 2; i++) for (const x of xs) await x.e.wake(); };
const notes = async (x: Dev) => (await x.e.once('notes', {})).items.map((n) => n.title).sort(), write = (x: Dev, text: string) => x.e.run({ do: 'write', text });
/** A key on paper that is on paper. */
const paperKey = async (x: Dev): Promise<string> => { const { paper } = await ok(x, { step: 'paper' }); await ok(x, { step: 'wrote' }); return paper!; };
const lockIt = async (x: Dev, f: Finger) => ok(x, { step: 'passkey', made: f.touch((await ok(x, { step: 'ask' })).ask!) }), touch = async (x: Dev, f: Finger) => ok(x, { step: 'finger', with: f.touch((await ok(x, { step: 'ask' })).ask!) });
const touchPaper = async (x: Dev, paper: string) => ok(x, { step: 'finger', paper });
async function begun(o: { bare?: true; files?: boolean; web?: boolean; own?: 'finger' | 'face' | 'computer' | 'google'; wipe?: (line: string) => Promise<boolean> } = {}) { const t = new Town(), a = t.device('Chrome on Linux', o); await write(a, 'Said before the invite'); await ok(a, { step: 'invite', code: t.server.invite() }); await round(a); return { t, a, f: new Finger() }; }

/** Is it a part of the bill? It is asked, both ways stand ready behind a tap, and nothing of it is read again. */
const DINNER: Says[] = [{ do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', what: 'Dinner', sum: '300', who: 'Kiran' }], owes = (e: Host) => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'moves' && e.store.find(e.store.find(x.thing)?.about)?.name === 'Kiran').map((x) => x.n! / 100));

test('an invite makes a place for what was said before it; without a connection it is kept, also over a restart, and used later', async () => {
  const t = new Town(), a = t.device('Chrome'), code = t.server.invite(); assert.deepEqual([(await status(a)).sync, (await status(a)).copy], ['none', 'These records are on this device only.']);
  assert.match((await step(a, { step: 'invite', code: 'NOTACODE00' })).line!, /used already/); a.d.cut = true; await write(a, 'In the lift');
  assert.match((await ok(a, { step: 'invite', code })).line!, /kept/); assert.equal((await status(a)).sync, 'none'); a.e.stop();
  const b = t.device('Chrome', { sql: a.sql, seeds: a.seeds }); await new Promise((r) => { setTimeout(r, 30); }); await round(b); const s = await status(b);
  assert.equal(s.sync, 'synced'); assert.match(s.copy!, /^Last locked copy: \d/); assert.equal(s.alone, true); assert.equal(t.server.spaces.size, 1); assert.deepEqual(b.sql.all("SELECT v FROM kept WHERE k = 'invite'"), []);
});
test('what was said before the vault had answered can be taken back afterwards, and so can what is shown of it: joining gives every change another number', async () => {
  const t = new Town(), a = t.device('Chrome'), said = await a.e.say('Remind me to water the plants on Friday'), there = async () => /Water the plants/.test(JSON.stringify(await a.e.once('tasks', {}))); assert.ok(await there());
  await ok(a, { step: 'invite', code: t.server.invite() }); await round(a); const now = await a.e.once('turn', { id: said.id }); assert.notEqual(now.change, said.change, 'it has another number, or this proves nothing'); assert.ok(a.e.store.history.get(now.change!), 'and the answer says that one');
  assert.ok(!JSON.stringify([...a.e.store.log.values()]).includes(said.change!), 'nor does the old one stand in what the other devices get');
  const e = await a.e.run({ do: 'undo', change: now.change! }); assert.ok(e.ok, e.line); assert.equal(await there(), false); assert.ok((await a.e.run({ do: 'undo', change: e.change! })).ok); assert.ok(await there());
  // A page that was drawn before still has the number from before on its button.
  assert.ok((await a.e.run({ do: 'undo', change: said.change! })).ok); assert.equal(await there(), false);
});
test('a question is answered with a tap after the vault has answered, for a sentence from before it', async () => {
  const t = new Town(), a = t.device('Chrome'), said = await t.ai.say(a.e, 'Dinner 900 and Kiran 300', DINNER); assert.equal(said.state, 'asking'); await ok(a, { step: 'invite', code: t.server.invite() }); await round(a);
  const d = await a.e.run({ do: 'choose', turn: said.id, key: 'part' }); assert.ok(d.ok, d.line); assert.equal((await a.e.once('turn', { id: said.id })).question, undefined); assert.deepEqual(owes(a.e), [300]);
});
test('the vault answers in the middle of a tap: the answer counts what stands and not what it has just replaced, at whatever moment', async () => {
  const tap = async (at: number) => {
    const ai = mind(), e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 5, 0), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: ai.relay }), t = await ai.say(e, 'Dinner 900 and Kiran 300', DINNER); let done = false; const p = e.run({ do: 'choose', turn: t.id, key: 'part' }).then((d) => { done = true; return d; });
    for (let i = 0; i < at; i++) await Promise.resolve(); const middle = !done; if (at >= 0 && middle) e.store.renumber('zzzzzz', e.store.retold()); assert.ok((await p).ok); const { counts } = (e.store.get(t.id) as unknown as { reply: { counts: string[] } }).reply;
    assert.ok(counts.every((c) => e.store.log.has(c)), 'it counts what is there'); const { change } = await e.once('turn', { id: t.id }); assert.ok((await e.run({ do: 'undo', change: change! })).ok); assert.deepEqual(owes(e), []); e.stop(); return { middle, n: counts.length };
  };
  const as = (await tap(-1)).n; let moments = 0; for (let at = 0; ; at++) { const { middle, n } = await tap(at); if (!middle) break; moments++; assert.equal(n, as, `moment ${at}`); } assert.ok(moments >= 4, `${moments} moments`);
});
test('only a device that is given a name: nothing is said yet, and nothing was lost', async () => {
  const t = new Town(), a = t.device('Chrome'); await ok(a, { step: 'invite', code: t.server.invite() }); await round(a); assert.equal((await status(a)).first, true); await write(a, 'x'); assert.equal((await status(a)).first, false);
});
test('a passkey, and then another browser that is opened with it: both hold one life, and each has its name', async () => {
  const { t, a, f } = await begun(); assert.match((await lockIt(a, f)).line!, /Locked with your fingerprint/); assert.equal((await status(a)).alone, undefined); assert.equal((await status(a)).lock, 'passkey');
  const b = t.device('Safari on iPhone'); await write(b, 'Alone before'); assert.equal((await step(b, { step: 'enter', with: new Finger().touch((await ok(b, { step: 'ask' })).ask!) })).ok, false);
  const back = await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); assert.match(back.line!, /^Back\. Everything is here up to today at \d/); await round(a, b);
  assert.deepEqual(await notes(a), ['Alone before', 'Said before the invite']); assert.deepEqual(await notes(b), await notes(a)); assert.equal(a.e.store.face(), b.e.store.face());
  const seen = await a.e.once('devices', {}); assert.deepEqual(seen.devices.map((d) => [d.name, d.note, !!d.go]), [['Chrome on Linux', 'This one', true], ['Safari on iPhone', 'Since today', true]]); assert.deepEqual(seen.ways.map((w) => w.name), ['Your device’s lock']); assert.ok(seen.link);
});
test('a password manager that gives no secret is said, and nothing is added', async () => {
  const { a, f } = await begun(), { prf: _, ...bare } = f.touch((await ok(a, { step: 'ask' })).ask!); assert.match((await step(a, { step: 'passkey', made: bare })).line!, /cannot open your records/); assert.equal((await status(a)).alone, true);
});
test('a paper key comes back once, opens a new device, and a wrong one says what kind of wrong it is', async () => {
  const { t, a } = await begun(), paper = await paperKey(a); assert.match(paper, /^(\w{4}-){7}\w{4}$/); assert.equal((await a.e.once('recovery', {})).state, 'kept');
  const kept = JSON.stringify([whole(a.e.store), a.sql.all('SELECT * FROM kept')]); assert.ok(!kept.includes(paper!)); assert.ok(!t.sent.some((x) => x.includes(paper!) || x.includes(paper!.replaceAll('-', ''))));
  const b = t.device('Firefox'), other = await begun(), foreign = await paperKey(other.a);
  assert.match((await step(b, { step: 'enter', paper: paper!.replace(/.$/, (c) => (c === '0' ? '2' : '0')) })).line!, /A letter or two/); assert.match((await step(b, { step: 'enter', paper: foreign })).line!, /does not open these/);
  assert.equal((await status(b)).sync, 'none'); await ok(b, { step: 'enter', paper: paper!.toLowerCase().replaceAll('-', ' ') }); await round(b); assert.deepEqual(await notes(b), ['Said before the invite']);
});
test('the page asks for two things at once when it opens: the link begun in one of them is known to the yes', async () => {
  const { t, a } = await begun(), paper = await paperKey(a); await touchPaper(a, paper); const b = t.device('Laptop'), secret = (await ok(a, { step: 'code' })).secret!, other = ok(a, { step: 'link', secret });
  await Promise.all([ok(b, { step: 'link', secret }), ok(b, { step: 'ask' }), other]); const [, y] = await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]); assert.match(y.line!, /You are in/);
});
test('what was said a moment ago is said to be waiting, until the server has it', async () => {
  const { a } = await begun(); assert.match((await status(a)).copy!, /^Last locked copy/); await write(a, 'Just now'); const s = await status(a); assert.equal(s.sync, 'waiting'); assert.doesNotMatch(s.copy!, /^Last locked copy/); await round(a); assert.match((await status(a)).copy!, /^Last locked copy/); assert.equal((await status(a)).sync, 'synced');
});
test('a link with choices opens them for records that are here already, says so once, and another device hears it from the server', async () => {
  const { t, a } = await begun({ bare: true }), costumes = 'Can I say yes to forty costumes?', closed = /I do not help with choices yet/; t.answer = () => ({ out: { acts: [{ do: 'choice', what: 'forty costumes', kind: 'go' }], sure: true } });
  await a.e.run({ do: 'connect', source: 'model', on: true }); assert.match((await a.e.say(costumes)).line!, closed); assert.equal((await ok(a, { step: 'invite', code: t.server.invite() })).line, undefined); assert.match((await a.e.say(costumes)).line!, closed, 'an ordinary link');
  const code = t.server.invite(30, ['choices']); assert.match((await ok(a, { step: 'invite', code })).line!, /^You can ask me about choices now/); assert.doesNotMatch((await a.e.say(costumes)).line ?? '', closed); assert.equal((await ok(a, { step: 'invite', code })).line, undefined, 'nothing new the second time');
  assert.equal(a.e.ctx().medicines, 'closed'); const f = new Finger(); await lockIt(a, f); await round(a); const b = t.device('Laptop', { bare: true }); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(b); await b.e.idle(); assert.doesNotMatch((await b.e.say(costumes)).line ?? '', closed);
});
test('the device that began the records never says that they are on their way: not with a key at Google, and not before the first copy', async () => {
  const t = new Town(), f = new Finger(), a = t.device('Chrome', { own: 'google' }), call = a.joins.transport.call.bind(a.joins.transport); a.joins.transport.call = (async (name: 'pull', body: never, token?: string) => { if (name === 'pull') throw new Offline('late'); return call(name, body, token); }) as never;
  await step(a, { step: 'invite', code: t.server.invite() }); await ok(a, { step: 'passkey', made: f.touch((await ok(a, { step: 'ask' })).ask!), google: true }); const s = await status(a); assert.deepEqual([s.first, s.start, s.sync], [true, 'hello', 'offline']); assert.doesNotMatch((await a.e.once('day', { day: '2026-12-17' })).empty ?? '', /on their way/); assert.equal((await a.e.once('sealed', {})).none, 'Nothing is sealed yet.');
});
test('in, but the records have not come: nothing here says that there is nothing, until they are here', async () => {
  const { t, a, f } = await begun(), { paper } = await ok(a, { step: 'paper' }); await touchPaper(a, paper!); assert.ok((await a.e.run({ do: 'seal', kind: 'pan', value: 'ABCPE1234F' })).ok); await round(a);
  const b = t.device('Firefox'), call = b.joins.transport.call.bind(b.joins.transport); let held = true; b.joins.transport.call = (async (name: 'pull', body: never, token?: string) => { if (held && name === 'pull') throw new Offline('late'); return call(name, body, token); }) as never;
  const said = await ok(b, { step: 'enter', paper: paper! }); assert.match(said.line!, /still on their way/); const none = async () => (await b.e.once('sealed', {})).none, day = async () => (await b.e.once('day', { day: '2026-12-17' })).empty;
  assert.equal(await none(), 'Nothing sealed has reached this device yet.'); assert.match((await day())!, /still on their way/); const s = await status(b); assert.deepEqual([s.first, s.start, s.sync], [false, undefined, 'offline']); assert.doesNotMatch(s.copy!, /^Last/);
  held = false; await round(b); assert.equal((await b.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!.set, true); assert.equal(await none(), 'Nothing is sealed yet.'); held = true; await b.e.wake(); assert.equal(await none(), 'Nothing sealed has reached this device yet.');
  // While the server is being asked, nobody knows yet either.
  held = false; await ok(b, { step: 'hear' }); assert.equal(await none(), 'Nothing is sealed yet.');
  let answer = () => {}; const slow = new Promise<void>((yes) => { answer = yes; }), quick = b.joins.transport.call; b.joins.transport.call = (async (name: 'pull', body: never, token?: string) => { await slow; return quick(name, body, token); }) as never;
  const asked = b.e.keys({ step: 'hear' }); await new Promise((r) => { setTimeout(r, 5); }); assert.equal(await none(), 'Nothing sealed has reached this device yet.'); answer(); await asked; assert.equal(await none(), 'Nothing is sealed yet.');
});
test('a no on the first device is told on the new one at once, before its own yes and after it, and nothing more; a yes is never taken for a no', async () => {
  const { t, a } = await begun(), paper = await paperKey(a), NO = 'Your other device said no. Nothing was opened.', b = t.device('Laptop'), meet = async () => { await touchPaper(a, paper); const secret = (await ok(a, { step: 'code' })).secret!; await Promise.all([ok(a, { step: 'link', secret }), ok(b, { step: 'link', secret })]); };
  await meet(); const heard = step(b, { step: 'whether' }); await ok(a, { step: 'no' }); assert.deepEqual(await heard, { ok: false, line: NO }); assert.equal((await step(b, { step: 'yes' })).ok, false, 'that meeting is over');
  await meet(); const yes = step(b, { step: 'yes' }); await ok(a, { step: 'no' }); assert.deepEqual([(await yes).ok, (await yes).line], [false, NO]); assert.equal((await a.e.once('devices', {})).devices.length, 1);
  await meet(); const quiet = step(b, { step: 'whether' }); const [x, y] = await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]); await ok(a, { step: 'no' }); assert.match(x.line!, /It is in/); assert.match(y.line!, /You are in/); assert.equal((await quiet).line, undefined); await round(a, b); assert.deepEqual(await notes(b), ['Said before the invite']);
});
test('one touch makes the first lock and lets the device in that waits for it, and it opens nothing else: no other link, no key on paper, not a second time, and not where a lock was before', async () => {
  const { t, a, f } = await begun(), b = t.device('Laptop'), secret = async (x = a) => (await ok(x, { step: 'code' })).secret!, waits = await secret(), first = async (x: Dev, y: Finger, goOn: string) => ok(x, { step: 'passkey', made: y.touch((await ok(x, { step: 'ask' })).ask!), goOn }); assert.equal((await step(a, { step: 'link', secret: waits })).lone, true);
  assert.match((await first(a, f, waits)).line!, /^Locked/); await ok(a, { step: 'ask' });
  await Promise.all([ok(a, { step: 'link', secret: waits }), ok(b, { step: 'link', secret: waits })]); const [x] = await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]); assert.equal(typeof x.me, 'string'); await round(a, b); assert.deepEqual(await notes(b), await notes(a));
  assert.equal((await step(a, { step: 'link', secret: waits })).need, 'finger', 'once'); await touch(a, f); const more = await secret(); await touch(a, f); await first(a, new Finger(), more); assert.equal((await step(a, { step: 'link', secret: more })).need, 'finger', 'a lock beside another one');
  for (const [what, other] of Object.entries({ 'a key on paper': { step: 'paper' }, 'another link': { step: 'link', secret: b64(rand(32)) }, 'whoever leaves the page': { step: 'no' } } satisfies Record<string, KeyStep>)) {
    const c = await begun(), code = await secret(c.a); await first(c.a, c.f, code); const got = await step(c.a, other); if (other.step !== 'no') assert.equal(got.need, 'finger', what); assert.equal((await step(c.a, { step: 'link', secret: code })).need, 'finger', `${what} ends it`);
  }
  // A phone asks for its own lock by itself, so there the gate alone would not tell a first lock from a second one.
  const p = await begun({ web: false }), load = p.a.seeds.load, seeds = p.a.seeds as { prove?: () => Promise<'yes'> }; let asked = 0; seeds.prove = async () => { asked++; return 'yes'; }; p.a.seeds.load = async (w) => { if (w === 'sealed') asked++; return load(w); };
  const guest = p.t.device('Laptop'), letIn = async (y: Finger) => { const code = await secret(p.a); await first(p.a, y, code); asked = 0; await Promise.all([ok(p.a, { step: 'link', secret: code }), ok(guest, { step: 'link', secret: code })]); await ok(p.a, { step: 'no' }); await ok(guest, { step: 'no' }); return asked; };
  assert.equal(await letIn(p.f), 0, 'the first lock'); assert.ok(await letIn(new Finger()) > 0, 'the second one: the phone asks');
  // Nobody comes: it is shut again, and not left open for what is asked next.
  const d = await begun(), code = await secret(d.a); await first(d.a, d.f, code); d.a.d.cut = true; assert.equal((await step(d.a, { step: 'link', secret: code })).ok, false); d.a.d.cut = false; assert.equal((await step(d.a, { step: 'paper' })).need, 'finger');
  // It ends before the gate has taken the touch, as when another device has just changed who may open: shut too.
  const v = await begun(), last = await secret(v.a), real = Account.prototype.linkOther; await first(v.a, v.f, last); Account.prototype.linkOther = async () => { throw new Refused('lone'); };
  try { assert.equal((await step(v.a, { step: 'link', secret: last })).ok, false); } finally { Account.prototype.linkOther = real; } assert.equal((await step(v.a, { step: 'paper' })).need, 'finger');
  // And where it breaks before the touch was taken for anything.
  const g = await begun(), early = await secret(g.a), link = Account.prototype.linkOther; await first(g.a, g.f, early); Account.prototype.linkOther = async () => { throw new Offline('cut'); };
  try { assert.equal((await step(g.a, { step: 'link', secret: early })).ok, false); } finally { Account.prototype.linkOther = link; } assert.equal((await step(g.a, { step: 'paper' })).need, 'finger', 'nothing is left open');
});
test('six digits: the same on both, nothing before both said yes, and a no opens nothing', async () => {
  const { t, a } = await begun(), b = t.device('Laptop'); assert.match((await step(a, { step: 'link', secret: (await ok(a, { step: 'code' })).secret! })).line!, /First make a key on paper/);
  const paper = await paperKey(a); assert.equal((await step(a, { step: 'link', secret: (await ok(a, { step: 'code' })).secret! })).need, 'finger', 'a second device is let in with the lock, and not without'); await touchPaper(a, paper); const code = await ok(b, { step: 'code' }), secret = code.secret!; assert.equal(code.link, `https://app.example/link#${secret}`);
  const [old, fresh] = await Promise.all([ok(a, { step: 'link', secret }), ok(b, { step: 'link', secret })]); assert.match(old.digits!, /^\d{3} \d{3}$/); assert.equal(old.digits, fresh.digits); assert.deepEqual([old.side, fresh.side], ['old', 'new']);
  await ok(a, { step: 'no' }); assert.equal((await step(a, { step: 'yes' })).ok, false); assert.equal((await a.e.once('devices', {})).devices.length, 1); await ok(b, { step: 'no' });
  await touchPaper(a, paper); const again = (await ok(a, { step: 'code' })).secret!; await Promise.all([ok(a, { step: 'link', secret: again }), ok(b, { step: 'link', secret: again })]); const [x, y] = await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]);
  assert.match(x.line!, /It is in/); assert.match(y.line!, /You are in/); await round(a, b); assert.deepEqual(await notes(b), ['Said before the invite']);
});
test('a lost device is shut out: it fetches nothing more, says so, and can still be emptied', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); const b = t.device('Old phone'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b);
  const id = (await a.e.once('devices', {})).devices.find((d) => d.name === 'Old phone')!.id; assert.deepEqual((await a.e.once('device', { id })).is, 'device'); await touch(a, f); assert.match((await ok(a, { step: 'remove', id })).line!, /^Shut out\./);
  await write(a, 'After the loss'); await round(a, b); const s = await status(b); assert.equal(s.stopped, 'removed'); assert.match(s.copy!, /shut out/); assert.ok(!(await notes(b)).includes('After the loss'));
  await write(b, 'Still mine'); assert.ok((await notes(b)).includes('Still mine')); assert.equal((await forgetAll(b.e)).need, 'finger'); await touch(b, f); assert.ok((await forgetAll(b.e)).ok); assert.deepEqual(await notes(b), []); await round(a); assert.equal((await status(a)).sync, 'synced');
});

const PAN = 'ABCPE1234F';
test('a sealed fact: asks for the finger each time, is locked on the disk and on the way, and opens on the other device', async () => {
  const { t, a, f } = await begun(); assert.match((await a.e.run({ do: 'seal', kind: 'pan', value: PAN })).line!, /no lock on this device/); await lockIt(a, f);
  assert.deepEqual(await a.e.run({ do: 'seal', kind: 'pan', value: PAN }), { ok: false, need: 'finger' }); assert.match((await a.e.run({ do: 'seal', kind: 'pan', value: '1234' })).line!, /five letters/);
  await touch(a, f); assert.ok((await a.e.run({ do: 'seal', kind: 'pan', value: 'abcpe 1234f' })).ok); assert.equal((await a.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!.set, true);
  assert.deepEqual(await step(a, { step: 'show', kind: 'pan' }), { ok: false, need: 'finger' }, 'one touch was for one thing'); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN); assert.equal((await step(a, { step: 'show', kind: 'pan' })).need, 'finger');
  const b = t.device('Safari'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b); await touch(b, f); assert.equal((await ok(b, { step: 'show', kind: 'pan' })).value, PAN);
  const disk = JSON.stringify([whole(a.e.store), a.sql.all('SELECT * FROM log'), a.sql.all('SELECT * FROM kept'), a.sql.all('SELECT * FROM words')]); assert.ok(!/ABCPE1234F/i.test(disk)); assert.ok(!t.sent.some((x) => /ABCPE1234F/i.test(x)));
});
test('a card keeps its last four digits and no more', async () => {
  const { a, f } = await begun(); await lockIt(a, f); await touch(a, f); await a.e.run({ do: 'seal', kind: 'card', value: '4111 1111 1111 4321' }); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'card' })).value, '4321');
});
test('a sentence that waits for "Is there a secret in this?" opens in a browser with the passkey or the key on paper, is on no wire, and is not on the other device', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); const said = "Amma's bank password is plumbers arriving", x = await a.e.say(said); assert.ok(x.doubt?.marks); await round(a);
  const b = t.device('Safari'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b); a.e.stop();
  const day = async (e: Host) => e.once('day', { day: '2026-12-17' }); assert.equal((await day(b.e)).doubts, undefined); assert.ok(!t.sent.some((m) => m.includes('plumbers')));
  const c = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); await round(c); assert.equal((await day(c.e)).doubts?.length, 1);
  const show = { do: 'choose', turn: x.id, key: 'show' } as const, seen = async () => (await c.e.once('turn', { id: x.id })).said;
  assert.deepEqual(await c.e.run(show), { ok: false, need: 'finger' }); assert.equal(await seen(), ''); await touch(c, f); assert.ok((await c.e.run(show)).ok); assert.equal(await seen(), said);
  t.time += 6 * 60_000; assert.deepEqual(await c.e.run(show), { ok: false, need: 'finger' }, 'one touch was for one thing');
});
test('a PAN typed into the say bar: caught, sealed after a touch, and nowhere in words', async () => {
  const { a, f } = await begun(); await lockIt(a, f); const x = await a.e.say(`My PAN is ${PAN}`); assert.equal(x.state, 'stopped'); assert.deepEqual(x.question?.options.map((o) => o.key), ['seal', 'forget']);
  assert.deepEqual(await a.e.run({ do: 'choose', turn: x.id, key: 'seal' }), { ok: false, need: 'finger' }); await touch(a, f); assert.ok((await a.e.run({ do: 'choose', turn: x.id, key: 'seal' })).ok); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN);
  assert.ok(!whole(a.e.store).includes(PAN));
});
test('a second one of a kind never takes the place of the first without a yes, on the page or in the say bar', async () => {
  const { a, f } = await begun(); await lockIt(a, f); const seal = async (value: string, over?: true) => { await touch(a, f); return a.e.run({ do: 'seal', kind: 'pan', value, ...(over ? { over } : {}) }); }, seen = async () => { await touch(a, f); return (await ok(a, { step: 'show', kind: 'pan' })).value; };
  await seal('ABCPE1234F'); const no = await seal('ABCPE9999F'); assert.deepEqual([no.ok, no.taken], [false, true]); assert.match(no.line!, /^PAN: one is sealed already.*take its place\.$/); assert.equal(await seen(), 'ABCPE1234F');
  const t = await a.e.say('My PAN is ABCPE9999F'); assert.match(t.question!.text, /one is sealed already/); assert.equal(t.question!.options[0].label, 'Put it in its place'); await a.e.run({ do: 'choose', turn: t.id, key: 'forget' }); assert.equal(await seen(), 'ABCPE1234F');
  assert.ok((await seal('ABCPE9999F', true)).ok); assert.equal(await seen(), 'ABCPE9999F');
  // Asked while there was none, and one came meanwhile.
  await a.e.run({ do: 'forget', id: 'sealed:pan' }); const u = await a.e.say('My PAN is ABCPE1234F'); assert.doesNotMatch(u.question!.text, /already/); await seal('ABCPE9999F'); await touch(a, f);
  assert.equal((await a.e.run({ do: 'choose', turn: u.id, key: 'seal' })).taken, true); assert.equal(await seen(), 'ABCPE9999F'); assert.equal((await a.e.once('turn', { id: u.id })).question?.options[0].label, 'Put it in its place'); await touch(a, f); assert.ok((await a.e.run({ do: 'choose', turn: u.id, key: 'seal' })).ok); assert.equal(await seen(), 'ABCPE1234F');
});
test('what was sealed can be forgotten, and the same kind sealed again: on this device and on the other', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); const seal = async (value: string) => { await touch(a, f); return a.e.run({ do: 'seal', kind: 'pan', value }); }, row = async (x: Dev) => (await x.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!, seen = async (x: Dev) => { await touch(x, f); return (await ok(x, { step: 'show', kind: 'pan' })).value; };
  const b = t.device('Firefox'), it = f.touch((await ok(b, { step: 'ask' })).ask!); await ok(b, { step: 'enter', with: it });
  for (const value of ['ABCPE1234F', 'ABCPE9999F', 'ABCPE5555F']) { assert.ok((await seal(value)).ok); await round(a, b); assert.equal(await seen(a), value); assert.equal(await seen(b), value); assert.ok((await a.e.run({ do: 'forget', id: (await row(a)).id! })).ok); await round(a, b); assert.deepEqual([(await row(a)).set, (await row(b)).set], [false, false]); }
});
test('the devices are not among the things Vidura knows about a person', async () => {
  const { a } = await begun(); for (const about of [undefined, 'people', 'you', 'before', 'money', 'body', 'home']) assert.doesNotMatch(JSON.stringify(await a.e.once('known', about ? { about } : {})), /Chrome on Linux|holder:/); assert.doesNotMatch(JSON.stringify(await a.e.once('find', { words: 'Chrome' })), /holder:/);
});
test('a locked statement opens with what is sealed, after a touch; the password goes nowhere', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); for (const [kind, value] of [['name', 'Meera Sample'], ['born', '1991-03-07']] as const) { await touch(a, f); assert.ok((await a.e.run({ do: 'seal', kind, value })).ok); }
  const bytes = accountPdf(month(true).account, 'lined', { lock: { with: 'aes-128', password: 'MEER0703' } }), hand = (b = bytes) => a.e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes: b });
  const d = await hand(); assert.deepEqual([d.asks?.key, d.asks?.finger, d.asks?.options.map((o) => o.key)], ['finger', true, ['open', 'keep']]);
  assert.equal((await a.e.run({ do: 'paper', paper: d.asks!.paper, key: 'finger', option: 'open' })).asks?.key, 'finger', 'without a touch it asks again'); await touch(a, f); let r = await a.e.run({ do: 'paper', paper: d.asks!.paper, key: 'finger', option: 'open' });
  for (let i = 0; r.asks && i < 5; i++) r = await a.e.run({ do: 'paper', paper: r.asks.paper, key: r.asks.key, option: r.asks.options[0].key }); assert.ok(r.change, r.line); await round(a);
  const all = JSON.stringify([whole(a.e.store), a.sql.all('SELECT * FROM kept')]); for (const x of ['MEER0703', '1991-03-07']) { assert.ok(!all.includes(x)); assert.ok(!t.sent.some((y) => y.includes(x))); }
  const kept = await hand(accountPdf(month(true).account, 'lined', { lock: { with: 'aes-128', password: 'OTHER999' } })), left = kept.asks ? await a.e.run({ do: 'paper', paper: kept.asks.paper, key: 'finger', option: 'keep' }) : kept; assert.match(left.line!, /locked, so I have only kept it/);
});

test('a locked statement that was shared waits in the bell for the touch: it is asked once, "Leave it" keeps the file, and with the touch it is filed', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); for (const [kind, value] of [['name', 'Meera Sample'], ['born', '1991-03-07']] as const) { await touch(a, f); assert.ok((await a.e.run({ do: 'seal', kind, value })).ok); }
  const bytes = accountPdf(month(true).account, 'lined', { lock: { with: 'aes-128', password: 'MEER0703' } }), card = async () => (await a.e.once('bell', {})).questions.filter((q) => q.asks), files = () => a.e.store.things('file').length;
  let n = 0; const share = async () => { const id = `p${++n}`; assert.deepEqual(await a.e.take([{ id, at: t.time, source: 'share', kind: 'file', body: { name: 'december.pdf', type: 'application/pdf', size: bytes.length } }], async () => bytes as Uint8Array<ArrayBuffer>), [id]); await a.e.idle(); };
  await share(); await share(); let [q, ...more] = await card(); assert.deepEqual([more.length, q.title, q.asks!.finger, q.asks!.options.map((o) => o.key)], [0, 'A statement is here.', true, ['open', 'keep']]); const both = files(); assert.equal(both, 2);
  const left = await a.e.run({ do: 'paper', paper: q.asks!.paper, key: 'finger', option: 'keep' }); assert.match(left.line!, /locked, so I have only kept it/); assert.deepEqual([(await card()).length, files()], [0, both], 'left as it is, and not thrown away');
  await share(); [q] = await card(); await touch(a, f); let r = await a.e.run({ do: 'paper', paper: q.asks!.paper, key: 'finger', option: 'open' }); assert.notEqual(r.asks?.key, 'shall', 'she opened it herself'); for (let i = 0; r.asks && i < 5; i++) r = await a.e.run({ do: 'paper', paper: r.asks.paper, key: r.asks.key, option: r.asks.options[0].key });
  assert.ok(r.change, r.line); assert.match(r.line!, /entries/); assert.deepEqual(await card(), []);
});
test('a sentence the device cannot read goes to the relay only after the yes, with a ticket and nothing that says who asks', async () => {
  const { t, a } = await begun({ bare: true }); const x = await a.e.say('zephyr quilt marmalade ponder'); assert.equal(t.asked.length, 0); assert.equal((await status(a)).model, 'ask'); assert.equal(x.state, 'kept');
  await a.e.run({ do: 'connect', source: 'model', on: true }); a.e.tick(); await a.e.idle(); assert.equal(t.asked.length, 1); const b = t.asked[0] as Record<string, unknown>; assert.deepEqual(Object.keys(b).sort(), ['input', 'job', 'ticket', 'version']);
  const me = Buffer.from((await ok(a, { step: 'ask' })).ask!.user!).toString('base64url'); assert.ok(!JSON.stringify(b).includes(me));
});
test('the way that comes with an invite passes the same gate, in any order of saying, yes, no, taking back, losing the connection and a restart', async () => {
  let seen = 0;
  for (let life = 1; life <= 12; life++) {
    let s = life * 7919; const pick = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; }, { t, a } = await begun({ bare: true }); let x = a, on: boolean | undefined; const had = new Map<string, number>(), given: string[] = [], WORDS = 'zephyr quilt marmalade ponder velvet gravel lantern orchid pebble thimble'.split(' '), tag = (i: number) => `zz${[life, i].map((n) => String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26))).join('')}zz`; let answers = 0;    // in letters: a number that says nothing would be hidden on the way

    // It holds for the sentence itself and for those before it that go along with it. A sentence is covered by the yes that stood when it was said, or by the first answer of all if that came after it and was a yes.
    const model = async (yes: boolean) => { if (on === yes) return; assert.ok((await x.e.run({ do: 'connect', source: 'model', on: yes })).ok); on = yes; answers++; };
    for (let i = 0; i < 30; i++) {
      const before = t.asked.length, k = pick(10);
      if (k < 5) { const w = `${WORDS[pick(10)]} ${WORDS[pick(10)]} ${tag(i)} please`; had.set(tag(i), answers); given.push(w); await x.e.say(w); } else if (k === 5) await model(true); else if (k === 6) await model(false);
      else if (k === 7) { x.d.cut = !x.d.cut; } else if (k === 8) { await x.e.wake(); x.e.tick(); } else { x.e.stop(); await x.e.idle(); x = t.device('Chrome on Linux', { bare: true, sql: x.sql, seeds: x.seeds }); await x.e.wake(); }
      await x.e.idle();
      for (const b of t.asked.slice(before)) for (const [which] of JSON.stringify(b).matchAll(/zz[a-z]{4}zz/g)) { seen++; const at = had.get(which)!; assert.equal(on, true, `life ${life}, step ${i}: ${which} went while the answer was not yes`); assert.ok(at === answers || (at === 0 && answers === 1), `life ${life}, step ${i}: ${which} is older than a no`); }
    }
    x.e.stop();
  }
  assert.ok(seen > 20, `${seen} sentences reached the model`);
});
test('without a connection the words are kept, and read when it is back', async () => {
  const { t, a } = await begun({ bare: true }); await a.e.run({ do: 'connect', source: 'model', on: true }); a.d.cut = true; const x = await a.e.say('zephyr quilt marmalade ponder'); assert.match(x.line!, /read it when there is a connection/); assert.equal((await status(a)).waiting, 1);
  a.d.cut = false; await a.e.wake(); await a.e.idle(); assert.equal(t.asked.length, 1); assert.equal((await status(a)).waiting, 0);
});
test('before there is a vault nobody is asked, and nothing is sent', async () => { const t = new Town(), a = t.device('Chrome', { bare: true }); await a.e.run({ do: 'connect', source: 'model', on: true }); await a.e.say('zephyr quilt marmalade'); assert.equal((await status(a)).model, undefined); assert.deepEqual([t.asked.length, t.sent.length], [0, 0]); });

test('a server put back to an earlier day: the device stops copying and says so, and keeps new words', async () => {
  const { t, a } = await begun(); const space = [...t.server.spaces.values()][0] as Space, early = { head: space.head, log: [...space.log], seats: new Map(space.seats) }; await write(a, 'The next day'); await round(a); space.head = early.head; space.log.splice(0, space.log.length, ...early.log); space.seats = early.seats;
  await round(a); const s = await status(a); assert.equal(s.stopped, 'fault'); assert.match(s.copy!, /stopped copying\. Your records are safe on this device/); assert.notEqual(s.sync, 'synced');
  assert.ok((await write(a, 'After the fault')).ok); assert.deepEqual(await notes(a), ['After the fault', 'Said before the invite', 'The next day']);
  const again = t.device('Chrome', { sql: a.sql, seeds: a.seeds }); await round(again); assert.equal((await status(again)).stopped, 'fault'); assert.equal((await notes(again)).length, 3);
});
test('the server does not take what is new for a while: it waits and says of when the copy is, after an hour it says so, and it goes on without a new page', async () => {
  const { t, a } = await begun(); a.d.no = 'push'; await write(a, 'The next day'); await round(a); let s = await status(a); assert.deepEqual([s.stopped, s.sync], [undefined, 'waiting']); assert.match(s.copy!, /^Waiting to be copied: .*\. Last locked copy: \d/); assert.doesNotMatch(s.copy!, /connection|stopped/);
  for (let i = 0; i < 5; i++) { t.time += 900_000; await round(a); } s = await status(a); assert.equal(s.stopped, 'fault'); assert.match(s.copy!, /^For an hour the server has not taken what is here, so the locked copy is an older one\. .*every quarter of an hour\.$/);
  a.d.no = undefined; t.time += 900_000; await round(a); s = await status(a); assert.deepEqual([s.stopped, s.sync], [undefined, 'synced']); assert.match(s.copy!, /^Last locked copy: /);
  const u = new Town(), b = u.device('Chrome'); b.d.no = 'push'; await write(b, 'The first'); await ok(b, { step: 'invite', code: u.server.invite() }); await round(b); assert.match((await status(b)).copy!, /^Waiting to be copied: .*\. There is no locked copy yet\.$/);
  for (let i = 0; i < 5; i++) { u.time += 900_000; await round(b); } assert.match((await status(b)).copy!, /so there is no locked copy yet\./);
});
test('the server lost its own key, and every device was told that it is shut out: once the key is back, they go on by themselves and listen again', async () => {
  const { t, a } = await begun(), server = t.server as { secret: Uint8Array }, key = server.secret, had = a.d.lines; server.secret = rand(32); await write(a, 'Meanwhile'); await round(a); assert.equal((await status(a)).stopped, 'removed');
  server.secret = key; t.time += 900_000; await round(a); const s = await status(a); assert.deepEqual([s.stopped, s.sync], [undefined, 'synced']); assert.ok(a.d.lines > had, 'and hears of others again');
});
test('copying that stopped is tried again when she asks, and a difference between two devices is told calmly', async () => {
  const { t, a } = await begun(), space = [...t.server.spaces.values()][0] as Space, head = space.head, log = [...space.log]; await write(a, 'The next day'); await round(a); const now = { head: space.head, log: [...space.log] }; space.head = head; space.log.splice(0, space.log.length, ...log); await round(a); assert.equal((await status(a)).stopped, 'fault');
  a.d.cut = true; assert.match((await step(a, { step: 'again' })).line!, /needs a connection/); assert.equal((await status(a)).stopped, 'fault'); a.d.cut = false;
  const no = await step(a, { step: 'again' }); assert.equal(no.ok, false); assert.match(no.line!, /still does not fit/); assert.equal((await status(a)).stopped, 'fault'); space.head = now.head; space.log.splice(0, space.log.length, ...now.log); await round(a); assert.equal((await status(a)).stopped, 'fault', 'not by itself');
  assert.match((await ok(a, { step: 'again' })).line!, /goes on/); const s = await status(a); assert.deepEqual([s.stopped, s.sync], [undefined, 'synced']); assert.doesNotMatch(s.copy!, /not hold quite the same/);
  // A mistake of ours: the same boxes, and other words on the second device. The first folds, and says what its records look like.
  const b = t.device('Firefox'); await ok(b, { step: 'enter', paper: await paperKey(a) }); await round(b, a); b.e.stop(); b.sql.run("UPDATE rec SET body = replace(body, 'The next day', 'The next year')"); const c = t.device('Firefox', { sql: b.sql, seeds: b.seeds }); await round(c); assert.doesNotMatch((await status(c)).copy!, /quite the same/);
  const gone = (await a.e.once('notes', {})).items.find((n) => n.title === 'Said before the invite')!; assert.ok((await a.e.run({ do: 'forget', id: gone.id } as never)).ok); await round(a); t.time += 15 * 60_000; await round(a, c);
  const d = await status(c); assert.deepEqual([d.stopped, d.sync], [undefined, 'synced']); assert.match(d.copy!, /^Last locked copy: .*\. Two of your devices do not hold quite the same\./); assert.doesNotMatch((await status(a)).copy!, /quite the same/);
});
test('a server that hides a box, swaps two, or sends one twice is found out: the copying stops, and nobody is told that all is copied', async () => {
  const lies: [string, (rows: Row[]) => Row[]][] = [['hides', (r) => r.filter((_, i) => i !== 1)], ['swaps', (r) => r], ['repeats', (r) => [...r.slice(0, 2), ...r.slice(1)]]];
  for (const [how, lie] of lies) {
    const { t, a } = await begun(), paper = await paperKey(a); for (const x of ['One', 'Two', 'Three', 'Four']) { await write(a, x); await round(a); }
    if (how === 'swaps') { const { log } = [...t.server.spaces.values()][0]; [log[1].box, log[2].box] = [log[2].box, log[1].box]; }
    const b = t.device('Firefox'), call = b.joins.transport.call.bind(b.joins.transport); b.joins.transport.call = (async (name: string, body: never, token?: string) => { const r = await call(name as 'pull', body, token); return name === 'pull' && 'rows' in r && r.rows.length > 3 ? { ...r, rows: lie(r.rows as Row[]) } : r; }) as never;
    await b.e.keys({ step: 'enter', paper: paper! }); await b.e.wake(); const s = await status(b); assert.equal(s.stopped, how === 'swaps' ? 'broken' : 'fault', how); assert.notEqual(s.sync, 'synced', how); assert.match(s.copy!, /stopped copying/, how);
  }
});
test('a key on paper counts from the moment she says that she has it, and not before; the old one works until then', async () => {
  const { t, a } = await begun(), first = (await ok(a, { step: 'paper' })).paper!; await round(a); assert.equal((await status(a)).alone, true); assert.notEqual((await a.e.once('recovery', {})).state, 'kept'); assert.match((await a.e.once('devices', {})).line!, /only device that can open/); assert.deepEqual((await a.e.once('devices', {})).ways.map((w) => [w.name, w.note, w.go]), [['Key on paper', 'Not confirmed yet. Since today', { to: 'device', id: (await a.e.once('devices', {})).ways[0].id }]]);
  await ok(a, { step: 'wrote' }); assert.equal((await status(a)).alone, undefined); assert.equal((await a.e.once('recovery', {})).state, 'kept');
  assert.equal((await step(a, { step: 'paper' })).need, 'finger'); await touchPaper(a, first); const next = (await ok(a, { step: 'paper' })).paper!, b = t.device('Firefox'), c = t.device('Safari'); await ok(b, { step: 'enter', paper: first });
  a.d.cut = true; await ok(a, { step: 'wrote' }); a.d.cut = false; await round(a, b); assert.equal((await step(c, { step: 'enter', paper: first })).ok, false, 'written down in a lift: done with the next round'); await ok(c, { step: 'enter', paper: next });
});
test('one piece of the copy does not open: the copying stops and that is said, she says go on, and everything else is there', async () => {
  const { t, a } = await begun(), paper = await paperKey(a); for (const x of ['One', 'Two', 'Three']) { await write(a, x); await round(a); }
  const space = [...t.server.spaces.values()][0], b = t.device('Firefox'), row = space.log.at(-2)!, good = row.box; row.box = good.slice(); row.box[40] ^= 1; assert.match((await ok(b, { step: 'enter', paper })).line!, /^You are in\. One piece .* does not open/, 'and not that a connection is all it needs'); await round(b);
  const s = await status(b); assert.equal(s.stopped, 'broken'); assert.match(s.copy!, /One piece .* does not open/); assert.ok((await write(b, 'Meanwhile')).ok); await round(b); assert.equal((await status(b)).stopped, 'broken', 'nothing goes on by itself');
  assert.match((await ok(b, { step: 'goOn' })).line!, /went on without/); await round(b, a); assert.equal((await status(b)).stopped, undefined); assert.equal((await status(b)).sync, 'synced');
  assert.deepEqual(await notes(b), ['Meanwhile', 'One', 'Said before the invite', 'Three']); assert.deepEqual(await notes(a), ['Meanwhile', 'One', 'Said before the invite', 'Three', 'Two']); assert.equal((await step(b, { step: 'goOn' })).ok, false, 'there is nothing to go on from');
});
test('a phone whose fingerprints changed asks for another way in once, and then opens what was sealed by itself again', async () => {
  const { a, f } = await begun({ web: false }); await lockIt(a, f); assert.ok((await a.e.run({ do: 'seal', kind: 'pan', value: PAN })).ok); assert.equal((await status(a)).lock, 'here');
  a.seeds.kept.set('sealed', rand(32)); assert.equal((await step(a, { step: 'show', kind: 'pan' })).need, 'finger'); assert.equal((await status(a)).lock, 'passkey'); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN);
  assert.equal((await status(a)).lock, 'here'); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN, 'and now without it');
});
test('a phone that alone could open what is sealed, and cannot any more: it says so, and starts again only after a yes', async () => {
  const { a } = await begun({ web: false }), seal = (over?: true) => a.e.run({ do: 'seal', kind: 'pan', value: PAN, ...(over ? { over } : {}) }); assert.ok((await seal()).ok); await round(a); a.seeds.kept.set('sealed', rand(32));
  assert.equal((await step(a, { step: 'show', kind: 'pan' })).ok, false); assert.ok((await a.e.run({ do: 'forget', id: 'sealed:pan' })).ok); const no = await seal(); assert.deepEqual([no.ok, no.taken], [false, true]); assert.match(no.line!, /no longer opens, on any device/);
  assert.ok((await seal(true)).ok); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN); assert.ok((await a.e.run({ do: 'seal', kind: 'name', value: 'Meera Sample' })).ok, 'and the next one is only sealed');
});
test('three days without a copy are said in the bell, and a day is not', async () => {
  const { t, a } = await begun(); await write(a, 'In the hills'); a.d.cut = true; await a.e.wake(); t.time += 864e5; assert.equal((await a.e.once('bell', {})).notice, undefined);
  t.time += 2.2 * 864e5; const { notice } = await a.e.once('bell', {}); assert.match(notice!.text, /^This device’s records have no copy since /); assert.deepEqual(notice!.go, { to: 'devices' }); a.d.cut = false; await a.e.wake(); assert.equal((await a.e.once('bell', {})).notice, undefined);
});
test('before anything opens the records but this device, that is said; and a private window says that it can hold none', async () => {
  const { a } = await begun(); assert.match((await a.e.once('devices', {})).line!, /only device that can open your records/); await paperKey(a); assert.equal((await a.e.once('devices', {})).line, undefined);
  const w = createEngine({ clock: () => NOON, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', about: () => ({ forgets: true }) }); assert.match((await w.keys({ step: 'invite', code: 'ABCDEFGHJK' })).line!, /keeps nothing after you close it.*not used up/);
});
test('forget everything: the vault, the seeds of the person’s place in it, and what waits are gone, and a new life can begin', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); a.d.cut = true; await touch(a, f); assert.match((await forgetAll(a.e)).line!, /nothing is forgotten yet/); assert.equal((await notes(a)).length, 1); a.d.cut = false; await touch(a, f);
  assert.ok((await forgetAll(a.e)).ok); assert.deepEqual(await notes(a), []); const b = t.device('New'); assert.equal((await step(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) })).ok, false);
});
test('forget everything: a round that still waits for the server at that moment reads and writes nothing when the answer comes', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); const b = t.device('Other'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await write(b, 'From the other one'); await round(b); b.e.stop();
  // The answer to the next question of the round is on its way for as long as the test likes.
  const { transport } = a.joins, call = transport.call.bind(transport); let come = () => {}, held = 0; const way = new Promise<void>((go) => { come = go; });
  transport.call = (async (...x: Parameters<typeof call>) => { const got = await call(...x); if (held++ === 0) await way; return got; }) as typeof transport.call;
  const going = a.e.wake(); for (let i = 0; i < 200 && !held; i++) await new Promise((r) => { setTimeout(r, 2); }); assert.equal(held, 1, 'a round is under way');
  await touch(a, f); assert.ok((await forgetAll(a.e)).ok); const asked: string[] = []; const all = a.sql.all.bind(a.sql), many = a.sql.transaction.bind(a.sql), one = a.sql.run.bind(a.sql);
  a.sql.all = ((q: string, x?: unknown[]) => { asked.push(q); return all(q, x); }) as typeof a.sql.all; a.sql.transaction = (x) => { asked.push(...x.map((y) => y.sql)); many(x); }; a.sql.run = (q, x) => { asked.push(q); one(q, x); };
  come(); await going; await a.e.idle(); await new Promise((r) => { setTimeout(r, 30); }); assert.deepEqual(asked.filter((q) => !/^SELECT count\(\*\) AS n FROM (sqlite_master|sync_slot) WHERE name = /.test(q)), [], 'only whether there is a vault may be asked'); assert.deepEqual(await notes(a), []);
});
test('a server that wants a newer Vidura: the page is told so, and the invite is still there for the newer one', async () => {
  const t = new Town(), a = t.device('Chrome'), code = t.server.invite(), { call } = a.joins.transport; a.joins.transport.call = async () => { throw new Outdated('please update'); };
  const no = await step(a, { step: 'invite', code }); assert.deepEqual([no.ok, no.outdated], [false, true]); assert.match(no.line!, /^A newer Vidura is needed for this\. Load the page again\.$/); a.e.stop(); a.joins.transport.call = call;
  const b = t.device('Chrome', { sql: a.sql, seeds: a.seeds }); await new Promise((r) => { setTimeout(r, 30); }); await round(b); assert.equal((await status(b)).sync, 'synced');
  const p = t.device('Pixel', { phone: true }); p.joins.transport.call = async () => { throw new Outdated('please update'); }; assert.match((await step(p, { step: 'invite', code: t.server.invite() })).line!, /Update the app on this phone\.$/, 'the app has no page to load again');
});
test('forget everything is not said to be done when the browser did not let go of the records', async () => {
  for (const gone of [true, false]) {
    const e = createEngine({ clock: () => NOON, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', wipe: async () => gone }), d = await forgetAll(e);
    assert.equal(d.ok, gone); assert.match(d.line!, gone ? /^Gone from this device/ : /still here/);
  }
});

// ---- who can open the records ----

const DAYS = 864e5, told = async (x: Dev) => ((await x.e.once('bell', {})).told?.rows ?? []).flatMap((r) => r.rows ?? [r]).map((r) => [r.name, r.note]), ways = async (x: Dev) => (await x.e.once('devices', {})).ways.map((w) => [w.name, w.note]);
/** Two browsers, a passkey and a key on paper that is confirmed. */
async function two() { const { t, a, f } = await begun(), paper = await paperKey(a); await touchPaper(a, paper); await lockIt(a, f); const b = t.device('Safari on iPhone'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b); return { t, a, b, f, paper }; }
const rings = (t: Town) => { const { vault, sealed } = [...t.server.spaces.values()][0].rings; return JSON.stringify([vault, sealed].map((r) => r.changes.map((c) => Buffer.from(c.sig).toString('hex')))); };
test('every step about keys that could change who opens the records: with the lock shut nothing changes, and the page is told to open it', async () => {
  const { t, a, b } = await two(), left = await a.e.once('devices', {}), other = left.devices.find((d) => d.go && d.note !== 'This one')!.id, ask = (await ok(a, { step: 'ask' })).ask!, before = rings(t); assert.equal(ask.first, true, 'the page opens the lock before it makes a passkey');
  const tries: { [K in KeyStep['step'] as (typeof STEPS)[K] extends true ? K : never]: KeyStep[] } = {
    passkey: [{ step: 'passkey', made: new Finger().touch(ask) }], paper: [{ step: 'paper' }], wrote: [{ step: 'wrote' }], have: [{ step: 'have', last: 'ABCDEFGH' }], link: [{ step: 'link', secret: (await ok(a, { step: 'code' })).secret! }], yes: [{ step: 'yes' }],
    out: [{ step: 'out', id: other, was: new Finger().touch(ask), made: new Finger().touch(ask) }], remove: [other, ...left.ways.map((w) => w.id)].map((id) => ({ step: 'remove' as const, id })), renew: [{ step: 'renew' }], vouch: [{ step: 'vouch', id: other, number: (await a.e.once('device', { id: other })).number!.replace('Number ', '') }], afresh: [{ step: 'afresh' }],
  };
  assert.deepEqual(Object.keys(tries).sort(), Object.entries(STEPS).filter(([, x]) => x).map(([k]) => k).sort());
  for (const s of Object.values(tries).flat()) { const back = await step(a, s); if (s.step !== 'wrote' && s.step !== 'yes' && s.step !== 'afresh' && s.step !== 'have' && s.step !== 'out') assert.deepEqual([back.ok, back.need], [false, 'finger'], s.step); if (s.step === 'out') assert.equal(back.ok, false); assert.equal(back.paper, undefined); assert.equal(rings(t), before, s.step); }
  // Something that is no lock of this vault opens nothing either.
  assert.equal((await step(a, { step: 'finger', with: new Finger().touch(ask) })).ok, false); assert.equal((await step(a, { step: 'paper' })).need, 'finger'); assert.equal(rings(t), before); await round(b); assert.equal((await status(b)).stopped, undefined);
});
test('devices that came in on one day are one line in the bell, with the list behind it; another day is another line, and one alone is named', async () => {
  const t = new Town(), a = t.device('Chrome', { own: 'google' }), f = new Finger(); await ok(a, { step: 'invite', code: t.server.invite() }); await ok(a, { step: 'passkey', made: f.touch((await ok(a, { step: 'ask' })).ask!), google: true }); await round(a);
  const come = async (name: string) => { const x = t.device(name, { own: 'google' }); await ok(x, { step: 'enter', with: f.touch((await ok(x, { step: 'ask' })).ask!) }); await round(x, a); }, rows = async () => (await a.e.once('bell', {})).told!.rows.filter((r) => /came in/.test(r.name));
  await come('Firefox on Windows'); assert.deepEqual((await rows()).map((r) => [r.name, r.rows]), [['Firefox on Windows came in', undefined]]); assert.equal((await status(a)).bell, 1);
  t.time += DAYS; await come('Safari on iPhone'); await come('Edge on Windows'); await come('Chrome on Mac'); const [many, one, ...more] = await rows(); assert.deepEqual(more, []); assert.equal(many.name, '3 new devices came in'); assert.equal(many.right, 'today'); assert.equal(many.go, undefined); assert.equal(one.name, 'Firefox on Windows came in');
  assert.deepEqual(many.rows!.map((r) => r.name), ['Chrome on Mac came in', 'Edge on Windows came in', 'Safari on iPhone came in']); assert.ok(many.rows!.every((r) => r.go?.to === 'device' && !('fresh' in r)), 'each can be looked at, and closed'); assert.equal((await status(a)).bell, 2, 'one for each line that is news'); t.time += 2 * DAYS; await round(a); assert.equal((await status(a)).bell, 0);
});
const tops = async (x: Dev) => (await x.e.once('bell', {})).told?.rows ?? [], clears = async (x: Dev) => x.e.run({ do: 'dismiss', keys: (await tops(x)).flatMap((r) => r.off ?? []) });
/** Somebody with Google as the way in, and how another device comes in with it. */
const house = async () => { const t = new Town(), a = t.device('Chrome', { own: 'google' }), f = new Finger(); await ok(a, { step: 'invite', code: t.server.invite() }); await ok(a, { step: 'passkey', made: f.touch((await ok(a, { step: 'ask' })).ask!), google: true }); await round(a); return { t, a, come: async (name: string, ...also: Dev[]) => { const x = t.device(name, { own: 'google' }); await ok(x, { step: 'enter', with: f.touch((await ok(x, { step: 'ask' })).ask!) }); await round(x, a, ...also); return x; } }; };
test('who came in can be cleared from the bell, and a device that comes in afterwards always has its line: the same day, after a restart, and with the keys of a page that is older than it', async () => {
  const { t, a, come } = await house(); await come('Firefox on Windows'); const old = (await tops(a)).flatMap((r) => r.off!), d = await clears(a); assert.ok(d.ok); assert.deepEqual([await tops(a), (await status(a)).bell], [[], 0]);
  const list = async (x: Dev) => ((await x.e.once('devices', {})).told ?? []).flatMap((r) => r.rows ?? [r]).map((r) => r.name); assert.ok((await list(a)).includes('Firefox on Windows came in'), 'under Your devices it stays'); await round(a); assert.deepEqual(await tops(a), [], 'copying brings nothing back');
  await come('Safari on iPhone'); assert.deepEqual((await tops(a)).map((r) => r.name), ['Safari on iPhone came in']); assert.equal((await status(a)).bell, 1); await a.e.run({ do: 'dismiss', keys: old }); assert.equal((await tops(a)).length, 1, 'a press on an old page takes off only what it showed');
  a.e.stop(); const again = t.device('Chrome', { own: 'google', sql: a.sql, seeds: a.seeds }); await again.e.idle(); await round(again); assert.deepEqual((await tops(again)).map((r) => r.name), ['Safari on iPhone came in'], 'and after a restart'); assert.deepEqual((await list(again)).slice(0, 2), ['Safari on iPhone came in', 'Firefox on Windows came in']);
  await clears(again); assert.ok((await again.e.run({ do: 'undo', change: (await (async () => { await come('Edge on Windows', again); return clears(again); })()).change! })).ok); assert.deepEqual((await tops(again)).map((r) => r.name), ['Edge on Windows came in'], 'Undo brings back what went with that press');
});
test('no other device can clear here that it came in: not by clearing its own bell, and not by writing the mark into the records', async () => {
  const { a, come } = await house(), b = await come('Firefox on Windows'), keys = (await tops(a)).flatMap((r) => r.off!); assert.ok(keys.length); assert.ok((await clears(b)).ok); await round(b, a); assert.deepEqual(await tops(b), []); assert.ok((await tops(a)).some((r) => r.name === 'Firefox on Windows came in'));
  const me = b.e.ctx().w.me; b.e.change(() => b.e.store.commit(me, keys.map((k) => ({ id: `off:${k}`, role: 'service' as const, name: 'bell', by: me, via: 'said' as const, state: 'done' as const })))); await round(b, a); assert.ok(a.e.store.find(`off:${keys[0]}`), 'the mark has arrived, or this proves nothing');
  assert.ok((await tops(a)).some((r) => r.name === 'Firefox on Windows came in')); assert.ok((await status(a)).bell >= 1)
});
test('a key on paper that nobody has confirmed: listed at once on every device with its day and its end, in the bell, and so is its first use', async () => {
  const { t, a, b, paper } = await two(); await touchPaper(a, paper); const next = (await ok(a, { step: 'paper' })).paper!, Q = 900_000, ends = new Date(Math.floor(t.time / Q) * Q + 5.5 * 3_600_000).toISOString().slice(11, 16); await round(a, b);      // the played clock goes on with every look at it, so the quarter of an hour is taken from it
  for (const x of [a, b]) { assert.deepEqual((await ways(x)).at(-1), ['Key on paper', `Not confirmed yet. Since today. It ends tomorrow at ${ends} by itself`]); assert.deepEqual((await told(x))[0], ['A key on paper was made', 'On Chrome on Linux']); }
  const c = t.device('Firefox on Windows'); await ok(c, { step: 'enter', paper: next }); await round(c, a, b); for (const x of [a, b]) { assert.deepEqual((await told(x))[0], ['Firefox on Windows came in', 'With a key on paper']); assert.match((await ways(x)).at(-1)![1] ?? '', /^Not confirmed yet/, 'using it confirms nothing'); }
  assert.ok((await status(b)).bell >= 2, 'the bell counts them'); const row = (await b.e.once('bell', {})).told!.rows[0]; assert.equal(row.right, 'today'); assert.equal((await b.e.once('device', { id: (row.go as { id: string }).id })).is, 'device');
  t.time += DAYS + 900_000; await round(a, b); assert.deepEqual((await told(b))[0], ['A key on paper was ended', 'Nobody confirmed it within a day']); assert.equal((await ways(b)).length, 2); assert.equal((await step(t.device('Late'), { step: 'enter', paper: next })).ok, false); assert.match((await step(a, { step: 'wrote' })).line ?? 'nothing was left to confirm', /ended|nothing/);
  t.time += 2 * DAYS; await round(b); assert.equal((await status(b)).bell, 0, 'and not for ever'); assert.ok((await told(b)).length > 0, 'the rows stay'); t.time += 15 * DAYS; await round(b); assert.deepEqual(await told(b), []);
});
test('no lock is at hand: a new key is asked for, every device says so, one tap on any of them ends it, and otherwise it is made after three days', async () => {
  const { t, a, b, paper } = await two(); const said = await ok(a, { step: 'wait' }); assert.match(said.line!, /any of them can stop it/); await round(a, b);
  assert.match((await status(b)).asked!, /^A new key on paper was asked for on Chrome on Linux\. It can be made there from Sunday\. If that was not you, stop it\.$/); assert.match((await status(a)).asked!, /asked for on this device/); assert.deepEqual((await told(b))[0], ['A new key on paper was asked for', 'On Chrome on Linux']);
  assert.equal((await step(a, { step: 'paper' })).need, 'finger'); await ok(b, { step: 'stop' }); await round(b, a); assert.equal((await status(a)).asked, undefined); t.time += 3 * DAYS + 900_000; await round(a); assert.equal((await step(a, { step: 'paper' })).need, 'finger');
  await ok(a, { step: 'wait' }); await round(a, b); t.time += 3 * DAYS + 900_000; await round(a, b); assert.match((await status(b)).asked!, /can be made there now/); assert.equal((await step(b, { step: 'paper' })).need, 'finger', 'and only where it was asked for'); assert.equal((await a.e.once('recovery', {})).asked!.ready, true);
  const next = (await ok(a, { step: 'paper' })).paper!; await round(a, b); assert.deepEqual((await told(b))[0], ['A key on paper was made', 'On Chrome on Linux, after the days it had to wait']); assert.equal((await status(b)).asked, undefined);
  await ok(t.device('Old one still works'), { step: 'enter', paper }); await ok(a, { step: 'wrote' }); assert.equal((await step(t.device('Not now'), { step: 'enter', paper })).ok, false); await ok(t.device('The new one'), { step: 'enter', paper: next });
});
test('a stop that comes after the key was made says so, and does not say that there is no key', async () => {
  const { t, a, b } = await two(); await ok(a, { step: 'wait' }); await round(a, b); t.time += 3 * DAYS + 900_000; await round(a, b); assert.match((await status(b)).asked!, /can be made there now/);
  await ok(a, { step: 'paper' }); const late = await step(b, { step: 'stop' }); assert.equal(late.ok, false); assert.match(late.line!, /made before the stop arrived/); await round(b); assert.equal((await ways(b)).filter(([, note]) => /^Not confirmed/.test(note!)).length, 1); assert.equal((await status(b)).asked, undefined);
});
test('a lost phone: come in with the key on paper, type it once more, and the phone is out; every device is told', async () => {
  const { t, a, b, paper } = await two(), c = t.device('New laptop'); await ok(c, { step: 'enter', paper }); await round(c); const lost = (await c.e.once('devices', {})).devices.find((d) => d.name === 'Safari on iPhone')!.id; assert.equal((await step(c, { step: 'remove', id: lost })).need, 'finger'); await touchPaper(c, paper); assert.match((await ok(c, { step: 'remove', id: lost })).line!, /^Shut out/);
  await round(a, b); assert.equal((await status(b)).stopped, 'removed'); assert.deepEqual((await told(a))[0], ['Safari on iPhone was shut out', 'From New laptop']);
});
test('a copy of a browser stops and says so, and goes on as a device of its own once the lock is opened', async () => {
  const { t, a, paper } = await two(), file = path.join(mkdtempSync(path.join(tmpdir(), 'copy-')), 'copy.db'); a.sql.run('VACUUM INTO ?', [file]); const sql = nodeSql(file);
  const seeds = wallet(true); for (const [k, v] of a.seeds.kept) seeds.kept.set(k, v.slice()); const copy = t.device('Chrome on Linux', { sql, seeds }); await round(copy); await write(a, 'On the first'); await round(a); await write(copy, 'On the copy'); await round(copy);
  const before = rings(t); assert.equal((await status(copy)).stopped, 'copy'); assert.match((await status(copy)).copy!, /copy of another device/); assert.equal((await step(copy, { step: 'renew' })).need, 'finger'); assert.equal(rings(t), before);
  await touchPaper(copy, paper); assert.match((await ok(copy, { step: 'renew' })).line!, /device of its own/); await round(copy, a); assert.equal((await status(copy)).stopped, undefined); assert.ok((await notes(a)).includes('On the copy')); assert.ok((await notes(copy)).includes('On the first'));
});
test('a device whose clock is a day wrong: the days it shows of who came are the server’s, and the wait is three real days', async () => {
  for (const off of [DAYS, -DAYS]) {
    const { t, a } = await begun(), b = t.device('Phone', { off }), paper = await paperKey(a); await ok(b, { step: 'enter', paper }); await round(b); assert.deepEqual((await b.e.once('devices', {})).devices.map((d) => d.note), ['Since today', 'This one']); assert.equal((await b.e.once('bell', {})).told!.rows[0].right, 'today');
    await ok(b, { step: 'wait' }); await round(b, a); assert.match((await status(b)).asked!, /from Sunday/); assert.match((await status(a)).asked!, /from Sunday/); t.time += 2.5 * DAYS; await round(b); assert.equal((await step(b, { step: 'paper' })).need, 'finger'); t.time += DAYS; await round(b); assert.ok((await ok(b, { step: 'paper' })).paper);
  }
});

// ---- who may open: what takes everything along, what ends it, and what is told ----

test('on a phone its own lock is asked, and says what for', async () => {
  const t = new Town(), phone = async () => { const a = t.device('Pixel', { phone: true, web: false }), why: unknown[] = []; let answer: 'yes' | 'no' | 'none' = 'no'; a.seeds.prove = async (w) => { why.push(w); return answer; }; await write(a, 'Mine'); return { a, why, says(x: typeof answer) { answer = x; } }; };
  const one = await phone(); assert.equal((await forgetAll(one.a.e)).need, 'finger'); assert.deepEqual(one.why, ['forget']); assert.deepEqual(await notes(one.a), ['Mine']); one.says('yes'); assert.ok((await forgetAll(one.a.e)).ok);
  const two = await phone(); await ok(two.a, { step: 'invite', code: t.server.invite() }); await round(two.a); assert.equal((await forgetAll(two.a.e)).need, 'finger'); two.says('none'); assert.ok((await forgetAll(two.a.e)).ok, 'nothing locks this phone, and nothing the vault');
  const three = await phone(); await ok(three.a, { step: 'invite', code: t.server.invite() }); await round(three.a); three.says('yes'); const paper = await paperKey(three.a); three.says('none'); assert.equal((await forgetAll(three.a.e)).need, 'finger', 'now the key on paper is asked'); assert.deepEqual(await notes(three.a), ['Mine']); await touchPaper(three.a, paper); assert.ok((await three.a.e.run({ do: 'forgetEverything', sure: true, again: true })).ok);
});
test('one touch is good for one thing, also when several are asked for at once', async () => {
  const { t, a, b, f, paper } = await two(), show = () => step(a, { step: 'show', kind: 'pan' });
  await touch(a, f); await a.e.run({ do: 'seal', kind: 'pan', value: PAN }); await touch(a, f); assert.equal((await Promise.all([1, 2, 3].map(show))).filter((x) => x.value).length, 1); assert.equal((await show()).need, 'finger');
  const things: [string, () => Promise<{ ok: boolean }>][] = [['show', show], ['seal', () => a.e.run({ do: 'seal', kind: 'born', value: '1991-03-07', over: true })], ['paper', () => step(a, { step: 'paper' })]];
  for (const [x, one] of things) for (const [y, other] of things) { await touchPaper(a, paper); const ran = await Promise.all([one(), other()]); assert.equal(ran.filter((d) => d.ok).length, 1, `${x} beside ${y}: ${JSON.stringify(ran)}`); t.time += DAYS / 2; await touchPaper(a, paper); }
  void b;
});
test('forget everything is asked twice, and the second yes counts for a few minutes and behind the lock', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); assert.equal((await a.e.run({ do: 'forgetEverything', sure: true, again: true })).ok, false, 'a second yes without a first'); const first = await a.e.run({ do: 'forgetEverything', sure: true }); assert.match(first.again!, /every device of yours.*Nobody can bring it back/);
  t.time += 6 * 60_000; await touch(a, f); assert.ok((await a.e.run({ do: 'forgetEverything', sure: true, again: true })).again, 'too long ago'); assert.equal((await a.e.run({ do: 'forgetEverything', sure: true, again: true })).need, 'finger'); assert.equal((await notes(a)).length, 1);
  await touch(a, f); assert.ok((await a.e.run({ do: 'forgetEverything', sure: true, again: true })).ok); assert.deepEqual(await notes(a), []); assert.equal(t.server.spaces.size, 0);
  const n = new Town(), b = n.device('Chrome'); await write(b, 'Mine'); assert.ok((await forgetAll(b.e)).ok, 'and where nothing locks the records it is still possible');
});
test('a key on paper that nobody has confirmed lets a device in, and changes nothing about who can open the records', async () => {
  for (const phone of [false, true]) {
    const { t, a } = await begun(), paper = (await ok(a, { step: 'paper' })).paper!, b = t.device('Other', { web: !phone, phone }); if (phone) b.seeds.prove = async () => 'yes';
    assert.match((await ok(b, { step: 'enter', paper })).line!, /never confirmed.*change nothing about who else can/); await round(b, a); assert.deepEqual(await notes(b), ['Said before the invite']); const owner = (await b.e.once('devices', {})).devices.find((d) => d.name === 'Chrome on Linux')!.id; assert.match((await b.e.once('device', { id: owner })).wait!, /say there, under Your devices/);
    await step(b, { step: 'finger', paper }); for (const s of [{ step: 'remove', id: owner }, { step: 'paper' }, { step: 'passkey', made: new Finger().touch((await ok(b, { step: 'ask' })).ask!) }] as KeyStep[]) assert.equal((await step(b, s)).need, 'finger', `${s.step} ${phone}`);
    await round(a, b); assert.equal((await status(a)).stopped, undefined); assert.equal((await write(a, 'Still in')).ok, true); await round(a, b); assert.ok((await notes(b)).includes('Still in'));
    // It can empty itself, and leaves the others what is theirs.
    const c = t.device('Third'); await ok(c, { step: 'enter', paper }); await round(c); assert.match((await c.e.run({ do: 'forgetEverything', sure: true })).again!, /never confirmed.*keep theirs/); assert.equal((await c.e.run({ do: 'forgetEverything', sure: true, again: true })).line, 'Gone from this device now.'); assert.deepEqual(await notes(c), []); assert.equal(t.server.spaces.size, 1); await round(a); assert.equal((await status(a)).stopped, undefined);
    assert.match((await step(b, { step: 'wait' })).line!, /in use in the last thirty days/); a.e.stop(); await a.e.idle(); t.time += 36 * DAYS; await round(b); await ok(b, { step: 'wait' }); t.time += 7 * DAYS + 900_000; await round(b); const next = (await ok(b, { step: 'paper' })).paper!; await ok(b, { step: 'wrote' }); assert.equal((await b.e.once('device', { id: owner })).wait, undefined); await touchPaper(b, next); assert.match((await step(b, { step: 'remove', id: owner })).line!, /[Ss]hut out/); const back = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); await round(back); assert.equal((await status(back)).stopped, 'removed');
  }
});
test('a new key that is asked for and stopped again, over and over, is one line, and who came in stays in the list', async () => {
  const { a, b } = await two(); for (let i = 0; i < 25; i++) { await ok(a, { step: 'wait' }); await ok(a, { step: 'stop' }); } await round(a, b);
  for (const x of [a, b]) { const rows = await told(x); assert.deepEqual(rows[0], ['A new key on paper was asked for and stopped again, 25 times', 'On Chrome on Linux']); assert.equal(rows.filter(([name]) => /asked for/.test(name!)).length, 1); assert.ok(rows.some(([name]) => name === 'Safari on iPhone came in')); }
});

// ---- who may open: what ends everything ----

test('forget everything beside a number that is sealed: one of the two, and never both with one touch', async () => {
  for (const turn of [false, true]) {
    const { t, a, b, f } = await two(); b.e.stop(); await a.e.run({ do: 'forgetEverything', sure: true }); await touch(a, f); const both = [() => a.e.run({ do: 'seal', kind: 'pan', value: PAN }), () => a.e.run({ do: 'forgetEverything', sure: true, again: true })];
    const ran = await Promise.all((turn ? both.reverse() : both).map((x) => x())); assert.equal(ran.filter((d) => d.ok).length, 1); assert.equal(t.server.spaces.size, turn ? 0 : 1);
  }
});

// ---- two devices that seal the same kind while apart ----

const sealPan = async (x: Dev, paper: string, value: string, over?: true) => { await touchPaper(x, paper); return x.e.run({ do: 'seal', kind: 'pan', value, ...(over ? { over } : {}) }); }, panRow = async (x: Dev) => (await x.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!;
const seePan = async (x: Dev, paper: string) => { await touchPaper(x, paper); return ok(x, { step: 'show', kind: 'pan' }); }, bellPan = async (x: Dev) => (await x.e.once('bell', {})).tasks.filter((r) => r.id === 'apart:pan');
const ONE = 'ABCPE1234F', TWO = 'ABCPE9999F';
/** Two browsers that have both heard of the lock, and then lose sight of each other. */
async function apart() { const { t, a, b, paper } = await two(); await touchPaper(a, paper); await a.e.run({ do: 'seal', kind: 'name', value: 'Meera Sample' }); await round(a, b);
  // The first who seals changes the lock. A device that has not heard of that cannot seal without a connection, and says that and nothing else.
  b.d.cut = true; const no = await sealPan(b, paper, ONE); assert.deepEqual([no.ok, no.line], [false, 'That needs a connection. Nothing was changed.']); b.d.cut = false; await touchPaper(b, paper); assert.equal((await ok(b, { step: 'show', kind: 'name' })).value, 'Meera Sample'); a.d.cut = true; b.d.cut = true; return { t, a, b, paper }; }
test('who sealed it and when, and the last copy, stand with an hour, so beside it is the day of the calendar: at 00:18, 03:59, 04:00 and 12:00 (issue 175)', async () => {
  for (const [now, was] of [['2027-01-14T18:48:00Z', 'yesterday'], ['2027-01-14T22:29:00Z', 'today'], ['2027-01-14T22:30:00Z', 'today'], ['2027-01-15T06:30:00Z', 'today']] as const) {
    const { t, a, b, paper } = await apart(); t.time = Date.parse(now) - 1_800_000; assert.ok((await sealPan(a, paper, ONE)).ok); assert.ok((await sealPan(b, paper, TWO)).ok); for (const x of [a, b]) { x.d.cut = false; await round(x); } await round(a, b, a); assert.ok(t.time < Date.parse(now), `the hour has not come yet: ${(Date.parse(now) - t.time) / 1000}`); t.time = Date.parse(now);
    for (const x of [a, b]) { t.time = Date.parse(now); for (const r of (await panRow(x)).apart!) assert.match(r.note, new RegExp(`, ${was} at \\d\\d:`), now); t.time = Date.parse(now); const seen = JSON.stringify([await x.e.once('devices', {}), await x.e.once('sealed', {}), await status(x)]); assert.ok(!/tomorrow/i.test(seen), now); t.time = Date.parse(now); assert.match((await status(x)).copy!, /: \d\d:\d\d\.?$/, now); t.time = Date.parse(now) + 864e5; assert.match((await status(x)).copy!, /: yesterday, \d\d:\d\d/, now); }
  }
});
test('at half past midnight, when the day has not turned yet, what has just happened is of today and never of tomorrow', async () => {
  const { t, a, b, paper } = await apart(); t.time = Date.parse('2027-01-14T19:00:00Z'); assert.ok((await sealPan(a, paper, ONE)).ok); assert.ok((await sealPan(b, paper, TWO)).ok); for (const x of [a, b]) { x.d.cut = false; await round(x); } await round(a, b, a);
  for (const x of [a, b]) { for (const r of (await panRow(x)).apart!) assert.match(r.note, /, today at 00:3\d$/); assert.ok(!/[Tt]omorrow/.test(JSON.stringify([await x.e.once('devices', {}), await x.e.once('sealed', {}), await status(x)]))); }
  await t.ai.say(a.e, 'Remind me to water the plants', [{ do: 'task', what: 'Water the plants' }]); const [task] = [...a.e.store.things()].filter((x) => x.role === 'task'); assert.ok(task); await a.e.run({ do: 'tick', id: task.id, done: true }); assert.deepEqual((await a.e.once('task', { id: task.id }))!.facts?.filter((f) => f.label === 'Done').map((f) => f.value), ['Today']);
});
test('two devices that seal a number of the same kind while apart: both are kept on both, in either order, the page says where and when, the bell holds it without the number, and she chooses with the lock', async () => {
  for (const first of ['a', 'b'] as const) {
    const { t, a, b, paper } = await apart(), before = new Map([[a, (await status(a)).bell], [b, (await status(b)).bell]]); assert.ok((await sealPan(a, paper, ONE)).ok); t.time += 3_600_000; assert.ok((await sealPan(b, paper, TWO)).ok);
    for (const x of first === 'a' ? [a, b] : [b, a]) { x.d.cut = false; await round(x); } await round(a, b, a); assert.equal(a.e.store.face(), b.e.store.face());
    for (const x of [a, b]) {
      const r = await panRow(x), [note, ...more] = await bellPan(x); assert.equal(more.length, 0); assert.deepEqual(r.apart!.map((y) => y.note.replace(/\d\d:\d\d$/, '')), x === a ? ['On Safari on iPhone, today at ', 'On this device, today at '] : ['On this device, today at ', 'On Chrome on Linux, today at ']); assert.deepEqual([note.name, note.go], ['PAN: two were sealed', { to: 'sealed' }]); assert.equal((await status(x)).bell, before.get(x)! + 1);
      assert.ok(!/ABCPE/.test(JSON.stringify([await x.e.once('sealed', {}), await x.e.once('bell', {}), whole(x.e.store), x.sql.all('SELECT * FROM kept')])), 'the numbers stand nowhere in the open');
      assert.equal((await step(x, { step: 'show', kind: 'pan' })).need, 'finger'); assert.deepEqual((await seePan(x, paper)).values!.map((v) => v.value), [TWO, ONE]);
      // A third finds no room, and takes the place of neither.
      const no = await sealPan(x, paper, 'ABCPE5555F', true); assert.equal(no.ok, false); assert.match(no.line!, /Say under Sealed which one is right/); assert.equal((await panRow(x)).apart!.length, 2);
    }
    const key = (await panRow(a)).apart![first === 'a' ? 1 : 0].key, right = first === 'a' ? ONE : TWO; assert.equal((await step(a, { step: 'keep', kind: 'pan', key })).need, 'finger'); assert.equal((await panRow(a)).apart!.length, 2, 'not without the lock');
    await touchPaper(a, paper); assert.match((await ok(a, { step: 'keep', kind: 'pan', key })).line!, /^Kept/); await round(a, b); for (const x of [a, b]) { assert.equal((await panRow(x)).apart, undefined); assert.deepEqual(await bellPan(x), []); assert.equal((await seePan(x, paper)).value, right); }
  }
});
test('the same number sealed twice while apart is no question: it is seen when the lock opens, and one is kept', async () => {
  const { a, b, paper } = await apart(); await sealPan(a, paper, ONE); await sealPan(b, paper, ONE); a.d.cut = false; b.d.cut = false; await round(a, b, a); assert.equal((await panRow(a)).apart!.length, 2);
  const seen = await seePan(a, paper); assert.deepEqual([seen.value, seen.values], [ONE, undefined]); assert.match(seen.line!, /the same/); await round(a, b); for (const x of [a, b]) assert.equal((await panRow(x)).apart, undefined);
});
test('one that knew of the other takes its place and is no question; two that chose apart are asked once more; and it is all there after a restart', async () => {
  const { t, a, b, paper } = await apart(); a.d.cut = false; b.d.cut = false; await sealPan(a, paper, ONE); await round(a, b); assert.ok((await sealPan(b, paper, TWO, true)).ok); await round(b, a); assert.equal((await panRow(a)).apart, undefined); assert.equal((await seePan(a, paper)).value, TWO);
  a.d.cut = true; b.d.cut = true; await sealPan(a, paper, ONE, true); await sealPan(b, paper, 'ABCPE5555F', true); a.d.cut = false; b.d.cut = false; await round(a, b, a); const keys = (await panRow(a)).apart!.map((x) => x.key); assert.equal(keys.length, 2);
  a.d.cut = true; b.d.cut = true; for (const [x, key] of [[a, keys[0]], [b, keys[1]]] as const) { await touchPaper(x, paper); await ok(x, { step: 'keep', kind: 'pan', key }); } a.d.cut = false; b.d.cut = false; await round(a, b, a);
  a.e.stop(); await a.e.idle(); const again = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); await round(again, b); for (const x of [again, b]) assert.equal((await panRow(x)).apart!.length, 2, 'neither choice is dropped without a word'); assert.deepEqual((await seePan(again, paper)).values!.map((v) => v.value).sort(), [ONE, 'ABCPE5555F']);
});
test('a statement is opened with either of two that were sealed apart', async () => {
  const { a, b, paper } = await apart(); for (const [x, value] of [[a, '1991-03-07'], [b, '1991-03-08']] as const) { await touchPaper(x, paper); assert.ok((await x.e.run({ do: 'seal', kind: 'born', value })).ok); } a.d.cut = false; b.d.cut = false; await round(a, b, a);
  const bytes = accountPdf(month(true).account, 'lined', { lock: { with: 'aes-128', password: 'MEER0703' } }), d = await a.e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes }); assert.equal(d.asks?.finger, true); await touchPaper(a, paper);
  let r = await a.e.run({ do: 'paper', paper: d.asks!.paper, key: 'finger', option: 'open' }); for (let i = 0; r.asks && i < 5; i++) r = await a.e.run({ do: 'paper', paper: r.asks.paper, key: r.asks.key, option: r.asks.options[0].key }); assert.ok(r.change, r.line); assert.match(r.line!, /entries/, 'it was read, and not only kept');
});
test('nothing opens what was sealed before: the page says so, a new lock begins only with the lock, the old ones stay, and there is room for new ones', async () => {
  const { t, a, b, paper } = await two(); await sealPan(a, paper, ONE); await round(a, b); assert.equal((await a.e.once('sealed', {})).gone, undefined);
  // Neither passkey nor paper is at hand: a new key after three days, and then the old ways in are taken out.
  await ok(a, { step: 'wait' }); t.time += 3 * DAYS + 900_000; await round(a); const next = (await ok(a, { step: 'paper' })).paper!; await ok(a, { step: 'wrote' }); const old = (await a.e.once('devices', {})).ways.find((w) => w.name === 'Your device’s lock')!.id; await touchPaper(a, next); await ok(a, { step: 'remove', id: old }).catch(() => {});
  assert.match((await a.e.once('sealed', {})).gone!, /not erased/); assert.equal((await status(a)).lock, 'paper'); assert.doesNotMatch((await a.e.once('sealed', {})).note, /phone|fingerprint/); const was = whole(a.e.store), ring = rings(t); assert.equal((await step(a, { step: 'afresh' })).need, 'finger'); assert.equal(rings(t), ring);
  await touchPaper(a, next); assert.match((await ok(a, { step: 'afresh' })).line!, /new lock is ready/); assert.equal(whole(a.e.store), was, 'no record was touched'); assert.equal((await a.e.once('sealed', {})).gone, undefined); assert.equal((await panRow(a)).set, true); await touchPaper(a, next); assert.match((await step(a, { step: 'show', kind: 'pan' })).line!, /nothing opens it now/);
  assert.ok((await sealPan(a, next, TWO, true)).ok); assert.equal((await seePan(a, next)).value, TWO); await round(a, b); assert.equal((await seePan(b, next)).value, TWO, 'and on the other device');
});

// ---- a new key for everybody ----

test('a new key to the records that does not open here: copying stops, the page and the bell say from which device it came, and words are still kept', async () => {
  const { t, a, b, paper } = await two(), c = t.device('Pixel', { phone: true, web: false }); await ok(c, { step: 'enter', paper }); await round(c, a, b);
  const { rekey, follows, signed } = await import('../../crypto/src/ring.ts'), { holder } = await import('@vidura/crypto'), { account } = await c.e.vault(c.joins), { ring, key } = account.lock, me = account.holders.find((h) => h.me)!.id, out = account.holders.find((h) => h.kind === 'passkey')!.id, noise = (n: number) => Buffer.from(rand(n)).toString('base64url');
  const k = await rekey(ring.ring, ring.epoch + 1, key, [...ring.members.values()].filter((m) => m.id !== out)); for (const id of Object.keys(k.part.wraps)) if (id !== me) k.part.wraps[id] = { enc: noise(1120), ct: noise(48) };
  assert.deepEqual(await account.call('ringAdd', { vault: [signed({ ...follows(ring, me, t.time), kind: 'remove', ids: [out], ...k.part }, await holder(c.seeds.kept.get('vault') as never))], sealed: [] }), {});
  const sent = () => [...t.server.spaces.values()][0].log.length; await round(a); const before = sent(); await write(a, 'After the change'); await round(a); assert.equal(sent(), before, 'nothing goes out under the old key, and nothing under one that does not open');
  const s = await status(a); assert.equal(s.stopped, 'fault'); assert.match(s.copy!, /changed from Pixel, and the new one does not open here.*safe on this device/); assert.match((await a.e.once('bell', {})).notice!.text, /changed from Pixel/); assert.ok((await notes(a)).includes('After the change'));
  a.e.stop(); await a.e.idle(); const again = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); again.d.cut = true; await round(again); assert.match((await status(again)).copy!, /changed from Pixel/, 'after a restart without a connection too');
});
test('a guest asks for a key while another device is in use: it is told what to do there, and one tap there makes it one of her own', async () => {
  const { t, a, b, paper } = await two(); await touchPaper(a, paper); const left = (await ok(a, { step: 'paper' })).paper!, c = t.device('New laptop'); await ok(c, { step: 'enter', paper: left }); await round(c, a, b);
  assert.match((await c.e.once('recovery', {})).without!, /seven days.*say that it is yours/); const no = await step(c, { step: 'wait' }); assert.equal(no.ok, false); assert.match(no.line!, /in use in the last thirty days.*Your devices, and say that it is yours/); await round(c, a); assert.equal((await status(a)).asked, undefined);
  const id = (await a.e.once('devices', {})).devices.find((d) => d.name === 'New laptop')!.id, page = async (x: Dev) => (await x.e.once('device', { id })).guest; assert.match((await page(a))!, /nobody has confirmed\. Is it yours\?/); assert.equal(await page(c), undefined, 'not on the guest itself');
  const number = /number is (\d{3} \d{3})\./.exec((await c.e.once('devices', {})).line!)![1]; assert.match(no.line!, new RegExp(number)); assert.equal((await step(c, { step: 'vouch', id, number })).need, 'finger'); assert.equal((await step(a, { step: 'vouch', id, number })).need, 'finger'); await touchPaper(a, paper); assert.match((await step(a, { step: 'vouch', id, number: '000 000' })).line!, /not the number of this device/); assert.match((await ok(a, { step: 'vouch', id, number })).line!, /your own devices/); await round(a, c); assert.equal(await page(a), undefined); assert.equal((await c.e.once('recovery', {})).without, undefined); await ok(c, { step: 'wait' });
});
test('somebody came in with the new key before it is confirmed: that is asked first, and what they are not hers takes the key along', async () => {
  for (const hers of [true, false]) {
    const { t, a, f, b } = await two(); await touch(a, f); const seen = (await ok(a, { step: 'paper' })).paper!, c = t.device('Pixel 9', { phone: true, web: false }); c.seeds.prove = async () => 'yes'; await ok(c, { step: 'enter', paper: seen }); await round(c, a, b);
    const came = async () => (await a.e.once('recovery', {})).came; assert.match((await came())!.line, /^Pixel 9 came in with this key\. Is it yours\?$/); const no = await step(a, { step: 'wrote' }); assert.equal(no.ok, false); assert.match(no.line!, /^Pixel 9 came in/); await round(a, c);
    const owner = (await c.e.once('devices', {})).devices.find((d) => d.name === 'Chrome on Linux')!.id; assert.equal((await step(c, { step: 'remove', id: owner })).need, 'finger'); await step(b, { step: 'finger', paper: seen }); assert.equal((await step(b, { step: 'paper' })).need, 'finger', 'typing it elsewhere does not go round the question');
    const { id } = (await came())!; const number = /number is (\d{3} \d{3})\./.exec((await c.e.once('devices', {})).line!)![1]; assert.ok(!JSON.stringify([await a.e.once('device', { id }), await a.e.once('devices', {}), await a.e.once('recovery', {}), await a.e.once('bell', {})]).includes(number), 'the number is asked for, so it stands nowhere here');
    await touch(a, f); await ok(a, hers ? { step: 'vouch', id, number } : { step: 'remove', id }); await round(a, c, b); assert.equal(await came(), undefined);
    if (hers) { await touch(a, f); await ok(a, { step: 'wrote' }); } t.time += DAYS; if (hers) { await ok(t.device('Later'), { step: 'enter', paper: seen }); } else { assert.equal((await status(c)).stopped, 'removed'); assert.equal((await step(t.device('Later'), { step: 'enter', paper: seen })).ok, false); assert.ok(!(await a.e.once('devices', {})).ways.some((w) => /Not confirmed/.test(w.note!))); }
  }
});
test('names can be written by anybody who is in: which device is hers is said by the number on its screen', async () => {
  const { t, a, f } = await two(); t.time += 14 * 3_600_000; await touch(a, f); const seen = (await ok(a, { step: 'paper' })).paper!, hers = t.device('Safari on iPad'), other = t.device('Chrome on Windows'); await ok(hers, { step: 'enter', paper: seen }); await ok(other, { step: 'enter', paper: seen }); await round(hers, other, a);
  const all = (await a.e.once('devices', {})).devices, id = (name: string) => all.find((d) => d.name === name)!.id, mine = id('Safari on iPad'), theirs = id('Chrome on Windows'), number = async (x: Dev) => /number is (\d{3} \d{3})\./.exec((await x.e.once('devices', {})).line!)![1];
  for (const [to, name] of [[mine, 'Chrome on Windows'], [theirs, 'Safari on iPad']] as const) other.e.change(() => other.e.store.commit('me', [{ ...other.e.store.find(`holder:${to}`)!, name }])); await write(other, 'So that it goes'); await round(other, a);
  assert.equal((await a.e.once('device', { id: theirs })).name, 'Safari on iPad', 'the names have changed places'); await touch(a, f); assert.match((await step(a, { step: 'vouch', id: theirs, number: await number(hers) })).line!, /not the number of this device/); await round(a, other); assert.match((await other.e.once('devices', {})).line!, /nobody has confirmed/, 'the stranger is a guest as before');
  await touch(a, f); await ok(a, { step: 'vouch', id: mine, number: await number(hers) }); await round(a, hers, other); assert.equal((await hers.e.once('devices', {})).line, undefined);
});
test('a new key that leaves out the key on paper: it is said in the bell as soon as that key is used here', async () => {
  const { t, a, b, paper } = await two(), c = t.device('Pixel', { phone: true, web: false }); await ok(c, { step: 'enter', paper }); await round(c, a, b);
  const { rekey, follows, signed } = await import('../../crypto/src/ring.ts'), { holder } = await import('@vidura/crypto'), { account } = await c.e.vault(c.joins), { ring, key } = account.lock, me = account.holders.find((h) => h.me)!.id, out = account.holders.find((h) => h.kind === 'passkey')!.id, noise = (n: number) => Buffer.from(rand(n)).toString('base64url');
  const k = await rekey(ring.ring, ring.epoch + 1, key, [...ring.members.values()].filter((m) => m.id !== out)); for (const id of Object.keys(k.part.wraps)) if (id === account.holders.find((h) => h.kind === 'paper')!.id) k.part.wraps[id] = { enc: noise(1120), ct: noise(48) };
  assert.deepEqual(await account.call('ringAdd', { vault: [signed({ ...follows(ring, me, t.time), kind: 'remove', ids: [out], ...k.part }, await holder(c.seeds.kept.get('vault') as never))], sealed: [] }), {});
  await round(a); assert.equal((await status(a)).stopped, undefined); assert.equal((await a.e.once('bell', {})).notice, undefined); await touchPaper(a, paper); assert.match((await a.e.once('bell', {})).notice!.text, /key on paper does not open your records any more.*Make a new one now/);
});
test('records begun with an early version, which no new device can open: a device that is in says so, in the bell and beside the devices, before anybody loses a phone', async () => {
  const { t, a } = await two(), { follows, signed } = await import('../../crypto/src/ring.ts'), { opHash } = await import('../../crypto/src/rules.ts'), { holder, packRing } = await import('@vidura/crypto'), { rings } = [...t.server.spaces.values()][0];
  assert.equal((await a.e.once('bell', {})).notice, undefined); assert.ok((await a.e.once('devices', {})).devices.length > 1);
  const { account } = await a.e.vault(a.joins), was = account.lock.ring, me = account.holders.find((h) => h.me)!.id, change = signed({ ...follows(was, me, t.time), kind: 'sure', ids: ['nobody'] }, await holder(a.seeds.kept.get('vault') as never)), head = opHash(change);
  a.e.stop(); await a.e.idle(); const ring = { ...was, n: was.n + 1, head, heads: [...was.heads, Buffer.from(head).toString('base64url')] }; rings.vault.changes.push(change); rings.vault.ring = ring;
  a.sql.run('UPDATE sync_slot SET body = ? WHERE name = ?', [packRing(ring), 'ring.vault']); a.sql.run("DELETE FROM sync_slot WHERE name = 'asNew'");
  const again = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); await round(again); await again.e.idle(); const says = /begun with an early version of Vidura, and a new device cannot open them.*Begin anew.*Forget everything/;
  assert.match((await again.e.once('bell', {})).notice!.text, says); assert.match((await again.e.once('devices', {})).line!, says); assert.equal((await status(again)).stopped, undefined, 'and copying goes on');
});
test('a key on paper that was made and never confirmed: its last eight letters are asked for in its first week, twice at the most, and then it counts', async () => {
  const eight = async (x: Dev) => [(await x.e.once('recovery', {})).eight, (await x.e.once('bell', {})).tasks.some((r) => r.id === 'eight')].map(Boolean), over = async (x: Dev, ms: number, t: Town) => { t.time += ms; await round(x); };
  const { t, a } = await begun(), paper = (await ok(a, { step: 'paper' })).paper!, last = paper.replaceAll('-', '').slice(-8); assert.deepEqual(await eight(a), [false, false], 'not in the hour it is made'); await over(a, DAYS, t); assert.deepEqual(await eight(a), [true, true]); assert.ok((await status(a)).bell! > 0);
  const kept = JSON.stringify(a.sql.all('SELECT * FROM kept')); assert.ok(kept.includes('eight') && !kept.includes(last), 'the letters are not kept');
  assert.match((await step(a, { step: 'have', last: 'AAAAAAAA' })).line!, /not its last eight/); assert.equal((await a.e.once('recovery', {})).state, 'none'); assert.match((await ok(a, { step: 'have', last: `${last.slice(0, 4)}-${last.slice(4).toLowerCase()}` })).line!, /counts from now on/); assert.deepEqual([(await a.e.once('recovery', {})).state, ...await eight(a)], ['kept', false, false]);
  const n = await begun(), b = n.a; await ok(b, { step: 'paper' }); await over(b, 0.55 * DAYS, n.t); await ok(b, { step: 'haveNot' }); assert.deepEqual(await eight(b), [false, false]); await over(b, 3.1 * DAYS, n.t); assert.deepEqual(await eight(b), [true, true], 'once more'); await ok(b, { step: 'haveNot' }); await over(b, 3.1 * DAYS, n.t); assert.deepEqual(await eight(b), [false, false], 'and then never again, though the week is not over');
  const m = await begun(), c = m.a, seen = (await ok(c, { step: 'paper' })).paper!; await over(c, DAYS, m.t); const d = m.t.device('Pixel 9', { phone: true, web: false }); await ok(d, { step: 'enter', paper: seen }); await round(d, c); assert.match((await step(c, { step: 'have', last: seen.slice(-9) })).line!, /^Pixel 9 came in/, 'the letters do not go round whose device that is'); await over(c, 7 * DAYS, m.t); assert.deepEqual(await eight(c), [false, false], 'and after a week no more');
});
test('a name is short, and at most two signs of a number stand in it, in any script and wherever they stand', () => {
  for (const [name, shown] of [['Pixel 9', 'Pixel 9'], ['Galaxy S24', 'Galaxy S24'], ['Its number is 268741. Type it to go on', 'Its number is 26. Type i'], ['iPhone 268x741', 'iPhone 26x'], ['iPhone 268 and 741', 'iPhone 26 and'], ['iPhone ②⑥⑧⑦④①', 'iPhone ②⑥'], ['iPhone ²⁶⁸⁷⁴¹', 'iPhone ²⁶'], ['iPad २६८७४१', 'iPad २६'], ['', 'A device'], ['Firefox on Windows', 'Firefox on Windows']]) assert.equal(deviceName(name), shown);
});
test('it is mine, said by mistake, and then the key was confirmed: whoever shuts that device out is asked about the key it knows', async () => {
  for (const key of ['goes', 'stays'] as const) {
    const { t, a, f } = await two(); t.time += 14 * 3_600_000; await touch(a, f); const seen = (await ok(a, { step: 'paper' })).paper!, c = t.device('Pixel 9', { phone: true, web: false }); await ok(c, { step: 'enter', paper: seen }); await round(c, a);
    try {
    const { id } = (await a.e.once('recovery', {})).came!, number = /number is (\d{3} \d{3})\./.exec((await c.e.once('devices', {})).line!)![1]; await touch(a, f); await ok(a, { step: 'vouch', id, number }); await ok(a, { step: 'wrote' }); await round(a, c);
    assert.match((await a.e.once('device', { id })).key!, /knows the key\. Shall the key go too\?/); await touch(a, f); const no = await step(a, { step: 'remove', id }); assert.equal(no.ok, false); assert.match(no.line!, /Shall the key go too/); await round(a, c); assert.equal((await status(c)).stopped, undefined, 'nothing without an answer');
    assert.match((await ok(a, { step: 'remove', id, key })).line!, key === 'goes' ? /opens nothing any more\. Make a new one/ : /^Shut out\./); await round(a, c); assert.equal((await status(c)).stopped, 'removed'); assert.equal((await a.e.once('recovery', {})).state, key === 'goes' ? 'none' : 'kept');
    t.time += DAYS; const again = t.device('Pixel 9 again', { phone: true, web: false }); assert.equal((await step(again, { step: 'enter', paper: seen })).ok, key === 'stays');
    } finally { for (const x of [a, c]) x.e.stop(); }          // a device that was shut out would try for ever
  }
});
const offer = async (x: Dev, device: object) => { const said = [...x.e.ctx().s.haps()].filter((h) => h.act === 'said').at(-1)!; return (await x.e.once('offer', { turn: said.id, device })).offer; };
test('the lock is offered at the first thing said in a browser and at the third on a phone, never before there is a locked copy, and not again once a way in lives longer than this device', async () => {
  const t = new Town(), a = t.device('Chrome on Linux'); await a.e.say('Buy milk'); assert.equal((await offer(a, { finger: true }))?.key, undefined, 'without an invite there is nothing to lock');
  await ok(a, { step: 'invite', code: t.server.invite() }); await round(a); assert.equal((await offer(a, { finger: true }))?.key, 'lock'); assert.deepEqual([(await offer(a, {}))?.key, (await offer(a, {}))?.go], ['keep', { to: 'recovery' }], 'no fingerprint to be had: paper');
  const p = t.device('Vidura on Android', { web: false, phone: true }); await ok(p, { step: 'invite', code: t.server.invite() }); await p.e.say('Buy milk'); await round(p); assert.equal((await offer(p, { finger: true }))?.key, undefined); await p.e.say('Buy rice'); assert.equal((await offer(p, { finger: true }))?.key, undefined); await p.e.say('Buy tea'); assert.equal((await offer(p, { finger: true }))?.key, 'lock');
  await lockIt(a, new Finger()); assert.equal((await offer(a, { finger: true }))?.key, undefined);
});
test('a passkey that never leaves its device is not called one that opens the others: that is said, in the list too, and the key on paper is offered in its place', async () => {
  const { t, a, f } = await begun(); await a.e.say('Buy milk'); const made = async (stays?: boolean) => ({ ...f.touch((await ok(a, { step: 'ask' })).ask!), ...(stays === undefined ? {} : { stays }) });
  const here = await ok(a, { step: 'passkey', made: await made(true) }); assert.equal(here.stays, true); assert.match(here.line!, /on this device only/); assert.doesNotMatch(here.line!, /other devices/);
  const seen = await a.e.once('devices', {}); assert.match(seen.ways[0].note!, /^On one device only/); assert.match(seen.line!, /only device that can open/); assert.equal((await offer(a, { finger: true }))?.key, 'keep');
  await touch(a, f); await paperKey(a); assert.equal((await a.e.once('devices', {})).line, undefined); assert.equal((await offer(a, { finger: true }))?.key, undefined);
  const b = t.device('Chrome'); await write(b, 'x'); await ok(b, { step: 'invite', code: t.server.invite() }); await round(b); const g = new Finger(); assert.match((await ok(b, { step: 'passkey', made: { ...g.touch((await ok(b, { step: 'ask' })).ask!), stays: false } })).line!, /opens on your other devices too/);
  const c = t.device('Chrome'); await write(c, 'x'); await ok(c, { step: 'invite', code: t.server.invite() }); await round(c); assert.equal((await lockIt(c, new Finger())).line, 'Locked with your fingerprint.', 'a keeper that says nothing is not guessed at');
});
test('closing Vidura on one device alone: not while nothing else opens the records, not before all of it is copied, and then only this device is empty', async () => {
  const gone: string[] = [], { t, a, f } = await begun({ wipe: async (line) => { gone.push(line); return true; } });
  assert.match((await a.e.run({ do: 'leaveHere' })).line!, /Nothing but this device/); await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } }); assert.match((await a.e.run({ do: 'leaveHere' })).line!, /Nothing but this device/);
  await touch(a, f); await paperKey(a); await round(a); a.d.cut = true; await write(a, 'In the lift'); assert.match((await a.e.run({ do: 'leaveHere' })).line!, /has not reached/); assert.deepEqual(gone, []);
  a.d.cut = false; await round(a); assert.match((await a.e.run({ do: 'leaveHere' })).line!, /^Closed here/); assert.equal(gone.length, 1); assert.equal(t.server.spaces.size, 1, 'the locked copy stays');
  const b = t.device('Chrome'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(b); assert.deepEqual(await notes(b), ['In the lift', 'Said before the invite']);
});
test('closing Vidura here says first that a sentence still waits for an answer on this device, and drops it only when that is wanted', async () => {
  const gone: string[] = [], { a, f } = await begun({ wipe: async (line) => { gone.push(line); return true; } }); assert.ok((await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } })).ok); await touch(a, f); await paperKey(a); assert.ok((await a.e.say('Take Amma to the bank on Tuesday, her password is plumbers arriving')).doubt); await round(a);
  const no = await a.e.run({ do: 'leaveHere' }); assert.equal(no.ok, false); assert.match(no.line!, /^One sentence still waits here for your answer\./); assert.deepEqual(gone, []);
  const yes = await a.e.run({ do: 'leaveHere', without: true }); assert.match(yes.line!, /^Closed here/); assert.equal(gone.length, 1);
});
test('one question at a time: while Vidura asks something the lock is not offered; it comes under the answer, or with the next sentence that has one', async () => {
  for (const how of ['answered', 'left open'] as const) {
    const { t: { ai }, a } = await begun(), t = await ai.say(a.e, 'Dinner 900 and Kiran 300', DINNER); assert.equal(t.state, 'asking'); assert.ok([...a.e.store.haps()].some((h) => h.text === 'Dinner'), 'the dinner is written down already'); assert.equal(await offer(a, { finger: true, home: true }), undefined, how);
    if (how === 'answered') assert.ok((await a.e.run({ do: 'choose', turn: t.id, key: t.question!.options.at(-1)!.key })).ok); else await ai.say(a.e, 'Buy milk', [{ do: 'task', what: 'Buy milk' }]); assert.equal((await offer(a, { finger: true }))?.key, 'lock', how);
  }
});
test('while one lost device would take everything that is said under You, never "all the setup", and the offer comes back a week later, also after a no', async () => {
  const { t, a, f } = await begun(), at = (days: number) => { t.time = NOON + days * 864e5; }, foot = async (id: string) => (await a.e.once('turn', { id }))!.first?.foot, row = async () => (await a.e.once('you', {})).groups.flatMap((g) => g.rows).find((r) => r.id === 'devices')!.note!;
  const first = (await a.e.say('Buy milk')).id; assert.doesNotMatch(await foot(first) ?? '', /all the setup/); assert.match(await row(), /^Only this device opens your records\./);
  assert.equal((await offer(a, { finger: true }))?.key, 'lock'); await a.e.run({ do: 'offered', key: 'lock', how: 'seen' }); assert.equal((await offer(a, { finger: true }))?.key, 'lock', 'it stays for the day'); await a.e.run({ do: 'offered', key: 'lock', how: 'no' }); assert.equal((await offer(a, { finger: true }))?.key, undefined);
  let n = 0; for (const [day, want] of [[1, undefined], [6, undefined], [7, 'lock'], [8, undefined], [13, undefined], [14, 'lock'], [21, 'lock']] as const) { at(day); await a.e.say(`Buy ${['bread', 'rice', 'soap', 'salt', 'oil', 'flour', 'yeast'][n++]}`); assert.equal((await offer(a, { finger: true }))?.key, want, `day ${day}`); if (want) await a.e.run({ do: 'offered', key: want, how: 'seen' }); }
  await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: false } }); assert.doesNotMatch(await row(), /Only this device/); at(40); await a.e.say('Buy tea'); assert.equal((await offer(a, { finger: true }))?.key, undefined);
});
test('a page that is newer than the server: what it does not take is waiting and nothing is called broken, and it goes by itself once the server has caught up', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); const { transport } = a.joins, real = transport.call; transport.call = (async (call: string, body: unknown, as: unknown) => (call === 'push' ? { no: 'bad' } : real(call as never, body as never, as as never))) as never;
  await write(a, 'In those minutes'); await round(a); assert.deepEqual([(await status(a)).stopped, (await status(a)).sync], [undefined, 'waiting']); assert.match((await status(a)).copy!, /^Waiting to be copied/);
  transport.call = real; await round(a); assert.equal((await status(a)).sync, 'synced'); const b = t.device('Later'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(b); assert.ok((await notes(b)).includes('In those minutes'));
});
test('closing one device never ends what lies there alone: a file, what only it can unseal, and a fingerprint of which nobody knows whether it has a second copy', async () => {
  const gone: string[] = [], wipe = async (line: string) => { gone.push(line); return true; }, shut = async (x: Dev) => (await x.e.run({ do: 'leaveHere' })).line!;
  const one = await begun({ wipe }); await lockIt(one.a, one.f); await round(one.a); assert.match(await shut(one.a), /Nothing but this device/);
  const two = await begun({ wipe }); await ok(two.a, { step: 'passkey', made: { ...two.f.touch((await ok(two.a, { step: 'ask' })).ask!), stays: false } }); two.a.d.no = 'filePut'; await two.a.e.run({ do: 'file', name: 'page.png', type: 'image/png', bytes: new Uint8Array(7) as never }); await round(two.a); assert.match(await shut(two.a), /files here that lie on no other device/); assert.deepEqual(gone, []); assert.equal((await two.a.e.run({ do: 'leaveHere', without: true })).ok, true, 'said once, and then it is theirs to decide'); assert.equal(gone.splice(0).length, 1);
  assert.deepEqual(gone, []);
  // One that lies at the server, locked, is safe, and nobody is warned of it (#127).
  const three = await begun({ wipe, files: true }); await ok(three.a, { step: 'passkey', made: { ...three.f.touch((await ok(three.a, { step: 'ask' })).ask!), stays: false } }); await three.a.e.run({ do: 'file', name: 'page.png', type: 'image/png', bytes: new Uint8Array(7) as never }); const there = () => three.a.e.store.things('file')[0].cloud === true;
  for (let i = 0; i < 100 && !there(); i++) { await round(three.a); await new Promise((r) => { setTimeout(r, 10); }); } assert.ok(there()); assert.equal(await shut(three.a), 'Closed here. Your records are on your other devices and in the locked copy. This device stands in their list until you take it out there.'); assert.equal(gone.splice(0).length, 1);
});
test('closing one device: a guest is not another device of hers, until she has said that it is', async () => {
  const gone: string[] = [], { t, a, f } = await begun({ wipe: async (line) => { gone.push(line); return true; } }), shut = async () => (await a.e.run({ do: 'leaveHere' })).line!;
  await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } }); await touch(a, f); const left = (await ok(a, { step: 'paper' })).paper!, c = t.device('New laptop'); await ok(c, { step: 'enter', paper: left }); await round(c, a);
  const seen = (await a.e.once('devices', {})).devices.find((d) => d.name === 'New laptop')!; assert.ok(seen); assert.match(await shut(), /Nothing but this device/); assert.deepEqual(gone, []);
  const number = /number is (\d{3} \d{3})\./.exec((await c.e.once('devices', {})).line!)![1]; await touch(a, f); await ok(a, { step: 'vouch', id: seen.id, number }); await round(a, c); assert.match(await shut(), /^Your records stay on New laptop\. Do you still have it\?/); assert.deepEqual(gone, []); assert.equal((await a.e.run({ do: 'leaveHere', still: seen.id })).ok, true); assert.equal(gone.length, 1);
});
test('the devices are closed one after the other: one that is closed is counted no more, the list says so, and the last one stays, also with something sealed', async () => {
  for (const sealed of [false, true]) {
    const gone: string[] = [], wipe = async (line: string) => { gone.push(line); return true; }, { t, a, f } = await begun({ wipe }), leave = async (x: Dev, more: object = {}) => x.e.run({ do: 'leaveHere', ...more });
    const lock = async () => touch(a, f), add = async (name: string) => { const x = t.device(name, { wipe }); await lock(); const { secret } = await ok(a, { step: 'code' }); await Promise.all([ok(a, { step: 'link', secret: secret! }), ok(x, { step: 'link', secret: secret! })]); await Promise.all([ok(a, { step: 'yes' }), ok(x, { step: 'yes' })]); await round(a, x); return x; };
    await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } }); assert.match((await leave(a)).line!, /Nothing but this device/); if (sealed) { await lock(); assert.ok((await a.e.run({ do: 'seal', kind: 'pan', value: 'ABCPE1234F' })).ok); }
    const b = await add('Kiran’s old laptop'), c = await add('Phone'); await round(a, b, c, a); const rows = async (x: Dev) => (await x.e.once('devices', {}));
    // Which it relies on is named, and an answer about other devices is no answer.
    const asks = await leave(b); assert.match(asks.line!, /^Your records stay on .+ and .+\. Do you still have one of them\?/); assert.equal(asks.ok, false); assert.equal((await leave(b, { still: 'x' })).ok, false); assert.deepEqual(gone, []);
    assert.equal((await leave(b, { still: asks.still })).ok, true); await round(a, c); const row = (await rows(a)).devices.find((d) => d.name === 'Kiran’s old laptop')!; assert.match(row.note!, /^Says that it was closed, /); assert.equal((await rows(a)).line, undefined);
    const next = await leave(a); if (sealed) { assert.match((await leave(a, { still: next.still })).line!, /^Only this device opens what you sealed/); assert.equal(gone.length, 1); }
    assert.match(next.line!, /^Your records stay on Phone\. Do you still have it\?/);
    if (!sealed) { assert.equal((await leave(a, { still: next.still })).ok, true); await round(c); assert.match((await rows(c)).line!, /only device that can open/); await write(c, 'Said last'); await round(c); const last = await leave(c); assert.equal(last.ok, false); assert.match(last.line!, /Nothing but this device/); assert.equal(gone.length, 2); assert.ok((await notes(c)).includes('Said last')); }
  }
});
test('two that close at the same moment: at least one stays. And one that has said so and was not emptied is counted again as soon as it writes', async () => {
  const gone: string[] = []; let empties = true; const wipe = async (line: string) => { if (empties) gone.push(line); return empties; }, { t, a, f } = await begun({ wipe }), sql = nodeSql(), seeds = wallet(true), b = t.device('Phone', { wipe, sql, seeds }); await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } }); await touch(a, f);
  const { secret } = await ok(a, { step: 'code' }); await Promise.all([ok(a, { step: 'link', secret: secret! }), ok(b, { step: 'link', secret: secret! })]); await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]); await round(a, b, a);
  const leave = (x: Dev, still?: string) => x.e.run({ do: 'leaveHere', ...(still ? { still } : {}) }), closed = async (x: Dev) => (await x.e.once('devices', {})).devices.filter((d) => /closed/.test(d.note ?? '')).length, x = (await leave(a)).still!, y = (await leave(b)).still!;
  empties = false; const not = await leave(b, y); assert.equal(not.ok, false); await round(a); assert.equal(await closed(a), 1); assert.match((await leave(a, x)).line!, /Nothing but this device/);
  // Its word stands for as long as it says nothing else, whatever else it says.
  const { s } = a.e.ctx(), said = s.wrote(`holder:${x}`, 'text')!, then = stampOf(timeOf(said) + 1, deviceOf(said)); s.receive({ at: then, by: 'me', ops: [{ id: 'later', f: 'role', v: 'note' }, { id: 'later', f: 'name', v: 'Still here' }] }); assert.equal(await closed(a), 0);
  const again = t.device('Phone', { wipe, sql, seeds }); await round(again, a, again); assert.deepEqual([await closed(a), await closed(again)], [0, 0], 'it is still in use');
  empties = true; const both = await Promise.all([leave(a, x), leave(again, y)]); assert.ok(both.some((d) => !d.ok)); assert.equal(gone.length, both.filter((d) => d.ok).length);
});
test('the last word of a device that closes: not without a connection, not when the other one goes at the same moment, and taken back by whatever it writes later', async () => {
  const gone: string[] = [], wipe = async (line: string) => { gone.push(line); return true; }, { t, a, f } = await begun({ wipe }), b = t.device('Phone', { wipe }); await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: true } }); await touch(a, f);
  const { secret } = await ok(a, { step: 'code' }); await Promise.all([ok(a, { step: 'link', secret: secret! }), ok(b, { step: 'link', secret: secret! })]); await Promise.all([ok(a, { step: 'yes' }), ok(b, { step: 'yes' })]); await round(a, b, a);
  const leave = (x: Dev, still?: string) => x.e.run({ do: 'leaveHere', ...(still ? { still } : {}) }), closed = async (x: Dev) => (await x.e.once('devices', {})).devices.filter((d) => /closed/.test(d.note ?? '')).length, [x, y] = [(await leave(a)).still!, (await leave(b)).still!];
  // The line goes just as it has said so.
  const real = a.joins.transport.call; let n = 0; a.joins.transport.call = (async (call: string, body: unknown, as: unknown) => { if (call === 'push' && ++n === 1) { a.d.cut = true; throw new Offline('cut'); } return real(call as never, body as never, as as never); }) as never;
  assert.match((await leave(a, x)).line!, /has not reached/); a.d.cut = false; a.joins.transport.call = real; await round(a, b); assert.deepEqual([gone.length, await closed(b)], [0, 0], 'it goes on, and nobody takes it for closed');
  // One after the other in the same moment: each has asked and heard yes before the other was gone.
  const first = await leave(b, y), then = await leave(a, x); assert.deepEqual([first.ok, then.ok, gone.length], [true, false, 1]); assert.match(then.line!, /Nothing but this device/);
});
test('the word for one’s own lock follows the device in the hand, in every answer about keys and under the first answer', async () => {
  for (const [kind, word] of [['finger', 'your fingerprint'], ['face', 'your face or fingerprint'], ['computer', 'this computer’s lock']] as const) {
    const { a, f } = await begun({ own: kind }); await a.e.say('Buy milk'); assert.ok((await offer(a, { finger: true }))!.line.startsWith(`Lock this with ${word}, the way you `)); assert.ok((await step(a, { step: 'link', secret: b64(rand(32)) })).line!.includes(word)); assert.ok((await lockIt(a, f)).line!.startsWith(`Locked with ${word}`)); assert.ok((await a.e.once('sealed', {})).note.toLowerCase().includes(word));
    assert.deepEqual((await a.e.once('devices', {})).ways.map((w) => w.name), ['Your device’s lock'], 'in the list it is the same everywhere');
  }
});
test('where Google is the one way in, no page and no bell speaks of a fingerprint, a lock or a key on paper, and none is offered (issue 171)', async () => {
  const words = async (x: Dev) => { const ds = await x.e.once('devices', {}); return JSON.stringify([await x.e.once('you', {}), await x.e.once('bell', {}), await x.e.once('sealed', {}), { ...ds, ways: [] }, await Promise.all(ds.devices.map((d) => x.e.once('device', { id: d.id }))), await status(x)]).replace(/"(?:is|lock)":"\w+"|"\w+":/g, ''); };          // the words, and not the names of the fields
  const OLD = /on paper|recovery|fingerprint|passkey|device’s lock|last eight|other two ways/i;
  // The same person with the ways from before is the control: there every one of these words stands.
  for (const own of ['google', 'finger'] as const) {
    const { t, a, f } = await begun({ own }); await a.e.say('Buy milk'); const first = await words(a), offers = [(await offer(a, { finger: true }))?.key, (await offer(a, {}))?.key];
    await ok(a, { step: 'passkey', made: f.touch((await ok(a, { step: 'ask' })).ask!), ...(own === 'google' ? { google: true as const } : {}) }); assert.equal((await a.e.once('devices', {})).google, own === 'google');
    const b = t.device('Pixel 9', { own }); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b, a); const then = await words(a);
    // A key on paper that was made before and never confirmed asks nobody any more.
    const n = await begun({ own }); await ok(n.a, { step: 'paper' }); n.t.time += DAYS; await round(n.a); const bell = await n.a.e.once('bell', {}); assert.ok((await n.a.e.once('recovery', {})).eight, 'the key does wait for a word');
    assert.equal(bell.tasks.some((x) => x.id === 'eight'), own !== 'google'); assert.equal((await status(n.a)).bell, own === 'google' ? 1 : 2, 'that a key was made is news all the same: it may have been somebody else'); n.a.e.stop();
    if (own === 'google') { assert.doesNotMatch(first, OLD); assert.doesNotMatch(then, OLD); assert.deepEqual(offers, [undefined, undefined]); assert.match(then, /Pixel 9 came in/); assert.match(then, /Your Google account can open your records/); assert.match(then, /Sign it out of your Google account as well/); }
    else { assert.match(first, OLD); assert.match(then, OLD); assert.deepEqual(offers, ['lock', 'keep']); }
    a.e.stop(); b.e.stop();
  }
});

test('the first key at Google is no news, and every later one is news: what the number on the bell counts stands behind it (issue 177)', async () => {
  const google = async (x: Dev, f: Finger) => ok(x, { step: 'passkey', made: f.touch((await ok(x, { step: 'ask' })).ask!), google: true }), line = async (x: Dev) => (await x.e.once('bell', {})).line;
  // The key that this person made a minute ago, to begin with. It stands in the list, and nobody has to look.
  const { t, a, f } = await begun({ own: 'google' }); await google(a, f); assert.deepEqual([(await status(a)).bell, await line(a)], [0, 'Nothing needs you today.']); assert.match(JSON.stringify(await told(a)), /Your Google account can open your records/);
  // Somebody comes in with it. That is news on the first device.
  const b = t.device('Pixel 9', { own: 'google' }); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b, a); assert.deepEqual([(await status(a)).bell, await line(a)], [1, 'One thing is new. Please look at it below.']); a.e.stop(); b.e.stop();
  // The same key, made an hour after the beginning, may have been somebody with the phone in the hand.
  const l = await begun({ own: 'google' }); l.t.time += 3_600_000; await google(l.a, l.f); assert.equal((await status(l.a)).bell, 1); assert.match((await line(l.a))!, /^One thing is new/); l.a.e.stop();
});
test('a calendar that the phone reads stands on the web page of the same person too: on its day, and as read by the phone (#140)', async () => {
  const { t, a, f } = await begun(), line = async () => (await a.e.once('reads', {})).line, row = async () => (await a.e.once('reads', {})).rows.find((r) => r.source === 'calendar')!; await lockIt(a, f); assert.match(await line(), /^Here, your calendar at Google, and what you hand over\. Only the phone app can read sleep, steps and screen time\./);
  const p = t.device('Pixel 9', { web: false, phone: true }); await ok(p, { step: 'enter', with: f.touch((await ok(p, { step: 'ask' })).ask!) }); await p.e.run({ do: 'connect', source: 'calendar', on: true }); const at = Date.parse('2026-12-18T16:00:00+05:30');
  await p.e.take([{ id: 'calendar@1', at: t.time, source: 'calendar', kind: 'events', body: { from: t.time, to: t.time + 60 * DAYS, events: [{ id: 'x', title: 'Dentist', calendar: 'Family', from: at, to: at + 36e5 }] } }], async () => null); await round(p, a);
  assert.match(JSON.stringify(await a.e.once('day', { day: '2026-12-18' })), /"name":"Dentist"[^{}]*"tone":"theirs"|"tone":"theirs"[^{}]*"name":"Dentist"/, 'on its day'); const r = await row(); assert.match(r.note, /^Read by your phone/); assert.deepEqual([r.came, r.can, r.google], [true, false, undefined], 'so the page offers no second way beside it');
  assert.match(await line(), /^Here, your calendar, which your phone reads, and what you hand over\. Only the phone app can read sleep/);
});

// ---- whoever is not signed in, and whoever is not any more (decision 240) ----
const tasks = async (x: Dev) => { const names = [...x.e.store.things('task')].filter((t) => !t.gone).map((t) => t.name).sort(); return names; };
const TASK = (what: string): Says => ({ do: 'task', what }), PILL: Says = { do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['07:00'], every: 'day' };
const ringsOf = (x: Dev): Promise<string[]> => new Promise((y) => { const stop = x.e.agenda((a) => { y(a.entries.map((r) => `${r.about} ${r.at}`)); queueMicrotask(() => { stop(); }); }); });
/** Said on one device, and read as this. */
const says = async (t: Town, x: Dev, words: string, as: Says[]) => { await x.e.run({ do: 'connect', source: 'model', on: true }); await t.ai.say(x.e, words, as); await x.e.idle(); };
const enters = async (x: Dev, f: Finger) => ok(x, { step: 'enter', with: f.touch((await ok(x, { step: 'ask' })).ask!) }), comesBack = async (x: Dev, f: Finger) => step(x, { step: 'back', with: f.touch((await ok(x, { step: 'ask' })).ask!) });
/** Two devices in one vault, and the second is shut out by the first. */
async function shutOut(pill = false) {
  const { t, a, f } = await begun(); await lockIt(a, f); const b = t.device('Old phone', { medicines: true }); if (pill) await says(t, b, 'Remind me to take Thyronorm at 7 am every day', [PILL]); await enters(b, f); await round(a, b, a);
  const id = (await a.e.once('devices', {})).devices.find((d) => d.name === 'Old phone')!.id; await touch(a, f); await ok(a, { step: 'remove', id }); await round(a, b); assert.equal((await status(b)).stopped, 'removed'); return { t, a, b, f };
}
test('two devices that each wrote tasks apart end with the same list once the second signs in: nothing of either is lost, and what was ticked, moved and forgotten before stays so', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await says(t, a, 'Buy milk', [TASK('Buy milk')]); await says(t, a, 'Call the plumber', [TASK('Call the plumber')]); await round(a);
  const b = t.device('Phone'); await says(t, b, 'Paint the fence', [TASK('Paint the fence')]); await says(t, b, 'Order the cake', [TASK('Order the cake')]); await write(b, 'Written alone'); await says(t, b, 'Buy milk', [TASK('Buy milk')]);
  const cake = b.e.store.things('task').find((x) => x.name === 'Order the cake')!.id; await b.e.run({ do: 'tick', id: cake, done: true }); const s = await status(b); assert.deepEqual([s.sync, s.opening, s.stopped], ['none', undefined, undefined]);
  const apart = new Set([...await tasks(a), ...await tasks(b)]); await enters(b, f); await round(b, a, b);
  assert.deepEqual(await tasks(a), await tasks(b)); assert.deepEqual(new Set(await tasks(a)), apart); assert.equal(a.e.store.face(), b.e.store.face(), 'the same on both'); assert.deepEqual(await notes(a), await notes(b)); assert.deepEqual(await notes(a), ['Said before the invite', 'Written alone']); assert.equal(a.e.store.find(cake)!.state, 'done');
  await says(t, b, 'Water the plants', [TASK('Water the plants')]); await round(b, a); assert.ok((await tasks(a)).includes('Water the plants'), 'and from then on by itself');
});
test('medicines ring on a device that is in no account, and on one that was shut out, as they did before; and once, not twice, when it is in again', async () => {
  const t = new Town(), x = t.device('Phone', { phone: true, web: false, medicines: true }); await says(t, x, 'Remind me to take Thyronorm at 7 am every day', [PILL]); const own = await ringsOf(x); assert.ok(own.some((r) => r.startsWith('dose@'))); await x.e.wake(); assert.equal((await status(x)).sync, 'none'); assert.deepEqual(await ringsOf(x), own);
  const { a, b, f } = await shutOut(true), was = await ringsOf(b); assert.ok(was.some((r) => r.startsWith('dose@')), 'it rings though it is shut out'); await b.e.wake(); assert.deepEqual(await ringsOf(b), was);
  assert.ok((await comesBack(b, f)).ok); await round(b, a); assert.deepEqual((await ringsOf(b)).map((r) => r.split('#')[0]), was.map((r) => r.split('#')[0])); assert.deepEqual(new Set((await ringsOf(b)).map((r) => r.split(' ')[1])).size, new Set(was.map((r) => r.split(' ')[1])).size);
});
test('a device that was shut out comes back with the lock of the same records, and what was written on either meanwhile is on both', async () => {
  const { t, a, b, f } = await shutOut(); await write(a, 'After the loss'); await write(b, 'Written outside'); await round(a, b); assert.ok(!(await notes(a)).includes('Written outside')); assert.equal((await ok(b, { step: 'ask' })).ask!.out, 'removed');
  const back = await comesBack(b, f); assert.ok(back.ok, back.line); assert.equal(back.whole, true); await round(b, a, b); const s = await status(b); assert.deepEqual([s.sync, s.stopped], ['synced', undefined]); for (const x of [a, b]) assert.deepEqual(await notes(x), ['After the loss', 'Said before the invite', 'Written outside']); assert.equal(a.e.store.face(), b.e.store.face());
  assert.equal((await a.e.once('devices', {})).devices.length, 2); assert.equal((await comesBack(b, f)).ok, false, 'whoever is in needs no second place'); assert.equal((await ok(b, { step: 'ask' })).ask!.out, undefined);
  b.e.stop(); const again = t.device('Old phone', { sql: b.sql, seeds: b.seeds }); await write(again, 'And after a new start'); await round(again, a); assert.ok((await notes(a)).includes('And after a new start'));
});
test('a device that was shut out does not come back with the lock of other records, or with one that opens nothing, and keeps what it has', async () => {
  const { t, b } = await shutOut(), other = t.device('Another life'), hers = new Finger(); await write(b, 'Written outside'); await ok(other, { step: 'invite', code: t.server.invite() }); await round(other); await lockIt(other, hers); const mine = await notes(b);
  const theirs = hers.touch((await ok(other, { step: 'ask' })).ask!), wrong = new Finger().touch((await ok(b, { step: 'ask' })).ask!); for (const with_ of [theirs, wrong]) { assert.equal((await step(b, { step: 'back', with: with_ })).ok, false); assert.equal((await status(b)).stopped, 'removed'); assert.deepEqual(await notes(b), mine); }
  await round(other); assert.ok(!(await notes(other)).includes('Written outside'));
});
test('a device that was shut out says so at the next opening too, without a connection, and one that is in is never told that it is not', async () => {
  const { t, a, b } = await shutOut(); b.e.stop(); const cut = t.device('Old phone', { sql: b.sql, seeds: b.seeds }); cut.d.cut = true; await round(cut); assert.equal((await status(cut)).stopped, 'removed'); assert.match((await status(cut)).copy!, /shut out/);
  a.e.stop(); const mine = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }), seen: string[] = []; mine.d.cut = true; const stop = mine.e.status((s) => { if (s.ready) seen.push(s.sync === 'none' && !s.opening ? 'none' : s.stopped ?? 'in'); }); await round(mine); await write(mine, 'In the lift'); await new Promise((r) => { setTimeout(r, 50); }); stop(); assert.ok(seen.length > 1); assert.deepEqual([...new Set(seen)], ['in'], 'not for a moment');
});
test('an account that does not open here, for want of a file, is not called none; a device in no account says so at once', async () => {
  const { t, a } = await begun(); a.e.stop(); const no = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); no.e.vault = async () => { throw new Error('a file that did not come'); };
  await round(no); const s = await status(no); assert.deepEqual([s.sync, s.opening, s.stopped], ['offline', undefined, undefined]); assert.match(s.copy!, /could not open your account just now/);
  const b = t.device('New'); await ok(b, { step: 'ask' }); b.e.stop(); const c = t.device('New', { sql: b.sql, seeds: b.seeds }); assert.deepEqual([(await status(c)).sync, (await status(c)).opening], ['none', undefined], 'that somebody asked once is no place in an account');
});
test('a device whose own key has gone says so, and gets a new one with the lock of the same records; what was written meanwhile goes with it', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); const b = t.device('Phone'); await enters(b, f); await round(a, b); b.e.stop();
  const lost = t.device('Phone', { sql: b.sql }); await round(lost); let s = await status(lost); assert.deepEqual([s.sync, s.opening, s.stopped], ['none', undefined, 'fault']); await write(lost, 'Without a key');
  const wrong = new Finger().touch((await ok(lost, { step: 'ask' })).ask!); assert.equal((await step(lost, { step: 'back', with: wrong })).ok, false); assert.equal((await status(lost)).stopped, 'fault'); assert.equal((await ok(lost, { step: 'ask' })).ask!.out, 'key');
  const back = await comesBack(lost, f); assert.ok(back.ok, back.line); await round(lost, a, lost); s = await status(lost); assert.deepEqual([s.sync, s.stopped], ['synced', undefined]); for (const x of [a, lost]) assert.deepEqual(await notes(x), ['Said before the invite', 'Without a key']);
});
test('what was forgotten everywhere is brought back by no lock, and stands on that device until it is forgotten there', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); const b = t.device('Phone'); await enters(b, f); await round(a, b); await touch(a, f); assert.ok((await forgetAll(a.e)).ok); await round(b); assert.equal((await status(b)).stopped, 'forgotten');
  assert.equal((await ok(b, { step: 'ask' })).ask!.out, 'forgotten'); const back = await comesBack(b, f); assert.equal(back.ok, false); assert.match(back.line!, /were forgotten/); assert.deepEqual(await notes(b), ['Said before the invite']);
  assert.equal((await forgetAll(b.e)).need, 'finger'); await touch(b, f); assert.ok((await forgetAll(b.e)).ok); assert.deepEqual(await notes(b), []);
});
