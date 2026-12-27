// A device can be stopped between any two writes: the battery ends, the app is killed, the disk is full, the network goes. Here every step that
// changes a key, a ring or a note at the door is stopped at every place there is, before and after each write and each call, on this device and on
// the other. After that the app is opened again with what is on the disk, and the person must find a way in without help.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Bytes, type PRF_INPUT, type PasskeyAnswer, type Passkeys, type Which, hash, newLinkSecret, rand } from '@vidura/crypto';
import { type Change, packChange } from '@vidura/core';
import { Account, type Seeds, Shut, Sync } from '../src/index.ts';
import { MemoryServer } from '../src/memory.ts';
import { tagOf } from '../src/merge.ts';
import { Offline } from '../src/protocol.ts';
import type { Write } from '../src/store.ts';
import { Disk } from './disk.ts';

class Stopped extends Error {}
/** Counts the places where one device can be stopped, and stops it at one of them for good: a process that has ended writes nothing more. */
class Life { at = 0; stop = Infinity; over = false;
  step(): void { if (this.over) throw new Stopped(); if (this.at++ === this.stop) { this.over = true; throw new Stopped(); } }
}
class Place extends Disk { life = new Life();
  override write(w: Write): void { this.life.step(); super.write(w); this.life.step(); }
  /** The app is opened again. */
  again(): Place { const p = new Place(this.copy()); Object.assign(p, { recs: this.recs, log: this.log, rest: this.rest }); return p; } }
class Wallet implements Seeds { seeds = new Map<Which, Bytes>(); life = new Life(); bare: boolean; drop?: (w: 'sealed') => Promise<void>;
  constructor(bare = false) { this.bare = bare; if (bare) this.drop = async (w) => { this.life.step(); this.seeds.delete(w); this.life.step(); }; }
  async prove() { this.life.step(); return 'yes' as const; }
  async load(w: Which) { this.life.step(); return this.seeds.get(w) ?? null; }
  async save(w: Which, s: Bytes) { this.life.step(); this.seeds.set(w, s); this.life.step(); } }
class Passkey implements Passkeys { secret = rand(32); vault: Bytes | null = null;
  answer(): PasskeyAnswer { return { credential: rand(16), host: 'app.example', vault: this.vault!, prf: { vault: hash(new Uint8Array([...this.secret, 1])), sealed: hash(new Uint8Array([...this.secret, 2])) } }; }
  async create(vault: Bytes) { this.vault = vault; return this.answer(); } async get(input: typeof PRF_INPUT) { void input; return this.vault ? this.answer() : null; } }

class Town {
  time = 1_797_000_000_000; server = new MemoryServer(() => this.time);
  async device(disk = new Place(), wallet = new Wallet(), stop = Infinity) {
    const life = new Life(); life.stop = stop; disk.life = life; wallet.life = life;
    const transport = this.server.transport(() => { life.step(); }), account = await Account.open({ store: disk, seeds: wallet, transport, host: 'app.example', wait: async (ms) => { this.time += ms / 4; if (life.over) throw new Stopped(); await new Promise((d) => { setTimeout(d, ms / 1000); }); } });
    const { core, merge } = disk.open(tagOf(account.dev), () => this.time), sync = new Sync({ store: disk, merge, account, now: () => this.time });
    return { account, sync, core, disk, wallet, life, say: (id: string) => { const c: Change = core.commit('me', [{ id, role: 'note', name: '', by: 'me', via: 'said', text: id } as never]); sync.add([{ at: c.at, change: packChange(c) }]); }, hears: () => [...core.things()].map((t) => t.id).sort() };
  }
  again(d: Dev): Promise<Dev> { return this.device(d.disk.again(), d.wallet); }
  get space() { return [...this.server.spaces.values()][0]; }
}
type Dev = Awaited<ReturnType<Town['device']>>;
interface Scene { t: Town; one: Dev; two: Dev; paper: string; key: Passkey }
/** A phone with a word of its own, a paper key that was written down, a passkey, and a second device that is not in yet and has a word of its own too. */
async function scene(bare = false): Promise<Scene> {
  const t = new Town(), one = await t.device(), two = await t.device(new Place(), new Wallet(bare)), key = new Passkey(); one.say('one'); await one.account.begin(t.server.invite()); await one.sync.round();
  const paper = await one.account.newPaper(); await one.account.wroteDown(); await one.account.addPasskey(key); await one.sync.round(); two.say('two'); t.time += 86_400_000; return { t, one, two, paper, key };
}
/** Everyone works, everyone hears everyone, and nobody is in the ring twice. */
async function whole(s: Scene, devices: Dev[], words: string[], what: string): Promise<void> {
  for (let i = 0; i < 3; i++) for (const d of devices) await d.sync.round();
  for (const d of devices) assert.deepEqual([d.hears(), d.sync.fault, d.sync.waiting], [words, null, 0], what);
  assert.equal(new Set(devices.map((d) => d.account.dev)).size, devices.length, what);
}
/** Run `step` again and again on a fresh scene, stopped one place later each time, until it goes through. `check` looks at what the stop left behind. */
async function everywhere(least: number, make: () => Promise<Scene>, who: (s: Scene) => Dev, step: (s: Scene) => Promise<unknown>, check: (s: Scene, what: string) => Promise<void>): Promise<void> {
  for (let k = 0; ; k++) {
    const s = await make(), d = who(s); d.life.at = 0; d.life.stop = k; let through = true;
    try { await step(s); } catch (e) { through = false; if (!d.life.over) throw e; }
    if (d.life.over) through = false;                                   // a step may go on where only a tidying write was stopped
    d.life.stop = Infinity; await check(s, `stopped at ${k}${through ? ', which is the end' : ''}`);
    if (through) { assert.ok(k >= least, `only ${k} places: this proves little`); return; }
  }
}
const both = async (s: Scene, a: () => Promise<Dev>, b: () => Promise<Dev>, what: string) => whole(s, [await a(), await b()], ['one', 'two'], what);

test('coming in with the paper key', () => everywhere(12, scene, (s) => s.two, (s) => s.two.account.enterWithPaper(s.paper), async (s, what) => {
  const two = await s.t.again(s.two); if (!two.account.vault) assert.equal(await two.account.enterWithPaper(s.paper), true, what);
  await both(s, async () => s.one, async () => two, what); assert.equal(two.account.holders.filter((h) => h.kind === 'device').length, 2, `${what}: let in once, not twice`);
  try { await two.account.sealed(); } catch (e) { assert.ok(e instanceof Shut, what); assert.equal(await two.account.unlock(s.paper), true); two.account.shut(); await two.account.sealed(); }
}));
test('coming in with a passkey, in a browser', () => everywhere(8, () => scene(true), (s) => s.two, (s) => s.two.account.enterWithPasskey(s.key), async (s, what) => {
  const two = await s.t.again(s.two); if (!two.account.vault) assert.equal(await two.account.enterWithPasskey(s.key), true, what);
  await both(s, async () => s.one, async () => two, what); assert.equal(two.account.holders.filter((h) => h.kind === 'device').length, 2, what);
}));
/** Two devices meet. When one is stopped, the other does not wait for ever: the person goes away. */
async function meet(s: Scene): Promise<void> {
  const secret = newLinkSecret(), stop = new AbortController(), end = <T>(p: Promise<T>) => p.catch((e: unknown) => { stop.abort(); throw e; });
  const [old, fresh] = await Promise.all([end(s.one.account.linkOther(secret, stop.signal)), end(s.two.account.linkHere(secret, stop.signal))].map((p) => p)) as [Awaited<ReturnType<Account['linkOther']>>, Awaited<ReturnType<Account['linkHere']>>];
  assert.equal(old.digits, fresh.digits); await Promise.all([end(old.letIn()), end(fresh.come())]);
}
const linked = async (s: Scene, what: string) => {
  await new Promise((d) => { setImmediate(d); }); s.one = await s.t.again(s.one); s.two = await s.t.again(s.two); if (!s.two.account.vault) await meet(s);
  await both(s, async () => s.one, async () => s.two, what); assert.equal(s.two.account.holders.filter((h) => h.kind === 'device').length, 2, `${what}: let in once, not twice`);
};
test('linking, when the new device is stopped', () => everywhere(18, scene, (s) => s.two, async (s) => { try { await meet(s); } catch (e) { if (!s.two.life.over) throw e; } }, linked));
test('linking, when the device that is in is stopped', () => everywhere(12, scene, (s) => s.one, async (s) => { try { await meet(s); } catch (e) { if (!s.one.life.over) throw e; } }, linked));

test('a paper key: whatever the person saw counts, and what nobody saw does not', async () => {
  for (const kept of [false, true]) await everywhere(kept ? 12 : 7, scene, (s) => s.one, async (s) => { const old = s.paper; s.paper = ''; const text = await s.one.account.newPaper(); s.paper = text; (s as { old?: string }).old = old; if (kept) await s.one.account.wroteDown(); else s.paper = ''; (s as { seen?: string }).seen = text; }, async (s, what) => {
    s.one = await s.t.again(s.one); await s.one.sync.round(); const { old, seen } = s as { old?: string; seen?: string }, sure = s.one.account.holders.filter((h) => h.kind === 'paper' && !h.unsure); assert.equal(sure.length, 1, what);
    // One of the two papers on the table opens the records, and the one that counts is one that she has.
    const works: string[] = []; for (const p of new Set([old, seen])) if (p && await (await s.t.device()).account.enterWithPaper(p)) works.push(p);
    if (old && seen) assert.ok(works.length >= 1, what);
    assert.ok(s.t.server.papers.size <= s.one.account.holders.filter((h) => h.kind === 'paper').length + 1, `${what}: no more notes at the door than keys, but for one`);
  });
});
test('the very first paper key: until it is written down, this device is still alone', () => everywhere(9, async () => {
  const t = new Town(), one = await t.device(), two = await t.device(); one.say('one'); await one.account.begin(t.server.invite()); await one.sync.round(); two.say('two'); return { t, one, two, paper: '', key: new Passkey() };
}, (s) => s.one, async (s) => { s.paper = await s.one.account.newPaper(); await s.one.account.wroteDown(); }, async (s, what) => {
  s.one = await s.t.again(s.one); await s.one.sync.round(); const ring = s.t.space.rings.vault.ring!, counts = [...ring.members.values()].some((m) => m.kind === 'paper' && !ring.unsure.includes(m.id));
  assert.equal(s.one.account.alone, !counts, what); if (counts) assert.ok(s.paper, `${what}: it counts, and nobody ever saw it`);
  if (s.one.account.alone) { s.paper = await s.one.account.newPaper(); await s.one.account.wroteDown(); }
  assert.equal(s.one.account.alone, false, what); assert.equal(await s.two.account.enterWithPaper(s.paper), true, what); await both(s, async () => s.one, async () => s.two, what);
}));
test('a copy that takes a number of its own', () => everywhere(9, async () => {
  const s = await scene(), wallet = new Wallet(); wallet.seeds = new Map(s.one.wallet.seeds); s.two = await s.t.device(s.one.disk.again(), wallet); s.two.say('two'); return s;
}, (s) => s.two, (s) => s.two.account.renew(true), async (s, what) => {
  s.two = await s.t.again(s.two); if (s.two.account.dev === s.one.account.dev) await s.two.account.renew(true); await both(s, async () => s.one, async () => s.two, what);
  assert.equal(s.two.account.holders.filter((h) => h.kind === 'device').length, 2, `${what}: one number more, not two`);
}));
test('taking a device out', () => everywhere(5, async () => { const s = await scene(); await s.two.account.enterWithPaper(s.paper); await both(s, async () => s.one, async () => s.two, 'before'); return s; }, (s) => s.one, (s) => s.one.account.remove([s.two.account.holders.find((h) => h.me)!.id]), async (s, what) => {
  s.one = await s.t.again(s.one); const id = s.two.account.holders.find((h) => h.me)!.id; assert.equal(await s.one.account.remove([id]), true, what); await s.one.sync.round(); await assert.rejects(s.two.sync.round(), what);
  const { vault, sealed } = s.t.space.rings; for (const r of [vault, sealed]) assert.equal([...r.ring!.members.keys()].some((x) => x.startsWith(id)), false, what); await s.one.account.sealed(true);
}));
test('starting: the invite is spent, and the vault is this device\'s whatever happens', () => everywhere(5, async () => {
  const t = new Town(), one = await t.device(); one.say('one'); return { t, one, two: one, paper: t.server.invite(), key: new Passkey() };
}, (s) => s.one, (s) => s.one.account.begin(s.paper), async (s, what) => {
  s.one = await s.t.again(s.one); await s.one.account.sealed(true).catch(() => { if (!s.one.account.vault) throw new Error(what); });      // something was sealed before she tried again
  await s.one.account.begin(s.paper); await whole(s, [s.one], ['one'], what); assert.equal(s.t.server.spaces.size, 1);
  const { vault, sealed } = s.t.space.rings; assert.equal(vault.ring!.sealed, sealed.ring?.ring ?? null, what); await s.one.account.sealed(true); await s.one.account.newPaper(); await s.one.account.wroteDown(); assert.equal(s.one.account.alone, false, what);
}));
test('the first start of all, and the first sealed value', async () => {
  for (let k = 0; ; k++) {
    const t = new Town(), disk = new Place(), wallet = new Wallet(); let through = false;
    try { const d = await t.device(disk, wallet, k); await d.account.sealed(true); through = !d.life.over; } catch (e) { if (!(e instanceof Stopped || e instanceof Shut)) throw e; }
    const d = await t.device(disk.again(), wallet); d.say('one'); await d.account.sealed(true); await d.account.begin(t.server.invite()); await d.sync.round(); await d.account.sealed(true); assert.equal(d.sync.waiting, 0, `stopped at ${k}`);
    if (through) { assert.ok(k > 6); return; }
  }
});
test('a phone whose fingerprints changed comes back to its sealed values', () => everywhere(6, async () => {
  const s = await scene(); s.one.wallet.seeds.set('sealed', rand(32)); await assert.rejects(s.one.account.sealed(), Shut); return s;
}, (s) => s.one, (s) => s.one.account.unlock(s.paper), async (s, what) => {
  s.one = await s.t.again(s.one); try { await s.one.account.sealed(true); } catch (e) { assert.ok(e instanceof Shut, what); assert.equal(await s.one.account.unlock(s.paper), true, what); s.one.account.shut(); await s.one.account.sealed(true); }
  assert.equal([...s.t.space.rings.sealed.ring!.members.keys()].filter((x) => x.startsWith(s.one.account.holders.find((h) => h.me)!.id)).length, 1, what);
}));
test('a network that drops is the same as being stopped, and the same step works again in the same start', async () => {
  for (const after of [false, true]) for (let k = 0; k < 8; k++) {
    const s = await scene(), dead = s.t.server.transport(() => {}); void dead; let n = 0; const cut = s.t.server.transport((_c, _b, a) => { if (a === after && n++ === k) throw new Offline('cut'); });
    const disk = new Place(), wallet = new Wallet(), account = await Account.open({ store: disk, seeds: wallet, transport: cut, host: 'app.example', wait: async () => {} });
    for (let tries = 0; !account.vault; tries++) { assert.ok(tries < 3, `cut at ${k}`); try { await account.enterWithPaper(s.paper); } catch (e) { assert.ok(e instanceof Offline); } }
    assert.equal(account.holders.filter((h) => h.kind === 'device').length, 2, `cut at ${k}`);
  }
});
