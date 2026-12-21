// Who may open the vault, end to end, with real keys: starting, linking, passkey, paper, a lost phone, and what travels meanwhile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Bytes, type PRF_INPUT, type PasskeyAnswer, type Passkeys, type Which, Sealed, b64, equal, hash, hex, lockValue, newLinkSecret, openValue, parseRecovery, paperName, rand, utf8 } from '@vidura/crypto';
import { Account, LinkFailed, Refused, Removed, type Seeds, Shut } from '../src/account.ts';
import { decode, encode } from '../src/cbor.ts';
import { MemoryServer } from '../src/memory.ts';
import { type Call, Offline } from '../src/protocol.ts';
import { MemoryStore } from '../src/store.ts';
import { Fault, Forgotten, Sync } from '../src/sync.ts';

class Wallet implements Seeds {
  seeds: Partial<Record<Which, Bytes>> = {}; finger = true; asked = 0;
  async load(w: Which) { if (w === 'sealed') { this.asked++; if (!this.finger) return null; } return this.seeds[w] ?? null; }
  async save(w: Which, s: Bytes) { this.seeds[w] = s; }
}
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
  async device(store = new MemoryStore(), wallet = new Wallet()) {
    const account = await Account.open({ store, seeds: wallet, transport: this.transport, host: 'app.example', wait: async () => { await new Promise((d) => { setImmediate(d); }); } });
    const sync = new Sync({ store, account, now: () => this.time });
    return { account, sync, store, wallet, say: (text: string) => sync.do([{ k: 'keep', r: `said-${text}`, f: 'text', v: text, over: [] }]), hears: () => [...store.recs()].flatMap(([, r]) => Object.values(r.keep.text ?? {})).sort() };
  }
  get space() { return [...this.server.spaces.values()][0]; }
  async link(from: Dev, to: Dev) {
    const secret = newLinkSecret(), [old, fresh] = await Promise.all([from.account.linkOther(secret), to.account.linkHere(secret)]);
    assert.equal(old.digits, fresh.digits); await Promise.all([old.letIn(), fresh.come()]);
  }
}
type Dev = Awaited<ReturnType<Town['device']>>;
const started = async () => { const t = new Town(), phone = await t.device(); await phone.account.begin(t.server.invite()); return { t, phone }; };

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
  const { t, phone } = await started(); phone.say('on the phone'); await phone.sync.round();
  const laptop = await t.device(); laptop.say('on the laptop'); await t.link(phone, laptop);
  for (let i = 0; i < 2; i++) { await laptop.sync.round(); await phone.sync.round(); }
  assert.deepEqual(laptop.hears(), ['on the laptop', 'on the phone']); assert.deepEqual(phone.hears(), laptop.hears()); assert.equal(phone.sync.sum, laptop.sync.sum);
  assert.deepEqual(phone.account.holders.map((h) => h.kind), ['device', 'device']); assert.equal(phone.account.holderOf(laptop.account.dev), laptop.account.holders.find((h) => h.me)!.id);
  // Sealed values open on both, each behind its own fingerprint.
  const box = lockValue(await phone.account.sealed(), 'r', 'pan', new Sealed('ABCDE1234F'));
  assert.equal(openValue(await laptop.account.sealed(), 'r', 'pan', box).use((x) => x), 'ABCDE1234F');
  laptop.wallet.finger = false; await assert.rejects(laptop.account.sealed(), Shut);
  await assert.rejects(laptop.account.linkHere(newLinkSecret()), /already has a vault/);
});
test('linking: someone who photographed the code and answers first shows different digits, and one who changes keys is refused', async () => {
  const { t, phone } = await started(), laptop = await t.device(), thief = await t.device(), secret = newLinkSecret();
  const old = phone.account.linkOther(secret), bad = await thief.account.linkHere(secret); const { digits } = await old;
  assert.equal(digits, bad.digits);                                                                          // the phone is talking to the thief
  await assert.rejects(laptop.account.linkHere(secret), LinkFailed);                                          // and the laptop on the table says so
  const { sealNote, mailboxName, commitment } = await import('@vidura/crypto'), s2 = newLinkSecret(), started2 = phone.account.linkOther(s2);
  const put = async (slot: string, body: Bytes) => { while ('no' in (await t.transport.call('linkPut', { name: mailboxName(s2), slot, body: sealNote(s2, slot as 'new1', body) }))) await new Promise((d) => { setImmediate(d); }); };
  await put('new1', commitment(s2, utf8('one'))); await put('new2', utf8('two')); await assert.rejects(started2, /changed its mind/);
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
  const { t, phone } = await started(); phone.say('before'); const paper = await phone.account.newPaper(); await phone.sync.round();
  const fresh = await t.device(); assert.equal(await fresh.account.enterWithPaper(paper.replace(/.$/, (c) => (c === '0' ? '2' : '0'))), false);
  assert.equal(await fresh.account.enterWithPaper(paper.toLowerCase()), true); await fresh.sync.round(); assert.deepEqual(fresh.hears(), ['before']);
  const lost = fresh.account.holders[0].id, stolen = phone.account.lock; await phone.sync.round();
  assert.equal(await fresh.account.remove([lost]), true); fresh.say('after'); await fresh.sync.round();
  await assert.rejects(phone.sync.round(), Removed);
  // The thief has every key the phone had, and everything the server holds.
  const row = t.space.log.at(-1)!; assert.throws(() => stolen.open({ at: 'box', dev: row.dev, n: row.n }, row.box));
  assert.equal(t.space.rings.sealed.ring!.members.has(lost), false, 'and the sealed values changed keys too');
  const second = await t.device(); assert.equal(await second.account.enterWithPaper(paper), true, 'the paper still works'); await second.sync.round(); assert.deepEqual(second.hears(), ['after', 'before']);
  const next = await fresh.account.newPaper(); assert.equal(await (await t.device()).account.enterWithPaper(paper), false, 'until a new one replaces it'); assert.ok(await (await t.device()).account.enterWithPaper(next));
});
test('taking a phone out works without a fingerprint, and says what is left to do', async () => {
  const { t, phone } = await started(), laptop = await t.device(); await t.link(phone, laptop); const id = phone.account.holders.find((h) => h.me)!.id;
  laptop.wallet.finger = false; assert.equal(await laptop.account.remove([id]), false); await assert.rejects(phone.sync.round(), Removed);
  laptop.wallet.finger = true; assert.equal(await laptop.account.remove([id]), true); assert.equal(t.space.rings.sealed.ring!.members.has(id), false);
});

test('two devices change the ring at once: both changes stand', async () => {
  const { t, phone } = await started(), laptop = await t.device(); await t.link(phone, laptop); await phone.sync.round(); await laptop.sync.round();
  const key = new Passkey(); await Promise.all([phone.account.newPaper(), laptop.account.addPasskey(key)]); await phone.sync.round(); await laptop.sync.round();
  assert.deepEqual(phone.account.holders.map((h) => h.kind).sort(), ['device', 'device', 'paper', 'passkey']); assert.equal(phone.account.holders.length, laptop.account.holders.length);
  // A lost answer to a ring change is found out, not repeated.
  const lost = laptop.account.holders.find((h) => h.kind === 'paper')!.id; t.dead = (c, after) => c === 'ringAdd' && after;
  await assert.rejects(laptop.account.remove([lost]), Offline); t.dead = null; assert.equal(await laptop.account.remove([lost]), true);
  assert.equal(t.space.rings.vault.changes.filter((c) => new TextDecoder().decode(c.body).includes('"kind":"remove"')).length, 1);
});

test('13 a device that has seen a later ring refuses an older or another one', async () => {
  const { t, phone } = await started(); await phone.account.newPaper(); const { vault } = t.space.rings;
  const laptop = await t.device(); await t.link(phone, laptop); await phone.sync.round();
  const other = await started(); await other.phone.account.newPaper(); await other.phone.account.newPaper();
  const real = { ...vault, changes: [...vault.changes] }; vault.changes.splice(0, vault.changes.length, ...other.t.space.rings.vault.changes);
  vault.ring = { ...vault.ring!, n: 9 };
  await assert.rejects(phone.sync.round(), (e) => e instanceof Fault && e.what === 'ring'); assert.equal(phone.sync.fault, 'ring');
  Object.assign(vault, real); phone.sync.retry(); await phone.sync.round();
});
test('6 a new device is not taken in by a vault the server made up', async () => {
  const { phone } = await started(), paper = await phone.account.newPaper(), t = new Town(), fake = await t.device(); await fake.account.begin(t.server.invite()); await fake.account.newPaper();
  // The server points this paper key at a vault whose key it knows.
  const { paperNote } = await import('@vidura/crypto'), secret = parseRecovery(paper)!; t.server.papers.set(b64(paperName(secret)), paperNote(secret, fake.account.vault!));
  await assert.rejects((await t.device()).account.enterWithPaper(paper), (e) => e instanceof Refused && e.why === 'unknown');
});

test('a restored backup becomes a device of its own', async () => {
  const { t, phone } = await started(); phone.say('one'); await phone.sync.round();
  const wallet = new Wallet(); wallet.seeds = { ...phone.wallet.seeds }; const copy = await t.device(phone.store.copy(), wallet);
  phone.say('two'); await phone.sync.round(); copy.say('three'); await copy.sync.round(); await phone.sync.round();
  assert.deepEqual(phone.hears(), ['one', 'three', 'two']); assert.deepEqual(copy.hears(), phone.hears()); assert.equal(phone.account.holders.length, 2);
  const reopened = await t.device(copy.store, wallet); reopened.say('four'); await reopened.sync.round(); await phone.sync.round(); assert.ok(phone.hears().includes('four'));
});
test('forget everything: the server keeps nothing, and the other devices are told', async () => {
  const { t, phone } = await started(), laptop = await t.device(); await phone.account.newPaper(); await t.link(phone, laptop); laptop.say('x'); await laptop.sync.round();
  await phone.account.erase(); assert.equal(t.server.spaces.size, 0); assert.equal(t.server.papers.size, 0);
  await assert.rejects(laptop.sync.round(), (e) => e instanceof Removed || e instanceof Forgotten);
});
test('files: sent in parts, opened whole, gone when dropped, even if the network was away', async () => {
  const { t, phone } = await started(), laptop = await t.device(); await t.link(phone, laptop); const id = rand(16), body = new Uint8Array(2_500_000).map((_, i) => i * 7);
  t.dead = (c) => c === 'filePut' && t.wire.filter((x) => x.call === 'filePut').length === 2; await assert.rejects(phone.sync.sendFile(id, body), Offline); t.dead = null;
  assert.equal(await laptop.sync.getFile(id), null, 'half a file is no file'); await phone.sync.sendFile(id, body); assert.ok(equal((await laptop.sync.getFile(id))!, body));
  const f = [...t.space.files.values()][0], one = f.boxes.get(0)!; f.boxes.set(0, f.boxes.get(1)!); await assert.rejects(laptop.sync.getFile(id), Fault); f.boxes.set(0, one);
  t.dead = () => true; phone.sync.dropFile(id); await assert.rejects(phone.sync.round(), Offline); t.dead = null; await phone.sync.round(); assert.equal(t.space.files.size, 0);
});

test('10 no request ever carries a seed, a PRF value, a paper key, a sealed value or plain text', async () => {
  const { t, phone } = await started(), key = new Passkey(), secret = 'ABCDE1234F', words = 'lunch with Asha at the usual place'; const text = [secret, words, 'said-', 'Meera'];
  phone.say(words); phone.sync.do([{ k: 'set', r: 'r', f: 'name', v: 'Meera' }]);
  phone.sync.do([{ k: 'set', r: 'facts', f: 'pan', v: lockValue(await phone.account.sealed(), 'facts', 'pan', new Sealed(secret)) }]); await phone.sync.round();
  const paper = await phone.account.newPaper(); await phone.account.addPasskey(key); const laptop = await t.device(), link = newLinkSecret();
  const [a, b] = await Promise.all([phone.account.linkOther(link), laptop.account.linkHere(link)]); await Promise.all([a.letIn(), b.come()]);
  const third = await t.device(); await third.account.enterWithPasskey(key); const fourth = await t.device(); await fourth.account.enterWithPaper(paper);
  for (const d of [laptop, third, fourth]) { d.say(`${words} again`); await d.sync.round(); }
  await laptop.account.remove([phone.account.holders[0].id]); await laptop.sync.sendFile(rand(16), utf8(words)); laptop.sync.do([{ k: 'forget', r: 'r' }]); await laptop.sync.round(); await laptop.sync.fold(); await laptop.sync.round();
  const kept = [...laptop.store.recs()].find(([id]) => id === 'facts')!; assert.equal(openValue(await laptop.account.sealed(), 'facts', 'pan', kept[1].set.pan[1] as Bytes).use((x) => x), secret);
  const secrets: Bytes[] = [...key.seen, key.secret, parseRecovery(paper)!, link, ...[phone, laptop, third, fourth].flatMap((d) => [d.wallet.seeds.vault!, d.wallet.seeds.sealed!, d.account.lock.key])];
  const calls = new Set(t.wire.map((w) => w.call)); for (const c of ['begin', 'session', 'push', 'pull', 'ringAdd', 'linkPut', 'paperPut', 'find', 'filePut', 'foldPart'] as const) assert.ok(calls.has(c), `${c} was never sent, so this proves nothing about it`);
  const finds = (hay: Bytes, needle: Bytes) => Buffer.from(hay).includes(Buffer.from(needle));
  for (const { call, bytes } of t.wire) {
    for (const s of secrets) for (const form of [s, utf8(b64(s)), utf8(hex(s))]) assert.ok(!finds(bytes, form), `a secret in ${call}`);
    for (const s of [...text, paper, paper.replaceAll('-', '')]) assert.ok(!finds(bytes, utf8(s)), `"${s}" in ${call}`);
    // Ring changes are JSON inside, so look there too: nothing but public keys, wraps and hashes under known names.
    if (call === 'ringAdd') { const c = decode(bytes) as { change: { body: Bytes } }; for (const s of secrets) assert.ok(!new TextDecoder().decode(c.change.body).includes(b64(s))); }
  }
  assert.ok(finds(encode({ x: utf8(words) }), utf8(words)), 'the search itself works');
});
