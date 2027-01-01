// What is told on the page of a look ahead, as an answer to "What else have you promised?": which of it is not in the picture, and what a later sentence puts right about it (#148).
// The page never says "It fits" while something that was told there stands uncounted: it is named in the headline (the lead, 25 December).
import { type Ahead, type Happening, type Id, isDose, isThing, type Stamp, type Thing } from '@vidura/core';
import type { Look } from './ahead.ts';
import { saysIn } from './ahead-lines.ts';
import { lookOn } from './look-open.ts';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

const replyAt = (c: Ctx, id: Id): { h: Happening; r?: Reply } | undefined => { const h = c.s.get(id); return h && !isThing(h) && h.act === 'said' ? { h, r: h.reply as Reply | undefined } : undefined; };
/** What came of one sentence and still stands: tasks, and what stands on a day. */
const madeAt = (c: Ctx, turn: Id): (Thing | Happening)[] => [...new Set(c.s.causedBy(turn).filter((x) => x.from === turn && !x.undoes && !c.s.undone(x.at)).flatMap((x) => x.ops.map((o) => o.id)))].flatMap((id): (Thing | Happening)[] => {
  const r = c.s.find(id) ?? c.s.get(id); if (!r || r.id === turn) return []; if (isThing(r)) return r.role === 'task' && r.state === 'open' && !r.gone ? [r] : []; return r.act === 'do' && r.state === 'planned' && !isDose(c.s, r) ? [r] : [];
});
/** The last change by a sentence that has nothing to do with the picture, "lunch 400" or "buy milk", made since this one was opened. */
const lastBeside = (c: Ctx, l: Look, of: Id): Stamp | undefined => { const from = c.s.wrote(of, 'act') ?? '', told = new Set(l.told ?? []); return [...c.s.history.fresh()].filter((x) => x.at > from && !x.undoes && !x.forget && !!x.from && x.from !== of && !told.has(x.from) && x.by === c.w.me && x.ops.some((o) => o.id !== x.from) && !!replyAt(c, x.from) && !c.s.undone(x.at)).map((x) => x.at).sort().at(-1); };
/** A change of the picture knows what had been said beside it before: whatever is newer than that is taken back first. */
export const inOrder = (c: Ctx, of: Id, was: Look, next: Look): Look => { const other = next.back && next.back !== was.back ? lastBeside(c, next, of) : undefined; return other ? { ...next, back: { ...next.back!, other } } : next; };
/** Said to somebody, and no promise. Everything else that nobody understood is named, however short it is. */
const CHAT = /^(?:have an? (?:nice|good|great|lovely)|see you|thank (?:god|goodness|heavens))(?!\p{L})|^(?:(?:ok(?:ay)?|thanks?(?: you)?|thx|great|good|nice|cool|fine|wow|hm+|yes|no|yeah|hello|hi|hey|please|sorry|bye|haha|really|sure|perfect|lovely|shukriya|dhanyavaad|accha|theek hai|gracias|vale|obrigad[oa]|merci|d['’]accord|danke|gut|grazie|bene|so much|very much|a lot|vidura|sir|madam)[\s,.!]*)+$|^(?:i['’]?m|i am|i feel|you are|you['’]re|that is|that['’]s|this is|it is|it['’]s)(?!\p{L})(?!.*(?:\d|away|off|travel|leave|busy|booked|due|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|week))/iu;
/** The same thing told again, and not another one for the same person: a word that names the thing is in both, and nobody else is named. A cake for Divya is no card for Divya, and no cake for Amma. */
const alike = (a: string, b: string): boolean => {
  const people = (x: string) => new Set((x.trim().match(/(?<=\s)\p{Lu}[\p{L}\p{M}]+/gu) ?? []).filter((w) => !DAYS.test(w)).map((w) => w.toLowerCase())), p = people(a), q = people(b), own = (x: string) => names(x).filter((w) => !p.has(w) && !q.has(w) && !TELLS.test(w)), m = own(a), n = own(b); return m.length > 0 && n.length > 0 && (m.every((w) => n.some((q) => near(w, q))) || n.every((w) => m.some((q) => near(w, q)))) && (!p.size || !q.size || [...p].some((w) => q.has(w)));
};
/** "Mark" and "marking". */
const near = (a: string, b: string): boolean => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));
const TELLS = /^(?:promised?|owe|have|need|must|finish|half|day|days|some|also|still|helping|help)$/iu;
/** The one whose length the headline asks for: what was told last. */
export const asked = (open: Untaken[]): Untaken | undefined => open.filter((x) => x.id).at(-1);
/** Tasks that were told here and are still open. */
export const toldTasks = (c: Ctx, l: Look): Thing[] => [...new Map((l.told ?? []).flatMap((t) => madeAt(c, t)).filter(isThing).map((t) => [t.id, t] as const)).values()];
/** What was told with an hour of its own and lies outside the hours of work: no bar shows it, so it is said. */
export const apartOf = (c: Ctx, l: Look, a: Ahead): string[] => { const seen = new Set(a.days.flatMap((d) => d.before.map((p) => p.id))), again = (l.told ?? []).flatMap((t) => c.s.causedBy(t).filter((x) => x.from === t && !x.undoes && !c.s.undone(x.at)).flatMap((x) => x.ops.map((o) => c.s.find(o.id)))).filter((r): r is Thing => r?.role === 'rhythm' && r.give !== 'hold' && r.state !== 'dropped' && !r.gone && !seen.has(r.id)).map((r) => r.name); return [...new Set([...again, ...(l.told ?? []).flatMap((t) => madeAt(c, t)).filter((r): r is Happening => !isThing(r) && !!r.when.start && !seen.has(r.thing ?? r.id)).map((r) => titleOf(c, r))])].filter(Boolean); };
export interface Untaken { text: string; /** A task: only its length is missing, and it is asked for. */ id?: Id; /** The words as a whole were not understood. */ words?: true; turn?: Id }
/** What was told here and is not in the picture. */
export function untaken(c: Ctx, l: Look): Untaken[] {
  const out: Untaken[] = [], seen = new Set<Id>(); for (const t of l.told ?? []) {
    const x = replyAt(c, t); if (!x) continue; const made = madeAt(c, t);
    if (!made.length && (x.r?.state === 'kept' || x.r?.state === 'asking') && !x.r.change) { const w = (x.h.text ?? '').trim().replace(/[.!\s]+$/, ''), later = l.told!.slice(l.told!.indexOf(t) + 1).flatMap((y) => madeAt(c, y)); if (w && !CHAT.test(w) && !later.some((r) => alike(titleOf(c, r), w))) out.push({ text: w.length > 60 ? `${w.slice(0, 57).replace(/\s+\S*$/, '')} …` : w, words: true, turn: t }); continue; }
    for (const r of made) { if (seen.has(r.id)) continue; seen.add(r.id); if (isThing(r)) { if (!r.minutes) out.push({ text: r.name, id: r.id }); } else if (!r.when.start && !(c.s.find(r.thing)?.minutes && (c.s.find(r.thing) as Thing).due)) out.push({ text: r.text ?? c.s.find(r.thing)?.name ?? '' }); }
  }
  return [...new Map(out.filter((x) => x.text).map((x) => [x.text.toLowerCase(), x] as const)).values()];
}
/** Kept in the order in which it was told. What was changed on the picture before it is older, and "undo" means the last thing. */
const withTold = (l: Look, turn: Id): Look => { const { back, sure: _s, ...rest } = l; return { ...rest, told: [...(l.told ?? []).filter((x) => x !== turn), turn], older: [...l.older ?? [], { t: turn, ...(back ? { back } : {}) }].slice(-24) }; };

/** Something was told on the page of an open look: the answer has the picture under it, also where it was not understood, and then the picture says so. */
export function beside(c: Ctx, own: Id, page: Id, of: Id, r: Reply, write: (id: Id, r: Reply) => void): Reply | undefined {
  if (!lookOn(c, page) || r.shows) return undefined; const text = replyAt(c, own)?.h.text ?? '', shown = { ...r, shows: { view: 'ahead' as const, in: { turn: of } } };
  // "Undo", said there of something that was told there: the picture is drawn without it, and stays.
  if (r.state === 'done' && !r.change) { const mine = new Set(lookOn(c, page)?.told), all = [...c.s.history.fresh()], since = c.s.wrote(own, 'act') ?? '~', took = all.find((x) => x.undoes && x.at > since); if (took && mine.has(all.find((x) => x.at === took.undoes)?.from ?? '')) return shown; }
  const missed = (r.state === 'kept' || r.state === 'asking') && !r.change && !r.medicine && !r.asksDose && r.sealedKind === undefined && !/[?？]\s*$/u.test(text) && !CHAT.test(text.trim()) && !ASIDE.test(text.trim()), holds = (id: Id | undefined): boolean => { const t = c.s.find(id); return t?.give === 'hold' && t.state !== 'dropped'; }, work = !!r.change && !!c.s.history.get(r.change)?.ops.some((o) => holds(o.id));
  // "It takes 10 hours", about one that was told here: the picture has changed by it as well.
  const l = lookOn(c, page), long = r.state === 'done' && !!r.change && !!r.deeds?.length && r.deeds.every((d) => d.do === 'correct') && !!l && toldTasks(c, l).some((t) => c.s.history.get(r.change!)?.ops.some((o) => o.id === t.id && o.f === 'minutes'));
  // "No work on Tuesday": a day of their hours of work was taken out, and the picture has changed by it.
  const off = r.deeds?.length && r.deeds.every((d) => d.do === 'drop' && holds(d.id));
  const told = r.state === 'done' && !!r.change && (long || work || !!off || (!!r.deeds?.length && r.deeds.every((d) => (d.do === 'task' || d.do === 'event') && !d.id && (d.when.at || d.when.day || d.when.untilDay || d.work)))); if (!missed && !told) return undefined;
  const o = replyAt(c, of)?.r; if (o?.look) write(of, { ...o, look: withTold(o.look, own) }); return r.state === 'asking' ? undefined : long ? { ...shown, line: saysIn(c.today)('seen') } : shown;
}

const words = (x: string): string[] => x.toLowerCase().normalize('NFC').replace(/['’]s(?!\p{L})/gu, '').match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? [];
/** Words of a correction that name nothing, in the seven languages. */
const SMALL = /^(?:no|not|nahi|nein|non|sorry|pardon|perd[oó]n|scusa|desculp\p{L}*|actually|i|mean|meant|it|its|it['’]s|is|was|will|be|the|that|this|they|only|just|sirf|takes?|taking|took|needs?|about|around|roughly|rather|more|like|make|from|to|till|until|at|on|and|but|are|were|those|these|due|by|for|meant|yeh|woh|hai|mein|lagenge|lag\p{L}*|se|tak|baje|es|son|ser[aá]n|lleva|dura|s[oó]lo|una?s?|el|la|los|las|de|a|das|der|die|dauert|braucht|nur|von|bis|uhr|cela|[cç]a|prend|seulement|du|le|les|leva|apenas|o|os|as|h|hours?|hrs?|half|quarter|minutes?|min|ghante?|horas?|heures?|stunden?|ore|ora|am|pm|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)$/iu;
const titleOf = (c: Ctx, r: Thing | Happening): string => (isThing(r) ? r.name : r.text ?? c.s.find(r.thing)?.name ?? '');
/** Words that name something: no days, no hours, and none of the small words. */
const names = (x: string): string[] => words((x.match(/[\p{L}\p{M}]+(?:['’]\p{L}+)?/gu) ?? []).filter((w) => !SMALL.test(w) && !DAYS.test(w)).join(' '));
const DAYS = /^(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|today|tomorrow|next|week|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|st|nd|rd|th|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|segunda|ter[cç]a|quarta|quinta|sexta|feira|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|som(?:vaar|waar)|mangal(?:vaar|waar)|budh(?:vaar|waar)|guru(?:vaar|waar)|shukra?(?:vaar|waar)|shani(?:vaar|waar)|ravivaar|itwaar)$/iu;
/** Said of what was told, and nothing that was not understood. */
const ASIDE = /^(?:(?:please )?(?:forget|skip|drop|ignore) (?:it|that|this)|leave (?:it|that|this) (?:out|aside)|never ?mind|no matter|undo(?: that| it)?|take (?:it|that) back|chhod do|jaane do|rehne do|wapas(?: lo| karo)?|olv[ií]dalo|d[eé]jalo|deshaz(?:lo)?|esque[cç]e|deixa|desfaz(?:er)?|oublie(?:z)?(?: [cç]a)?|laisse tomber|annuler?|vergiss es|egal|r[uü]ckg[aä]ngig(?: machen)?|lascia stare|annulla)[.!\s]*$/iu;
