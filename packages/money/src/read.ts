// A stranger's file in, facts out. No records, no network, and no error that quotes the file.
import type { Day } from '@vidura/core';
import { LIMITS, open, type Limits, type Thread } from './pdf.ts';
import type { Pack } from './pack.ts';
import type { Secrets } from './passwords.ts';
import type { Paper } from './statement.ts';
import type { Work, Worked } from './work.ts';
import { workOn } from './work-on.ts';

/** `today`: by the person's clock. No line on a paper can be later. */
export interface ReadWith { pack: Pack; today: Day; secrets?: () => Promise<Secrets | undefined>; thread: Thread | 'here'; first?: string[]; limits?: Partial<Limits>;
  /** A lab's report is a paper like any other, and nobody looks what it is. */
  noLabs?: true }

/** For 'here' (pdf.ts): with './pdf-thread.ts' imported, our half of the reading stands beside that of pdf.js. */
const HERE = globalThis as { vidura_work?: (w: Work) => Promise<Worked> };

/** The same bytes always have the same id, on every device, so a file handed over twice is known. */
export async function idOf(bytes: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.slice())); return `file:${[...h.subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** One clock for all of it, and one thread. The engine only waits: whatever a file does, it is another thread that does it, and that one can be ended. */
export async function readPaper(bytes: Uint8Array, o: ReadWith): Promise<Paper> {
  if (bytes.length > (o.limits?.bytes ?? LIMITS.bytes)) return { ok: false, why: 'too big' };
  const ends = Date.now() + (o.limits?.ms ?? LIMITS.ms), id = await idOf(bytes), got = await open(bytes, { shapes: o.pack.passwords, first: o.first, secrets: o.secrets, thread: o.thread, limits: o.limits });
  if (!got.ok) return { id, ...got };
  const all = { pages: got.pages, bytes, pack: o.pack, today: o.today, ...(o.noLabs ? { noLabs: true as const } : {}) }, read = o.thread === 'here' ? await HERE.vidura_work!(all).catch(() => 'broken' as const) : await workOn(o.thread as never, all, ends - Date.now());
  if (typeof read === 'string') return { ok: false, id, why: read === 'broken' ? 'unread' : read };
  if ('many' in read) return { ok: false, id, why: 'too big' };
  if ('picture' in read) return { ok: false, id, why: 'picture' };
  const { statements, skipped, either, damaged, ...rest } = read;
  if (statements.length) return { ok: true, id, statements, skipped, ...(either ? { either } : {}), ...(damaged ? { damaged } : {}), ...(got.shape ? { shape: got.shape } : {}) };
  return { ok: false, id, why: skipped ? 'unread' : 'not a statement', ...rest };
}
