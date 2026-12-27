// What a question is answered with: a choice that is weighed, or what the records say. It was a part of turn.ts, and uses what stands there.
// A file of its own, fetched when somebody asks. When it does not come nothing is answered, and that is said: danger was looked for before, and waits for no file.
import type { Day } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed, Query } from './acts.ts';
import { confirm, plainVoice } from './confirm.ts';
import type { Answer, Hands, Looked } from './hands.ts';
import { onlyEnglish, say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { usual } from './said-open.ts';
import { sumAsked } from './for-plan.ts';
import type { Send } from './speak.ts';
import { grief, tender } from './tender.ts';
import { care, forWords, fresh, neverLine, speak } from './shared.ts';
import { ask, doseRules } from './turn.ts';
import { firstNames, owned } from './whose.ts';

/** English, Hindi, and the five in the order of CLAIMED. They stand here and not with the others, because only this answer needs them. No native speaker has read them. */
const YET = {
  cannotWeighYet: ['I cannot weigh this yet: it has a last day and no hour of its own.', 'Ise abhi tolna mushkil hai: iska aakhri din hai, par apna koi samay nahi.', 'Todavía no puedo sopesar esto: tiene un último día y ninguna hora propia.', 'Ainda não consigo pesar isto: tem um último dia e nenhuma hora própria.', "Je ne peux pas encore peser cela : il y a un dernier jour, mais pas d'heure.", 'Das kann ich noch nicht abwägen: Es hat einen letzten Tag und keine eigene Uhrzeit.', 'Non posso ancora soppesarlo: ha un ultimo giorno e nessun orario.'],
  shallAdd: ['Shall I add it? {thing}', 'Jod dun? {thing}', '¿Lo añado? {thing}', 'Quer que eu acrescente? {thing}', "Je l'ajoute ? {thing}", 'Soll ich es eintragen? {thing}', 'Lo aggiungo? {thing}'],
  dueToo: ['Due by then as well: {things}.', 'Tab tak yeh bhi hai: {things}.', 'Para entonces también: {things}.', 'Até lá também: {things}.', "D'ici là aussi : {things}.", 'Bis dahin auch: {things}.', 'Entro allora anche: {things}.'],
};
const yet = (k: keyof typeof YET, v: Voice, slots: Record<string, string> = {}): string => YET[k][v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, x: string) => slots[x] ?? '');
/** It has a last day and no hour of its own. Where it would go nobody here can work out yet, so that is said, with what is known, and what was said of it is kept (#143). */
async function notYet(q: Query, h: Hands, a: Answer, v: Voice, first: string): Promise<Answer> {
  const { said: _, do: __, last: ___, mine: ____, took: _____, ...it } = q, deed: Deed = { ...it, do: 'task' }, due = await h.due?.(q.when.untilDay!) ?? [], day = (d: Day) => h.f.day(d, { from: h.me.today });
  return { ...a, state: 'asking', question: { text: [first, yet('cannotWeighYet', v), due.length ? yet('dueToo', v, { things: due.slice(0, 3).map((x) => `${x.name}, ${day(x.day)}`).join('; ') }) : '', yet('shallAdd', v, { thing: confirm([deed], h, v) })].filter(Boolean).join(' '), options: [{ key: 'add', label: say('addIt', {}, v), deeds: [deed] }, { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
export async function answerIt(q: Query[], said: string, h: Hands, mask: Mask, v: Voice, a: Answer, heard: boolean, refusal?: string): Promise<Answer> {
  const choice = q.find((x) => x.do === 'choice'), quiet = plainVoice(v), send: Send = heard ? async () => ({ ok: false, why: 'offline' }) : forWords(h, a.sent);
  /** Why there is no worded answer, said once, when it is not simply slow. */
  const reason = (why: string | undefined): string | undefined => (why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : why === 'resting' ? say('restingWords', {}, quiet) : undefined);
  if (choice) {
    // Giving or eating is not weighed while a warning stands: the warning is the answer.
    const never = refusal ? undefined : h.never?.(choice); 
    // Something that takes hours is laid into their days, and nothing is saved by looking (#143). No model is asked and nothing is advised, so the switch below does not close it. A warning or a price goes before it.
    if (h.ahead && !refusal && !never?.warn.length && !tender(said) && !grief(said)) { const x = (await import('./work-said.ts')).looksAhead(choice, true, said); if (x && await h.ahead([x], true)) return { ...a, state: 'done', opens: 'ahead' }; }
    if (never && !never.beside && (never.warn.length || never.lifted.length || never.likely)) return { ...a, state: 'done', show: never.ids ?? [], line: neverLine(never, quiet) };
    const w = await h.futures(choice);
    // "Nothing you have told me bears on this" is untrue where something stands on record that may be a warning in words nobody here knows.
    if (never && !w?.among && !w?.facts.length) return { ...a, state: 'done', show: never.ids ?? [], line: neverLine(never, quiet) };
    // It stands on record and has no word of what was asked. It is told first, and the choice is weighed all the same.
    const first = never?.beside === 'said' ? neverLine(never, { ...quiet, reads: undefined, other: v.other } as Voice) : '';
    // The switch of an invite (#84 f): no model, no two ways, and no question that leads to them.
    if (h.me.unweighed && !refusal) {
      const words = w?.facts?.length ? await speak().catch(() => undefined) : undefined;
      return { ...a, state: 'done', line: [first, w && words ? words.known(w, h, v) : say('notWeighed', {}, quiet)].filter(Boolean).join(' ') };
    }
    if (w?.among) return { ...a, state: 'asking', question: { text: [first, say('whichGives', {}, quiet)].filter(Boolean).join(' '), options: w.among.map((t, i) => ({ key: `o${i + 1}`, label: t.name, gives: { id: t.id, choice, ...(refusal ? { line: refusal } : {}) } })) } };
    h.step({ state: 'choosing' });
    // What an investment would cost is shown, and nobody words it as a choice of ours: the line says that Vidura picks none.
    if (refusal && !w) return { ...a, state: 'done', line: refusal };
    const words = await speak();
    const o = await words.choose(said, w ?? { facts: [], ways: [] }, h, mask, refusal ? async () => ({ ok: false, why: 'offline' }) : send, v, w ? {} : { sortOnly: true }); if (!w && !o.careful) return choice.last ? notYet(choice, h, a, quiet, first) : { ...a, state: 'done', line: say('nothingToWeigh', {}, quiet) };
    if (o.what && !refusal) return ask({ need: 'what', said }, v, a);
    const line = [first, refusal ?? reason(o.why) ?? o.line, onlyEnglish(o.voice ?? v, o.tongue, refusal ?? reason(o.why) ?? o.line)].filter(Boolean).join(' ');
    if (o.bare || !w) return { ...a, state: 'done', line };
    return { ...a, state: 'choosing', line, order: { lead: o.lead, yes: o.yes, no: o.no, ...(o.quote && w?.earlier ? { quote: w.earlier.id } : {}) }, uses: w?.earlier && o.why === undefined ? [w.earlier.id] : [] };
  }
  /** A thing of a word or three can be named in a sentence of ours. A whole question pasted into one is broken. */
  const nothingOf = (x: string) => (x.trim().split(/\s+/).length < 4 && x.trim() !== said.trim() ? say('foundNothing', { words: x.trim() }, quiet) : say('notTold', {}, quiet));
  const seen: Looked = { found: [], sums: [], missing: [] }, words = q[0].what || said, any = () => seen.found.length || seen.sums.length;
  const meds = h.me.medicines ?? [], rules = meds.length || saysMedicine(said) || namesOne(said) ? await doseRules() : undefined; if (meds.length && !rules) return { ...a, state: 'kept', line: say('failed', {}, quiet), again: true };
  const tells = !!rules?.asksTook(said) && (rules.askedOf(owned(said, firstNames(h.me)), meds).length > 0 || q.some((x) => saysMedicine(`${x.what} ${usual(said, meds)}`))), dosing = tells ? rules!.daysAsked(usual(said, meds), h.me.today, h.me.now) : undefined, w = q[0].when;
  const mine = tells ? [] : namedIn(owned(said, firstNames(h.me)), meds).map((m) => m.name), look = async (x: Query) => { const l = await h.look(mine.length ? { ...x, mine } : x); seen.found.push(...l.found); seen.sums.push(...l.sums); seen.missing.push(...l.missing); if (l.plan) seen.plan ??= l.plan; if (l.noSuch) seen.noSuch = true; if (l.apart) seen.apart ??= l.apart; if (l.never) seen.never ??= l.never; if (l.must) seen.must ??= l.must; };
  // Whether a tablet was taken is the most dangerous sentence Vidura says, so no model says it, and no yes and no no stands in it: only what is on record, with its name, its day and its hour (decision 151).
  if (dosing) {
    const last = !h.me.doseDay && rules!.asksWhen(said, dosing), days = h.me.doseDay ? [h.me.doseDay] : dosing.days.length ? dosing.days : [w.day ?? h.me.today];
    const week = h.me.doseDay || last ? undefined : rules!.weekAsked(usual(said, meds), h.me.today); if (week) { const l = await h.look({ ...q[0], took: { days: week } }); if (l.dose) return { ...a, state: 'done', line: rules!.doseAnswer(l.dose, said, { ...dosing, days: week, odd: undefined, week: true }, h, v) }; }
    // Which day it is about is in their words. A week, or a day that nobody understood, is asked, and never answered with today (#77 h).
    if (!h.me.doseDay && !last && (dosing.odd || (!dosing.days.length && (w.week || w.month || w.untilDay || (w.day && w.day > h.me.today))))) return { ...a, state: 'asking', question: rules!.whichDay(dosing, h, v) };
    const l = await h.look({ ...q[0], took: { days, ...(last ? { last: true as const } : {}) } }); if (l.dose) return { ...a, state: 'done', line: rules!.doseAnswer(l.dose, said, { ...dosing, days }, h, v) };
  }
  // Money for a plan that is asked for by its name: what was told for it (for-plan.ts).
  const asks = q.length ? sumAsked(q[0], said, h.me) : undefined; if (asks) {
    const of = asks.plan ? [asks.plan] : asks.among ?? [], l = await h.look({ ...q[0], spent: of });
    return { ...a, state: 'done', show: l.found.map((f) => f.id), line: of.map((p) => { const own = l.sums.filter((s) => s.of?.includes(p.id)); return own.length ? say('planSoFar', { plan: p.name, sums: own.map((s) => s.value).join(', ') }, quiet) : say('planNothing', { plan: p.name }, quiet); }).concat(l.sums.length ? say('onlyTold', {}, quiet) : []).join(' ') };
  }
  for (const x of q) await look(x);
  // Whole days are told whole, by code: a model that words them could leave out the dentist (#153).
  if (seen.plan && h.days) { const told = (await import('./asked-days.ts')).daysLine(seen.plan, await h.days(seen.plan), h, v); if (told) return { ...a, state: 'done', ...told }; }
  // What somebody must not have: every line there is, the warnings first. A model could leave one out.
  if (seen.never) return { ...a, state: 'done', show: seen.found.map((f) => f.id), line: neverLine(seen.never, quiet) };
  // Two devices corrected the same fact apart. No model says which one is right, and neither do we.
  if (seen.apart) return { ...a, state: 'done', line: say('twoSay', { a: seen.apart[0], b: seen.apart.slice(1).join('", "') }, quiet), show: seen.found.map((f) => f.id) };
  if (!any() && !seen.missing.length) {
    const r = await send('widen_search', { question: mask.hide(said.replace(/\s+/g, ' ')).slice(0, 400) }), other = r.ok ? (r.out as { words?: unknown })?.words : [];
    const more = Array.isArray(other) ? other.filter((x): x is string => typeof x === 'string' && /^[\p{L}\p{M}'-]{2,30}$/u.test(x)).slice(0, 6) : []; if (more.length) await look({ ...q[0], what: more.join(' ') });
  }
  const { gap } = seen.missing.length ? await speak() : { gap: undefined };
  /** What somebody must not have, word for word and before whatever is said next. */
  const first = (): string => (seen.must?.length ? neverLine({ warn: seen.must, lifted: [], asked: false }, { ...quiet, reads: undefined, other: v.other } as Voice) : '');
  /** "I know of no call with Kiran." Said instead of the nearest thing that shares a word with it, whoever read the question (#153). */
  const none = async () => { if (!seen.noSuch || !h.days || seen.sums.length || !q[0].what) return undefined; const m = await import('./asked-days.ts'), named = { ask: 'when' as const, what: m.askedDays(said, h.me.today, h.me.now)?.what ?? (q[0].who && !q[0].what.includes(q[0].who.name) ? `${q[0].who.name}: ${q[0].what}` : q[0].what), from: h.me.today, to: h.me.today }; return m.notOnRecord(named, await h.days(named), h, v); };
  if (!any()) { const no = await none(); if (no && !first()) return { ...a, state: 'done', ...no }; }
  if (!any()) return { ...a, state: 'done', line: gap ? say('gap', { days: [...new Set(seen.missing.map((m) => gap(m, h.me.today, { lang: v.other ?? v.lang, country: h.me.country }).text || `"${m}"`))].join(', ') }, quiet) : [first(), nothingOf(words), onlyEnglish(v)].filter(Boolean).join(' ') };
  h.step({ state: 'done', show: seen.found.map((f) => f.id) });
  const o = await (await speak()).recall(said, seen, h, mask, send, v), told = o.none && !o.show.length && !seen.sums.length;
  // Nobody worded it, and what was found only shares a word with what was asked for.
  if (o.why && !reason(o.why)) { const no = await none(); if (no) return { ...a, state: 'done', ...no }; }
  const own = reason(o.why) ?? (told ? nothingOf(words) : o.line);
  return { ...a, state: 'done', line: [first(), own, onlyEnglish(v, o.tongue, own)].filter(Boolean).join(' '), show: o.show, uses: a.sent.some((s) => s.job === 'recall') ? seen.found.slice(-30).map((f) => f.id) : [] };
}
