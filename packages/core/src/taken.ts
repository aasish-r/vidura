// What a question took along from other records: a note it found, the title of a task, the answer before it. The words stand beside the ids of the records
// they came from, so that forgetting one of those takes its words out of every question as well. The same on every device, whatever arrives first.
import type { Id } from './schema.ts';

/** One line of a request that is not the sentence's own. `at`: which line of the text it was; there the text is empty. `is`: what kind of record it was. No `words`: it has been forgotten. */
export interface Taken { at: number; of: Id[]; is: string; words?: string }
/** What is left when a record is forgotten that an answer was made from: `lost`, and nothing that was worded, drawn or worked out from it. */
interface Made { of?: Id[]; uses?: Id[]; facts?: { about?: Id }[]; lost?: true; state?: unknown }
const WORDED = ['line', 'question', 'pending', 'cards', 'weigh', 'more', 'at', 'sums', 'facts', 'ask', 'deeds', 'sent', 'look'];

/** Each device writes what it sent for a sentence into a field of its own, so that two of them never write over each other. */
export const sentField = (device: string): string => `sent_${device}`;
export const isSent = (f: string): boolean => f.startsWith('sent_');
export const holdsTaken = (f: string): boolean => f === 'reply' || isSent(f);

/** The value as it may stand once some records are forgotten. The very same value when nothing in it came from one of them. `hit` hears which. */
export function untaken(f: string, v: unknown, gone: (id: Id) => boolean, hit: (id: Id) => void = () => {}): unknown {
  if (!v || typeof v !== 'object') return v; const list = <T>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []), lost = (ids: (Id | undefined)[]): boolean => { const all = ids.filter((id): id is Id => id !== undefined && gone(id)); all.forEach(hit); return all.length > 0; };
  if (f === 'reply') {
    const r = v as Made; if (!WORDED.some((k) => k in r) || !lost([...list(r.of), ...list(r.uses), ...list(r.facts).map((x) => x?.about)])) return v;
    const out = { ...(v as Record<string, unknown>) }; for (const k of WORDED) delete out[k];
    return { ...out, lost: true, ...(r.state === 'choosing' || r.state === 'asking' ? { state: 'done' } : {}) };
  }
  if (!isSent(f) || !Array.isArray(v)) return v; let changed = false;
  const out = v.map((x: { taken?: Taken[] }) => {
    if (!list(x?.taken).some((t) => t?.words !== undefined && lost(list(t.of)))) return x; changed = true;
    // What came back may repeat any of it, so nothing of that stays.
    const { got: _, ...rest } = x as { got?: unknown; taken: Taken[] }; return { ...rest, taken: rest.taken.map((x) => { if (!x || typeof x !== 'object') return x; const { words, ...t } = x; return words === undefined || lost(list(t.of)) ? t : { ...t, words }; }) };
  });
  return changed ? out : v;
}
