// What Vidura knows, in a line each: how it reads, where it came from, and what an answer took of it. Apart from the page You (you.ts), because an answer and a note need these on any day.
import { type Day, type Happening, type Id, isThing, type Thing, goesBy, livedOn, memories, isMemory } from '@vidura/core';
import type { Row } from '../api.ts';
import { spoken } from '../format.ts';
import { called } from '../called.ts';
import { L } from '../lines.ts';
import { isQuiet } from '../quiet.ts';
import { replyOf } from '../reply.ts';
import type { Ctx } from '../views/types.ts';
import { sentOf } from '../went.ts';
import { dayRow, goTo, kindOf, nameOf, outsider } from './rows.ts';

export const ON_CARD = 20;
export const facts = (c: Ctx): Thing[] => [...memories(c.s)];
export const live = (t: Thing) => t.state !== 'dropped';
/** How a known line reads. The form of address is stored as the word itself. */
export const factText = (c: Ctx, t: Thing): string => goesBy(t.id, 'address') ? (t.text ? L.iCallYou(t.text) : L.noAddress) : t.name;
/** Those of them that leave with an answer. How to address her is put in here, on the device, and is never sent. */
export const cardSent = (c: Ctx): Thing[] => cardLines(c).filter((t) => !goesBy(t.id, 'address'));
export const cardLines = (c: Ctx): Thing[] => facts(c).filter((t) => live(t) && !isQuiet(c, t) && (t.always || goesBy(t.id, 'address'))).sort((a, b) => (goesBy(a.id, 'address') ? -1 : goesBy(b.id, 'address') ? 1 : (a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1));
/** Written or changed by their own hand. Vidura changes such a one no more. */
export const byHand = (t: Thing): boolean => !!t.own || (!t.from?.length && t.via === 'said' && t.by !== 'vidura' && t.about === undefined);
/** "4 March", today and yesterday by their names. */
export const dateOf = (c: Ctx, d: Day): string => (/^(?:today|yesterday)$/.test(spoken(c.f, d, c.today)) ? spoken(c.f, d, c.today) : c.f.day(d, { long: true, from: c.today }).replace(/^\S+ /, ''));
/** Where a line came from, in a few words. */
export function whence(c: Ctx, t: Thing): string {
  const at = t.made && livedOn(c.w, t.made), day = at ? dateOf(c, at) : '', src = t.from?.[0], of = src && c.s.get(src.id);
  if (t.via === 'worked') { const n = t.from?.length ?? 0; return n ? L.concluded(n) : L.workedOut; } if (byHand(t) && day) return L.wrote(day);
  return of && isThing(of) && of.role === 'note' ? outsider(c, of) ? L.fromShared(of.name) : L.fromNote(of.name) : day ? L.said(day) : L.youToldMe;
}
export const factRow = (c: Ctx, t: Thing): Row => ({ id: t.id, name: factText(c, t), note: whence(c, t), go: { to: 'note', id: t.id } });

/** Called wrong, rewritten by the person, deleted, no memory any more, or not to be brought up: what rested on it holds no more. One that only ended, because something newer was told, was true then. */
const takenBack = (c: Ctx, h: Happening, id: Id, /** By a search, which finds notes as well. */ found: boolean): boolean => { const t = c.s.find(id); if (!c.s.get(id)) return true; if (t?.role !== 'note' || (found && !isMemory(t))) return false; if (!isMemory(t) || isQuiet(c, t) || (c.s.wrote(id, 'name') ?? '') > (c.s.wrote(h.id, 'act') ?? '') || (c.s.wrote(id, 'text') ?? '') > (c.s.wrote(h.id, 'act') ?? '')) return true; if (live(t)) return false; const next = memories(c.s).find((x) => x.replaces === id); return !next || !!next.own; };
/** What the answer itself says it rests on, and is not drawn under it already. `off`: one of these memories holds no more, so what was worded from it is taken back. */
export function restsOn(c: Ctx, h: Happening, drawn: ReadonlySet<Id>): { rows: Row[]; off: boolean } {
  const r = replyOf(h), sent = sentOf(h).map((x) => x.job); if (!r || !sent.length) return { rows: [], off: false }; const found = sent.includes('recall'), ids = [...new Set(found ? r.show ?? [] : r.uses ?? [])], wrong = ids.filter((id) => takenBack(c, h, id, found));
  const rows = found ? [] : ids.filter((id) => !drawn.has(id) && !wrong.includes(id)).flatMap((id): Row[] => { const x = c.s.get(id), m = c.s.find(id), go = goTo(c, x); return !x || !go ? [] : [isMemory(m) ? { ...factRow(c, m), name: called(c, m) } : { id, name: isThing(x) ? x.name : x.act === 'said' ? L.quote(x.text ?? '') : nameOf(c.s, x), note: isThing(x) ? kindOf(x) : L.saidOn(spoken(c.f, x.when.day, c.today)), go }]; });
  return { rows, off: wrong.length > 0 && sent.some((j) => j === 'weigh' || j === 'recall') };
}

/** Everything an answer took, by record and by figure. The count under the answer is the length of this. */
export function usedIn(c: Ctx, h: Happening): { card: Row[]; rows: Row[] } {
  const r = replyOf(h), sent = sentOf(h); if (!r || !sent.length) return { card: [], rows: [] };
  const card = sent.some((x) => x.job === 'weigh') ? cardSent(c) : [], on = new Set(card.map((t) => t.id));
  const rows = [...new Set(r.uses ?? [])].filter((id) => !on.has(id)).map((id): Row => {
    const x = c.s.get(id), go = goTo(c, x); if (!x) return { id, name: L.goneSince };                    // it was used then, and has been forgotten since
    return { id, name: isThing(x) ? factText(c, x) : x.act === 'said' ? L.quote(x.text ?? '') : nameOf(c.s, x), note: isThing(x) ? isMemory(x) ? whence(c, x) : kindOf(x) : x.act === 'said' ? L.saidOn(spoken(c.f, x.when.day, c.today)) : dayRow(c, x).time?.from ?? c.f.day(x.when.day, { from: c.today }), ...(go ? { go } : {}) };
  });
  return { card: card.map((t) => factRow(c, t)), rows: [...rows, ...(r.facts ?? []).map((f, i) => ({ id: `figure:${i}`, name: f.text }))] };
}
