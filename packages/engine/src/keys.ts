// Everything about keys that a page can ask for: an invite, a passkey, the paper key, coming back, linking, a lost device, and showing what is sealed.
// It has a way of its own beside views and commands. A page keeps what those give back and draws it again, and a key must never be in there.
// What was touched or typed is used for one step and then dropped. Nothing here is written down, except an invite that still waits for a connection.
import { type Bytes, newLinkSecret, parseRecovery, PRF_INPUT, unb64, b64, TooNew } from '@vidura/crypto';
import { Fault, Forgotten, LinkFailed, Offline, Outdated, Refused, Removed, Resting, Shut, Unopenable } from '@vidura/sync';
import type { Id } from '@vidura/core';
import { L } from './lines.ts';
import { own, type OwnLock } from './own-lock.ts';
import type { Vault } from './vault.ts';

/** What the browser or the phone gave back after a finger, a face or a code. The same shape as in packages/phone. `prf` opens the vault: it is passed on at once and kept nowhere. */
export interface Touched { credential: Bytes; host: string; vault: Bytes; stays?: boolean; prf?: { vault: Bytes; sealed: Bytes } }
/** Google's word on who signed in, and the bytes whose hash the page had put into the question. */
export interface Signed { token: string; seed: Bytes }
export type KeyStep =
  | { step: 'invite'; code: string }                              // from the address of an invite. Without a connection it is kept and used later
  | { step: 'ask' }                                               // what a passkey has to be asked. Ask for it before the tap, because a browser opens its sheet only right after one
  | { step: 'passkey'; made: Touched; /** A device waits with this code. The touch that makes the very first lock lets that one in too, and opens nothing else. */ goOn?: string }                            // one was made: let it in
  | { step: 'finger'; with?: Touched; paper?: string }            // opens the lock of the sealed facts for the next step or command, for a minute at most
  | { step: 'paper' }                                             // make a key on paper. It comes back once, in `paper`
  | { step: 'wait' }                                              // no lock is at hand: ask for a key on paper, to be made on this device in three days. Every device says so until then
  | { step: 'stop' }                                              // no to that, on any device
  | { step: 'wrote' }                                             // the key on paper is on paper. Until this is said it does not count, and the one before it goes on working
  | { step: 'goOn' }                                              // one piece of the copy does not open (`stopped: 'broken'`): go on without it
  | { step: 'renew' }                                             // this is a copy of another device (`stopped: 'copy'`): go on as one of its own
  | { step: 'again' }                                             // copying has stopped (`stopped: 'fault'`): look once more
  | { step: 'enter'; with?: Touched; paper?: string }             // "I have used Vidura before"
  // A Google account, in two rounds each, because the file with half the key is written and read by the page. `sign`: what Google sent back, and what had been put into it.
  | { step: 'account' }                                           // two halves for a new one. Theirs comes back in `half`, to be put into the file `file`
  | { step: 'accountIn'; sign: Signed }                           // it lies there now: let it in
  | { step: 'accountFind'; sign: Signed }                         // "I have used Vidura before": which file?
  | { step: 'accountEnter'; half: Bytes }                         // what lay in it. Answers with `yours`, a question, before anything is let in
  | { step: 'accountYes' }                                        // they are
  | { step: 'code' }                                              // a new code for a second device, to show
  | { step: 'link'; secret: string }                              // the same code on both devices. Answers with the six digits
  | { step: 'yes' } | { step: 'no' }                              // the digits are the same, or not. On the new device `yes` waits for the other one's yes
  | { step: 'remove'; id: string }                                // a lost device, or a way in that is not to be used again
  | { step: 'hear' }                                              // ask the server now, because somebody looks at what may have changed. The pages draw what came
  | { step: 'keep'; kind: string; key: string }                   // of two that were sealed apart, this one is right. The other goes
  | { step: 'afresh' }                                            // nothing opens what was sealed before (`Status.sealedGone`): begin a new lock. The old ones stay where they are
  | { step: 'show'; kind: string };                               // one sealed fact, for the eyes
/** Every step, and whether it could change who can open the records. test/gate.test.ts tries each that does at a shut lock, so a new one has to be put here. */
export const STEPS = {
  invite: false, ask: false, finger: false, hear: false, show: false, goOn: false, again: false, code: false, account: false, accountFind: false, accountEnter: false, accountYes: false, no: false, enter: false, wait: false, stop: false, keep: false,
  passkey: true, accountIn: true, paper: true, wrote: true, link: true, yes: true, remove: true, renew: true, afresh: true,
} as const satisfies Record<KeyStep['step'], boolean>;
export interface KeyBack {
  ok: boolean; line?: string;
  /** Touch the passkey or type the paper key (`finger`), and then ask again. */
  need?: 'finger';
  /** The records are here, as far as the server has them. */
  whole?: true;
  /** No second device before something besides this one opens the records. */
  lone?: true;
  /** This invite has made a place already, or never could. */ used?: true;
  /** This device, after it let another one in: it may be the one that is given away. */ me?: Id;
  /** The passkey is on this device and nowhere else, so a key on paper is still needed. */
  stays?: true;
  /** This Vidura is too old for the server, or for what another device wrote. Only a newer one can go on. */
  outdated?: true;
  /** `first`: open the lock with `finger` before a passkey is made, or it would be made for nothing. */
  ask?: { user?: Bytes; input: { vault: Bytes; sealed: Bytes }; first?: true };
  /** Half a key that goes into the person's own folder, and the name of its file there. */
  half?: Bytes; file?: string;
  /** "Are these yours?": since when the account opens the records, and what else does. */
  yours?: string;
  paper?: string; link?: string; secret?: string; digits?: string; side?: 'old' | 'new'; value?: string;
  /** Two or more were sealed apart. `value` is missing where nothing opens one any more. */
  values?: { key: string; value?: string }[];
}

export interface KeysOf {
  /** What somebody's own lock is on this device, for the words. */
  own?: OwnLock | undefined;
  /** Opens this device's place if it is not open yet. */
  vault(): Promise<Vault>;
  /** The app's own address, for the link in a code. */
  base: string;
  /** The phone's app, which is made newer in another way than a page. */
  app: boolean;
  /** Remember an invite that could not be used yet. */
  invite: { get(): string | undefined; set(code: string | undefined): void };
  /** This device is in a vault now, or something was let in or taken out. */
  changed(what: 'joined' | 'ring'): void;
  /** Is this way in on this device and nowhere else, or does its keeper have a second copy? Written down beside its name. */
  kept(id: Id, stays: boolean): void;
  /** One sealed fact, or all that were sealed apart. undefined: there is none. */
  reveal(kind: string): Promise<Pick<KeyBack, 'value' | 'values' | 'line'> | undefined>;
  /** This one of them is right. false: it is not there, or does not open. */
  settle(kind: string, key: string): Promise<boolean>;
  /** A day in words. */
  day(ms: number): string;
  /** The newest thing another device wrote, ready to say. */
  upTo(): string;
  nameOf(id: Id): string;
}

const MINUTE = 60_000;
/** Why it did not work, in words a person can use. Undefined: a mistake of ours. */
function why(e: unknown): string | undefined {
  if (e instanceof Offline) return L.keys.offline;
  if (e instanceof Resting) return L.keys.resting;
  if (e instanceof LinkFailed) return L.keys.notFound;
  if (e instanceof Forgotten) return L.keys.forgotten;
  if (e instanceof Removed) return L.keys.removed;
  if (e instanceof Outdated || e instanceof TooNew) return L.keys.update;
  if (e instanceof Fault) return L.keys.fault;
  if (e instanceof Unopenable) return L.keys.sealedLost;
  if (e instanceof Refused) return ({ code: L.keys.code, lone: L.keys.lone, full: L.keys.tooMany, near: L.keys.near, guests: L.keys.guests, unknown: L.keys.notOurs, gone: L.keys.forgotten, taken: L.keys.notFound } as Record<string, string>)[e.why] ?? L.keys.fault;
  return undefined;
}

export function keysOf(o: KeysOf) {
  let linking: { stop: AbortController; yes?: () => Promise<void>; side: 'old' | 'new' } | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  /** The touch that made the very first lock, for the link with this code and for nothing else: once, and for a minute at the most. */
  let waiting: { secret: string; by: Touched } | undefined;
  /** One half or both of an account, between two steps of the page. */
  let made: { theirs: Bytes; ours: Bytes } | undefined, found: { ours: Bytes; note: Bytes; theirs?: Bytes } | undefined;
  const end = () => { linking?.stop.abort(); linking = undefined; made = undefined; found = undefined; };
  /** The lock is shut again after the step it was opened for. */
  const shut = (v: Vault) => { clearTimeout(timer); v.account.shut(); };

  /** Does this new way in open the sealed facts too? Not when this device has lost its own key to them. */
  const opens = (v: Vault, id: Id | undefined): boolean => v.account.holders.some((h) => h.id === id && h.sealed);

  /** This device is in. Are the records? If copying stopped on the way, that is what is said, and not that they need a connection. */
  const came = (v: Vault, all: string): string => { const why = v.stopped(); return v.copied() !== undefined ? all : why ? `${L.keys.inside} ${why}` : L.keys.coming; };

  const whole = (v: Vault) => (v.copied() !== undefined && !v.stopped() ? { whole: true as const } : {});

  async function begin(code: string): Promise<KeyBack> {
    const v = await o.vault(); if (v.account.vault) { o.invite.set(undefined); return { ok: true }; }
    o.invite.set(code);
    try { await v.account.begin(code); } catch (e) {
      if (e instanceof Offline || e instanceof Resting) return { ok: true, line: L.keys.inviteWaits };
      if (!(e instanceof Outdated)) o.invite.set(undefined);         // the newer Vidura uses it
      throw e;
    }
    o.invite.set(undefined); o.changed('joined'); void v.go(); return { ok: true };
  }

  async function step(s: KeyStep): Promise<KeyBack> {
    if (s.step === 'invite') return begin(s.code);
    // It is for that one link. Whatever else is asked for first ends it.
    const touched = s.step === 'link' && s.secret === waiting?.secret ? waiting.by : undefined; if (s.step !== 'ask') waiting = undefined;
    const v = await o.vault(), { account } = v;
    switch (s.step) {
      case 'ask': return { ok: true, ask: { ...(account.vault ? { user: account.vault } : {}), input: PRF_INPUT, ...(account.guarded ? { first: true as const } : {}) } };
      case 'finger': {
        const by = s.with ?? s.paper; if (!by) return { ok: false };
        if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: L.keys.mistyped };
        if (!await account.unlock(by)) return { ok: false, line: s.with && !s.with.prf ? L.keys.noSecret : L.keys.notOurs };
        clearTimeout(timer); timer = setTimeout(() => { account.shut(); }, MINUTE); (timer as { unref?(): void }).unref?.(); return { ok: true };
      }
      case 'passkey': {
        const none = !account.holders.some((h) => !h.unsure && h.kind !== 'device'), made = await account.addPasskey({ create: async () => s.made, get: async () => null }); shut(v);
        // Whoever makes the first lock in order to let a device in has just touched it. A second touch of the same lock would prove nothing more. K1's conditions stand at `waiting`.
        if (made && s.goOn && none) { waiting = { secret: s.goOn, by: s.made }; const mine = waiting, late = setTimeout(() => { if (waiting === mine) waiting = undefined; }, MINUTE); (late as { unref?(): void }).unref?.(); }
        if (!made) return { ok: false, line: L.keys.noSecret }; const { stays } = s.made; o.changed('ring'); if (stays !== undefined) o.kept(made.id, stays); void v.go();
        const line = stays ? L.keys.lockedHere : stays === false ? L.keys.locked : L.keys.lockedSomewhere; return { ok: true, line: opens(v, made.id) ? line : `${line} ${L.keys.withoutSealed}`, ...(stays ? { stays: true as const } : {}) };
      }
      case 'paper': {
        const paper = await account.newPaper(); shut(v); o.changed('ring'); void v.go();
        return { ok: true, paper, ...(opens(v, account.holders.find((h) => h.unsure)?.id) ? {} : { line: L.keys.withoutSealed }) };
      }
      case 'wait': case 'stop': {
        const stopped = s.step === 'wait' ? await account.askPaper() : await account.stopPaper(); o.changed('ring'); void v.go(); if (stopped === false) return { ok: false, line: L.keys.madeAlready };
        return { ok: true, line: s.step === 'stop' ? L.keys.stoppedIt : L.keys.waits };
      }
      case 'renew': { try { await account.renew(true); } finally { shut(v); } o.changed('joined'); await v.go(); return { ok: true, line: L.keys.renewed }; }
      case 'wrote': {
        // Without a connection it is remembered, and done with the next round.
        try { await account.wroteDown(); } catch (e) { if (e instanceof Refused && e.why === 'unknown') return { ok: false, line: L.keys.tooLate }; if (!(e instanceof Offline || e instanceof Resting)) throw e; }
        o.changed('ring'); void v.go(); return { ok: true };
      }
      case 'goOn': return await v.goOn() ? { ok: true, line: L.keys.wentOn } : { ok: false, line: L.keys.failed };
      case 'again': return await v.again() ? { ok: true, line: L.keys.again } : { ok: false, line: L.keys.still };
      case 'enter': {
        if (account.vault) return { ok: false, line: L.keys.already };
        if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: L.keys.mistyped };
        const inside = s.with ? await account.enterWithPasskey({ create: async () => s.with!, get: async () => s.with! }) : await account.enterWithPaper(s.paper ?? '');
        if (!inside) return { ok: false, line: s.with ? L.keys.noSecret : L.keys.notOurs };
        o.invite.set(undefined); o.changed('joined'); await v.go();
        return { ok: true, line: came(v, L.keys.back(o.upTo())), ...whole(v) };
      }
      case 'account': { const { file, ...both } = account.newAccount(); made = both; return { ok: true, file, half: both.theirs.slice() }; }
      case 'accountIn': {
        if (!made) return { ok: false, line: L.keys.failed };
        try { await account.addAccount(made, s.sign); } catch (e) { if (e instanceof Refused && e.why === 'closed') return { ok: false, line: L.keys.accountClosed(e.month ?? '') }; if (e instanceof Refused && e.why === 'taken') return { ok: false, line: L.keys.accountTaken }; if (e instanceof Refused && e.why === 'proof') return { ok: false, line: L.keys.accountOld }; throw e; } finally { shut(v); }
        made = undefined; o.changed('ring'); void v.go(); return { ok: true, line: L.keys.accountIn };
      }
      case 'accountFind': {
        if (account.vault) return { ok: false, line: L.keys.already };
        try { const { file, ...rest } = await account.findAccount(s.sign); found = rest; return { ok: true, file }; } catch (e) { if (e instanceof Refused && e.why === 'closed') return { ok: false, line: L.keys.accountClosed(e.month ?? '') }; if (e instanceof Refused && (e.why === 'unknown' || e.why === 'proof')) return { ok: false, line: e.why === 'proof' ? L.keys.accountOld : L.keys.accountNone }; throw e; }
      }
      case 'accountEnter': {
        const mine = found; found = undefined; if (!mine || s.half.length !== 32) return { ok: false, line: L.keys.accountHalf };
        const both = { ...mine, theirs: s.half.slice() as Bytes }, seen = await account.lookByAccount(both); if (!seen) return { ok: false, line: L.keys.accountHalf };
        found = both; return { ok: true, yours: L.keys.yours(o.day(seen.since), seen.devices.filter((d) => !d.browser).length, seen.devices.filter((d) => d.browser).length) };
      }
      case 'accountYes': {
        const mine = found; found = undefined; if (!mine?.theirs || !await account.enterWithAccount({ ...mine, theirs: mine.theirs })) return { ok: false, line: L.keys.accountHalf };
        o.invite.set(undefined); o.changed('joined'); await v.go(); return { ok: true, line: came(v, L.keys.back(o.upTo())), ...whole(v) };
      }
      case 'code': { const secret = b64(newLinkSecret()); return { ok: true, secret, link: `${o.base}/link#${secret}` }; }
      case 'link': {
        end(); let secret: Bytes; try { secret = unb64(s.secret); } catch { return { ok: false, line: L.keys.notFound }; } if (secret.length !== 32) return { ok: false, line: L.keys.notFound };
        const stop = new AbortController(), side = account.vault ? 'old' as const : 'new' as const; linking = { stop, side }; const mine = linking;
        if (touched && side === 'old') await account.unlock(touched);
        try { const { digits, yes } = side === 'old' ? await account.linkOther(secret, stop.signal).then((x) => ({ digits: x.digits, yes: x.letIn })) : await account.linkHere(secret, stop.signal).then((x) => ({ digits: x.digits, yes: x.come }));
        shut(v); if (linking !== mine) return { ok: false }; mine.yes = yes; return { ok: true, digits: `${digits.slice(0, 3)} ${digits.slice(3)}`, side }; } finally { if (touched) shut(v); }
      }
      case 'yes': {
        const mine = linking; if (!mine?.yes) return { ok: false, line: L.keys.notFound }; await mine.yes(); if (linking === mine) linking = undefined;
        o.changed(mine.side === 'new' ? 'joined' : 'ring'); await v.go(); return { ok: true, line: mine.side === 'old' ? L.keys.letIn : came(v, L.keys.joined), ...(mine.side === 'new' ? whole(v) : { me: account.holders.find((h) => h.me)!.id }) };
      }
      case 'no': end(); shut(v); return { ok: true, line: L.keys.nothingOpened };
      case 'remove': {
        const who = account.holders.find((h) => h.id === s.id), kind = who?.kind, byGoogle = !!who?.guest && account.holders.some((h) => h.kind === 'account'); let whole: boolean;
        try { whole = await account.remove([s.id]); } finally { shut(v); }
        o.changed('ring'); void v.go(); return whole ? { ok: true, line: kind === 'device' ? (byGoogle ? L.keys.shutOutToo : L.keys.shutOut) : kind === 'account' ? L.keys.accountGone : L.keys.wayGone } : { ok: false, need: 'finger', line: L.keys.sealedLeft };
      }
      case 'hear': { await v.go(); return { ok: true }; }
      case 'keep': { try { return await o.settle(s.kind, s.key) ? { ok: true, line: L.keys.chosen } : { ok: false, line: L.keys.sealedLost }; } finally { shut(v); } }
      case 'afresh': { try { await account.sealAnew(); } finally { shut(v); } o.changed('ring'); void v.go(); return account.sealedGone ? { ok: false, line: L.keys.failed } : { ok: true, line: L.keys.begunAfresh }; }
      case 'show': { const { half } = account; try { const got = await o.reveal(s.kind); return got ? { ok: true, ...got } : { ok: false }; } catch (e) { if (half && e instanceof Shut) return { ok: false, need: 'finger', line: L.keys.withoutSealed }; throw e; } finally { shut(v); } }
    }
  }
  /** Every line about keys goes out here, and here it gets the word for the lock in this person's hand. */
  const worded = (b: KeyBack): KeyBack => (b.line ? { ...b, line: own(b.line, o.own) } : b), told = async (s: KeyStep): Promise<KeyBack> => {
      try { return await step(s); } catch (e) {
        if (e instanceof Shut) return { ok: false, need: 'finger' };
        if (e instanceof Outdated || e instanceof TooNew) return { ok: false, line: o.app ? L.keys.updateApp : L.keys.update, outdated: true };
        return { ok: false, line: why(e) ?? L.keys.failed, ...(e instanceof Refused && e.why === 'lone' ? { lone: true as const } : {}), ...(e instanceof Refused && e.why === 'code' ? { used: true as const } : {}) };
      }
    };
  return {
    begin,
    step: async (s: KeyStep): Promise<KeyBack> => worded(await told(s)),
    /** Everything is being forgotten, or the records move to another window. */
    end() { end(); waiting = undefined; clearTimeout(timer); },
  };
}
