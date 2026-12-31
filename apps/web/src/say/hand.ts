// A paper or a picture, handed over: chosen in the say bar, or dropped anywhere on the page. The engine reads it and keeps it. This only carries it there,
// and shows what came of it where the person is looking.
import { signal } from '@preact/signals';
import type { Asks, Done, Go } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { announce } from '../parts/announce.tsx';
import { place } from '../router.ts';
import { isIn } from '../signed-in.ts';
import { asGo } from './say.ts';

/** `done` is missing while the file is being read. */
export interface Handed { id: string; name: string; done?: Done }
export const handed = signal<Handed[]>([]);
export const takes = 'application/pdf,image/*';
/** The engine's own limit, asked here too, so that a film is never read into memory only to be refused. */
const MOST = 25_000_000;

/** Some systems name no type for a file, and then its name has to do. */
const typeOf = (f: File) => f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : '');
const set = (id: string, done: Done) => {
  handed.value = handed.value.map((h) => (h.id === id ? { ...h, done } : h));
  const said = done.asks?.text ?? done.line;
  if (said) announce(said);
};
const refused = (line: string): Done => ({ ok: false, line });

async function take(f: File, here: Go | undefined): Promise<Done> {
  const type = typeOf(f);
  if (type !== 'application/pdf' && !type.startsWith('image/')) return refused(COPY.onlyPapers);
  if (!f.size || f.size > MOST) return refused(COPY.tooBig);
  try {
    const d = await run({ do: 'file', name: f.name, type, bytes: new Uint8Array(await f.arrayBuffer()), ...(here ? { here } : {}) });
    return d.line || d.asks || d.ok ? d : { ...d, line: COPY.notHanded };
  } catch {
    return refused(COPY.notHanded);
  }
}

/** One after the other, so that two papers for one account never race. */
let before: Promise<unknown> = Promise.resolve();
export function hand(files: Iterable<File>) {
  const here = asGo(place.value);
  const all = [...files].map((file) => ({ file, id: crypto.randomUUID() }));
  handed.value = [...all.map(({ file, id }) => ({ id, name: file.name })), ...handed.value.filter((h) => !h.done || h.done.asks)];
  for (const { file, id } of all) before = before.then(async () => set(id, await take(file, here)));
}
export async function settle(h: Handed, a: Asks, option: string, key = a.key): Promise<Done> {
  const d = await run({ do: 'paper', paper: a.paper, key, option }).catch(() => refused(COPY.notHanded));
  if (!d.need) set(h.id, d);                                         // while the lock is shut the question stays
  return d;
}
export const putAway = (id: string) => { handed.value = handed.value.filter((h) => h.id !== id); };
/** What was said about a file goes when the person moves on. A question stays until it is answered or put away. */
export const moveOn = () => { if (handed.value.some((h) => h.done)) handed.value = handed.value.filter((h) => !h.done || h.done.asks); };

/** A file is held over the page. */
export const held = signal(false);
/** Without this a browser leaves the page to open a file that is dropped on it. */
export function takeDrops() {
  const withFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  window.addEventListener('dragover', (e) => { if (withFiles(e)) { e.preventDefault(); held.value = isIn(); } });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) held.value = false; });
  window.addEventListener('drop', (e) => {
    held.value = false;
    if (!withFiles(e)) return;
    e.preventDefault();
    if (!isIn()) return;                          // nor does the browser open it: the page stays
    hand(e.dataTransfer!.files);
  });
}
