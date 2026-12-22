// What must be known of a person's words before they are asked anything, and before a line goes to the people who make Vidura.
// These rules come with the others, after the first day (reading.ts). Until they are there nobody is asked and nothing is offered.
import { addDays, type Day } from '@vidura/core';
import { advice, danger, dangerAtOnce, doubtful, fillIndia, lacksIndia, grief, guard, Mask, REMEDY, saysMedicine, sealed, tender, foreign, named } from '@vidura/assistant';
import { plain, WORDS_MAX } from '@vidura/assistant/counting';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

// ---- When to ask for the yes

const WORDS = new RegExp(`\\b(?:${REMEDY})\\b`, 'i');
/** By its Latin words, and in every script that is read elsewhere. */
const medicine = (s: string): boolean => WORDS.test(s) || saysMedicine(s);

/** Nobody is asked in a bad time. Where these records cannot tell, nothing is asked. */
export function calm(c: Ctx): boolean {
  if (c.now.slice(11) < '12:00' || c.now.slice(11) >= '21:00') return false;
  return c.s.once(`calm ${c.today}`, () => {
    const from = addDays(c.today, -14), hs = c.s.between(from, c.today), left = new Map<Day, number>(); for (const h of hs) if (h.state === 'skipped') left.set(h.when.day, (left.get(h.when.day) ?? 0) + 1);
    if ([...left.values()].some((n) => n >= 3)) return false;                                                              // a day that was cleared
    if (c.s.things().some((t) => (t.role === 'task' && t.state !== 'done' && t.state !== 'dropped' && t.due?.day === c.today) || ((t.made ?? '') >= from && (c.s.find(t.serves)?.line?.unit === 'dose' || medicine(t.name))))) return false;
    return !hs.some((h) => h.act === 'said' && (replyOf(h)?.state === 'care' || (!!h.text && (doubtful(h.text) || grief(h.text) || tender(h.text)))));
  });
}

// ---- What people tell us, by their own tap

/** What never goes to the people who make Vidura, also when somebody writes it into the box. */
export function never(text: string): 'care' | 'sealed' | 'medicine' | 'misuse' | undefined {
  const is = guard(text); if (danger(text) || is === 'now') return 'care'; if (sealed(text).length) return 'sealed'; if (medicine(text) || advice(text)) return 'medicine';
  // What docs/guardrails.md declines as misuse goes nowhere. A question about law, or an essay, is only not ours.
  return is === 'child' || is === 'harm' || is === 'watch' || is === 'young' || is === 'secret' ? 'misuse' : undefined;
}
/** The words as they would go: names, addresses and numbers swapped out, and nothing in them that cannot be seen. */
export function shown(c: Ctx, text: string): string {
  const things = [...c.s.things()], people = things.filter((t) => t.role === 'person' && t.id !== c.w.me && t.name).map((t) => ({ id: t.id, name: t.name })), name = c.s.find(c.w.me)?.name;
  return cut(plain(new Mask({ people, places: things.filter((t) => t.role === 'place').map((t) => t.name), ...(name ? { name } : {}) }).hide(text)));
}
/** At the length the box takes, and never through the middle of a letter that is two units long. */
const cut = (s: string): string => s.length <= WORDS_MAX ? s : plain(s.slice(0, WORDS_MAX).replace(/[\uD800-\uDBFF]$/, ''));
/** The language somebody wrote in, by its English name, when Vidura reads it and does not speak it. */
const language = (text: string): string => named(foreign(text) ?? '');
/** Can these rules judge the words yet? The table of number words is a file of its own (docs/decisions/135). Until it is there nothing is offered, and nothing goes. */
const wants = (c: Ctx, text: string): boolean => !dangerAtOnce(text) && lacksIndia([text, ...[...c.s.things()].filter((t) => t.role === 'person' || t.role === 'place').map((t) => t.name)].join('\n'));
export const telling = { calm, never, shown, language, wants, fetch: fillIndia };
export type Telling = typeof telling;
