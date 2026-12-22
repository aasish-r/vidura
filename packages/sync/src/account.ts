// Who may open this vault, and this device's place in it: starting, signing in, a passkey, a paper key, linking a laptop,
// taking a lost phone out. Everything here is a change to a keyring (see @vidura/crypto); this file does the errands.
//
// There are two rings. `vault` opens the records. `sealed` opens the few values behind a fingerprint, and lets in only holders of
// the vault. It is made with the first sealed value, or with the first second holder, whichever is sooner, so that who joins the
// vault can join both. It may also be missing, or shut for good on this device: a phone whose fingerprints changed has lost its key
// to it. Then the vault goes on without it, and a passkey or a paper key lets the phone back in.
//
// Two rules for every step here. A device can be stopped between any two writes, and finds its way in at the next start: a new key
// is kept beside the old one before anyone hears of it, and one write of the store says which of them counts. And what changes both
// rings goes to the server as one call. test/stops.test.ts stops each step at every place.
import {
  type Bytes, type Holder, type Kind, Lock, type Member, NewerKey, PRF_INPUT, type PasskeyAnswer, type Passkeys, type Ring, RingError, type Sealed, type Signed, type Which, add, apply, b64, commitment, concat, confirm, counted, create,
  deviceId, digits, holder, kept, lockValue, mailboxName, memberEntry, memberOf, nameSealed, newDeviceSeed, newMemberId, newRecoverySecret, openNote, openValue, ownerId, packRing, paperHolder, paperName, paperNote, parseRecovery,
  passkeyHolder, prove, rand, readPaperNote, recoveryText, remove, sealNote, signIn, text, unpackRing, utf8,
} from '@vidura/crypto';
import { decode, encode } from './cbor.ts';
import { tagOf } from './merge.ts';
import { type Call, type In, type No, Offline, type Out, type Pass, Resting, SignedOut, TIMES, type Transport, type Why, isNo } from './protocol.ts';
import type { Store } from './store.ts';

/** Where this device's two seeds live: the Android Keystore, or IndexedDB (lockSeed in @vidura/crypto). */
export interface Seeds {
  /** Gives back what was saved, byte for byte. 'sealed' asks for a fingerprint. null: there is none here, or the person said no. Throws when it is
   *  there and will never open again: Android lets go of such a key when a fingerprint is added. */
  load(which: Which): Promise<Bytes | null>;
  /** All or nothing. 'vault' may be two seeds, 64 bytes: the one in use, and one this device is about to change to. */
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
/** The sealed values stay shut: no fingerprint was given, or this device was never let in. `lost`: this device's own key to them has gone, so asking again will not help. */
export class Shut extends Error { readonly lost: boolean; constructor(lost = false) { super('sealed'); this.lost = lost; } }
/** This value was locked with a ring that is no longer there. Nobody can open it: it has to be told again. */
export class Unopenable extends Error {}

/** One line of "Who can open this". Names are the app's: it keeps them as records, by `id`. `unsure`: a paper key nobody has said they wrote down, which
 *  does not count as a way in. `sealed`: it opens the sealed values too. */
export interface HolderLine { id: string; kind: Kind; me: boolean; unsure?: true; sealed: boolean }

/**
 * A bare device is one that cannot keep a key behind a fingerprint: a browser. Its id says so, and everyone who holds the ring can see it.
 * It has a key to the sealed ring only to let the first others in, and nothing is sealed while it does: whoever seals first takes it out,
 * and the ring's key changes in the same step. From then on a passkey that is touched, or a paper key that is typed, opens the ring there.
 */
const BARE = '~';
const isBare = (id: string): boolean => id.startsWith(BARE);
const idFor = (seeds: Seeds, seed: Bytes): string => (seeds.drop ? BARE : '') + deviceId(seed);
/** A place in the sealed ring that nobody has had. ownerId() says whose it is. */
const sealedId = (id: string): string => `${id}+${b64(rand(6))}`;

const pause = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });
const cbor = (v: unknown) => encode(v) as Bytes;
const SLOTS = ['old1', 'new1', 'old2', 'new2', 'old3'] as const;
type Slot = typeof SLOTS[number];

interface Rings { vault: Ring; sealed: Ring | null }
/** Who makes a change: a holder, and the id it has in that ring. */
interface By { me: string; h: Holder }
/** The same for the sealed ring. `born`: there is none yet, or a new one takes the place of `over`. It goes out with the change that names it. */
interface Opener extends By { born?: { op: Signed; ring: Ring; key: Bytes; over: string | null } }

/** Several changes to one ring, each on top of the last. */
class Draft {
  readonly ops: Signed[] = []; ring: Ring; #key: Bytes; readonly #by: By;
  constructor(ring: Ring, key: Bytes, by: By) { this.ring = ring; this.#key = key; this.#by = by; }
  static async of(ring: Ring, by: By): Promise<Draft> { return new Draft(ring, (await Lock.open(ring, by.me, by.h)).key, by); }
  static born(b: NonNullable<Opener['born']>, by: By): Draft { const d = new Draft(b.ring, b.key, by); d.ops.push(b.op); return d; }
  #put(op: Signed): void { this.ring = apply(this.ring, op); this.ops.push(op); }
  /** Nothing happens to one who has been here: that is our own change, whose answer was lost. */
  async letIn(m: Member): Promise<void> { if (!this.ring.past.has(m.id)) this.#put(await add(this.ring, this.#by.h, this.#by.me, this.#key, m)); }
  async takeOut(ids: string[]): Promise<void> {
    const left = ids.filter((id) => this.ring.members.has(id) && id !== this.#by.me); if (!left.length) return;
    const r = await remove(this.ring, this.#by.h, this.#by.me, this.#key, left); this.#key = r.key; this.#put(r.op);
  }
  sure(ids: string[]): void { const left = ids.filter((id) => this.ring.unsure.includes(id)); if (left.length) this.#put(confirm(this.ring, this.#by.h, this.#by.me, left)); }
  name(sealed: string): void { if (this.ring.sealed !== sealed) this.#put(nameSealed(this.ring, this.#by.h, this.#by.me, sealed)); }
}
type Edit = (v: Draft, s: Draft | null) => Promise<void> | void;
/** Work out one change to one ring or both. Whoever opens the sealed ring also takes out those who are no longer in the vault. */
async function draft(have: Rings, by: By, opens: Opener | null, edit: Edit): Promise<{ v: Draft; s: Draft | null }> {
  const v = await Draft.of(have.vault, by); let s: Draft | null = null;
  if (opens?.born) { if ((have.sealed?.ring ?? null) !== opens.born.over) throw new Refused('behind'); s = Draft.born(opens.born, opens); v.name(s.ring.ring); }
  else if (opens && have.sealed?.members.has(opens.me)) s = await Draft.of(have.sealed, opens);
  await edit(v, s);
  if (s) await s.takeOut([...s.ring.members.keys()].filter((id) => !v.ring.members.has(ownerId(id))));
  return { v, s };
}
/** The person wrote this paper key down, so it counts from now on and those before it stop working. */
const sureOf = async (v: Draft, id: string): Promise<void> => { v.sure([id]); await v.takeOut([...v.ring.members.values()].filter((m) => m.kind === 'paper' && m.id !== id).map((m) => m.id)); };

/** Read what is new in both rings. A chain that does not follow from the one we hold is refused, so nobody can put us back in time, and so is a sealed ring that the vault's does not name. */
async function readRings(ask: (which: Which, after: number) => Promise<Signed[]>, vault: Ring | null, sealed: Ring | null): Promise<Rings> {
  for (let tries = 0; ; tries++) {
    const now = (await ask('vault', vault?.n ?? -1)).reduce<Ring | null>((s, c) => apply(s, c), vault);
    if (!now) throw new RingError('ring: empty');
    if (!now.sealed) return { vault: now, sealed: null };
    const from = sealed?.ring === now.sealed ? sealed : null;
    try {
      const other = (await ask('sealed', from?.n ?? -1)).reduce<Ring | null>((s, c) => apply(s, c), from);
      if (other?.ring === now.sealed) return { vault: now, sealed: other };
      throw new RingError('ring: not the sealed ring that the vault names');
    } catch (e) { if (!(e instanceof RingError) || tries > 1) throw e; }       // replaced between the two questions: ask again
    vault = now;
  }
}

export class Account {
  readonly #s: Setup; #me: string; #holder: Holder; #seed: Bytes; #lock: Lock; #vault: Bytes | null; #token: string | null; #sealed: Ring | null;
  /** What was just touched or typed, until `shut`. Never written down. */
  #opener: Holder | null = null;
  /** This device's own key to the sealed ring was asked for and has gone. */
  #lost = false;
  /** The paper key that is on the screen, and what opened the sealed ring for it. */
  #fresh: { id: string; opens: Opener | null } | null = null;
  private constructor(s: Setup, me: string, h: Holder, seed: Bytes, lock: Lock) {
    this.#s = s; this.#me = me; this.#holder = h; this.#seed = seed; this.#lock = lock;
    this.#vault = s.store.slot('vault') ?? null;
    const t = s.store.slot('token'), r = s.store.slot('ring.sealed');
    this.#token = t ? text(t) : null; this.#sealed = r ? unpackRing(r) : null;
  }

  /** Open what this device has, or start a new vault that lives only here until `begin`. Needs no network. */
  static async open(s: Setup): Promise<Account> {
    const seeds = await s.seeds.load('vault'), kept = s.store.slot('ring.vault'), mine = s.store.slot('me');
    if (seeds && kept && mine) {
      const ring = unpackRing(kept), me = text(mine), entry = ring.members.get(me);
      // Two seeds: this device was stopped while it changed from one to the other. The store says which of them it is.
      for (let at = 0; at + 32 <= seeds.length; at += 32) {
        const seed = seeds.slice(at, at + 32), h = await holder(seed); if (entry?.sign !== b64(h.signPub)) continue;
        const lock = await Lock.open(ring, me, h);
        if (seeds.length > 32 && !s.store.slot('coming')) try { await s.seeds.save('vault', seed); } catch { /* the next start does it */ }
        return new Account(s, me, h, seed, lock);
      }
    }
    // The vault is there and this device's key to it is not. A new ring here would pass for the vault's own, and be refused for ever.
    if (s.store.slot('vault')) throw new KeyLost('no key');
    const fresh = newDeviceSeed(), h = await holder(fresh), g = await create(h, 'device', idFor(s.seeds, fresh));
    await s.seeds.save('vault', fresh);
    s.store.write({ slots: { me: utf8(g.me), 'ring.vault': packRing(g.state), 'new.vault': cbor([g.op]), 'ring.sealed': null, 'new.sealed': null, coming: null, opens: null } });
    return new Account(s, g.me, h, fresh, new Lock(g.state, g.key));
  }

  get lock(): Lock { return this.#lock; }
  get vault(): Bytes | null { return this.#vault; }
  /** The number this device writes under. */
  get dev(): number { return this.#lock.ring.joined.get(this.#me)!; }
  /** The numbers of the other devices that belong here now. */
  others(): number[] { const { members, joined } = this.#lock.ring; return [...members.values()].filter((m) => m.kind === 'device' && m.id !== this.#me).map((m) => joined.get(m.id)!); }
  get holders(): HolderLine[] {
    const { members, unsure } = this.#lock.ring, inside = new Set([...this.#sealed?.members.keys() ?? []].map(ownerId));
    return [...members.values()].map((m) => ({ id: m.id, kind: m.kind, me: m.id === this.#me, sealed: inside.has(m.id), ...(unsure.includes(m.id) ? { unsure: true as const } : {}) }));
  }
  /** Whose tag is this, at the end of a stamp? For "another version, from your laptop". */
  holderOf(tag: string): string | undefined { return [...this.#lock.ring.joined].find(([, n]) => tagOf(n) === tag)?.[0]; }
  /** Losing this device would lose everything. While true, the app should offer the paper key today, and nothing can be linked: the
   *  server lets a second device in only when a passkey or a paper key could open the vault too, and says 'lone' until then. */
  get alone(): boolean { return counted(this.#lock.ring).length <= 1; }
  /** Does this device open the sealed values by itself, after a fingerprint? If not, a passkey or a paper key has to. */
  get opensSealed(): boolean { return !this.#s.seeds.drop && !this.#lost && (!this.#sealed || this.holders.some((h) => h.me && h.sealed)); }
  /** This device's key to the sealed values has gone and it was the only one, so nothing opens them any more. */
  get sealedGone(): boolean { return this.#lost && !!this.#sealed && !this.holders.some((h) => !h.me && h.sealed && !isBare(h.id)); }

  // ---- the server ----

  /** Give the vault a place on the server. Safe to repeat: the same ring gets the same vault. */
  async begin(code: string): Promise<void> {
    if (this.#vault) return;
    const unsent = (w: Which) => { const b = this.#s.store.slot(`new.${w}`); return b ? decode(b) as Signed[] : []; }, before = !!this.#s.store.slot('began');
    this.#s.store.write({ slots: { began: utf8('1') } });
    const mine = { vault: unsent('vault'), sealed: unsent('sealed') }, r = await this.#s.transport.call('begin', { code, ring: mine.vault, sealed: mine.sealed });
    if (isNo(r)) throw new Refused(r.no);
    if (before) {
      // An earlier answer may have been lost, and the rings may have changed here since. What is there then lacks the rest.
      const as = await this.#session(this.#holder, r.vault); if ('no' in as) throw new Refused(as.no);
      const has = await Promise.all((['vault', 'sealed'] as const).map(async (which) => { const x = await this.#s.transport.call('ring', { which, after: -1 }, as); if (isNo(x)) throw new Refused(x.no); return x.changes; }));
      const same = has[1].length > 0 && b64(has[1][0].sig) === b64(mine.sealed[0]?.sig ?? new Uint8Array()), rest = { vault: mine.vault.slice(has[0].length), sealed: same ? mine.sealed.slice(has[1].length) : mine.sealed };
      if (rest.vault.length + rest.sealed.length) { const x = await this.#s.transport.call('ringAdd', rest, as); if (isNo(x)) throw new Refused(x.no); }
    }
    this.#s.store.write({ slots: { vault: r.vault, 'new.vault': null, 'new.sealed': null, began: null } });
    this.#vault = r.vault;
  }
  /** What goes with a call: the token, and a signature over the call itself, without which it only reads. */
  #pass(h: Holder, token: string): Pass { return { token, prove: (call, body) => prove(h, token, call, body) }; }
  async #session(h: Holder, vault: Bytes): Promise<Pass | No> {
    const c = await this.#s.transport.call('challenge', { vault });
    if (isNo(c)) return c;
    const r = await this.#s.transport.call('session', { vault, key: h.signPub, challenge: c.challenge, sig: signIn(h, this.#s.host, vault, c.challenge) });
    return isNo(r) ? r : this.#pass(h, r.token);
  }
  /** A signed-in call. Signs in when it has to. */
  async call<K extends Call>(call: K, body: In<K>): Promise<Out<K> | No> {
    if (!this.#vault) throw new Error('no vault yet');
    const drop = () => { this.#token = null; this.#s.store.write({ slots: { token: null } }); };
    for (let again = false; ; again = true) {
      if (!this.#token) {
        const t = await this.#session(this.#holder, this.#vault);
        if ('no' in t) {
          if (t.no === 'gone') throw new Forgotten('the vault has gone');
          if (t.no === 'unknown') throw new Removed('not in the ring');
          throw new Refused(t.no);
        }
        this.#token = t.token; this.#s.store.write({ slots: { token: utf8(t.token) } });
      }
      let r: Out<K> | No;
      try { r = await this.#s.transport.call(call, body, this.#pass(this.#holder, this.#token)); } catch (e) {
        // Too many requests in this session, and perhaps not all of them ours. The next try signs in again, and has a minute of its own.
        if (e instanceof Resting) drop();
        if (!(e instanceof SignedOut)) throw e;
        drop(); if (again) throw e; continue;
      }
      if (!isNo(r) || r.no !== 'proof' || again) return r;
      drop();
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
  /** Fetch and check what changed. */
  async refresh(): Promise<void> {
    const { ring } = this.#lock, now = await readRings(async (which, after) => { const r = await this.call('ring', { which, after }); if (isNo(r)) throw new Refused(r.no); return r.changes; }, ring, this.#sealed);
    if (!now.vault.members.has(this.#me)) throw new Removed('taken out of the ring');
    // Asked while the answer was on its way: another step may have moved on already.
    if (this.#lock.ring === ring && (now.vault !== ring || now.sealed !== this.#sealed)) await this.#keep(now);
    await this.#gone();
  }
  /** One write for both rings, and believed only after it. */
  async #keep(now: Rings, slots: Record<string, Bytes | null> = {}): Promise<void> {
    const lock = now.vault === this.#lock.ring ? this.#lock : await Lock.open(now.vault, this.#me, this.#holder);
    this.#s.store.write({ slots: { ...slots, 'ring.vault': packRing(now.vault), 'ring.sealed': now.sealed ? packRing(now.sealed) : null } });
    this.#lock = lock; this.#sealed = now.sealed;
  }
  /** Change the rings, in one step. If another device was quicker, look again and decide again. An edit that finds nothing left to do changes nothing. */
  async #change(edit: Edit, opens: Opener | null = null, more: Record<string, Bytes | null> = {}): Promise<void> {
    for (let tries = 0; tries < 5; tries++) {
      const { v, s } = await draft({ vault: this.#lock.ring, sealed: this.#sealed }, { me: this.#me, h: this.#holder }, opens, edit), sealed = s?.ops ?? [], slots: Record<string, Bytes | null> = { ...more };
      if (!v.ops.length && !sealed.length) { if (Object.keys(more).length) this.#s.store.write({ slots: more }); return; }
      if (this.#vault) {
        const r = await this.call('ringAdd', { vault: v.ops, sealed });
        if (isNo(r)) { if (r.no !== 'behind') throw new Refused(r.no); await this.refresh(); continue; }
      } else {
        const unsent = (w: Which) => { const b = this.#s.store.slot(`new.${w}`); return b ? decode(b) as Signed[] : []; };
        slots['new.vault'] = cbor([...unsent('vault'), ...v.ops]);
        if (sealed.length) slots['new.sealed'] = cbor(opens?.born ? sealed : [...unsent('sealed'), ...sealed]);
      }
      return this.#keep({ vault: v.ring, sealed: s?.ring ?? this.#sealed }, { ...slots, ...(opens?.born ? { opens: utf8('1') } : {}) });
    }
    throw new Refused('behind');
  }

  // ---- sealed values ----

  /**
   * The passkey that was just touched, or the paper key that was just typed, opens the sealed values until `shut`. false: it is not one of this vault's.
   * Works offline for a holder this device has heard of. A phone that lost its own key to them gets a new one here.
   */
  async unlock(by: PasskeyAnswer | string): Promise<boolean> {
    const secret = typeof by === 'string' ? parseRecovery(by) : null, h = typeof by === 'string' ? secret && await paperHolder(secret, 'sealed') : by.prf && await passkeyHolder(by.prf, 'sealed');
    if (!h) return false;
    const known = () => !!this.#sealed && !!memberOf(this.#sealed, h);
    if (!known() && this.#vault) await this.refresh();
    const m = this.#sealed && memberOf(this.#sealed, h); if (!m) return false;
    this.#opener = h;
    if (!this.opensSealed && !this.#s.seeds.drop) try { await this.#comeBack({ me: m.id, h }); } catch { /* no fingerprint, or no connection: the next time then. It is open for now all the same */ }
    // Whoever types a paper key has it on paper.
    if (typeof by === 'string' && this.#lock.ring.unsure.includes(ownerId(m.id))) try { await this.wroteDown(ownerId(m.id)); } catch { /* remembered, and done with the next round */ }
    return true;
  }
  shut(): void { this.#opener = null; }
  /** A new key to the sealed ring for this device, let in by whoever opened it. The old one, which nobody has any more, goes. */
  async #comeBack(opens: Opener): Promise<void> {
    const seed = newDeviceSeed(), h = await holder(seed), id = sealedId(this.#me);
    await this.#s.seeds.save('sealed', seed);
    await this.#change(async (_, s) => {
      if (!s) throw new Shut();
      await s.letIn(memberEntry(s.ring.ring, h, 'device', id)); await s.takeOut([...s.ring.members.keys()].filter((x) => ownerId(x) === this.#me && x !== id));
    }, opens);
    this.#lost = false; this.#opens();
  }

  /** The second lock. Asks for the fingerprint. `write`: something is to be sealed, so no bare device may be left inside. */
  async sealed(write = false): Promise<Lock> {
    if (this.#s.seeds.drop && !this.#opener) throw new Shut();
    const opens = await this.#openSealed();
    if (opens.born || write) await this.#change(async (_, s) => { if (!s) throw new Shut(); if (write) await s.takeOut([...s.ring.members.keys()].filter(isBare)); }, opens);
    await this.#gone();
    return Lock.open(this.#sealed!, opens.me, opens.h);
  }
  /** Lock one value with the second key. It is kept in the field `field` of the record `record`, and opens nowhere else. */
  async conceal(record: string, field: string, v: Sealed): Promise<Bytes> { return lockValue(await this.sealed(true), record, field, v); }
  async reveal(record: string, field: string, box: Bytes): Promise<Sealed> {
    const open = async () => { const lock = await this.sealed(); try { return openValue(lock, record, field, box); } catch (e) { throw e instanceof NewerKey ? e : new Unopenable('locked with another ring'); } };
    try { return await open(); } catch (e) { if (!(e instanceof NewerKey) || !this.#vault) throw e; }
    await this.refresh();                                                  // the sealed ring changed alone, and nobody told us
    try { return await open(); } catch (e) { throw e instanceof NewerKey ? new Unopenable('locked with another ring') : e; }
  }
  /** Nothing opens the sealed values any more (`sealedGone`), and the person knows. A new ring takes the place of the old one: what was sealed before stays shut for ever. */
  async sealAnew(): Promise<void> {
    if (!this.sealedGone) return;
    const opens = await this.#bear(this.#sealed!.ring);
    await this.#change(() => {}, opens); this.#lost = false;
  }
  /** Out of the sealed ring: then a browser's key to it goes as well. */
  async #gone(): Promise<void> { if (this.#s.seeds.drop && this.#sealed && ![...this.#sealed.members.keys()].some((id) => ownerId(id) === this.#me)) await this.#s.seeds.drop('sealed'); }
  /** A new sealed ring, not told to anyone yet. Its seed is kept first. */
  async #bear(over: string | null): Promise<Opener> {
    const seed = newDeviceSeed(), h = await holder(seed);
    try { await this.#s.seeds.save('sealed', seed); } catch { this.#lost = true; throw new Shut(true); }        // no fingerprint is known to this phone
    this.#lost = false;
    const g = await create(h, 'device', over ? sealedId(this.#me) : this.#me);
    return { me: g.me, h, born: { op: g.op, ring: g.state, key: g.key, over } };
  }
  /** Who opens the sealed ring here and now: what was touched or typed, or this device after a fingerprint. If there is no such ring yet, one that is ready to be made. */
  async #openSealed(): Promise<Opener> {
    if (!this.#sealed && this.#vault) await this.refresh();                // another device may have made it
    if (!this.#sealed) { if (this.#s.seeds.drop && !this.alone) throw new Shut(); return this.#bear(null); }
    const by = this.#opener && memberOf(this.#sealed, this.#opener);
    if (by) return { h: this.#opener!, me: by.id };
    if (this.#lost) throw new Shut(true);
    if (![...this.#sealed.members.keys()].some((id) => ownerId(id) === this.#me)) throw new Shut(!this.#s.seeds.drop);
    let seed: Bytes | null;
    try { seed = await this.#s.seeds.load('sealed'); } catch { this.#lost = true; throw new Shut(true); }
    // Stopped just after it came in, this device never kept one. Otherwise the person said no.
    if (!seed) { this.#lost = !this.#s.store.slot('opens'); throw new Shut(this.#lost); }
    const h = await holder(seed), mine = memberOf(this.#sealed, h);
    // Stopped after the new key was kept and before the ring heard of it, or a copy of another device that has a new id now.
    if (!mine || ownerId(mine.id) !== this.#me) { this.#lost = true; throw new Shut(true); }
    this.#opens();
    return { h, me: mine.id };
  }
  /** Remember that this device has a key to the sealed ring, so that no answer is known to be a no. */
  #opens(): void { if (!this.#s.store.slot('opens')) this.#s.store.write({ slots: { opens: utf8('1') } }); }
  /** The same for a new way in. The vault never waits for the sealed ring: when this device's key to it has gone, null, and the newcomer opens the records alone. */
  async #forNewcomer(): Promise<Opener | null> { try { return await this.#openSealed(); } catch (e) { if (e instanceof Shut && e.lost) return null; throw e; } }

  // ---- more ways in ----

  /** Make a passkey that opens the vault. false: it can sign in but gives no secret, so it would open nothing and was not added. Whether it opens the sealed values too is in `holders`. */
  async addPasskey(p: Passkeys): Promise<{ credential: Bytes; host: string; id: string } | false> {
    const made = await p.create(this.#needVault(), PRF_INPUT);
    if (!made.prf) return false;
    const id = newMemberId(), h = await passkeyHolder(made.prf, 'vault'), s = await passkeyHolder(made.prf, 'sealed');
    await this.#change(async (v, sealed) => { await v.letIn(memberEntry(v.ring.ring, h, 'passkey', id)); await sealed?.letIn(memberEntry(sealed.ring.ring, s, 'passkey', id)); }, await this.#forNewcomer());
    return { credential: made.credential, host: made.host, id };
  }
  /**
   * A new paper key. Show the text once, and call `wroteDown` when the person says so: until then it opens the vault, counts for nothing, and the one
   * before it goes on working. One that nobody wrote down goes when the next is made.
   * `without`: nothing here opens the sealed values, and the person knows. The new key then opens the records and not those.
   */
  async newPaper(without = false): Promise<string> {
    const vault = this.#needVault(), opens = without ? null : await this.#forNewcomer(), secret = newRecoverySecret(), id = newMemberId(), h = await paperHolder(secret, 'vault'), s = await paperHolder(secret, 'sealed');
    // The note at the door first. A key in the ring that finds no vault would be worse than a note that nobody asks for.
    const r = await this.call('paperPut', { id, name: paperName(secret), note: paperNote(secret, vault) });
    if (isNo(r)) throw new Refused(r.no);
    await this.#change(async (v, sealed) => {
      await v.takeOut(v.ring.unsure.filter((x) => x !== id));
      await v.letIn(memberEntry(v.ring.ring, h, 'paper', id)); await sealed?.letIn(memberEntry(sealed.ring.ring, s, 'paper', id));
    }, opens);
    this.#fresh = { id, opens: opens && { me: opens.me, h: opens.h } };
    return recoveryText(secret);
  }
  /** The person has the paper key on paper. Written here first, so that it is done with the next round if there is no connection now. */
  async wroteDown(id = this.#fresh?.id ?? this.#lock.ring.unsure[0]): Promise<void> {
    if (!id) return;
    this.#s.store.write({ slots: { wrote: utf8(id) } });
    await this.finish();
  }
  /** What a step before this left to do. Sync asks at the start of every round. */
  async finish(): Promise<void> {
    const b = this.#s.store.slot('wrote'); if (!b || !this.#vault) return;
    const id = text(b), opens = this.#fresh?.id === id ? this.#fresh.opens : null;
    await this.#change((v) => (v.ring.members.has(id) ? sureOf(v, id) : undefined), opens, { wrote: null });
    this.#fresh = null;
  }
  #needVault(): Bytes { if (!this.#vault) throw new Error('no vault yet'); return this.#vault; }

  /**
   * Take holders out: a lost phone, an old paper key. The key changes in the same step, so they open nothing written from now on.
   * false: done for the records, but the sealed ring needs a fingerprint first. Call again when there is one.
   */
  async remove(ids: string[]): Promise<boolean> {
    if (ids.includes(this.#me)) throw new Error('a device cannot take itself out');
    let opens: Opener | null = null;
    if (this.holders.some((h) => h.sealed && ids.includes(h.id)) || this.#left().length) try { opens = await this.#openSealed(); } catch (e) { if (!(e instanceof Shut)) throw e; }
    await this.#change((v) => v.takeOut(ids), opens);
    return this.sealedGone || !this.#left().length;
  }
  /** Those who are still in the sealed ring and no longer in the vault. They reach nothing, because the server knows them no more. */
  #left(): string[] { return [...this.#sealed?.members.keys() ?? []].filter((id) => !this.#lock.ring.members.has(ownerId(id))); }

  /**
   * This device turned out to be a copy of another (a restored backup). It takes a new key and a new number, and leaves the old
   * ones to the other. If the other one is gone, the person can take it out of the list like any lost device.
   * Refused 'lone' when nothing but this one device opens the vault: a paper key must be made first, and then this works.
   */
  async renew(): Promise<void> {
    await this.refresh();
    const next = await this.#next(this.#lock.ring.ring);
    await this.#change((v) => v.letIn(memberEntry(v.ring.ring, next.h, 'device', next.id)));
    // Its sealed key stays under the old id, which it can no longer use: sealed values are shut here until a passkey or paper key opens them.
    await this.#become(this.#needVault(), next, { vault: this.#lock.ring, sealed: this.#sealed });
  }

  /** Forget everything, everywhere. The app then wipes this device. */
  async erase(): Promise<void> {
    if (!this.#vault) return;
    const r = await this.call('erase', { sure: true });
    if (isNo(r) && r.no !== 'unknown') throw new Refused(r.no);
  }

  // ---- coming in from outside ----

  /** The key this device will have in the ring `ring`. It is kept beside the one in use before anyone hears of it. After a stop it is the same one, so nobody is let in twice. */
  async #next(ring: string): Promise<{ seed: Bytes; h: Holder; id: string }> {
    const slot = this.#s.store.slot('coming'), kept = slot && text(slot) === ring ? await this.#s.seeds.load('vault') : null; let seed: Bytes | null = kept?.length === 64 ? kept.slice(32) : null;
    if (!seed) { seed = newDeviceSeed(); await this.#s.seeds.save('vault', concat(this.#seed, seed)); this.#s.store.write({ slots: { coming: utf8(ring) } }); }
    return { seed, h: await holder(seed), id: idFor(this.#s.seeds, seed) };
  }
  /** From here on this device is `next`. One write says so. Before it the old key counts, after it the new one, and both are there. */
  async #become(vault: Bytes, next: { seed: Bytes; h: Holder; id: string }, rings: Rings, sealed?: { seed: Bytes; h: Holder }): Promise<void> {
    const lock = await Lock.open(rings.vault, next.id, next.h);
    this.#s.store.write({ slots: { me: utf8(next.id), vault, token: null, coming: null, opens: null, wrote: null, began: null, 'ring.vault': packRing(rings.vault), 'ring.sealed': rings.sealed ? packRing(rings.sealed) : null, 'new.vault': null, 'new.sealed': null } });
    this.#me = next.id; this.#holder = next.h; this.#seed = next.seed; this.#lock = lock; this.#vault = vault; this.#token = null; this.#sealed = rings.sealed; this.#lost = false; this.#fresh = null;
    // This device is in. If it is stopped here, the next start tidies the first, and a passkey or a paper key puts back the second.
    try { await this.#s.seeds.save('vault', next.seed); } catch { /* the next start does it */ }
    if (sealed && rings.sealed && memberOf(rings.sealed, sealed.h)) try { await this.#s.seeds.save('sealed', sealed.seed); this.#opens(); } catch { this.#lost = true; }
  }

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
    const as = await this.#session(h, vault);
    if ('no' in as) throw new Refused(as.no);
    const read = () => this.#read(as);
    for (let have = await read(), tries = 0; ; have = await read(), tries++) {
      const by = memberOf(have.vault, h), other = have.sealed && memberOf(have.sealed, s); if (!by) throw new Refused('unknown');
      const next = await this.#next(have.vault.ring), seed = newDeviceSeed(), sealed = { seed, h: await holder(seed) };
      const d = await draft(have, { me: by.id, h }, other ? { me: other.id, h: s } : null, async (v, x) => {
        if (v.ring.unsure.includes(by.id)) await sureOf(v, by.id);          // it was typed in, so it has been written down
        await v.letIn(memberEntry(v.ring.ring, next.h, 'device', next.id));
        if (!x || this.#s.seeds.drop) return;
        await x.takeOut([...x.ring.members.keys()].filter((id) => ownerId(id) === next.id));
        await x.letIn(memberEntry(x.ring.ring, sealed.h, 'device', sealedId(next.id)));
      });
      const changes = { vault: d.v.ops, sealed: d.s?.ops ?? [] };
      if (changes.vault.length + changes.sealed.length) {
        const r = await this.#s.transport.call('ringAdd', changes, as);
        if (isNo(r)) { if (r.no !== 'behind' || tries > 4) throw new Refused(r.no); continue; }
      }
      return this.#become(vault, next, { vault: d.v.ring, sealed: d.s?.ring ?? have.sealed }, sealed);
    }
  }
  /** Both rings from their first change on, as a new device sees them. */
  #read(as: Pass): Promise<Rings> {
    return readRings(async (which, after) => { const r = await this.#s.transport.call('ring', { which, after }, as); if (isNo(r)) throw new Refused(r.no); return r.changes; }, null, null);
  }
  #mustBeNew(): void { if (this.#vault) throw new Error('this device already has a vault'); }

  // ---- linking: the same secret on both devices, from a QR code ----

  /** While two devices meet, a network that drops for a moment and a server that rests are waited out, for as long as the code is good. */
  async #patiently<T>(ask: () => Promise<T | undefined>, stop?: AbortSignal): Promise<T> {
    for (let waited = 0, missed = 0; waited < TIMES.mailbox;) {
      if (stop?.aborted) throw new LinkFailed('stopped');
      let rest = waited < 60_000 ? 2_000 : 4_000;
      try { const got = await ask(); if (got !== undefined) return got; missed = 0; } catch (e) {
        if (e instanceof Resting) rest = 10_000; else if (!(e instanceof Offline) || ++missed > 10) throw e;
      }
      await (this.#s.wait ?? pause)(rest); waited += rest;
    }
    throw new LinkFailed('nobody answered');
  }
  async #put(secret: Bytes, slot: Slot, msg: Bytes, stop?: AbortSignal): Promise<void> {
    const body = { name: mailboxName(secret), slot, body: sealNote(secret, slot, msg) };       // the same bytes each time, so that a lost answer is no second note
    const r = await this.#patiently(() => this.#s.transport.call('linkPut', body), stop);
    if (isNo(r)) throw new LinkFailed(r.no);
  }
  async #look(secret: Bytes, slot: Slot): Promise<Bytes | undefined> {
    const r = await this.#s.transport.call('linkGet', { name: mailboxName(secret), slot });
    if (!isNo(r)) { try { return openNote(secret, slot, r.body); } catch { throw new LinkFailed('not ours'); } }
    if (r.no !== 'wait' && r.no !== 'unknown') throw new LinkFailed(r.no);     // unknown: the old device has not scanned the code yet
    return undefined;
  }
  #get(secret: Bytes, slot: Slot, stop?: AbortSignal): Promise<Bytes> { return this.#patiently(() => this.#look(secret, slot), stop); }
  /** On the device that is already in. `stop`: the person went away. Show the digits, ask, and only then `letIn`. */
  async linkOther(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; letIn: () => Promise<void> }> {
    const vault = this.#needVault(); if (this.alone) await this.refresh(); if (this.alone) throw new Refused('lone');
    let opens = await this.#forNewcomer();
    if (opens?.born) { await this.#change(() => {}, opens); opens = { me: opens.me, h: opens.h }; }        // the newcomer agrees to a ring that is there
    const old1 = cbor([vault, this.#lock.ring.ring, opens ? this.#sealed!.ring : null]), opened = await this.call('linkOpen', { name: mailboxName(secret) });
    if (isNo(opened)) throw new Refused(opened.no);
    await this.#put(secret, 'old1', old1, stop);
    const new1 = await this.#get(secret, 'new1', stop), old2 = rand(32);
    await this.#put(secret, 'old2', old2, stop);
    const new2 = await this.#get(secret, 'new2', stop);
    if (!kept(secret, new1, new2)) throw new LinkFailed('changed its mind');
    const [entry, sealed] = decode(new2) as [Member, Member | null];
    if (entry.kind !== 'device' || entry.role !== 'owner' || (sealed && ownerId(sealed.id) !== entry.id)) throw new LinkFailed('not a device');
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      letIn: async () => {
        await this.#change(async (v, s) => {
          await v.letIn(entry); if (!s || !sealed || isBare(entry.id)) return;
          await s.letIn(sealed); await s.takeOut([...s.ring.members.keys()].filter((id) => ownerId(id) === entry.id && id !== sealed.id));       // from an earlier try
        }, opens);
        await this.#put(secret, 'old3', utf8('in'), stop);
      },
    };
  }
  /** On the new device. `come` finishes once the person has said yes on the other one. */
  async linkHere(secret: Bytes, stop?: AbortSignal): Promise<{ digits: string; come: () => Promise<void> }> {
    this.#mustBeNew();
    const old1 = await this.#get(secret, 'old1', stop), [vault, ring, sealedRing] = decode(old1) as [Bytes, string, string | null];
    const next = await this.#next(ring), seed = newDeviceSeed(), sealed = { seed, h: await holder(seed) };
    const new2 = cbor([memberEntry(ring, next.h, 'device', next.id), sealedRing && memberEntry(sealedRing, sealed.h, 'device', sealedId(next.id))]), new1 = commitment(secret, new2);
    await this.#put(secret, 'new1', new1, stop);
    const old2 = await this.#get(secret, 'old2', stop);
    await this.#put(secret, 'new2', new2, stop);
    return {
      digits: digits(secret, { old1, new1, old2, new2 }),
      come: async () => {
        // The ring itself says when this device is in. The note only says it sooner: the other device may have been stopped before it could leave one.
        let looks = 0;
        const as = await this.#patiently(async () => {
          if (!await this.#look(secret, 'old3') && ++looks % 5) return undefined;
          const s = await this.#session(next.h, vault); if (!('no' in s)) return s;
          if (s.no !== 'unknown') throw new LinkFailed(s.no);
          return undefined;
        }, stop), got = await this.#patiently(() => this.#read(as), stop).catch((e: unknown) => { throw e instanceof RingError ? new LinkFailed('another vault') : e; });
        // Our consent was to these two rings. A server that shows us others is caught here.
        if (got.vault.ring !== ring || (sealedRing && got.sealed?.ring !== sealedRing)) throw new LinkFailed('another vault');
        await this.#become(vault, next, got, sealed);
      },
    };
  }
}
