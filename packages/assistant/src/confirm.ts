// What Vidura says after writing something down. Fixed sentences only: no model words a confirmation.
import { parseAmount } from './amounts.ts';
import { addDays, dow, fold, nightOf, type Day } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import type { Hands, Rings } from './hands.ts';
import { abroad, OFTEN_ABROAD } from './abroad.ts';
import { count, say, type Voice } from './lines.ts';
import { aroundNow, dayAs } from './tongues.ts';
import { inSentence } from './phrase.ts';
import { TODO } from './shapes.ts';
import { onDays, rhythmText } from './rhythm.ts';
import { strange } from './medicine.ts';

export type Speaker = Pick<Hands, 'f' | 'me'>;
const HI: Record<string, string> = { today: 'aaj', tomorrow: 'kal', yesterday: 'kal' }, PARTS = { morning: 'subah', afternoon: 'dopahar', evening: 'shaam', night: 'raat' };
const OFTEN = { en: { daily: 'daily', weekdays: 'on weekdays', weekly: 'weekly', monthly: 'monthly' }, hi: { daily: 'roz', weekdays: 'Monday se Friday', weekly: 'har hafte', monthly: 'har mahine' } };
export const cap = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());

const HOUR = { morning: '09:00', afternoon: '14:00', evening: '19:00', night: '22:00' }, AT: Record<string, string> = { es: 'a las', pt: 'às', fr: 'à', de: 'um', it: 'alle' };
function whenAbroad(w: When, h: Speaker, code: string): string {
  const today = h.me.today, country = h.me.country, monday = addDays(today, -((dow(today) + 6) % 7));
  if (w.part) return dayAs(code, `${w.day ?? today}T${HOUR[w.part]}`, today, country);
  const day = tonight(w, h) ? dayAs(code, `${today}T${HOUR.night}`, today, country) : w.day ? dayAs(code, w.day, today, country) : w.week ? (w.week === monday || w.week === addDays(monday, 7) ? aroundNow(code, w.week === monday ? 0 : 1, 'week', country) ?? '' : dayAs(code, w.week, today, country)) : w.month ? new Intl.DateTimeFormat(code, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${w.month}-01T00:00:00Z`)) : '';
  return [day, w.at ? `${AT[code] ?? ''} ${h.f.clock(w.at)}`.trim() : ''].filter(Boolean).join(' ');
}
/** An hour after midnight that is still to come, in the night this day ends with: the calendar has it tomorrow, and nobody says so. */
const tonight = (w: When, h: Speaker): boolean => { const at = w.day && w.at && `${w.day}T${w.at}`; return !!at && w.day! > h.me.today && nightOf(at) === h.me.today && at > h.me.now; };
/** "Saturday at 10:00", "tomorrow morning", "next week". Empty when nothing was said about when. */
export function whenText(w: When, h: Speaker, v: Voice): string {
  if (v.other) return whenAbroad(w, h, v.other);
  const hi = v.lang === 'hi', today = h.me.today, monday = addDays(today, -((dow(today) + 6) % 7));
  let day = '';
  if (tonight(w, h)) day = hi ? `${HI.today} ${PARTS.night}` : 'tonight';
  else if (w.day) { day = h.f.day(w.day, { from: today }); if (hi) day = HI[day.toLowerCase()] ?? day; }
  else if (w.week) day = w.week === monday ? (hi ? 'is hafte' : 'this week') : w.week === addDays(monday, 7) ? (hi ? 'agle hafte' : 'next week') : h.f.day(w.week, { from: today });
  else if (w.month) day = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${w.month}-01T00:00:00Z`));
  if (w.at) return day ? `${day}${hi ? ', ' : ' at '}${h.f.clock(w.at)}` : h.f.clock(w.at);
  if (w.part) return day === 'today' && w.part === 'night' ? 'tonight' : [day, hi ? PARTS[w.part] : w.part].filter(Boolean).join(' ');
  return day;
}

/** "Friday now holds the 8 hours of Monday. 6 hours stay on Tuesday." Never that the whole work is somewhere where a part of it is. */
export function partLine(p: { to: string; n: number; from: string; stays: { day: string; n: number }[] }, h: Speaker, v: Voice): string {
  const len = (n: number): string => (n < 60 ? `${n} min` : v.other ? `${Math.round(n / 15) / 4} h` : v.lang === 'hi' ? `${Math.round(n / 15) / 4} ghante` : n === 60 ? 'one hour' : `${Math.round(n / 15) / 4} hours`), day = (d: string): string => whenText({ day: d as Day }, h, v);
  return `${say('partNow', { when: cap(day(p.to)), n: len(p.n), day: day(p.from) }, v)} ${say('partStays', { list: p.stays.map((x) => `${day(x.day)}: ${len(x.n)}`).join(', ') }, v)}`;
}
/** "Metformin: off from Tue 5 Jan to Thu 7 Jan. It rings again on Fri 8 Jan." The same before the yes and after it. */
export function offLine(d: Deed, thing: string, h: Speaker, v: Voice): string {
  const s = d.pause!.says!, quiet = { ...v, address: '' }, day = dayIn(h, v);
  if (!s.last) return s.before ? say('offFrom', { thing, first: day(s.first), last: day(s.before) }, quiet) : say('offFromNow', { thing, first: day(s.first) }, quiet);
  const again = s.next ? say('ringsAgain', { next: day(s.next) }, quiet) : say('ringsNoMore', {}, quiet); return `${s.last === s.first ? say('offOn', { thing, first: day(s.first) }, quiet) : say('offSpan', { thing, first: day(s.first), last: day(s.last) }, quiet)} ${again}`;
}
export const dayIn = (h: Speaker, v: Voice) => (x: Day): string => { const other = x.slice(0, 4) !== h.me.today.slice(0, 4); return v.other ? new Intl.DateTimeFormat(v.other, { weekday: 'short', day: 'numeric', month: 'short', ...(other ? { year: 'numeric' as const } : {}), timeZone: 'UTC' }).format(new Date(`${x}T00:00:00Z`)) : `${h.f.day(x)}${other && !/\d{4}/.test(h.f.day(x)) ? ` ${x.slice(0, 4)}` : ''}`; };   // another year is always written
/** Every line that names an hour of a medicine names its first ring too, where that is not the next one, and an end that stands. */
export const ringsSay = (all: Rings[] | undefined, h: Speaker, v: Voice): string => { const day = dayIn(h, v), quiet = { ...v, address: '' }; return [...new Set((all ?? []).flatMap((r) => [...(r.often ? [cap(say('ringsOnly', { days: daysText(onDays({ do: 'task', what: '', repeat: 'daily', when: {} }, r.often), h, quiet) }, quiet))] : []), ...(r.next ? [say('ringsAgain', { next: day(r.next) }, quiet)] : []), ...(r.today ? [say('todayAt', { at: h.f.clock(r.today) }, quiet)] : []), ...(r.last ? [say('lastIs', { day: day(r.last) }, quiet)] : [])]))].join(' '); };
/** Nothing about a body, a debt or a loss carries the address. */
const PLAIN = new Set(['log', 'track', 'borrow', 'forget', 'words', 'note']);
export const plainVoice = (v: Voice): Voice => ({ ...v, address: '' });

/** "Call the landlord" is about the landlord. A title is not read out as if it were a name. */
export const aboutWhat = (what: string): string => what.trim().replace(new RegExp(`^${TODO} (?=\\S)`, 'i'), '');
const MANY = /(?:[^s]s|\band\b.*)$/i;
/** Vidura tells nobody anything, and says so where somebody else is touched. */
export const notTold = (who: string, v: Voice): string => (who ? say('untold', { who: cap(who) }, plainVoice(v)) : say('untoldBare', {}, plainVoice(v)));
/** On more than one day a week, not on every day, or with a first or a last day: then the days are said in full. */
export const hasDays = (d: Deed): boolean => !!d.days || (!!d.repeat && !!d.when.untilDay) || (!!d.dose && !!d.repeat && (!!d.when.untilDay || (d.repeat === 'daily' && !!d.when.day)));
/** "every day but Sunday", "every Monday and Thursday, until Friday", "every day, from Monday". */
export const daysText = (d: Deed, h: Speaker, v: Voice): string => { const code = v.other ?? v.lang ?? 'en', day = (x: string) => whenText({ day: x as Day }, h, v), text = rhythmText({ ...d.days, ...(d.when.day ? { from: d.when.day } : {}), ...(d.when.untilDay ? { until: d.when.untilDay } : {}) }, code, day), often = d.days ? '' : abroad(OFTEN_ABROAD, d.repeat ?? 'daily', v.other) ?? (v.lang === 'hi' ? OFTEN.hi : { ...OFTEN.en, daily: 'every day', weekly: 'every week', monthly: 'every month' })[d.repeat ?? 'daily']; return [often, text].filter(Boolean).join(', '); };
/** The one or two sentences after a change. `v` says how they are addressed and in which language. */
export function confirm(deeds: Deed[], h: Speaker, v: Voice, untold?: string): string {
  // Nobody loses a term of classes without seeing it: whenever more than one day went, the first and the last of them are named, whatever else is said.
  const day = (x: Day) => whenText({ day: x }, h, v), gone = deeds.filter((d) => d.off).map((d) => { const { first, last } = d.off!, s = last ? say('firstLast', { a: day(first), b: day(last) }, plainVoice(v)) : say('firstAll', { a: day(first) }, plainVoice(v)); return deeds.length > 1 ? `${cap(d.what)}: ${s}` : s; });
  return [done(deeds, h, v, untold), ...new Set(deeds.filter((d) => d.but).map((d) => butNot(d, h, v))), ...gone].join(' ');
}
/** "Except Mon 28 Dec.": what was left out is said back, or nobody knows that it was heard. */
export function butNot(d: Deed, h: Speaker, v: Voice): string {
  const day = (x: Day) => whenText({ day: x }, h, v), month = ([a, b]: [Day, Day]) => a.endsWith('-01') && a.slice(0, 7) === b.slice(0, 7) && +b.slice(8) > 27;
  return say('butNot', { days: (d.but ?? []).map((x) => (x[0] === x[1] ? day(x[0]) : month(x) ? whenText({ month: x[0].slice(0, 7) }, h, v) : rhythmText({ from: x[0], until: x[1] }, v.other ?? v.lang ?? 'en', (y) => day(y as Day)))).join(', ') }, plainVoice(v));
}
/** What was moved, done, cancelled or forgotten is not "kept": of up to four things each is said by itself (proposal 068). */
const changed = (deeds: Deed[]): boolean => deeds.length > 1 && deeds.length < 5 && deeds.some((d) => ['move', 'done', 'drop', 'forget'].includes(d.do)) && !deeds.some((d) => d.heard);
/** A medicine, or a name that nobody can place and that comes again: "Zorvex, 08:00, daily" may be a tablet that no list knows. */
export const mayRing = (d: Deed): boolean => !!d.dose || ((d.do === 'task' || d.do === 'event') && !!d.repeat && strange(d.what.trim().toLowerCase().replace(/ \d.*$/, ''), []));
/** "Two things, both kept." did not say that both ring from now on: one of the two was a tablet that somebody had just left off (#159). So beside a medicine every thing is named, with its hour and its day.
 *  Past four the medicines are, each of them, and the rest is a number. */
function each(deeds: Deed[], h: Speaker, v: Voice): string | undefined {
  if (deeds.length < 2 || !deeds.some(mayRing)) return undefined;
  const pills = deeds.filter(mayRing), rest = deeds.length - pills.length, all = deeds.length < 5 || rest < 2 ? deeds : pills, part = deeds.find((d) => d.part && d.money && d.who?.name && d.do === 'spend'), quiet = plainVoice(v);
  return [...new Set(all.map(({ heard: _, ...d }) => done([d], h, quiet))), ...(part ? [say('partTheirs', { amount: h.f.money(part.money!.minor, part.money!.currency), who: cap(part.who!.name) }, quiet)] : []), ...(all === deeds ? [] : [say('andMore', { n: count(rest, v.other ?? v.lang).toLowerCase() }, quiet)]), ...(deeds.some((d) => d.heard) ? [say('heardSeveral', { n: count(deeds.length, v.other ?? v.lang) }, quiet)] : [])].join(' ');
}
function done(deeds: Deed[], h: Speaker, v: Voice, untold?: string): string {
  if (changed(deeds)) return [...deeds.map((d) => done([d], h, plainVoice(v))), ...(untold === undefined ? [] : [notTold(untold, v)])].join(' ');
  const named = each(deeds, h, v); if (named) return untold === undefined ? named : `${named} ${notTold(untold, v)}`;
  // Two sentences at the most, so with several things at once this one goes before the one about a day that is missing: that stands in the list.
  if (untold !== undefined && deeds.length) return `${deeds.length === 1 ? done(deeds, h, v) : say(deeds.length === 2 ? 'both' : 'several', { n: count(deeds.length, v.other ?? v.lang) }, v)} ${notTold(untold, v)}`;
  if (!deeds.length) return say('kept', {}, v);
  if (deeds.length > 1) {
    const n = count(deeds.length, v.other ?? v.lang);
    if (deeds.some((d) => d.heard)) return say('heardSeveral', { n }, v);
    const plain = deeds.some((d) => PLAIN.has(d.do)), open = deeds.filter((d) => d.do === 'task' && !d.repeat && !Object.keys(d.when).length);
    const kept = deeds.length === 2 ? say(plain ? 'bothPlain' : 'both', {}, v) : say(plain ? 'severalPlain' : 'several', { n }, v);
    // "4,000 of it is Bilal's": said as it was said, and not as a debt.
    const part = deeds.find((d) => d.part && d.money && d.who?.name); if (part && !open.length) return `${kept} ${say('partTheirs', { amount: h.f.money(part.money!.minor, part.money!.currency), who: cap(part.who!.name) }, v)}`;
    return !open.length ? kept : `${kept} ${open.length > 1 ? say('someNeedDay', { n: count(open.length, v.other ?? v.lang) }, v) : say(MANY.test(open[0].what) ? 'needDay' : 'needsDay', { thing: cap(aboutWhat(open[0].what)) }, v)}`;
  }
  if (deeds[0].byPlace?.says && deeds[0].when.at) { const { day = h.me.today, at, } = deeds[0].when, on = h.me.now?.slice(0, 10) ?? h.me.today; return deeds[0].byPlace.says.replaceAll('{time}', `${day === on ? '' : `${h.f.day(day, { from: on })}, `}${h.f.clock(at!)}`); }
  const d = deeds[0], thing = cap((d.dose || d.what).trim()), when = whenText(d.when, h, v), day = when || whenText({ day: h.me.today }, h, v);
  // A payment that comes again is said as one, or a wrong rhythm stands among what has to be paid and nobody sees it.
  const paid = d.repeat ? daysText(d.when.day || d.days ? d : { ...d, when: { ...d.when, day: h.me.today } }, h, v) : day;
  const amount = d.money ? h.f.money(d.money.minor, d.money.currency) : d.do === 'goal' ? d.measure?.text ?? '' : '', who = d.who?.name ?? '';
  if (d.heard) return amount && thing ? say('heardMoney', { amount, kind: thing.toLowerCase() }, v) : say('heard', { thing: thing || amount }, v);
  if (d.rests?.length && (d.do === 'drop' || d.left)) { const at = d.turn?.at ?? d.when.at!; return say(d.turn ? 'doseOff' : 'hourOff', { thing, time: h.f.clock(at), times: d.rests.map((x) => h.f.clock(`${h.me.today}T${x}`)).join(', ') }, plainVoice(v)); }
  if (d.stays && d.dose && d.when.at) return say('fromTomorrow', { thing, time: h.f.clock(d.when.at), at: h.f.clock(d.stays) }, plainVoice(v));
  switch (d.do) {
    case 'spend': if (d.on) return say('planSpent', { amount, plan: d.on.name, day: paid }, v); return d.what ? say('money', { amount, kind: d.what, day: paid }, v) : say('moneyBare', { amount, day: paid }, v);
    case 'receive': return d.what ? say('moneyIn', { amount, kind: d.what, day: paid }, v) : say('moneyInBare', { amount, day: paid }, v);
    case 'lend': return who ? say('owedToYou', { who: cap(who), amount }, v) : say('owedToYouBare', { amount }, v);
    case 'borrow': return d.part && who ? say('partTheirs', { who: cap(who), amount }, v) : who ? say('youOwe', { who: cap(who), amount }, v) : say('youOweBare', { amount }, v);
    case 'task': case 'event': {
      const thing = cap([(d.dose || d.what).trim(), amount, d.work?.text ?? ''].filter(Boolean).join(', '));                 // "The electricity bill, ₹1,814": a sum that was said is said again
      if (d.when.at && hasDays(d)) return say('thingOn', { thing, days: daysText(d, h, v), time: h.f.clock(d.when.at) }, v);
      if (d.dose && !d.repeat && !d.days && d.when.day && d.when.at) {
        // Set once more after it was taken: nothing rings a second time, and the line must not sound as if it did (#141).
        const start = `${d.when.day}T${d.when.at}`, own = h.me.medicines?.filter((m) => fold(m.name) === fold(d.dose!)) ?? [], took = own.some((m) => m.at) ? undefined : own.flatMap((m) => m.doses ?? []).find((x) => x.took && x.at === start)?.took;   // beside one of every day, one more for tonight is a dose of its own
        return took ? say('marked', { dose: `${thing}, ${when}`, time: h.f.clock(took) }, v) : say('onceDose', { thing, when }, v);
      }
      if (d.dose && d.repeat === 'daily' && d.when.at) return say('tablet', { thing, time: h.f.clock(d.when.at) }, v);
      if (d.repeat && hasDays(d)) return say('thing', { thing, when: daysText(d, h, v) }, v);      // no hour was said, but a last day was
      if (!when) return d.when.untilDay ? say('thingBy', { thing, when: whenText({ day: d.when.untilDay }, h, v) }, v) : say('thingNoDay', { thing }, v);
      return d.repeat ? say('thingRepeats', { thing, when, often: abroad(OFTEN_ABROAD, d.repeat, v.other) ?? OFTEN[v.lang === 'hi' ? 'hi' : 'en'][d.repeat] }, v) : say('thing', { thing, when }, v);
    }
    case 'move': return !when && d.ahead !== undefined ? say('noted', {}, plainVoice(v)) : when ? say('moved', { thing, when }, v) : d.when.untilDay ? say('thingBy', { thing, when: whenText({ day: d.when.untilDay }, h, v) }, v) : say('noDayNow', { thing }, v);
    case 'done': return say('done', { thing }, v);
    case 'drop': if (d.pause?.says) return offLine(d, d.pause.at ? `${thing}, ${h.f.clock(`${h.me.today}T${d.pause.at}`)}` : thing, h, v); if (d.from) return say('droppedFrom', { thing, day: when || whenText({ day: d.from }, h, v) }, v); if (d.turns && d.when.untilDay) return say('droppedDay', { thing, day: rhythmText({ ...(d.when.day ? { from: d.when.day } : {}), until: d.when.untilDay }, v.other ?? v.lang ?? 'en', (x) => whenText({ day: x }, h, v)) }, v); return d.when.day || (d.turns && when) ? say('droppedDay', { thing, day }, v) : say('dropped', { thing }, v);
    case 'log': if (d.flow) return say(d.flow === 'in' ? 'putIn' : 'tookOut', { thing, amount: amount || h.f.money(parseAmount(d.measure!.text, h.me.currency)!.minor, parseAmount(d.measure!.text, h.me.currency)!.currency), day }, v); if (d.turn && d.dose && !d.left) return say('doseTaken', { thing: d.when.day && d.when.day < h.me.today ? `${cap(d.dose)}, ${whenText({ day: d.when.day }, h, v)}` : cap(d.dose), time: h.f.clock(d.turn.at) }, plainVoice(v)).replace(/\.$/, d.many ? `, ${d.many}.` : '.'); if (d.left) return say('leftOut', { thing, day }, v); if (d.when.at && d.when.untilAt && /^(slept|sleep|soy[ai])$/i.test(d.what)) return say('slept', { from: h.f.clock(d.when.at), to: h.f.clock(d.when.untilAt) }, v); return d.measure || amount ? say('reading', { thing, value: d.measure?.text ?? amount, day }, v) : say('happened', { thing, day }, v);
    case 'track': return say('counting', { thing }, v);
    case 'goal': if (d.repeat && d.money) return say('goalDeposit', { thing, amount, often: abroad(OFTEN_ABROAD, d.repeat, v.other) ?? OFTEN[v.lang === 'hi' ? 'hi' : 'en'][d.repeat], day: whenText({ day: d.when.day }, h, v) }, v); return amount ? (when ? say('goal', { thing, amount, day: when }, v) : say('goalNoDay', { thing, amount }, v)) : say('goalNoAmount', { thing }, v);
    case 'remember': return say('remembered', {}, v);
    case 'who_is': return say(d.what ? 'whoNoted' : 'kept', { name: d.who?.name ?? '' }, v);
    case 'address': return say('addressed', {}, v);
    case 'correct': return d.as ? say(d.as === 'task' ? 'correctedTask' : d.as === 'note' ? 'correctedNote' : 'correctedUnder', { plan: d.on?.name ?? '' }, v) : d.on ? say('correctedPlan', { plan: d.on.name }, v) : d.who?.self ? say('correctedSelf', {}, v) : say('corrected', { now: described(d, h, v) || thing }, v);
    case 'forget': return say('forgotten', {}, v);
    case 'note': return say('noted', {}, v);
    default: return say('kept', {}, v);
  }
}
/** What a deed holds, in a few words: "₹400, lunch, today". Used when something changed from one thing into another. */
export function described(d: Deed, h: Speaker, v: Voice): string {
  // "Every Friday", and not the first of them as if it were the only one.
  const often = d.repeat ? daysText(d.repeat === 'weekly' && !d.days && d.when.day ? { ...d, days: { on: [dow(d.when.day)] }, when: {} } : d, h, v) : '';
  return [d.money && h.f.money(d.money.minor, d.money.currency), d.measure?.text, d.what, d.who?.name, ...(often ? [often, d.when.at && h.f.clock(d.when.at)] : [whenText(d.when, h, v)])].filter(Boolean).join(', ');
}
