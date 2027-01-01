// What is said on the page of a look ahead about the look itself: how long the thing takes, longer days for some time, a yes or a no to the plan. It goes by the form of the acts alone, and the page does it as if it had been tapped.
// Fetched when somebody says something there. Whatever is not clearly about this plan is nothing here, and goes the way of any other sentence.
import type { Answer, SaidOnLook } from '@vidura/assistant';
import { ASSUMED } from '@vidura/core';
import type { Look } from './ahead.ts';
import { holdsToday } from './hours-record.ts';
import type { Ctx } from './views/types.ts';

const mins = (c: string): number => +c.slice(0, 2) * 60 + +c.slice(3, 5);
export function onPlan(c: Ctx, look: Look, all: SaidOnLook[], answers: boolean): Answer['onPlan'] {
  const [on] = look.wants; if (!on) return undefined; const it = (a: SaidOnLook): boolean => a.do === 'choice' && a.kind === 'go' && !a.day && !a.time && a.sum === undefined && !!a.long && (!a.until || a.until === on.due) && !!a.what?.toLowerCase().trim().endsWith(on.name.toLowerCase());
  // The thing itself, given once more as it stands on the page, says nothing new.
  const acts = all.length > 1 ? all.filter((a) => !(it(a) && a.long === on.minutes)) : all, [a] = acts; if (acts.length !== 1) return undefined; const n = a.long;
  // "It takes 20 hours" comes as a correction, or as the same thing with another length.
  if (n && (it(a) || (a.do === 'correct' && !look.told?.length && (!a.id || (!!look.task && !!a.ids?.includes(on.id)))))) return { takes: n };
  // More hours for some days, in the half hours of the page's own button: said as so many more, or as hours of work that have an end. The usual hours stay what they are.
  const until = a.until ?? (a.do === 'plan_day' ? a.day : undefined), more = a.do === 'plan_week' || a.do === 'plan_day' ? n : a.do === 'work_hours' ? longer(a, worksOf(c)) : 0;
  if (until && until >= c.today && more >= 30 && more <= 1440 && more % 30 === 0) return { more, until };
  // A yes or a no to this plan and to nothing else, in the word that the instructions give for it. One that names another thing, a day or a sum is about that.
  if (a.do === 'choice' && answers && (!a.what || a.what.trim().toLowerCase() === 'this plan') && !a.id && !a.who && !a.day && !a.until && !a.time && a.n === undefined && a.sum === undefined) return a.kind === 'go' ? 'keep' : a.kind === 'skip' ? 'leave' : undefined;
  return undefined;
}
/** By how much these hours are longer than the usual ones, when it is the same on each of their days. */
function longer(a: SaidOnLook, works: { on: number[]; minutes: number }[]): number {
  if (!a.time || !a.end) return 0; const all = ((mins(a.end) - mins(a.time)) + 1440) % 1440, usual = (d: number): number => works.filter((w) => w.on.includes(d)).reduce((n, w) => n + w.minutes, 0), by = new Set((a.on?.length ? a.on : works.flatMap((w) => w.on)).map((d) => (usual(d) ? all - usual(d) : 0))); return by.size === 1 ? Math.max(0, ...by) : 0;
}
/** On which days, and how long. Until somebody has said it, the hours that a look ahead takes. */
const worksOf = (c: Ctx): { on: number[]; minutes: number }[] => { const all = holdsToday(c).map((t) => ({ on: t.rule?.on ?? [], minutes: t.rule?.minutes ?? 0 })); return all.length ? all : [{ on: ASSUMED.on, minutes: ASSUMED.minutes }]; };
