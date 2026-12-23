// What Vidura knows, in a line each: how it reads, where it came from, and what an answer took of it. Apart from the page You (you.ts), because an answer and a note need these on any day.
import { type Happening, isThing, type Thing, goesBy, livedOn } from '@vidura/core';
import type { Row } from '../api.ts';
import { spoken } from '../format.ts';
import { L } from '../lines.ts';
import { replyOf } from '../reply.ts';
import type { Ctx } from '../views/types.ts';
import { sentOf } from '../went.ts';
import { dayRow, goTo, nameOf, outsider } from './rows.ts';

export const ON_CARD = 20;
export const facts = (c: Ctx): Thing[] => c.s.things('known').filter((t) => !t.sealed && !t.with);
export const live = (t: Thing) => t.state !== 'dropped';
/** How a known line reads. The form of address is stored as the word itself. */
export const factText = (c: Ctx, t: Thing): string => goesBy(t.id, 'address') ? (t.text ? L.iCallYou(t.text) : L.noAddress) : t.name;
/** Those of them that leave with an answer. How to address her is put in here, on the device, and is never sent. */
export const cardSent = (c: Ctx): Thing[] => cardLines(c).filter((t) => !goesBy(t.id, 'address'));
export const cardLines = (c: Ctx): Thing[] => facts(c).filter((t) => live(t) && (t.always || goesBy(t.id, 'address'))).sort((a, b) => (goesBy(a.id, 'address') ? -1 : goesBy(b.id, 'address') ? 1 : (a.made ?? '') + a.id < (b.made ?? '') + b.id ? -1 : 1));
/** Where a line came from, in a few words. */
export function whence(c: Ctx, t: Thing): string {
  const day = t.made && spoken(c.f, livedOn(c.w, t.made), c.today), src = t.from?.[0], of = src && c.s.get(src.id); if (t.via === 'worked') return L.workedOut;
  return of && isThing(of) && of.role === 'note' ? outsider(c, of) ? L.fromShared(of.name) : L.fromNote(of.name) : day ? L.saidOn(day) : L.youToldMe;
}
export const factRow = (c: Ctx, t: Thing): Row => ({ id: t.id, name: factText(c, t), note: whence(c, t), go: { to: 'fact', id: t.id } });

/** Everything an answer took, by record and by figure. The count under the answer is the length of this. */
export function usedIn(c: Ctx, h: Happening): { card: Row[]; rows: Row[] } {
  const r = replyOf(h), sent = sentOf(h); if (!r || !sent.length) return { card: [], rows: [] };
  const card = sent.some((x) => x.job === 'weigh') ? cardSent(c) : [], on = new Set(card.map((t) => t.id));
  const rows = [...new Set(r.uses ?? [])].filter((id) => !on.has(id)).map((id): Row => {
    const x = c.s.get(id), go = goTo(c, x); if (!x) return { id, name: L.goneSince };                    // it was used then, and has been forgotten since
    return { id, name: isThing(x) ? factText(c, x) : x.act === 'said' ? L.quote(x.text ?? '') : nameOf(c.s, x), note: isThing(x) ? x.role === 'known' ? whence(c, x) : L.kinds[x.role] ?? x.role : x.act === 'said' ? L.saidOn(spoken(c.f, x.when.day, c.today)) : dayRow(c, x).time?.from ?? c.f.day(x.when.day, { from: c.today }), ...(go ? { go } : {}) };
  });
  return { card: card.map((t) => factRow(c, t)), rows: [...rows, ...(r.facts ?? []).map((f, i) => ({ id: `figure:${i}`, name: f.text }))] };
}
