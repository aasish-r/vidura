// What somebody is on now, for the day, the sentence and the phone (#191). Small, because every day asks: only a day with a focus that nobody ended looks any further.
import { addDays, type Id, isDose, openFocus, type Running, span, wallAt } from '@vidura/core';
import { inSentence } from '@vidura/assistant/phrase';
import type { Text } from './api.ts';
import { upper, weekday } from './format.ts';
import type { Ctx } from './views/types.ts';

/** Older ones that nobody answered are asked about no more. They count nothing, as before. */
const BACK = 14;
export const focusesOf = (c: Ctx): Running[] => (c.s.between(addDays(c.today, -BACK), addDays(c.today, 1)).some((h) => h.focus && h.state === 'planned') ? openFocus(c.s, c.w.now, c.w.zone).filter((r) => r.h.when.day >= addDays(c.today, -BACK)) : []);
/** The one that runs, and else the newest one that is to be asked about. */
export const focusHere = (c: Ctx): Running | undefined => { const all = focusesOf(c); return all.findLast((r) => r.is === 'runs') ?? all.findLast((r) => r.is === 'asks'); };
export const NO_NAME = 'Focus';
export const focusName = (r: Running): string => (r.h.text && r.h.text !== NO_NAME ? r.h.text : '');
/** "15 minutes more". */
export const MORE = 15;
/** When did they stop, most likely? Where something else began meanwhile, then. Else when the three hours were over. It is only offered, and never counted without a tap. */
export function aroundWhen(c: Ctx, r: Running): number {
  const day = r.h.when.day, next = c.s.between(day, addDays(day, 1)).filter((h) => h.act === 'do' && h.id !== r.h.id && h.id !== r.h.focus?.block && h.state !== 'skipped' && !h.focus && !isDose(c.s, h) && !!h.when.start).map((h) => span(h.when, c.w.zone)![0]).filter((t) => t >= r.from + MORE && t < r.last).sort((a, b) => a - b)[0]; return next ?? r.last;
}
export interface FocusCard { id: Id; label: Text; name: Text; text: Text; /** How much of it is over. Only where an end was said. */ share?: number; done?: Text; more?: Text; /** Nobody ended it, and it ran for three hours. */ asks?: { text: Text; still: Text; stopped: Text; note: Text } }
export function focusCard(c: Ctx): { card: FocusCard; line: Text } | undefined {
  const r = focusHere(c); if (!r) return undefined; const at = (n: number) => c.f.clock(wallAt(n, c.w.zone)), name = focusName(r), on = name && (r.h.focus?.art ? `${r.h.focus.art} ${name}` : inSentence(name)), id = r.h.id, day = r.h.when.day === c.today ? '' : `${weekday(r.h.when.day)}, `;
  if (r.is === 'asks') { const t = at(aroundWhen(c, r)); return { line: F.open(on, `${day}${at(r.from)}`), card: { id, label: F.label, name: name ? upper(name) : F.none, text: F.since(`${day}${at(r.from)}`), asks: { text: F.asks(t), still: F.still, stopped: F.stopped(t), note: F.orSay } } }; }
  const left = r.until === undefined ? undefined : r.until - c.w.now; return { line: F.on(on, r.until === undefined ? undefined : at(r.until), at(r.from)), card: { id, label: F.label, name: name ? upper(name) : F.none, text: left === undefined ? F.since(at(r.from)) : `${F.since(at(r.from))} ${F.left(c.f.count(left, 'minute', 'minutes'))}`, ...(r.until === undefined ? {} : { share: Math.max(0, Math.min(1, (c.w.now - r.from) / (r.until - r.from))), more: F.more }), done: F.done } };
}
export const F = {
  label: 'Focus', none: 'No name yet', done: 'I am done', more: '15 minutes more', still: 'Still on it', stopped: (t: string) => `Stopped around ${t}`, asks: (t: string) => `Still on it, or did you stop around ${t}?`, orSay: 'Or say when: “Stopped at 1”.',
  since: (t: string) => `Since ${t}.`, left: (n: string) => `${n} to go.`, on: (x: string, until: string | undefined, from: string) => `You are ${x ? `on ${x}` : 'in focus'} ${until ? `until ${until}` : `since ${from}`}.`, open: (x: string, from: string) => `You began ${x || 'a focus'} at ${from}, and I do not know when it ended.`,
};
