// A stranger's file in, facts out. No records, no network, and no error that quotes the file.
import type { Day } from '@vidura/core';
import { LIMITS, open, type Limits, type Thread } from './pdf.ts';
import { isDamaged } from './damage.ts';
import type { Pack } from './pack.ts';
import type { Secrets } from './passwords.ts';
import { readStatements, type Paper } from './statement.ts';

/** `today`: by the person's clock. No line on a paper can be later. */
export interface ReadWith { pack: Pack; today: Day; secrets?: () => Promise<Secrets | undefined>; thread: Thread | 'here'; first?: string[]; limits?: Partial<Limits> }

/** The same bytes always have the same id, on every device, so a file handed over twice is known. */
export async function idOf(bytes: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.slice())); return `file:${[...h.subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export async function readPaper(bytes: Uint8Array, o: ReadWith): Promise<Paper> {
  if (bytes.length > (o.limits?.bytes ?? LIMITS.bytes)) return { ok: false, why: 'too big' };
  const id = await idOf(bytes), got = await open(bytes, { shapes: o.pack.passwords, first: o.first, secrets: o.secrets, thread: o.thread, limits: o.limits });
  if (!got.ok) return { id, ...got };
  try {
    const { statements, skipped, either, ...rest } = readStatements(got.rows, o.pack, o.today);
    if (statements.length) return { ok: true, id, statements, skipped, ...(either ? { either } : {}), ...((await isDamaged(bytes)) ? { damaged: true } : {}), ...(got.shape ? { shape: got.shape } : {}) };
    return { ok: false, id, why: skipped ? 'unread' : 'not a statement', ...rest };
  } catch { return { ok: false, id, why: 'unread' }; }
}
