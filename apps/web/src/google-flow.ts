// What happens with the folder at Google (issue 171), the same in a browser and in the app: only the way to the folder differs (`Folder`).
// One key opens everything. Whoever has records gets theirs; whoever has an invite begins; and a device that is shut out takes the old key with it, so a new one takes its place.
import type { KeyBack, KeyStep } from '@vidura/engine';
import { COPY } from './copy.ts';
import { held, hold, type Key, newKey, readKey, touched, written } from './google-key.ts';

/** The hidden folder of this app in the person's own Drive. The newest file first. Each fails with an error when Google does not answer. */
export interface Folder { all(): Promise<{ id: string; words: string }[]>; put(words: string): Promise<string>; drop(id: string): Promise<void> }
/** go: open the records here, or begin them. open: this device needs its lock once more. out: shut out that device, with a new key for everybody else. */
export type How = { how: 'go' } | { how: 'open' } | { how: 'out'; id: string };
/** `anew`: what was here has gone, and it all begins once more. `other`: it may be the wrong account, so another one is offered. */
export interface Came { ok: boolean; line: string; anew?: true; other?: true }
/** What this device itself holds: the code it was opened with, whether it began records under Google already, and clearing away what is from before. */
export interface Here { code(): Promise<string | undefined>; done(): void; begins(yes: boolean): Promise<void>; begun(): Promise<boolean>; clear(): Promise<{ ok: boolean; line?: string }> }
const nothing = (keys: Key[]): Came => ({ ok: false, line: keys.length ? G.over : 'Capacitor' in globalThis ? G.noRecordsApp : G.noRecords, other: true });
type Step = (s: KeyStep) => Promise<KeyBack>;
const G = COPY.keys.google, clean = (t: Awaited<ReturnType<typeof touched>>) => { t.prf?.vault.fill(0); t.prf?.sealed.fill(0); };
const by = async (k: Key, step: Step, to: (t: Awaited<ReturnType<typeof touched>>) => KeyStep): Promise<KeyBack> => { const t = await touched(k); try { return await step(to(t)); } finally { clean(t); } };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]), said = (d: KeyBack): Came => ({ ok: d.ok, line: d.line ?? (d.ok ? '' : COPY.keys.failed) });

export async function withGoogle(f: Folder, o: How, step: Step, here: Here): Promise<Came> {
  let keys: Key[]; try { keys = (await f.all()).flatMap(({ id, words }) => { const k = readKey(words); return k ? [{ ...k, id }] : []; }); } catch { return { ok: false, line: G.noAnswer }; }
  let vault = (await step({ step: 'ask' })).ask?.user; const mine = vault && keys.find((x) => same(x.vault, vault!));
  if (o.how !== 'go') {
    if (!mine) return { ok: false, line: G.none, other: true };
    if (o.how === 'open') { const d = await by(mine, step, (t) => ({ step: 'finger', with: t })); if (!d.ok) return said(d); await hold(mine); return { ok: true, line: '' }; }
    return shutOut(f, mine, o.id, step);
  }
  if (mine) { await hold(mine); await here.begins(false); return { ok: true, line: G.back }; }
  if (vault && !await here.begun()) return fromBefore(keys, step, here);
  if (!vault) {
    // The newest first. One that opens nothing any more is passed over: its records were forgotten. A server that does not answer is no such thing.
    for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'enter', with: t })); if (d.ok) { await hold(k); here.done(); return d.whole ? { ok: true, line: G.back } : said(d); } if (!d.nothing) return said(d); }
    const code = await here.code(); if (!code) return nothing(keys);
    await here.begins(true); const d = await step({ step: 'invite', code }); if (!d.ok) { if (d.used) { here.done(); return { ok: false, line: G.used }; } return said(d); }
    vault = (await step({ step: 'ask' })).ask?.user; if (!vault) return { ok: false, line: d.line ?? COPY.keys.failed }; here.done();                // no connection: the invite is kept, and used later
  }
  // The key first, and then its place among those who open the records: one that opens nothing yet does no harm.
  const k = newKey(vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const d = await by(k, step, (t) => ({ step: 'passkey', made: t, google: true })); if (d.ok) { await hold(k); await here.begins(false); } else await f.drop(k.id).catch(() => { /* it opens nothing */ }); return said(d);
}
/** Records from before Google are cleared away in the same tap (the owner, 27 December 2026). Only when something comes in their place: a key in the folder that opens records, or an invite. The engine looks whether they are really from before, and says no otherwise. */
async function fromBefore(keys: Key[], step: Step, here: Here): Promise<Came> {
  let live = false; for (const k of keys) { const d = await by(k, step, (t) => ({ step: 'whose', with: t })); if (d.ok) { live = true; break; } if (!d.nothing) return said(d); }
  if (!live && !await here.code()) return nothing(keys);
  const d = await here.clear(); return d.ok ? { ok: true, line: '', anew: true } : { ok: false, line: d.line ?? G.none };
}

/** The device that goes knows the key: it lies in its drawer. So a new one is made, and the old one goes together with the device. The new one is in the folder first, or the other devices would find nothing there. */
async function shutOut(f: Folder, was: Key, id: string, step: Step): Promise<Came> {
  const k = newKey(was.vault); try { k.id = await f.put(written(k)); } catch { return { ok: false, line: G.noAnswer }; }
  const old = await touched(was), t = await touched(k); let d: KeyBack; try { d = await step({ step: 'out', id, was: old, made: t }); } finally { clean(old); clean(t); }
  if (!d.added) { await f.drop(k.id).catch(() => {}); return said(d); }
  await hold(k); if (d.ok) await f.drop(was.id!).catch(() => { /* it opens nothing any more */ }); return said(d);
}
