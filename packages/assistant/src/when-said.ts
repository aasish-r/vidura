// When, for what is no medicine: a reminder, something weekly, an appointment, read on the phone alone. Fetched with the gate, and only for a sentence that says a day or how often.
// Days and hours are put into the form that the reader knows, and what comes again is taken out first (days-said.ts). What is still about when and was not understood is never dropped: it is asked, and never becomes today.
import { addDays, type Day, dow, type Wall } from '@vidura/core';
import { resolveDay } from './days.ts';
import type { Act } from './acts.ts';
import { clocked } from './clock.ts';
import { dateOf, oneDay, placesIn, rhythmIn, type Said, TOO } from './days-said.ts';
import { bare, daySaid, partOf } from './daywords.ts';
import { END_SAID, type Rhythm } from './rhythm.ts';

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], N = String.raw`(\d{1,3}|an?|half an|${NUMBERS.join('|')})`, count = (s: string): number => +s || (/^half/.test(s) ? 0.5 : /^an?$/.test(s) ? 1 : NUMBERS.indexOf(s.toLowerCase()) + 1);
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], dated = (d: Day) => `on ${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]}`;
/** What does not hold for all of what comes again: "except 28 December", "but not this Friday", "unless it rains". */
const BUT = /[, ]+(?:except(?: for)?|but not|but never|and not|not|unless|if|skipping|excluding|apart from|other than)(?!\p{L})(?:(?! at \d| from \d).)*/iu;
/** The sentence without them, and what they were. */
const butFor = (said: string): { rest: string; over?: string } => { const but = BUT.exec(said); return but ? { rest: `${said.slice(0, but.index)}${said.slice(but.index + but[0].length)}`.trim(), over: but[0].replace(/^[, ]+/, '').trim() } : { rest: said }; };
/** How often it comes, as the person said it, with what does not hold for all of it named. "Every day except Sunday" is understood, and only what is not is left over. */
export function oftenIn(said: string, today: Day): { read?: Said; over?: string; rest: string } {
  const whole = rhythmIn(said, today); if (!TOO.test(said) || (whole && !whole.odd && !BUT.test(whole.rest)) || !BUT.test(said)) return { ...(whole ? { read: whole } : {}), rest: said };
  const but = butFor(said), read = rhythmIn(but.rest, today); return { ...(read ? { read } : {}), ...(but.over ? { over: but.over } : {}), rest: but.rest };
}
export interface Timed { act?: Act; days?: Rhythm; over?: string; lost?: true; dates?: number[] }
/** `read`: the reader of the phone. `alone`: nobody but the phone reads this sentence. */
export function timed(said: string, o: { today: Day; now: Wall; country?: string }, read: (s: string) => Act | null): Timed | undefined {
  let t = clocked(said.trim()).replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/^(?:please |pls )/i, '').replace(/,? (?:please|pls)$/i, '');
  // "Remind me in 20 minutes to switch off the geyser": when stands before what.
  t = t.replace(/^(remind me) ((?:every|each|on|at|in|after|by|tomorrow|today|tonight|next|this|daily|weekly|once|the day after|the \d|\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day).*?),? (?:to|that|about) (?!\d)(.+)$/i, '$1 to $3 $2');
  // Minutes and hours from now are an hour of the clock, and days from now are a date.
  const soon = new RegExp(String.raw`(?<!\p{L})(?:(?:in|after) ${N} (minutes?|mins?|hours?|hrs?)|${N} (minutes?|mins?|hours?|hrs?) from now)(?!\p{L})`, 'iu').exec(t);
  if (soon) { const all = Math.round(count(soon[1] ?? soon[3]) * (/^h/i.test(soon[2] ?? soon[4]) ? 60 : 1)) + +o.now.slice(11, 13) * 60 + +o.now.slice(14, 16), day = addDays(o.now.slice(0, 10), Math.floor(all / 1440)), at = all % 1440, h = Math.floor(at / 60); t = `${t.slice(0, soon.index)}${t.slice(soon.index + soon[0].length)}`.replace(/\s+/g, ' ').trim(); t = `${t} ${dated(day)} at ${h % 12 || 12}:${String(at % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
  t = t.replace(/(?<!\p{L})(?:on )?(?:the )?day after tomorrow(?!\p{L})/iu, dated(addDays(o.today, 2)))
    .replace(new RegExp(String.raw`(?<!\p{L})(?<!once |every |each )(?:(?:in|after) ${N} (days?|weeks?)(?: time)?|${N} (days?|weeks?) from (?:now|today))(?!\p{L})`, 'iu'), (_, a, b, c, d) => dated(addDays(o.today, count(a ?? c) * (/^w/i.test(b ?? d) ? 7 : 1))))
    .replace(/(?<![\d/])(?:on )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/, (all, a: string, b: string) => { const [d, m] = o.country === 'US' ? [+b, +a] : [+a, +b], day = m >= 1 && m <= 12 ? dateOf(d, m, o.today) : undefined; return day ? dated(day) : all; });
  const again = TOO.test(t), { read: r, over, rest: kept } = oftenIn(t, o.today); t = kept;
  const days = r && !r.odd ? r : undefined;
  if (r?.odd && again) return { act: read(t.replace(r.odd, ' ').replace(/\s+/g, ' ')) ?? undefined, over: r.odd, lost: true };
  // With an hour and something that comes again a bare name is enough: "Book club at 7 pm".
  const act = read(days ? days.rest : t) ?? (days ? read(`${days.rest} every day`) : null); if (!act || (act.do !== 'task' && act.do !== 'event')) return days || again ? { ...(over ? { over } : {}), lost: true } : undefined;
  // A day, or how often, that is still inside what it is called was not read. "Call Asha every" once, on a guessed day, is worse than a question.
  const left = daySaid(act.what) || TOO.test(act.what) || /(?:^| )(?:on|by|at|from|every|each)$/i.test(act.what) || (again && !days && !act.repeat); if (left) return { act: { ...act, day: '', time: act.time }, lost: true, ...(over ? { over } : {}) };
  const { rest: _, odd: __, dates, ...rhythm } = days ?? { rest: '' } as never as { rest: string; odd?: string; dates?: true } & Rhythm;
  // One plain day of the week is the reader's own form, which starts on the first of them.
  if (rhythm.on?.length === 1 && Object.keys(rhythm).length === 1) return { act: { ...act, day: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][rhythm.on[0]], repeat: 'weekly' }, ...(over ? { over } : {}) };
  if (dates) return { act, dates: rhythm.on! };
  return { act, ...(days ? { days: { ...rhythm, ...(/^\d{4}-/.test(act.day) ? { from: act.day } : {}) } } : {}), ...(over ? { over } : {}) };
}
/** Words that carry nothing by themselves. What stands beside them decides. */
const SMALL = /^(?:a|an|the|to|and|or|of|in|on|at|by|for|with|from|my|me|i|we|our|it|its|s|is|am|are|be|do|will|would|like|want|need|have|so|please|pls|plz|thanks|thank|you|sir|madam|vidura|hey|hi|hello|ok|okay|also|just|but|not|nor|except|excluding|apart|other|than|both|exactly|sharp|onwards|about|around|reminder|remind|set|put|add|ko|ka|ki|ke|mein|me|par|se|tak|aur|hai|hain|ho|karo|karna|kar|dena|do|mujhe|yaad|dila|dilana|el|la|los|las|un|una|de|del|al|con|en|por|para|que|y|a|o|os|as|um|uma|do|da|no|na|com|em|le|les|des|du|au|aux|et|avec|pour|chaque|der|die|das|den|dem|ein|eine|einen|um|mit|und|im|am|fur|mich|mir|bitte|il|lo|gli|di|con|per|alle|ogni|favor|gracias|obrigad[oa]|merci|danke|grazie)$/;
/** What of a sentence about something that comes again stands in nothing that was read: "until the holidays", "when Kiran is home". Nobody needs to know the words for it. Whatever stands behind the thing and its times, or in front of them up to a comma, and is in none of the acts, is named. */
export function leftBehind(whole: string, acts: Act[], today: Day): string[] {
  const said = clocked(whole.normalize('NFC')), ts = [...said.matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m) => ({ from: m.index, to: m.index + m[0].length, w: bare(m[0]) })), n = ts.length, time = new Set<number>(), thing = new Set<number>(); if (!n) return [];
  const cover = (r: RegExp) => { for (const m of said.matchAll(r)) for (const [i, t] of ts.entries()) if (t.from >= m.index && t.to <= m.index + m[0].length) time.add(i); };
  for (const p of placesIn(said, today).places) for (let i = p.i; i <= p.end; i++) time.add(i);
  cover(/(?:(?<!\p{L})(?:at|by|um|gegen|a las?|às|as|à|alle|vers|les|half past|quarter (?:past|to)) )?\d{1,2}(?:[:.]\d{2})?(?: ?(?:am|pm|a\.m|p\.m|o'?clock|baje|uhr|h|hrs))?(?!\p{L})(?! (?:days?|weeks?|months?|years?|times))/giu); cover(new RegExp(TOO.source, 'giu')); cover(/(?<!\p{L})(?:every|each|har|cada|jeden?|jede[ns]?|tous les|toutes les|todos? os|todas? as|todos? los|todas? las|ogni|tutti i|chaque)(?: (?:other|second|third|single|\d+|two|three|four|six))? \p{L}+/giu);
  for (const [i, t] of ts.entries()) if (partOf(t.w) || daySaid(t.w) || daySaid(t.w.replace(/s$/, '')) || TOO.test(t.w) || /^(?:roz|rozana|rozaana|pratidin)$/.test(t.w)) time.add(i);
  // "Until 30 March", "5 January se": the word that leads to a day or an hour goes with it. An hour is how long everything is that nobody gave a length.
  for (let i = n - 1; i >= 0; i--) if (!time.has(i) && time.has(i + 1) && /^(?:until|till|til|from|since|starting|beginning|before|after|between|desde|hasta|ate|depuis|jusqu|des|partir|ab|bis|vom|seit|vor|nach|da|dal|dalla|fino|entre|the|el|la|le|il|den|dem|zum)$/.test(ts[i].w)) time.add(i);
  cover(/(?<!\p{L})(?:for (?:an|one|1) hour|(?:ek|1) ghant[ae])(?!\p{L})/giu); if (acts.some((a) => a.until)) cover(/(?<!\p{L})(?:for )?(?:\d+|an?|one|two|three|half an) (?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)(?!\p{L})/giu);
  const read = acts.flatMap((a) => [a.what, a.gloss, a.who, a.amount, a.until].flatMap((x) => (x ?? '').match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare)).filter((w) => w.length > 1), like = (a: string, b: string) => a === b || (a.length > 2 && b.length > 2 && (a.startsWith(b.slice(0, -1)) || b.startsWith(a.slice(0, -1))));
  for (const [i, t] of ts.entries()) if (!time.has(i) && !SMALL.test(t.w) && read.some((w) => like(w, t.w))) thing.add(i); if (!thing.size) return [];
  const known = (i: number) => time.has(i) || thing.has(i), first = Math.min(...time, n), out: string[] = [];
  const name = (a: number, b: number) => { let from = a, to = b; while (from < to && known(from)) from++; const at = Array.from({ length: to - from }, (_, k) => from + k).filter((i) => !known(i) && !SMALL.test(ts[i].w)); if (!at.length) return; to = at.at(-1)! + 1; from = at[0]; while (from > a && !known(from - 1) && !/[,;.]/.test(said.slice(ts[from - 1].to, ts[from].from))) from--; while (to < b && /^(?:tak|par|mein|ko|se)$/.test(ts[to].w)) to++; out.push(said.slice(ts[from].from, ts[to - 1].to)); };
  // In front, up to a comma, where neither the thing nor a time stands.
  const comma = ts.findIndex((t, i) => i > 0 && /[,;]/.test(said.slice(ts[i - 1].to, t.from))); if (comma > 0 && ![...Array(comma).keys()].some((i) => time.has(i) || (thing.has(i) && acts.some((a) => bare(a.what).includes(ts[i].w))))) name(0, comma); else if (comma < 0 && first < n && ![...Array(first).keys()].some((i) => thing.has(i) && acts.some((a) => bare(a.what).includes(ts[i].w)))) name(0, first);
  // Behind: from the first time on, each stretch between two times, and there only what stands behind the thing.
  for (let i = first; i < n;) { if (time.has(i)) { i++; continue; } let end = i; while (end < n && !time.has(end)) end++; let from = i; for (let k = i; k < end; k++) if (thing.has(k) && acts.some((a) => bare(a.what).includes(ts[k].w))) from = k + 1; name(from, end); i = end; }
  return out;
}
/** For what a reader made of one act: the day that was said, where it was left out, or beside the other one that was read. */
export function dayOfIt(x: Act, said: string, today: Day): { x: Act; other?: string } {
  if (TOO.test(said)) return { x };
  const one = oneDay(said, today); if (!one) return { x }; if (!x.day) return { x: { ...x, day: one.as } };
  const read = resolveDay(x.day, today)?.day; return read && read !== one.day && !(dow(read) === dow(one.day) && one.as.length === 3) ? { x, other: one.day } : { x };
}
/** How often it comes in the person's words, for one act of a reader. `other`: what the reader has, where the two say different days. */
export function rhythmOf(x: Act, said: string, today: Day): { odd?: string; over?: string; other?: Rhythm } & Rhythm | undefined {
  if (!x.repeat && !TOO.test(said)) return undefined; const but = oftenIn(said, today), { read } = but, over = but.over ? { over: but.over } : {}; if (!read) return but.over ? over : undefined;
  // A last day has its own field, and a reader fills it. What is only that is left to it.
  if (read.odd) return END_SAID.test(read.odd) ? over : { odd: read.odd }; const { rest: _, dates: __, ...days } = read, day = resolveDay(x.day, today)?.day, same = Object.keys(days).filter((k) => k !== 'until').join() === (x.repeat === 'weekly' ? 'on' : x.repeat === 'monthly' ? days.monthDay ? 'months,monthDay' : 'months' : 'none') && (days.on?.length ?? 1) === 1 && (days.months ?? 1) === 1;
  // The reader has the same rhythm and another day of it, or none at all: "every Monday", read as every week from today.
  const start = day ?? (days.months || days.weeks ? oneDay(read.rest, today)?.day : undefined), off = !!day && !!x.repeat && (days.on ? !days.on.includes(dow(day)) : !!days.monthDay && +day.slice(8) !== days.monthDay && x.repeat === 'monthly');
  if (off && x.repeat !== 'daily') return { ...days, ...over, other: x.repeat === 'monthly' ? { months: 1, monthDay: +day!.slice(8) } : { on: [dow(day!)] } };
  if ((same && day) || !(days.on || days.every || days.weeks || days.months)) return but.over ? over : undefined; return { ...days, ...((days.weeks || days.months || days.every) && !days.from && start ? { from: start } : {}), ...over };
}
