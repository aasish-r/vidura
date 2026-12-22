// Who may open this vault, and this device's place in it: starting, signing in, a passkey, a paper key, linking a laptop,
// taking a lost phone out. Everything here is a change to a keyring (see @vidura/crypto); this file does the errands.
//
// There are two rings. `vault` opens the records. `sealed` opens the few values behind a fingerprint, and has the same
// holders under the same ids. It is made with the first sealed value, or before the first second holder, whichever is sooner,
// so that a holder who joins the vault can always join both.
import {
  type Bytes, type Holder, type Kind, Lock, type Member, NewerKey, PRF_INPUT, type PasskeyAnswer, type Passkeys, type Ring, type Sealed, type Signed, type Which, add, apply, b64, commitment, create, digits, holder, kept, lockValue,
  mailboxName, memberEntry, memberOf, newDeviceSeed, newRecoverySecret, openNote, openValue, packRing, paperHolder, paperName, paperNote, parseRecovery, passkeyHolder, rand, readPaperNote, recoveryText, remove, replay,
  sealNote, signIn, text, unpackRing, utf8,
} from '@vidura/crypto';
import { decode, encode } from './cbor.ts';
import { tagOf } from './merge.ts';
import { type Call, type In, type No, type Out, SignedOut, TIMES, type Transport, type Why, isNo } from './protocol.ts';
import type { Store } from './store.ts';

/** Where this device's two seeds live: the Android Keystore, or IndexedDB (lockSeed in @vidura/crypto). */
export interface Seeds {
  /** 'sealed' asks for a fingerprint. null: there is none here, or the person said no. */
  load(which: Which): Promise<Bytes | null>;
  save(which: Which, seed: Bytes): Promise<void>;
  /** Only where no fingerprint can guard a key: in a browser. Takes the sealed seed away for good. See "a bare device" below. */
  drop?(which: 'sealed'): Promise<void>;
}
export interface Setup { store: Store; seeds: Seeds; transport: Transport; /** The app's full host name. */ host: string; wait?: (ms: number) => Promise<void> }

/** The vault has gone: "Forget everything" was said on another device. */
export class Forgotten extends Error {}
/** This device is no longer in the ring. It may keep what it has, and can fetch nothing. */
export class Removed extends Error {}
export class Refused extends Error { readonly why: Why; constructor(why: Why) { super(why); this.why = why; } }
/** Nobody answered in time, or the notes do not fit together. Start again with a new code. */
export class LinkFailed extends Error {}
/** This device belongs to a vault, and its own key has gone. What it holds is untouched. */
export class KeyLost extends Error {}
/** The sealed values stay shut: no fingerprint was given, or this device was never let in. */
export class Shut extends Error {}

/** One line of "Who can open this". Names are the app's: it keeps them as records, by `id`. */
export interface HolderLine { id: string; kind: Kind; me: boolean }

/**
 * A bare device is one that cannot keep a key behind a fingerprint: a browser. Its id says so, and everyone who holds the ring can see it.
 * It has a key to the sealed ring only to let the first others in, and nothing is sealed while it does: whoever seals first takes it out,
 * and the ring's key changes in the same step. From then on a passkey that is touched, or a paper key that is typed, opens the ring there.
 */
const BARE = '~';
const isBare = (id: string): boolean => id.startsWith(BARE);
const idFor = (seeds: Seeds): string => (seeds.drop ? BARE : '') + b64(rand(16));

const pause = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });
const cbor = (v: unknown) => encode(v) as Bytes;

export class Account {
  readonly #s: Setup; #me: string; #holder: Holder; #lock: Lock; #vault: Bytes | null; #token: string | null; #sealed: Ring | null;
  /** What was just touched or typed, until `shut`. Never written down. */
  #opener: Holder | null = null;
  private constructor(s: Setup, me: string, h: Holder, lock: Lock) {
    this.#s = s; this.#me = me; this.#holder = h; this.#lock = lock;
    this.#vault = s.store.slot('vault') ?? null;
    const t = s.store.slot('token'), r = s.store.slot('ring.sealed');
    this.#token = t ? text(t) : null; this.#sealed = r ? unpackRing(r) : null;
  }

  /** Open what this device has, or start a new vault that lives only here until `begin`. Needs no network. */
  static async open(s: Setup): Promise<Account> {
    const seed = await s.seeds.load('vault'), kept = s.store.slot('ring.vault'), me = s.store.slot('me');
    if (seed && kept && me) {
      const h = await holder(seed), ring = unpackRing(kept);
      return new Account(s, text(me), h, await Lock.open(ring, text(me), h));
    }
    // The vault is there and this device's key to it is not. A new ring here would pass for the vault's own, and be refused for ever.
    if (s.store.slot('vault')) throw new KeyLost('no key');
    const fresh = newDeviceSeed(), h = await holder(fresh), g = await create(h, 'device', idFor(s.seeds));
    await s.seeds.save('vault', fresh);
    s.store.write({ slots: { me: utf8(g.me), 'ring.vault': packRing(g.state), 'new.vault': cbor([g.op]) } });
    return new Account(s, g.me, h, new Lock(g.state, g.key));
  }

  get lock(): Lock { return this.#lock; }
  get vault(): Bytes | null { return this.#vault; }
  /** The number this device writes under. */
  get dev(): number { return this.#lock.ring.joined.get(this.#me)!; }
  get holders(): HolderLine[] { return [...this.#lock.ring.members.values()].map((m) => ({ id: m.id, kind: m.kind, me: m.id === this.#me })); }
  /** Whose tag is this, at the end of a stamp? For "another version, from your laptop". */
  holderOf(tag: string): string | undefined { return [...this.#lock.ring.joined].find(([, n]) => tagOf(n) === tag)?.[0]; }
  /** Losing this device would lose everything. While true, the app should offer the paper key today, and nothing can be linked: the
   *  server lets a second device in only when a passkey or a paper key could open the vault too, and says 'lone' until then. */
  get alone(): boolean { return this.#lock.ring.members.size === 1; }

  // ---- the server ----

  /** Give the vault a place on the server. Safe to repeat: the same ring gets the same vault. */
  async begin(code: string): Promise<void> {
    if (this.#vault) return;
    const unsent = (w: Which) => { const b = this.#s.store.slot(`new.${w}`); return b ? decode(b) as Signed[] : []; };
    const r = await this.#s.transport.call('begin', { code, ring: unsent('vault'), sealed: unsent('sealed') });
    if (isNo(r)) throw new Refused(r.no);
    this.#vault = r.vault;
    this.#s.store.write({ slots: { vault: r.vault, 'new.vault': null, 'new.sealed': null } });
  }
  async #session(h: Holder, vault: Bytes): Promise<string | No> {
    const c = await this.#s.transport.call('challenge', { vault });
    if (isNo(c)) return c;
    const r = await this.#s.transport.call('session', { vault, key: h.signPub, challenge: c.challenge, sig: signIn(h, this.#s.host, vault, c.challenge) });
    return isNo(r) ? r : r.token;
  }
  /** A signed-in call. Signs in when it has to. */
  async call<K extends Call>(call: K, body: In<K>): Promise<Out<K> | No> {
    if (!this.#vault) throw new Error('no vault yet');
    for (let again = false; ; again = true) {
      if (!this.#token) {
        const t = await this.#session(this.#holder, this.#vault);
        if (typeof t !== 'string') {
          if (t.no === 'gone') throw new Forgotten('the vault has gone');
          if (t.no === 'unknown') throw new Removed('not in the ring');
          throw new Refused(t.no);
        }
        this.#token = t; this.#s.store.write({ slots: { token: utf8(t) } });
      }
      let r: Out<K> | No | SignedOut;
      try { r = await this.#s.transport.call(call, body, this.#token); } catch (e) { if (!(e instanceof SignedOut)) throw e; r = e; }
      // What cannot be undone needs a young session, so that a stolen token is not enough. The person notices nothing.
      const old = r instanceof SignedOut || (isNo(r) && r.no === 'proof');
      if (old) { this.#token = null; this.#s.store.write({ slots: { token: null } }); }
      if (!old || (again && !(r instanceof SignedOut))) return r as Out<K> | No;
      if (again) throw r;
    }
  }
  /** Hear about new boxes while the app is open. When the line breaks it is opened again, after longer and longer gaps. */
  listen(heard: (head: number) => void): () => void {
    let hush = () => {}, over = false, misses = 0;
    const later = () => { void (this.#s.wait ?? pause)(Math.min(300_000, 2000 * 2 ** misses++)).then(start); };
    const start = () => {
      if (over || !this.#s.transport.listen) return;
      if (!this.#token) { later(); return; }              // the next call signs in
      hush = this.#s.transport.listen(this.#token, (l) => { misses = 0; heard(l.head); }, () => { if (!over) later(); });
    };
    start();
    return () => { over = true; hush(); };
  }

  // ---- the rings ----

  /** The server mentioned the number of the ring's newest change. */
  async follow(n: number): Promise<void> { if (n > this.#lock.ring.n) await this.refresh(); }
  /** Fetch and check what changed. A chain that does not follow from the one we hold is refused, so nobody can put us back in time. */
  async refresh(): Promise<void> {
    const sealed = await this.#fetch('sealed', this.#sealed);
    if (sealed && sealed !== this.#sealed) { this.#sealed = sealed; this.#s.store.write({ slots: { 'ring.sealed': packRing(sealed) } }); await this.#gone(); }
    const ring = (await this.#fetch('vault', this.#lock.ring))!;
    if (ring === this.#lock.ring) return;
    if (!ring.members.has(this.#me)) throw new Removed('taken out of the ring');
    this.#take(await Lock.open(ring, this.#me, this.#holder));
  }
  #take(lock: Lock): void { this.#lock = lock; this.#s.store.write({ slots: { 'ring.vault': packRing(lock.ring) } }); }
  async #fetch(which: Which, have: Ring | null): Promise<Ring | null> {
    const r = await this.call('ring', { which, after: have?.n ?? -1 });
    if (isNo(r)) throw new Refused(r.no);
    return r.changes.reduce<Ring | null>((s, c) => apply(s, c), have);
  }
  /** Make one change to a ring. If another device was quicker, look again and decide again. `make` gives null when there is nothing left to do. */
  async #change(which: Which, make: (ring: Ring | null) => Promise<Signed | null>): Promise<void> {
    for (let tries = 0; tries < 5; tries++) {
      const ring = which === 'vault' ? this.#lock.ring : this.#sealed, change = await make(ring);
      if (!change) return;
      const next = apply(ring, change), slots: Record<string, Bytes> = {};
      if (this.#vault) {
        const r = await this.call('ringAdd', { which, change });
        if (isNo(r)) { if (r.no !== 'behind') throw new Refused(r.no); await this.refresh(); continue; }
      } else {
        const b = this.#s.store.slot(`new.${which}`);
        slots[`new.${which}`] = cbor([...(b ? decode(b) as Signed[] : []), change]);
      }
      slots[`ring.${which}`] = packRing(next);
      if (which === 'sealed') this.#sealed = next; else this.#lock = await Lock.open(next, this.#me, this.#holder);
      this.#s.store.write({ slots });
      return;
    }
    throw new Refused('behind');
  }
  #letIn(m: Member, by: { me: string; h: Holder; lock?: Lock }) {
    return async (ring: Ring | null) => {
      if (!ring || ring.past.has(m.id)) return null;                       // our own change, whose answer was lost
      const lock = by.lock && by.lock.ring.epoch === ring.epoch ? by.lock : await Lock.open(ring, by.me, by.h);
      return add(ring, by.h, by.me, lock.key, m);
    };
  }

  // ---- sealed values ----

  /**
   * The passkey that was just touched, or the paper key that was just typed, opens the sealed values until `shut`. false: it is not one of this vault's.
   * Works offline for a holder this device has heard of.
   */
  async unlock(by: PasskeyAnswer | string): Promise<boolean> {
    const secret = typeof by === 'string' ? parseRecovery(by) : null, h = typeof by === 'string' ? secret && await paperHolder(secret, 'sealed') : by.prf && await passkeyHolder(by.prf, 'sealed');
    if (!h) return false;
    const known = () => !!this.#sealed && !!memberOf(this.#sealed, h);
    if (!known() && this.#vault) await this.refresh();
    if (known()) this.#opener = h;
    return known();
  }
  shut(): void { this.#opener = null; }

  /** The second lock. Asks for the fingerprint. `write`: something is to be sealed, so no bare device may be left inside. */
  async sealed(write = false): Promise<Lock> {
    if (this.#s.seeds.drop && !this.#opener) throw new Shut('sealed');
    const { h, me } = await this.#openSealed();
    if (write) await this.#change('sealed', async (ring) => {
      const bare = [...ring!.members.keys()].filter(isBare);
      return bare.length ? (await remove(ring!, h, me, (await Lock.open(ring!, me, h)).key, bare)).op : null;
    });
    await this.#gone();
    return Lock.open(this.#sealed!, me, h);
  }
  /** Lock one value with the second key. It is kept in the field `field` of the record `record`, and opens nowhere else. */
  async conceal(record: string, field: string, v: Sealed): Promise<Bytes> { return lockValue(await this.sealed(true), record, field, v); }
  async reveal(record: string, field: string, box: Bytes): Promise<Sealed> {
    try { return openValue(await this.sealed(), record, field, box); } catch (e) { if (!(e instanceof NewerKey) || !this.#vault) throw e; }
    await this.refresh();                                                  // the sealed ring changed alone, and nobody told us
    return openValue(await this.sealed(), record, field, box);
  }
  /** Out of the sealed ring: then a browser's key to it goes as well. */
  async #gone(): Promise<void> { if (this.#sealed && !this.#sealed.members.has(this.#me)) await this.#s.seeds.drop?.('sealed'); }
  /** Makes the sealed ring if there is none yet. `me` is the holder that opened it, which is not always this device. */
  async #openSealed(): Promise<{ ring: Ring; h: Holder; me: string }> {
    if (!this.#sealed && this.#vault) await this.refresh();                // another device may have made it
    if (!this.#sealed && this.alone) {
      const seed = newDeviceSeed(), h = await holder(seed);
      await this.#s.seeds.save('sealed', seed);
      const g = await create(h, 'device', this.#me);
      await this.#change('sealed', async (r) => (r ? null : g.op));
    }
    const by = this.#opener && this.#sealed && memberOf(this.#sealed, this.#opener);
    if (by) return { ring: this.#sealed!, h: this.#opener!, me: by.id };
    if (!this.#sealed?.members.has(this.#me)) throw new Shut('sealed');
    const seed = await this.#s.seeds.load('sealed');
    if (!seed) throw new Shut('sealed');
    return { ring: this.#sealed, h: await holder(seed), me: this.#me };
  }
  /** Let one new holder into both rings, the sealed one first: when the vault's number moves, the others fetch both. */
  async #admit(id: string, kind: Kind, h: Holder, s: Holder, mine: { ring: Ring; h: Holder; me: string } | null): Promise<void> {
    if (mine) await this.#change('sealed', this.#letIn(memberEntry(mine.ring.ring, s, kind, id), mine));
    await this.#change('vault', this.#letIn(memberEntry(this.#lock.ring.ring, h, kind, id), { me: this.#me, h: this.#holder, lock: this.#lock }));
  }

  // ---- more ways in ----

  /** Make a passkey that opens the vault. false: it can sign in but gives no secret, so it would open nothing and was not added. */
  async addPasskey(p: Passkeys): Promise<{ credential: Bytes; host: string; id: string } | false> {
    const made = await p.create(this.#needVault(), PRF_INPUT);
    if (!made.prf) return false;
    const id = b64(rand(16));
    await this.#admit(id, 'passkey', await passkeyHolder(made.prf, 'vault'), await passkeyHolder(made.prf, 'sealed'), await this.#openSealed());
    return { credential: made.credential, host: made.host, id };
  }
  /**
   * A new paper key. Show the text once. The one before it stops working.
   * `without`: nothing here opens the sealed values, and the person knows. The new key then opens the records and not those.
   */
  async newPaper(without = false): Promise<string> {
    const vault = this.#needVault(), mine = without ? null : await this.#openSealed(), secret = newRecoverySecret(), old = this.holders.filter((x) => x.kind === 'paper').map((x) => x.id);
    await this.#admit(b64(rand(16)), 'paper', await paperHolder(secret, 'vault'), await paperHolder(secret, 'sealed'), mine);
    const r = await this.call('paperPut', { name: paperName(secret), note: paperNote(secret, vault) });
    if (isNo(r)) throw new Refused(r.no);
    if (old.length) await this.#remove(old, async () => { if (!mine) throw new Shut('sealed'); return mine; });
    return recoveryText(secret);
  }
  #needVault(): Bytes { if (!this.#vault) throw new Error('no vault yet'); return this.#vault; }

  /**
   * Take holders out: a lost phone, an old paper key. The key changes in the same step, so they open nothing written from now on.
   * false: done for the records, but the sealed ring needs a fingerprint first. Call again when there is one.
   */
  remove(ids: string[]): Promise<boolean> { return this.#remove(ids, () => this.#openSealed()); }
  async #remove(ids: string[], finger: () => Promise<{ h: Holder; me: string }>): Promise<boolean> {
    if (ids.includes(this.#me)) throw new Error('a device cannot take itself out');
    await this.#change('vault', async (ring) => {
      const left = ids.filter((i) => ring!.members.has(i));
      return left.length ? (await remove(ring!, this.#holder, this.#me, (await Lock.open(ring!, this.#me, this.#holder)).key, left)).op : null;
    });
    if (!this.#sealed || !ids.some((i) => this.#sealed!.members.has(i))) return true;
    let by: { h: Holder; me: string };
    try { by = await finger(); } catch (e) { if (e instanceof Shut) return false; throw e; }
    await this.#change('sealed', async (ring) => {
      const left = ids.filter((i) => ring!.members.has(i));
      return left.length ? (await remove(ring!, by.h, by.me, (await Lock.open(ring!, by.me, by.h)).key, left)).op : null;
    });
    return true;
  }

  /**
   * This device turned out to be a copy of another (a restored backup). It takes a new key and a new number, and leaves the old
   * ones to the other. If the other one is gone, the person can take it out of the list like any lost device.
   * Refused 'lone' when nothing but this one device opens the vault: a paper key must be made first, and then this works.
   */
  async renew(): Promise<void> {
    await this.refresh();
    const seed = newDeviceSeed(), h = await holder(seed), id = idFor(this.#s.seeds);
    await this.#change('vault', this.#letIn(memberEntry(this.#lock.ring.ring, h, 'device', id), { me: this.#me, h: this.#holder }));
    // Its sealed key stays under the old id, which it can no longer use: sealed values are shut here until a passkey or paper key opens them.
    await this.#s.seeds.save('vault', seed);
    this.#me = id; this.#holder = h; this.#token = null;
    this.#s.store.write({ slots: { me: utf8(id), token: null } });
    this.#take(await Lock.open(this.#lock.ring, id, h));
  }

  /** Forget everything, everywhere. The app then wipes this device. */
  async erase(): Promise<void> {
    if (!this.#vault) return;
    const r = await this.call('erase', { sure: true });
    if (isNo(r) && r.no !== 'unknown') throw new Refused(r.no);
  }

  // ---- coming in from outside ----

  /** Open the vault on this device with a passkey. null: cancelled. false: this passkey gives no secret, so use another way. */
  async enterWithPasskey(p: Passkeys): Promise<boolean | null> {
    const a = await p.get(PRF_INPUT);
    if (!a) return null;
    if (!a.prf) return false;
    await this.#enter(a.vault, await passkeyHolder(a.prf, 'vault'), await passkeyHolder(a.prf, 'sealed'));
    return true;
  }
  /** Open the vault on this device with the paper key as typed. false: mistyped, or no longer in use. */
  async enterWithPaper(typed: string): Promise<boolean> {
    const secret = parseRecovery(typed);
    if (!secret) return false;
    const r = await this.#s.transport.call('find', { name: paperName(secret) });
    if (isNo(r)) return false;
    await this.#enter(readPaperNote(secret, r.note), await paperHolder(secret, 'vault'), await paperHolder(secret, 'sealed'));
    return true;
  }
  /** Come in as a holder that already belongs, and let this device in beside it. Work already done here is kept: Sync gives it the new number. */
  async #enter(vault: Bytes, h: Holder, s: Holder): Promise<void> {
    this.#mustBeNew();
    const token = await this.#session(h, vault);
    if (typeof token !== 'string') throw new Refused(token.no);
    const get = async (which: Which) => { const r = await this.#s.transport.call('ring', { which, after: -1 }, token); if (isNo(r)) throw new Refused(r.no); return r.changes.length ? replay(r.changes) : null; };
    const id = idFor(this.#s.seeds), rings = { sealed: await get('sealed'), vault: await get('vault') }, seeds = { sealed: newDeviceSeed(), vault: newDeviceSeed() };
    for (const which of this.#s.seeds.drop ? ['vault'] as const : ['sealed', 'vault'] as const) {
      const by = which === 'vault' ? h : s, fresh = await holder(seeds[which]);
      for (let tries = 0; ; tries++) {
        const ring = rings[which], m = ring && memberOf(ring, by);
        if (!ring || !m) { if (which === 'sealed') break; throw new Refused('unknown'); }
        if (!ring.members.has(id)) {
          const change = await this.#letIn(memberEntry(ring.ring, fresh, 'device', id), { me: m.id, h: by })(ring), r = await this.#s.transport.call('ringAdd', { which, change: change! }, token);
          if (isNo(r)) { if (r.no !== 'behind' || tries > 4) throw new Refused(r.no); rings[which] = await get(which); continue; }
          rings[which] = apply(ring, change!);
        }
        break;
      }
    }
    await this.#settleIn(vault, id, seeds, rings.vault!, rings.sealed);
  }
  #mustBeNew(): void { if (this.#vault) throw new Error('this device already has a vault'); }
  async #settleIn(vault: Bytes, id: string, seeds: Record<Which, Bytes>, ring: Ring, sealed: Ring | null): Promise<void> {
    const h = await holder(seeds.vault), lock = await Lock.open(ring, id, h);
    if (sealed?.members.has(id)) await this.#s.seeds.save('sealed', seeds.sealed);
    await this.#s.seeds.save('vault', seeds.vault);
    this.#me = id; this.#holder = h; this.#lock = lock; this.#vault = vault; this.#token = null; this.#sealed = sealed;
    this.#s.store.write({ slots: { me: utf8(id), vault, token: null, 'ring.vault': packRing(ring), 'ring.sealed': sealed ? packRing(sealed) : null, 'new.vault': null, 'new.sealed': null } });
  }

  // ---- linking: the same secret on both devices, from a QR code ----

  async #put(secret: Bytes, slot: 'old1' | 'new1' | 'old2' | 'new2' | 'old3', msg: Bytes): Promise<void> {
    const r = await this.#s.transport.call('linkPut', { name: mailboxName(secret), slot, body: sealNote(secret, slot, msg) });
    if (isNo(r)) throw new LinkFailed(r.no);
  }
  async #get(secret: Bytes, slot: 'old1' | 'new1' | 'old2' | 'new2' | 'old3', stop?: AbortSignal): Promise<Bytes> {
    for (let waited = 0; waited < TIMES.mailbox; waited += 1000) {
      if (stop?.aborted) throw new LinkFailed('stopped');
      const r = await this.#s.transport.call('linkGet', { name: mailboxName(secret), slot });
      if (!isNo(r)) { try { return openNote(secret, slot, r.body); } catch { throw new LinkFailed('not ours'); } }
      if (r.no !== 'wait' && r.no !== 'unknown') throw new LinkFailed(r.no);     // unknown: the old device has not scanned the code yet
      await (this.#s.wait ?? pause)(1000);
    }
    throw new LinkFailed('nobody answered');
  }
  /** On the device that is already in. `stop`: the person went away. Show the digits, ask, and only then `letIn`. */
  async linkOther(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; letIn: () => Promise<void> }> {
    const vault = this.#needVault(), mine = await this.#openSealed(), old1 = cbor([vault, this.#lock.ring.ring, mine.ring.ring]);
    const opened = await this.call('linkOpen', { name: mailboxName(secret) });
    if (isNo(opened)) throw new Refused(opened.no);
    await this.#put(secret, 'old1', old1);
    const new1 = await this.#get(secret, 'new1', stop), old2 = rand(32);
    await this.#put(secret, 'old2', old2);
    const new2 = await this.#get(secret, 'new2', stop);
    if (!kept(secret, new1, new2)) throw new LinkFailed('changed its mind');
    const [entry, sealed] = decode(new2) as [Member, Member];
    if (entry.kind !== 'device' || entry.role !== 'owner' || entry.id !== sealed.id) throw new LinkFailed('not a device');
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      letIn: async () => {
        if (!isBare(entry.id)) await this.#change('sealed', this.#letIn(sealed, mine));
        await this.#change('vault', this.#letIn(entry, { me: this.#me, h: this.#holder }));
        await this.#put(secret, 'old3', utf8('in'));
      },
    };
  }
  /** On the new device. `come` finishes once the person has said yes on the other one. */
  async linkHere(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; come: () => Promise<void> }> {
    this.#mustBeNew();
    const old1 = await this.#get(secret, 'old1', stop), [vault, ring, sealedRing] = decode(old1) as [Bytes, string, string];
    const seeds = { vault: newDeviceSeed(), sealed: newDeviceSeed() }, id = idFor(this.#s.seeds), h = await holder(seeds.vault);
    const new2 = cbor([memberEntry(ring, h, 'device', id), memberEntry(sealedRing, await holder(seeds.sealed), 'device', id)]), new1 = commitment(secret, new2);
    await this.#put(secret, 'new1', new1);
    const old2 = await this.#get(secret, 'old2', stop);
    await this.#put(secret, 'new2', new2);
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      come: async () => {
        await this.#get(secret, 'old3', stop);
        const token = await this.#session(h, vault);
        if (typeof token !== 'string') throw new LinkFailed(token.no);
        const get = async (which: Which) => { const r = await this.#s.transport.call('ring', { which, after: -1 }, token); if (isNo(r)) throw new LinkFailed(r.no); return replay(r.changes); };
        const got = { vault: await get('vault'), sealed: await get('sealed') };
        // Our consent was to these two rings. A server that shows us others is caught here.
        if (got.vault.ring !== ring || got.sealed.ring !== sealedRing) throw new LinkFailed('another vault');
        await this.#settleIn(vault, id, seeds, got.vault, got.sealed);
      },
    };
  }
}
