// What left this device for a sentence, word for word, and what came back. It stands in the sentence's own record, so it goes wherever that goes: to the
// person's other devices, into the locked copy and the export, and away when the sentence is forgotten.
import { blank, type Input, type Job, type JobName, jobs, leaks, sealed, type Sent, type Took, written } from '@vidura/assistant';
import { type Id, isSent, isThing, type Rec, type Store, type Taken } from '@vidura/core';

/** Everything that left for a sentence, from every device: each has a field of its own, so what two of them sent in the same moment stands side by side. */
export const sentOf = (r: Rec | undefined): Sent[] => !r || isThing(r) ? [] : Object.keys(r).filter(isSent).sort().flatMap((f) => (r as unknown as Record<string, Sent[]>)[f] ?? []);
/** Does any record still say that something went? */
export const anySent = (s: Store): boolean => { for (const h of s.haps()) if (sentOf(h).length) return true; return false; };

/** The record and whatever its line in a request may be named after: an entry is called after its thing, and says where its money came from. A sentence is only its own words. */
export function namesOf(s: Store, ids: readonly Id[]): Id[] {
  return [...new Set(ids.flatMap((id) => { const r = s.get(id), from = /^(.+)@\d{4}-\d\d-\d\d$/.exec(id)?.[1]; return !r ? [id, ...(from ? [from] : [])] : isThing(r) || r.act === 'said' ? [id] : [id, ...(from ? [from] : []), ...(r.thing ? [r.thing] : []), ...(r.about ? [r.about] : []), ...r.effects.filter((e) => e.kind !== 'uses').map((e) => e.thing)]; }))];
}
/** A request as it is written down: the sentence's own lines in the text, and each line that holds words of another record beside the ids of that. */
export function entryOf(s: Store, job: JobName, input: Input, took: readonly Took[] = []): Sent {
  const text = written(job, input).split('\n'), fields: Job['fields'] = jobs[job].fields, first: Record<string, { at: number; n: number }> = {}; let at = 0;
  for (const f of Object.keys(fields)) { const v = (input as Record<string, string | undefined>)[f]; if (!v) continue; const n = fields[f].many ? v.split('\n').length : 1; first[f] = { at: at + (fields[f].many ? 1 : 0), n }; at += n + (fields[f].many ? 2 : 0); }
  const taken = took.flatMap(({ field, row = 0, of }): Taken[] => {
    const here = first[field]; if (!here || row >= here.n || !of.length) return []; const r = s.get(of[0]), line = here.at + row, words = text[line]; if (words === '') return [];
    text[line] = ''; return [{ at: line, of: namesOf(s, of), is: r ? isThing(r) ? r.role : r.act : '', words }];
  });
  return { job, text: text.join('\n'), ...(taken.length ? { taken } : {}) };
}
/** Word for word what went. Where words have been forgotten since, `gone` says so. */
export function whole(x: Sent, gone: (is: string) => string): string { const text = x.text.split('\n'); for (const t of x.taken ?? []) text[t.at] = t.words ?? gone(t.is); return text.join('\n'); }

const plain = (x: Sent): string => whole(x, () => '');
const same = (a: Sent, b: Sent): boolean => a.job === b.job && plain(a) === plain(b);
/** Both lists as one. The same words sent again, because the first try came to nothing, are one entry, and it holds the newest answer. */
export const together = (had: readonly Sent[] = [], more: readonly Sent[] = []): Sent[] => {
  const out = [...had]; for (const x of more) { const at = out.findIndex((y) => same(x, y)); if (at < 0) out.push(x); else out[at] = { ...out[at], ...x }; } return out;
};
export const without = (had: readonly Sent[] = [], one: Sent): Sent[] => had.filter((x) => !same(x, one));

const HIDDEN = '•••', NOBODY = { people: [], places: [] };
/** Ten times the longest answer in our saved ones. What is longer is not looked through and not kept, so a strange answer costs no time either. */
export const LONGEST_ANSWER = 6_000;
/** A day, a month or an hour in the form that we ask a model for. */
const DATED = /^(?:\d{4}-\d\d(?:-\d\d)?|\d\d:\d\d)$/;
/** Runs of figures, whatever stands between two of them. */
const figures = (s: string): string[] => s.match(/\p{Nd}+(?:[.,]\p{Nd}+)*/gu) ?? [];
/**
 * An answer as it may be kept beside the words that went. A PIN, a password, a code or a sealed number is taken out, also when it stands in two pieces
 * side by side: then no word of the answer is kept, only its shape. `text` has passed the last gate, so a number that stands there is no secret; any other has to say what it is.
 */
export function kept(out: unknown, text: string): string {
  const known = new Set(figures(text)), bad = (s: string) => sealed(s).length > 0 || (!DATED.test(s) && !figures(s).every((n) => known.has(n)) && leaks(s, NOBODY).length > 0);
  const walk = (v: unknown, on: (s: string) => string): unknown => typeof v === 'string' ? on(v) : typeof v === 'number' ? (on(String(v)) === String(v) ? v : HIDDEN) : Array.isArray(v) ? v.map((x) => walk(x, on)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [on(k), walk(x, on)])) : v;
  try {
    const raw = JSON.stringify(out) ?? ''; if (raw.length > LONGEST_ANSWER) return HIDDEN;
    const clean = walk(out, (s) => { const b = blank(s); return bad(b) ? HIDDEN : b; }), all: string[] = []; walk(clean, (s) => { all.push(s); return s; });
    return JSON.stringify(sealed(all.join(' ')).length ? walk(clean, (s) => (/^(?:acts|unsure|do|what|gloss|who|amount|day|time|until|repeat|line|quote|show|enough|words|id)$/.test(s) ? s : HIDDEN)) : clean) ?? '';
  } catch { return HIDDEN; }
}
/** Which mistake of ours it was, and where, as our own server writes it down too: never its message, which may hold somebody's words. */
export function faultOf(e: unknown): string {
  const name = e instanceof Error && /^\w{1,40}$/.test(e.name) ? e.name : 'Error', at = e instanceof Error ? /([\w.-]{1,60}\.[cm]?[jt]s):(\d+):(\d+)/.exec(e.stack?.split('\n').find((l) => /\.[cm]?[jt]s:\d+:\d+/.test(l) && !l.includes(e.message || '\0')) ?? '') : null;
  return at ? `${name} ${at[1]}:${at[2]}:${at[3]}` : name;
}
