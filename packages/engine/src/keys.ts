// Everything about keys that a page can ask for: an invite, a passkey, the paper key, coming back, linking, a lost device, and showing what is sealed.
// It has a way of its own beside views and commands. A page keeps what those give back and draws it again, and a key must never be in there.
// What was touched or typed is used for one step and then dropped. Nothing here is written down, except an invite that still waits for a connection.
import { type Bytes, type Passkeys, concat, hash, newLinkSecret, parseRecovery, rand, utf8, PRF_INPUT, unb64, b64, TooNew } from '@vidura/crypto';
import { CameIn, NotThat, Fault, Forgotten, LinkFailed, Offline, Outdated, Refused, Removed, Resting, SaidNo, Shut, Strange, Unopenable } from '@vidura/sync';
import type { Id } from '@vidura/core';
import { K } from './keys-lines.ts';
import { L } from './lines.ts';
import { own, type OwnLock } from './own-lock.ts';
import type { Vault } from './vault.ts';

/** A file of its own, asked for before anything is done. Where it does not come, nothing was changed, and that is said. */
const guests = () => import('./guest-lines.ts').then((m) => m.G, () => { throw new Offline('no file'); });
/** What the browser or the phone gave back after a finger, a face or a code. The same shape as in packages/phone. `prf` opens the vault: it is passed on at once and kept nowhere. */
export interface Touched { credential: Bytes; host: string; vault: Bytes; stays?: boolean; prf?: { vault: Bytes; sealed: Bytes } }
export type KeyStep =
  | { step: 'invite'; code: string }                              // `code` empty: to begin without an invite (decision 239). From the address of an invite. Without a connection it is kept and used later
  | { step: 'ask' }                                               // what a passkey has to be asked. Ask for it before the tap, because a browser opens its sheet only right after one
  | { step: 'passkey'; made: Touched; /** Google keeps it, and not the device (issue 171). */ google?: true; /** A device waits with this code. The touch that makes the very first lock lets that one in too, and opens nothing else. */ goOn?: string }                            // one was made: let it in
  | { step: 'finger'; with?: Touched; paper?: string }            // opens the lock of the sealed facts for the next step or command, for a minute at most
  | { step: 'paper' }                                             // make a key on paper. It comes back once, in `paper`
  | { step: 'wait' }                                              // no lock is at hand: ask for a key on paper, to be made on this device in three days. Every device says so until then
  | { step: 'stop' }                                              // no to that, on any device
  | { step: 'wrote' }                                             // the key on paper is on paper. Until this is said it does not count, and the one before it goes on working
  | { step: 'have'; last: string }                                // the key on paper is at hand: its last eight letters say so. For the one that was made here and never confirmed (`recovery` view, `eight`)
  | { step: 'haveNot' }                                           // it is not. Asked once more some days later, and then never again
  | { step: 'goOn' }                                              // one piece of the copy does not open (`stopped: 'broken'`): go on without it
  | { step: 'renew' }                                             // this is a copy of another device (`stopped: 'copy'`): go on as one of its own
  | { step: 'again' }                                             // copying has stopped (`stopped: 'fault'`): look once more
  | { step: 'enter'; with?: Touched; paper?: string }             // "I have used Vidura before"
  | { step: 'code' }                                              // a new code for a second device, to show
  | { step: 'link'; secret: string }                              // the same code on both devices. Answers with the six digits
  | { step: 'yes' } | { step: 'no' }                              // the digits are the same, or not. On the new device `yes` waits for the other one's yes
  | { step: 'whether' }                                           // on the new device, while its digits stand there: was it no on the other one? Answers with the line then, and with nothing once it is over some other way
  | { step: 'back'; with: Touched }                               // this device was in and is not any more (`ask.out`): in again with a lock of the same records. What is here stays, and goes with it
  | { step: 'whose'; with: Touched }                              // does this lock open any records? Nobody comes in with it. `nothing`: none any more
  | { step: 'out'; id: string; was: Touched; made: Touched }      // a device goes that knows the key at Google: a new key for the old one, and both go at once
  | { step: 'remove'; id: string; key?: 'goes' | 'stays' }         // a lost device, or a way in that is not to be used again. `key`: the answer where the view `device` asks about the key on paper that it knows
  | { step: 'vouch'; id: string; number: string }                 // a device that came in with a key nobody has confirmed is one of the person's own. `number`: the six digits that stand on it
  | { step: 'hear' }                                              // ask the server now, because somebody looks at what may have changed. The pages draw what came
  | { step: 'keep'; kind: string; key: string }                   // of two that were sealed apart, this one is right. The other goes
  | { step: 'afresh' }                                            // nothing opens what was sealed before (`Status.sealedGone`): begin a new lock. The old ones stay where they are
  | { step: 'show'; kind: string };                               // one sealed fact, for the eyes
/** Every step, and whether it could change who can open the records. test/gate.test.ts tries each that does at a shut lock, so a new one has to be put here. */
export const STEPS = {
  invite: false, ask: false, finger: false, hear: false, show: false, goOn: false, again: false, code: false, no: false, whether: false, enter: false, back: false, whose: false, wait: false, stop: false, haveNot: false, keep: false,
  passkey: true, paper: true, wrote: true, have: true, link: true, yes: true, remove: true, out: true, vouch: true, renew: true, afresh: true,
} as const satisfies Record<KeyStep['step'], boolean>;
export interface KeyBack {
  ok: boolean; line?: string;
  /** Touch the passkey or type the paper key (`finger`), and then ask again. */
  need?: 'finger';
  /** The records are here, as far as the server has them. */
  whole?: true;
  /** No second device before something besides this one opens the records. */
  lone?: true;
  /** That lock opens nothing any more: its records were forgotten, or it was closed. */ nothing?: true; /** The new key is in, whatever became of the rest. */ added?: true; /** So many devices came in today that no other can before tomorrow. */ later?: true;
  /** This invite has made a place already, or never could. */ used?: true; /** Nobody new comes in without an invite now. */ shut?: true;
  /** This device, after it let another one in: it may be the one that is given away. */ me?: Id;
  /** The passkey is on this device and nowhere else, so a key on paper is still needed. */
  stays?: true;
  /** This Vidura is too old for the server, or for what another device wrote. Only a newer one can go on. */
  outdated?: true;
  /** `first`: open the lock with `finger` before a passkey is made, or it would be made for nothing. */
  ask?: { user?: Bytes; input: { vault: Bytes; sealed: Bytes }; first?: true; /** There is, or was, a key at Google for these records. */ google?: true; /** This device is not in any more. key: its own key has gone. */ out?: 'removed' | 'forgotten' | 'key' };
  paper?: string; link?: string; secret?: string; digits?: string; side?: 'old' | 'new'; value?: string;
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
  /** The app's own address, for the link in a code. */
  base: string;
  /** The phone's app, which is made newer in another way than a page. */
  app: boolean;
  /** Remember an invite that could not be used yet. */
  invite: { get(): string | undefined; set(code: string | undefined): void };
  /** The key on paper that was made here and is not confirmed yet. */
  eight: { get(): Eight | undefined; set(e: Eight | undefined): void };
  /** The server said what it has opened for this vault (opens.ts). Back come the words that are new here. */
  opens(words: string[]): string[];
  /** This device is in a vault now, or something was let in or taken out. */
  changed(what: 'joined' | 'ring'): void;
  /** Is this way in on this device and nowhere else, or does its keeper have a second copy? Written down beside its name. */
  kept(id: Id, stays: boolean): void;
  /** One sealed fact, or all that were sealed apart. undefined: there is none. */
  reveal(kind: string): Promise<Pick<KeyBack, 'value' | 'values' | 'line'> | undefined>;
  /** This one of them is right. false: it is not there, or does not open. */
  settle(kind: string, key: string): Promise<boolean>;
  /** The newest thing another device wrote, ready to say. */
  upTo(): string;
  nameOf(id: Id): string;
}

/** What this device keeps of a key on paper it has shown: enough to know its last eight letters again, and not what they are. `after`: not asked before then. */
export interface Eight { id: string; at: number; salt: string; tag: string; noes: number; after: number }
const lastOf = (typed: string): string => typed.toUpperCase().replace(/[^A-Z0-9]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1').slice(-8), tagOf = (salt: string, last: string): string => b64(hash(concat(unb64(salt), utf8(`vidura/1/eight/${last}`))));
const MINUTE = 60_000;
/** The number of this device, as it is read aloud: 482 913. */
const mine = (v: Vault): string => spaced(v.account.holders.find((h) => h.me)?.number ?? '');
export const spaced = (n: string): string => `${n.slice(0, 3)} ${n.slice(3)}`;
/** Why it did not work, in words a person can use. Undefined: a mistake of ours. */
function why(e: unknown): string | undefined {
  if (e instanceof Offline) return L.keys.offline;
  if (e instanceof Resting) return K.resting;
  if (e instanceof SaidNo) return K.saidNo;
  if (e instanceof LinkFailed) return K.notFound;
  if (e instanceof Forgotten) return K.forgotten;
  if (e instanceof Removed) return K.removed;
  if (e instanceof Outdated || e instanceof TooNew) return K.update;
  if (e instanceof Fault || e instanceof Strange) return K.fault;
  if (e instanceof Unopenable) return K.sealedLost;
  if (e instanceof Refused) return ({ code: K.code, lone: K.lone, full: K.tooMany, unknown: K.notOurs, gone: K.forgotten, taken: K.notFound } as Record<string, string>)[e.why] ?? K.fault;
  return undefined;
}

export function keysOf(o: KeysOf) {
  let linking: { stop: AbortController; yes?: () => Promise<void>; /** The new device asks for a no with it, and the other one leaves it. */ no?: () => Promise<unknown>; said?: true; side: 'old' | 'new' } | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  /** The touch that made the very first lock, for the link with this code and for nothing else: once, and for a minute at the most. */
  let waiting: { secret: string; by: Touched } | undefined;
  const end = () => { linking?.stop.abort(); linking = undefined; };
  /** The lock is shut again after the step it was opened for. */
  const shut = (v: Vault) => { clearTimeout(timer); v.account.shut(); };

  /** Does this new way in open the sealed facts too? Not when this device has lost its own key to them. */
  const opens = (v: Vault, id: Id | undefined): boolean => v.account.holders.some((h) => h.id === id && h.sealed);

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
    // It is for that one link. Whatever else is asked for first ends it.
    const touched = s.step === 'link' && s.secret === waiting?.secret ? waiting.by : undefined; if (s.step !== 'ask') waiting = undefined;
    // A device that lost its own key has no vault to open. It can still say whose records it holds, and come in again.
    const by = (t: Touched): Passkeys => ({ create: async () => t, get: async () => t }), opened = await o.vault().catch((e: unknown) => { const user = o.lost(); if (!user || (s.step !== 'ask' && s.step !== 'back')) throw e; return user; });
    if (opened instanceof Uint8Array) {
      if (s.step !== 'back') return { ok: true, ask: { user: opened, input: PRF_INPUT, google: true, out: 'key' } }; if (!s.with.prf) return { ok: false, line: K.noSecret };
      const v = await o.mend(by(s.with)); o.changed('joined'); await v.go(); return { ok: true, line: came(v, K.back(o.upTo())), ...whole(v) };
    }
    const v = opened, { account } = v;
    switch (s.step) {
      case 'ask': return { ok: true, ask: { ...(account.vault ? { user: account.vault } : {}), input: PRF_INPUT, ...(account.guarded ? { first: true as const } : {}), ...(account.vault && account.hadGoogle ? { google: true as const } : {}), ...((x) => (x ? { out: x } : {}))(v.out()) } };
      case 'finger': {
        const by = s.with ?? s.paper; if (!by) return { ok: false };
        if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: K.mistyped };
        if (!await account.unlock(by)) return { ok: false, line: s.with && !s.with.prf ? K.noSecret : K.notOurs };
        if (account.hollow) o.changed('ring');
        clearTimeout(timer); timer = setTimeout(() => { account.shut(); }, MINUTE); (timer as { unref?(): void }).unref?.(); return { ok: true };
      }
      case 'passkey': {
        const none = !account.holders.some((h) => !h.unsure && h.kind !== 'device'), made = await account.addPasskey({ create: async () => s.made, get: async () => null }, s.google); shut(v);
        // Whoever makes the first lock in order to let a device in has just touched it. A second touch of the same lock would prove nothing more. K1's conditions stand at `waiting`.
        if (made && s.goOn && none) { waiting = { secret: s.goOn, by: s.made }; const mine = waiting, late = setTimeout(() => { if (waiting === mine) waiting = undefined; }, MINUTE); (late as { unref?(): void }).unref?.(); }
        if (!made) return { ok: false, line: K.noSecret }; const { stays } = s.made; o.changed('ring'); if (stays !== undefined) o.kept(made.id, stays); void v.go();
        if (s.google) { return { ok: true, line: K.google }; }
        const line = stays ? K.lockedHere : stays === false ? K.locked : K.lockedSomewhere; return { ok: true, line: opens(v, made.id) ? line : `${line} ${K.withoutSealed}`, ...(stays ? { stays: true as const } : {}) };
      }
      case 'paper': {
        const paper = await account.newPaper(), salt = b64(rand(16)), made = account.holders.findLast((h) => h.unsure)?.id, at = account.now(); if (made) o.eight.set({ id: made, at, salt, tag: tagOf(salt, lastOf(paper)), noes: 0, after: at + 12 * 60 * MINUTE });
        shut(v); o.changed('ring'); void v.go();
        return { ok: true, paper, ...(opens(v, account.holders.find((h) => h.unsure)?.id) ? {} : { line: K.withoutSealed }) };
      }
      case 'wait': case 'stop': {
        const G = await guests(), stopped = s.step === 'wait' ? await account.askPaper() : await account.stopPaper(); o.changed('ring'); void v.go(); if (stopped === false) return { ok: false, line: G.madeAlready };
        return { ok: true, line: s.step === 'stop' ? G.stoppedIt : G.waits };
      }
      case 'renew': { try { await account.renew(true); } finally { shut(v); } o.changed('joined'); await v.go(); return { ok: true, line: K.renewed }; }
      case 'wrote': {
        // Without a connection it is remembered, and done with the next round.
        try { await account.wroteDown(); } catch (e) { if (e instanceof Refused && e.why === 'unknown') return { ok: false, line: (await guests()).tooLate }; if (!(e instanceof Offline || e instanceof Resting) || !account.remembered) throw e; }
        o.changed('ring'); void v.go(); return { ok: true };
      }
      case 'have': {
        const G = await guests();
        const e = o.eight.get(); if (!e) return { ok: false, line: G.eightWrong }; if (tagOf(e.salt, lastOf(s.last)) !== e.tag) return { ok: false, line: G.eightWrong };
        try { await account.wroteDown(e.id); } finally { shut(v); } o.eight.set(undefined); o.changed('ring'); void v.go(); return { ok: true, line: G.eightGood };
      }
      case 'haveNot': { const G = await guests(), e = o.eight.get(); if (e) o.eight.set(e.noes ? undefined : { ...e, noes: 1, after: account.now() + 3 * 864e5 }); o.changed('ring'); return { ok: true, line: G.eightNo }; }
      case 'goOn': return await v.goOn() ? { ok: true, line: K.wentOn } : { ok: false, line: L.keys.failed };
      case 'again': return await v.again() ? { ok: true, line: K.again } : { ok: false, line: K.still };
      case 'enter': {
        if (account.vault) return { ok: false, line: K.already };
        if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: K.mistyped };
        const inside = s.with ? await account.enterWithPasskey({ create: async () => s.with!, get: async () => s.with! }) : await account.enterWithPaper(s.paper ?? '');
        if (!inside) return { ok: false, line: s.with ? K.noSecret : K.notOurs };
        o.invite.set(undefined); o.changed('joined'); await v.go();
        return { ok: true, line: `${came(v, K.back(o.upTo()))}${account.guest ? ` ${L.keys.guest}` : ''}`, ...whole(v) };
      }
      case 'back': {
        // Whoever is in needs none of this. Records that were forgotten everywhere are brought back by nobody: the person said so on another device.
        if (v.out() !== 'removed') return { ok: false, line: v.out() ? K.forgotten : K.already };
        if (!await v.comeBack(by(s.with))) return { ok: false, line: K.noSecret };
        o.changed('joined'); await v.go(); return { ok: true, line: came(v, K.back(o.upTo())), ...whole(v) };
      }
      case 'code': { const secret = b64(newLinkSecret()); return { ok: true, secret, link: `${o.base}/link#${secret}` }; }
      case 'link': {
        end(); let secret: Bytes; try { secret = unb64(s.secret); } catch { return { ok: false, line: K.notFound }; } if (secret.length !== 32) return { ok: false, line: K.notFound };
        const stop = new AbortController(), side = account.vault ? 'old' as const : 'new' as const; linking = { stop, side }; const mine = linking;
        if (touched && side === 'old') await account.unlock(touched);
        try { const { digits, yes, no } = side === 'old' ? await account.linkOther(secret, stop.signal).then((x) => ({ digits: x.digits, yes: x.letIn, no: x.refuse as () => Promise<unknown> })) : await account.linkHere(secret, stop.signal).then((x) => ({ digits: x.digits, yes: x.come, no: x.refused as () => Promise<unknown> }));
        shut(v); if (linking !== mine) return { ok: false }; mine.yes = yes; mine.no = no; return { ok: true, digits: `${digits.slice(0, 3)} ${digits.slice(3)}`, side }; } finally { if (touched) shut(v); }
      }
      case 'yes': {
        const mine = linking; if (!mine?.yes) return { ok: false, line: K.notFound }; mine.said = true; await mine.yes(); if (linking === mine) linking = undefined;
        o.changed(mine.side === 'new' ? 'joined' : 'ring'); await v.go(); return { ok: true, line: mine.side === 'old' ? K.letIn : came(v, K.joined), ...(mine.side === 'new' ? whole(v) : { me: account.holders.find((h) => h.me)!.id }) };
      }
      // Whoever goes away while the digits stand there has not said yes either, and the other device need not wait for them. After a yes nothing is said against it.
      case 'no': { const mine = linking; end(); shut(v); if (mine?.side === 'old' && !mine.said) void mine.no?.().catch(() => { /* then it waits, as long as the code is good */ }); return { ok: true, line: K.nothingOpened }; }
      case 'whether': { const mine = linking; if (mine?.side !== 'new' || !mine.no) return { ok: false }; const no = await mine.no().catch(() => false); if (!no || linking !== mine || mine.said) return { ok: false }; end(); return { ok: false, line: K.saidNo }; }
      case 'whose': { const there = await account.opensAny({ create: async () => s.with, get: async () => s.with }); return there ? { ok: true } : { ok: false, nothing: true, line: K.notOurs }; }
      case 'out': {
        // The new key first, with the old one behind it. Then the new one stands behind the change that takes the device and the old key out together.
        if (!await account.unlock(s.was)) return { ok: false, line: K.notOurs }; const made = await account.addPasskey({ create: async () => s.made, get: async () => null }, true); shut(v); if (!made) return { ok: false, line: K.noSecret };
        const old = account.holders.filter((h) => h.id !== made.id && !!h.google).map((h) => h.id); o.changed('ring');
        try { if (!await account.unlock(s.made)) return { ok: false, added: true, line: L.keys.failed }; await account.remove([s.id, ...old]); } catch (e) { return { ok: false, added: true, line: why(e) ?? L.keys.failed }; } finally { shut(v); }
        o.changed('ring'); void v.go(); return { ok: true, added: true, line: K.shutOut };
      }
      case 'remove': {
        const kind = account.holders.find((h) => h.id === s.id)?.kind, key = account.keyBehind(s.id); let whole: boolean;
        if (key && !s.key) return { ok: false, line: L.keys.keyToo }; const both = key && s.key === 'goes' ? (await guests()).shutOutBoth : undefined;
        try { whole = await account.remove(key && s.key === 'goes' ? [s.id, key] : [s.id]); } finally { shut(v); }
        o.changed('ring'); void v.go(); return whole ? { ok: true, line: kind === 'device' ? both ?? K.shutOut : L.keys.wayGone } : { ok: false, need: 'finger', line: K.sealedLeft };
      }
      case 'vouch': { const G = await guests(); try { await account.vouch(s.id, s.number); shut(v); } catch (e) { if (!(e instanceof NotThat)) shut(v); throw e; } o.changed('ring'); void v.go(); return { ok: true, line: G.vouched }; }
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
        if (e instanceof NotThat) return { ok: false, line: (await guests())[e.alike ? 'alike' : 'notThat'] };
        if (e instanceof Refused && e.why === 'near') return { ok: false, line: (await guests()).near(mine(await o.vault())) };
        if (e instanceof CameIn) { o.changed('ring'); return { ok: false, line: L.keys.cameWith(o.nameOf(e.ids[0])) }; }
        if (e instanceof Outdated || e instanceof TooNew) return { ok: false, line: o.app ? K.updateApp : K.update, outdated: true };
        return { ok: false, line: why(e) ?? L.keys.failed, ...(e instanceof Refused && e.why === 'lone' ? { lone: true as const } : {}), ...(e instanceof Refused && e.why === 'code' ? { used: true as const } : {}), ...(e instanceof Refused && e.why === 'full' && (s.step === 'enter' || s.step === 'back') ? { later: true as const } : {}), ...((e instanceof Refused && (e.why === 'unknown' || e.why === 'gone')) || e instanceof Forgotten || e instanceof Removed ? { nothing: true as const } : {}) };
      }
    };
  return {
    begin,
    step: async (s: KeyStep): Promise<KeyBack> => worded(await told(s)),
    /** Everything is being forgotten, or the records move to another window. */
    end() { end(); waiting = undefined; clearTimeout(timer); },
  };
}
