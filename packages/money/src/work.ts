// Everything that is done with the words of a stranger's file, from pieces of text to proven lines. It runs in the thread that opened the file, never in the
// engine's own: a file can be made so that some step here takes for ever or more memory than there is, and only another thread can be ended from outside.
import type { Day } from '@vidura/core';
import { isDamaged } from './damage.ts';
import type { Pack } from './pack.ts';
import { LIMITS, rowsOf } from './pdf.ts';
import type { Placed, Row } from './pdf.ts';
import { type Read, readStatements } from './statement.ts';

export interface Work { pages: Placed[][]; bytes: Uint8Array; pack: Pack; today: Day }
/** `picture`: too few words for a paper, so it is a photo of one. `many`: more lines than could ever be filed. The engine compares each with the person's payments, so it is not given them. */
export type Worked = { picture: true } | { many: true } | (Read & { damaged?: true });

export const rowsIn = (pages: Placed[][]): Row[] => { const rows: Row[] = []; for (const [i, words] of pages.entries()) for (const r of rowsOf(words, i + 1)) rows.push(r); return rows; };
export async function work(w: Work): Promise<Worked> {
  const rows = rowsIn(w.pages); if (rows.reduce((n, r) => n + r.cells.length, 0) <= 5) return { picture: true };
  const read = readStatements(rows, w.pack, w.today); if (read.statements.reduce((n, s) => n + s.lines.length, 0) > LIMITS.lines) return { many: true };
  return { ...read, ...(read.statements.length && (await isDamaged(w.bytes)) ? { damaged: true as const } : {}) };
}

interface Port { addEventListener(kind: 'message', f: (e: MessageEvent) => void): void; postMessage(m: unknown): void }
/** In the other thread. pdf.js speaks over the same port and passes over what is not addressed to it, and so does this. */
export function listen(port: Port): void {
  port.addEventListener('message', ({ data }: MessageEvent<{ work?: Work } | undefined>) => { if (data?.work) void work(data.work).then((done) => port.postMessage({ done }), () => port.postMessage({ done: null })); });
}
/** In the engine. `ms`: what is left of the time for this file. When it is over the thread is ended, whatever it is doing. */
export function workOn(t: { port: Port & { removeEventListener(kind: string, f: unknown): void }; stop(): void }, w: Work, ms: number): Promise<Worked | 'too slow' | 'broken'> {
  return new Promise((yes) => {
    const end = (x: Worked | 'too slow' | 'broken') => { clearTimeout(timer); t.port.removeEventListener('message', hear); t.port.removeEventListener('error', fell); yes(x); };
    const hear = ({ data }: MessageEvent<{ done?: Worked | null } | undefined>) => { if (data && 'done' in data) end(data.done ?? 'broken'); }, fell = () => { t.stop(); end('broken'); };
    const timer = setTimeout(() => { t.stop(); end('too slow'); }, Math.max(0, ms));
    t.port.addEventListener('message', hear); (t.port as unknown as EventTarget).addEventListener('error', fell); t.port.postMessage({ work: w });
  });
}
