// What happens with the folder at Google (issue 171), the same in a browser and in the app: only the way to the folder differs (`Folder`).
// One key opens everything. Whoever has records gets theirs; whoever has an invite begins; and a device that is shut out takes the old key with it, so a new one takes its place.
import type { KeyBack, KeyStep } from '@vidura/engine';
import { COPY } from './copy.ts';
import { held, hold, type Key, newKey, readKey, touched, written } from './google-key.ts';

/** The hidden folder of this app in the person's own Drive. The newest file first. Each fails with an error when Google does not answer. */
export interface Folder { all(): Promise<{ id: string; words: string }[]>; put(words: string): Promise<string>; drop(id: string): Promise<void> }
/** go: open the records here, or begin them. open: this device needs its lock once more. out: shut out that device, with a new key for everybody else. */
export type How = { how: 'go' } | { how: 'open' } | { how: 'out'; id: string };
/** `other`: the folder opens other records than those on this device. `lock`: this device has a lock from before, which is asked once: then `again`. */
export interface Came { ok: boolean; line: string; other?: true; again?: () => Promise<Came> }
type Step = (s: KeyStep) => Promise<KeyBack>;
const G = COPY.keys.google, clean = (t: Awaited<ReturnType<typeof touched>>) => { t.prf?.vault.fill(0); t.prf?.sealed.fill(0); };
const by = async (k: Key, step: Step, to: (t: Awaited<ReturnType<typeof touched>>) => KeyStep): Promise<KeyBack> => { const t = await touched(k); try { return await step(to(t)); } finally { clean(t); } };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]), said = (d: KeyBack): Came => ({ ok: d.ok, line: d.line ?? (d.ok ? '' : COPY.keys.failed) });

/** `invite`: the code that this device was opened with, if there is one. `here`: the person said that these records are the ones from now on. */
export async function withGoogle(f: Folder, o: How, step: Step, invite: { code(): Promise<string | undefined>; done(): void }, here = false): Promise<Came> {
  let keys: Key[]; try { keys = (await f.all()).flatMap(({ id, words }) => { const k = readKey(words); return k ? [{ ...k, id }] : []; }); } catch { return { ok: false, line: G.noAnswer }; }
  let vault = (await step({ step: 'ask' })).ask?.user;
  if (o.how !== 'go') {
    const k = vault && keys.find((x) => same(x.vault, vault!)); if (!k) return { ok: false, line: G.none };
    if (o.how === 'open') { const d = await by(k, step, (t) => ({ step: 'finger', with: t })); if (!d.ok) return said(d); await hold(k); return { ok: true, line: '' }; }
    return shutOut(f, k, o.id, step);
  }
  if (!vault) {
    // The newest first. One that opens nothing any more is passed over: its records were forgotten. A server that does not answer is no such thing.
    for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'enter', with: t })); if (d.ok) { await hold(k); invite.done(); return said(d); } if (!d.nothing) return said(d); }
    const code = await invite.code(); if (!code) return { ok: false, line: keys.length ? G.over : G.noRecords };
    const d = await step({ step: 'invite', code }); if (!d.ok) { if (d.used) invite.done(); return said(d); }
    vault = (await step({ step: 'ask' })).ask?.user; if (!vault) return { ok: false, line: d.line ?? COPY.keys.failed }; invite.done();                // no connection: the invite is kept, and used later
  }
  const mine = keys.find((x) => same(x.vault, vault!)); if (mine) { await hold(mine); return { ok: true, line: G.already }; }
  if (keys.length && !here && !await dead(keys, step)) return { ok: false, line: G.other, other: true };
  const k = newKey(vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const add = async (): Promise<Came> => { const d = await by(k, step, (t) => ({ step: 'passkey', made: t, google: true })); if (d.ok) await hold(k); else if (d.need) return { ok: false, line: '', again: add }; else await f.drop(k.id!).catch(() => {}); return said(d); };
  return add();
}
/** Do these keys open nothing any more? Asked without coming in. */
const dead = async (keys: Key[], step: Step): Promise<boolean> => { for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'whose', with: t })); if (!d.nothing) return false; } return true; };

/** The device that goes knows the key: it lies in its drawer. So a new one is made, and the old one goes together with the device. The new one is in the folder first, or the other devices would find nothing there. */
async function shutOut(f: Folder, was: Key, id: string, step: Step): Promise<Came> {
  const k = newKey(was.vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const old = await touched(was), t = await touched(k); let d: KeyBack; try { d = await step({ step: 'out', id, was: old, made: t }); } finally { clean(old); clean(t); }
  if (!d.added) { await f.drop(k.id).catch(() => {}); return said(d); }
  await hold(k); if (d.ok) await f.drop(was.id!).catch(() => { /* it opens nothing any more */ }); return said(d);
}
/** The key of this device, as a lock that was touched. Nothing: it has none, and Google is asked (`How` open). */
export const ownTouch = async () => { const k = await held(); return k && touched(k); };
