// "14 hours, due the 20th": how long something takes, and that it has a last day and no hour of its own (#143).
// A reader leaves both in the words, so the phone looks for them there. Fetched when a sentence names hours or a last day (`maybeWork` in turn.ts). No native speaker has read the words of the five.
import { parseMeasure } from './amounts.ts';
import type { Deed, Measure } from './acts.ts';

const HOUR = 'hours?|hrs?|h|ghant[aei]|ghantey|घंट[ाेों]+|horas?|heures?|stunden?|std|ore|ora', MINUTE = 'minutes?|mins?|minutos?|minuten?|minut[oi]|मिनट';
const LONG = new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}.,:])(half an|an?|one and a half|(?:\d+(?:[.,]\d+)?|\p{L}[\p{L}\p{M}]*)(?: and a half)?)[\s-]*(${HOUR}|${MINUTE})(?![\p{L}\p{M}\p{N}])`, 'giu');
/** "In 3 hours", "every 4 hours", "2 hours before": an hour to come, a rhythm or a notice, and no length of the work. "A 24 hours pharmacy" and "book the hall for 3 hours" are none either. */
const NOT_BEFORE = /(?:\b(?:in|after|every|each|within|next|last|past|har|dans|apr[eè]s|toutes les|cada|dentro de|despu[eé]s de|em|daqui a|a cada|alle|nach|jede|tra|fra|dopo|ogni)|\b(?:book|reserve|rent|hire)\b[^,.;]*)\s*$/iu, NOT_AFTER = /^\s*(?:from now|later|ago|before|after|earlier|notice|baad|pehle|mein|me(?!\p{L})|से|बाद|पहले|antes|despu[eé]s|avant|apr[eè]s|vorher|sp[aä]ter|prima|dopo|depois)(?!\p{L})/iu;
/** It takes hours and none of theirs: rice that soaks, a phone that charges, a fast, a night's sleep. */
const BY_ITSELF = /(?<!\p{L})(?:soak\p{L}*|charg(?:e|ing)|marinat\p{L}*|ferment\p{L}*|chill|freeze|defrost|dry|fast(?:ing)?|sleep\p{L}*|nap|rest|bhigo\p{L}*|so(?:na|na hai|ne)|upvaas|vrat|dormir|dormire|schlafen)(?!\p{L})/iu;
const ENDS = /^\s*(?:$|[,.;:?!)–-]|(?:of |ka )?(?:work|kaam)(?!\p{L})|(?:in all|altogether|total|or so|or |ya |ou |oder |due|by|before|until|till|for (?:it|this|that)|lag\p{L}*|chahiye|and |aur |y |e |et |und |bis|para|para el|pour|d['’]ici|entro|at[eé]))/iu;
/** How long it takes, as it was said. Nothing where two lengths are named: nobody knows which. */
export function lengthOf(text: string): (Measure & { n: number; at: number; whole: string }) | undefined {
  if (BY_ITSELF.test(text)) return undefined;
  const all = [...text.matchAll(LONG)].flatMap((m) => {
    if (NOT_BEFORE.test(text.slice(0, m.index)) || NOT_AFTER.test(text.slice(m.index + m[0].length)) || !ENDS.test(text.slice(m.index + m[0].length))) return [];
    const hours = new RegExp(`^(?:${HOUR})$`, 'iu').test(m[2]), low = m[1].toLowerCase(), half = / and a half$/.test(low), say = low.replace(/ and a half$/, '').replace(',', '.');
    const one = low === 'half an' ? 0.5 : /^an?$/.test(say) ? 1 : undefined, read = one === undefined ? parseMeasure(`${say} ${hours ? 'hours' : 'minutes'}`) : undefined, n = one !== undefined ? one * (hours ? 60 : 1) : read?.unit === 'min' ? read.n : undefined; if (!n) return [];
    return [{ text: m[0].trim(), n: n + (half ? (hours ? 30 : 0) : 0), unit: 'min' as const, at: m.index, whole: m[0] }];
  });
  return all.length === 1 && all[0].n <= 60_000 ? all[0] : undefined;
}
const DAY = String.raw`(?:the |next |this |coming |end of |zum |den |dem |el |le |il |o |dia |día )*(?:\d{1,2}(?:st|nd|rd|th|\.| ?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|de |[a-zäéû]{3,}))|mon|tue|wed|thu|fri|sat|sun|today|tonight|tomorrow|month|week|year|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|ma[nñ]ana|segunda|ter[cç]a|quarta|quinta|sexta|amanh[aã]|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgen|luned|marted|mercoled|gioved|venerd|sabato|domani)`;
const LAST = new RegExp(String.raw`(?<!\p{L})(?:due|deadline|(?:by|before|bis|para|antes de|para antes de|at[eé]|avant|pour|d['’]ici|entro|per)(?: l['’])? ?${DAY}|tak(?!\p{L})|तक|f[aä]llig|entrega)`, 'iu');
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
