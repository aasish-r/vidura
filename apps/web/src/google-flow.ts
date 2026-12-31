// What happens with the folder at Google (issue 171), the same in a browser and in the app: only the way to the folder differs (`Folder`).
// One key opens everything. Whoever has records gets theirs; whoever has an invite begins; and a device that is shut out takes the old key with it, so a new one takes its place.
import type { KeyBack, KeyStep } from '@vidura/engine';
import { COPY } from './copy.ts';
import { held, hold, type Key, newKey, readKey, touched, written } from './google-key.ts';

/** The hidden folder of this app in the person's own Drive. The newest file first. Each fails with an error when Google does not answer. */
export interface Folder { all(): Promise<{ id: string; words: string }[]>; put(words: string): Promise<string>; drop(id: string): Promise<void> }
/** go: open the records here, or begin them. open: this device needs its lock once more. out: shut out that device, with a new key for everybody else. */
export type How = { how: 'go' } | { how: 'open' } | { how: 'out'; id: string };
/** `other`: it may be the wrong account, so another one is offered. */
export interface Came { ok: boolean; line: string; other?: true; /** In, and the records are still to come. */ comes?: true; /** Enough devices came in with this account today. */ later?: true }
/** What this device itself holds: the code it was opened with, and whether it began records under Google already. */
export interface Here { code(): Promise<string | undefined>; done(): void; begins(yes: boolean): Promise<void>; begun(): Promise<boolean> }
const nothing = (keys: Key[]): Came => ({ ok: false, line: keys.length ? G.over : 'Capacitor' in globalThis ? G.noRecordsApp : G.noRecords, other: true });
type Step = (s: KeyStep) => Promise<KeyBack>;
const G = COPY.keys.google, clean = (t: Awaited<ReturnType<typeof touched>>) => { t.prf?.vault.fill(0); t.prf?.sealed.fill(0); };
const by = async (k: Key, step: Step, to: (t: Awaited<ReturnType<typeof touched>>) => KeyStep): Promise<KeyBack> => { const t = await touched(k); try { return await step(to(t)); } finally { clean(t); } };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]), said = (d: KeyBack): Came => ({ ok: d.ok, line: d.line ?? (d.ok ? '' : COPY.keys.failed) });

export async function withGoogle(f: Folder, o: How, step: Step, here: Here): Promise<Came> {
  let keys: Key[]; try { keys = (await f.all()).flatMap(({ id, words }) => { const k = readKey(words); return k ? [{ ...k, id }] : []; }); } catch { return { ok: false, line: G.noAnswer }; }
  const now = (await step({ step: 'ask' })).ask; let vault = now?.user; const mine = vault && keys.find((x) => same(x.vault, vault!));
  if (o.how !== 'go') {
    if (!mine) return { ok: false, line: G.none, other: true };
    if (o.how === 'open') { const d = await by(mine, step, (t) => ({ step: 'finger', with: t })); if (!d.ok) return said(d); await hold(mine); return { ok: true, line: '' }; }
    return shutOut(f, mine, o.id, step);
  }
  // This device was in and is not any more (decision 240). It comes in once more with the key of the same records, and what is here goes with it. Without this it was told that it is in, and was not.
  if (now?.out === 'forgotten') return { ok: false, line: G.over, other: true };
  if (now?.out) { if (!mine) return { ok: false, line: G.none, other: true }; const d = await by(mine, step, (t) => ({ step: 'back', with: t })); if (d.ok) await hold(mine); return d.whole ? { ok: true, line: G.back } : d.later ? { ok: false, line: G.enough, later: true } : { ...said(d), ...(d.ok ? { comes: true } : {}) }; }
  if (mine) { await hold(mine); await here.begins(false); return { ok: true, line: G.back }; }
  if (vault && !await here.begun()) {
    // Google's key was there once, so this is another account, and none of its folder's business.
    if (now!.google) return { ok: false, line: G.none, other: true };
    // Records from before Google stay, and get their key beside the ways they have. Not in a folder that opens others: a new device would come into the newest and never see those.
    for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'whose', with: t })); if (!d.nothing) return d.ok ? { ok: false, line: G.others, other: true } : said(d); }
  }
  if (!vault) {
    // The newest first. One that opens nothing any more is passed over: its records were forgotten. A server that does not answer is no such thing.
    for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'enter', with: t })); if (d.ok) { await hold(k); /* a code that came with them may open something more: `startInvite` asks */ return d.whole ? { ok: true, line: G.back } : { ...said(d), comes: true }; } if (!d.nothing) return d.later ? { ok: false, line: G.enough, later: true } : said(d); }
    const code = await here.code(); if (!code) return nothing(keys);
    await here.begins(true); const d = await step({ step: 'invite', code }); if (!d.ok) { if (d.used) { here.done(); return { ok: false, line: G.used }; } return said(d); }
    vault = (await step({ step: 'ask' })).ask?.user; if (!vault) return { ok: false, line: d.line ?? COPY.keys.failed }; here.done();                // no connection: the invite is kept, and used later
  }
  // The key first, and then its place among those who open the records: one that opens nothing yet does no harm.
  const k = newKey(vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const d = await by(k, step, (t) => ({ step: 'passkey', made: t, google: true })); if (d.ok) { await hold(k); await here.begins(false); } else await f.drop(k.id).catch(() => { /* it opens nothing */ }); return said(d);
}

/** The device that goes knows the key: it lies in its drawer. So a new one is made, and the old one goes together with the device. The new one is in the folder first, or the other devices would find nothing there. */
async function shutOut(f: Folder, was: Key, id: string, step: Step): Promise<Came> {
  const k = newKey(was.vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const old = await touched(was), t = await touched(k); let d: KeyBack; try { d = await step({ step: 'out', id, was: old, made: t }); } finally { clean(old); clean(t); }
  if (!d.added) { await f.drop(k.id).catch(() => {}); return said(d); }
  await hold(k); if (d.ok) await f.drop(was.id!).catch(() => { /* it opens nothing any more */ }); return said(d);
}
