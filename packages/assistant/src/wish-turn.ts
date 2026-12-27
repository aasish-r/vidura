// What a wish does in a conversation: it is found, its question is answered, and one more follows. The words of it are in wish.ts. turn.ts fetches both with the first sentence.
import type { Day } from '@vidura/core';
import { doubtful } from './care.ts';
import { onlyWhen } from './dose-alone.ts';
import { isRequest, LONGEST } from './door.ts';
import type { Answer, Hands, Option, Wished } from './hands.ts';
import { dangerIn, heavy } from './heavy.ts';
import { advice } from './limits.ts';
import type { Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { namesOne, saysMedicine } from './medicine.ts';
import type { Read } from './reader.ts';
import { reminds } from './remind.ts';
import { grief } from './tender.ts';
import type { Reading } from './acts.ts';
import type * as Turns from './turn.ts';
import * as rules from './wish.ts';

/** A tablet that is named is no wish for something to be kept in mind. It has its own road. */
const NAMED_DOSE = /(?<!\p{L})(?:bp|b\.p\.|sugar|thyroid|insulin|vitamin|pressure|बीपी|थायरॉइड|शुगर|బీపీ|థైరాయిడ్|షుగర్)(?: (?:ki|ka|ke|की|का|के))? (?:tablets?|pills?|goli\w*|dawa\w*|mandu\w*|medicines?|गोली|दवा\p{M}?\p{L}*|మాత్ర\p{M}?|మందు\p{M}?)(?!\p{L})/iu;
type Tools = Pick<typeof Turns, 'commit' | 'turn' | 'nothing' | 'understand' | 'care' | 'heardCare' | 'both'>;

/** With what turn.ts can do. It is handed over, so that this file asks nothing of that one while it loads. */
export function wishTurn({ commit, turn, care, nothing, understand, heardCare, both }: Tools) {
  /** One question that begins something, or nothing. `r`: how it would be read otherwise. Examples are no answer to a wish, and a line called "Health" is none either. `loose`: nobody has a better reading. */
  async function beginsWith(text: string, r: Pick<Reading, 'acts'> | undefined, v: Voice, keep: string, loose = false): Promise<Answer | undefined> {
    if (text.length > 200 || (loose && (grief(text) || advice(text) || NAMED_DOSE.test(text) || /(?<!\p{L})(?:should i|shall i|can i take|may i|kya main|how (?:much|many))(?!\p{L})/iu.test(text))) || dangerIn(text)) return undefined; 
    const left = rules.besides(text); if (left !== text.trim() && heavy(left)) return undefined;
    if (rules.forDoctor(text) && !doubtful(text)) return { ...nothing(keep), state: 'done', line: rules.wishDoctor(v) };
    const plain = (r?.acts ?? []).filter((a) => ['track', 'log', 'goal', 'remember', 'task', 'note'].includes(a.do) && !a.amount && !a.day && !a.time && !a.until && !a.repeat), named = plain.map((a) => rules.vague(a.what.replace(/blood pressure/i, 'bp').replace(/blood sugar/i, 'sugar'), a.do === 'track') ?? (a.do === 'track' ? rules.vagueElsewhere(a.what, a.gloss) : undefined)), all = r?.acts ?? [];
    const empty = all.length > 0 && all.every((a) => a.do === 'help' || a.do === 'words' || a.do === 'note' || (plain.includes(a) && named[plain.indexOf(a)])), track = all.length > 0 && all.every((a) => a.do === 'track') && named.every((x) => x && x === named[0]) && named.length === all.length ? named[0] : undefined;
    // "Track headaches" is understood as it stands.
    const heard = loose && all.length === 1 && all[0].do === 'help' ? rules.heardWish(all[0].what, text) : undefined; if (r && loose && heard && heard.pick === 'slim' && !/\b(?:los|reduc|slim|less|thin|down|kam|patl|tagg|motap)/i.test(text)) heard.pick = 'weight';
    const parted = /[.!।;,]\s|\s(?:so|hence|therefore|isliye|is liye|and now|anduke)\s/iu.test(text) && !heard && ((!loose && !all.length && doubtful(text) && !grief(text)) || (loose && (!r || empty))) ? (await import('./wish-end.ts').catch(() => undefined))?.wishAtTheEnd(text) : undefined;
    const w = heard ?? (!loose ? parted : undefined) ?? (!all.length || empty || (!loose && all.some((a) => a.do !== 'track')) ? rules.wishOf(text) : undefined) ?? (loose && (!r || empty) ? parted ?? rules.wishOf(text, true) : undefined) ?? (track ? { kind: track } : undefined) ?? (loose && !r && rules.toBegin(text) ? { kind: 'life' as const, pick: 'help' } : undefined);
    // "Help me" is a heavy word by itself, and the most natural one here. Only where every other word is known does it mean no more than that. Whatever else is heavy goes to the care page, as everywhere.
    // "Will you remind me of my tablet?" has its own road, with an hour at the end of it.
    if (w && !heard && 'pick' in w && w.pick === 'medicine' && reminds(text)) return undefined;
    if (!w || (doubtful(text) && !((heard || ('known' in w && w.known)) && !doubtful(text.replace(/\bhelp me\b/gi, 'please'))))) return undefined;
    return { ...nothing(keep), state: 'asking', ...('pick' in w && w.pick === 'slim' ? { line: rules.wishBody(v) } : {}), question: rules.wishAsks({ need: 'wish', kind: w.kind, ...('pick' in w && w.pick ? { pick: w.pick } : {}) }, v) };
  }
  /** The first thing of a wish stands, or waits for its hour. One question more, once. */
  async function thenMore(p: Wished, a: Answer, v: Voice, today: Day): Promise<Answer> {
    const more = rules.wishMore(p, v, today), quiet = more?.pending?.need === 'wish' && more.pending.asks === 'open' || a.deeds.some((d) => d.repeat) ? '' : rules.wishQuiet(p, v); if (a.state === 'care' || a.state === 'stopped' || a.state === 'kept') return a;
    const line = [a.line, a.state === 'done' ? quiet : ''].filter(Boolean).join(' ') || undefined, said = { ...a, ...(line ? { line } : {}) }; if (!more) return said;
    // It is filed already, and its question only offers a change: both stand under one line.
    if (a.question && a.change && !a.question.pending && !a.question.next && !a.line) return { ...a, line: a.question.text, question: { ...more, options: [...a.question.options, ...more.options] } };
    // An hour is missing, or a yes. What follows the wish waits with it, whether that is tapped or said.
    const { question: q } = a; if (!q) return { ...said, state: 'asking', question: more };
    return { ...said, question: { ...q, options: q.options.map((o) => (o.deeds || o.pending ? { ...o, wished: p } : o)), ...(q.pending?.need === 'time' ? { pending: { ...q.pending, wished: p } } : {}) } };
  }
  /** A short answer like the example is read here, with a model and without one. Only what this device cannot read goes further. */
  async function shortly(text: string, h: Hands): Promise<Answer> { const a = await turn(text, { ...h, send: async () => ({ ok: false, why: 'no' }) }); return a.state === 'kept' && !a.change ? turn(text, h) : a; }
  /** "Which one, and at what time?" "BP tablet at 8." Read as one sentence, on the usual road, so a medicine meets its gate. What is no answer to the question goes on as if nothing had been asked. */
  async function wishAnswered(text: string, p: Wished, here: Read | null | undefined, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
    if (here?.tier === 'command' || doubtful(text)) return undefined;
    // What stays of it on this device is short, and a model may hear more in it. Its word for danger comes before every reading of ours.
    const asked: Answer['sent'] = [], simple = rules.wishNo(text) || !!rules.wishNamed(p, text, v); if (!simple) { const got = await understand(text, h, new Mask(h.me), asked); if (heardCare(got)) return { ...care(keep, h, v), sent: asked, answers: true }; if (rules.weighty(text)) return undefined; }
    if (rules.wishNo(text)) return { ...nothing(keep), state: 'done', line: rules.wishFine(v), answers: true };
    if (p.asks === 'open') { const d = rules.wishWeekly(p, text, v, h.me.today); return d ? { ...await thenMore({ ...p, asks: 'over' }, await commit([d], h, v, keep, []), v, h.me.today), keep, answers: true, sent: asked } : undefined; }
    const named = rules.wishNamed(p, text, v); if (named) return { ...nothing(keep), state: 'asking', question: rules.wishAsks(named, v), answers: true };
    if (!p.pick || rules.wishOf(text) || !isRequest(text) || text.split(/\s+/).length > 14) return undefined; const stands = p.pick === 'medicine' ? here?.acts.some((a) => a.do !== 'task' || !(saysMedicine(a.what) || namesOne(a.what))) && !here.doses : p.pick !== 'list' && !!here?.acts.length, me = { ...h.me, asked: undefined, asks: undefined };
    // "8 pm", and not of what: the hour is kept, and the medicine is asked for.
    if (p.pick === 'medicine' && !p.at && (onlyWhen(text) || /^(?:(?:at|around|by) )?(?:in the )?(?:\d{1,2}(?:[:.]\d\d)?(?: ?(?:am|pm|baje|o'?clock|gantalaku))?|morning|evening|night|every day|daily|roz)[\s.!]*$/i.test(text.trim()))) return { ...nothing(keep), state: 'asking', question: rules.wishAsks({ ...p, at: text.trim().replace(/[.!]+$/, '') }, v), answers: true, sent: asked };
    const as = stands ? undefined : rules.wishSaid(p, text, h), a = Array.isArray(as) ? await commit(as, h, v, keep, []) : await shortly((as ?? text).slice(0, LONGEST), { ...h, me });
    // Not understood: once more, with the example. A second time it is kept like any other sentence.
    if (a.state === 'kept' && !a.change && !p.again) return { ...nothing(keep), state: 'asking', line: rules.wishNotRead(v), question: rules.wishAsks({ ...p, again: true }, v), answers: true, sent: both(asked, a.sent) };
    const other = stands && !['out', 'fixed', 'weekly', 'owe', 'save', 'move'].includes(p.pick) && !here?.acts.some((x) => x.do === 'log' || x.do === 'track'); return { ...(other ? a : await thenMore(p, a, v, h.me.today)), keep, answers: true, sent: both(asked, a.sent) };
  }
  /** The button that ends it, and the one that names a way. */
  const tapped = (o: Option, v: Voice, keep: string): Answer | undefined => (o.drops ? { ...nothing(keep), state: 'done', line: rules.wishFine(v) } : o.pending?.need === 'wish' ? { ...nothing(keep), state: 'asking', question: rules.wishAsks(o.pending, v) } : undefined);
  return { beginsWith, thenMore, wishAnswered, tapped, endsLife: rules.endsLife };
}
