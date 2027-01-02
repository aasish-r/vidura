// The gate in front of who can open the records. Every step that changes that is tried here with the lock refused, cancelled and missing, and both
// rings must be as they were, on the device and on the server. A new method of Account has to be put in one of the two lists below, or this fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Bytes, PRF_INPUT, type PasskeyAnswer, type Passkeys, type Which, apply, b64, hash, holder, mailboxName, newLinkSecret, ownerId, packRing, rand, sealNote, unpackRing } from '@vidura/crypto';
import { Account, CameIn, Copied, Declined, NotThat, Refused, type Seeds, Shut, Strange } from '../src/account.ts';
import { encode } from '../src/cbor.ts';
import { MemoryServer } from '../src/memory.ts';
import { Offline } from '../src/protocol.ts';
import { MemoryStore } from '../src/store.ts';

const DAY = 86_400_000;
/** A phone. `finger`: what the prompt for the sealed key does. `code`: what the phone's own lock says. */
class Phone implements Seeds { kept: Partial<Record<Which, Bytes>> = {}; finger: 'fits' | 'no' | 'gone' = 'fits'; code: 'yes' | 'no' | 'none' | 'breaks' = 'yes'; asked = 0;
  #touch() { this.asked++; if (this.finger === 'no') throw new Declined(); if (this.finger === 'gone') throw new Error('unreadable'); }
  async load(w: Which) { if (w === 'sealed') this.#touch(); return this.kept[w] ?? null; }
  async save(w: Which, s: Bytes) { if (w === 'sealed') this.#touch(); this.kept[w] = s; }
  async prove() { this.asked++; if (this.code === 'breaks') throw new Error('no answer'); return this.code; } }
/** A browser. It has nothing of its own to ask. */
class Browser implements Seeds { kept: Partial<Record<Which, Bytes>> = {}; async load(w: Which) { return this.kept[w] ?? null; } async save(w: Which, s: Bytes) { this.kept[w] = s; } async drop() { delete this.kept.sealed; } }
class Key implements Passkeys { secret = rand(32); vault: Bytes | null = null; gives = true;
  answer(): PasskeyAnswer { const of = (x: Bytes) => hash(new Uint8Array([...this.secret, ...x])); return { credential: rand(16), host: 'app.example', vault: this.vault!, ...(this.gives ? { prf: { vault: of(PRF_INPUT.vault), sealed: of(PRF_INPUT.sealed) } } : {}) }; }
  async create(vault: Bytes) { this.vault = vault; return this.answer(); } async get() { return this.vault ? this.answer() : null; } }
/** The seeds of each device, for a test that signs in its place. */
const theirs = new Map<Account, Phone | Browser>();
class Town { time = 1_797_000_000_000; server = new MemoryServer(() => this.time); cut = false;
  async open(seeds: Seeds, store = new MemoryStore()) { const a = await this.#open(seeds, store); theirs.set(a, seeds as Phone); return a; }
  #open(seeds: Seeds, store: MemoryStore) { return Account.open({ store, seeds, transport: this.server.transport(() => { if (this.cut) throw new Offline('cut'); }), host: 'app.example', now: () => this.time, wait: async (ms) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); } }); }
  get rings() { return [...this.server.spaces.values()][0].rings; } }
interface Scene { t: Town; a: Account; seeds: Phone | Browser; store: MemoryStore; other: Account; key: Key; paper: string; left: string }
const kinds = (a: Account) => a.holders.map((h) => h.kind + (h.unsure ? '?' : '')).sort(), mine = (a: Account) => a.holders.find((h) => h.me)!.id, number = (a: Account, id: string) => a.holders.find((h) => h.id === id)!.number;
/** One device with a passkey, a key on paper, a second device, and one more key on paper that nobody has confirmed. `a` has just been opened again. */
async function scene(web: boolean, sealed: boolean): Promise<Scene> {
  const t = new Town(), seeds = web ? new Browser() : new Phone(), store = new MemoryStore(), first = await t.open(seeds, store), key = new Key(); await first.begin(t.server.invite());
  const paper = await first.newPaper(); await first.wroteDown(); await first.unlock(paper); await first.addPasskey(key); if (sealed) { await first.unlock(paper); await first.sealed(true); }
  const other = await t.open(new Phone()); await other.enterWithPaper(paper); await first.unlock(paper); const left = await first.newPaper(); t.time += DAY / 2;       // the next day by UTC, with new room for newcomers, and the unconfirmed key is still good
  return { t, a: await t.open(seeds, store), seeds, store, other, key, paper, left };
}

/** Every step that lets somebody in or takes somebody out, or decides which key on paper counts. */
const STEPS: Record<string, (s: Scene) => Promise<unknown>> = {
  addPasskey: (s) => s.a.addPasskey(new Key()),
  newPaper: (s) => s.a.newPaper(),
  wroteDown: (s) => s.a.wroteDown(),
  linkOther: (s) => s.a.linkOther(newLinkSecret()),
  linkWaits: (s) => s.a.linkWaits(),
  // Somebody has answered a link that waits for a day, and the digits are there. To let them in is what passes the gate.
  linkLook: async (s) => {
    const secret = newLinkSecret(), old1 = encode([s.a.vault!, s.a.lock.ring.ring, s.t.rings.sealed.ring?.ring ?? null]) as Bytes, w = { secret, key: rand(32), old1, until: s.t.time + DAY, n: s.a.lock.ring.n }, fresh = await s.t.open(new Phone()); let pin: Bytes | undefined; const look = () => s.a.linkLook(w, pin, (x) => { pin = x; });
    s.t.server.boxes.set(b64(mailboxName(secret)), { until: w.until, notes: new Map([['old1', sealNote(secret, 'old1', old1)]]), day: true }); await fresh.linkAnswer(secret); await look(); await fresh.linkAnswer(secret); const r = await look(); assert.ok(r.is === 'digits'); await r.letIn(() => true);
  },
  renew: (s) => s.a.renew(true),
  vouch: (s) => s.a.vouch(mine(s.other), number(s.a, mine(s.other))),
  'renew, when nobody is looking': (s) => s.a.renew(),
  'remove, a device': (s) => s.a.remove([mine(s.other)]),
  'remove, a passkey': (s) => s.a.remove([s.a.holders.find((h) => h.kind === 'passkey')!.id]),
  'remove, a key on paper': (s) => s.a.remove([s.a.holders.find((h) => h.kind === 'paper')!.id]),
  sealed: (s) => s.a.sealed(true),
  conceal: (s) => s.a.conceal('r', 'pan', null as never),
  enterWithPasskey: async (s) => { const k = new Key(); k.vault = s.key.vault; await (await s.t.open(new Browser())).enterWithPasskey(k); },
  // With a lock that is in no ring. That it opens for the right one is tried in account.test.ts.
  comeBack: async (s) => { const k = new Key(); k.vault = s.key.vault; await s.a.comeBack(k); },
};
/** What changes nobody's way in. `askPaper` and `stopPaper` write a line in the ring that opens nothing: they have tests of their own below. */
const REST = ['constructor', 'linkDrop', 'linkAnswer', 'linkPlaced', 'linkShown', 'linkCome', 'linkNo', 'lock', 'vault', 'dev', 'others', 'holders', 'now', 'told', 'asked', 'strange', 'remembered', 'unanswered', 'keyBehind', 'alike', 'saysMine', 'said', 'letInBy', 'hollow', 'hasGoogle', 'early', 'asNew', 'holderOf', 'alone', 'guarded', 'guest', 'opensSealed', 'sealedGone', 'begin', 'call', 'listen', 'follow', 'refresh', 'unlock', 'shut', 'half', 'reveal', 'sealAnew', 'finish', 'erase', 'reading', 'assure', 'take', 'enterWithPaper', 'opensAny', 'hadGoogle', 'onlyHere', 'linkHere', 'askPaper', 'stopPaper'];
test('every method of Account stands in one of the two lists', () => {
  const named = new Set([...Object.keys(STEPS).map((x) => x.split(',')[0]), ...REST]);
  assert.deepEqual(Object.getOwnPropertyNames(Account.prototype).filter((x) => !named.has(x)), [], 'does it change who can open the records? Then it belongs in STEPS'); assert.deepEqual([...named].filter((x) => !Object.hasOwn(Account.prototype, x)), [], 'gone from Account');
});

test('asking whether a lock opens any records lets nobody in, and leaves nothing behind', async () => {
  const s = await scene(true, false), store = new MemoryStore(), seeds = new Browser(), empty = await s.t.open(seeds, store), ring = s.a.holders.map((h) => h.id).sort(), kept = { ...seeds.kept }, wrote: unknown[] = [], write = store.write.bind(store);
  store.write = (w) => { wrote.push(w); write(w); }; assert.equal(await empty.opensAny(s.key), true); assert.equal(empty.vault, null); assert.deepEqual(wrote, []); assert.deepEqual(seeds.kept, kept);
  await s.a.refresh(); assert.deepEqual(s.a.holders.map((h) => h.id).sort(), ring);
  const strange = new Key(); strange.vault = s.key.vault; assert.equal(await empty.opensAny(strange), false, 'a lock that is in no ring');
});

const SHUT: [name: string, web: boolean, shut: (s: Scene) => unknown][] = [
  ['a phone: the finger is refused, and then the code', false, (s) => { Object.assign(s.seeds, { finger: 'no', code: 'no' }); }],
  ['a phone: the key behind the finger has gone, and the code is refused', false, (s) => { Object.assign(s.seeds, { finger: 'gone', code: 'no' }); }],
  ['a phone: its lock gives no answer', false, (s) => { Object.assign(s.seeds, { finger: 'no', code: 'breaks' }); }],
  ['a phone: no lock is set up on it, and others are in', false, (s) => { Object.assign(s.seeds, { finger: 'gone', code: 'none' }); }],
  ['a phone of an older shell that cannot ask', false, (s) => { Object.assign(s.seeds, { finger: 'gone', prove: undefined }); }],
  ['a browser: the sheet was closed', true, () => {}],
  ['a browser: a passkey of somebody else', true, async (s) => { const k = new Key(); k.vault = s.key.vault; assert.equal(await s.a.unlock(k.answer()), false); }],
  ['a browser: a passkey without its secret', true, async (s) => { s.key.gives = false; assert.equal(await s.a.unlock(s.key.answer()), false); }],
  ['a browser: a wrong key on paper', true, async (s) => { assert.equal(await s.a.unlock('0000-0000'), false); }],
  ['a browser: the lock was open for something else, and is shut again', true, async (s) => { assert.equal(await s.a.unlock(s.paper), true); s.a.shut(); }],
];
for (const [name, web, shut] of SHUT) for (const sealed of [true, false]) test(`the gate stays shut and both rings are as they were. ${name}${sealed ? '' : ', and nothing was sealed yet'}`, async () => {
  const s = await scene(web, sealed); await shut(s); const now = () => encode([s.t.rings.vault.changes, s.t.rings.sealed.changes].map((r) => r.map((c) => c.sig))), before = now(), was = kinds(s.a), n = s.a.lock.ring.n;
  for (const [step, go] of Object.entries(STEPS)) {
    await assert.rejects(go(s), (e) => e instanceof Shut || e instanceof Copied || (e instanceof Refused && e.why === 'unknown'), step);
    assert.deepEqual(now(), before, `${step}: on the server`); assert.deepEqual([kinds(s.a), s.a.lock.ring.n], [was, n], `${step}: on the device`);
  }
  for (const p of [s.paper, s.left]) assert.equal(await (await s.t.open(new Phone())).enterWithPaper(p), true, 'each key still does what it did');
});
test('the same steps go through once the lock is open, so the table above says something', async () => {
  for (const web of [true, false]) for (const [step, go] of Object.entries(STEPS)) {
    if (/^(conceal|comeBack|enterWithPasskey|linkOther|linkWaits|vouch)$/.test(step) || step.includes('nobody')) continue;
    const s = await scene(web, true); if (web) await s.a.unlock(s.paper); const n = s.t.rings.vault.ring!.n + s.t.rings.sealed.ring!.n; await go(s);
    if (step !== 'sealed') assert.ok(s.t.rings.vault.ring!.n + s.t.rings.sealed.ring!.n > n, step);
  }
});
test('the lock is good for one opening, and the code of the phone does in place of a finger that does not fit', async () => {
  const s = await scene(false, true), p = s.seeds as Phone; p.asked = 0; await s.a.addPasskey(new Key()); assert.equal(p.asked, 1, 'one touch in the usual case'); p.finger = 'no'; p.code = 'yes'; const made = await s.a.addPasskey(new Key()); assert.ok(made);
  assert.equal(s.a.holders.find((h) => h.id === made.id)!.sealed, false, 'the code does not open what is sealed'); p.finger = 'fits'; await s.a.sealed(); assert.equal(s.a.opensSealed, true, 'a refusal is not taken for a loss');
});

test('somebody at an open device: no key, no way back in, and what they do leave is said on every device', async () => {
  for (const web of [true, false]) {
    const { t, a, seeds, other, paper } = await scene(web, true); if (!web) Object.assign(seeds, { finger: 'no', code: 'no' }); await assert.rejects(a.newPaper(), Shut);
    // All that is left is to ask. It is seen at once, waits, and one tap ends it, on a device with no lock at hand.
    await a.askPaper(); await other.refresh(); assert.deepEqual([other.asked!.by, other.asked!.me, other.asked!.ready], [mine(a), false, false]); assert.equal(other.told.at(-1)!.did, 'ask'); assert.ok(Math.abs(other.asked!.from - t.time - 3 * DAY) <= 900_000);
    t.time += 2 * DAY; await assert.rejects(a.newPaper(), Shut); t.time -= 1.5 * DAY; await assert.rejects(a.newPaper(), Shut); t.time += 1.5 * DAY;
    await other.stopPaper(); t.time += 5 * DAY; await assert.rejects(a.newPaper(), Shut); assert.equal(a.asked, undefined); await a.refresh(); assert.deepEqual(a.told.filter((x) => !x.lapsed).slice(-2).map((x) => x.did), ['ask', 'stop']);
    assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), true, 'the key of the person who lives here');
  }
});
test('a clock that was turned forward on the device does not shorten the three days', async () => {
  const t = new Town(); let ahead = 0; const store = new MemoryStore(), a = await Account.open({ store, seeds: new Browser(), transport: t.server.transport(), host: 'app.example', now: () => t.time + ahead }); await a.begin(t.server.invite());
  await a.newPaper(); await a.wroteDown(); await a.askPaper(); ahead = 4 * DAY; assert.equal(a.asked!.ready, true, 'so it believes'); await assert.rejects(a.newPaper()); assert.deepEqual(kinds(a), ['device', 'paper']); assert.equal(t.rings.vault.ring!.members.size, 2); assert.equal(a.asked!.ready, false, 'and is put right');
});
test('a passkey is lost and no paper is at hand: after three days a new key is made here, it counts once it is confirmed, and the old one works until then', async () => {
  const { t, a, paper } = await scene(true, true); await a.askPaper(); await a.askPaper(); assert.equal(a.told.filter((x) => x.did === 'ask').length, 1, 'asking twice is asking once'); t.time += 3 * DAY + 900_000; assert.equal(a.asked!.ready, true);
  const next = await a.newPaper(), line = a.told.at(-1)!; assert.deepEqual([line.did, line.waited, line.who[0].kind], ['add', true, 'paper']); assert.equal(a.asked, undefined); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), true);
  await a.wroteDown(); assert.deepEqual(kinds(a).filter((k) => k.startsWith('paper')), ['paper']); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), false); const fresh = await t.open(new Browser()); assert.equal(await fresh.enterWithPaper(next), true);
  assert.equal(await fresh.unlock(next), true); assert.equal(await fresh.remove([mine(a)]), false, 'the records are shut to it; what is sealed needs a lock that opens that'); await assert.rejects(a.refresh());
});
test('coming in with a new key confirms nothing: the old one works, and whoever came in can neither confirm the new one nor end the old', async () => {
  for (const seeds of [new Browser(), new Phone()]) {
  const { t, a, paper, left } = await scene(false, true), b = await t.open(seeds); assert.equal(await b.enterWithPaper(left), true); assert.deepEqual(kinds(b).filter((k) => k.startsWith('paper')), ['paper', 'paper?']);
  assert.equal(await b.unlock(left), true); for (const go of [() => b.wroteDown(), () => b.remove([mine(a)]), () => b.newPaper(), () => b.addPasskey(new Key())]) await assert.rejects(go(), (e) => e instanceof Shut || e instanceof Refused); b.shut(); await assert.rejects(b.remove([mine(a)]), Shut, 'with its own finger neither'); if (seeds instanceof Phone) { await b.unlock(paper); assert.ok(await b.addPasskey(new Key()), 'the confirmed key is a lock here too'); b.shut(); }
  assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), true); await a.refresh(); assert.deepEqual(a.told.filter((x) => x.did === 'add' && x.by.kind === 'paper').length, 3, 'each entry is in the list'); assert.equal(a.unanswered.length, seeds instanceof Phone ? 0 : 1, 'the phone had a confirmed key behind it, and is hers since then'); if (a.unanswered.length) await assert.rejects(a.wroteDown(), (e) => e instanceof CameIn && e.ids.includes(mine(b))); for (const id of a.unanswered) await a.vouch(id, number(a, id)); await a.wroteDown(); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), false); await b.refresh(); if (seeds instanceof Phone) assert.ok(await b.addPasskey(new Key()), 'confirmed: now it is a device like any other');
  }
});
test('a lost phone: whoever comes in with the key on paper shuts it out at once, on a new phone and in a browser', async () => {
  for (const seeds of [new Phone(), new Browser()]) {
    const { t, a, paper } = await scene(false, true), b = await t.open(seeds); await b.enterWithPaper(paper); await b.unlock(paper); assert.equal(await b.remove([mine(a)]), true); await assert.rejects(a.refresh());
    const { vault, sealed } = t.rings; for (const r of [vault, sealed]) assert.ok(![...r.ring!.members.keys()].some((x) => ownerId(x) === mine(a))); assert.equal(b.told.at(-1)!.lock, 'paper');
  }
});
test('a new finger on the phone: its own lock opens the gate, and the new key opens the records and not what is sealed', async () => {
  const { t, a, seeds } = await scene(false, true); (seeds as Phone).finger = 'gone'; const next = await a.newPaper(); await a.wroteDown(); assert.equal(a.holders.find((h) => h.kind === 'paper')!.sealed, false); assert.equal(await (await t.open(new Phone())).enterWithPaper(next), true);
});
test('no connection: nothing is changed, here or there, and the same step works when it is back', async () => {
  for (const web of [true, false]) {
    const s = await scene(web, true), was = [s.t.rings.vault.changes.length, s.a.lock.ring.n], open = async () => { if (web) assert.equal(await s.a.unlock(s.paper), true); }; s.t.cut = true;
    for (const step of ['addPasskey', 'newPaper', 'remove, a device', 'renew']) { await open(); await assert.rejects(STEPS[step](s), Offline, step); assert.deepEqual([s.t.rings.vault.changes.length, s.a.lock.ring.n], was, step); }
    await assert.rejects(s.a.askPaper(), Offline); s.t.cut = false; await open(); await STEPS['remove, a device'](s); assert.ok(!s.a.holders.some((h) => h.id === mine(s.other)));
  }
});
test('the first way in needs no lock, because there is none yet. A phone that has one is asked for it all the same', async () => {
  const t = new Town(), web = await t.open(new Browser()); await web.begin(t.server.invite()); assert.ok(await web.addPasskey(new Key())); assert.equal(web.told.at(-1)!.first, true); await assert.rejects(web.newPaper(), Shut);
  const bare = new Phone(); Object.assign(bare, { finger: 'gone', code: 'none' }); const open = await t.open(bare); await open.begin(t.server.invite()); assert.ok(await open.newPaper()); await open.wroteDown(); await assert.rejects(open.addPasskey(new Key()), Shut);
  const no = new Phone(); Object.assign(no, { finger: 'no', code: 'no' }); const phone = await t.open(no); await phone.begin(t.server.invite()); await assert.rejects(phone.addPasskey(new Key()), Shut); await assert.rejects(phone.addPasskey(new Key()), Shut); assert.deepEqual(kinds(phone), ['device']);
});
test('a new lock for sealed values, when the old one has gone, needs the finger as well: refused, both rings stay as they are', async () => {
  const t = new Town(), p = new Phone(), a = await t.open(p); await a.begin(t.server.invite()); await a.sealed(true); p.finger = 'gone'; await assert.rejects(a.sealed(), Shut); assert.equal(a.sealedGone, true);
  const now = () => encode([t.rings.vault.changes, t.rings.sealed.changes].map((r) => r.map((c) => c.sig))), before = now(); p.finger = 'no'; await assert.rejects(a.sealAnew(), Shut); assert.deepEqual(now(), before); p.finger = 'fits'; await a.sealAnew(); assert.notDeepEqual(now(), before);
});
test('who came and who went is on every device, with the hour each of them heard of it, and a device that comes later reads it too', async () => {
  const { t, a, other, paper } = await scene(false, true); t.time += DAY; await a.remove([a.holders.find((h) => h.kind === 'passkey')!.id]); const at = t.time; t.time += 2 * DAY; await other.refresh(); const line = other.told.at(-1)!;
  assert.deepEqual([line.did, line.who.map((x) => x.kind), line.by.id], ['remove', ['passkey'], mine(a)]); assert.ok(at - line.at < 900_000 && line.heard === t.time); assert.deepEqual(other.told.map((x) => x.n), a.told.map((x) => x.n));
  const late = await t.open(new Browser()); await late.enterWithPaper(paper); assert.deepEqual(late.told.slice(0, -1).map((x) => x.n), a.told.map((x) => x.n)); assert.equal(late.told.at(-2)!.heard, line.at);
});
test('a new key that nobody confirms: it lets a device in for a day, that is said everywhere, and then it ends by the clock of the server, with whatever it signed in', async () => {
  const { t, a, other, paper } = await scene(false, true); t.time += DAY; await a.finish(); assert.deepEqual(kinds(a).filter((k) => k.startsWith('paper')), ['paper'], 'the one from yesterday is gone, and any device takes it away'); assert.equal(a.told.at(-1)!.lapsed, true);
  const next = await a.newPaper(); await other.refresh(); const line = other.holders.find((h) => h.unsure)!; assert.equal(line.until! - line.since, DAY, 'listed on another device from the first moment'); assert.equal(other.told.at(-1)!.did, 'add');
  const guest = await t.open(new Browser()); assert.equal(await guest.enterWithPaper(next), true); await other.refresh(); assert.deepEqual([other.told.at(-1)!.did, other.told.at(-1)!.by.kind, other.told.at(-1)!.who[0].kind], ['add', 'paper', 'device'], 'its first use too'); assert.deepEqual(kinds(other).filter((k) => k.startsWith('paper')), ['paper', 'paper?'], 'and it confirmed nothing');
  // Nobody has taken it out yet: the server itself lets it in no more.
  t.time += DAY + 900_000; const late = await t.open(new Browser()); await assert.rejects(late.enterWithPaper(next), (e) => e instanceof Refused && e.why === 'unknown'); await assert.rejects(a.wroteDown()); await other.finish(); assert.ok(!other.holders.some((h) => h.unsure)); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), true);
});
test('the only key on paper does not end by itself while nothing else opens the vault: it may be all that somebody has', async () => {
  const t = new Town(), a = await t.open(new Phone()); await a.begin(t.server.invite()); const paper = await a.newPaper(); assert.equal(a.holders.at(-1)!.until, undefined); t.time += 30 * DAY; await a.finish(); assert.deepEqual(kinds(a), ['device', 'paper?']); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), true);
});
test('a device whose clock is a day wrong, either way: its changes carry the hour of the server, and no wait and no day is shorter for it', async () => {
  for (const off of [DAY, -DAY]) {
    const t = new Town(), a = await Account.open({ store: new MemoryStore(), seeds: new Browser(), transport: t.server.transport(), host: 'app.example', now: () => t.time + off }); await a.begin(t.server.invite());
    const paper = await a.newPaper(); await a.wroteDown(); assert.ok(Math.abs(a.now() - t.time) < 1000, 'put right by the first answer'); assert.ok(Math.abs(a.holders.find((h) => h.kind === 'paper')!.since - t.time) <= 900_000);
    await a.askPaper(); assert.ok(Math.abs(a.asked!.from - t.time - 3 * DAY) <= 900_000); t.time += 2 * DAY + DAY / 2; await assert.rejects(a.newPaper(), Shut); t.time += DAY; await a.newPaper(); await a.wroteDown(); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), false);
  }
});
test('a key that is made at the moment it is stopped: one of the two stands, on the server and in what each device says', async () => {
  let made = 0, stopped = 0;
  for (let i = 0; i < 12; i++) {
    const { t, a, other } = await scene(true, true); await a.askPaper(); await other.refresh(); t.time += 3 * DAY + 900_000; await a.refresh(); await other.refresh();
    const pause = (n: number) => new Promise((r) => { setTimeout(r, n); }), [key, stop] = await Promise.all([a.newPaper().then(() => true, () => false), pause([0, 5, 15, 25, 40, 80][i % 6]).then(() => other.stopPaper())]);
    const there = [...t.rings.vault.ring!.members.values()].filter((m) => m.kind === 'paper' && t.rings.vault.ring!.unsure.includes(m.id) && t.rings.vault.ring!.since.get(m.id)! * 900_000 > t.time - DAY).length === 1;
    assert.deepEqual([key, stop], [there, !there], `round ${i}`); if (there) made++; else stopped++; await a.refresh(); assert.equal(a.asked, undefined); await assert.rejects(a.newPaper(), Shut);
  }
  assert.ok(made > 0 && stopped > 0, `${made} made, ${stopped} stopped: this proves little about the other order`);
});
test('what changed while the line to a device was down is heard with the first word on the next line', async () => {
  const { a, other } = await scene(true, true), heard: (number | undefined)[] = []; await other.refresh(); let hush = other.listen((_, ring) => { heard.push(ring); }); await a.askPaper(); assert.equal(heard.at(-1), a.lock.ring.n); hush();
  await a.stopPaper(); assert.notEqual(heard.at(-1), a.lock.ring.n); hush = other.listen((_, ring) => { heard.push(ring); }); await new Promise((r) => { setImmediate(r); }); assert.equal(heard.at(-1), a.lock.ring.n); assert.ok(a.lock.ring.n > other.lock.ring.n); hush();
});
test('somebody makes the first key on paper at an open device and does not confirm it: elsewhere it lets them in as a guest and no further, and the owner stays', async () => {
  for (const theirs of [new Browser(), new Phone()]) for (const seeds of [new Browser(), Object.assign(new Phone(), { finger: 'gone', code: 'none' }) as Phone]) {
    const t = new Town(), a = await t.open(seeds); await a.begin(t.server.invite()); const left = await a.newPaper(); const b = await t.open(theirs); assert.equal(await b.enterWithPaper(left), true); assert.equal(b.guest, true); assert.equal(t.rings.vault.ring!.guests.size, 1);
    await b.unlock(left); for (const go of [() => b.remove([mine(a)]), () => b.newPaper(), () => b.addPasskey(new Key())]) { await assert.rejects(go(), Shut); await b.unlock(left); } await assert.rejects(b.wroteDown()); b.shut(); for (const go of [() => b.remove([mine(a)]), () => b.newPaper(), () => b.addPasskey(new Key())]) await assert.rejects(go(), Shut, 'with its own finger neither');
    await a.refresh(); assert.ok(a.holders.some((h) => h.me)); assert.equal(a.told.at(-1)!.by.kind, 'paper');
    // The owner is as free as before: no lock was there, and none is asked for.
    await a.remove([mine(b), a.holders.find((h) => h.unsure)!.id]); assert.deepEqual(kinds(a), ['device']); assert.ok(await a.addPasskey(new Key())); await assert.rejects(b.refresh());
  }
});
test('whoever asks and stops over and over pushes nobody out of the list of who came', async () => {
  const { t, a, other, paper } = await scene(true, true); await a.unlock(paper); await a.addPasskey(new Key()); a.shut(); const came = () => a.told.filter((x) => x.did === 'add').map((x) => x.n), was = came(); assert.ok(was.length >= 5);
  for (let i = 0; i < 60; i++) { await a.askPaper(); await a.stopPaper(); } assert.deepEqual(came(), was); const line = a.told.filter((x) => x.did === 'ask' || x.did === 'stop'); assert.deepEqual(line.map((x) => [x.did, x.times]), [['stop', 60]]);
  // Stopped by another device is a line of its own, and stays one.
  for (let i = 0; i < 12; i++) { await a.askPaper(); await other.stopPaper(); await a.refresh(); } assert.deepEqual(came(), was); assert.equal(a.told.filter((x) => x.times).length, 1); await other.refresh(); assert.deepEqual(other.told.map((x) => x.n), a.told.map((x) => x.n)); void t;
  // Nor do keys that are made and made again.
  const u = new Town(), one = await u.open(new Browser()); await one.begin(u.server.invite()); const guest = await u.open(new Browser()); await guest.enterWithPaper(await one.newPaper()); await one.refresh();
  for (let i = 0; i < 45; i++) { if (i % 4 === 0) u.time += DAY; await one.newPaper(); } assert.ok(one.told.some((x) => x.did === 'add' && x.who[0].id === mine(guest)));
});
test('a browser in which nothing opens the sealed values any more begins a new lock with the key on paper, and only with it', async () => {
  const { t, a, paper, key } = await scene(true, true), pass = a.holders.find((h) => h.kind === 'passkey')!.id; assert.equal(a.sealedGone, false); await a.askPaper(); t.time += 3 * DAY + 900_000; const next = await a.newPaper(); await a.wroteDown(); await a.unlock(next); await a.remove([pass]); a.shut();
  // The second device of the scene is a phone that has a key of its own to them, so not all is lost before it goes too.
  assert.equal(a.sealedGone, false); await a.sealAnew(); await a.unlock(next); await a.remove([a.holders.find((h) => h.kind === 'device' && !h.me)!.id]); a.shut(); assert.equal(a.sealedGone, true);
  const now = () => encode([t.rings.vault.changes, t.rings.sealed.changes].map((r) => r.map((c) => c.sig))), before = now(); await assert.rejects(a.sealAnew(), Shut); await a.unlock(paper); await assert.rejects(a.sealAnew(), Shut); assert.equal(await a.unlock(key.answer()), false); await assert.rejects(a.sealAnew(), Shut); assert.deepEqual(now(), before);
  assert.equal(await a.unlock(next), true); await a.sealAnew(); assert.equal(a.sealedGone, false); a.shut(); await assert.rejects(a.sealed(), Shut); assert.equal(await a.unlock(next), true); await a.sealed(true); assert.deepEqual(kinds(a), ['device', 'paper']);
  const phone = await t.open(new Phone()); await phone.enterWithPaper(next); assert.equal(phone.opensSealed, true, 'whoever comes in with that key opens them too');
});

// ---- a new key for everybody ----

/** The other device of the scene is a phone that is nobody's guest. It takes a key on paper out by the rules, and writes noise where others would find the new key. `spoil`: whose place. */
async function hostile(s: Scene, spoil: (id: string) => boolean, how: 'noise' | 'lost' = 'noise'): Promise<void> {
  const { rekey, follows, signed } = await import('../../crypto/src/ring.ts'), r = s.other.lock.ring, me = mine(s.other), left = s.other.holders.find((h) => h.unsure)!.id, h = await holder(theirs.get(s.other)!.kept.vault!);
  const k = await rekey(r.ring, r.epoch + 1, how === 'lost' ? rand(32) : s.other.lock.key, [...r.members.values()].filter((m) => m.id !== left)); for (const id of Object.keys(k.part.wraps)) if (spoil(id)) k.part.wraps[id] = { enc: b64(rand(1120)), ct: b64(rand(48)) };
  assert.deepEqual(await s.other.call('ringAdd', { vault: [signed({ ...follows(r, me, s.t.time), kind: 'remove', ids: [left], ...k.part }, h)], sealed: [] }), {});
}
test('a new key that does not open here: the device keeps the old one, says who signed it, and takes up nothing of it', async () => {
  for (const web of [true, false]) for (const how of ['noise', 'lost'] as const) {
    const s = await scene(web, true), { a, other, store } = s, was = [a.lock.ring.n, a.lock.epoch]; await other.refresh(); await hostile(s, (id) => how === 'noise' && id === mine(a), how);
    for (let i = 0; i < 2; i++) await assert.rejects(a.refresh(), (e) => e instanceof Strange && e.by === mine(other)); assert.deepEqual([a.lock.ring.n, a.lock.epoch, a.strange], [...was, mine(other)]);
    const again = await s.t.open(s.seeds, store); assert.deepEqual([again.lock.epoch, again.strange], [was[1], mine(other)], 'also after a restart, and without a connection'); await assert.rejects(again.finish().then(() => again.refresh()), Strange);
  }
});
test('a new key that opens here is taken up, with the rest of what changed, and no word is said', async () => {
  const s = await scene(true, true); await s.other.refresh(); await s.other.remove([s.other.holders.find((h) => h.unsure)!.id]); await s.a.refresh(); assert.deepEqual([s.a.strange, s.a.lock.epoch], [undefined, s.other.lock.epoch]);
});
test('a browser replaces its key on paper: the new one takes the old one out itself, and where it is not at hand any more the lock does at its next opening', async () => {
  for (const restart of [false, true]) {
    const s = await scene(true, true), { t, seeds, store, paper } = s; let { a } = s; await a.unlock(paper); const next = await a.newPaper(); a.shut();
    if (restart) { t.cut = true; await a.wroteDown().catch(() => { /* remembered */ }); assert.equal(a.remembered, true); t.cut = false; a = await t.open(seeds, store); await a.finish(); assert.deepEqual(kinds(a).filter((k) => k.startsWith('paper')), ['paper', 'paper'], 'both are good until then'); await a.unlock(next); } else await a.wroteDown();
    assert.deepEqual(kinds(a).filter((k) => k.startsWith('paper')), ['paper']); assert.equal(await (await t.open(new Phone())).enterWithPaper(paper), false); assert.equal(await (await t.open(new Browser())).enterWithPaper(next), true);
  }
});
test('browsers alone: a key on paper that nobody confirmed ends for everybody after its day, though none of them takes it out by itself', async () => {
  const t = new Town(), a = await t.open(new Browser()), key = new Key(); await a.begin(t.server.invite()); await a.addPasskey(key); await a.unlock(key.answer()); const left = await a.newPaper(); a.shut(); const b = await t.open(new Browser()); await b.enterWithPasskey(key);
  t.time += DAY + 900_000; await b.finish(); assert.equal(t.rings.vault.ring!.unsure.length, 1, 'it stands there still'); for (const x of [a, b]) { assert.ok(!x.holders.some((h) => h.kind === 'paper')); assert.deepEqual([x.told.at(-1)!.did, x.told.at(-1)!.lapsed], ['remove', true]); }
  await assert.rejects((await t.open(new Browser())).enterWithPaper(left)); await b.unlock(key.answer()); assert.equal(t.rings.vault.ring!.unsure.length, 0, 'and goes with the next lock that is opened'); assert.equal(b.told.filter((x) => x.lapsed).length, 1);
});
test('a guest waits seven days, and only while no other device of hers is in use; one tap there makes it her own', async () => {
  for (const seeds of [new Browser(), new Phone()]) {
    const { t, a, left } = await scene(false, true), b = await t.open(seeds); await b.enterWithPaper(left); await a.refresh(); assert.deepEqual([b.guest, a.holders.find((h) => h.id === mine(b))!.guest], [true, true]);
    await assert.rejects(b.askPaper(), (e) => e instanceof Refused && e.why === 'near'); assert.equal(b.asked, undefined); await assert.rejects(b.vouch(mine(b), number(b, mine(b))), Shut);
    (theirs.get(a) as Phone).code = 'no'; (theirs.get(a) as Phone).finger = 'no'; await assert.rejects(a.vouch(mine(b), number(b, mine(b))), Shut, 'the phone asks for its lock'); (theirs.get(a) as Phone).finger = 'fits'; const wrong = a.holders.find((h) => h.me)!.number; await assert.rejects(a.vouch(mine(b), wrong), (e) => e instanceof NotThat && !e.alike); await a.vouch(mine(b), number(b, mine(b))); await b.refresh(); assert.equal(b.guest, false); if (seeds instanceof Phone) assert.ok(await b.addPasskey(new Key()));
  }
});
test('the only device is lost for good: the guest waits seven days after nobody has used another for a month', async () => {
  const t = new Town(), a = await t.open(new Browser()); await a.begin(t.server.invite()); const left = await a.newPaper(), b = await t.open(new Browser()); await b.enterWithPaper(left); await assert.rejects(b.askPaper(), Refused); t.time += 36 * DAY; await b.askPaper(); assert.equal(b.asked!.from - t.time > 6.9 * DAY, true);
  t.time += 3 * DAY + 900_000; assert.equal(b.asked!.ready, false); await assert.rejects(b.newPaper(), Shut); t.time += 4 * DAY; const next = await b.newPaper(); await b.wroteDown(); await b.unlock(next); await b.remove([mine(a)]); assert.deepEqual(kinds(b), ['device', 'paper']);
});
test('a server that lets a guest wait although another device is in use is not believed by that device', async () => {
  for (const lately of [true, false]) {
    const { t, a, left } = await scene(false, true), b = await t.open(new Browser()); await b.enterWithPaper(left); await a.refresh(); const [space] = [...t.server.spaces.values()];
    // It forgets who has been here, as a server would that helps somebody.
    const forget = () => { for (const [k, x] of [...space.sessions]) if (x.member !== mine(b)) space.sessions.delete(k); space.sent.clear(); };
    if (!lately) t.time += 40 * DAY; forget(); await b.askPaper(); t.time += 7 * DAY + 900_000; forget(); await b.newPaper(); const was = a.lock.ring.n;
    if (lately) { await assert.rejects(a.refresh(), /did not wait/); assert.equal(a.lock.ring.n, was); } else { await a.refresh(); assert.ok(a.lock.ring.n > was, 'it was away for longer itself'); }
  }
});
test('a device signs in anew now and then, so that the server knows it has been here', async () => {
  const { t, a } = await scene(false, true), since = () => Math.max(...[...[...t.server.spaces.values()][0].sessions.values()].filter((x) => x.member === mine(a)).map((x) => x.since)); await a.refresh(); const first = since(); t.time += 4 * DAY; await a.refresh(); assert.equal(since(), first); t.time += 2 * DAY; await a.refresh(); assert.equal(since(), t.time);
});
test('a new key that leaves out only the passkey and the key on paper: nobody sees it until one of them is used, and then it is said and mended', async () => {
  const s = await scene(true, true), { a, other, paper, key } = s, id = (k: string) => a.holders.find((h) => h.kind === k && !h.unsure)!.id, was = { paper: id('paper'), passkey: id('passkey') }; await other.refresh(); await hostile(s, (x) => x === was.paper || x === was.passkey); await a.refresh(); assert.deepEqual([a.strange, a.hollow], [undefined, undefined]);
  assert.equal(await a.unlock(key.answer()), true); assert.equal(a.hollow, was.passkey); assert.equal(await a.unlock(paper), true); assert.equal(a.hollow, was.paper); const next = await a.newPaper(); await a.wroteDown(); assert.equal(a.hollow, undefined); s.t.time += DAY; assert.equal(await (await s.t.open(new Browser())).enterWithPaper(next), true); await a.unlock(next); assert.equal(a.hollow, undefined);
});
test('not mine: everybody who came in with that key goes with it, and who was said to be hers stays', async () => {
  const { t, a, left } = await scene(false, true); t.time += 1; const all = await Promise.all([1, 2, 3].map(() => t.open(new Browser()))); for (const x of all) { await x.enterWithPaper(left); await a.refresh(); } await a.vouch(mine(all[2]), number(all[2], mine(all[2])));
  assert.equal(a.unanswered.length, 2); await a.remove([mine(all[0])]); assert.deepEqual([a.unanswered.length, a.holders.some((h) => h.unsure)], [0, false]); for (const x of all.slice(0, 2)) await assert.rejects(x.refresh()); await all[2].refresh(); assert.equal(all[2].guest, false);
});
test('two devices with the same digits: neither is taken for hers', async () => {
  // One pair of keys and many ids: somebody who chooses the id finds a pair soon.
  const { t, a, left } = await scene(false, true), { add, memberEntry, newMemberId, paperHolder, parseRecovery, numberOf } = await import('@vidura/crypto'), h = await holder(), seen = await paperHolder(parseRecovery(left)!, 'vault'), by = a.holders.find((x) => x.unsure)!.id, ring = () => t.rings.vault.ring!; const had = new Map<string, string>(); let pair: string[] = [];
  for (let i = 0; i < 200_000 && !pair.length; i++) { const id = newMemberId(), n = numberOf(ring(), { id, role: 'owner', kind: 'device', sign: b64(h.signPub), kem: b64(h.kemPub), accept: '' }); if (had.has(n)) pair = [had.get(n)!, id]; had.set(n, id); } assert.equal(pair.length, 2);
  const guest = await t.open(new Browser()); await guest.enterWithPaper(left); let { ring: r } = guest.lock; const { apply } = await import('@vidura/crypto'), ops = []; for (const id of pair) { const op = await add(r, seen, by, guest.lock.key, memberEntry(r.ring, h, 'device', id), { at: t.time }); ops.push(op); r = apply(r, op); }
  const s = [...t.server.spaces.values()][0]; s.rings.vault.ring = r; s.rings.vault.changes.push(...ops); await a.refresh(); for (const id of pair) await assert.rejects(a.vouch(id, number(a, id)), (e) => e instanceof NotThat && e.alike);
});
/** A vault with a change in it that the rules of today refuse, as an older version could write one. The device and the server both hold it. */
async function begunEarly(which: 'vault' | 'sealed') {
  const { follows, signed } = await import('../../crypto/src/ring.ts'), { opHash } = await import('../../crypto/src/rules.ts'), s = await scene(false, true), { t, store, seeds } = s;
  const kept = unpackRing(store.slot(`ring.${which}`)!), h = await holder((which === 'vault' ? seeds : s.seeds).kept[which]!), me = [...kept.members.values()].find((m) => m.kind === 'device' && m.sign === b64(h.signPub))!.id;
  const change = signed({ ...follows(kept, me, t.time), kind: 'sure', ids: ['nobody'] }, h), head = opHash(change), ring = { ...kept, n: kept.n + 1, head, heads: [...kept.heads, b64(head)] };
  assert.throws(() => apply(kept, change, which)); t.rings[which].changes.push(change); t.rings[which].ring = ring; store.write({ slots: { [`ring.${which}`]: packRing(ring) } }); return { ...s, change, a: await t.open(seeds, store) };
}
test('a vault begun under older rules, which refuses every new device, is known on a device that is in, once, and after a restart too', async () => {
  for (const which of ['vault', 'sealed'] as const) {
    const { t, a, store, seeds, paper } = await begunEarly(which); assert.equal(a.early, false, 'not looked at yet'); await assert.rejects((await t.open(new Phone())).enterWithPaper(paper), 'a new device is refused');
    t.cut = true; await assert.rejects(a.asNew(), Offline); assert.equal(a.early, false); t.cut = false; assert.equal(await a.asNew(), true); assert.equal(a.early, true, which); assert.equal(await a.asNew(), false, 'once is enough'); assert.equal((await t.open(seeds, store)).early, true);
  }
  const { a } = await scene(false, true); assert.equal(await a.asNew(), true); assert.equal(a.early, false, 'a vault of today'); assert.equal(await a.asNew(), false);
});
test('a server that hands out other changes than those this device holds cannot have a good vault taken for an early one', async () => {
  const { t, a } = await scene(false, true); await a.refresh(); const { changes } = t.rings.vault, bent = (i: number) => changes.map((c, n) => n === i ? { ...c, sig: c.sig.map((x, k) => k ? x : x ^ 1) } : c);
  for (const lie of [bent(0), bent(1), bent(changes.length - 1), changes.slice(1), changes.slice(0, -1), [], [...changes].reverse()]) { t.rings.vault.changes = lie; assert.equal(await a.asNew(), false); assert.equal(a.early, false); }
  t.rings.vault.changes = changes; const inner = t.rings.sealed.changes; t.rings.sealed.changes = inner.map((c) => ({ ...c, sig: c.sig.map((x) => x ^ 1) })); assert.equal(await a.asNew(), false); assert.equal(a.early, false);
  t.rings.sealed.changes = inner; assert.equal(await a.asNew(), true); assert.equal(a.early, false);
});
