// Who may open the vault, end to end, with real keys: starting, linking, passkey, paper, a lost phone, and what travels meanwhile.
import { CLOSED_PHONE } from '../src/closed-phone.ts';
import { DAY_LINK } from '../src/day-link.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Bytes, type PRF_INPUT, type PasskeyAnswer, type Passkeys, type Which, Sealed, add, b64, create, equal, hash, hex, holder, lockValue, memberEntry, newLinkSecret, openValue, ownerId, paperHolder, parseRecovery, paperName, prove, rand, signIn, unb64, utf8, TooNew } from '@vidura/crypto';
import { kemFile, sign } from '../../crypto/src/identity.ts';
import { opMsg } from '../../crypto/src/rules.ts';
import { type Change, type Thing, packChange } from '@vidura/core';
import { Account, Copied, Declined, Forgotten, KeyLost, LinkFailed, Refused, Removed, SaidNo, type Seeds, Shut, Unopenable } from '../src/account.ts';
import { decode, encode } from '../src/cbor.ts';
import { MemoryServer } from '../src/memory.ts';
import { tagOf } from '../src/merge.ts';
import { type Call, type In, CALLS, OPEN, READS, type Pass, Offline, Resting, SignedOut, TIMES } from '../src/protocol.ts';
import { Fault, Sync } from '../src/sync.ts';
import { Disk } from './disk.ts';

class Wallet implements Seeds {
  seeds: Partial<Record<Which, Bytes>> = {}; finger = true; asked = 0;
  async load(w: Which) { if (w === 'sealed') { this.asked++; if (!this.finger) throw new Declined(); } return this.seeds[w] ?? null; }
  async save(w: Which, s: Bytes) { if (w === 'sealed' && !this.finger) throw new Declined(); this.seeds[w] = s; }
  /** The phone's own lock: a finger or its code. */
  lock: 'yes' | 'no' | 'none' | undefined; proved = 0;
  async prove() { this.proved++; return this.lock ?? (this.finger ? 'yes' as const : 'no' as const); }
}
/** A browser: no fingerprint of its own to keep a key behind. */
class Bare extends Wallet { declare prove: never; async drop() { delete this.seeds.sealed; } }
/** A passkey that syncs between a person's devices, as Google's and Apple's do. */
class Passkey implements Passkeys {
  secret = rand(32); vault: Bytes | null = null; gives = true; seen: Bytes[] = [];
  #answer(input: typeof PRF_INPUT): PasskeyAnswer {
    const prf = { vault: hash(new Uint8Array([...this.secret, ...input.vault])), sealed: hash(new Uint8Array([...this.secret, ...input.sealed])) };
    this.seen.push(prf.vault, prf.sealed);
    return { credential: rand(16), host: 'app.example', vault: this.vault!, ...(this.gives ? { prf } : {}) };
  }
  async create(vault: Bytes, input: typeof PRF_INPUT) { this.vault = vault; return this.#answer(input); }
  async get(input: typeof PRF_INPUT) { return this.vault ? this.#answer(input) : null; }
}
class Town {
  time = 1_797_000_000_000; server = new MemoryServer(() => this.time); wire: { call: Call; bytes: Bytes }[] = []; dead: ((call: Call, after: boolean) => boolean) | null = null;
  transport = this.server.transport((call, bytes, after) => { if (!after) this.wire.push({ call, bytes }); if (this.dead?.(call, after)) throw new Offline('cut'); });
  async device(store = new Disk(), wallet = new Wallet()) {
    const account = await Account.open({ store, seeds: wallet, transport: this.transport, host: 'app.example', now: () => this.time, wait: async (ms) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); } });
    const { core, merge } = store.open(tagOf(account.dev), () => this.time), sync = new Sync({ store, merge, account, now: () => this.time });
    const sent = (c: Change) => sync.add([{ at: c.at, change: packChange(c) }], !!c.forget);
    return {
      account, sync, store, wallet, core, merge, forget: (id: string) => sent(core.forget(id, 'me')),
      put: (id: string, fields: Partial<Thing>) => sent(core.commit('me', [{ id, role: 'note', name: '', by: 'me', via: 'said', ...core.find(id), ...fields }])),
      say(text: string) { this.put(`said-${text}`, { text }); }, hears: () => [...core.things()].flatMap((t) => (t.text ? [t.text, ...core.versions(t.id, 'text').map((v) => v.v as string)] : [])).sort(),
    };
  }
  get space() { return [...this.server.spaces.values()][0]; }
  async link(from: Dev, to: Dev) {
    const secret = newLinkSecret(), [old, fresh] = await Promise.all([from.account.linkOther(secret), to.account.linkHere(secret)]);
    assert.equal(old.digits, fresh.digits); await Promise.all([old.letIn(), fresh.come()]);
  }
}
type Dev = Awaited<ReturnType<Town['device']>>;
/** A paper key that was made, seen and written down. */
const onPaper = async (d: Dev): Promise<string> => { const text = await d.account.newPaper(); await d.account.wroteDown(); return text; };
/** What a thief has, and what the device itself sends. */
const tokenOf = (d: Dev) => new TextDecoder().decode(d.store.slot('token')!), passOf = async (d: Dev): Promise<Pass> => { const h = await holder(d.wallet.seeds.vault!), token = tokenOf(d); return { token, prove: (c, b) => prove(h, token, c, b) }; };
/** One device, and nothing else that opens the vault. */
const started = async () => { const t = new Town(), phone = await t.device(); await phone.account.begin(t.server.invite()); return { t, phone }; };
/** The same with a paper key, without which no second device is let in. */
const ready = async () => { const { t, phone } = await started(), paper = await onPaper(phone); return { t, phone, paper }; };

test('an app that wakes while its vault is given a place asks once, and may ask again after a failure', async () => {
  const t = new Town(), phone = await t.device(), code = t.server.invite(), twice = () => Promise.allSettled([phone.account.begin(code), phone.account.begin(code)]), asked = () => t.wire.filter((x) => x.call === 'begin').length;
  t.dead = (c) => c === 'begin'; assert.deepEqual((await twice()).map((x) => x.status), ['rejected', 'rejected']); assert.equal(asked(), 1);
  t.dead = null; assert.deepEqual((await twice()).map((x) => x.status), ['fulfilled', 'fulfilled']); assert.equal(asked(), 2); assert.ok(phone.account.vault);
});
test('a vault starts with one device, offline, and is sent whole when there is a server', async () => {
  const t = new Town(), phone = await t.device();
  phone.say('Paid 600 for dinner'); await phone.sync.round(); assert.equal(t.wire.length, 0); assert.equal(phone.account.vault, null); assert.ok(phone.account.alone);
  const again = await t.device(phone.store, phone.wallet); again.say('Call Amma');                          // the app was closed in between
  await assert.rejects(again.account.begin('NOTACODE00'), (e) => e instanceof Refused && e.why === 'code');
  const code = t.server.invite(); t.dead = (c, after) => c === 'begin' && after;
  await assert.rejects(again.account.begin(code), Offline); t.dead = null; await again.account.begin(code);  // the answer was lost, and the code still works for her
  assert.equal(t.server.spaces.size, 1); await again.sync.round(); assert.equal(again.sync.waiting, 0); assert.equal(t.space.head, 1);
  const other = await t.device(); await assert.rejects(other.account.begin(code), /code/);
});

test('linking: same digits, same records, and work done on the new device before is kept', async () => {
  const { t, phone } = await ready(); phone.say('on the phone'); await phone.sync.round();
  const laptop = await t.device(); laptop.say('on the laptop'); await t.link(phone, laptop);
  for (let i = 0; i < 2; i++) { await laptop.sync.round(); await phone.sync.round(); }
  assert.deepEqual(laptop.hears(), ['on the laptop', 'on the phone']); assert.deepEqual(phone.hears(), laptop.hears()); assert.equal(phone.merge.face(), laptop.merge.face());
  assert.deepEqual(phone.account.holders.map((h) => h.kind), ['device', 'paper', 'device']); assert.equal(phone.account.holderOf(laptop.core.device), laptop.account.holders.find((h) => h.me)!.id);
  // Sealed values open on both, each behind its own fingerprint.
  const box = lockValue(await phone.account.sealed(), 'r', 'pan', new Sealed('ABCDE1234F'));
  assert.equal(openValue(await laptop.account.sealed(), 'r', 'pan', box).use((x) => x), 'ABCDE1234F');
  laptop.wallet.finger = false; await assert.rejects(laptop.account.sealed(), Shut);
  await assert.rejects(laptop.account.linkHere(newLinkSecret()), /already has a vault/);
});
test('a second device waits until something else could open the vault, or losing the first would lose both', async () => {
  const { t, phone } = await started(), laptop = await t.device(), lone = (e: unknown) => e instanceof Refused && e.why === 'lone';
  await assert.rejects(phone.account.linkOther(newLinkSecret()), lone);
  // A restored backup of the only device waits too, and goes on by itself once there is a paper key.
  phone.say('one'); await phone.sync.round(); const wallet = new Wallet(); wallet.seeds = { ...phone.wallet.seeds }; const copy = await t.device(phone.store.copy(), wallet);
  phone.say('two'); await phone.sync.round(); copy.say('three'); await assert.rejects(copy.sync.round(), lone); assert.equal(copy.sync.fault, null);
  const paper = await onPaper(copy); await assert.rejects(copy.sync.round(), Copied, 'one device more, so somebody has to open the lock'); await copy.account.renew(true); await copy.sync.round(); await phone.sync.round(); assert.deepEqual(copy.hears(), ['one', 'three', 'two']); assert.deepEqual(phone.hears(), copy.hears());
  // The copy made the lock for sealed values, so here the paper key opens it.
  await phone.account.unlock(paper); await t.link(phone, laptop);
});
test('linking: someone who photographed the code and answers first shows different digits, and one who changes keys is refused', async () => {
  const { t, phone } = await ready(), laptop = await t.device(), thief = await t.device(), secret = newLinkSecret();
  const old = phone.account.linkOther(secret), bad = await thief.account.linkHere(secret); const { digits } = await old;
  assert.equal(digits, bad.digits);                                                                          // the phone is talking to the thief
  await assert.rejects(laptop.account.linkHere(secret), LinkFailed);                                          // and the laptop on the table says so
  const { sealNote, mailboxName, commitment } = await import('@vidura/crypto'), s2 = newLinkSecret(), started2 = phone.account.linkOther(s2);
  const put = async (slot: string, body: Bytes) => { while ('no' in (await t.transport.call('linkPut', { name: mailboxName(s2), slot, body: sealNote(s2, slot as 'new1', body) }))) await new Promise((d) => { setImmediate(d); }); };
  await put('new1', commitment(s2, utf8('one'))); await put('new2', utf8('two')); await assert.rejects(started2, /changed its mind/);
});

test('linking: the new device joins the two rings it was shown, and no others', async () => {
  const { t, phone } = await ready(), other = await ready(), laptop = await t.device(), secret = newLinkSecret(), { rings } = t.space;
  const [old, fresh] = await Promise.all([phone.account.linkOther(secret), laptop.account.linkHere(secret)]); await old.letIn();
  const real = rings.sealed; rings.sealed = other.t.space.rings.sealed; await assert.rejects(fresh.come(), /another vault/); assert.equal(laptop.account.vault, null);
  rings.sealed = real; const theirs = other.t.space.rings, mine = [rings.vault.changes, rings.sealed.changes]; [rings.vault.changes, rings.sealed.changes] = [theirs.vault.changes, theirs.sealed.changes];
  await assert.rejects(fresh.come(), (e) => e instanceof LinkFailed && /another vault/.test(e.message), 'a whole vault that is not the one on the other screen'); assert.equal(laptop.account.vault, null); [rings.vault.changes, rings.sealed.changes] = mine;
  await fresh.come(); assert.ok(await laptop.account.sealed());
});
test('a passkey opens the vault on a new device; one without a secret is not added; cancelling harms nothing', async () => {
  const { t, phone } = await started(), key = new Passkey(); phone.say('hello'); await phone.sync.round();
  key.gives = false; assert.equal(await phone.account.addPasskey(key), false); assert.equal(phone.account.holders.length, 1);
  key.gives = true; const made = await phone.account.addPasskey(key); assert.ok(made); assert.equal(made.host, 'app.example'); assert.equal(phone.account.alone, false);
  const laptop = await t.device(); assert.equal(await laptop.account.enterWithPasskey(new Passkey()), null);
  key.gives = false; assert.equal(await laptop.account.enterWithPasskey(key), false); key.gives = true;
  assert.equal(await laptop.account.enterWithPasskey(key), true); await laptop.sync.round(); assert.deepEqual(laptop.hears(), ['hello']);
  await phone.sync.round(); assert.deepEqual(phone.account.holders.map((h) => h.kind), ['device', 'passkey', 'device']);
  assert.ok(await laptop.account.sealed());
});

test('4 a lost phone: the paper key brings a new one in, the old is taken out, and it opens nothing newer', async () => {
  const { t, phone } = await started(); phone.say('before'); const paper = await onPaper(phone); await phone.sync.round();
  const fresh = await t.device(); assert.equal(await fresh.account.enterWithPaper(paper.replace(/.$/, (c) => (c === '0' ? '2' : '0'))), false);
  assert.equal(await fresh.account.enterWithPaper(paper.toLowerCase()), true); await fresh.sync.round(); assert.deepEqual(fresh.hears(), ['before']);
  const lost = fresh.account.holders[0].id, stolen = phone.account.lock; await phone.sync.round();
  const signedIn = () => [...t.space.sessions.values()].some((s) => s.member === lost); assert.equal(signedIn(), true); assert.equal(await fresh.account.remove([lost]), true); assert.equal(signedIn(), false, 'nor is it kept when it last signed in'); fresh.say('after'); await fresh.sync.round();
  await assert.rejects(phone.sync.round(), Removed);
  // The thief has every key the phone had, and everything the server holds.
  const row = t.space.log.at(-1)!; assert.throws(() => stolen.open({ at: 'box', dev: row.dev, n: row.n }, row.box));
  assert.equal(t.space.rings.sealed.ring!.members.has(lost), false, 'and the sealed values changed keys too');
  const second = await t.device(); assert.equal(await second.account.enterWithPaper(paper), true, 'the paper still works'); await second.sync.round(); assert.deepEqual(second.hears(), ['after', 'before']);
  const next = await onPaper(fresh); assert.equal(await (await t.device()).account.enterWithPaper(paper), false, 'until a new one replaces it'); assert.ok(await (await t.device()).account.enterWithPaper(next));
});
test('taking a phone out works with the code of the phone in place of the finger, and says what is left to do', async () => {
  const { t, phone } = await ready(), laptop = await t.device(); await t.link(phone, laptop); const id = phone.account.holders.find((h) => h.me)!.id;
  // The finger does not fit, and the phone's code does: that opens the gate, and not what is sealed.
  laptop.wallet.finger = false; laptop.wallet.lock = 'yes'; assert.equal(await laptop.account.remove([id]), false); await assert.rejects(phone.sync.round(), Removed);
  laptop.wallet.finger = true; assert.equal(await laptop.account.remove([id]), true); assert.equal(t.space.rings.sealed.ring!.members.has(id), false);
});

test('two devices change the ring at once: both changes stand', async () => {
  const { t, phone } = await ready(), laptop = await t.device(); await t.link(phone, laptop); await phone.sync.round(); await laptop.sync.round();
  const key = new Passkey(); await Promise.all([onPaper(phone), laptop.account.addPasskey(key)]); await phone.sync.round(); await laptop.sync.round();
  assert.deepEqual(phone.account.holders.map((h) => h.kind).sort(), ['device', 'device', 'paper', 'passkey'], 'and the new paper key replaced the old one'); assert.equal(phone.account.holders.length, laptop.account.holders.length);
  // A lost answer to a ring change is found out, not repeated.
  const lost = laptop.account.holders.find((h) => h.kind === 'paper')!.id; t.dead = (c, after) => c === 'ringAdd' && after;
  await assert.rejects(laptop.account.remove([lost]), Offline); t.dead = null; assert.equal(await laptop.account.remove([lost]), true);
  assert.equal(t.space.rings.vault.changes.filter((c) => new TextDecoder().decode(c.body).includes('"kind":"remove"')).length, 2, 'one for each paper key');
});

test('13 a device that has seen a later ring refuses an older or another one', async () => {
  const { t, phone } = await ready(); const { vault } = t.space.rings;
  const laptop = await t.device(); await t.link(phone, laptop); await phone.sync.round();
  const other = await started(); await onPaper(other.phone); await onPaper(other.phone);
  const real = { ...vault, changes: [...vault.changes] }; vault.changes.splice(0, vault.changes.length, ...other.t.space.rings.vault.changes);
  vault.ring = { ...vault.ring!, n: 9 };
  await assert.rejects(phone.sync.round(), (e) => e instanceof Fault && e.what === 'ring'); assert.equal(phone.sync.fault, 'ring');
  Object.assign(vault, real); phone.sync.retry(); await phone.sync.round();
});
test('a ring that a newer Vidura has changed asks for an update, is not called false, and nothing stays stopped after it', async () => {
  const { t, phone, paper } = await ready(), { vault } = t.space.rings, real = [...vault.changes], { lock } = phone.account, me = phone.account.holders.find((h) => h.me)!.id, h = await holder(phone.wallet.seeds.vault!);
  const body = utf8(JSON.stringify({ v: 2, n: lock.ring.n + 1, ring: lock.ring.ring, prev: b64(lock.ring.head), by: me, kind: 'later' })); vault.changes.push({ body, sig: sign(h, opMsg(body)) }); const kept = vault.ring!; vault.ring = { ...kept, n: kept.n + 1 };
  await assert.rejects(phone.sync.round(), TooNew); assert.equal(phone.sync.fault, null); await assert.rejects((await t.device()).account.enterWithPaper(paper), TooNew); vault.ring = kept; vault.changes.splice(0, vault.changes.length, ...real); phone.say('after the update'); await phone.sync.round(); assert.equal(phone.sync.waiting, 0);
});
test('6 a new device is not taken in by a vault the server made up', async () => {
  const { phone } = await started(), paper = await onPaper(phone), t = new Town(), fake = await t.device(); await fake.account.begin(t.server.invite()); await onPaper(fake);
  // The server points this paper key at a vault whose key it knows.
  const { paperNote } = await import('@vidura/crypto'), secret = parseRecovery(paper)!; t.server.papers.set(b64(paperName(secret)), paperNote(secret, fake.account.vault!));
  await assert.rejects((await t.device()).account.enterWithPaper(paper), (e) => e instanceof Refused && e.why === 'unknown');
});

test('a restored backup becomes a device of its own', async () => {
  const { t, phone } = await ready(); phone.say('one'); await phone.sync.round();
  const wallet = new Wallet(); wallet.seeds = { ...phone.wallet.seeds }; const copy = await t.device(phone.store.copy(), wallet);
  phone.say('two'); await phone.sync.round(); copy.say('three');
  await assert.rejects(copy.sync.round(), Copied); assert.equal(copy.sync.fault, null); wallet.finger = false; await assert.rejects(copy.account.renew(true), Shut); assert.equal(phone.account.holders.length, 2); wallet.finger = true;
  await copy.account.renew(true); await copy.sync.round(); await phone.sync.round();
  assert.deepEqual(phone.hears(), ['one', 'three', 'two']); assert.deepEqual(copy.hears(), phone.hears()); assert.equal(phone.account.holders.length, 3); assert.equal(new Set([phone.core.device, copy.core.device]).size, 2);
  const reopened = await t.device(copy.store, wallet); reopened.say('four'); await reopened.sync.round(); await phone.sync.round(); assert.ok(phone.hears().includes('four'));
});
test('forget everything: the server keeps nothing, and the other devices are told', async () => {
  const { t, phone } = await started(), laptop = await t.device(); await onPaper(phone); await t.link(phone, laptop); laptop.say('x'); await laptop.sync.round();
  await phone.account.erase(); assert.equal(t.server.spaces.size, 0); assert.equal(t.server.papers.size, 0);
  await assert.rejects(laptop.sync.round(), Forgotten);
});
test('a stolen token alone reads locked boxes and does nothing else, however young it is', async () => {
  const { t, phone } = await ready(), laptop = await t.device(); await t.link(phone, laptop); phone.say('kept'); await phone.sync.round(); const file = rand(16); await phone.sync.sendFile(file, utf8('a page'));
  const token = tokenOf(phone), { call } = t.transport, stranger = await create(await holder()), junk = rand(60); junk[0] = 1; junk[1] = 1; new DataView(junk.buffer).setUint32(2, 1);
  const before = encode([t.space.log.map((r) => r.seq), t.space.rings.vault.changes.length, t.space.rings.sealed.changes.length, t.space.files.size, [...t.space.papers.values()]]);
  const tries: { [K in Call]?: In<K> } = {
    push: { items: [{ n: 1, box: junk }] }, foldStart: { upto: 1, parts: 1 }, foldPart: { snap: 1, i: 0, box: junk }, foldEnd: { snap: 1 }, ringAdd: { vault: [], sealed: [stranger.op] }, linkOpen: { name: rand(16) }, ...(DAY_LINK ? { linkDrop: { name: rand(16) } } : {}),
    paperPut: { id: 'x', name: rand(16), note: rand(72) }, filePut: { file: rand(16), i: 0, parts: 1, box: junk }, fileDrop: { files: [file] }, tickets: { kind: 'read' }, endpoint: { url: null }, remind: { set: [], drop: [1] }, silence: { dev: 0 }, ...(CLOSED_PHONE ? { leave: { dev: 0 } } : {}), opens: { code: '' }, shelf: {}, erase: { sure: true },
  };
  for (const [name, body] of Object.entries(tries)) {
    assert.deepEqual(await call(name as Call, body as never, token), { no: 'proof' }, name);
    // Nor with a signature by someone else, or by the right one over another call.
    const other = await holder(), mine = await passOf(phone); assert.deepEqual(await call(name as Call, body as never, { token, prove: (c, b) => prove(other, token, c, b) }), { no: 'proof' }, name);
    assert.deepEqual(await call(name as Call, body as never, { token, prove: (_, b) => mine.prove('pull', b) }), { no: 'proof' }, name);
  }
  assert.deepEqual([...Object.keys(tries), ...READS].sort(), CALLS.filter((c) => !OPEN.has(c)).sort(), 'every call that needs a session is in this test');
  assert.deepEqual(encode([t.space.log.map((r) => r.seq), t.space.rings.vault.changes.length, t.space.rings.sealed.changes.length, t.space.files.size, [...t.space.papers.values()]]), before);
  assert.ok('rows' in (await call('pull', { after: 0, max: 0 }, token)), 'reading what is locked is all it can do');
});
test('a device taken out is out in the same step: its token, its open line, and the way back in', async () => {
  const { t, phone } = await ready(), laptop = await t.device(); await t.link(phone, laptop); await laptop.sync.round(); await phone.sync.round();
  const heard: number[] = [], token = new TextDecoder().decode(laptop.store.slot('token')!); let ended = 0;
  const hush = laptop.account.listen((head) => heard.push(head)); t.transport.listen!(token, () => {}, () => { ended++; });
  await new Promise((r) => { setImmediate(r); }); heard.length = 0;                    // the first word on a line says where things stand
  phone.say('while both are in'); await phone.sync.round(); assert.equal(heard.length, 1); assert.equal(t.space.lines.size, 2);
  await phone.account.remove([phone.account.holders.find((h) => h.kind === 'device' && !h.me)!.id]); assert.equal(ended, 1); assert.equal(t.space.lines.size, 0);
  await assert.rejects(t.transport.call('pull', { after: 0, max: 1 }, token), SignedOut); t.transport.listen!(token, () => assert.fail(), () => { ended++; });
  phone.say('after'); await phone.sync.round(); assert.equal(ended, 2);
  // No news reaches it. Once, when its line is refused a second time, it is told to look for itself (0), and that look says it is out.
  for (let i = 0; i < 100 && heard.length < 2; i++) await new Promise((r) => { setTimeout(r, 5); }); assert.deepEqual(heard.slice(1), [0]); await new Promise((r) => { setTimeout(r, 50); }); assert.equal(heard.length, 2, 'and not again and again'); await assert.rejects(laptop.sync.round(), Removed); hush();
});
test('a challenge is good once, for two minutes, and only at the vault that gave it; a session changes the ring for its own holder only', async () => {
  const { t, phone } = await ready(), other = await t.device(); await other.account.begin(t.server.invite()); const call = t.transport.call, host = 'app.example';
  const h = await holder(phone.wallet.seeds.vault!), mine = phone.account.vault!, theirs = other.account.vault!, give = async (vault: Bytes) => ((await call('challenge', { vault })) as { challenge: Bytes }).challenge;
  const enter = (vault: Bytes, challenge: Bytes, signedFor = vault) => call('session', { vault, key: h.signPub, challenge, sig: signIn(h, host, signedFor, challenge) });
  const c = await give(mine); assert.ok('token' in (await enter(mine, c))); assert.deepEqual(await enter(mine, c), { no: 'proof' }, 'twice');
  assert.deepEqual(await enter(mine, await give(theirs)), { no: 'proof' }, 'given by another vault'); assert.deepEqual(await enter(mine, await give(mine), theirs), { no: 'proof' }, 'signed for another vault');
  assert.deepEqual(await enter(theirs, await give(theirs)), { no: 'unknown' }, 'not in that ring'); assert.deepEqual(await enter(mine, rand(32)), { no: 'proof' }, 'made up');
  const late = await give(mine); t.time += TIMES.challenge + 1; assert.deepEqual(await enter(mine, late), { no: 'proof' }, 'too late');
  assert.deepEqual(await call('challenge', { vault: rand(32) }), { no: 'unknown' }, 'no vault of ours, so nothing is opened');
  // A second device brings a ring change signed by the phone. Its own session may not hand that in.
  const laptop = await t.device(); await t.link(phone, laptop); await laptop.sync.round(); await phone.sync.round(); const { lock } = phone.account, me = phone.account.holders.find((x) => x.me)!.id;
  const change = await add(lock.ring, h, me, lock.key, memberEntry(lock.ring.ring, await holder(), 'passkey'), { at: t.time });
  assert.deepEqual(await call('ringAdd', { vault: [change], sealed: [] }, await passOf(laptop)), { no: 'bad' }); assert.deepEqual(await call('ringAdd', { vault: [change], sealed: [] }, await passOf(phone)), {});
});
test('files: sent in parts, opened whole, gone when dropped, even if the network was away', async () => {
  const { t, phone } = await ready(), laptop = await t.device(); await t.link(phone, laptop); const id = rand(16), body = new Uint8Array(2_500_000).map((_, i) => i * 7);
  t.dead = (c) => c === 'filePut' && t.wire.filter((x) => x.call === 'filePut').length === 2; await assert.rejects(phone.sync.sendFile(id, body), Offline); t.dead = null;
  assert.equal(await laptop.sync.getFile(id), null, 'half a file is no file'); await phone.sync.sendFile(id, body); assert.ok(equal((await laptop.sync.getFile(id))!, body));
  const f = [...t.space.files.values()][0], one = f.boxes.get(0)!; f.boxes.set(0, f.boxes.get(1)!); await assert.rejects(laptop.sync.getFile(id), Fault); f.boxes.set(0, one);
  // What is to go is remembered by the app, with the change that forgets it: files.test.ts of the engine, "also when the app is closed in that moment".
  t.dead = () => true; const drop = () => phone.account.call('fileDrop', { files: [id] }); await assert.rejects(drop(), Offline); t.dead = null; await drop(); assert.equal(t.space.files.size, 0);
});

test('a key on paper opens a new device, whatever notes others leave at the door', async () => {
  const { t, phone, paper } = await ready(), web = await t.device(new Disk(), new Bare()); await web.account.enterWithPaper(paper); await web.sync.round(); const good = phone.account.holders.find((h) => h.kind === 'paper')!.id, put = (as: Pass, id: string) => t.transport.call('paperPut', { id, name: rand(16), note: rand(72) }, as);
  await phone.account.refresh(); const maybe = await phone.account.newPaper(), h = await paperHolder(parseRecovery(maybe)!, 'vault'), { challenge } = await t.transport.call('challenge', { vault: phone.account.vault! }) as { challenge: Bytes };
  const { token } = await t.transport.call('session', { vault: phone.account.vault!, key: h.signPub, challenge, sig: signIn(h, 'app.example', phone.account.vault!, challenge) }) as { token: string }, as: Pass = { token, prove: (c, b) => prove(h, token, c, b) };
  for (const by of [await passOf(web), as]) { assert.deepEqual(await put(by, good), { no: 'taken' }); assert.deepEqual(await put(by, `x${by.token.slice(-6)}`), {}); }
  for (const key of [paper, maybe]) assert.equal(await (await t.device()).account.enterWithPaper(key), true); });
test('10 no request ever carries a seed, a PRF value, a paper key, a sealed value or plain text', async () => {
  const { t, phone } = await started(), key = new Passkey(), secret = 'ABCDE1234F', words = 'lunch with Asha at the usual place',
  // Each with a space in it, or longer than chance: random keys go along as letters, and once in some ten thousand runs five of them spelled "Meera" (27 December).
    text = [secret, words, 'said-lunch with', 'Meera at home'];
  phone.say(words); phone.put('r', { name: 'Meera at home' });
  phone.put('facts', { pan: b64(lockValue(await phone.account.sealed(), 'facts', 'pan', new Sealed(secret))) } as Partial<Thing>); await phone.sync.round();
  const paper = await onPaper(phone); await phone.account.addPasskey(key); const laptop = await t.device(), link = newLinkSecret();
  const [a, b] = await Promise.all([phone.account.linkOther(link), laptop.account.linkHere(link)]); await Promise.all([a.letIn(), b.come()]);
  const third = await t.device(); await third.account.enterWithPasskey(key); const fourth = await t.device(); await fourth.account.enterWithPaper(paper);
  for (const d of [laptop, third, fourth]) { d.say(`${words} again`); await d.sync.round(); }
  await laptop.account.remove([phone.account.holders[0].id]); await laptop.sync.sendFile(rand(16), utf8(words)); laptop.forget('r'); await laptop.sync.round(); await laptop.sync.fold(); await laptop.sync.round();
  const { pan } = laptop.core.thing('facts') as unknown as { pan: string }; assert.equal(openValue(await laptop.account.sealed(), 'facts', 'pan', unb64(pan)).use((x) => x), secret);
  const secrets: Bytes[] = [...key.seen, key.secret, parseRecovery(paper)!, link, ...[phone, laptop, third, fourth].flatMap((d) => [d.wallet.seeds.vault!, d.wallet.seeds.sealed!, d.account.lock.key])];
  const calls = new Set(t.wire.map((w) => w.call)); for (const c of ['begin', 'session', 'push', 'pull', 'ringAdd', 'linkPut', 'paperPut', 'find', 'filePut', 'foldPart'] as const) assert.ok(calls.has(c), `${c} was never sent, so this proves nothing about it`);
  const finds = (hay: Bytes, needle: Bytes) => Buffer.from(hay).includes(Buffer.from(needle));
  for (const { call, bytes } of t.wire) {
    for (const s of secrets) for (const form of [s.slice(0, 16), s.slice(-16), utf8(b64(s)), utf8(hex(s))]) assert.ok(!finds(bytes, form), `a secret in ${call}`);
    for (const s of [...text, paper, paper.replaceAll('-', '')]) assert.ok(!finds(bytes, utf8(s)), `"${s}" in ${call}`);
    // Ring changes are JSON inside, so look there too: nothing but public keys, wraps and hashes under known names.
    if (call === 'ringAdd') { const c = decode(bytes) as In<'ringAdd'>; for (const x of [...c.vault, ...c.sealed]) for (const s of secrets) assert.ok(!new TextDecoder().decode(x.body).includes(b64(s))); }
  }
  assert.ok(finds(encode({ x: utf8(words) }), utf8(words)), 'the search itself works');
});

// ---- a browser, which cannot keep a key behind a fingerprint ----

const sealedRing = (t: Town) => t.space.rings.sealed.ring!, kinds = (t: Town) => [...sealedRing(t).members.values()].map((m) => m.kind).sort();
const touch = async (d: Dev, key: Passkey) => d.account.unlock((await key.get({ vault: utf8('vidura/1/unlock'), sealed: utf8('vidura/1/sealed') } as typeof PRF_INPUT))!);
const pan = new Sealed('ABCDE1234F'), shut = (d: Dev) => d.account.conceal('r', 'pan', pan), opened = async (d: Dev, box: Bytes) => (await d.account.reveal('r', 'pan', box)).use((v) => v);
test('a browser never keeps a key that opens something sealed: the first who seals takes it out, and changes the key', async () => {
  const t = new Town(), key = new Passkey(), web = await t.device(new Disk(), new Bare()); await web.account.begin(t.server.invite());
  await assert.rejects(web.account.sealed(true), Shut);                                                       // nothing here could guard it
  assert.ok(await web.account.addPasskey(key)); assert.deepEqual(kinds(t), ['device', 'passkey']);
  const early = web.wallet.seeds.sealed!; await assert.rejects(web.account.sealed(true), Shut);
  assert.equal(await touch(web, new Passkey()).catch(() => false), false); assert.equal(await touch(web, key), true);
  const box = await shut(web); assert.deepEqual(kinds(t), ['passkey']); assert.equal(web.wallet.seeds.sealed, undefined);
  // Whoever copied the browser's key before then opens nothing with it.
  const { Lock } = await import('@vidura/crypto'), me = web.account.holders.find((h) => h.me)!.id; await assert.rejects(Lock.open(sealedRing(t), me, await holder(early)));
  assert.equal(sealedRing(t).epoch, 2);
  web.account.shut(); await assert.rejects(web.account.sealed(), Shut); await touch(web, key); assert.equal(await opened(web, box), 'ABCDE1234F');
});
test('a phone that comes into a browser\'s vault seals nothing that the browser could open', async () => {
  const t = new Town(), web = await t.device(new Disk(), new Bare()), phone = await t.device(); await web.account.begin(t.server.invite());
  const paper = await onPaper(web), early = web.wallet.seeds.sealed!; assert.ok(early); await assert.equal(await web.account.unlock(paper), true); await t.link(web, phone); web.account.shut(); assert.deepEqual(kinds(t), ['device', 'device', 'paper']);
  const old = web.account.holders.find((h) => h.me)!.id, box = await shut(phone); assert.deepEqual(kinds(t), ['device', 'paper']); assert.equal(sealedRing(t).members.has(old), false);
  assert.equal(await web.account.unlock('0000-0000'), false); assert.equal(await web.account.unlock(paper), true);
  assert.equal(await opened(web, box), 'ABCDE1234F'); assert.equal(web.wallet.seeds.sealed, undefined, 'and the browser has let its key go');
});
test('a browser that comes in later gets no key to the sealed values, by any way in', async () => {
  const { t, phone, paper } = await ready(), key = new Passkey(); await phone.account.addPasskey(key); const inside = kinds(t);
  const linked = await t.device(new Disk(), new Bare()), typed = await t.device(new Disk(), new Bare()), touched = await t.device(new Disk(), new Bare());
  await t.link(phone, linked); await typed.account.enterWithPaper(paper); await touched.account.enterWithPasskey(key);
  assert.deepEqual(kinds(t), inside); const box = await shut(phone);
  for (const web of [linked, typed, touched]) { await web.sync.round(); assert.equal(web.wallet.seeds.sealed, undefined); await assert.rejects(web.account.sealed(), Shut); await touch(web, key); assert.equal(await opened(web, box), 'ABCDE1234F'); }
  // With a passkey touched, a browser can take a lost phone out of both rings.
  const lost = phone.account.holders.find((h) => h.me)!.id; await touch(touched, key); assert.equal(await touched.account.remove([lost]), true); assert.equal(sealedRing(t).members.has(lost), false);
});
test('a browser whose passkey and paper are both gone makes a new paper key for the records after three days, and the old one works until the new one is confirmed', async () => {
  const t = new Town(), web = await t.device(new Disk(), new Bare()); await web.account.begin(t.server.invite());
  const first = await onPaper(web); await web.account.unlock(first); await web.account.sealed(true); web.account.shut();
  await assert.rejects(web.account.newPaper(), Shut); await web.account.askPaper(); await assert.rejects(web.account.newPaper(), Shut); t.time += 3 * 86_400_000 + 900_000;
  const next = await web.account.newPaper(); assert.equal(await (await t.device()).account.enterWithPaper(first), true); await web.account.wroteDown(); web.say('hello'); await web.sync.round();
  const other = await t.device(); assert.equal(await other.account.enterWithPaper(first), false); assert.equal(await other.account.enterWithPaper(next), true); await other.sync.round(); assert.deepEqual(other.hears(), ['hello']);
  await assert.rejects(other.account.sealed(), Shut);
});
test('a device whose own key has gone says so, and does not begin a new vault over the old one', async () => {
  const { t, phone } = await ready(); phone.say('hello'); await phone.sync.round(); const before = [...phone.store.slot('ring.vault')!];
  await assert.rejects(t.device(phone.store, new Wallet()), KeyLost); assert.deepEqual([...phone.store.slot('ring.vault')!], before);
});

test('a device that was taken out, or lost its own key, comes in once more with a lock of the same records and with no other; its unsent work goes along, and one that is in gets no second place', async () => {
  const { t, phone } = await ready(), key = new Passkey(), web = await t.device(); await phone.account.addPasskey(key); await web.account.enterWithPasskey(key); await web.sync.round(); const n = phone.account.holders.length + 1;
  assert.equal(await web.account.comeBack(key), true); await phone.account.refresh(); assert.equal(phone.account.holders.length, n, 'it was in, so nothing is added');
  const id = web.account.holders.find((h) => h.me)!.id; await phone.account.remove([id]); web.say('written outside'); await assert.rejects(web.sync.round(), Removed);
  const other = new Passkey(); other.vault = key.vault; await assert.rejects(web.account.comeBack(other), Refused); const stranger = await t.device(), another = new Passkey(); await stranger.account.begin(t.server.invite()); await stranger.account.addPasskey(another); await assert.rejects(web.account.comeBack(another), Refused, 'a good lock of somebody else’s records'); assert.deepEqual([...web.account.vault!], [...phone.account.vault!]); key.gives = false; assert.equal(await web.account.comeBack(key), false); key.gives = true;
  await assert.rejects(web.sync.round(), Removed); assert.equal(await web.account.comeBack(key), true); await web.sync.round(); await phone.sync.round(); assert.ok(phone.hears().includes('written outside')); assert.notEqual(web.account.holders.find((h) => h.me)!.id, id);
  // Its own key is gone: nothing here is changed by a lock that does not fit.
  const kept = [...web.store.slot('ring.vault')!], open = (p: Passkeys) => Account.open({ store: web.store, seeds: new Wallet(), transport: t.transport, host: 'app.example', now: () => t.time }, p); await assert.rejects(open(other), Refused); assert.deepEqual([...web.store.slot('ring.vault')!], kept);
  assert.ok((await open(key)).holders.some((h) => h.me));
});

// ---- a phone whose lock for the sealed values has gone, or that never had one ----

/** Android lets go of the key when a fingerprint is added (`dead`), and makes none while no fingerprint is known (`none`). Either way it throws, and does not say "nothing here". */
class Phone extends Wallet { dead = false; none = false; override lock = 'yes' as const;
  override async load(w: Which) { if (w === 'sealed' && (this.dead || this.none)) throw new Error('unreadable'); return super.load(w); }
  override async save(w: Which, s: Bytes) { if (w === 'sealed' && this.none) throw new Error('no fingerprint is known'); await super.save(w, s); if (w === 'sealed') this.dead = false; } }
const inside = (d: Dev, kind: string) => d.account.holders.filter((h) => h.kind === kind && !h.unsure).map((h) => h.sealed);
test('a fingerprint was added and the key to the sealed values died: new ways in can still be made, and a way in from before brings the phone back', async () => {
  const t = new Town(), wallet = new Phone(), phone = await t.device(new Disk(), wallet), key = new Passkey(), laptop = await t.device(); await phone.account.begin(t.server.invite()); await onPaper(phone); await phone.account.addPasskey(key);
  const box = await shut(phone); wallet.dead = true; await assert.rejects(phone.account.sealed(), (e) => e instanceof Shut && e.lost); assert.equal(phone.account.opensSealed, false); assert.equal(phone.account.sealedGone, false);
  const paper = await onPaper(phone); assert.ok(await phone.account.addPasskey(new Passkey())); await t.link(phone, laptop); assert.deepEqual([inside(phone, 'paper'), inside(phone, 'passkey')], [[false], [true, false]], 'they open the records, and the list says that they open no more');
  t.time += 86_400_000; phone.say('hello'); await phone.sync.round(); await laptop.sync.round(); assert.deepEqual(laptop.hears(), ['hello']); assert.equal(await (await t.device()).account.enterWithPaper(paper), true);
  assert.equal(await touch(phone, key), true); phone.account.shut(); assert.equal(phone.account.opensSealed, true); assert.equal(await opened(phone, box), 'ABCDE1234F', 'by its own fingerprint again');
  await t.link(phone, await t.device()); assert.equal(inside(phone, 'device').filter(Boolean).length, 2, 'and whom it lets in now can open them too');
});
test('a phone that knows no fingerprint: everything but sealing works, and sealing works from the day it knows one', async () => {
  const t = new Town(), wallet = new Phone(), phone = await t.device(new Disk(), wallet), laptop = await t.device(); wallet.none = true; await phone.account.begin(t.server.invite());
  await assert.rejects(shut(phone), (e) => e instanceof Shut && e.lost); const paper = await onPaper(phone); assert.ok(await phone.account.addPasskey(new Passkey())); await t.link(phone, laptop); assert.equal(phone.account.alone, false);
  const next = new Phone(); next.none = true; const other = await t.device(new Disk(), next); assert.equal(await other.account.enterWithPaper(paper), true, 'and so does a new phone without one');
  wallet.none = false; assert.equal(await opened(phone, await shut(phone)), 'ABCDE1234F');
});
test('nothing opens the sealed values any more: the lock starts again when she says so, and what was sealed before is said to be lost', async () => {
  const t = new Town(), wallet = new Phone(), phone = await t.device(new Disk(), wallet); await phone.account.begin(t.server.invite()); const old = await shut(phone); wallet.dead = true; await assert.rejects(shut(phone), Shut);
  assert.equal(phone.account.sealedGone, true); await onPaper(phone); assert.equal(phone.account.sealedGone, true, 'the new key opens the records only'); await phone.account.sealAnew(); assert.equal(phone.account.sealedGone, false);
  assert.equal(await opened(phone, await shut(phone)), 'ABCDE1234F'); await assert.rejects(opened(phone, old), Unopenable); await phone.sync.round();
});
test('the device that is in was stopped right after its yes: the new one sees for itself that it is in', async () => {
  const { t, phone } = await ready(), laptop = await t.device(), secret = newLinkSecret(), [old, fresh] = await Promise.all([phone.account.linkOther(secret), laptop.account.linkHere(secret)]);
  t.dead = (c) => c === 'linkPut'; const yes = old.letIn().catch((e: unknown) => { if (!(e instanceof Offline)) throw e; }); await fresh.come(); assert.ok(laptop.account.vault); await yes; t.dead = null; phone.say('hello'); await phone.sync.round(); await laptop.sync.round(); assert.deepEqual(laptop.hears(), ['hello']);
});
test('a server that rests while two devices meet is waited out, and they still meet', async () => {
  const { t, phone } = await ready(); let rested = 0; const linking = new Set<Call>(['linkGet', 'linkPut', 'challenge', 'session']);
  const tired = () => { let asked = 0; return t.server.transport((call, _, after) => { if (!after && linking.has(call) && asked++ % 4 === 0) { rested++; throw new Resting(60_000); } }); };
  t.transport = tired(); const one = await t.device(phone.store, phone.wallet); t.transport = tired(); const two = await t.device(); await t.link(one, two); assert.ok(rested > 4, String(rested));
  assert.equal(two.account.holders.filter((h) => h.kind === 'device').length, 2);
});
test('the no of the first device looks to the server like its yes, and the ring counts more than a no', async () => {
  const { sealNote } = await import('@vidura/crypto'), size = async (say: 'letIn' | 'refuse') => { const { t, phone } = await ready(), laptop = await t.device(), secret = newLinkSecret(), [old, fresh] = await Promise.all([phone.account.linkOther(secret), laptop.account.linkHere(secret)]); t.wire = []; await old[say](); const last = t.wire.filter((w) => w.call === 'linkPut'); if (say === 'refuse') { assert.equal(await fresh.refused(), true); await assert.rejects(fresh.come(), SaidNo); assert.equal(phone.account.holders.filter((h) => h.kind === 'device').length, 1); } else await fresh.come(); assert.equal(last.length, 1); return last[0].bytes.length; };
  assert.equal(await size('letIn'), await size('refuse'));
  // Whoever photographed the code leaves a no in the place of the last note. The person has said yes, and the device is in.
  const { t, phone } = await ready(), laptop = await t.device(), secret = newLinkSecret(), [old, fresh] = await Promise.all([phone.account.linkOther(secret), laptop.account.linkHere(secret)]);
  await old.letIn(); const { call } = t.transport; t.transport.call = (async (c: Call, body: never, as?: Pass) => (c === 'linkGet' ? { body: sealNote(secret, 'old3', utf8('no')) } : call.call(t.transport, c, body, as))) as typeof call; await fresh.come(); assert.ok(laptop.account.vault);
});
test('a start needs no file for locking a key to a holder, and one that does not come is no connection: no key is called another’s, and nobody is named for it', async () => {
  const { bring } = kemFile, away = () => { kemFile.here = undefined; kemFile.bring = async () => { throw new TypeError('not there'); }; }, back = () => { kemFile.here = undefined; kemFile.bring = bring; };
  try {
    const t = new Town(), a = await t.device(), b = await t.device(), c = await t.device(); await a.account.begin(t.server.invite()); await onPaper(a); await t.link(a, b); await t.link(a, c); await a.account.refresh(); await b.account.refresh();
    away(); const again = await t.device(a.store, a.wallet); assert.ok(equal(again.account.lock.key, a.account.lock.key));
    back(); await b.account.remove([c.account.holders.find((h) => h.me)!.id]); const { epoch } = again.account.lock;
    away(); await assert.rejects(again.account.refresh(), Offline); assert.equal(again.account.strange, undefined); assert.equal(again.account.lock.epoch, epoch, 'and nothing is half done');
    back(); await again.account.refresh(); assert.equal(again.account.lock.epoch, epoch + 1); assert.ok(equal(again.account.lock.key, b.account.lock.key));
    away(); assert.equal((await t.device(a.store, a.wallet)).account.lock.epoch, epoch + 1, 'the new key is kept too');
    // Spoiled, or of another device: then the wrap in the ring is opened, as before.
    for (const bad of [rand(72), b.store.slot('key')!, new Uint8Array(3)]) { a.store.write({ slots: { key: bad } }); away(); await assert.rejects(t.device(a.store, a.wallet), Offline); back(); assert.ok(equal((await t.device(a.store, a.wallet)).account.lock.key, b.account.lock.key)); }
  } finally { back(); }
});
test('a second vault beside one\'s own can be shared (decision 212): each sees it and nothing of the other\'s, words written apart both stand, and whoever is taken out gets nothing new', async () => {
  const t = new Town(), rounds = async (...d: Dev[]) => { for (let i = 0; i < 3; i++) for (const x of d) await x.sync.round(); }, self = (d: Dev) => d.account.holders.find((h) => h.me)!.id;
  const meera = await t.device(), arjun = await t.device(); for (const d of [meera, arjun]) await d.account.begin(t.server.invite()); meera.say('the watch for his birthday'); arjun.say('a line of his own');
  const hers = await t.device(), his = await t.device(); await hers.account.begin(t.server.invite()); const key = await onPaper(hers); hers.put('key', { name: key }); hers.put('milk', { name: 'Buttermilk', text: 'two litres' });
  await t.link(hers, his); await rounds(hers, his, meera, arjun); assert.equal(his.core.find('milk')?.name, 'Buttermilk'); assert.deepEqual(his.hears(), ['two litres']); assert.deepEqual(arjun.hears(), ['a line of his own']);
  his.put('milk', { text: 'three litres' }); hers.put('milk', { text: 'the blue one' }); await rounds(hers, his); assert.deepEqual(hers.hears(), ['the blue one', 'three litres']); assert.deepEqual(his.hears(), hers.hears()); assert.equal(hers.account.holderOf(his.core.device), self(his), 'from whom it came');
  const tablet = await t.device(); assert.equal(await tablet.account.enterWithPaper(his.core.find('key')!.name), true); await rounds(tablet, hers, his); assert.equal(tablet.core.find('milk')?.name, 'Buttermilk');
  const kiran = await t.device(); await t.link(hers, kiran); await rounds(hers, kiran, his); assert.equal(kiran.core.find('milk')?.name, 'Buttermilk'); await hers.account.refresh(); const lock = kiran.account.lock;
  assert.equal(await hers.account.remove([self(kiran), hers.account.holders.find((h) => h.kind === 'paper')!.id]), true); const fresh = await onPaper(hers); hers.put('key', { name: fresh }); hers.put('new', { name: 'after Kiran' }); await rounds(hers, his, tablet);
  await assert.rejects(kiran.sync.round(), Removed); assert.ok(!kiran.core.find('new')); assert.equal(await (await t.device()).account.enterWithPaper(key), false); for (const d of [his, tablet]) { assert.equal(d.core.find('key')?.name, fresh); assert.equal(d.core.find('new')?.name, 'after Kiran'); }
  const shelf = [...t.server.spaces.values()].find((s) => s.rings.vault.ring!.members.has(self(hers)))!, row = shelf.log.at(-1)!; assert.throws(() => lock.open({ at: 'box', dev: row.dev, n: row.n }, row.box));
  hers.forget('milk'); await rounds(hers, his, tablet); for (const d of [his, tablet]) assert.ok(!d.core.find('milk')?.name);
  for (const w of t.wire) for (const x of ['Buttermilk', 'his birthday', 'litres', 'after Kiran', key, fresh]) assert.ok(!Buffer.from(w.bytes).includes(Buffer.from(x)), w.call);
});
test('what the devices in one vault make alike is the same on each, whenever it came in and whatever key there is now, and nobody else has it', async () => {
  const t = new Town(), phone = await t.device(), other = await t.device(); await phone.account.begin(t.server.invite()); await other.account.begin(t.server.invite()); const was = phone.account.alike('x'); await onPaper(phone);
  const laptop = await t.device(); await t.link(phone, laptop); assert.ok(equal(laptop.account.alike('x'), was)); assert.equal(await phone.account.remove([laptop.account.holders.find((h) => h.me)!.id]), true); const tablet = await t.device(); await t.link(phone, tablet);
  for (const d of [phone, tablet]) assert.ok(equal(d.account.alike('x'), was)); assert.ok(!equal(phone.account.alike('y'), was)); assert.ok(!equal(other.account.alike('x'), was));
});
