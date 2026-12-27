// "Remind me an hour before", from the sentence to its answer (decision 143). Fetched only when a word for "before" is in it.
import type { Deed } from './acts.ts';
import { aheadIn, dosed, onAnswer, takesAhead, withAhead } from './ahead.ts';
import { cap, plainVoice } from './confirm.ts';
import type { Answer, Hands, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { meant, saysMedicine } from './medicine.ts';
import { nothing } from './shared.ts';
import { ask, commit, gate, silent, turn, Untold } from './turn.ts';

/** "Remind me an hour before": the rest is a sentence of its own, and what comes of it gets the reminder. With nothing else said it is about what was said last.
 *  Words that were not understood to the last one are named, and how long before is asked. undefined: it is about a medicine after all, and goes the way of every medicine, whole. */
export async function leading(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  const lead = aheadIn(text, h.me.medicines); if (!lead) return undefined; const { rest, minutes, words } = lead, quiet = plainVoice(v), unread = say('notUnderstood', { words }, quiet), { last } = h.me;
  // "Remind me an hour before the dentist", said right after the dentist: it is that one, and no second.
  const same = !!last && bareName(rest) === bareName(last.name);
  if (!rest || same) {
    if (last && (h.me.medicines?.some((m) => m.id === last.id) || meant(last.name, h.me.medicines).length || saysMedicine(last.name))) return undefined;
    const put = (m: number): Deed[] => [{ do: 'move', what: last!.name, id: last!.id, when: {}, ahead: m }];
    if (!last) return minutes === undefined ? { ...nothing(keep), line: unread } : ask({ need: 'what', said: text, when: true }, v, nothing(keep));
    if (!last.rings) return { ...nothing(keep), line: unread };
    // An hour before a thing that has no hour is nothing. Only whole days are.
    if (minutes === undefined || (last.rings === 'day' && minutes % 1440 !== 0)) return { ...nothing(keep), state: 'asking', question: howLong(unread, put, last.rings === 'hour', h, v, { deeds: put(0) }) };
    const deeds = put(minutes), { change } = await h.commit(deeds); return { ...nothing(keep), state: 'done', line: say('noted', {}, quiet), deeds, change };
  }
  // The name alone of something that stands already: which of its days, nobody here can say, and a second one is not made.
  if (h.me.open.some((o) => bareName(o.name) === bareName(rest))) return { ...nothing(keep), line: unread };
  // Something to do by itself, so long before something else: "Call Asha an hour before the dentist". Its hour is not worked out here, so it is asked for.
  if (lead.own) return rest.length < 3 ? undefined : inOwnWords((await gate()).withoutAsking(text), words, h, v, keep);
  let a: Answer; try { a = await turn(rest, sooner(h, minutes, rest)); } catch (e) { if (e instanceof Dosed) return undefined; if (e instanceof Untold) return inOwnWords(rest, text.replace(/[\s.!]+$/, ''), h, v, keep); throw e; }
  if (dosed(a)) return undefined; a = { ...a, keep };
  if (minutes !== undefined && a.deeds.length > 1) return saying(a, unread);
  if (minutes !== undefined) return a.state === 'kept' || a.question || takesAhead(a.deeds, minutes) ? onAnswer(a, minutes) : a.deeds.length ? saying(a, unread) : a;
  if (a.state !== 'done' || !a.deeds.length) return a.state === 'kept' ? a : saying(a, unread);
  const hour = takesAhead(a.deeds, 60); return hour || takesAhead(a.deeds, 1440) ? { ...a, state: 'asking', line: undefined, question: howLong(unread, (m) => withAhead(a.deeds, m), hour, h, v, { stands: true }) } : saying(a, unread);
}
/** Nobody here can tell when: it stands on the list in the person's own words, what was not understood is named, and the hour is asked for. None is made up. */
async function inOwnWords(what: string, unread: string, h: Hands, v: Voice, keep: string): Promise<Answer> {
  const a = await commit([{ do: 'task', what: cap(what.replace(/[.!]+$/, '')), when: {} }], h, v, keep, []); return saying(await silent(a, a.deeds, 'remind me', { ...h, me: { ...h.me, reminded: undefined } }, v), say('notUnderstood', { words: unread }, plainVoice(v)));
}
/** "Fri", "Sat": a day that was said short and was not read. Nothing is put on today for it. */
const SHORT = /(?<!\p{L})(sun|mon|tue|wed|thu|fri|sat)(?:s|rs?)?(?!\p{L})/iu, missedDay = (said: string, deeds: Deed[], today: string): boolean => { const d = SHORT.exec(said)?.[1].toLowerCase(); return !!d && new Date(`${today}T00:00Z`).getUTCDay() !== ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(d) && deeds.some((x) => x.when.day === today); };
const bareName = (s: string): string => s.toLowerCase().replace(/^(?:the|my|el|la|le|il|der|die|das|den|dem|o|a) /, '').replace(/[\s.,!?]+$/, '');
/** What was not understood is said, in front of a question and behind an answer. */
const saying = (a: Answer, line: string): Answer => (a.question ? { ...a, question: { ...a.question, text: `${line} ${a.question.text}` } } : { ...a, line: [a.line, line].filter(Boolean).join(' ') });
function howLong(unread: string, deeds: (minutes: number) => Deed[], hour: boolean, h: Hands, v: Voice, none: Pick<Option, 'deeds' | 'stands'>): NonNullable<Answer['question']> {
  return { text: `${unread} ${say('howLong', {}, plainVoice(v))}`, options: [...(hour ? [10, 30, 60] : []), 1440].map((m): Option => ({ key: `before${m}`, label: m === 1440 ? say('dayBefore', {}, v) : say('timeBefore', { time: h.f.minutes(m) }, v), deeds: deeds(m), instead: true })).concat({ key: 'none', label: say('noReminder', {}, v), ...none }) };
}
/** A medicine came out of the rest, before anything was filed. */
class Dosed extends Error {}
const sooner = (h: Hands, minutes: number | undefined, said: string): Hands => ({ ...h, me: { ...h.me, whole: true, reminded: minutes ?? 0 }, commit: (deeds, instead) => { if (deeds.some((d) => d.dose !== undefined)) throw new Dosed(); if (missedDay(said, deeds, h.me.today)) throw new Untold(); return h.commit(minutes === undefined ? deeds : withAhead(deeds, minutes), instead); } });
/** The same for a sentence that waited and is read once more. `null` as in again.ts; undefined: there is no reminder in it, or it goes the way of every medicine. */
export async function rereadLed(text: string, before: { change?: string; deeds: Deed[] }, h: Hands, v: Voice, keep: string): Promise<Answer | null | undefined> {
  const lead = aheadIn(text, h.me.medicines); if (!lead?.rest || lead.own) return undefined;
  try {
    const { reread } = await import('./again.ts'), a = await reread(lead.rest, { ...before, deeds: before.deeds.map(({ ahead: _, ...d }) => d) }, sooner(h, lead.minutes, lead.rest)); if (!a) return null; if (dosed(a)) return undefined;
    return { ...(lead.minutes === undefined ? saying(a, say('notUnderstood', { words: lead.words }, plainVoice(v))) : onAnswer(a, lead.minutes)), keep };
  } catch (e) { if (e instanceof Dosed || e instanceof Untold) return undefined; throw e; }
}
