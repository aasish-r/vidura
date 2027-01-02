// The lines of a look ahead: one for each thing that a choice moves, in work, at home, in money and among their own things. Old beside new, and a tap opens it.
// Each part of life fills its own lines: a maker gets the picture as it was worked out and gives its lines back, and the page draws whatever comes. A maker never writes and never guesses: what it does not know it leaves out, or it asks in a line.
import type { Ahead, Id, Rec } from '@vidura/core';
import type { Look } from './ahead.ts';
import type { Says } from './ahead-lines.ts';
import type { Along } from './ask-along.ts';
import { askLines } from './ask-line.ts';
import { happening } from './commands.ts';
import { moneyLines } from './look-money.ts';
import { forWork, workLines } from './look-work.ts';
import type { AheadLine } from './views/day.ts';
import { fixedLines, ownLines } from './look-own.ts';
import type { Ctx } from './views/types.ts';

/** One line, and what becomes of it. What it only shows is `AheadLine`. */
export interface LookLine extends Omit<AheadLine, 'areaName' | 'spoken'> {
  /** What Keep writes for this line, beside the plan itself. It goes into the one change of Keep, so the one Undo takes it back with everything else. Nothing is written before. */
  writes?: Rec[];
  /** Whom Keep asks for it, in which group (ask-along.ts). Nobody hears of it before, and the Undo of the plan takes it back. */
  asks?: Along;
  /** What Keep does besides, as the end of its button: "ask Arjun" makes it "Keep this plan and ask Arjun". */
  andKeep?: string;
  /** What the headline says of it, as the end of "For Jaipur, …". Two of them at most are said, in the order of the lines. */
  says?: string;
  /** Worth a look before it is saved: something gives way. Without any such line, and where nothing moves, the sentence is written down at once. */
  opens?: true;
  /** The records that the line names, so that it goes when one of them is forgotten. */
  of?: Id[];
}
export interface Seen { c: Ctx; l: Look; a: Ahead; say: Says; /** The sentence that opened the view. */ turn: Id }
export type LineMaker = (x: Seen) => LookLine[];
/** In the order of the page: work, home, money, their own things. The name of an area stands at its first line only. */
const MAKERS: LineMaker[] = [workLines, fixedLines, askLines, moneyLines, ownLines];
const ORDER: AheadLine['area'][] = ['work', 'home', 'money', 'you'];
/** What moves, stays fixed or is left out, and no maker has named: nothing is left unsaid because nobody made a line for it. */
function others({ c, a, say }: Seen, named: Set<Id>): LookLine[] {
  const of = (id: Id) => { const h = happening(c, id); return { h, t: c.s.find(h?.thing) }; }, free = (id: Id): boolean => !named.has(id) && !named.has(of(id).h?.thing ?? ''), area = (id: Id): LookLine['area'] => { const { t } = of(id); return forWork(t) ? 'work' : t?.with || t?.tagWords?.includes('Home') ? 'home' : 'you'; }, short = (d: string) => say.day(d, true), once = (x: LookLine, i: number, all: LookLine[]) => all.findIndex((y) => y.name === x.name && y.to === x.to) === i;
  return [
    ...a.moved.filter((m) => free(m.id)).map((m): LookLine => ({ id: `moved:${m.id}`, area: area(m.id), name: m.name, from: short(m.from.day), to: m.to ? short(m.to.day) : say('out').toLowerCase(), of: [m.id] })),
    ...a.clash.filter((x) => free(x.id)).map((x): LookLine => ({ id: `fixed:${x.id}`, area: area(x.id), name: x.name, stays: say('stays').toLowerCase(), to: short(of(x.id).h?.when.day ?? c.today), of: [x.id] })),
    ...a.dropped.filter((x) => free(x.id)).map((x): LookLine => ({ id: `out:${x.id}`, area: area(x.id), name: x.name, from: short(x.day), to: say('out').toLowerCase(), of: [x.id] })),
  ].filter(once);
}
export const linesOf = (x: Seen, makers = MAKERS): LookLine[] => ((all) => [...all, ...(x.a ? others(x, new Set(all.flatMap((l) => l.of ?? []))) : [])])(makers.flatMap((m) => m(x))).sort((a, b) => ORDER.indexOf(a.area) - ORDER.indexOf(b.area));
/** As the page gets it: with the name of its area, and as one sentence for whoever hears it. */
export function asLine({ writes: _w, andKeep: _a, asks: _k, of: _o, opens: _p, says: _s, ...x }: LookLine, say: Says): AheadLine {
  const areaName = say(x.area === 'home' ? 'atHome' : x.area), is = x.stays ? `${x.stays} ${x.to ?? ''}` : x.from && x.to ? `from ${x.from} to ${x.to}` : x.to ?? '';
  return { ...x, areaName, spoken: `${areaName}: ${[x.name, is].filter(Boolean).join(', ')}.` };
}
/** What was picked in a line. The button of it sends `line:<id of the line>=<key of the way>`, and the same once more takes it off (`tapped` in ahead.ts). It stands on the sentence, and nothing is saved by it. */
export const picked = (l: Look, line: string): string | undefined => l.picks?.[line];
export const pickKey = (line: string, way: string): string => `line:${line}=${way}`;
