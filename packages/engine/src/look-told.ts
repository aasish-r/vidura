// What is told on the page of a look ahead, as an answer to "What else have you promised?": which of it is not in the picture, and what a later sentence puts right about it (#148).
// The page never says "It fits" while something that was told there stands uncounted: it is named in the headline (the lead, 25 December).
import { lengthOf } from '@vidura/assistant';
import { hoursIn } from '@vidura/assistant/work-hours';
import { type Happening, type Id, isDose, isThing, type Rec, type Stamp, type Thing } from '@vidura/core';
import type { Look } from './ahead.ts';
import { holdsOf } from './hours-record.ts';
import { lookOn } from './look-open.ts';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

const replyAt = (c: Ctx, id: Id): { h: Happening; r?: Reply } | undefined => { const h = c.s.get(id); return h && !isThing(h) && h.act === 'said' ? { h, r: h.reply as Reply | undefined } : undefined; };
/** What came of one sentence and still stands: tasks, and what stands on a day. */
const madeAt = (c: Ctx, turn: Id): (Thing | Happening)[] => [...new Set(c.s.causedBy(turn).filter((x) => x.from === turn && !x.undoes && !c.s.undone(x.at)).flatMap((x) => x.ops.map((o) => o.id)))].flatMap((id): (Thing | Happening)[] => {
  const r = c.s.find(id) ?? c.s.get(id); if (!r || r.id === turn) return []; if (isThing(r)) return r.role === 'task' && r.state === 'open' && !r.gone ? [r] : []; return r.act === 'do' && r.state === 'planned' && !isDose(c.s, r) ? [r] : [];
});
/** The last change that something told on this page has made, and that nobody has taken back. */
export const lastTold = (c: Ctx, l: Look): Stamp | undefined => (l.told ?? []).flatMap((t) => c.s.causedBy(t).filter((x) => x.from === t && !x.undoes && x.ops.some((o) => o.id !== t) && !c.s.undone(x.at)).map((x) => x.at)).sort().at(-1);
export interface Untaken { text: string; /** A task: only its length is missing, and it is asked for. */ id?: Id; /** The words as a whole were not understood. */ words?: true }
/** What was told here and is not in the picture. */
export function untaken(c: Ctx, l: Look): Untaken[] {
  const out: Untaken[] = [], seen = new Set<Id>(); for (const t of l.told ?? []) {
    const x = replyAt(c, t); if (!x) continue; const made = madeAt(c, t);
    if (!made.length && (x.r?.state === 'kept' || x.r?.state === 'asking') && !x.r.change) { const w = (x.h.text ?? '').trim().replace(/[.!\s]+$/, ''); if (w) out.push({ text: w.length > 60 ? `${w.slice(0, 57).replace(/\s+\S*$/, '')} …` : w, words: true }); continue; }
    for (const r of made) { if (seen.has(r.id)) continue; seen.add(r.id); if (isThing(r)) { if (!r.minutes || r.guessed?.includes('minutes')) out.push({ text: r.name, id: r.id }); } else if (!r.when.start && !(r.thing && c.s.find(r.thing)?.minutes)) out.push({ text: r.text ?? c.s.find(r.thing)?.name ?? '' }); }
  }
  return [...new Map(out.filter((x) => x.text).map((x) => [x.text.toLowerCase(), x] as const)).values()];
}
/** Kept in the order in which it was told. What was changed on the picture before it is older, and "undo" means the last thing. */
export const withTold = (l: Look, turn: Id): Look => { const { back: _, sure: _s, ...rest } = l; return { ...rest, told: [...(l.told ?? []).filter((x) => x !== turn), turn] }; };

/** Something was told on the page of an open look: the answer has the picture under it, also where it was not understood, and then the picture says so. `undid`: it was an "undo", and the picture has changed by it as well. */
export function beside(c: Ctx, own: Id, page: Id, of: Id, r: Reply, write: (id: Id, r: Reply) => void, undid: boolean): Reply | undefined {
  if (!lookOn(c, page) || r.shows) return undefined; const text = replyAt(c, own)?.h.text ?? '', shown = { ...r, shows: { view: 'ahead' as const, in: { turn: of } } }; if (undid) return r.state === 'done' ? shown : undefined;
  const missed = (r.state === 'kept' || r.state === 'asking') && !r.change && !r.medicine && !r.asksDose && r.sealedKind === undefined && !/[?？]\s*$/u.test(text), work = !!r.change && !!c.s.history.get(r.change)?.ops.some((o) => holdsOf(c).some((t) => t.id === o.id));
  const told = r.state === 'done' && !!r.change && (work || (!!r.deeds?.length && r.deeds.every((d) => (d.do === 'task' || d.do === 'event') && !d.id && (d.when.at || d.when.day || d.when.untilDay || d.work)))); if (!missed && !told) return undefined;
  const o = replyAt(c, of)?.r; if (o?.look) write(of, { ...o, look: withTold(o.look, own) }); return r.state === 'asking' ? undefined : shown;
}

const words = (x: string): string[] => x.toLowerCase().normalize('NFC').replace(/['’]s(?!\p{L})/gu, '').match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? [];
/** Words of a correction that name nothing, in the seven languages. */
const SMALL = /^(?:no|not|nahi|nein|non|sorry|pardon|perd[oó]n|scusa|desculp\p{L}*|actually|i|mean|meant|it|its|it['’]s|is|was|will|be|the|that|this|they|only|just|sirf|takes?|taking|took|needs?|about|around|roughly|rather|more|like|make|from|to|till|until|at|on|and|but|yeh|woh|hai|mein|lagenge|lag\p{L}*|se|tak|baje|es|son|ser[aá]n|lleva|dura|s[oó]lo|una?s?|el|la|los|las|de|a|das|der|die|dauert|braucht|nur|von|bis|uhr|cela|[cç]a|prend|seulement|du|le|les|leva|apenas|o|os|as|h|hours?|hrs?|half|quarter|minutes?|min|ghante?|horas?|heures?|stunden?|ore|ora|am|pm|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)$/iu;
export interface Mend { recs: Rec[]; name: string; minutes?: number; from?: Happening }
/** "It takes 10 hours", said right after something else was told, is about that; and "no, it is 10 to 4" about its hour. A name in it says which. Nothing is taken for the new thing that was said about an older one. `undefined`: it is about none of them. */
export function mend(c: Ctx, l: Look, page: Id, of: Id, text: string): Mend | undefined {
  const all = [...new Map((l.told ?? []).flatMap((t) => madeAt(c, t)).map((r) => [r.id, r] as const)).values()]; if (!all.length || text.length > 120 || /[?？]\s*$/u.test(text)) return undefined;
  const range = /\d\D{1,12}\d/.test(text) ? hoursIn(text) : undefined, long = range ? undefined : lengthOf(text); if (!range && !long) return undefined;
  const nameOf = (r: Thing | Happening): string => (isThing(r) ? r.name : r.text ?? c.s.find(r.thing)?.name ?? ''), left = (text.match(/[\p{L}\p{M}]+(?:['’]\p{L}+)?/gu) ?? []).filter((w) => !SMALL.test(w)), said = new Set(words(left.join(' ')));
  const fits = all.map((r) => ({ r, own: words(nameOf(r)) })).filter((x) => x.own.some((w) => said.has(w))), can = (r: Thing | Happening): boolean => (range ? !isThing(r) && !!r.when.start : isThing(r));
  // Something is named that was not told here: then it is a sentence of its own, or about the new thing.
  if (left.length && (!fits.length || ![...said].every((w) => fits.some((x) => x.own.includes(w))))) return undefined;
  const own = page === of ? [] : madeAt(c, page), open = untaken(c, l).find((x) => x.id)?.id, pool = (left.length ? fits.map((x) => x.r) : own.length ? own : open ? all.filter((r) => r.id === open) : []).filter(can); if (pool.length !== 1) return undefined;
  const r = pool[0], name = nameOf(r); if (long && isThing(r)) { const { guessed: _, ...rest } = r, guessed = r.guessed?.filter((x) => x !== 'minutes'); return { recs: [{ ...rest, ...(guessed?.length ? { guessed } : {}), minutes: long.n }], name, minutes: long.n }; }
  if (!range || isThing(r)) return undefined; const next: Happening = { ...r, when: { ...r.when, start: `${r.when.day}T${range.at}`, minutes: range.minutes } }; return { recs: [next], name, from: next };
}
