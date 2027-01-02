// A choice that is weighed. A file of its own, fetched when somebody asks. When it does not come nothing is answered, and that is said.
import type { Day } from '@vidura/core';
import type { Deed, Query } from './acts.ts';
import { confirm, plainVoice } from './confirm.ts';
import type { Answer, Hands } from './hands.ts';
import { say, type Voice } from './lines.ts';
import type { Mask } from './mask.ts';
import type { Send } from './speak.ts';
import { grief, tender } from './tender.ts';
import { forWords, fresh, neverLine, speak } from './shared.ts';
import { askBack } from './ask-back.ts';

/** They stand here and not with the others, because only this answer needs them. */
const YET = {
  cannotWeighYet: 'I cannot weigh this yet: it has a last day and no hour of its own.',
  shallAdd: 'Shall I add it? {thing}',
  notThere: 'I do not see that on your days, so leaving it out changes nothing here.',
  whereTo: 'Tell me a day or an hour for it, and I can say what is there.',
  dueToo: 'Due by then as well: {things}.',
};
const yet = (k: keyof typeof YET, v: Voice, slots: Record<string, string> = {}): string => YET[k].replace(/\{(\w+)\}/g, (_, x: string) => slots[x] ?? '');
/** It has a last day and no hour of its own. Where it would go nobody here can work out yet, so that is said, with what is known, and what was said of it is kept (#143). */
async function notYet(q: Query, h: Hands, a: Answer, v: Voice, first: string): Promise<Answer> {
  const { said: _, do: __, last: ___, mine: ____, took: _____, ...it } = q, deed: Deed = { ...it, do: 'task' }, due = await h.due?.(q.when.untilDay!) ?? [], day = (d: Day) => h.f.day(d, { from: h.me.today });
  return { ...a, state: 'asking', question: { text: [first, yet('cannotWeighYet', v), due.length ? yet('dueToo', v, { things: due.slice(0, 3).map((x) => `${x.name}, ${day(x.day)}`).join('; ') }) : '', yet('shallAdd', v, { thing: confirm([deed], h, v) })].filter(Boolean).join(' '), options: [{ key: 'add', label: say('addIt', {}, v), deeds: [deed] }, { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
export async function answerIt({ weight, heart, rule, ...choice }: Query, said: string, h: Hands, mask: Mask, v: Voice, a: Answer, heard: boolean, refusal?: string, hard?: boolean): Promise<Answer> {
  const quiet = plainVoice(v), send: Send = heard ? async () => ({ ok: false, why: 'offline' }) : forWords(h, a.sent);
  /** Why there is no worded answer, said once, when it is not simply slow. */
  const reason = (why: string | undefined): string | undefined => (why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : why === 'resting' ? say('restingWords', {}, quiet) : undefined);
  // Giving or eating is not weighed while a warning stands: the warning is the answer.
  const all = refusal ? undefined : h.never?.(choice), never = all && !all.warn.length && !all.lifted.length && !all.asked && !all.likely && !all.unsure && !choice.eats ? undefined : all;
  // Something that takes hours is laid into their days, and nothing is saved by looking (#143). No model is asked and nothing is advised, so the switch below does not close it. A warning or a price goes before it.
  if (h.ahead && !refusal && !never?.warn.length && !tender(said) && !grief(said)) { const x = (await import('./work-said.ts')).looksAhead(choice, true, said); if (x && await h.ahead([x], true)) return { ...a, state: 'done', opens: 'ahead' };
    // It stands on their list with a last day only: it is laid into their days too, and how long it takes is asked there.
    if (choice.of && choice.way === 'go' && !choice.money && !choice.when.day && !choice.when.at && await h.ahead([{ name: choice.what, listed: choice.of, ...(choice.work?.n ? { minutes: choice.work.n } : {}) }], true)) return { ...a, state: 'done', opens: 'ahead' }; }
  if (never && !never.beside && (never.warn.length || never.lifted.length || never.likely)) return { ...a, state: 'done', show: never.ids ?? [], line: neverLine(never, quiet) };
  const w = await h.futures(choice);
  // "Nothing you have told me bears on this" is untrue where something stands on record that may be a warning in words nobody here knows.
  if (never && !w?.among && !w?.own && !w?.facts.length) return { ...a, state: 'done', show: never.ids ?? [], line: neverLine(never, quiet) };
  // It stands on record and has no word of what was asked. It is told first, and the choice is weighed all the same.
  const first = never?.beside === 'said' ? neverLine(never, quiet) : '';
  // The switch of an invite (#84 f): no model, no two ways, and no question that leads to them.
  if (h.me.unweighed && !refusal) {
    const words = w?.facts?.length ? await speak().catch(() => undefined) : undefined;
    return { ...a, state: 'done', line: [first, w && words ? words.known(w, h, v) : say('notWeighed', {}, quiet)].filter(Boolean).join(' ') };
  }
  if (w?.among) return { ...a, state: 'asking', question: { text: [first, say('whichGives', {}, quiet)].filter(Boolean).join(' '), options: w.among.map((t, i) => ({ key: `o${i + 1}`, label: t.name, gives: { id: t.id, choice: { ...choice, ...(weight ? { weight } : {}) }, ...(refusal ? { line: refusal } : {}) } })) } };
  h.step({ state: 'choosing' });
  // What an investment would cost is shown, and nobody words it as a choice of ours: the line says that Vidura picks none.
  if (refusal && !w) return { ...a, state: 'done', line: refusal };
  // No day, no price, and yet something they told that is about this: then it is weighed, and "nothing you have told me bears on this" is said only when that is so.
  const words = await speak();
  const ask: Send = refusal ? async () => ({ ok: false, why: 'offline' }) : send, it = { ...(w ?? { facts: [], ways: [] }), ...(hard === undefined ? {} : { hard }) }, o = await words.choose(said, it, h, mask, ask, v, { weight, heart, ...(choice.last ? {} : { rule }) }); if (!w && !o.careful && !o.used?.length) return choice.last ? notYet(choice, h, a, quiet, first) : { ...a, state: 'done', line: choice.way === 'skip' ? yet('notThere', quiet) : choice.way === 'move' && !choice.when.day && !choice.when.at ? yet('whereTo', quiet) : say('nothingToWeigh', {}, quiet) };
  if (o.what && !refusal) return { ...a, state: 'asking', question: { text: say(askBack(said), {}, quiet), options: [], pending: { need: 'what', said } } };
  const line = [first, refusal ?? reason(o.why) ?? o.line].filter(Boolean).join(' ');
  if (o.bare || !w) return { ...a, state: 'done', line, uses: [...new Set([...a.uses, ...o.used ?? []])] };
  return { ...a, state: 'choosing', line, order: { lead: o.lead, yes: o.yes, no: o.no, ...(o.quote && w?.earlier ? { quote: w.earlier.id } : {}) }, uses: [...new Set([...a.uses, ...(w?.earlier && o.why === undefined ? [w.earlier.id] : []), ...o.used ?? []])] };
}
