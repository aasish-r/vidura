// A file made on this device goes where the person can find it: to the downloads of a browser, or to the place they choose on the phone. It is never sent anywhere.
import { signal } from '@preact/signals';
import type { Command, Done } from '@vidura/engine';
import { COPY } from './copy.ts';
import { run } from './engine.ts';
import { phone } from './phone.ts';

/** What is on its way now, in bytes. Without a size it is still being made. A life of many years takes a while, and nobody sits before a page that says nothing (parts/saving.tsx). */
/** Shows a paper that was handed over: a browser opens it beside this page, and a phone asks where to put it. Answers with what to tell the person, or with nothing. */
export async function openPaper(id: string): Promise<string> {
  const d = await run({ do: 'open', id }); if (!d.file) return d.line ?? COPY.notSaved; return saveFile(d.file);
}
export const saving = signal<{ done?: number; size?: number; stop?: () => void } | undefined>(undefined);

/** Makes a file and saves it. Answers with what to tell the person. Nothing, when they closed the phone's sheet: they know that. `need`: the lock is asked for first. */
export async function saveAll(c: Command): Promise<Done> {
  if (saving.value) return { ok: false, line: '' };
  saving.value = {};
  try { const d = await run(c); return d.file ? { ok: true, line: await saveFile(d.file) } : d; } finally { saving.value = undefined; }
}

async function saveFile({ name, type, bytes }: NonNullable<Done['file']>): Promise<string> {
  const p = await phone;
  if (p.kind === 'android') {
    const end = new AbortController(), stop = () => { end.abort(); };
    const how = await p.save({ name, type, bytes: bytes as Uint8Array<ArrayBuffer> }, { on: (done) => { saving.value = { done, size: bytes.length, stop }; }, stop: end.signal });
    return { saved: COPY.savedThere, closed: '', full: COPY.noRoom, stopped: COPY.savingStopped, half: COPY.savedHalf, failed: COPY.notSaved, cannot: COPY.notSaved }[how];
  }
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);              // the browser reads it after the click
  return COPY.saved;
}

/** To the clipboard, the phone's own way where there is one: no preview shows it there, and it is taken off again. false: the device refused, and the person has to be told, because they will think they have it. */
export async function copyText(text: string): Promise<boolean> {
  try { await (await phone).copy(text); return true; } catch { return false; }
}
