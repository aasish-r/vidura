// A file made on this device goes where the person can find it: to the downloads of a browser, or to the place they choose on the phone. It is never sent anywhere.
import { signal } from '@preact/signals';
import type { Command, Done } from '@vidura/engine';
import { COPY } from './copy.ts';
import { run } from './engine.ts';
import { shell } from './can-prf.ts';
import { phone } from './phone.ts';

/** What is on its way now, in bytes. Without a size it is still being made. A life of many years takes a while, and nobody sits before a page that says nothing (parts/saving.tsx). */
/** Pictures are shown on the page itself, and a PDF or plain text in a tab of its own. Nothing else is opened: a file somebody was sent may hold a program, and in a tab from here it would run as ours. */
const PICTURES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'], TABS = ['application/pdf', 'text/plain'];
/** `picture`: an address to draw it from, until `done` is called. `line`: what to tell the person. */
export interface Shown { picture?: string; done?: () => void; line?: string }
/** Shows a file that was handed over, from here or fetched and opened on this device. What cannot be shown is saved. */
export async function openPaper(id: string, type?: string): Promise<Shown> {
  // The tab is asked for in the tap itself, or a browser takes it for one that nobody wanted.
  const tab = !shell && type && TABS.includes(type) ? window.open('', '_blank') : null, d = await run({ do: 'open', id });
  if (!d.file) { tab?.close(); return { line: d.line ?? COPY.notSaved }; } const { file } = d, blob = (as: string) => URL.createObjectURL(new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: as }));
  if (PICTURES.includes(file.type)) { const picture = blob(file.type); return { picture, done: () => { URL.revokeObjectURL(picture); } }; }
  if (!tab || tab.closed || !TABS.includes(file.type)) { tab?.close(); const line = await saveFile(file); return line ? { line } : {}; }
  const at = blob(file.type); tab.opener = null; tab.location.replace(at); setTimeout(() => { URL.revokeObjectURL(at); }, 60_000); return {};
}
/** The same file, to keep: with the downloads, or where the person chooses on a phone. */
export async function savePaper(id: string): Promise<string> { const d = await run({ do: 'open', id }); return d.file ? saveFile(d.file) : d.line ?? COPY.notSaved; }
export const saving = signal<{ done?: number; size?: number; stop?: () => void } | undefined>(undefined);

/** Makes a file and saves it. Answers with what to tell the person. Nothing, when they closed the phone's sheet: they know that. */
export async function saveAll(c: Command): Promise<string> {
  if (saving.value) return '';
  saving.value = {};
  try { const d = await run(c); return d.line ?? (d.file ? await saveFile(d.file) : ''); } finally { saving.value = undefined; }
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
