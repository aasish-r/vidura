// Everything that is done with the words of a stranger's file, from pieces of text to proven lines. It runs in the thread that opened the file, never in the
// engine's own: a file can be made so that some step here takes for ever or more memory than there is, and only another thread can be ended from outside.
import type { Day } from '@vidura/core';
import { badWidths, isDamaged } from './damage.ts';
import type { Lab } from './lab/read.ts';
import type { Pack } from './pack.ts';
import { LIMITS, rowsOf } from './pdf.ts';
import type { Placed, Row } from './pdf.ts';
import { type Read, readStatements } from './statement.ts';

export interface Work { pages: Placed[][]; bytes: Uint8Array; pack: Pack; today: Day; noLabs?: true }
/** `picture`: too few words for a paper, so it is a photo of one. `many`: more lines than could ever be filed. The engine compares each with the person's payments, so it is not given them. */
export type Worked = { picture: true } | { many: true } | (Read & { damaged?: true; lab?: Lab | 'undated' | 'unread' });

export const rowsIn = (pages: Placed[][]): Row[] => { const rows: Row[] = []; for (const [i, words] of pages.entries()) for (const r of rowsOf(words, i + 1)) rows.push(r); return rows; };
/** More rows than any report has: then it is some other list, or a file that is meant to keep us busy. */
const MOST = 4000;
/** A paper that is no statement may be a lab's report. A file whose parts do not match their own checksum may have a wrong digit in it, and here no sum would notice. */
async function labIn(rows: Row[], today: Day, bytes: Uint8Array): Promise<Lab | 'undated' | 'unread' | undefined> {
  if (rows.length > MOST) return undefined; const { readLab } = await import('./lab/read.ts'), lab = readLab(rows, today); return typeof lab === 'object' && (badWidths(bytes) || await isDamaged(bytes)) ? 'unread' : lab;
}
export async function work(w: Work): Promise<Worked> {
  const rows = rowsIn(w.pages); if (rows.reduce((n, r) => n + r.cells.length, 0) <= 5) return { picture: true };
  const read = readStatements(rows, w.pack, w.today); if (read.statements.reduce((n, s) => n + s.lines.length, 0) > LIMITS.lines) return { many: true };
  const lab = read.statements.length || read.due || w.noLabs ? undefined : await labIn(rows, w.today, w.bytes); if (lab) return { ...read, lab };
  return { ...read, ...(read.statements.length && (await isDamaged(w.bytes)) ? { damaged: true as const } : {}) };
}

export interface Port { addEventListener(kind: 'message', f: (e: MessageEvent) => void): void; postMessage(m: unknown): void }
/** In the other thread. pdf.js speaks over the same port and passes over what is not addressed to it, and so does this. */
export function listen(port: Port): void {
  port.addEventListener('message', ({ data }: MessageEvent<{ work?: Work } | undefined>) => { if (data?.work) void work(data.work).then((done) => port.postMessage({ done }), () => port.postMessage({ done: null })); });
}
