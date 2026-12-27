// An answer as it may be kept beside the words that went. It needs the rules for secrets, so it is loaded with the reading and not with the first page.
import { blank, leaks, names, sealed } from '@vidura/assistant';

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
    const clean = walk(out, (s) => { const b = blank(s); return bad(b) ? HIDDEN : b; }), SHAPE = /^(?:acts|unsure|do|what|gloss|who|amount|day|time|until|repeat|line|quote|show|enough|words|id)$/, shape = (v: unknown) => walk(v, (s) => (SHAPE.test(s) ? s : HIDDEN));
    // Two pieces of one secret stand in one act: "my password is", and beside it the word. Each act by itself, so that a gate to be oiled is no secret because a card is spoken of further on.
    const parts = (v: unknown): string[] => { const all: string[] = []; walk(v, (s) => { if (!SHAPE.test(s)) all.push(s); return s; }); return all; }, acts = (clean as { acts?: unknown } | null)?.acts, each: unknown[] = Array.isArray(acts) ? acts : [clean];
    const holds = (v: unknown) => sealed(parts(v).join(' ')).length > 0;
    // A secret that is named in one act and stands in none of its fields may stand in the next one. Then nothing of the answer is kept but its shape.
    const open = each.length > 1 && each.some((v) => { const s = parts(v).join(' '); return names(s) && !s.includes(HIDDEN); });
    if (!Array.isArray(acts)) return JSON.stringify(holds(clean) ? shape(clean) : clean) ?? '';
    return JSON.stringify(open ? shape(clean) : { ...(clean as object), acts: each.map((v) => (holds(v) ? shape(v) : v)) }) ?? '';
  } catch { return HIDDEN; }
}
