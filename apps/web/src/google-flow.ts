// What happens with the folder at Google (issue 171), the same in a browser and in the app: only the way to the folder differs (`Folder`).
// One key opens everything. Whoever has records gets theirs; whoever has an invite begins; and a device that is shut out takes the old key with it, so a new one takes its place.
import type { KeyBack, KeyStep } from '@vidura/engine';
import { COPY } from './copy.ts';
import { type Claim, claimed, held, hold, type Key, newClaim, newKey, readClaim, readKey, touched, written } from './google-key.ts';

/** The hidden folder of this app in the person's own Drive. The newest file first. Each fails with an error when Google does not answer. */
export interface Folder { all(): Promise<{ id: string; words: string }[]>; put(words: string): Promise<string>; drop(id: string): Promise<void> }
/** go: open the records here, or begin them. open: this device needs its lock once more. out: shut out that device, with a new key for everybody else. */
export type How = { how: 'go' } | { how: 'open' } | { how: 'out'; id: string; /** What was answered about the key on paper that this device knows. */ key?: 'goes' | 'stays' };
/** `other`: it may be the wrong account, so another one is offered. */
export interface Came { ok: boolean; line: string; other?: true; /** In, and the records are still to come. */ comes?: true; /** Enough devices came in with this account today. */ later?: true }
/** What this device itself holds: the code it was opened with, and the word under which it begins records, for as long as they have no key at Google. `true`: a version before began them, and left no word. */
export interface Here { code(): Promise<string | undefined>; done(): void; begins(as: string | false): Promise<void>; begun(): Promise<string | boolean> }
const nothing = (keys: Key[]): Came => ({ ok: false, line: keys.length ? G.over : 'Capacitor' in globalThis ? G.noRecordsApp : G.noRecords, other: true });
type Step = (s: KeyStep) => Promise<KeyBack>;
const G = COPY.keys.google, clean = (t: Awaited<ReturnType<typeof touched>>) => { t.prf?.vault.fill(0); t.prf?.sealed.fill(0); };
const by = async (k: Key, step: Step, to: (t: Awaited<ReturnType<typeof touched>>) => KeyStep): Promise<KeyBack> => { const t = await touched(k); try { return await step(to(t)); } finally { clean(t); } };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]), said = (d: KeyBack): Came => ({ ok: d.ok, line: d.line ?? (d.ok ? '' : COPY.keys.failed) });

const keysIn = (files: { id: string; words: string }[]): Key[] => files.flatMap(({ id, words }) => { const k = readKey(words); return k ? [{ ...k, id }] : []; });
/** How often, and after how long each time, a device looks whether another one of the same person that began a moment earlier has its key there. */
export const LOOKS = { times: 15, apart: 2000 };
/** A word counts for as long as whoever left it can still be at it: their page ends after five minutes. */
const FRESH = 6 * 60_000, isFresh = (c: Claim): boolean => Math.abs(Date.now() - c.at) < FRESH;
type Word = Claim & { id: string };
const wordsIn = (files: { id: string; words: string }[]): Word[] => files.flatMap(({ id, words }) => { const c = readClaim(words); return c ? [{ ...c, id }] : []; });

export async function withGoogle(f: Folder, o: How, step: Step, here: Here): Promise<Came> {
  let keys: Key[], words: Word[]; try { const all = await f.all(); keys = keysIn(all); words = wordsIn(all); } catch { return { ok: false, line: G.noAnswer }; }
  const now = (await step({ step: 'ask' })).ask; const vault = now?.user, mine = vault && keys.find((x) => same(x.vault, vault));
  if (o.how !== 'go') {
    if (!mine) return { ok: false, line: G.none, other: true };
    if (o.how === 'open') { const d = await by(mine, step, (t) => ({ step: 'finger', with: t })); if (!d.ok) return said(d); await hold(mine); return { ok: true, line: '' }; }
    return shutOut(f, mine, o, step);
  }
  // This device was in and is not any more (decision 240). It comes in once more with the key of the same records, and what is here goes with it. Without this it was told that it is in, and was not.
  if (now?.out === 'forgotten') return { ok: false, line: G.over, other: true };
  if (now?.out) { if (!mine) return { ok: false, line: G.none, other: true }; const d = await by(mine, step, (t) => ({ step: 'back', with: t })); if (d.ok) await hold(mine); return d.whole ? { ok: true, line: G.back } : d.later ? { ok: false, line: G.enough, later: true } : { ...said(d), ...(d.ok ? { comes: true } : {}) }; }
  if (mine) { await hold(mine); await here.begins(false); return { ok: true, line: G.back }; }
  const as = await here.begun(), own = words.find((x) => x.begins === as);
  if (vault) {
    // Google's key was there once, so this is another account, and none of its folder's business.
    if (now!.google && !own && as !== true) return { ok: false, line: G.none, other: true };
    // Records from before Google stay, and get their key beside the ways they have. Not in a folder that opens others: a new device would come into the newest and never see those.
    for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'whose', with: t })); if (!d.nothing) return d.ok ? { ok: false, line: G.others, other: true } : said(d); }
    // Records that were begun here go on only in the folder in which they were begun.
    if (typeof as === 'string' && !own) return { ok: false, line: G.none, other: true };
    const d = await lay(f, vault, step, here); if (d.ok && own) await f.drop(own.id).catch(() => { /* it opens nothing */ }); return d;
  }
  const inside = await enter(keys, step); if (inside) return inside;
  // An old word of this device counts with nobody any more, so it says it anew.
  if (own && !isFresh(own)) await f.drop(own.id).catch(() => {}); let word = own && isFresh(own) ? own.id : ''; if (!word) { const c = newClaim(); await here.begins(c.begins); try { word = await f.put(claimed(c)); } catch { await here.begins(false); return { ok: false, line: G.noAnswer }; } }
  let may = false; try { const came = await meanwhile(f, word, words.some((x) => x.id !== own?.id && isFresh(x)) ? [] : keys, step); if (came) return came; may = true; return await beginNow(f, keys, step, here); } catch { return { ok: false, line: G.noAnswer }; }
  // Records without a key at Google keep the word there: it shows whose folder this is.
  finally { if (!may) await here.begins(false); if (!await here.begun()) await f.drop(word).catch(() => { /* whoever begins next takes it away */ }); }
}

/** The newest first. One that opens nothing any more is passed over: its records were forgotten. A server that does not answer is no such thing. */
async function enter(keys: Key[], step: Step): Promise<Came | undefined> {
  for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'enter', with: t })); if (d.ok) { await hold(k); /* a code that came with them may open something more: `startInvite` asks */ return d.whole ? { ok: true, line: G.back } : { ...said(d), comes: true }; } if (!d.nothing) return d.later ? { ok: false, line: G.enough, later: true } : said(d); }
  return undefined;
}
/** Two devices of one person may tap the button in the same moment (decision 244). Each would begin records of its own, and the two would never meet. So each first leaves a word in the folder that it begins. The one whose word came first
 *  goes on, and the other waits for its key and comes in with it. `known`: keys that open nothing any more. None of them is known while another one is at it: its key lies there a moment before it opens anything. The order is Google's own, so it is the same for both. undefined: this device may begin. */
async function meanwhile(f: Folder, word: string, known: Key[], step: Step): Promise<Came | undefined> {
  for (let look = 0; ; look++) {
    const all = await f.all().catch((e: unknown) => { if (look >= LOOKS.times) throw e; });      // a file may go while it is being read
    if (!all) { await new Promise((r) => { setTimeout(r, LOOKS.apart); }); continue; }
    const words = wordsIn(all), at = words.findIndex((x) => x.id === word), before = at < 0 ? [] : words.slice(at + 1);
    const came = await enter(keysIn(all).filter((k) => !known.some((x) => x.id === k.id)), step); if (came) return came;
    // Whoever left an old word never came to it: a window that was closed.
    if (at >= 0 && !before.some(isFresh)) { for (const x of before) await f.drop(x.id).catch(() => { /* gone already */ }); return undefined; }
    // Another one is still at it. To begin beside it would make a second set of records.
    if (look >= LOOKS.times) return { ok: false, line: G.beside };
    await new Promise((r) => { setTimeout(r, LOOKS.apart); });
  }
}
async function beginNow(f: Folder, keys: Key[], step: Step, here: Here): Promise<Came> {
  const code = await here.code(); let d = await step({ step: 'invite', code: code ?? '' });
  // An invite that somebody has used, or that is over, is as good as none. Whether anybody comes in without one is the server's to say.
  const spent = !!code && !!d.used; if (spent) { here.done(); d = await step({ step: 'invite', code: '' }); }
  if (!d.ok) { await here.begins(false); return !d.shut ? said(d) : spent ? { ok: false, line: G.used } : nothing(keys); }
  const vault = (await step({ step: 'ask' })).ask?.user; if (!vault) return { ok: false, line: d.line ?? COPY.keys.failed }; here.done();                // no connection: the invite is kept, and used later
  return lay(f, vault, step, here);
}
/** The key first, and then its place among those who open the records: one that opens nothing yet does no harm. */
async function lay(f: Folder, vault: Uint8Array, step: Step, here: Here): Promise<Came> {
  const k = newKey(vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const d = await by(k, step, (t) => ({ step: 'passkey', made: t })); if (d.ok) { await hold(k); await here.begins(false); } else await f.drop(k.id).catch(() => { /* it opens nothing */ }); return d.need ? { ok: false, line: G.oldLock } : said(d);
}

/** The device that goes knows the key: it lies in its drawer. So a new one is made, and the old one goes together with the device. The new one is in the folder first, or the other devices would find nothing there. */
async function shutOut(f: Folder, was: Key, { id, key }: Extract<How, { how: 'out' }>, step: Step): Promise<Came> {
  const k = newKey(was.vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const old = await touched(was), t = await touched(k); let d: KeyBack; try { d = await step({ step: 'out', id, was: old, made: t, ...(key ? { key } : {}) }); } finally { clean(old); clean(t); }
  if (!d.added) { await f.drop(k.id).catch(() => {}); return said(d); }
  await hold(k); if (d.ok) await f.drop(was.id!).catch(() => { /* it opens nothing any more */ }); return said(d);
}
