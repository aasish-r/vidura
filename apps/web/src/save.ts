// A file made on this device goes where the person can find it: to the downloads of a browser, or to the place they choose on the phone. It is never sent anywhere.
import type { Done } from '@vidura/engine';
import { COPY } from './copy.ts';
import { phone } from './phone.ts';

/** Answers with what to tell the person. Nothing, when they closed the phone's sheet: they know that. */
export async function saveFile({ name, type, bytes }: NonNullable<Done['file']>): Promise<string> {
  const p = await phone;
  if (p.kind === 'android') {
    const how = await p.save({ name, type, bytes: bytes as Uint8Array<ArrayBuffer> });
    return how === 'saved' ? COPY.savedThere : how === 'closed' ? '' : how === 'full' ? COPY.noRoom : COPY.notSaved;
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
