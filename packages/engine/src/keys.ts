// Everything about keys that a page can ask for: an invite, the key at Google, coming back, a lost device, and showing what is sealed. An account from before Google still opens its old lock here (260).
// It has a way of its own beside views and commands. A page keeps what those give back and draws it again, and a key must never be in there.
// What was touched or typed is used for one step and then dropped. Nothing here is written down, except an invite that still waits for a connection.
import { type Bytes, type Passkeys, parseRecovery, PRF_INPUT, TooNew } from '@vidura/crypto';
import { CameIn, Fault, Forgotten, Offline, Outdated, Refused, Removed, Resting, Shut, Strange, Unopenable } from '@vidura/sync';
import type { Id } from '@vidura/core';
import { K } from './keys-lines.ts';
import { L } from './lines.ts';
import { own, type OwnLock } from './own-lock.ts';
import type { Vault } from './vault.ts';

/** What the browser or the phone gave back after a finger, a face or a code. The same shape as in packages/phone. `prf` opens the vault: it is passed on at once and kept nowhere. */
export interface Touched { credential: Bytes; host: string; vault: Bytes; stays?: boolean; prf?: { vault: Bytes; sealed: Bytes } }
export type KeyStep =
  | { step: 'invite'; code: string }                              // `code` empty: to begin without an invite (decision 244). From the address of an invite. Without a connection it is kept and used later
  | { step: 'ask' }                                               // what a passkey has to be asked. Ask for it before the tap, because a browser opens its sheet only right after one
  | { step: 'passkey'; made: Touched }                               // a key that Google keeps, and not the device (issue 171): let it in
  | { step: 'finger'; with?: Touched; paper?: string }            // opens the lock of the sealed facts for the next step or command, for a minute at most
  | { step: 'stop' }                                              // no to a key on paper that an older version asked for, on any device
  | { step: 'goOn' }                                              // one piece of the copy does not open (`stopped: 'broken'`): go on without it
  | { step: 'renew' }                                             // this is a copy of another device (`stopped: 'copy'`): go on as one of its own
  | { step: 'again' }                                             // copying has stopped (`stopped: 'fault'`): look once more
  | { step: 'enter'; with: Touched }                              // a device that is new comes in with the key at Google
  | { step: 'back'; with: Touched }                               // this device was in and is not any more (`ask.out`): in again with a lock of the same records. What is here stays, and goes with it
  | { step: 'whose'; with: Touched }                              // does this lock open any records? Nobody comes in with it. `nothing`: none any more
  | { step: 'out'; id: string; was: Touched; made: Touched; key?: 'goes' | 'stays' }      // a device goes that knows the key at Google: a new key for the old one, and both go at once. `key`: as in `remove`
  | { step: 'remove'; id: string; key?: 'goes' | 'stays' }         // a lost device, or a way in that is not to be used again. `key`: the answer where the view `device` asks about the key on paper that it knows
  | { step: 'hear' }                                              // ask the server now, because somebody looks at what may have changed. The pages draw what came
  | { step: 'keep'; kind: string; key: string }                   // of two that were sealed apart, this one is right. The other goes
  | { step: 'afresh' }                                            // nothing opens what was sealed before (`Status.sealedGone`): begin a new lock. The old ones stay where they are
  | { step: 'show'; kind: string };                               // one sealed fact, for the eyes
/** Every step, and whether it could change who can open the records. test/gate.test.ts tries each that does at a shut lock, so a new one has to be put here. */
export const STEPS = {
  invite: false, ask: false, finger: false, hear: false, show: false, goOn: false, again: false, enter: false, back: false, whose: false, stop: false, keep: false,
  passkey: true, remove: true, out: true, renew: true, afresh: true,
} as const satisfies Record<KeyStep['step'], boolean>;
export interface KeyBack {
  ok: boolean; line?: string;
  /** Touch the passkey or type the paper key (`finger`), and then ask again. */
  need?: 'finger';
  /** The records are here, as far as the server has them. */
  whole?: true;
  /** That lock opens nothing any more: its records were forgotten, or it was closed. */ nothing?: true; /** The new key is in, whatever became of the rest. */ added?: true; /** So many devices came in today that no other can before tomorrow. */ later?: true;
  /** This invite has made a place already, or never could. */ used?: true; /** Nobody new comes in without an invite now. */ shut?: true;
 
  /** This Vidura is too old for the server, or for what another device wrote. Only a newer one can go on. */
  outdated?: true;
  /** `first`: open the lock with `finger` before a passkey is made, or it would be made for nothing. */
  ask?: { user?: Bytes; input: { vault: Bytes; sealed: Bytes }; first?: true; /** There is, or was, a key at Google for these records. */ google?: true; /** And it is there now. Without it the lock is one from before Google, if there is any. */ has?: true; /** This device is not in any more. key: its own key has gone. */ out?: 'removed' | 'forgotten' | 'key' };
  value?: string;
  /** Two or more were sealed apart. `value` is missing where nothing opens one any more. */
  values?: { key: string; value?: string }[];
}

export interface KeysOf {
  /** What somebody's own lock is on this device, for the words. */
  own?: OwnLock | undefined;
  /** Opens this device's place if it is not open yet. */
  vault(): Promise<Vault>;
  /** This device's own key to its records has gone: which ones they are. */
  lost(): Bytes | undefined;
  /** Opens its place with a lock instead, and this device is a new one there. */
  mend(by: Passkeys): Promise<Vault>;
  /** The phone's app, which is made newer in another way than a page. */
  app: boolean;
  /** Remember an invite that could not be used yet. */
  invite: { get(): string | undefined; set(code: string | undefined): void };
  /** The server said what it has opened for this vault (opens.ts). Back come the words that are new here. */
  opens(words: string[]): string[];
  /** This device is in a vault now, or something was let in or taken out. */
  changed(what: 'joined' | 'ring'): void;
  /** One sealed fact, or all that were sealed apart. undefined: there is none. */
  reveal(kind: string): Promise<Pick<KeyBack, 'value' | 'values' | 'line'> | undefined>;
  /** This one of them is right. false: it is not there, or does not open. */
  settle(kind: string, key: string): Promise<boolean>;
  /** The newest thing another device wrote, ready to say. */
  upTo(): string;
  nameOf(id: Id): string;
}

const MINUTE = 60_000;
/** Why it did not work, in words a person can use. Undefined: a mistake of ours. */
function why(e: unknown): string | undefined {
  if (e instanceof Offline) return L.keys.offline;
  if (e instanceof Resting) return K.resting;
  if (e instanceof Forgotten) return K.forgotten;
  if (e instanceof Removed) return K.removed;
  if (e instanceof Outdated || e instanceof TooNew) return K.update;
  if (e instanceof Fault || e instanceof Strange) return K.fault;
  if (e instanceof Unopenable) return K.sealedLost;
  if (e instanceof Refused) return ({ code: K.code, full: K.tooMany, unknown: K.notOurs, gone: K.forgotten } as Record<string, string>)[e.why] ?? K.fault;
  return undefined;
}

export function keysOf(o: KeysOf) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The lock is shut again after the step it was opened for. */
  const shut = (v: Vault) => { clearTimeout(timer); v.account.shut(); };

  /** This device is in. Are the records? If copying stopped on the way, that is what is said, and not that they need a connection. */
  const came = (v: Vault, all: string): string => { const why = v.stopped(); return v.copied() !== undefined ? all : why ? `${K.inside} ${why}` : L.keys.coming; };

  const whole = (v: Vault) => (v.copied() !== undefined && !v.stopped() ? { whole: true as const } : {});

  async function begin(code: string): Promise<KeyBack> {
    if (!code) {
      // Nothing is kept for later: whoever comes without an invite taps the button again. The same rings get the same place, also when an answer was lost.
      const v = await o.vault(); if (v.account.vault) return { ok: true };
      try { await v.account.begin(''); } catch (e) { if (e instanceof Refused && e.why === 'code') return { ok: false, shut: true }; if (e instanceof Refused && e.why === 'tomorrow') return { ok: false, line: K.tomorrow }; throw e; }
      o.changed('joined'); void v.go(); return { ok: true };
    }
    // Whoever has a vault already may have been given a code that opens something for it. Any other code does nothing here, and is not used up.
    const v = await o.vault(); if (v.account.vault) { const r = await v.account.call('opens', { code }).catch(() => undefined); if (r && 'no' in r) { o.invite.set(undefined); return { ok: true }; } const more = r ? o.opens(r.opens) : []; o.invite.set(r ? undefined : code); const line = [more.includes('medicines') ? L.medicines.open : '', more.includes('choices') ? K.choices : ''].filter(Boolean).join(' '); return { ok: true, ...(line ? { line } : {}) }; }
    o.invite.set(code);
    try { await v.account.begin(code); } catch (e) {
      if (e instanceof Offline || e instanceof Resting) return { ok: true, line: K.inviteWaits };
      if (!(e instanceof Outdated)) o.invite.set(undefined);         // the newer Vidura uses it
      throw e;
    }
    o.invite.set(undefined); o.changed('joined'); void v.go(); return { ok: true };
  }

  async function step(s: KeyStep): Promise<KeyBack> {
    if (s.step === 'invite') return begin(s.code);
    // A device that lost its own key has no vault to open. It can still say whose records it holds, and come in again.
    const by = (t: Touched): Passkeys => ({ create: async () => t, get: async () => t }), opened = await o.vault().catch((e: unknown) => { const user = o.lost(); if (!user || (s.step !== 'ask' && s.step !== 'back')) throw e; return user; });
    if (opened instanceof Uint8Array) {
      if (s.step !== 'back') return { ok: true, ask: { user: opened, input: PRF_INPUT, google: true, out: 'key' } }; if (!s.with.prf) return { ok: false, line: K.noSecret };
      const v = await o.mend(by(s.with)); o.changed('joined'); await v.go(); return { ok: true, line: came(v, K.back(o.upTo())), ...whole(v) };
    }
    const v = opened, { account } = v;
    switch (s.step) {
      case 'ask': return { ok: true, ask: { ...(account.vault ? { user: account.vault } : {}), input: PRF_INPUT, ...(account.guarded ? { first: true as const } : {}), ...(account.vault && account.hadGoogle ? { google: true as const } : {}), ...(account.vault && account.hasGoogle ? { has: true as const } : {}), ...((x) => (x ? { out: x } : {}))(v.out()) } };
      case 'finger': {
        const by = s.with ?? s.paper; if (!by) return { ok: false };
        if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: K.mistyped };
        if (!await account.unlock(by)) return { ok: false, line: s.with && !s.with.prf ? K.noSecret : K.notOurs };
        if (account.hollow) o.changed('ring');
        clearTimeout(timer); timer = setTimeout(() => { account.shut(); }, MINUTE); (timer as { unref?(): void }).unref?.(); return { ok: true };
      }
      case 'passkey': {
        const made = await account.addPasskey({ create: async () => s.made, get: async () => null }, true); shut(v); if (!made) return { ok: false, line: K.noSecret };
        o.changed('ring'); void v.go(); return { ok: true, line: K.google };
      }
      case 'stop': { const stopped = await account.stopPaper(); o.changed('ring'); void v.go(); return stopped ? { ok: true, line: K.stoppedIt } : { ok: false, line: K.madeAlready }; }
      case 'renew': { try { await account.renew(true); } finally { shut(v); } o.changed('joined'); await v.go(); return { ok: true, line: K.renewed }; }
      case 'goOn': return await v.goOn() ? { ok: true, line: K.wentOn } : { ok: false, line: L.keys.failed };
      case 'again': return await v.again() ? { ok: true, line: K.again } : { ok: false, line: K.still };
      case 'enter': {
        if (account.vault) return { ok: false, line: K.already };
        if (!await account.enterWithPasskey(by(s.with))) return { ok: false, line: K.noSecret };
        o.invite.set(undefined); o.changed('joined'); await v.go();
        return { ok: true, line: came(v, K.back(o.upTo())), ...whole(v) };
      }
      case 'back': {
        // Whoever is in needs none of this. Records that were forgotten everywhere are brought back by nobody: the person said so on another device.
        if (v.out() !== 'removed') return { ok: false, line: v.out() ? K.forgotten : K.already };
        if (!await v.comeBack(by(s.with))) return { ok: false, line: K.noSecret };
        o.changed('joined'); await v.go(); return { ok: true, line: came(v, K.back(o.upTo())), ...whole(v) };
      }
      case 'whose': { const there = await account.opensAny({ create: async () => s.with, get: async () => s.with }); return there ? { ok: true } : { ok: false, nothing: true, line: K.notOurs }; }
      case 'out': {
        // The page asks about the key on paper that this device knows. Without an answer nothing begins, or the key would stay and nobody would say so.
        const paper = account.keyBehind(s.id); if (paper && !s.key) return { ok: false, line: L.keys.keyToo };
        // The new key first, with the old one behind it. Then the new one stands behind the change that takes the device and the old key out together.
        if (!await account.unlock(s.was)) return { ok: false, line: K.notOurs }; const made = await account.addPasskey({ create: async () => s.made, get: async () => null }, true); shut(v); if (!made) return { ok: false, line: K.noSecret };
        const old = account.holders.filter((h) => h.id !== made.id && !!h.google).map((h) => h.id); o.changed('ring');
        try { if (!await account.unlock(s.made)) return { ok: false, added: true, line: L.keys.failed }; await account.remove([s.id, ...old, ...(paper && s.key === 'goes' ? [paper] : [])]); } catch (e) { return { ok: false, added: true, line: why(e) ?? L.keys.failed }; } finally { shut(v); }
        o.changed('ring'); void v.go(); return { ok: true, added: true, line: paper && s.key === 'goes' ? K.shutOutBoth : K.shutOut };
      }
      case 'remove': {
        const kind = account.holders.find((h) => h.id === s.id)?.kind, key = account.keyBehind(s.id); let whole: boolean;
        if (key && !s.key) return { ok: false, line: L.keys.keyToo }; const both = key && s.key === 'goes' ? K.shutOutBoth : undefined;
        try { whole = await account.remove(key && s.key === 'goes' ? [s.id, key] : [s.id]); } finally { shut(v); }
        o.changed('ring'); void v.go(); return whole ? { ok: true, line: kind === 'device' ? both ?? K.shutOut : L.keys.wayGone } : { ok: false, need: 'finger', line: K.sealedLeft };
      }
      case 'hear': { await v.go(); return { ok: true }; }
      case 'keep': { try { return await o.settle(s.kind, s.key) ? { ok: true, line: K.chosen } : { ok: false, line: K.sealedLost }; } finally { shut(v); } }
      case 'afresh': { try { await account.sealAnew(); } finally { shut(v); } o.changed('ring'); void v.go(); return account.sealedGone ? { ok: false, line: L.keys.failed } : { ok: true, line: K.begunAfresh }; }
      case 'show': { const { half } = account; try { const got = await o.reveal(s.kind); return got ? { ok: true, ...got } : { ok: false }; } catch (e) { if (half && e instanceof Shut) return { ok: false, need: 'finger', line: K.withoutSealed }; throw e; } finally { shut(v); } }
    }
  }
  /** Every line about keys goes out here, and here it gets the word for the lock in this person's hand. */
  const worded = (b: KeyBack): KeyBack => (b.line ? { ...b, line: own(b.line, o.own) } : b), told = async (s: KeyStep): Promise<KeyBack> => {
      try { return await step(s); } catch (e) {
        if (e instanceof Shut) return { ok: false, need: 'finger' };
        if (e instanceof Offline) o.vault().then(shut, () => { /* there is none yet */ });          // the lock that was opened for this waits for no other step
        if (e instanceof CameIn) { o.changed('ring'); return { ok: false, line: K.cameWith(o.nameOf(e.ids[0])) }; }
        if (e instanceof Outdated || e instanceof TooNew) return { ok: false, line: o.app ? K.updateApp : K.update, outdated: true };
        return { ok: false, line: why(e) ?? L.keys.failed, ...(e instanceof Refused && e.why === 'code' ? { used: true as const } : {}), ...(e instanceof Refused && e.why === 'full' && (s.step === 'enter' || s.step === 'back') ? { later: true as const } : {}), ...((e instanceof Refused && (e.why === 'unknown' || e.why === 'gone')) || e instanceof Forgotten || e instanceof Removed ? { nothing: true as const } : {}) };
      }
    };
  return {
    begin,
    step: async (s: KeyStep): Promise<KeyBack> => worded(await told(s)),
    /** Everything is being forgotten, or the records move to another window. */
    end() { clearTimeout(timer); },
  };
}
