// Which line gets a step, and how a step is called. Only looked at here; taking one on is in coaching.ts.
import { chooseLine, dayNo, type Id, type Idea, livedOn, STEP, type Thing } from '@vidura/core';
import { inSentence } from './answers/rows.ts';
import { S } from './step-lines.ts';
import type { Ctx } from './views/types.ts';

/** "Not now" is kept as a question that was answered, so it holds on every device. For four weeks no line at all gets an offer. */
export const STEPS = 'step', offerId = (line: Id): Id => `step:${line}`;
const resting = (c: Ctx): boolean => c.s.things('question').some((q) => q.question?.kind === STEPS && !!q.closed && dayNo(c.today) - dayNo(livedOn(c.w, q.closed)) < STEP.rest);
/** The one line that a step is offered for, if there is one. */
export function offered(c: Ctx): { id: Id; name: string } | undefined { const t = resting(c) ? undefined : chooseLine(c.s, c.today); return t && { id: t.id, name: t.name }; }

/** A step as it is called, and the reason for it. */
export const named = (c: Ctx, t: Thing, x: Idea): { name: string; why: string; minutes?: number } => {
  const line = inSentence(t.name), at = (h: string) => c.f.clock(`${c.today}T${h}`);
  return x.is === 'begin' ? { name: S.begin(line, at(x.at)), why: S.beginWhy(x.days, at(x.good), at(x.other)) } : x.is === 'least' ? { name: S.least(c.f.minutes(x.minutes), line), why: S.leastWhy(c.f.minutes(x.quarter)), minutes: x.minutes } : { name: S.without(x.name, line), why: S.withoutWhy(x.name, c.f.minutes(x.minutes)) };
};
/** Half of it, for one that has minutes. Another one is made smaller in their own words. */
export const halfOf = (step: Thing): number | undefined => (step.minutes && step.minutes >= 10 ? Math.max(5, Math.round(step.minutes / 10) * 5) : undefined);
