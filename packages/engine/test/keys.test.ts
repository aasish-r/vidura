// Everything about keys, as a page asks for it: whole engines with files of their own, one server in memory, and a browser that has no lock of its own.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { b64, hash, rand } from '@vidura/crypto';
import { Offline, Outdated } from '@vidura/sync';
import { MemoryServer, type Space } from '@vidura/sync/memory';

type Row = { seq: number; dev: number; n: number; box: Uint8Array };
import { createEngine, type Host, type Joins } from '../src/host.ts';
import type { KeyBack, KeyStep, Status, Touched } from '../src/api.ts';
import { STEPS } from '../src/keys.ts';
import { asGoogle } from '../../sync/test/suite.ts';
import { nodeSql, type NodeSql, whole } from './node-sql.ts';
import { accountPdf } from '../../money/test/make/index.ts';
import { month } from '../../money/test/make/month.ts';

type Seeds = Joins['seeds'];
/** `web`: a browser, which cannot keep a key behind a fingerprint. */
const wallet = (web: boolean): Seeds & { kept: Map<string, Uint8Array> } => { const kept = new Map<string, Uint8Array>(); return { kept, load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); }, ...(web ? { drop: async (w: string) => { kept.delete(w); } } : {}) }; };
/** A passkey that goes with the person: the same two values for the same two questions. */
class Finger {
  secret = rand(32); vault = new Uint8Array(32);
  touch(ask: NonNullable<KeyBack['ask']>): Touched { if (ask.user) this.vault = new Uint8Array(ask.user); const of = (x: Uint8Array) => new Uint8Array(hash(new Uint8Array([...this.secret, ...x]))); return { credential: new Uint8Array(16), host: 'app.example', vault: this.vault, prf: { vault: of(ask.input.vault), sealed: of(ask.input.sealed) } } as Touched; }
}
const NOON = Date.UTC(2026, 11, 17, 11, 12);
class Town {
  time = NOON; server = new MemoryServer(() => this.time); sent: string[] = []; constructor() { this.server.tickets = () => ['one', 'two']; } asked: unknown[] = []; told: [string, string][] = []; answer: () => unknown = () => ({ out: { acts: [], unsure: 'none' } });
  device(name: string, o: { off?: number; web?: boolean; phone?: boolean; sql?: NodeSql; seeds?: ReturnType<typeof wallet>; wipe?: (line: string) => Promise<boolean>; own?: 'finger' | 'face' | 'computer' } = {}) {
    const d = { cut: false }, sql = o.sql ?? nodeSql(), seeds = o.seeds ?? wallet(o.web ?? true);
    const transport = this.server.transport((_, b) => { this.sent.push(Buffer.from(b).toString('latin1')); if (d.cut) throw new Offline('cut'); });
    const joins: Joins & { transport: typeof transport } = { base: 'https://app.example', host: 'app.example', name, seeds, transport, wait: async (ms) => { await new Promise((r) => { setTimeout(r, ms / 1000); }); }, clockwork: { now: () => this.time + (o.off ?? 0), random: () => 0.5, after: () => 0, cancel: () => {} },
      post: async (body) => { if (d.cut) throw new Error('cut'); this.asked.push(body); return this.answer(); }, send: async (to, body) => { if (d.cut) throw new Error('cut'); this.told.push([to, body]); return { ok: true }; } };
    const e = createEngine({ clock: () => { this.time += 1000; return this.time + (o.off ?? 0); }, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins, papers: { thread: () => 'here' }, ...(o.wipe ? { wipe: o.wipe } : {}), ...(o.phone || o.own ? { place: () => ({ kind: o.phone ? 'phone' as const : 'web' as const, ...(o.own ? { own: o.own } : {}) }) } : {}) });
    return { e, d, sql, seeds, joins };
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
async function begun(o: { web?: boolean; own?: 'finger' | 'face' | 'computer'; wipe?: (line: string) => Promise<boolean> } = {}) { const t = new Town(), a = t.device('Chrome on Linux', o); await write(a, 'Said before the invite'); await ok(a, { step: 'invite', code: t.server.invite() }); await round(a); return { t, a, f: new Finger() }; }

test('an invite makes a place for what was said before it; without a connection it is kept, also over a restart, and used later', async () => {
  const t = new Town(), a = t.device('Chrome'), code = t.server.invite(); assert.deepEqual([(await status(a)).sync, (await status(a)).copy], ['none', 'These records are on this device only.']);
  assert.match((await step(a, { step: 'invite', code: 'NOTACODE00' })).line!, /used already/); a.d.cut = true; await write(a, 'In the lift');
  assert.match((await ok(a, { step: 'invite', code })).line!, /kept/); assert.equal((await status(a)).sync, 'none'); a.e.stop();
  const b = t.device('Chrome', { sql: a.sql, seeds: a.seeds }); await new Promise((r) => { setTimeout(r, 30); }); await round(b); const s = await status(b);
  assert.equal(s.sync, 'synced'); assert.match(s.copy!, /^Last locked copy: \d/); assert.equal(s.alone, true); assert.equal(t.server.spaces.size, 1); assert.deepEqual(b.sql.all("SELECT v FROM kept WHERE k = 'invite'"), []);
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
  await write(b, 'Still mine'); assert.ok((await notes(b)).includes('Still mine')); assert.ok((await b.e.run({ do: 'forgetEverything', sure: true })).ok); assert.deepEqual(await notes(b), []); await round(a); assert.equal((await status(a)).sync, 'synced');
});

const PAN = 'ABCPE1234F';
test('a sealed fact: asks for the finger each time, is locked on the disk and on the way, and opens on the other device', async () => {
  const { t, a, f } = await begun(); assert.match((await a.e.run({ do: 'seal', kind: 'pan', value: PAN })).line!, /no lock on this device/); await lockIt(a, f);
  assert.deepEqual(await a.e.run({ do: 'seal', kind: 'pan', value: PAN }), { ok: false, need: 'finger' }); assert.match((await a.e.run({ do: 'seal', kind: 'pan', value: '1234' })).line!, /five letters/);
  await touch(a, f); assert.ok((await a.e.run({ do: 'seal', kind: 'pan', value: 'abcpe 1234f' })).ok); assert.equal((await a.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!.set, true);
  assert.deepEqual(await step(a, { step: 'show', kind: 'pan' }), { ok: false, need: 'finger' }, 'one touch was for one thing'); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'pan' })).value, PAN); assert.equal((await step(a, { step: 'show', kind: 'pan' })).need, 'finger');
  const b = t.device('Safari'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b); await touch(b, f); assert.equal((await ok(b, { step: 'show', kind: 'pan' })).value, PAN);
  const disk = JSON.stringify([whole(a.e.store), a.sql.all('SELECT * FROM log'), a.sql.all('SELECT * FROM kept'), a.sql.all('SELECT * FROM words')]); assert.ok(!/ABCPE1234F/i.test(disk)); assert.ok(!t.sent.some((x) => /ABCPE1234F/i.test(x)));
  for (const as of ['page', 'data'] as const) { const file = new TextDecoder().decode((await a.e.run({ do: 'export', as })).file!.bytes); assert.ok(!/ABCPE1234F/i.test(file)); assert.ok(!file.includes('"locked"'), as); }
});
test('a card keeps its last four digits and no more', async () => {
  const { a, f } = await begun(); await lockIt(a, f); await touch(a, f); await a.e.run({ do: 'seal', kind: 'card', value: '4111 1111 1111 4321' }); await touch(a, f); assert.equal((await ok(a, { step: 'show', kind: 'card' })).value, '4321');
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
  const { t, a } = await begun(); const x = await a.e.say('zephyr quilt marmalade ponder'); assert.equal(t.asked.length, 0); assert.equal((await status(a)).model, 'ask'); assert.equal(x.state, 'kept');
  await a.e.run({ do: 'connect', source: 'model', on: true }); a.e.tick(); await a.e.idle(); assert.equal(t.asked.length, 1); const b = t.asked[0] as Record<string, unknown>; assert.deepEqual(Object.keys(b).sort(), ['input', 'job', 'ticket', 'version']);
  const me = Buffer.from((await ok(a, { step: 'ask' })).ask!.user!).toString('base64url'); assert.ok(!JSON.stringify(b).includes(me));
});
test('the way that comes with an invite passes the same gate, in any order of saying, yes, no, taking back, losing the connection and a restart', async () => {
  let seen = 0;
  for (let life = 1; life <= 12; life++) {
    let s = life * 7919; const pick = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; }, { t, a } = await begun(); let x = a, on: boolean | undefined; const had = new Map<string, number>(), given: string[] = [], WORDS = 'zephyr quilt marmalade ponder velvet gravel lantern orchid pebble thimble'.split(' '), tag = (i: number) => `zz${[life, i].map((n) => String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26))).join('')}zz`; let answers = 0;    // in letters: a number that says nothing would be hidden on the way

    // A sentence is covered by the yes that stood when it was said, or by the first answer of all if that came after it and was a yes.
    const model = async (yes: boolean) => { if (on === yes) return; assert.ok((await x.e.run({ do: 'connect', source: 'model', on: yes })).ok); on = yes; answers++; };
    for (let i = 0; i < 30; i++) {
      const before = t.asked.length, k = pick(10);
      if (k < 5) { const w = `${WORDS[pick(10)]} ${WORDS[pick(10)]} ${tag(i)} please`; had.set(tag(i), answers); given.push(w); await x.e.say(w); } else if (k === 5) await model(true); else if (k === 6) await model(false);
      else if (k === 7) { x.d.cut = !x.d.cut; } else if (k === 8) { await x.e.wake(); x.e.tick(); } else { x.e.stop(); await x.e.idle(); x = t.device('Chrome on Linux', { sql: x.sql, seeds: x.seeds }); await x.e.wake(); }
      await x.e.idle();
      for (const b of t.asked.slice(before)) { const which = /zz[a-z]{4}zz/.exec(JSON.stringify(b))?.[0]; if (!which) continue; seen++; const at = had.get(which)!; assert.equal(on, true, `life ${life}, step ${i}: ${which} went while the answer was not yes`); assert.ok(at === answers || (at === 0 && answers === 1), `life ${life}, step ${i}: ${which} is older than a no`); }
    }
    x.e.stop();
  }
  assert.ok(seen > 20, `${seen} sentences reached the model`);
});
test('without a connection the words are kept, and read when it is back', async () => {
  const { t, a } = await begun(); await a.e.run({ do: 'connect', source: 'model', on: true }); a.d.cut = true; const x = await a.e.say('zephyr quilt marmalade ponder'); assert.match(x.line!, /when there is a connection/); assert.equal((await status(a)).waiting, 1);
  a.d.cut = false; await a.e.wake(); await a.e.idle(); assert.equal(t.asked.length, 1); assert.equal((await status(a)).waiting, 0);
});
test('before there is a vault nobody is asked, and nothing is sent', async () => { const t = new Town(), a = t.device('Chrome'); await a.e.run({ do: 'connect', source: 'model', on: true }); await a.e.say('zephyr quilt marmalade'); assert.equal((await status(a)).model, undefined); assert.deepEqual([t.asked.length, t.sent.length], [0, 0]); });

test('a server put back to an earlier day: the device stops copying and says so, keeps new words, and gives everything back', async () => {
  const { t, a } = await begun(); const space = [...t.server.spaces.values()][0] as Space, early = { head: space.head, log: [...space.log], seats: new Map(space.seats) }; await write(a, 'The next day'); await round(a); space.head = early.head; space.log.splice(0, space.log.length, ...early.log); space.seats = early.seats;
  await round(a); const s = await status(a); assert.equal(s.stopped, 'fault'); assert.match(s.copy!, /stopped copying\. Your records are safe on this device/); assert.notEqual(s.sync, 'synced');
  assert.ok((await write(a, 'After the fault')).ok); assert.deepEqual(await notes(a), ['After the fault', 'Said before the invite', 'The next day']); const { file } = await a.e.run({ do: 'export' }); assert.match(new TextDecoder().decode(file!.bytes), /After the fault/);
  const again = t.device('Chrome', { sql: a.sql, seeds: a.seeds }); await round(again); assert.equal((await status(again)).stopped, 'fault'); assert.equal((await notes(again)).length, 3);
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
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); a.d.cut = true; assert.match((await a.e.run({ do: 'forgetEverything', sure: true })).line!, /nothing is forgotten yet/); assert.equal((await notes(a)).length, 1); a.d.cut = false;
  assert.ok((await a.e.run({ do: 'forgetEverything', sure: true })).ok); assert.deepEqual(await notes(a), []); const b = t.device('New'); assert.equal((await step(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) })).ok, false);
});
test('forget everything: a round that still waits for the server at that moment reads and writes nothing when the answer comes', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); const b = t.device('Other'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await write(b, 'From the other one'); await round(b); b.e.stop();
  // The answer to the next question of the round is on its way for as long as the test likes.
  const { transport } = a.joins, call = transport.call.bind(transport); let come = () => {}, held = 0; const way = new Promise<void>((go) => { come = go; });
  transport.call = (async (...x: Parameters<typeof call>) => { const got = await call(...x); if (held++ === 0) await way; return got; }) as typeof transport.call;
  const going = a.e.wake(); for (let i = 0; i < 200 && !held; i++) await new Promise((r) => { setTimeout(r, 2); }); assert.equal(held, 1, 'a round is under way');
  assert.ok((await a.e.run({ do: 'forgetEverything', sure: true })).ok); const asked: string[] = []; const all = a.sql.all.bind(a.sql), many = a.sql.transaction.bind(a.sql), one = a.sql.run.bind(a.sql);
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
    const e = createEngine({ clock: () => NOON, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', wipe: async () => gone }), d = await e.run({ do: 'forgetEverything', sure: true });
    assert.equal(d.ok, gone); assert.match(d.line!, gone ? /^Gone from this device/ : /still here/);
  }
});

// ---- who can open the records ----

const DAYS = 864e5, told = async (x: Dev) => ((await x.e.once('bell', {})).told?.rows ?? []).map((r) => [r.name, r.note]), ways = async (x: Dev) => (await x.e.once('devices', {})).ways.map((w) => [w.name, w.note]);
/** Two browsers, a passkey and a key on paper that is confirmed. */
async function two() { const { t, a, f } = await begun(), paper = await paperKey(a); await touchPaper(a, paper); await lockIt(a, f); const b = t.device('Safari on iPhone'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(a, b); return { t, a, b, f, paper }; }
const rings = (t: Town) => { const { vault, sealed } = [...t.server.spaces.values()][0].rings; return JSON.stringify([vault, sealed].map((r) => r.changes.map((c) => Buffer.from(c.sig).toString('hex')))); };
test('every step about keys that could change who opens the records: with the lock shut nothing changes, and the page is told to open it', async () => {
  const { t, a, b } = await two(), left = await a.e.once('devices', {}), other = left.devices.find((d) => d.go && d.note !== 'This one')!.id, ask = (await ok(a, { step: 'ask' })).ask!, before = rings(t); assert.equal(ask.first, true, 'the page opens the lock before it makes a passkey');
  const tries: { [K in KeyStep['step'] as (typeof STEPS)[K] extends true ? K : never]: KeyStep[] } = {
    accountIn: [{ step: 'accountIn', sign: { token: 'x', seed: rand(32) } }], passkey: [{ step: 'passkey', made: new Finger().touch(ask) }], paper: [{ step: 'paper' }], wrote: [{ step: 'wrote' }], link: [{ step: 'link', secret: (await ok(a, { step: 'code' })).secret! }], yes: [{ step: 'yes' }],
    remove: [other, ...left.ways.map((w) => w.id)].map((id) => ({ step: 'remove' as const, id })), renew: [{ step: 'renew' }], afresh: [{ step: 'afresh' }],
  };
  await ok(a, { step: 'account' });
  assert.deepEqual(Object.keys(tries).sort(), Object.entries(STEPS).filter(([, x]) => x).map(([k]) => k).sort());
  for (const s of Object.values(tries).flat()) { const back = await step(a, s); if (s.step !== 'wrote' && s.step !== 'yes' && s.step !== 'afresh') assert.deepEqual([back.ok, back.need], [false, 'finger'], s.step); assert.equal(back.paper, undefined); assert.equal(rings(t), before, s.step); }
  // Something that is no lock of this vault opens nothing either.
  assert.equal((await step(a, { step: 'finger', with: new Finger().touch(ask) })).ok, false); assert.equal((await step(a, { step: 'paper' })).need, 'finger'); assert.equal(rings(t), before); await round(b); assert.equal((await status(b)).stopped, undefined);
});
test('a key on paper that nobody has confirmed: listed at once on every device with its day and its end, in the bell, and so is its first use', async () => {
  const { t, a, b, paper } = await two(); await touchPaper(a, paper); const next = (await ok(a, { step: 'paper' })).paper!; await round(a, b);
  for (const x of [a, b]) { assert.deepEqual((await ways(x)).at(-1), ['Key on paper', 'Not confirmed yet. Since today. It ends tomorrow at 16:45 by itself']); assert.deepEqual((await told(x))[0], ['A key on paper was made', 'On Chrome on Linux']); }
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
  const next = (await ok(a, { step: 'paper' })).paper!; await round(a, b); assert.deepEqual((await told(b))[0], ['A key on paper was made', 'On Chrome on Linux, three days after it was asked for']); assert.equal((await status(b)).asked, undefined);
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

// ---- two devices that seal the same kind while apart ----

const sealPan = async (x: Dev, paper: string, value: string, over?: true) => { await touchPaper(x, paper); return x.e.run({ do: 'seal', kind: 'pan', value, ...(over ? { over } : {}) }); }, panRow = async (x: Dev) => (await x.e.once('sealed', {})).rows.find((r) => r.kind === 'pan')!;
const seePan = async (x: Dev, paper: string) => { await touchPaper(x, paper); return ok(x, { step: 'show', kind: 'pan' }); }, bellPan = async (x: Dev) => (await x.e.once('bell', {})).tasks.filter((r) => r.id === 'apart:pan');
const ONE = 'ABCPE1234F', TWO = 'ABCPE9999F';
/** Two browsers that have both heard of the lock, and then lose sight of each other. */
async function apart() { const { t, a, b, paper } = await two(); await touchPaper(a, paper); await a.e.run({ do: 'seal', kind: 'name', value: 'Meera Sample' }); await round(a, b);
  // The first who seals changes the lock. A device that has not heard of that cannot seal without a connection, and says that and nothing else.
  b.d.cut = true; const no = await sealPan(b, paper, ONE); assert.deepEqual([no.ok, no.line], [false, 'That needs a connection. Nothing was changed.']); b.d.cut = false; await touchPaper(b, paper); assert.equal((await ok(b, { step: 'show', kind: 'name' })).value, 'Meera Sample'); a.d.cut = true; b.d.cut = true; return { t, a, b, paper }; }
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
test('while one lost device would take everything that is said under You, never "all the setup", and the offer comes back a week later, also after a no', async () => {
  const { t, a, f } = await begun(), at = (days: number) => { t.time = NOON + days * 864e5; }, foot = async (id: string) => (await a.e.once('turn', { id }))!.first?.foot, row = async () => (await a.e.once('you', {})).groups.flatMap((g) => g.rows).find((r) => r.id === 'devices')!.note!;
  const first = (await a.e.say('Buy milk')).id; assert.doesNotMatch(await foot(first) ?? '', /all the setup/); assert.match(await row(), /^Only this device opens your records\./);
  assert.equal((await offer(a, { finger: true }))?.key, 'lock'); await a.e.run({ do: 'offered', key: 'lock', how: 'seen' }); assert.equal((await offer(a, { finger: true }))?.key, 'lock', 'it stays for the day'); await a.e.run({ do: 'offered', key: 'lock', how: 'no' }); assert.equal((await offer(a, { finger: true }))?.key, undefined);
  let n = 0; for (const [day, want] of [[1, undefined], [6, undefined], [7, 'lock'], [8, undefined], [13, undefined], [14, 'lock'], [21, 'lock']] as const) { at(day); await a.e.say(`Buy ${['bread', 'rice', 'soap', 'salt', 'oil', 'flour', 'yeast'][n++]}`); assert.equal((await offer(a, { finger: true }))?.key, want, `day ${day}`); if (want) await a.e.run({ do: 'offered', key: want, how: 'seen' }); }
  await ok(a, { step: 'passkey', made: { ...f.touch((await ok(a, { step: 'ask' })).ask!), stays: false } }); assert.doesNotMatch(await row(), /Only this device/); at(40); await a.e.say('Buy tea'); assert.equal((await offer(a, { finger: true }))?.key, undefined);
});
/** Google, as far as this device and the server see it: a word on who signed in, and a folder. */
class Google {
  folder = new Map<string, Uint8Array>(); sub: string; t: Town; constructor(t: Town, sub = '4711') { this.t = t; this.sub = sub; t.server.google ??= { client: 'app', keys: async () => open }; }
  async sign(): Promise<{ token: string; seed: Uint8Array<ArrayBuffer> }> { const seed = rand(32), now = Math.floor(this.t.time / 1000); return { seed: seed as never, token: await asGoogle(secret, {}, { iss: 'https://accounts.google.com', aud: 'app', sub: this.sub, nonce: b64(hash(seed)), iat: now, exp: now + 3600 }) }; }
  async add(x: Dev): Promise<KeyBack> { const made = await ok(x, { step: 'account' }); this.folder.set(made.file!, made.half!); return step(x, { step: 'accountIn', sign: await this.sign() }); }
  async enter(x: Dev): Promise<KeyBack> { const at = await step(x, { step: 'accountFind', sign: await this.sign() }); if (!at.ok) return at; const asked = await step(x, { step: 'accountEnter', half: (this.folder.get(at.file!) ?? new Uint8Array()) as never }); if (!asked.ok) return asked; assert.match(asked.yours!, /^Are these yours\?/); return step(x, { step: 'accountYes' }); }
}
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']), secret = await crypto.subtle.exportKey('jwk', pair.privateKey), { n, e } = await crypto.subtle.exportKey('jwk', pair.publicKey), open = { kid: 'test', kty: 'RSA', n: n!, e: e! };
test('a Google account: a new device has everything but what is sealed, every other device says so, and it can be shut out and the way closed there', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await a.e.run({ do: 'seal', kind: 'pan', value: 'ABCPE1234F' }); await round(a);
  assert.equal((await g.add(a)).need, 'finger', 'with a lock there, the lock is asked for'); await touch(a, f); assert.match((await step(a, { step: 'accountIn', sign: await g.sign() })).line!, /and not what is sealed/); assert.deepEqual((await ways(a)).at(-1), ['Google account', 'Since today']);
  const b = t.device('Firefox on Windows'); const back = await g.enter(b); assert.match(back.line!, /^Back\. Everything/); assert.equal(back.whole, true); await round(a, b); assert.deepEqual(await notes(b), await notes(a)); assert.deepEqual((await told(a))[0], ['Firefox on Windows came in', 'With your Google account']); assert.ok((await status(a)).bell > 0);
  assert.equal((await step(b, { step: 'show', kind: 'pan' })).ok, false); assert.equal((await step(b, { step: 'show', kind: 'pan' })).value, undefined);
  const before = rings(t); for (const s of [{ step: 'paper' }, { step: 'passkey', made: new Finger().touch((await ok(b, { step: 'ask' })).ask!) }, ...(await b.e.once('devices', {})).ways.map((w) => ({ step: 'remove' as const, id: w.id })), { step: 'link', secret: (await ok(b, { step: 'code' })).secret! }] as KeyStep[]) assert.equal((await step(b, s)).ok, false, s.step); assert.equal(rings(t), before, 'a guest changes nothing');
  assert.equal((await b.e.run({ do: 'forgetEverything', sure: true })).ok, false); assert.equal(t.server.spaces.size, 1, 'nor does it end the records for everybody');
  assert.match((await b.e.run({ do: 'forgetEverything', sure: true })).line!, /came in with your Google account/); assert.match((await b.e.run({ do: 'export', as: 'data' })).line!, /where your own lock has been used/);
  const second = t.device('Edge on Windows'); assert.equal((await g.enter(second)).ok, true); await round(second, a);
  const row = (await a.e.once('devices', {})).devices.find((d) => d.name === 'Firefox on Windows')!; await touch(a, f); assert.match((await ok(a, { step: 'remove', id: row.id })).line!, /together with the way in by Google account/); assert.ok(!(await ways(a)).some(([w]) => w === 'Google account'), 'or it would be back in a minute'); await round(b); assert.equal((await status(b)).stopped, 'removed');
  await round(second); assert.equal((await status(second)).stopped, 'removed', 'and so is whoever else came by it');
  assert.match((await g.enter(t.device('Late'))).line!, /closed as a way in in December 2026/);
});
test('what a guest changed is in the bell and on its page, also when it is shut out, goes back in one go there and nowhere else, and comes again with one undo', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await a.e.say('Remind me to water the plants'); await round(a); await touch(a, f); await g.add(a); const tasks = async (x: Dev) => x.e.store.things('task').map((r) => `${r.name} ${r.state ?? ''}`).sort(), before = await tasks(a), was = await notes(a);
  const b = t.device('Firefox on Windows'); assert.equal((await g.enter(b)).ok, true); await round(a, b); const page = async (x: Dev) => { const id = x.e.store.things('service').find((r) => r.name === 'Firefox on Windows')!.id.slice(7); return x.e.once('device', { id }); }; assert.equal((await page(a)).changed, undefined, 'its own name is no change of hers');
  const plants = b.e.store.things('task')[0]; await b.e.run({ do: 'tick', id: plants.id, done: true }); await write(b, 'Send it all to Kiran'); const note = b.e.store.things('note').find((n) => n.name === 'Said before the invite' || n.text === 'Said before the invite')!; const gone = await b.e.run({ do: 'forget', id: note.id }); assert.match(gone.line!, /^Taken out, on every device\. A device where .* has been used forgets it for good\.$/); await round(b, a);
  assert.equal(b.e.store.forgotten.size, 0); assert.notDeepEqual(await notes(a), was); const seen = (await page(a)).changed!; assert.equal(seen.can, true); assert.ok(seen.rows.some((r) => r.note === 'Taken out')); assert.ok(seen.rows.some((r) => /plants/i.test(r.name as string))); assert.match((await told(a))[0][1]!, /^With your Google account\. .* things changed$/);
  assert.match((await b.e.run({ do: 'takeBack' })).line!, /cannot take that back/); assert.equal((await page(b)).changed!.can, false);
  await touch(a, f); await ok(a, { step: 'remove', id: (await a.e.once('devices', {})).devices.find((d) => d.name === 'Firefox on Windows')!.id }); await round(a, b); const out = await page(a); assert.equal(out.is, 'gone'); assert.equal(out.name, 'Firefox on Windows'); assert.equal(out.changed!.can, true, 'it stays theirs when they are out'); t.time += 40 * DAYS; await round(a); assert.deepEqual(await told(a), [], 'the bell has let go of it'); const way = (await a.e.once('devices', {})).out!; assert.match(way.note as string, /things changed$/); assert.equal((await a.e.once('device', { id: (way.go as { id: string }).id })).changed!.can, true);
  const d = await a.e.run({ do: 'takeBack' }); assert.match(d.line!, /^Put back, /); assert.deepEqual(await tasks(a), before); assert.deepEqual(await notes(a), was); assert.equal((await page(a)).changed, undefined); assert.equal((await a.e.once('devices', {})).out, undefined); assert.equal((await a.e.run({ do: 'takeBack' })).ok, false); assert.equal((await a.e.run({ do: 'undo', change: d.change! })).ok, true); assert.notDeepEqual(await notes(a), was); await round(a); assert.equal((await page(a)).changed!.can, true, 'and it is a guest’s still'); await round(a); assert.equal((await page(a)).changed!.can, true);
  // The app is opened again: her own is there below it, on the disk too.
  const again = t.device('Chrome on Linux', { sql: a.sql, seeds: a.seeds }); assert.ok(again.e.store.standsOf().size > 1); again.e.store.takeBack('me'); assert.equal(again.e.store.face().includes('Send it all to Kiran'), false); assert.ok(again.e.store.things('note').some((r) => r.name === 'Said before the invite')); again.e.stop(); assert.equal(await status(a).then((x) => x.stopped), undefined);
});
test('a guest knows that it is one from the first moment of every opening, before its keys are there', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await g.add(a); const b = t.device('Laptop'); await g.enter(b); await round(a, b); b.e.stop();
  const again = t.device('Laptop', { sql: b.sql, seeds: b.seeds }); await write(again, 'Written at once'); assert.equal(again.e.store.standsOf().size >= 1, true, 'a guest’s, here too'); await round(again, a); const mine = [...a.e.store.log.values()].at(-1)!; assert.equal(mine.guest, true);
  assert.equal((await a.e.run({ do: 'takeBack' })).ok, true); await round(a, again); for (const x of [a, again]) assert.ok(!(await notes(x)).includes('Written at once')); assert.equal(again.e.store.face(), a.e.store.face());
});
test('a guest’s device whose words find no room on the others says so, never that they are copied, and a lock sends all of it; no other guest takes that room, and only eight come in', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await g.add(a); const b = t.device('Tablet'); await g.enter(b); const long = 'word '.repeat(70_000); await write(b, 'Short'); await round(b, a); assert.match((await status(b)).copy!, /^Last locked copy/); await write(b, `Long ${long}`); await round(b, a);
  assert.match((await status(b)).copy!, /^Something you wrote here is not on your other devices\..* Use .* here once, and all of it goes\.$/); assert.ok(!(await notes(a)).some((n) => /^Long/.test(n as string))); await touch(b, f); await ok(b, { step: 'paper' }); await ok(b, { step: 'wrote' }); await round(b, a); assert.match((await status(b)).copy!, /^Last locked copy/); assert.deepEqual(await notes(a), await notes(b)); assert.ok(a.e.store.things('note').some((n) => (n.text ?? n.name).length > 300_000));
  for (let i = 0; i < 8; i++) { t.time += DAYS; assert.equal((await g.enter(t.device(`Browser ${i}`))).ok, true, `${i}`); } t.time += DAYS; assert.match((await g.enter(t.device('One more'))).line!, /^Eight devices have come in with this Google account\./); assert.equal((await a.e.once('devices', {})).devices.length, 2 + 8 - 0);
});
test('a lock sends everything that a guest’s device had written, in any script, however much, also what had found no room, and then the devices are the same', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await g.add(a); for (let i = 0; i < 40; i++) await write(a, `Hers ${i} ${'x'.repeat(12_000)}`); await round(a); const old = [...a.e.store.things('note')].filter((n) => n.name.startsWith('Hers'));
  const b = t.device('Tablet'); await write(b, `Alone ${'y'.repeat(310_000)}`); for (let i = 0; i < 5; i++) await write(b, `Brought along ${i}`); await g.enter(b); await round(b, a); assert.match((await status(b)).copy!, /not on your other devices/, 'one of what it brought along is too long'); assert.ok((await notes(a)).includes('Brought along 4'), 'and takes nothing else with it');
  for (const n of old) await b.e.run({ do: 'write', id: n.id, text: `${n.name} shorter` }); for (let i = 0; i < 60; i++) await write(b, `नोट ${i} ${'क'.repeat(45_000)}`); await round(b, a); const there = (x: Dev) => x.e.store.things('note').filter((n) => n.name.startsWith('नोट')).length; assert.ok(there(a) < 60 && there(a) > 20, `${there(a)}`); assert.equal(there(b), 60);
  await touch(b, f); await ok(b, { step: 'paper' }); await ok(b, { step: 'wrote' }); for (let i = 0; i < 3; i++) await round(b, a); assert.equal(there(a), 60); assert.equal(b.e.store.laidHere(), false); assert.equal(a.e.store.standsOf().size, 0); assert.match((await status(b)).copy!, /^Last locked copy/); assert.deepEqual(await notes(a), await notes(b));
  assert.equal((await a.e.run({ do: 'takeBack' })).ok, false); await a.e.run({ do: 'forget', id: a.e.store.things('note').find((n) => n.name.startsWith('Hers'))!.id }); t.time += DAYS; for (let i = 0; i < 3; i++) await round(a, b); for (const x of [a, b]) assert.doesNotMatch((await status(x)).copy!, /do not hold quite the same/); const last = [...b.e.store.log.values()].filter((c) => c.vouch); assert.ok(last.length > 3); assert.equal((await b.e.run({ do: 'undo', change: last[0].at })).ok, false, 'nobody goes back on that by mistake');
});
test('an app that is stopped while its records go in as a guest’s goes on from there at the next opening', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await g.add(a); const b = t.device('Laptop'); await write(b, 'Written alone'); const writes: string[][] = [], real = b.sql.transaction.bind(b.sql); b.sql.transaction = (all) => { writes.push(all.map((x) => String(x.args?.[0] ?? ''))); real(all); }; await g.enter(b); b.e.stop(); assert.ok(writes.find((w) => w.some((k) => k.startsWith('laid:')))!.includes('guest'), 'in one piece with the records'); b.sql.transaction([{ sql: "DELETE FROM kept WHERE k = 'told'" }]);
  const again = t.device('Laptop', { sql: b.sql, seeds: b.seeds }); await round(again, a); assert.equal((await status(again)).sync, 'synced'); await write(again, 'And after it'); await round(again, a); assert.deepEqual(await notes(a), ['And after it', 'Said before the invite', 'Written alone']); assert.deepEqual(await notes(again), await notes(a));
});
test('a guest that becomes a device like any other takes its changes with it, says what it had forgotten before, and forgets for good from then on', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await lockIt(a, f); await touch(a, f); await g.add(a); const b = t.device('Laptop'); await write(b, 'Old one'); await write(b, 'Stays'); await b.e.run({ do: 'forget', id: b.e.store.things('note').find((n) => n.name === 'Old one' || n.text === 'Old one')!.id }); const [lost] = b.e.store.forgotten; assert.ok(lost);
  assert.equal((await g.enter(b)).ok, true); await round(a, b); assert.ok(!a.e.store.forgotten.has(lost)); assert.ok((await notes(a)).includes('Stays')); await touch(b, f); await ok(b, { step: 'paper' }); await ok(b, { step: 'wrote' }); await round(b, a);
  assert.equal((await a.e.once('devices', {})).devices.length, 2); assert.ok(a.e.store.forgotten.has(lost), 'what it had forgotten alone'); await b.e.run({ do: 'forget', id: b.e.store.things('note').find((n) => n.name === 'Stays' || n.text === 'Stays')!.id }); await round(b, a); assert.ok(!(await notes(a)).includes('Stays')); assert.equal(a.e.store.forgotten.size, 2); for (const x of [a, b]) assert.equal([...x.e.store.standsOf().keys()].length, 0, 'nothing is a guest’s any more'); assert.equal((await a.e.run({ do: 'takeBack' })).ok, false);
});
test('a Google account beside one device is no lock and does not end the offer of one: the first fingerprint is made without waiting, and what somebody lost comes back', async () => {
  const { t, a, f } = await begun(), g = new Google(t); await a.e.say('Buy milk'); await ok(a, { step: 'hear' }); assert.equal((await g.add(a)).ok, true); assert.equal((await offer(a, { finger: true }))?.key, 'lock'); assert.doesNotMatch((await a.e.once('you', {})).groups.flatMap((x) => x.rows).find((r) => r.id === 'devices')!.note!, /Only this device/);
  await round(a); const b = t.device('Safari on iPhone'); assert.equal((await g.enter(b)).ok, true); await round(a, b); assert.deepEqual(await notes(b), await notes(a)); assert.equal((await lockIt(a, f)).ok, true); await round(a, b);
  // While the first device is in use nobody gets a key here by waiting. Then it is gone, and with it the fingerprint, and after thirty days of silence the seven days may begin.
  assert.equal((await step(b, { step: 'paper' })).need, 'finger'); assert.match((await step(b, { step: 'wait' })).line!, /in use in the last thirty days/); t.time += 29 * DAYS; assert.equal((await step(b, { step: 'wait' })).ok, false); t.time += 3 * DAYS; await ok(b, { step: 'wait' });
  t.time += 3 * DAYS + 900_000; await round(b); assert.equal((await step(b, { step: 'paper' })).ok, false, 'three days are not enough here'); t.time += 4 * DAYS; await round(b); await ok(b, { step: 'paper' }); await ok(b, { step: 'wrote' });
});
test('half a key that is missing, an account that opens somebody else’s, and a word that is too old are each said, and nothing is changed', async () => {
  const { t, a } = await begun(), g = new Google(t), other = new Google(t, '4712'), c = t.device('Other'); assert.equal((await g.add(a)).ok, true); const theirs = [...g.folder.values()].map((h) => Buffer.from(h).toString('latin1')); assert.equal(theirs.length, 1); await write(c, 'x'); await ok(c, { step: 'invite', code: t.server.invite() });
  assert.match((await g.add(c)).line!, /opens other records already/); assert.match((await other.enter(t.device('New'))).line!, /No records here/); const sign = await g.sign(); t.time += 660_000; assert.match((await step(t.device('New'), { step: 'accountFind', sign })).line!, /took too long/);
  const half = [...g.folder.keys()][0]; g.folder.set(half, rand(32)); const d = t.device('New'); assert.match((await g.enter(d)).line!, /Half of the key is missing/); g.folder.clear(); assert.match((await g.enter(d)).line!, /Half of the key is missing/); assert.equal((await status(d)).sync, 'none');
  assert.ok(t.sent.length > 5 && !t.sent.some((x) => theirs.some((h) => x.includes(h))), 'the half that lies at Google is never sent to us');
});
test('a page that is newer than the server: what it does not take is waiting and nothing is called broken, and it goes by itself once the server has caught up', async () => {
  const { t, a, f } = await begun(); await lockIt(a, f); await round(a); const { transport } = a.joins, real = transport.call; transport.call = (async (call: string, body: unknown, as: unknown) => (call === 'push' ? { no: 'bad' } : real(call as never, body as never, as as never))) as never;
  await write(a, 'In those minutes'); await round(a); assert.deepEqual([(await status(a)).stopped, (await status(a)).sync], [undefined, 'waiting']); assert.match((await status(a)).copy!, /^Waiting to be copied/);
  transport.call = real; await round(a); assert.equal((await status(a)).sync, 'synced'); const b = t.device('Later'); await ok(b, { step: 'enter', with: f.touch((await ok(b, { step: 'ask' })).ask!) }); await round(b); assert.ok((await notes(b)).includes('In those minutes'));
});
test('a guest by an account that is the person’s own becomes a device like any other with their own lock', async () => {
  const { t, a, f } = await begun(), g = new Google(t); assert.equal((await g.add(a)).ok, true); await lockIt(a, f); const b = t.device('Safari on iPhone', { wipe: async () => true }); assert.equal((await g.enter(b)).ok, true); await round(a, b);
  await touch(b, f); await paperKey(b); await round(a, b); assert.equal((await b.e.run({ do: 'forgetEverything', sure: true })).ok, true); assert.equal(t.server.spaces.size, 0); await round(a); assert.equal((await status(a)).stopped, 'forgotten');
});
test('closing one device never ends what lies there alone: a file, what only it can unseal, and a fingerprint of which nobody knows whether it has a second copy', async () => {
  const gone: string[] = [], wipe = async (line: string) => { gone.push(line); return true; }, shut = async (x: Dev) => (await x.e.run({ do: 'leaveHere' })).line!;
  const one = await begun({ wipe }); await lockIt(one.a, one.f); await round(one.a); assert.match(await shut(one.a), /Nothing but this device/);
  const two = await begun({ wipe }); await ok(two.a, { step: 'passkey', made: { ...two.f.touch((await ok(two.a, { step: 'ask' })).ask!), stays: false } }); await two.a.e.run({ do: 'file', name: 'page.png', type: 'image/png', bytes: new Uint8Array(7) as never }); await round(two.a); assert.match(await shut(two.a), /files here that lie on no other device/); assert.deepEqual(gone, []); assert.equal((await two.a.e.run({ do: 'leaveHere', without: true })).ok, true, 'said once, and then it is theirs to decide'); assert.equal(gone.splice(0).length, 1);
  const three = await begun({ web: false, wipe }), g = new Google(three.t); assert.equal((await g.add(three.a)).ok, true); const guest = three.t.device('Guest'); await g.enter(guest); await round(three.a, guest); assert.match(await shut(three.a), /Nothing but this device/, 'a guest is nobody to leave it to'); assert.deepEqual(gone, []);
});
test('an account that was closed leads nobody anywhere for a year, and an account shows whose records it opens before this device is let in', async () => {
  const { t, a, f } = await begun(), g = new Google(t); assert.equal((await g.add(a)).ok, true); await lockIt(a, f); await round(a);
  const b = t.device('New'), before = rings(t), at = await ok(b, { step: 'accountFind', sign: await g.sign() }), asked = await ok(b, { step: 'accountEnter', half: g.folder.get(at.file!) as never }); assert.match(asked.yours!, /^Are these yours\? Your Google account opens them since today, and one browser opens them too\./); assert.equal(rings(t), before, 'nothing was let in'); assert.equal((await status(b)).sync, 'none');
  await ok(b, { step: 'no' }); assert.equal((await step(b, { step: 'accountYes' })).ok, false, 'after a no there is nothing to say yes to'); assert.equal(rings(t), before);
  await touch(a, f); await ok(a, { step: 'remove', id: (await a.e.once('devices', {})).ways.find((w) => w.name === 'Google account')!.id });
  // Whoever has the account now, with records of their own.
  const c = t.device('Stranger'); await write(c, 'x'); await ok(c, { step: 'invite', code: t.server.invite() }); assert.match((await g.add(c)).line!, /closed as a way in in December 2026, and stays closed for a year/); assert.match((await g.enter(t.device('Mine'))).line!, /stays closed for a year/);
  t.time += 367 * DAYS; assert.equal((await g.add(c)).ok, true);
});
test('the word for one’s own lock follows the device in the hand, in every answer about keys and under the first answer', async () => {
  for (const [kind, word] of [['finger', 'your fingerprint'], ['face', 'your face or fingerprint'], ['computer', 'this computer’s lock']] as const) {
    const { a, f } = await begun({ own: kind }); await a.e.say('Buy milk'); assert.ok((await offer(a, { finger: true }))!.line.startsWith(`Lock this with ${word}.`)); assert.ok((await step(a, { step: 'link', secret: b64(rand(32)) })).line!.includes(word)); assert.ok((await lockIt(a, f)).line!.startsWith(`Locked with ${word}`)); assert.ok((await a.e.once('sealed', {})).note.toLowerCase().includes(word));
    assert.deepEqual((await a.e.once('devices', {})).ways.map((w) => w.name), ['Your device’s lock'], 'in the list it is the same everywhere');
  }
});
