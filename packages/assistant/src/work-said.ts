// "14 hours, due the 20th": how long something takes, and that it has a last day and no hour of its own (#143).
// A reader leaves both in the words, so the phone looks for them there. Fetched when a sentence names hours or a last day (`maybeWork` in turn.ts). No native speaker has read the words of the five.
import { addDays, type Day } from '@vidura/core';
import { parseMeasure } from './amounts.ts';
import type { Deed, Measure } from './acts.ts';
import type { Hands } from './hands.ts';

const HOUR = 'hours?|hrs?|h|ghant[aei]|ghantey|घंट[ाेों]+|horas?|heures?|stunden?|std|ore|ora', MINUTE = 'minutes?|mins?|minutos?|minuten?|minut[oi]|मिनट';
const LONG = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}.,:])(half an|an?|one and a half|(?:\d+(?:[.,]\d+)?|\p{L}[\p{L}\p{M}]*)(?: and a half)?)[\s-]*(${HOUR}|${MINUTE})(?![\p{L}\p{M}\p{N}])`, 'giu');
/** "In 3 hours", "every 4 hours", "2 hours before": an hour to come, a rhythm or a notice, and no length of the work. "A 24 hours pharmacy" and "book the hall for 3 hours" are none either. */
const NOT_BEFORE = /(?:\b(?:in|after|every|each|within|next|last|past|har|dans|apr[eè]s|toutes les|cada|dentro de|despu[eé]s de|em|daqui a|a cada|alle|nach|jede|tra|fra|dopo|ogni)|\b(?:book|reserve|rent|hire)\b[^,.;]*)\s*$/iu, NOT_AFTER = /^\s*(?:from now|later|ago|before|after|earlier|notice|baad|pehle|mein|me(?!\p{L})|से|बाद|पहले|antes|despu[eé]s|avant|apr[eè]s|vorher|sp[aä]ter|prima|dopo|depois)(?!\p{L})/iu;
/** It takes hours and none of theirs: rice that soaks, a phone that charges, a fast, a night's sleep. */
const BY_ITSELF = /(?<!\p{L})(?:soak\p{L}*|charg(?:e|ing)|marinat\p{L}*|ferment\p{L}*|chill|freeze|defrost|dry|fast(?:ing)?|sleep\p{L}*|nap|rest|bhigo\p{L}*|so(?:na|na hai|ne)|upvaas|vrat|dormir|dormire|schlafen)(?!\p{L})/iu;
const ENDS = /^\s*(?:$|[,.;:?!)–-]|(?:of |ka )?(?:work|kaam)(?!\p{L})|(?:in all|altogether|total|or so|or |ya |ou |oder |due|by|before|until|till|for (?:it|this|that)|lag\p{L}*|chahiye|and |aur |y |e |et |und |bis|para|para el|pour|d['’]ici|entro|at[eé]))/iu;
/** "Two case reports, 3 hours each": six hours. Without a number in front nobody knows how many there are. */
const EACH = /^\s*(?:each|apiece|a piece)(?!\p{L})/iu, MANY = /(?<![\p{L}\p{N}])(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+\p{L}/iu, NUMBERS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** How long it takes, as it was said. Nothing where two lengths are named: nobody knows which. */
export function lengthOf(text: string): (Measure & { n: number; at: number; whole: string }) | undefined {
  if (BY_ITSELF.test(text)) return undefined;
  const all = [...text.matchAll(LONG)].flatMap((m) => {
    const each = EACH.exec(text.slice(m.index + m[0].length))?.[0], many = each ? MANY.exec(text.slice(0, m.index))?.[1].toLowerCase() : undefined, times = !many ? 1 : /^\d/.test(many) ? +many : NUMBERS.indexOf(many) + 2; if (each && !many) return [];
    if (NOT_BEFORE.test(text.slice(0, m.index)) || NOT_AFTER.test(text.slice(m.index + m[0].length)) || (!each && !ENDS.test(text.slice(m.index + m[0].length)))) return [];
    const hours = new RegExp(`^(?:${HOUR})$`, 'iu').test(m[2]), low = m[1].toLowerCase(), half = / and a half$/.test(low), say = low.replace(/ and a half$/, '').replace(',', '.');
    const one = low === 'half an' ? 0.5 : /^an?$/.test(say) ? 1 : undefined, read = one === undefined ? parseMeasure(`${say} ${hours ? 'hours' : 'minutes'}`) : undefined, n = one !== undefined ? one * (hours ? 60 : 1) : read?.unit === 'min' ? read.n : undefined; if (!n) return [];
    return [{ text: m[0].trim(), n: (n + (half ? (hours ? 30 : 0) : 0)) * times, unit: 'min' as const, at: m.index, whole: `${m[0]}${each ?? ''}` }];
  });
  return all.length === 1 && all[0].n <= 60_000 ? all[0] : undefined;
}
const DAY = String.raw`(?:the |next |this |coming |end of |zum |den |dem |el |le |il |o |dia |día )*(?:\d{1,2}(?:st|nd|rd|th|\.| ?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|de |[a-zäéû]{3,}))|mon|tue|wed|thu|fri|sat|sun|today|tonight|tomorrow|month|week|year|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|ma[nñ]ana|segunda|ter[cç]a|quarta|quinta|sexta|amanh[aã]|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgen|luned|marted|mercoled|gioved|venerd|sabato|domani)`;
const LAST = new RegExp(String.raw`(?<!\p{L})(?:due|deadline|(?:by|before|bis|para|antes de|para antes de|at[eé]|avant|pour|d['’]ici|entro|per)(?: l['’])? ?${DAY}|(?:para|at[eé]|avant|pour|d['’]ici|entro|per|bis) (?:o dia|el d[ií]a|al|el|le|il|dia|zum|den) ?\d{1,2}(?![\p{N}:.,]\d|\s*(?:h|uhr|heures?|horas?|ore)(?!\p{L}))|tak(?!\p{L})|तक|f[aä]llig|entrega)`, 'iu');
/** A last day is named, and not the day it takes place on: "due the 20th", "by Friday", "Friday tak". */
export const lastDay = (text: string): boolean => LAST.test(text);
/** The thing without its length: "the Meridian website, 14 hours" is the Meridian website. */
export const without = (what: string): string => { const l = lengthOf(what); return (l ? `${what.slice(0, l.at)} ${what.slice(l.at + l.whole.length)}` : what).replace(/\s+([,.;])/g, '$1').replace(/(?:[\s,;–-]|(?<!\p{L})(?:for|about|around|takes?|needs?|with|lag\p{L}*|ke liye))+$/iu, '').replace(/^[\s,;]+/, '').replace(/\s{2,}/g, ' ').trim(); };
/** The part of a sentence that names this. "Buy milk and write the report, 3 hours", read as the milk alone: the hours are not the milk's. */
const partOf = (what: string, said: string): string => { const parts = said.split(/(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu), words = what.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? []; return parts.length < 2 ? said : parts.filter((x) => words.some((w) => x.toLowerCase().includes(w))).join(' '); };
/** Puts both on what was read: the length beside it and out of its name, and the last day as one. `one`: the whole sentence, where it holds nothing else. True for a choice that has a last day and no hour, which nobody here can weigh yet. */
export function setWork(x: Pick<Deed, 'what' | 'money' | 'when' | 'work'>, choice: boolean, one: string | undefined, own = ''): true | undefined {
  const said = one === undefined ? own : partOf(x.what, one), long = lengthOf(x.what) ?? lengthOf(said), last = !x.money && !!(x.when.untilDay ?? x.when.day) && lastDay(said); if (long) { x.work = { text: long.text, n: long.n, unit: 'min' }; x.what = without(x.what) || x.what; }
  if (last && x.when.day && (long || choice)) { const { day, ...rest } = x.when; x.when = { ...rest, untilDay: day }; } return (last && choice) || undefined;
}
/** It is taken on for somebody, and not only written down. */
export const TAKES_ON = /(?<!\p{L})(?:take (?:it |this |that )?on|taking on|accept|say yes to|agree to|commit to|le lun|le loon|haan (?:bol|keh) dun|aceptar?|acepto|asum(?:ir|o)|aceitar?|aceito|assum(?:ir|o|ere)|accepter|accepte|prends|prendre|prendo|prendere|(?:ü|ue)bernehmen|(?:ü|ue)bernehme|zusagen|annehmen|accettare|accetto)(?!\p{L})/iu;
/** To accept an invitation or the terms is one tap somewhere, and no work. */
const A_REPLY = /(?<!\p{L})(?:invit\p{L}*|einladung\p{L}*|convite\p{L}*|offers?|oferta|offre|angebot|offerta|requests?|terms|conditions|cookies|payment|parcel|delivery|apology|friend)(?!\p{L})/iu;
/** "Can I take Friday off?" Not a morning of it, and not the shoes. */
const WHEN = '(?:(?:the|this|next|that|coming) )?(?:day|days|week|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)', OFF = new RegExp(String.raw`(?<!\p{L})(?:(?:take|have|get|be) (?:${WHEN}|(?:from |on )?${WHEN} (?:to|till|until|and) ${WHEN}) off|(?:a|the|my|one) day off|days? off|day['’]s leave|chhutti|d[ií]as? libres?|folga|jours? de cong[eé]|frei(?:nehmen|haben|machen)|urlaub|giorn[oi] liber[oi]|ferie)(?!\p{L})`, 'iu'), PART = /(?<!\p{L})(?:half|morning|afternoon|evening|medio|meio|demi|halben?|mezz[ao]|aadh[aei])(?!\p{L})/iu;
const OFF_ALONE = /^(?:can|could|should|may|shall) i (?:take|have|get) (?:the |this |next )?(?:(day|[a-z]+day|tomorrow|today) off(?: on)?(?: (.{3,20}))?)[?.! ]*$/i;
const AWAY = /(?<!\p{L})(?:go(?:ing)?|travel\p{L}*|trip|visit\p{L}*|fly|away|holiday|vacation|conference|course|training|workshop|ja(?:na|un|oon|yun)|ir|voy|viaj\p{L}*|vou|all(?:er|e)|vais|pars|partir|voyage\p{L}*|fahren?|reisen?|fliegen?|andare|vado|viaggi\p{L}*)(?!\p{L})/iu;
/** Something at an hour: "from 3 to 5 pm", "a 50 minute talk", or as elsewhere. */
function atLength(said: string): number | undefined {
  const s = /(\d{1,2})(?::(\d\d))?\s*([ap])?\.?m?\.?\s*(?:to|till|until|-|–|se)\s*(\d{1,2})(?::(\d\d))?\s*([ap])?\.?m?(?!\p{L}|\d)/iu.exec(said); if (s && +s[1] < 24 && +s[4] < 24) { const n = ((+s[4] * 60 + +(s[5] ?? 0) - +s[1] * 60 - +(s[2] ?? 0)) % 720 + 720) % 720; if (n >= 15) return n; }
  const m = /(?<![\p{L}\p{N}.,])(\d+(?:[.,]\d+)?)[\s-]?(hours?|hrs?|min(?:ute)?s?)[\s-]\p{L}/iu.exec(said); return lengthOf(said)?.n ?? (m && !NOT_BEFORE.test(said.slice(0, m.index)) && !NOT_AFTER.test(said.slice(m.index + m[0].length - 2)) ? Math.round(+m[1].replace(',', '.') * (/^h/i.test(m[2]) ? 60 : 1)) : undefined);
}
/** What can be laid into their days before anybody answers (#143): work with a last day, or hours of its own. Something with a price is weighed as before, and a small thing is filed at once. */
/** `last`: the AI has said that this is a last day, so the words are not looked at for it. */
export function looksAhead(x: Pick<Deed, 'what' | 'money' | 'when' | 'work' | 'who'> & { last?: true }, choice: boolean, said: string): NonNullable<Parameters<NonNullable<Hands['ahead']>>[0]>[number] | undefined {
  if (x.money || /^(?:(?:should|can|could|shall|may|must)\s+(?!i(?!\p{L})|we(?!\p{L}))|(?:did|have|had|was|were|when did)\s)/iu.test(said.trim())) return undefined; const n = x.work?.n ?? (x.when.at ? atLength(said) : undefined), { day, untilDay, at, untilAt } = x.when, base = { name: x.what, ...(n ? { minutes: n } : {}), ...(x.who?.id ? { about: x.who.id } : {}) }, due = untilDay ?? day;
  if (!at && due && (x.last || lastDay(said)) && ((n ?? 0) >= (choice ? 60 : 120) || (TAKES_ON.test(said) && !A_REPLY.test(x.what)))) return { ...base, due };
  if (choice && day && !at && OFF.test(said) && !PART.test(said)) { const last = untilDay && untilDay > day ? untilDay : day, days = Array.from({ length: 15 }, (_, i) => addDays(day, i)).filter((d) => d <= last); return days.length > 14 ? undefined : { name: x.what, off: days }; }
  if (!choice || !day) return undefined; const mins = (c: string) => +c.slice(0, 2) * 60 + +c.slice(3, 5), long = at ? n ?? (untilAt && untilAt > at ? mins(untilAt) - mins(at) : undefined) : undefined;
  if (at) return long ? { ...base, at: [{ start: `${day}T${at}`, minutes: long }] } : undefined;
  // Days away, and not a rhythm or a rent: "from Tuesday to Thursday" is said of a fast and of a diet as well.
  if (!untilDay || untilDay <= day || n || !AWAY.test(said)) return undefined; const days = Array.from({ length: 15 }, (_, i) => addDays(day, i)).filter((d) => d <= untilDay); return days.length > 14 ? undefined : { ...base, at: days.map((d) => ({ start: `${d}T07:00`, minutes: 900 })) };
}
const BEGINS = /^(?:(?:please|ok|okay)[, ]+)?(?:(?:should|shall|can|could) i )?((?:take on|accept|agree to|commit to|say yes to|write|build|design|prepare|draft|translate|edit|paint|make|finish)\s.+)$/iu, UNTIL = /[\s,;–-]+(?:(?:which|that|it) is |it['’]s )?(?:due|by)(?: on| by)? ((?:the |next |this )?[^,;?!.]{2,24}?)(?=\s*(?:[,;?!.]|$))/iu;
/** What the phone reads of it alone, where no model reads: one thing in plain English, with its last day, and nothing left over. Everything else waits, as before. */
export function readAlone(said: string, dayOf: (x: string) => Day | undefined): NonNullable<ReturnType<typeof looksAhead>> | undefined {
  const off = OFF_ALONE.exec(said.trim()), day = off && dayOf(off[1].toLowerCase() === 'day' ? off[2] ?? '' : off[1]); if (off) return day && (off[1].toLowerCase() === 'day') === !!off[2] ? { name: said, off: [day] } : undefined;
  const s = said.trim(), m = UNTIL.exec(s), untilDay = m ? dayOf(m[1].trim()) : undefined, whole = BEGINS.exec(s.replace(/[?!.\s]+$/, '')); if (!m || !untilDay || !whole || /[.?!].+\p{L}/u.test(s)) return undefined;
  const long = lengthOf(s);
  const rest = BEGINS.exec(without(`${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.replace(/[?!.\s]+$/, '').trim()))?.[1].replace(/[\s,;]+$/, ''); if (!rest || /[,;\d]|(?<!\p{L})(?:and|every|not|or|if|when|remind)(?!\p{L})/iu.test(rest)) return undefined;
  return looksAhead({ what: rest, when: { untilDay }, ...(long ? { work: { text: long.text, n: long.n, unit: 'min' } } : {}) }, false, s);
}

/** What stands before the thing in an answer to "What else have you promised?". */
const LEAD = /^(?:(?:and|also|then|plus|oh|ok|okay|well|yes),? +|(?:i|we)(?: have|['’]ve)?(?: also| still)? (?:promised|owe|have to|need to|must|have got to|got to|have)(?: to)?(?: (?:do|finish|deliver|hand in))? +|there(?: is|['’]s)(?: also)? +|to (?:do |finish )?(?=\p{L}))+/iu, NOT_A_NAME = /[,;:\d]|(?<!\p{L})(?:every|each|not|never|no|or|if|when|unless|remind|and|but|because|he|she|they|it)(?!\p{L})/iu;
const HOURS_OF = /[\s,]+(?:on )?((?:next |this )?\p{L}{3,9}|the \d{1,2}(?:st|nd|rd|th)|\d{1,2}(?:st|nd|rd|th)? \p{L}{3,9}),? (?:from |between )?(\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?)? ?(?:to|till|until|-|–|and) ?\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?)?)$/iu;
export interface Told { name: string; minutes?: number; due?: Day; at?: { day: Day; clock: string; minutes: number } }
/** Told on the page of a look: things with their last day, or with hours of their own, in plain English. All of the sentence is understood, or none of it. */
export function readTold(said: string, dayOf: (x: string) => Day | undefined, hoursIn: (x: string) => { at: string; minutes: number } | undefined): Told[] | undefined {
  const s = said.trim().replace(/[.!\s]+$/, ''); if (s.length > 200 || /[?？]|[.!]\s+\p{L}/u.test(s)) return undefined;
  const cut = s.split(/\s*(?:;|,?\s+(?:and|plus)(?: also)?)\s+/iu), parts = cut.length > 1 && cut.every((x) => UNTIL.test(` ${x}`) || HOURS_OF.test(x)) ? cut : [s], out = parts.map((x) => oneTold(x, dayOf, hoursIn)); return out.every((x) => !!x) ? out as Told[] : undefined;
}
/** "Promised Divya a logo" is a logo for Divya. */
const named = (x: string): string | undefined => { const bare = x.replace(LEAD, '').replace(/^[\s,;]+|[\s,;]+$/g, ''), n = (/(?<!\p{L})(?:promised|owe)(?!\p{L})/iu.test(x) ? bare.replace(/^(\p{Lu}[\p{L}\p{M}'’]+) ((?:an?|the|some|two|three) .+)$/u, '$2 for $1') : bare).replace(/^(?:the|an?|some|my|our|another) (?=\p{L}{2})/iu, ''); return !n || n.split(/\s+/).length > 9 || NOT_A_NAME.test(n) || !/\p{L}{2}/u.test(n) ? undefined : n.charAt(0).toUpperCase() + n.slice(1); };
function oneTold(s: string, dayOf: (x: string) => Day | undefined, hoursIn: (x: string) => { at: string; minutes: number } | undefined): Told | undefined {
  const h = HOURS_OF.exec(s), day = h ? dayOf(h[1]) : undefined, w = h && day ? hoursIn(h[2]) : undefined; if (h && day && w) { const name = named(s.slice(0, h.index)); return name ? { name, at: { day, clock: w.at, minutes: w.minutes } } : undefined; }
  const m = UNTIL.exec(s), due = m ? dayOf(m[1].trim()) : undefined; if (!m || !due) return undefined; const long = lengthOf(s), rest = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.trim(), name = named(long ? without(rest) : rest); return name ? { name, due, ...(long ? { minutes: long.n } : {}) } : undefined;
}
