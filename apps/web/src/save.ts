// A file made on this device goes to the person's downloads. It is never sent anywhere.
import type { Done } from '@vidura/engine';
import { phone } from './phone.ts';

/** false: this place cannot save a file. The phone's web view ignores a download, so nothing is promised there. */
export async function saveFile({ name, type, bytes }: NonNullable<Done['file']>): Promise<boolean> {
  if ('Capacitor' in globalThis) return false;
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);              // the browser reads it after the click
  return true;
}

/** To the clipboard, the phone's own way where there is one: no preview shows it there, and it is taken off again. false: the device refused, and the person has to be told, because they will think they have it. */
export async function copyText(text: string): Promise<boolean> {
  try { await (await phone).copy(text); return true; } catch { return false; }
}
