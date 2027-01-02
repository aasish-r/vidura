// The lines of a look ahead: one for each thing that a choice moves, in work, at home, in money and among their own things. Old beside new, and a tap opens it.
// Each part of life fills its own lines: a maker gets the picture as it was worked out and gives its lines back, and the page draws whatever comes. A maker never writes and never guesses: what it does not know it leaves out, or it asks in a line.
import type { Ahead, Id, Rec } from '@vidura/core';
import type { Look } from './ahead.ts';
import type { Says } from './ahead-lines.ts';
import type { Along } from './ask-along.ts';
import { askLines } from './ask-line.ts';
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
  /** The records that the line names, so that it goes when one of them is forgotten. */
  of?: Id[];
}
export interface Seen { c: Ctx; l: Look; a: Ahead; say: Says; /** The sentence that opened the view. */ turn: Id }
export type LineMaker = (x: Seen) => LookLine[];
/** In the order of the page: work, home, money, their own things. The name of an area stands at its first line only. */
const MAKERS: LineMaker[] = [askLines, ownLines, fixedLines];
const ORDER: AheadLine['area'][] = ['work', 'home', 'money', 'you'];
export const linesOf = (x: Seen, makers = MAKERS): LookLine[] => makers.flatMap((m) => m(x)).sort((a, b) => ORDER.indexOf(a.area) - ORDER.indexOf(b.area));
/** As the page gets it: with the name of its area, and as one sentence for whoever hears it. */
export function asLine({ writes: _w, andKeep: _a, asks: _k, of: _o, ...x }: LookLine, say: Says): AheadLine {
  const areaName = say(x.area === 'home' ? 'atHome' : x.area), is = x.stays ? `${x.stays} ${x.to ?? ''}` : x.from && x.to ? `from ${x.from} to ${x.to}` : x.to ?? '';
  return { ...x, areaName, spoken: `${areaName}: ${[x.name, is].filter(Boolean).join(', ')}.` };
}
/** What was picked in a line. The button of it sends `line:<id of the line>=<key of the way>`, and the same once more takes it off (`tapped` in ahead.ts). It stands on the sentence, and nothing is saved by it. */
export const picked = (l: Look, line: string): string | undefined => l.picks?.[line];
export const pickKey = (line: string, way: string): string => `line:${line}=${way}`;
