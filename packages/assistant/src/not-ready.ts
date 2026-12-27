// Medicines are not open for this person (packages/engine/src/opens.ts has the one switch, and `Me.noMedicines` is its word here).
// A file of its own with its own words, fetched only when a medicine may be in a sentence of somebody for whom they are not open. If it does not come, `turn.ts` files nothing with a medicine in it, and the engine's last door writes none.
// Whoever names a tablet is told so in one calm line, and to keep the alarm they have. Their words are kept as a note. Nothing rings and nothing is marked.
// Danger is looked for before any of this (turn.ts), and what is not about taking a medicine goes its usual way: something to buy, what it cost, an allergy.
import type { Deed } from './acts.ts';
import { tabletIs } from './device.ts';
import type { Answer, Asks, Hands, Me, Option } from './hands.ts';
import { ERRAND, namedIn, namesOne, NOT_TO_TAKE, norm, saysMedicine, SHOP } from './medicine.ts';
import { claimed, CLAIMED } from './abroad.ts';
import { plainVoice } from './confirm.ts';
import { guard } from './guard.ts';
import { type Voice, voiceFor } from './lines.ts';

/** What somebody must not have is kept as what is known of them, whoever may take which tablet. In the languages Vidura answers in. */
const MUST_NOT = /(?<!\p{L})(?:al+[ei]rg\p{L}*|intoleran\p{L}*|(?:bad|severe|terrible) reaction|reacts? (?:badly )?to|must not|must never|mustn't|(?:can ?not|can't|should never) have|(?:nearly|almost) (?:killed|died)|poison\p{L}*)|एलर्जी|అలెర్జీ/iu;
const medicine = (text: string, me: Me): boolean => (me.tablet ?? tabletIs(text, me.medicines)) !== 'device' && (saysMedicine(text) || namesOne(text) || namedIn(text, me.medicines ?? []).length > 0);
/** Does the sentence speak of a medicine, other than to buy one or to say what somebody must not have? */
export const speaksOfOne = (text: string, me: Me): boolean => { const s = norm(text); return medicine(text, me) && !ERRAND.test(s) && !SHOP.test(s) && !NOT_TO_TAKE.test(s) && !MUST_NOT.test(text); };

/** Would this put a medicine on record, or change one that stands there? Whoever read the sentence: a rule, a model, a button of a question from before. */
export function dosing(d: Deed, me: Me): boolean {
  if (d.dose || (d.id && me.medicines?.some((m) => d.id === m.id || d.id!.startsWith(`${m.id}@`) || m.doses?.some((x) => x.id === d.id)))) return true;
  return (d.do === 'task' || d.do === 'event') && (!!d.when.at || !!d.repeat) && speaksOfOne(d.what, me);
}
const asksOne = (q: Asks, me: Me): boolean => (!!q.pending && 'deed' in q.pending && dosing(q.pending.deed, me)) || q.options.some((o) => touches(o, me)) || !!q.next?.some((x) => asksOne(x, me));
/** A button that would do it, or lead to it. */
export const touches = (o: Option, me: Me): boolean => !!o.deeds?.some((d) => dosing(d, me)) || !!o.doseDay || o.tablet === 'medicine' || (!!o.pending && 'deed' in o.pending && dosing(o.pending.deed, me)) || (o.pending?.need === 'wish' && o.pending.pick === 'medicine');

type Words = readonly [en: string, hi: string, es: string, pt: string, fr: string, de: string, it: string];
/** The same words as `wishNoRecord` in wish-lines.ts. They stand here too, or the whole of that file would come along. A test holds the two together. */
export const NO_RECORD: Words = ['I keep no health record.', 'Yahan sehat ka record nahi rakha jata.', 'No llevo un historial de salud.', 'Não guardo um histórico de saúde.', 'Je ne tiens pas de dossier de santé.', 'Ich führe keine Gesundheitsakte.', 'Non tengo una cartella della salute.'];
const LATER: Words = ['I am not ready for medicines yet. Please keep the alarm you have for them.', 'Dawaiyon ke liye main abhi taiyar nahi hoon. Unke liye apna alarm chalu rakhiye.', 'Aún no estoy a punto para las medicinas. Deja puesta la alarma que ya tienes para ellas.', 'Ainda não sirvo para medicamentos. Mantenha o alarme que você já tem para eles.', "Je ne suis pas encore au point pour les médicaments. Gardez l'alarme que vous avez déjà pour eux.", 'Für Medikamente bin ich noch nicht so weit. Lass bitte den Wecker an, den du dafür hast.', 'Per le medicine non sono ancora a punto. Tieni la sveglia che hai già per quelle.'];
const IN_NOTES: Words = ['Your words are in Notes.', 'Aapki baat Notes mein hai.', 'Tus palabras están en Notas.', 'As suas palavras estão em Notas.', 'Vos mots sont dans les notes.', 'Deine Worte stehen in den Notizen.', 'Le tue parole sono nelle note.'];
const inTheirs = (w: Words, v: Voice): string => w[claimed(v.other) ? 2 + CLAIMED.indexOf(v.other) : v.lang === 'hi' ? 1 : 0];
/** `kept`: the words lie in Notes. A question is only answered. */
export const notReadyLine = (kept: boolean, v: Voice): string => `${inTheirs(LATER, v)}${kept ? ` ${inTheirs(IN_NOTES, v)}` : ''}`;
/** What an answer may still ask. A way to begin with a medicine is not offered, and no question about one is asked: undefined says that there is nothing left of it. */
export function without(a: Answer, me: Me, v: Voice): Answer | undefined {
  const { question: q } = a; if (!q || a.care) return a; const wish = q.pending?.need === 'wish' ? { ...q, options: q.options.filter((o) => !(o.pending?.need === 'wish' && o.pending.pick === 'medicine')) } : q;
  // A wish about health, and a medicine was the only way to begin: that no record is kept is said, and nothing is asked (#142).
  if (q.pending?.need === 'wish' && q.pending.kind === 'health' && !q.pending.pick && wish.options.every((o) => o.drops)) return { ...a, state: 'done', question: undefined, line: inTheirs(NO_RECORD, v) };
  return asksOne(wish, me) || (wish.pending?.need === 'wish' && wish.pending.pick === 'medicine') ? undefined : { ...a, question: wish };
}

/** What this needs of a turn. */
interface Way { commit(given: Deed[], h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer>; asks(said: string): boolean; wants(said: string, me: Me): boolean; lists(said: string): boolean }
/** The line stands behind what was filed beside it. `beside`: the first answer of all is worded by the page, and must not be worded without this. */
export const told = (a: Answer, some: boolean, v: Voice): Answer => ({ ...a, state: a.question ? a.state : 'done', beside: true, line: some ? [a.line, notReadyLine(false, v)].filter(Boolean).join(' ') : notReadyLine(true, v) });
/** The one line, and the words as a note unless they were a question. `near`, `again`: the way to a person stays beside it, and a sentence that waits for a model is still read by one, because it may hear danger where we do not. */
export async function notReady(said: string, h: Hands, keep: string, way: Way, a?: Answer): Promise<Answer> {
  const v = plainVoice(voiceFor(h.me.address, said)), asked = way.asks(said.trim()), b: Answer = asked ? { state: 'kept', keep, deeds: [], sent: [], uses: [] } : await way.commit([{ do: 'note', what: said.trim(), when: {} }], h, v, keep, []);
  return { ...b, state: a?.near ? 'kept' : 'done', beside: true, line: notReadyLine(!asked, v), ...(a ? { sent: a.sent, ...(a.near ? { near: true as const } : {}), ...(a.again ? { again: true as const } : {}) } : {}) };
}
/** The last word on a sentence. It has gone the whole way before that, past everything that looks for danger and past the model, and `commit` has filed no medicine of it. */
export async function lastWord(a: Answer, said: string, h: Hands, way: Way, settled: boolean): Promise<Answer> {
  // The care page never comes here: `turn.ts` lets it go before this file is asked for, so danger waits for no file.
  const v = plainVoice(voiceFor(h.me.address, said)); if (a.state === 'stopped' || a.question?.options.some((o) => o.care || o.todays)) return a.question?.pending?.need === 'wish' ? without(a, h.me, v) ?? a : a;
  const behind = (x: Answer): Answer => (x.beside ? x : { ...told(x, true, v), state: x.question || x.near ? x.state : 'done' }), left = without(a, h.me, v);
  const about = !settled && !h.me.noting && !way.lists(said.trim()) && (speaksOfOne(said, h.me) || a.deeds.some((d) => /^(?:note|words|task|event)$/.test(d.do) && speaksOfOne(d.what, h.me))); if (left && !about) return left;
  // Something else of it was filed, or it was declined for a reason of its own: that stays, and the line stands behind it.
  if (a.change || settled) return behind({ ...a, question: left?.question }); const b = await notReady(said, h, a.keep, way, a); return !left?.question && a.line && (way.wants(said, h.me) || guard(said, h.me.people)) ? { ...b, line: `${a.line} ${b.line}` } : b;
}
