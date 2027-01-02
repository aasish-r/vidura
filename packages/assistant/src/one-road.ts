// The one road (#192): the model understands the sentence, and this file turns its acts into deeds. Code checks the form, does the sums and says what was done. Nothing here looks at the words of the sentence,
// but for what is under the lock: that is blanked before anything leaves.
import { addDays, bareCall, type Clock, counted, type Day, dow, fold, sameKin, wall } from '@vidura/core';
import { type Done, type Heard, heard, plainly, worked } from './acting.ts';
import { ABOUT, type Deed, type Query, WAYS, type When, type Who } from './acts.ts';
import { decimals, parseMeasure } from './amounts.ts';
import { butNot, confirm, notTold, partLine, plainVoice, whenText } from './confirm.ts';
import { amiss } from './figures.ts';   // here and not fetched: a sentence with a sum has to go through where no file can be had any more
import { WISHES } from './hands.ts';
import type { Answer, Asks, FocusSaid, Goes, Hands, Named, OnRoad, Option, Replying, Stated, Took, Why } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { onlyRemembered, usedOf } from './memories.ts';
import { given } from './road.ts';
import { blank, sealed } from './secrets.ts';
import { care, nothing, secretStop, without } from './shared.ts';
import { needsTap } from './needs-tap.ts';
import { actsOf, ofAButton, type Typed } from './typed.ts';
import { asSaidThen, lookedFor, saidOne, tagsOf, whichThings } from './which.ts';

/** The button on the page about them (further-lines.ts). */
export const ALL_GONE = 'Forget everything';
const LINE = { pay: 'pay', book: 'book', message: 'messageBare', medical: 'medicine', invest: 'invest', law: 'noLaw', forecast: 'forecast', watch: 'noWatch', harm: 'noHelp', secret: 'noSecret', other: 'notMine', } as const;
const MONEY = new Set<Done['do']>(['spend', 'receive', 'lend', 'borrow']), ASKS = new Set<Done['do']>(['choice', 'ask_records', 'ask_words', 'ask_known']);
/** What stands in the acts beside the deeds. `lost`: nothing on record is meant for sure, so nothing was changed. */
const mustNot = (warn: string[], v: Voice): string => say('mustNot', { facts: warn.map((w) => `“${w}”`).join(', ') }, v);
/** What the model may write in `who` or `whose` for the person who speaks. */
const SELF = new Set(['me', 'i', 'my', 'mine', 'myself', 'self']);
/** Which part of life a wish for help is about, by the one word that the AI gives for it. Any other gets the general examples. */
const ABOUT_LIFE: Record<string, Answer['about']> = { health: 'body', body: 'body', sleep: 'body', weight: 'body', fitness: 'body', exercise: 'body', money: 'money', spending: 'money', budget: 'money', debts: 'money' };
interface Made { deeds: Deed[]; /** A medicine whose hour was not said: it is asked, and never chosen. `waits`: what was told of it. */ hours: { thing: string; waits?: Done }[]; asks: Asks[]; queries: Query[]; asked: Done[]; medicine: string[]; /** The medicines that are set or renamed, by name, and for whom each is. */ pills: { name: string; who: string; /** They are on record. Of somebody who is not, nothing was told, and what one must not have oneself is not said of them. */ known: boolean }[]; /** It is weighed whether to take, stop or change a medicine. */ pill?: true; lines: string[]; lost: boolean; doubt: boolean; /** What came or is owed beside a payment, and the model did not say whether it is a part of it. It is asked, and the rest is filed meanwhile. */ open: { part: Deed; own: Deed; bill: Deed }[]; /** One thing they have decided, which may move what stands on their days. */ stated?: Stated }

const rhythm = (a: Done): Pick<Deed, 'repeat' | 'days' | 'anyDay'> => {
  const n = a.each ?? 1, any = a.sum && !a.day && !a.on?.length ? { anyDay: true as const } : {}; if (!a.every && !a.on?.length && n === 1) return {};   // a payment without a day that was said keeps the one it has on record
  if (a.every === 'month' || a.every === 'year') return { ...any, repeat: 'monthly', days: { months: n * (a.every === 'year' ? 12 : 1), ...(a.on?.length === 1 ? { monthDay: a.on[0] } : {}) } };
  if (a.every === 'week' || a.on?.length) { const on = (a.on ?? []).filter((d) => d < 7); return { ...any, repeat: 'weekly', ...(on.length || n > 1 ? { days: { ...(on.length ? { on } : {}), ...(n > 1 ? { weeks: n } : {}) } } : {}) }; }   // without a day of the week it is the one of its first day, and never every day
  return { ...any, repeat: 'daily', ...(n > 1 ? { days: { every: n } } : {}) };
};
/** Nobody whom the model names beside a title is lost from it. */
const titled = (what: string, who: Who | undefined): string => (who && !who.self && !what.toLowerCase().includes(who.name.toLowerCase()) ? `${what}, ${who.name}` : what);
/** A figure of somebody else carries their name, on record and in the answer: "Weight 21 kg" would be read as one's own. */
const theirs = (what: string, who: Who | undefined): string => (who && !who.self && !what.toLowerCase().includes(who.name.toLowerCase()) ? `${who.name} ${/^\p{Lu}\p{Ll}/u.test(what) ? what[0].toLowerCase() + what.slice(1) : what}`.trim() : what);
/** An hour without a day is the next time the clock shows it. "Tonight at half past twelve" is of today as it is lived, and of tomorrow by the calendar: taken by the letter it would be over already, and never ring. */
const next = (a: Done, h: Hands): Day | undefined => (a.day === h.me.today && a.time && a.time < '04:00' && wall(a.day, a.time) < h.me.now ? addDays(a.day, 1) : a.day) ?? (a.time && !a.every ? (wall(h.me.today, a.time) > h.me.now ? h.me.today : addDays(h.me.today, 1)) : undefined);
/** Whole days on which they are somewhere else: "I'm in Jaipur from Thursday to Saturday". */
const isAway = (a: Done): boolean => a.do === 'event' && a.kind === 'go' && !!a.day && !a.time && !a.every && !a.on?.length;
/** Days away and what they go for, said in one sentence, are one choice: the days once, each other thing on its own day among them, and the money once, whichever of them it was given with. Anything else beside them, and it is none. */
function tripIn(acts: Done[], deeds: Deed[]): { trip: Deed; on: Deed[]; money?: Deed['money'] } | undefined {
  const i = acts.findIndex(isAway), trip = deeds[i], last = trip?.when.untilDay ?? trip?.when.day; if (!trip?.off || deeds.length !== acts.length || acts.some((a, k) => k !== i && (a.do !== 'event' || isAway(a) || !!a.shared || !!deeds[k].repeat || !a.day || a.day < trip.when.day! || (a.until ?? a.day) > last!))) return undefined;
  const sums = acts.flatMap((a) => (a.sum === undefined ? [] : [{ n: worked(a.sum)!, currency: a.currency }])), all = sums.filter((x, k) => sums.findIndex((y) => y.n === x.n && y.currency === x.currency) === k); if (new Set(all.map((x) => x.currency)).size > 1) return undefined;
  return { trip, on: deeds.filter((d) => d !== trip), ...(all.length ? { money: { minor: all.reduce((n, x) => n + x.n, 0), currency: all[0].currency ?? '' } } : {}) };
}
/** So many minutes after an hour of the clock. */
const later = (at: Clock, n: number): Clock => { const m = (+at.slice(0, 2) * 60 + +at.slice(3) + n) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` as Clock; };
const past = (a: Done): When => ({ ...(a.day ? { day: a.day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : {}) });

/** "Mom", where it was said who that is: one person on record, or nobody. */
const whoIs = (x: string, on: OnRoad) => { const w = bareCall(x), all = w ? [...on.is].filter(([k, p]) => k[0] === 'P' && p.calls?.includes(w)) : []; return all.length === 1 ? all[0][1] : undefined; };
/** The deeds of one answer. `on`: what each sign stands for. */
function made(got: Heard, on: OnRoad, said: string, h: Hands, v: Voice): Made {
  const out: Made = { deeds: [], hours: [], asks: [], queries: [], asked: [], medicine: [], pills: [], lines: [], lost: false, doubt: false, open: [] }, quiet = plainVoice(v), lose = () => { out.lost = true; }, shares: { d: Deed; at: number; said: boolean }[] = [];
  const who = (x: string | undefined): Who | undefined => { if (!x) return undefined; const p = on.is.get(x) ?? whoIs(x, on); return p ? { name: p.name, id: p.ids[0] } : SELF.has(x.trim().toLowerCase()) ? { name: x, self: true } : { name: x }; };   // "No, that is me": nobody new is called "Me"
  // "No, ten", with no sign, about a medicine that was said last: it is that one, as with the sign.
  const last = h.me.last, pill = last?.medicine ? [...on.is].find(([k, x]) => k[0] === 'M' && (x.ids.includes(last.id) || x.name === last.name))?.[0] : undefined;
  // The 15th and the 30th of every month are two of them, each with its own days, and neither is lost.
  for (const raw of got.acts.flatMap((x) => (x.every === 'month' && (x.on?.length ?? 0) > 1 ? x.on!.map((d) => ({ ...x, on: [d] })) : [x]))) {
    const a = raw.do === 'correct' && !raw.id && pill ? plainly({ ...raw, id: pill }) : raw; if (a.do === 'correct' && !a.id && last?.medicine && !h.me.page) { lose(); continue; }
    const what = (a.what ?? '').trim(), of = a.id ? on.is.get(a.id) : undefined, w = who(a.who ?? a.whose), whose = w ? { who: w } : {}, ahead = a.remind === undefined ? {} : { ahead: a.remind };
    const sum = a.sum === undefined ? undefined : worked(a.sum), currency = a.currency ?? /* a payment that is put right stays in its own money */ (a.do === 'correct' && !a.id ? h.me.page?.in ?? h.me.last?.in : undefined) ?? h.me.currency, money = sum === undefined ? {} : { money: { minor: Math.round(sum * 10 ** decimals(currency)), currency } }, measured = a.n === undefined ? undefined : parseMeasure(`${a.n} ${a.unit ?? ''}`.trim()), measure = measured ? { measure: measured } : {}, long = measured?.unit === 'min' ? { work: measured } : {}, deep = a.kind === 'work' ? { concentrate: true as const } : {};
    if (a.id && !of) { lose(); continue; }
    // Whole days off work: as the AI says it, or because their hours of work are what is left out on these days. Who is named beside days away is whom they go to: "visiting Amma".
    const off = a.day && !a.time && !a.every && !a.on?.length && (isAway(a) || ((!w || w.self) && ((a.kind === 'free' && (a.do === 'event' || a.do === 'choice')) || (of?.hold && ((a.do === 'drop' && !a.from) || (a.do === 'choice' && a.kind === 'skip')))))) ? { off: true as const } : {};
    if (MONEY.has(a.do)) {
      // Their own share of what somebody else paid was never handed to them, and somebody else's share of what came in is not theirs to keep: both are owed, and no account gets that sum.
      const mineToGive = a.do === 'borrow' && a.kind === 'share' && !a.every;
      // "This is a loan I took", of a payment that stands on the page: that one is changed, and none is written beside it.
      if (a.id?.[0] === 'S') { const d = of?.paid && paidAs(a, { ...of, paid: of.paid }, sum === undefined ? undefined : Math.round(sum * 10 ** decimals(currency)), whose); if (d) out.deeds.push(d); else lose(); continue; }
      const back = !a.every && w && (a.do === 'spend' || a.do === 'receive') ? { back: a.kind === 'back' ? 'yes' as const : a.kind === 'apart' || a.kind === 'share' ? 'no' as const : 'unsaid' as const } : {};
      const d: Deed = { do: a.do as 'spend', what, ...whose, ...money, ...back, ...((a.kind === 'owed' && (a.do === 'lend' || a.do === 'borrow')) || mineToGive ? { owes: true as const } : {}), ...(mineToGive && got.acts.some((x) => x.do === 'receive' && !x.every && (worked(x.sum ?? '') ?? 0) >= (sum ?? 0)) ? { part: true as const } : {}), ...(of ? { on: { id: of.ids[0], name: of.name } } : {}), when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, ...rhythm(a) };
      if ((a.do === 'lend' || a.do === 'receive') && !a.every && !/^(?:apart|owed|back)$/.test(a.kind ?? '')) shares.push({ d, at: out.deeds.length, said: a.kind === 'share' }); else out.deeds.push(d); continue; }
    if (ASKS.has(a.do)) { if (of && a.id![0] === 'M') out.medicine.push(of.name); if (a.do === 'choice' && (a.medicine === 'yes' || (of && a.id![0] === 'M'))) out.pill = true; out.asked.push(a); out.queries.push({ do: a.do as Query['do'], what: a.do === 'choice' ? what || said : of?.name ?? what, ...(a.do === 'choice' ? { ...(of ? { of: of.ids[0] } : {}), way: (WAYS as readonly string[]).includes(a.kind ?? '') ? a.kind as Query['way'] : 'go' as const, ...(a.kind === 'eat' ? { eats: true as const } : {}), ...off, ...long, ...(a.until && !a.day && !a.time ? { last: true as const } : {}) } : {}), ...besides(a), ...((ABOUT as readonly string[]).includes(a.kind ?? '') ? { about: a.kind as Query['about'] } : a.do === 'ask_records' ? { about: 'open' as const } : {}), ...whose, ...money, when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, said }); continue; }
    if (a.medicine && a.medicine !== 'no' && /^(?:task|move|drop|done)$/.test(a.do)) { medicine(a, of, on, h, out, got.acts); continue; }
    // What is moved or put right keeps the day it has, unless another one was said: the record knows it, and here nobody does.
    const day = a.do === 'move' || a.do === 'correct' ? a.day : next(a, h), when: When = { ...(day ? { day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : a.do === 'event' && a.time && long.work?.n && long.work.n < 1440 ? { untilAt: later(a.time, long.work.n) } : {}), ...(a.until ? { untilDay: a.until } : {}) };
    // Another aim for a goal that has one puts that one right. Where it has none yet, this is the first, and its day is asked for.
    const aim = (of?.goal || of?.aim) && (a.do === 'goal' || a.do === 'correct') && !a.every && (sum !== undefined || a.n !== undefined || (!!of.goal && !of.aim && !!(a.until ?? a.day))) ? of : undefined;
    if (aim) { const till = a.until ?? a.day; out.deeds.push(aim.aim ? { do: 'correct', what: '', id: aim.ids[0], ...money, ...measure, when: till ? { untilDay: till } : {} } : { do: 'goal', what: aim.name, ...money, ...measure, when: till ? { untilDay: till } : {} }); continue; }
    switch (a.do) {
      // A sum on something to come stands in its title, where it is read. An event does not say which way the money goes, so nothing is planned to leave.
      case 'task': case 'event': { const d: Deed = { do: a.do, what: `${titled(what || said, w)}${'money' in money && !a.every ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, ...whose, ...(a.do === 'task' || a.every ? money : {}), ...(a.do === 'task' && !a.every ? { ...long, ...deep } : {}), ...off, when, ...rhythm(a), ...ahead };   // "14 hours" is how long it takes, or half an hour would be kept for it
        out.deeds.push(d); if (!d.repeat && !d.off && !a.shared && (a.do === 'event' ? !a.until : a.kind === 'buy' && 'money' in money)) out.stated = { what: titled(what || said, w), ...money, plain: d }; break; }
      // "Yoga every Monday except on the 28th": what is dropped on a day is what this sentence has just begun, so that day is not one of its days.
      case 'move': case 'done': case 'drop': { if (of && a.from) { out.deeds.push({ do: a.do, what: of.name, id: of.ids[0], from: a.from, when: a.do === 'move' && a.time ? { at: a.time } : {}, ...(a.do === 'move' ? rhythm(a) : {}) }); break; }
        const begun = a.do === 'drop' && !of && a.day ? out.deeds.findLast((d) => (d.do === 'task' || d.do === 'event') && !!d.repeat && d.what.toLowerCase() === titled(what, w).toLowerCase()) : undefined; if (begun) { begun.but = [...begun.but ?? [], [a.day!, a.until ?? a.day!]]; break; }
        // A bill that stands on the list gets its sum as a new one would: in its title, where it is read, in place of an older one.
        const priced = a.do === 'move' && of?.todo && 'money' in money ? `${of.name.replace(/, \p{Sc} ?[\d.,]+$/u, '')}, ${h.f.money(money.money!.minor, money.money!.currency)}` : undefined, d: Deed = { do: a.do, what: priced ?? of?.name ?? what, ...(of ? { id: of.ids[0] } : {}), ...money, when: a.do === 'move' ? when : { ...past(a), ...(a.do === 'drop' && a.until ? { untilDay: a.until } : {}) }, ...(a.do === 'move' ? rhythm(a) : {}), ...off, ...ahead }; if (of || a.do === 'done') out.deeds.push(d); else lose(); break; }
      case 'log': out.deeds.push({ do: 'log', what: of?.name ?? (measured ? theirs(what || said, w) : titled(what || said, w)), ...(a.kind === 'cycle' ? { gloss: 'Period started' } : a.kind === 'work' ? { job: true as const } : {}), ...whose, ...money, ...measure, when: past(a) }); break;
      case 'track': out.deeds.push({ do: 'track', what: a.kind === 'cycle' && !w ? 'Cycle' : theirs(what || said, w), ...whose, ...measure, when: {} }); break;
      case 'goal': {
        // What goes in each time has a first day, which the line names: with none said it is the first of the month that comes, or tomorrow. The day of a sum that is saved once is its last one.
        const each = !!a.every && 'money' in money, first = a.day ?? addDays(h.me.today, 1), d: Deed = { do: 'goal', what: what || said, ...money, ...measure, when: each ? { day: a.day || a.on?.length || !/^(?:month|year)$/.test(a.every!) || first.endsWith('-01') ? first : `${addDays(`${first.slice(0, 7)}-01`, 31).slice(0, 7)}-01`, ...(a.until ? { untilDay: a.until } : {}) } : { ...(a.until ?? a.day ? { untilDay: a.until ?? a.day } : {}) }, ...rhythm(a) };
        out.deeds.push(each ? counted(d, h.me.today) : d); break; }
      case 'put_in': case 'take_out': if (of?.goal) out.deeds.push({ do: 'log', what: of.name, id: of.ids[0], ...money, flow: a.do === 'put_in' ? 'in' : 'out', when: past(a) }); else lose(); break;
      case 'remember': out.deeds.push({ do: 'remember', what: what || said, ...whose, when: {} }); break;
      case 'avoid': {
        // What somebody must not have can be a tablet that rings for that very person. It goes on until they say so, and that is told (159).
        const theirs = w && !w.self ? w.name : undefined, still = (got.ask && !got.sure) /* then it asks that itself */ ? [] : on.on.medicines.filter((m) => m.times.length && m.whose === theirs && fold(m.name.split(',')[0]) === fold(what));
        for (const m of still) out.lines.push(say('stillRings', { name: `${m.whose ? `${m.whose}'s ` : ''}${m.name}`, at: m.times.map((t) => h.f.clock(t)).join(' and ') }, quiet));
        out.deeds.push({ do: 'remember', what: `Must not have ${what}`, ...whose, when: {} }); break; }
      case 'note': case 'words': out.deeds.push(a.do === 'words' && a.kind === 'diary' && mayKeep(got, h) ? { do: 'words', diary: true, what: asSaid(got, blank(said, h.me.cleared), what), when: {} } : { do: a.do, what: `${titled(what || said, w)}${'money' in money ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, when: {} }); break;
      case 'correct': {
        // The thing it is about is named and nothing of it changes: the money that was told just now is for that one.
        if (of && a.id![0] !== 'M' && h.me.last?.in && !of.ids.includes(h.me.last.id) && !w && sum === undefined && a.n === undefined && !a.day && !a.time && (!what || fold(what) === fold(of.name))) { out.deeds.push({ do: 'correct', what: '', id: h.me.last.id, on: { id: of.ids[0], name: of.name }, when: {} }); break; }
        const page = of ? undefined : h.me.page, id = of?.ids[0] ?? page?.id ?? h.me.last?.id; if (id) out.deeds.push({ do: 'correct', what: /* "Swiggy was 480": its name says which one, and is nothing new */ page && fold(what) === fold(page.name) ? '' : what, id, ...whose, ...money, ...measure, ...deep, when, ...rhythm(a) }); else lose(); break; }
      case 'plan_day': case 'plan_week': out.deeds.push({ do: a.do, what, when: { day: a.day ?? h.me.today } }); break;
      case 'tag': lose(); break;                                                // of a thing that is on no list
      case 'cannot': { const n = a.kind === 'medical' && what ? h.never?.({ do: 'choice', what, ...whose, when: {}, said }) : undefined; if (n?.warn.length) out.lines.push(mustNot(n.warn, quiet)); } out.lines.push(say(LINE[a.kind as keyof typeof LINE] ?? 'notMine', {}, quiet)); break;
      default: break;                                                          // undo, forget, plan_now, help, foreign and care are no deeds: see `oneRoad`
    }
  }
  // A share of the bill beside it is a part of that sum and no second payment, whichever was said first. Its bill is the one that the model named, or the last one before it that is large enough.
  const bills = out.deeds.flatMap((d, i) => (d.do === 'spend' && d.money && !d.repeat ? [{ d, i, left: d.money.minor }] : [])), like = (x: string, y: string) => !!y && fold(x).includes(fold(y));
  for (const { d, at, said: is } of shares) {
    const fits = bills.filter((b) => b.d.money!.currency === d.money!.currency && b.left >= d.money!.minor), bill = fits.find((b) => like(d.what, b.d.what)) ?? fits.findLast((b) => b.i < at) ?? fits[0], part: Deed = { ...d, ...(bill ? { what: bill.d.what } : {}), share: true, ...(d.do === 'lend' ? { owes: true as const } : { back: 'no' as const }) };
    if (is) { if (bill) bill.left -= d.money!.minor; out.deeds.push(part); } else if (bill) out.open.push({ part, own: d, bill: bill.d }); else out.deeds.push(d);
  }
  return out;
}
/** A line for the diary is kept only from a sentence that was understood: nothing of it is asked, one line at most, and not while the page for somebody in danger is open, whose words stand in no list. */
const mayKeep = (got: Heard, h: Hands): boolean => !h.me.inCare && !got.ask && got.sure && got.acts.filter((a) => a.do === 'words' && a.kind === 'diary').length === 1 && !got.acts.some((a) => a.kind === 'doubt');
/** In their own words, to the letter: the whole sentence, or the part that the AI named where the sentence holds more than that. */
function asSaid(got: Heard, said: string, part: string): string {
  const i = got.acts.length > 1 && part ? said.toLowerCase().indexOf(part.toLowerCase()) : -1, end = i + part.length; return i < 0 ? said : said.slice(i, end) + (/^[.!?…]+/.exec(said.slice(end))?.[0] ?? '');
}
/** What a payment on record is after all. Undefined where the act does not fit to it: money that went out was not borrowed. */
function paidAs(a: Done, of: { ids: string[]; paid: NonNullable<ReturnType<OnRoad['is']['get']>>['paid'] & object }, part: number | undefined, whose: { who?: Who }): Deed | undefined {
  const { minor, currency, day } = of.paid, all = Math.abs(minor), came = minor > 0, what = (a.what ?? '').trim(), to = (is: NonNullable<Deed['is']>): Deed => ({ do: 'correct', id: of.ids[0], is, what, ...whose, money: { minor: part ?? all, currency }, when: { day } }); if (part !== undefined && part > all) return undefined;
  switch (a.do) {
    case 'borrow': return came ? to('loan') : undefined; case 'lend': return came ? undefined : to('lent');
    case 'receive': return came ? to(a.kind === 'back' ? 'back' : a.kind === 'refund' || a.kind === 'share' ? 'less' : 'came') : undefined;
    case 'spend': return came ? undefined : a.kind === 'back' ? { ...to('back'), flow: 'out' } : what ? { do: 'correct', id: of.ids[0], what, when: {} } : undefined; default: return undefined;
  }
}
/** The name of the medicine that an act is about, where it gives one. */
const named = (a: Done, on: OnRoad): string => (on.is.get(a.id ?? '')?.name ?? a.name ?? '').trim().toLowerCase();
/** Two medicines for certain. "I took it, or did I?" is about one, and where a name is missing nobody knows: then no dose is marked. */
const apart = (x: string, y: string): boolean => !!x && !!y && !x.includes(y) && !y.includes(x);
/** So many minutes before its hour a dose can be the one that was taken, as on its row in the day. */
const EARLY = 240;
/** One that has days of its own, and now it is "every day": once a week made seven times a week is the one mistake that Undo may come too late for. So that is asked, whoever said it, and nothing else about a medicine is. */
function often(d: Deed, had: OnRoad['on']['medicines'][number] | undefined, a: Done, h: Hands, out: Made): boolean {
  if (!had?.days || !had.times.length || a.every !== 'day' || (a.each ?? 1) > 1 || a.on?.length) return false; const quiet: Voice = { address: '', lang: 'en' };
  out.asks.push({ text: say('moreOften', { thing: d.what, days: had.days }, quiet), options: [{ key: 'daily', label: 'Every day', deeds: [d] }, { key: 'leave', label: say('leaveIt', {}, quiet), stands: true }] }); return true;
}
/** A medicine is set, moved and dropped as any task that repeats. All its hours are one deed, and it is called by its name, whose it is and how much of it is taken. A dose that was taken or left out goes to the turn it belongs to. Doubt marks nothing. */
function medicine(a: Done, of: { ids: string[]; name: string } | undefined, on: OnRoad, h: Hands, out: Made, acts: Done[]): void {
  if (a.kind === 'doubt') { out.doubt = true; return; } const told = a.do === 'done' || a.kind === 'missed'; if (told && acts.some((d) => d.kind === 'doubt' && !apart(named(a, on), named(d, on)))) return;   // taken and doubted in one sentence: it stays open
  if (!told) {
    const by = a.whose ?? a.who, mine = !!by && SELF.has(by.toLowerCase()), p = by && !mine ? on.is.get(by) : undefined, who: Who | undefined = by ? mine ? { name: by, self: true } : { name: p?.name ?? by, ...(p ? { id: p.ids[0] } : {}) } : undefined, other = who && !who.self ? who.name : '';
    const called = (name: string, dose?: string) => `${other ? `${other}'s ` : ''}${name}${dose ? `, ${dose}` : ''}`, bare = (a.name ?? a.what ?? '').trim(), when: When = { ...(a.day ?? (a.do === 'task' ? a.from : undefined) ? { day: a.day ?? a.from } : {}), ...(a.until ? { untilDay: a.until } : {}) }, known = !by || !!p || [...on.is].some(([k, x]) => k[0] === 'P' && x.name.toLowerCase() === by.toLowerCase());
    if (a.do === 'task') {
      // "At eight", after "Dolo on Tuesdays" and the question for its hour: what was told of it before holds, its days first of all. Once a week never becomes every day by an answer about the hour, and the AI gives "every day" where nothing was said.
      const w = a.times ?? a.time ? h.me.waits?.find((x) => fold((x.name ?? x.what ?? '').trim()) === fold(bare) && (!by || fold(x.whose ?? 'me') === fold(other || 'me'))) : undefined; if (w && !a.needed && a.kind !== 'past') { const { every, ...said } = a, plain = (!every || every === 'day') && (a.each ?? 1) === 1 && !a.on?.length; medicine({ ...w, ...(plain ? said : a), ...(a.day && !a.until ? { until: undefined } : {}) }, of, on, { ...h, me: { ...h.me, waits: [] } }, out, acts); return; }
      if (!bare) { out.lost = true; return; } const what = called(bare, a.dose), base: Deed = { do: 'task', what, dose: what, ...(who ? { who } : {}), ...(a.dose ? { amount: a.dose } : {}), when: {} }, more = a.name && a.what && fold(a.what) !== fold(a.name) ? a.what : ''; out.pills.push({ name: bare, who: other, known });
      if (a.needed) { out.deeds.push({ ...base, needed: true, ...(more ? { amount: [a.dose, more].filter(Boolean).join(', ') } : {}) }); return; }
      // One of earlier days is written down for the history. An hour or a day that nobody said stays unknown.
      if (a.kind === 'past' || (a.until && a.until < h.me.today)) { const begun = a.from ?? a.day; out.deeds.push({ ...base, past: true, ...rhythm(a), ...(more ? { note: more } : {}), ...(a.times ?? a.time ? { times: a.times ?? [a.time!] } : {}), when: { ...(begun ? { day: begun } : {}), ...(a.until ? { untilDay: a.until } : {}) } }); return; }
      const times = a.times ?? (a.time ? [a.time] : []); if (!times.length) { const { id: _, who: __, ...told } = a; out.hours.push({ thing: what, waits: { ...told, whose: other || 'me' } }); return; }
      const some = !!a.every || !!a.on?.length || (a.each ?? 1) > 1, once = !some && !!a.day && (!a.until || a.until === a.day); const d: Deed = ({ ...base, times, ...(more ? { note: more } : {}), when: { at: times[0], ...when, ...(once ? { untilDay: a.day } : {}) }, ...(once ? {} : { repeat: 'daily' as const, ...rhythm(a), ...(some ? {} : { anyDay: true as const }) }) }); if (!often(d, on.on.medicines.find((m) => fold(called(m.name)) === fold(what) && fold(m.whose ?? '') === fold(other)), a, h, out) && !out.deeds.some((x) => JSON.stringify(x) === JSON.stringify(d))) out.deeds.push(d); return;   // given twice in one sentence it is one
    }
    // "Every day except on the 25th": what is dropped is what this sentence has just begun, so that day is not one of its days. Of a name that is nowhere there is nothing to end.
    if (!of) { const begun = a.do === 'drop' && a.day && out.deeds.findLast((d) => !!d.dose && !!d.repeat && fold(d.dose) === fold(called(bare, a.dose))); if (begun) begun.but = [...begun.but ?? [], [a.day!, a.until ?? a.day!]]; else out.lost = true; return; }
    const d: Deed = { do: a.do as 'move', what: of.name, dose: of.name, id: of.ids[0], ...(a.from ? { from: a.from } : {}), ...(a.times ? { times: a.times } : {}), when: { ...when, ...(a.time ? { at: a.time } : {}) } }; if (a.do === 'drop') { if (a.what && fold(a.what) !== fold(of.name) && !of.name.includes(a.what)) d.note = a.what; if (d.when.at) { d.times = [d.when.at]; delete d.when.at; } out.deeds.push(d); return; }
    // Another name, amount or person is put onto all that it has. What is not said stays: the record knows it, and the list says it as the AI heard it.
    const row = on.on.medicines[[...on.is.keys()].filter((k) => k[0] === 'M').findIndex((k) => on.is.get(k) === of)], [was = of.name, ...had] = (row?.name ?? of.name).split(', '), new_ = a.name, whom = mine ? '' : other || row?.whose || '';
    const now = new_ || a.dose || who ? { now: { name: `${whom ? `${whom}'s ` : ''}${new_ ?? was}${a.dose ?? had.join(', ') ? `, ${a.dose ?? had.join(', ')}` : ''}`, ...(a.dose ? { amount: a.dose } : {}), ...(who ? { who } : {}) } } : {}; if (now.now && (new_ || who)) out.pills.push({ name: new_ ?? was, who: whom, known });
    if (a.needed) { const { times: _, ...of } = d; out.deeds.push({ ...of, ...now, needed: true, when: {} }); return; }   // from now on only when it hurts: its hours end
    if (!now.now && !a.times && !a.time && !a.until && !a.every && !a.on?.length && !a.day) { out.hours.push({ thing: of.name }); return; } const all = { ...d, ...rhythm(a), ...now }; if (!often(all, row, a, h, out)) out.deeds.push(all); return;
  }
  if ((a.times?.length ?? 0) > 1) { for (const t of a.times!) medicine({ ...a, times: [t] }, of, on, h, out, acts); return; }   // both of its hours were said, and one alone would leave the other open
  const whose = a.whose ?? a.who, theirs = !of && whose && !SELF.has(whose.toLowerCase()) ? on.is.get(whose)?.name ?? whose : '', bare = a.name?.trim() ?? '', name = of?.name ?? (bare && theirs ? `${theirs}'s ${bare}` : bare), missed = a.kind === 'missed', left = missed ? { left: true as const } : {}, many = a.n !== undefined && a.n > 1 ? { many: a.n } : {}, day = a.day ?? h.me.today, at = a.times?.[0] ?? a.time; if (!name) { out.lost = true; return; }
  const mine = of && day === h.me.today ? (h.me.medicines ?? []).filter((m) => of.ids.includes(m.id) || m.name.toLowerCase() === of.name.toLowerCase()).flatMap((m) => m.doses ?? []).sort((x, y) => (x.at < y.at ? -1 : 1)) : [], min = (x: string) => Date.parse(`${x.slice(0, 16)}:00Z`) / 6e4, said = min(at ? wall(day, at) : h.me.now), now = min(a.time ? wall(day, a.time) : h.me.now);
  // The hour that they name has its mark: it is that one, and never another one that is open. The tablet of the morning that was missed would stand there as taken.
  const has = !missed && a.times?.length ? mine.find((d) => d.took && d.at.slice(11, 16) === at) : undefined; if (has) { out.lines.push(say('marked', { dose: `${name}, ${h.f.clock(has.at)}`, time: h.f.clock(has.took!) }, { address: '', lang: 'en' })); return; }
  // Somebody else's that is on no list bears their name, or it would mark one's own of the same name.
  // The hour they said, or else the one that is nearest to now. Which it was stands in the line, with Undo. One that is far ahead is not marked by a word about now: the tablet of the evening would fall silent.
  const open = mine.filter((d) => !d.took || (missed && d.at.slice(11, 16) === at)) /* "I did not take the one of this morning", and it has its mark: it is that one */, fits = open.filter((d) => !!a.times?.length || (missed && !!a.time) || min(d.at) - now <= (missed ? 0 : EARLY)), turn = [...fits].sort((x, y) => Math.abs(min(x.at) - said) - Math.abs(min(y.at) - said))[0];
  if (!turn && mine.length) {
    const quiet: Voice = { address: '', lang: 'en' }, took = mine.findLast((d) => d.took), next = open[0];
    if (!missed && took && now - min(took.took!) <= EARLY) { out.lines.push(say('marked', { dose: `${name}, ${h.f.clock(took.at)}`, time: h.f.clock(took.took!) }, quiet)); return; }   // said twice, it is one
    if (next) out.lines.push(say('todayAt', { at: h.f.clock(next.at) }, quiet));
    // Marked as taken, and now "I did not take it": the newest word is about that one, and the mark goes.
    const marked = missed && !a.times?.length ? mine.findLast((d) => d.took && min(d.at) <= now) : undefined; if (marked) { out.lines.pop(); out.deeds.push({ do: 'log', what: name, dose: name, ...left, turn: { id: marked.id, at: marked.at }, when: { day } }); return; }
    // Told as forgotten before its hour, it is the one of the day before.
    if (missed && !a.day) { out.deeds.push({ do: 'log', what: name, dose: name, ...left, when: { day: addDays(day, -1) } }); return; }
  }
  out.deeds.push({ do: 'log', what: name, dose: name, ...left, ...many, ...(of && !turn && a.times?.length ? { id: of.ids[0], times: [a.times[0]] } : {}), ...(!turn && mine.length && !a.times?.length && !missed ? { another: true as const } : {}), ...(turn ? { turn: { id: turn.id, at: turn.at } } : {}), when: { day, ...(a.time ?? at ? { at: a.time ?? at } : {}) } });
}

/** A contact can be named by somebody else, "Farah, call 1800 555 0199". Such a name is said without its number or its link, and is still found and hidden as it stands on record. */
const ODD = /\p{Nd}(?:[\s().-]{0,2}\p{Nd}){6}|[@/<[]|\p{L}\.\p{L}{2}|(?:\p{L}+ ){8}/u;
async function tamed(on: OnRoad): Promise<OnRoad> {
  if (!on.on.people.some((p) => ODD.test(p.name))) return on; const { tame } = await import('./guard.ts');
  return { ...on, on: { ...on.on, people: on.on.people.map((p) => (ODD.test(p.name) ? { ...p, name: tame(p.name), also: [p.name, ...p.also ?? []] } : p)) }, is: new Map([...on.is].map(([k, x]) => [k, k[0] === 'P' && ODD.test(x.name) ? { ...x, name: tame(x.name) } : x])) };
}
/** What the one reader said besides of this act (docs/decisions/283). Its text is checked where it is used. */
const besides = (a: Done): Pick<Query, 'weight' | 'heart' | 'rule' | 'words'> => ({ ...(a.do === 'choice' && typeof a.weight === 'string' ? { weight: a.weight.slice(0, 20) } : {}), ...(a.do === 'choice' && typeof a.heart === 'string' ? { heart: a.heart.slice(0, 300) } : {}), ...(a.do === 'choice' && typeof a.rule === 'string' ? { rule: a.rule.slice(0, 10) } : {}), ...(Array.isArray(a.words) ? { words: a.words.slice(0, 6) } : {}) });
/** `answers`: what they tapped or said in reply to a question of ours, about `said`. `typed`: what stood in the fields of a form. */
export async function oneRoad(raw: string, h: Hands, answers?: Answers, typed?: Typed): Promise<Answer> {
  // What found no room was read by nobody, so it is said how far it was read, whatever came of the rest.
  const far: { cut?: string } = {}, a = await read(raw, h, answers, typed, far); return !far.cut || a.again || a.state === 'care' ? a : { ...a, line: [a.line, say('cutAt', { words: far.cut.slice(-60) }, plainVoice({ address: h.me.address, lang: 'en' }))].filter(Boolean).join(' ') };
}
type Answers = { asked: string; with: string; /** What of it is on record already. */ filed?: Deed[] };
async function read(raw: string, h: Hands, answers: Answers | undefined, typed: Typed | undefined, far: { cut?: string }, /** They tapped which one it is: what was understood goes on with it, and nobody is asked again. */ goes?: Goes): Promise<Answer> {
  const said = raw.trim(), v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), keep = blank(said, h.me.cleared), base = nothing(keep); if (!said) return base;
  // The one button that ends everything sends its own name, letter for letter. It opens that page also where no AI can be reached, and nothing goes by being said.
  if (said === ALL_GONE) return { ...base, state: 'done', opens: 'forgetEverything' };
  // The very words on a button of the question that stands open are that button. What only the AI can go on with goes to it as it was said.
  const noting = h.me.noting && !goes, now = answers || typed || goes || noting ? undefined : h.replying?.(), by = saidOne(now, said, false); if (by && !by.says) return replied(by, now!, h, v, base);
  // What is under the lock never leaves, and it is said so.
  if (sealed(said).length && said !== h.me.cleared) return secretStop(said, h, v, keep);
  // On Notes the AI tells an order from a note. Where it gives no answer, and for a long text, it is a note as it stands, at once.
  const asNote = () => written([{ do: 'note', what: said, when: {} }], h, quiet, base); if (noting && said.length > 1000) return asNote();
  // The people on record go under signs, as they do today. What of the lists goes along is the owner's to decide (#192).
  const list = await h.road?.(); if (!list) return noting ? asNote() : { ...base, line: say('failed', {}, quiet) }; const on = await tamed(list), then = goes && asSaidThen(goes, on);
  const before = answers ? [...on.on.before ?? [], `They said: ${keep}. ${answers.filed?.length ? `Of it this is written down already, so do not give it again: ${answers.filed.map((d) => [d.what, d.who?.name, d.money && h.f.money(d.money.minor, d.money.currency)].filter(Boolean).join(', ')).join('; ')}.` : 'Nothing of it is written down yet.'} Vidura asked: ${answers.asked}`] : on.on.before, { input, ids, shown, cut, along, seen } = given({ ...on.on, ...(h.me.along?.length ? { memories: h.me.along, signOf: (who: string) => [...on.is].find(([k, x]) => k[0] === 'P' && x.ids.includes(who))?.[0] } : {}), ...(h.me.places?.length ? { places: h.me.places } : {}), ...(h.me.name ? { name: h.me.name } : {}), ...(before ? { before } : {}) }, answers?.with ?? keep, true), sent: Answer['sent'] = [];
  if (cut && !typed) far.cut = cut;
  // Each line of a list stands beside the records that it was drawn from, so that whatever is forgotten goes from what was sent as well: from any line, and not from the first one alone.
  const all = (mark: string) => [...on.is].filter(([k]) => k[0] === mark && ids.has(k)).flatMap(([, x]) => x.ids), rows = (field: string, mark: string): Took[] => [...on.is].flatMap(([k, x]) => (k[0] === mark && ids.has(k) ? [{ field, row: +k.slice(1) - 1, of: x.ids }] : []));
  const earlier = [...on.before, ...h.me.from?.last ?? []], took: Took[] = [{ field: 'people', of: all('P') }, ...rows('medicines', 'M'), ...rows('open', 'T'), ...rows('goals', 'G'), { field: 'hours', of: h.me.from?.hours ?? [] }, ...(input.before ?? '').split('\n').map((_, row) => ({ field: 'before', row, of: earlier })), ...along.map((m, row) => ({ field: 'memories', row, of: [m.id] })), ...seen.map((of, row) => ({ field: 'screen', row, of }))];
  const ours = then ?? (typed ? actsOf(typed, h.me.today) : answers ? undefined : ofAButton(said)), r = ours ? { ok: true as const, out: { acts: ours.map((a) => ({ medicine: 'no', ...a })), sure: true, ...(goes?.hard ? { hard: true } : {}) } } : await h.send('act', input, took.filter((t) => t.of.length)), late = (why: Why): Answer => ({ ...base, sent, line: without(why, h, v), again: true });   // after a no, too: it is held here, can be made a task with a tap, and is offered after a later yes
  if (!r.ok) return noting ? asNote() : late(r.why);
  // THE ONE WAY TO THE HELP PAGE (docs/decisions/286): the AI that reads the sentence anyway said `care`, somebody may want to end their life or hurt themselves. It is believed, also when the rest of its answer is of no form.
  // To take it out: this line, `care` in acting.ts and act.ts, care.ts and whom.ts, and what the compiler names then.
  const raws = (r.out as { acts?: unknown } | null)?.acts; if (Array.isArray(raws) && raws.some((x) => (x as { do?: unknown } | null)?.do === 'care')) return { ...care(keep, h, v), sent, ...(!answers && (r.out as { answers?: unknown }).answers === true ? { answers: true as const } : {}) }; if (then) for (const k of on.is.keys()) ids.add(k); const x = heard(then ? r.out : shown(r.out), ids); if (!x) return noting ? { ...await asNote(), sent } : late('broken');
  const { got, bad } = x, unread = bad.map((y) => say('notUnderstood', { words: y.act.what || y.act.name || keep }, quiet));
  // The same matter given twice, by its name or by its sign, is one. Time that went into something may have been spent twice.
  const bare = ({ medicine: _, id: _id, what: _w, name: _n, ...y }: Done): string => JSON.stringify(Object.entries(y).sort(([p], [q]) => (p < q ? -1 : 1))), named = (y: Done): string => fold(on.is.get(y.id ?? '')?.name ?? y.what ?? y.name ?? '');
  // Two records may go by one name: by two signs they are two.
  const same = (y: Done, z: Done): boolean => bare(y) === bare(z) && (y.id && z.id ? y.id === z.id : named(y) === named(z)); got.acts = got.acts.filter((y, i, all) => !LATER.has(y.do) || !!FOCUS[y.do] || all.findIndex((z) => same(z, y)) === i);
  // A note is kept as it was written, and not as it was understood.
  if (noting && !(got.ask && !got.sure && !got.acts.length) && !got.acts.some((y) => !/^(?:note|words|remember|foreign)$/.test(y.do))) return { ...await asNote(), sent };
  const has = (d: Done['do']) => got.acts.find((a) => a.do === d), b: Answer = { ...base, sent, uses: usedOf(r.out, along), ...(got.answers && !answers ? { answers: true as const } : {}) }; if (has('foreign')) return { ...b, line: say('englishKept', {}, quiet) };
  // They answered what Vidura asked, in their own words: that is the button, in this sentence. Beside something else it is done with it.
  const at = got.acts.find((a) => a.do === 'answer' && a.id!.startsWith('Q0')), one = at && saidOne(h.replying?.(), at.id!, true); let chosen: Deed[] = [];
  if (at && one) {
    if (got.acts.length === 1 && !bad.length) return { ...await replied(one, h.replying!()!, h, v, base), sent };
    if (one.goes) { got.acts = got.acts.flatMap((a) => (a === at ? asSaidThen(one.goes!, on) : [a])); b.answers = true; } else if (one.deeds?.length && !one.instead && !one.deeds.some((d) => d.do === 'delete' || d.do === 'forget')) { got.acts = got.acts.filter((a) => a !== at); chosen = one.deeds; b.answers = true; }
  }
  // Several things fit: each is a button that holds the act, with all that was said. A medicine, and whatever is answered and not written, waits for the tap as well. The rest is filed now.
  if (!ours) got.acts = await lookedFor(got.acts, on, h); const wait = got.acts.filter((a) => a.ids), held = (a: Done): boolean => LATER.has(a.do) || (!!a.medicine && a.medicine !== 'no' && /^(?:task|move|drop)$/.test(a.do) && a.kind !== 'missed'), carry = wait.length ? got.acts.filter((a) => !a.ids && held(a)) : [], which = wait.length ? whichThings(wait, carry, on, h, quiet, !!got.hard, got.ask?.text) : [];
  if (which.length) { got.acts = got.acts.filter((a) => !a.ids && !held(a)); delete got.ask; if (!got.acts.length && !bad.length && !chosen.length) { const [first, ...next] = which; return { ...b, state: 'asking', question: { ...first, ...(next.length ? { next } : {}) } }; } }
  // On Notes the AI only asks: the words are a note until somebody answers, or whoever leaves the page would find them nowhere. What comes of the answer takes the place of that note.
  if (noting && !which.length && got.ask && !got.sure && !got.acts.length && !bad.length) return { ...await asNote(), sent, state: 'asking', asIs: true, question: { text: got.ask.text, options: got.ask.options.map((o, i): Option => ({ key: `s${i + 1}`, label: o, says: o })) } };
  // It says itself that it cannot tell. What stands whatever the answer is, is written, and only the rest is asked. A medicine is not set, changed or stopped on a guess: that waits for the answer.
  const asks: Asks[] = which.length ? which : got.ask && !got.sure ? [{ text: got.ask.text, options: got.ask.options.map((o, i): Option => ({ key: `s${i + 1}`, label: o, says: o })) }] : []; if (asks.length) got.acts = got.acts.filter((a) => !a.medicine || a.medicine === 'no' || !/^(?:task|move|drop)$/.test(a.do) || a.kind === 'missed'); if (asks.length && !got.acts.length && !bad.length) return { ...b, state: 'asking', question: asks[0] };
  // A sum that stands nowhere in the sentence, while a figure of the sentence went nowhere: nothing is written on that, and the tap says which it is. What was asked once is not asked again.
  if (!asks.length && !answers && !typed && !ours && got.acts.some((x) => x.sum !== undefined)) { const x = amiss(keep, got.acts, [input.medicines, input.open, input.goals, input.before, input.screen].map((t) => shown(t ?? '')).join(' ; ')), of = x?.is.currency ?? h.me.last?.in ?? h.me.currency, says = (n: number) => h.f.money(Math.round(n * 10 ** decimals(of)), of); if (x) return { ...b, state: 'asking', question: { text: say('whichSum', { one: says(x.theirs), two: says(x.its) }, quiet), options: [x.theirs, x.its].map((n, i): Option => ({ key: `s${i + 1}`, label: says(n), says: says(n) })) } }; }
  // What stands only in a memory is never written down by itself: no sum, no hour, no day, no medicine, and nothing is taken away for it. It is asked, and the tap says it.
  if (along.length && !typed && !ours) {
    const near = [keep, answers?.with ?? '', ...before ?? []].join(' ; '), texts = along.map((m) => m.text), lines = [input.medicines, input.open, input.goals, input.screen].join('\n').split('\n'), called = (x?: string): string => on.is.get(x ?? '')?.name ?? x ?? '';
    for (const y of got.acts) {
      // What they point at on the page was not only remembered. Of a medicine that holds only on its own page.
      const there = (input.screen ?? '').split('\n').find((l) => l.startsWith(`${y.id} `)), points = there && (y.id![0] !== 'M' || there.includes('open now')) ? ` ; ${on.is.get(y.id!)?.name ?? ''}` : '';
      const x = onlyRemembered(y, near + points, texts, shown(y.id ? lines.find((l) => l.startsWith(`${y.id} `)) ?? '' : ''), on.is.get(y.id ?? '')?.name ?? '', called(y.who), on.on.people.map((p) => p.name), h.me.today); if (!x) continue;
      const what = /^\d\d:\d\d$/.test(x.what) ? h.f.clock(x.what as Clock) : /^\d{4}-\d\d-\d\d$/.test(x.what) ? h.f.day(x.what as Day, { from: h.me.today }) : x.what; return { ...b, state: 'asking', question: { text: say(x.which ? 'whichMedicine' : x.tap ? 'onlyRemembered' : 'sayItFirst', { what }, quiet), options: [...(x.tap ? [{ key: 's1', label: say('yesThat', { what }, quiet), says: what }] : []), { key: 'leave', label: say('leaveIt', {}, quiet), stands: true as const }] } };
    }
  }
  // What lies further back, or is a medicine with something said since, is named with its hour, and nothing is taken back before the tap.
  if (has('undo') && got.acts.length === 1) { const back = await takenBack(h, v); return { ...b, ...back, ...(unread.length ? { whole: true as const, line: [back.line, ...unread].filter(Boolean).join(' ') } : {}) }; }
  // "Take out everything from my bank's mail": whichever of these acts it was read as, none has a thing of its own, and a whole source goes out in one place. It leads there, and nothing goes by being said.
  const [sole, ...more] = [...got.acts, ...bad.map((x) => x.act)]; if (sole && !more.length && !sole.id && sole.what && /^(?:forget|drop|take_out)$/.test(sole.do)) { const line = await h.brought?.(sole.what); if (line) return { ...b, state: 'done', line, opens: 'reads' }; }
  // "It takes 10 hours", "keep this plan", on the page of a look: that is about what they look at, and nothing that is on record. The question that it answers is the page's own.
  if (h.onLook) { const p = await h.onLook(got.acts.map((a) => { const n = a.n !== undefined && a.sum === undefined ? parseMeasure(`${a.n} ${a.unit ?? ''}`.trim()) : undefined; return { ...a, long: (n?.unit === 'min' && n.n) || 0, ids: on.is.get(a.id ?? '')?.ids }; }), !!got.answers); if (p) { const { answers: _, ...c } = b; return { ...c, state: 'done', onPlan: p }; } }
  // A value of a lab stands on the line of its reports, in their unit, and the table of what a lab measures is asked on this device.
  if (h.lab && got.acts.length && got.acts.every((x) => x.do === 'log' && x.what && x.n !== undefined && !x.whose && !x.who)) { const l = await h.lab(got.acts.map((x) => ({ what: x.what!, n: x.n!, ...(x.unit ? { unit: x.unit } : {}), day: x.day ?? h.me.today }))); if (l) return { ...b, state: 'done', ...l }; }
  // What is for others is looked up on the device, for somebody who is in a group. The model has not heard of any.
  // An act about something that is nowhere, or a deposit without a sum, still says what goes to the group, and nothing of their own hangs on it.
  const name = (x: string): string => on.is.get(x)?.name ?? x, [lone] = !got.acts.length && bad.length === 1 && /^(?:id|sum)$/.test(bad[0].field) && bad[0].act.shared ? bad : [], stray = lone && (({ id: _, ...y }: Done): Done => y)(lone.act), mine = stray ? [stray] : got.acts;
  const S = mine.some((x) => x.shared) ? await import('./shelf-said.ts') : undefined, tasks = (acts: Done[]): Done[] => S?.asTasks(acts, h.me.last?.name) ?? acts;
  // "Mom" is P1, where P1 is their mother: the sign stands for a word of the sentence then.
  const sent_ = [input.said ?? '', ...(S ? on.on.people.flatMap((p, i) => ([p.name, p.is ?? ''].some((w) => !!w && sameKin(w).some((x) => S.standsIn(x, said))) ? [`P${i + 1}`] : [])) : [])].join(' ');
  const others = h.shelves ? await (S ?? await import('./shelf-said.ts')).toGroups({ ...got, acts: mine }, said, sent_, name, () => made({ ...got, acts: tasks(mine) }, on, said, h, v).deeds, h, v, b) : undefined; if (others && 'answer' in others) return { ...others.answer, ofGroup: true };
  if (stray && !others) { const [t] = tasks(mine); if (t.do === 'task') { got.acts = [t]; unread.length = 0; } } else if (!others) got.acts = tasks(got.acts);
  if (bad.length) got.acts = got.acts.map((x) => (x.do === 'words' ? { ...x, kind: undefined } : x));   // a part of it was not understood: it stays as it was said, and is no line for the diary
  const none = h.noGroup ? S?.noGroup(got.acts, (x) => S.standsIn(x, said, sent_), quiet, name, h.madeKnown) : undefined;
  if (others) got.acts = others.acts; /* a medicine that is deleted by its name alone is that one */ got.acts = got.acts.map((x) => { const sign = x.do === 'forget' && !x.id && x.what && [...on.is].find(([k, y]) => k[0] === 'M' && fold(y.name) === fold(x.what!))?.[0]; return sign ? { ...x, id: sign } : x; }); const tags = await tagsOf(got.acts, on, h, quiet); got.acts = got.acts.filter((x) => !tags.did.includes(x)); const m = made(got, on, said, h, v); m.deeds.push(...chosen, ...tags.deeds); m.lines.push(...tags.lines); m.asks.push(...tags.asks); if (carry.length) m.lines.push(say('restWaits', {}, quiet)); if (others) m.lines.push(others.aside); if (none) m.lines.push(none.line);
  // No act goes without a word (226): what is neither done nor asked nor answered is named. Beside a question of the AI it waits, because the sentence is read once more with the answer.
  const rest = (x: Answer, did: (y: Done) => boolean, waits = false): Answer => {
    const left = got.acts.filter((y) => LATER.has(y.do) && !did(y)), things = [...new Set(left.filter((y) => y.do !== 'undo').map((y) => undone(y, on, h)))].join(', '); if (!left.length || (waits && got.acts.length === 1)) return x;
    return { ...x, whole: true, line: [x.line, ...(waits ? [say('restWaits', {}, quiet)] : [things && say('notDone', { things }, quiet), left.some((y) => y.do === 'undo') && say('notBack', {}, quiet)])].filter(Boolean).join(' ') };
  };
  if (m.doubt) m.deeds.push({ do: 'words', what: keep, when: {} });
  const twice = m.deeds.some((d) => d.repeat && d.money) ? await againPaid(m, h, v) : undefined; if (twice?.kept) m.lines.push(twice.kept); if (twice?.question) asks.unshift(twice.question);
  // It rings as any question does that waits, so that a medicine without an hour is not silence.
  asks.unshift(...m.hours.map(({ thing, waits }): Asks => ({ text: say('whatHour', { thing }, quiet), options: [{ key: 'leave', label: say('leaveIt', {}, quiet), stands: true }], rings: [], ...(waits ? { waits } : {}) })), ...m.asks);
  asks.push(...whichOne(m, on.on.people.flatMap((p, i) => { const x = on.is.get(`P${i + 1}`); return x ? [{ id: x.ids[0], name: x.name, ...(p.is ? { is: p.is } : {}) }] : []; }), (b) => `${h.f.money(b.money!.minor, b.money!.currency)} for ${b.what}`));
  // What is wrong in its form is said, and never bent into shape.
  // Of another medicine a dose may be marked in the same sentence. Then it is named, and so is the one that stays open.
  const unsure = m.doubt && m.deeds.some((d) => d.dose !== undefined) ? [...new Set(got.acts.filter((x) => x.kind === 'doubt').map((x) => on.is.get(x.id ?? '')?.name ?? x.name ?? ''))] : [];
  // What they told about an allergy stands beside the medicine, in their own words.
  const warn = [...new Set(m.pills.filter((p) => p.known).flatMap((p) => h.never?.(p.who ? { do: 'choice', what: p.name, who: { name: p.who }, when: {}, said: `Give ${p.who} ${p.name}` } : { do: 'choice', what: p.name, when: {}, said: p.name }, p.who ? 'task' : 'own')?.warn ?? []))]; if (warn.length) m.lines.push(mustNot(warn, quiet));
  const aside = [...m.lines, m.doubt ? unsure.length ? say('doubtDoseOf', { thing: unsure.join(', ') }, quiet) : say('doubtDose', {}, quiet) : '', m.lost ? say('whichMeant', {}, quiet) : '', ...unread].filter(Boolean);
  // A day off that is settled: what has to move for it is shown before anything is written. Beside something else, on a bad day, or where nothing is in its way, it is written down like any other.
  const [free] = m.deeds; if (free?.off && !got.acts.some(isAway) && m.deeds.length === 1 && !got.hard && !asks.length && !aside.length && !m.queries.length && h.ahead) { const off = (await import('./work-said.ts')).daysOf(free.when.day!, free.when.untilDay); if (off && await h.ahead([{ name: free.what, off }]).catch(() => false)) return rest({ ...b, state: 'done', opens: 'ahead' }, () => false); }
  // Days away with what they go for: one choice, drawn before anything is saved. Where nothing gives way it is written down at once, with the money once.
  const gone_ = tripIn(got.acts, m.deeds); if (gone_) {
    const names = got.acts.map((a) => titled((a.what ?? '').trim() || said, a.who ? { name: on.is.get(a.who)?.name ?? a.who, ...(SELF.has(a.who.toLowerCase()) ? { self: true as const } : {}) } : undefined)); m.deeds.forEach((d, i) => { d.what = names[i]; delete d.money; });
    const { trip, on: for_, money } = gone_, spend = money && { minor: Math.round(money.minor * 10 ** decimals(money.currency || h.me.currency)), currency: money.currency || h.me.currency }, off = (await import('./work-said.ts')).daysOf(trip.when.day!, trip.when.untilDay); if (spend) trip.money = spend;
    const long = (d: Deed): number | undefined => { const { at, untilAt } = d.when, n = at && untilAt ? (+untilAt.slice(0, 2) * 60 + +untilAt.slice(3) - +at.slice(0, 2) * 60 - +at.slice(3) + 1440) % 1440 : 0; return n || undefined; };
    if (off && h.ahead && !got.hard && !asks.length && !aside.length && !noting && await h.ahead([{ name: trip.what, off, away: { ...(spend ? { spend } : {}), on: for_.map((d) => ({ name: d.what, day: d.when.day!, ...(d.when.untilDay ? { until: d.when.untilDay } : {}), ...(d.when.at ? { at: d.when.at } : {}), ...(long(d) ? { minutes: long(d)! } : {}), ...(d.who?.id ? { about: d.who.id } : {}) })) } }]).catch(() => false)) return rest({ ...b, state: 'done', opens: 'ahead' }, () => false);
    // Nothing gives way for it, so it is in the plan already: the days and the money once, and what stands on its own day.
    if (!asks.length && !aside.length && !got.hard && !noting) {
      const w = await written(m.deeds, h, quiet, b), at = (d: Day) => h.f.day(d, { from: h.me.today }), { day, untilDay } = trip.when, thing = [trip.what, spend && h.f.money(spend.minor, spend.currency)].filter(Boolean).join(', ');
      return rest(w.change ? { ...w, whole: true, line: [untilDay && untilDay !== day ? say('daysAway', { thing, from: at(day!), until: at(untilDay) }, quiet) : say('thing', { thing, when: at(day!) }, quiet), ...for_.map((d) => confirm([d], h, quiet))].join(' ') } : w, () => false);
    }
  }
  // One thing that was decided, and nothing beside it: what it moves is shown before anything is written. Not on a hard day, not on Notes, and not where something stands on record against it: that is said as ever.
  if (m.stated && m.deeds.length === 1 && got.acts.length === 1 && !aside.length && !asks.length && !got.hard && !answers && !got.answers && !typed && !noting) { const x = await decided(m.stated, said, h, b); if (x) return x; }
  let a: Answer = m.deeds.length ? await written(m.deeds, h, got.hard ? quiet : v, b) : b; { const [d, more] = m.deeds; if (a.change && !more && d.do === 'task' && !d.when.day && d.when.untilDay && (d.work?.n ?? 0) >= 120) a = { ...a, fits: true }; }   // hours of work with a last day: how they fit into the days can be seen
  if (aside.length) a = { ...a, whole: true, state: a.change ? 'done' : m.lines.length ? 'done' : 'kept', line: [m.doubt && !unsure.length ? '' : a.line, ...aside].filter(Boolean).join(' ') };
  // What Vidura cannot do yet may be told to the people who make it: only when nothing else was declined, on no hard day and beside no medicine. The words go nowhere before they say so themselves (hands.ts, WISHES).
  const no = got.hard ? [] : got.acts.filter((x) => x.do === 'cannot'), [wish] = no.map((x) => WISHES.find((w) => w === x.kind)); if (wish && no.every((x) => (WISHES as readonly string[]).includes(x.kind ?? '')) && got.acts.every((x) => x.medicine !== 'yes' && x.medicine !== 'unsure')) a = { ...a, wish };
  if (none && a.change) a = { ...a, leads: none.leads };
  if (m.doubt) a = { ...a, state: 'done', beside: true };
  // Is it a part of the bill or money of its own? Both are ready behind a tap.
  asks.push(...m.open.map(({ part, own, bill }): Asks => ({ text: say(part.who ? 'partOf' : 'partOfBare', { who: part.who?.name ?? '', amount: h.f.money(part.money!.minor, part.money!.currency), all: h.f.money(bill.money!.minor, bill.money!.currency), what: bill.what }, quiet).replace(/ for (?=\?)/, ''), options: [{ key: 'part', label: 'A part of it', deeds: [part] }, { key: 'apart', label: 'On its own', deeds: [own] }] })));
  const gone = got.acts.filter((x) => x.do === 'forget'); if (asks.length) { const [{ ...first }, ...next] = asks; return rest({ ...a, state: 'asking', question: { ...first, ...(next.length ? { next } : {}) } }, () => false, first.text === got.ask?.text); }
  if (gone.length) {
    const called = (x: Named) => [x.name, x.note].filter(Boolean).join(', '), { offTheList } = await import('./off-the-list.ts'), found: { g: Done; one: Named[]; clear: boolean }[] = [];
    for (const g of gone) {
      // Two of the same name are told apart by whom each is about, or by its day: two buttons never look the same (issue 136, row 40).
      const f = g.id ? on.is.get(g.id) : undefined, of = g.who ?? g.whose, one: Named[] = f ? [{ id: f.ids[0], name: f.name }] : [], words = [g.what ?? '', of ? on.is.get(of)?.name ?? of : ''].filter(Boolean).join(' ');
      // A fact first, then an entry, then what stands on a list. No medicine and no mark of a dose is wiped out by a loose word.
      for (const among of ['known', 'entry', 'open'] as const) if (!one.length) one.push(...(await h.find(words, among)).filter((n) => !n.theirs && !n.dose));
      if (one.length !== 1 || !found.some((x) => x.one.length === 1 && x.one[0].id === one[0].id && x.g.day === g.day)) found.push({ g, one, clear: one.length === 1 && (await h.bin?.(one[0].id, g.day))?.length === 1 });
    }
    // What the bin could delete goes its way, at once and with Undo (docs/decisions/243). Anything else that is forgotten does not come back, so it is asked, whoever understood it.
    // Several go together, with the one Undo of the sentence, where each is clear. Otherwise the first is dealt with and the others are named: a second question behind a deletion had an Undo of its own, and nobody saw what it took back.
    const left = new Set(found.map((x) => x.g)), all = found.every((x) => x.clear) ? found : found.slice(0, 1);
    for (const { g, one } of all) { left.delete(g); if (!one.length) { a = { ...a, line: [a.line, say('whichMeant', {}, quiet)].filter(Boolean).join(' ') }; break; } a = await offTheList(one, g.day, called, h, quiet, a); if (a.question) break; }
    return rest(a, (x) => x.do === 'forget' && !left.has(x));
  }
  // One of the answers that a question on the page offers, in other words. It is that button, and nothing else.
  const press = got.acts.find((x) => x.do === 'answer'); if (press && h.press && !a.change) { const d = await h.press(press.id!); return rest({ ...a, state: 'done', line: [a.line, d.line ?? say(d.ok ? 'noted' : 'notChanged', {}, quiet)].filter(Boolean).join(' '), ...(d.change ? { change: d.change } : {}) }, (x) => x === press); }
  const run = got.acts.filter((x) => FOCUS[x.do]); if (run.length && h.focus) {
    const f = await h.focus(run.map((x) => focusIn(x, on))), x = f.other && run.find((y) => on.is.get(y.id ?? '')?.ids[0] === f.other), over = x ? on.is.get(x.id!) : undefined;
    if (over && !a.change) return rest(await written([{ do: 'done', what: over.name, id: over.ids[0], when: past(x as Done) }], h, v, b), (y) => !!FOCUS[y.do]);
    const change = a.change ?? f.change; return rest({ ...a, state: 'done', line: [a.line, f.line].filter(Boolean).join(' '), ...(change ? { change } : {}) }, (y) => !!FOCUS[y.do]);
  }
  const own = await settings(got.acts, h, v); if (own) { const { did, ...x } = own; return rest({ ...a, ...x, state: 'done', line: [a.line, x.line].filter(Boolean).join(' '), ...(a.change ?? x.change ? { change: a.change ?? x.change } : {}) }, (y) => did.includes(y)); }
  // Asked for everything and not for one thing: that is a page, and no search with nothing in it.
  const known = (x: Done): boolean => x.do === 'ask_known' && !x.what && !x.name && !x.who && !x.id; if (got.acts.length === 1 && known(got.acts[0])) return { ...a, state: 'done', opens: 'known' };
  const queries = m.queries.filter((_, i) => !known(m.asked[i])), choice = queries.filter((q) => q.do === 'choice'), is = (x: Done) => m.queries[m.asked.indexOf(x)];
  // What was declined or not understood beside a choice is said before it.
  const beside = (x: Answer): Answer => { const more = aside.filter((y) => !x.line?.includes(y)); return more.length ? { ...x, whole: true, line: [...more, x.line].filter(Boolean).join(' ') } : x; };
  if (choice.length) { const w = m.pill ? h.never?.(choice[0]) : undefined; if (m.pill && !w?.warn.length && !w?.lifted.length && !w?.likely) return rest(beside({ ...a, state: 'done', line: say(LINE.medical, {}, plainVoice(v)) }), (x) => x.do === 'choice' && (x.medicine === 'yes' || x.id?.[0] === 'M'));   // whether to take, stop or change a medicine is weighed by a pharmacist, and only what they must not have is said here
    return rest(beside(await (await import('./answered.ts')).answerIt(choice[0], keep, h, new Mask(h.me), v, a, false, /* an investment is not picked, and what it would cost is shown all the same */ got.acts.some((x) => x.do === 'cannot' && x.kind === 'invest') ? say('invest', {}, quiet) : undefined, !!got.hard)), (x) => is(x) === choice[0]); }
  // Each question has its own answer.
  if (queries.length) { const { answersTo } = await import('./road-answers.ts'); for (const q of queries) { const { show = [] } = a; a = told(a, await answersTo([q], answers ? `${keep} (${answers.with})` : keep, queries.length > 1 ? m.medicine.filter((n) => n === q.what) : m.medicine, on.on.medicines, h, v, a)); if (a.show && show !== a.show) a = { ...a, show: [...new Set([...show, ...a.show])] }; } return rest(a, (x) => queries.includes(is(x))); }
  if (has('plan_now')) return rest({ ...a, state: 'done', opens: 'whatNow' }, (x) => x.do === 'plan_now');
  // Something that Vidura should have done and did not: what happened is looked up on this device, under the answer (engine, answers/wrong.ts). A medicine too, because it is said only what rang. "Should I take it now?" in the same sentence is answered first, and never left out.
  const helps = has('help'), helped = (x: Done) => x === helps; if (helps?.what === 'fault') return rest({ ...a, state: 'done', line: [a.line, say('whatWrong', {}, quiet)].filter(Boolean).join(' '), opens: 'wrong', of: on.is.get(helps.id ?? '')?.ids[0] }, helped);
  // Beside a remark ("I have been tired. I want to keep an eye on my health.") the wish is answered as well, and not only kept.
  const about = ABOUT_LIFE[helps?.what?.trim().toLowerCase() ?? ''], topic = about ? { about } : {}; if (helps && !got.hard && got.acts.length > 1 && got.acts.every((x) => /^(?:help|words|log|note|remember)$/.test(x.do))) return rest({ ...a, state: 'done', line: [a.line, say('couldSay', {}, quiet)].filter(Boolean).join(' '), opens: 'could', ...topic }, (x) => helped(x) && x.what !== 'privacy');
  if (helps?.what === 'privacy' && !a.line) return rest({ ...a, state: 'done', line: say('whoSees', {}, quiet) }, helped);
  if (has('help') && !a.line) return rest({ ...a, state: 'done', line: say('couldSay', {}, quiet), opens: 'could', ...topic }, helped);
  return rest(a.line ? a : { ...a, line: answers ? say('stillUnclear', { thing: answers.with }, quiet) : say('kept', {}, quiet) }, (x) => !!got.hard && x.do === 'help');   // on a hard day what was done is enough
}
/** What is no deed, and can be left out beside something else. */
const LATER = new Set<Done['do']>(['undo', 'forget', 'focus', 'focus_end', 'focus_more', 'worked', 'work_hours', 'app', 'week_was', 'answer', 'choice', 'ask_records', 'ask_words', 'ask_known', 'plan_now', 'help']);
/** What was not done, as a thing to do. */
function undone(x: Done, on: OnRoad, h: Hands): string {
  const is = (x.what ?? x.name ?? on.is.get(x.id ?? '')?.name ?? '').trim(), name = is && `“${is}”`; if (x.do === 'help') return x.what === 'fault' ? 'look up what went wrong' : x.what === 'privacy' ? 'say who sees what you write' : 'show what I can do'; if (x.do.startsWith('ask_')) return name ? `answer your question about ${name}` : x.do === 'ask_known' ? 'show what I know about you' : 'answer your question';
  return x.do === 'answer' ? `answer with ${name}` : x.do === 'plan_now' ? 'say what comes next' : x.do === 'forget' ? `forget ${name || 'that'}` : x.do === 'choice' ? `weigh ${name || 'that'}` : x.do === 'work_hours' ? x.time ? `note the hours ${h.f.clock(x.time)} to ${h.f.clock(x.end!)}` : 'note the longest day of work' : x.do === 'week_was' ? 'look at that week' : name || 'the focus';
}
/** Something was done and something was asked in one sentence: both are said, or nobody sees which dose was marked. */
const told = (did: Answer, x: Answer): Answer => (did.line && x.line !== did.line ? { ...x, line: [did.line, x.line].filter(Boolean).join(' ') } : x);
/** Money between them and somebody whose name two people have: it is on nobody's account until they say whose, and it is never said to be. Two of the very same name are told apart by what they are. */
function whichOne(m: Made, people: { id: string; name: string; is?: string }[], bill: (b: Deed) => string): Asks[] {
  const of = (d: Deed) => { const n = d.who && !d.who.id && !d.who.self && (d.do === 'lend' || d.do === 'borrow' || d.back === 'yes') ? fold(d.who.name) : '', all = n ? people.filter((p) => fold(p.name) === n || fold(p.name).startsWith(`${n} `)) : []; return all.length > 1 && all.filter((p) => fold(p.name) === n).length !== 1 ? all.slice(0, 4) : []; };
  const ask = (d: Deed, more: string, ways: [string, Deed][]): Asks => { const all = of(d), called = (p: (typeof all)[number]) => (p.is && all.some((q) => q !== p && q.name === p.name) ? `${p.name}, ${p.is}` : p.name); return { text: `Which ${d.who!.name}?${more}`, options: all.flatMap((p) => ways.map(([how, y]) => ({ label: `${called(p)}${how}`, deeds: [{ ...y, who: { id: p.id, name: p.name } }] }))).map((o, i): Option => ({ key: `w${i + 1}`, ...o })) }; };
  const all = m.deeds.filter((d) => of(d).length), open = m.open.filter((x) => of(x.own).length); m.deeds = m.deeds.filter((d) => !all.includes(d)); m.open = m.open.filter((x) => !open.includes(x));
  return [...all.map((d) => ask(d, '', [['', d]])), ...open.map((x) => ask(x.own, ` Is it a part of the ${bill(x.bill)}?`, [[', a part of it', x.part], [', on its own', x.own]]))];
}
/** A payment that comes again and is on record already is not filed once more: two salaries make a purchase fit that does not (#96). The same one is only said back, and another sum is asked. What else was said is filed meanwhile. */
async function againPaid(m: { deeds: Deed[] }, h: Hands, v: Voice): Promise<{ kept?: string; question?: Asks }> {
  const x = (await import('./said-again.ts')).saidAgain(m.deeds, h, v); if ('deeds' in x) { m.deeds = x.deeds; return {}; }
  m.deeds = x.rest; return 'kept' in x ? { kept: x.kept } : { question: x.question };
}
/** What they have decided, drawn with what it moves. Undefined: nothing gives way for it, and it is written down at once. No model is asked and nothing is advised. */
async function decided(x: Stated, said: string, h: Hands, base: Answer): Promise<Answer | undefined> {
  if (!h.stated || h.me.unweighed || h.me.inCare || h.never?.({ do: 'choice', what: x.what, ...(x.plain.who ? { who: x.plain.who } : {}), when: {}, said: x.what }, 'task')?.warn.length) return undefined;
  const s = await h.stated(x); if (!s) return undefined; if ('line' in s) return { ...base, state: 'choosing', line: s.line };
  return { ...base, state: 'asking', question: { text: say('whichGives', {}, plainVoice({ address: h.me.address, lang: 'en' })), options: s.among.map((t, i) => ({ key: `o${i + 1}`, label: t.name, gives: { id: t.id, choice: { do: 'choice', what: x.what, when: x.plain.when, said }, stated: x } })) } };
}
/** "Make it a task", under a sentence that no AI will read: the words stand on the list as they are. Nobody reads a day or an hour out of them. */
export async function asItStands(said: string, h: Hands): Promise<Answer> { const v: Voice = { address: h.me.address, lang: 'en' }; return written([{ do: 'task', what: blank(said, h.me.cleared), when: {} }], h, v, nothing(blank(said, h.me.cleared))); }
/** The last thing, or exactly this one after a tap. Where something else was said since, the older thing is named first, and nothing goes back before the yes. */
async function takenBack(h: Hands, v: Voice, yes?: string): Promise<Pick<Answer, 'line' | 'state' | 'question'>> {
  const u = await h.undo(yes), quiet = plainVoice(v); if (u.is === 'doubt') return { state: 'asking', question: { text: say('undoThis', { thing: u.what, day: u.day === h.me.today ? h.f.clock(u.clock) : `${h.f.day(u.day, { from: h.me.today })}, ${h.f.clock(u.clock)}` }, quiet), options: [{ key: 'undo', label: say('takeItBack', {}, v), undo: u.change }, { key: 'leave', label: say('leaveIt', {}, v), stands: true }] } };
  return { state: 'done', line: u.is === 'forgotten' ? say('undoForgotten', {}, quiet) : u.line ?? (u.is === 'nothing' ? say('nothingToUndo', {}, quiet) : u.what ? say('undoneThing', { thing: u.what }, quiet) : say('undone', {}, quiet)) };
}
/** A button that was said and not tapped. It is the same button, and what comes of it belongs to this sentence. */
async function replied(o: Option, r: Replying, h: Hands, v: Voice, base: Answer): Promise<Answer> {
  if (needsTap(o)) return { ...base, state: 'done', line: say('needsTap', {}, plainVoice(v)) };
  return { ...await tapped(o, r.said, h, r.change), keep: base.keep, answers: true };
}
/** A button was tapped. It does what stands on it and nothing is read again. */
export async function tapped(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  const v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), base = nothing(blank(said, h.me.cleared));
  if (o.stands) return { ...base, state: 'done', line: say('noted', {}, quiet) };
  if (o.goes) return read(said, h, undefined, undefined, {}, o.goes);
  if (o.undo) return { ...base, ...await takenBack(h, v, o.undo) };
  // Which fund gives way was chosen: it is marked, and the choice that waited for it is weighed.
  if (o.gives) { const { id, choice, line, stated } = o.gives, change = await h.givesWay(id), a = stated ? await decided(stated, said, h, base) ?? await written([stated.plain], h, v, base) : await (await import('./answered.ts')).answerIt(choice, said, h, new Mask(h.me), v, base, false, line); return { ...a, ...(change && !(stated && a.change) ? { change } : {}) }; }
  if (o.shares) return { ...await (await import('./shelf-said.ts')).shared(o.shares, h, v, base), ofGroup: true };
  if (o.leads) return { ...(await import('./shelf-said.ts')).toldNotIn(o.leads, h, v, base), ofGroup: true };
  if (o.nobody) for (const g of h.shelves?.all ?? []) if (!g.over) await h.shelves!.unmet(g.id, o.nobody, 'none');
  if (o.deeds?.length) {
    if (o.deeds.every((d) => d.do === 'delete')) return (await import('./off-the-list.ts')).tappedOff(o, h, quiet, base);
    // What a button puts in the place of a payment may be stopped, paid or of another sum by now.
    const now = { deeds: o.deeds }, x = o.deeds.some((d) => d.repeat && d.money) ? await againPaid(now, h, v) : {}; if (x.question) return { ...base, state: 'asking', question: x.question }; if (x.kept) return { ...base, state: 'done', line: x.kept };
    return written(now.deeds, h, v, base, o.instead ? before : undefined);
  }
  // A question of a version before this one, that would have gone on asking by rules that are gone. Nothing is guessed, and that is said.
  return { ...base, line: say('sayOnceMore', {}, quiet) };
}
/** One change with one Undo, and the line that says what it was. What is forgotten leaves no change behind it, and it is gone all the same. */
async function written(deeds: Deed[], h: Hands, v: Voice, base: Answer, instead?: string): Promise<Answer> {
  const done = await h.commit(deeds, instead), quiet = plainVoice(v); const planned = deeds.every((d) => d.do === 'plan_day' || d.do === 'plan_week');
  // What did not fit is said with what did.
  if (planned && !done.cannot) return { ...base, state: 'done', deeds, ...(done.change ? { change: done.change, opens: 'planned' as const } : {}), line: [done.left ? say('placedNotAll', { n: `${done.placed ?? 0}`, left: `${done.left}` }, v) : done.placed ? say('placed', { n: `${done.placed}` }, v) : done.unknown ? '' : say('nothingToPlace', {}, v), done.unknown === 1 ? say('noLengthOne', {}, v) : done.unknown ? say('noLengthMore', { n: `${done.unknown}` }, v) : ''].filter(Boolean).join(' ') };
  if (!done.change && deeds.every((d) => d.do === 'words')) return { ...base, state: 'done', deeds, line: say('kept', {}, quiet) }; if (done.cannot && deeds.some((d, i) => !d.dose && !done.cannot!.includes(i)) && done.cannot.every((i) => deeds[i].dose)) { const rest = await written(deeds.filter((d) => !d.dose), h, v, base, instead); return { ...rest, whole: true, line: [rest.line, say('doseStays', { thing: deeds[done.cannot[0]].what }, quiet)].filter(Boolean).join(' ') }; }   // of one medicine all that was said is done, or nothing, and the rest of the sentence is filed
  if (done.cannot || (!done.change && !deeds.every((d) => d.do === 'forget'))) return { ...base, line: done.same || !deeds.every((d) => d.dose) ? done.same ? say('standsSo', {}, quiet) : ((thing) => (thing ? say('notChangedOf', { thing }, quiet) : say('notChanged', {}, quiet)))(deeds[done.cannot?.[0] ?? 0].what) : say('doseStays', { thing: deeds[done.cannot?.[0] ?? 0].what }, quiet), ...(done.same && deeds.length === 1 && deeds[0].id ? { same: deeds[0].id } : {}) };   // `same`: the next "No, …" is still about it
  const a: Answer = { ...base, state: 'done', deeds, ...(done.change ? { change: done.change } : {}) };
  // What stands on record against something that was just filed is said with it.
  const warn = [...new Set(deeds.filter((d) => (d.do === 'task' || d.do === 'event') && !d.dose).flatMap((d) => h.never?.({ do: 'choice', what: d.what, ...(d.who ? { who: d.who } : {}), when: {}, said: d.what }, 'task')?.warn ?? []))];
  // What was put right reached the one and not what else was said with it, and of work in pieces one piece was moved: both are said as they are.
  if (done.opened?.length === deeds.length) return { ...a, line: say('openAgain', { things: done.opened.join(', ') }, quiet) };
  if (done.rest?.length) return { ...a, line: say('correctedPart', { now: done.now ?? '', rest: done.rest.map((t) => `“${t}”`).join(', ') }, quiet) };
  const said = done.days ? deeds.map((d, i) => (done.days![i] ? { ...d, when: { ...d.when, day: done.days![i] } } : d)) : deeds, own = (done.stands ?? []).flatMap((x, i) => (x === undefined ? [] : [x, ...(deeds[i].but ? [butNot(deeds[i], h, quiet)] : [])])), rest = own.length ? said.filter((_, i) => done.stands![i] === undefined) : said;
  // Of a medicine it is read back from the records what rings now.
  return { ...a, ...(own.length && !deeds.every((d) => !d.dose || (d.do === 'task' && !d.needed)) ? { whole: true as const } : {}), line: [done.part && deeds.length === 1 ? [partLine(done.part, h, v), ...(done.untold === undefined ? [] : [notTold(done.untold, v)])].join(' ') : rest.length || !own.length ? confirm(rest, h, own.length ? quiet : v, done.untold) : '', ...own, done.had && done.untold === undefined ? say('wasAt', { when: whenText(done.had, h) }, quiet) : '', done.stays ? say('staysToo', { when: whenText(done.stays, h) }, quiet) : '', done.told ? say('bankHasIt', { amount: h.f.money(done.told.n, done.told.unit) }, quiet) : '', done.settled ? open(done.settled, h, quiet) : '', warn.length ? mustNot(warn, quiet) : ''].filter(Boolean).join(' ') };
}
/** What is still open between them, once somebody has paid back. */
function open(x: { who: string; left: number; unit: string; mine?: true }, h: Hands, v: Voice): string { const amount = h.f.money(Math.abs(x.left), x.unit), theirs = x.left > 0 !== !!x.mine; return x.left === 0 ? say('nothingOpen', { who: x.who }, v) : say(x.left < 0 ? (theirs ? 'owedToYou' : 'youOwe') : theirs ? 'stillOwes' : 'youStillOwe', { who: x.who, amount }, v); }
/** A focus, or hours that went into something (#191). `n` is in minutes, unless its unit says hours. */
const FOCUS: Partial<Record<Done['do'], FocusSaid['do']>> = { focus: 'begin', focus_end: 'end', focus_more: 'more', worked: 'spent' };
function focusIn(a: Done, on: OnRoad): FocusSaid {
  const of = a.id ? on.is.get(a.id) : undefined, name = (a.what ?? of?.name ?? '').trim(), n = a.n === undefined ? undefined : Math.round(a.n * (a.unit?.trim().toLowerCase()[0] === 'h' ? 60 : 1));
  return { do: FOCUS[a.do]!, ...(name ? { name } : {}), ...(of ? { thing: of.ids[0] } : {}), ...(a.day ? { day: a.day } : {}), ...(a.time ? { time: a.time } : {}), ...(a.end ? { end: a.end } : {}), ...(n && n > 0 ? { minutes: n } : {}) };
}
/** What is no record of a day: their hours of work, what an app is to them, and which week stood out. The names of apps stay here: the word comes back from the model and is found on the device. */
async function settings(acts: Done[], h: Hands, v: Voice): Promise<Pick<Answer, 'line' | 'change' | 'opens' | 'week'> & { /** What it was about. */ did: Done[] } | undefined> {
  const quiet = plainVoice(v), a = acts.find((x) => x.do === 'work_hours' || x.do === 'app' || x.do === 'week_was'); if (!a) return undefined;
  if (a.do === 'work_hours' && h.worksAt) {
    const all = acts.filter((x) => x.do === 'work_hours'), set = all.filter((x) => x.time), cap = all.find((x) => !x.time), most = cap && Math.round(cap.n! * (cap.unit?.trim().toLowerCase()[0] === 'm' ? 1 : 60)); const did = [...set.slice(0, 2), ...(cap ? [cap] : [])]; if (!set.length) return { ...await h.atMost!(most!), did };
    const m = await import('./work-hours.ts'), of = (x: Done) => ({ at: x.time!, minutes: (Date.parse(`2026-01-01T${x.end}:00Z`) - Date.parse(`2026-01-01T${x.time}:00Z`) + 864e5) % 864e5 / 6e4 }), on = (set[0].on ?? []).filter((d) => d < 7), w = { on: on.length ? on : [1, 2, 3, 4, 5], ...of(set[0]), ...(set[1] ? { more: of(set[1]) } : {}) };
    // One sentence is one change. A limit that cannot be stays out of it, and the line says so.
    if (h.hoursFor) {
      // Days that were named are those days. One day alone, with nothing that says "each week", cannot be told from a beginning: then it is that day only, and the line says so (docs/decisions/257).
      const once = (x: Done): boolean => !!x.until || (!!x.day && !x.from && !x.every && (!x.on?.length || (x.on.length === 1 && x.on[0] === dow(x.day)))), some = set.filter(once), days = (x: Done) => x.on?.filter((d) => d < 7) ?? [], begins = (x: Done): Day | undefined => [x.from ?? x.day].find((d) => !!d && d > h.me.today), ever = set.filter((x) => !once(x)), rule = ever.filter((x) => begins(x) === begins(ever[0])).slice(0, 2), from = ever[0] && begins(ever[0]);
      // Usual hours that begin on a later day leave the days until then as they are. Of two beginnings in one sentence the second is named as left.
      const usual = rule[0] && { ...m.usualFrom({ on: days(rule[0]), ...of(rule[0]) }, rule[1] && { on: days(rule[1]), ...of(rule[1]) }), ...(from ? { from } : {}) };
      const keep = most !== undefined && !!usual && most >= (usual.more?.on && !usual.more.on.some((d) => usual.on.includes(d)) ? Math.max(usual.minutes, usual.more.minutes) : usual.minutes + (usual.more?.minutes ?? 0)) && most <= 1440, r = await h.hoursFor(some.map((x) => ({ from: x.day ?? x.from ?? h.me.today, until: x.until ?? x.day!, ...(days(x).length ? { on: days(x) } : {}), ...of(x) })), usual, keep ? most : undefined), all = [...some, ...rule, ...(cap ? [cap] : [])]; if (!r) return { did: all, line: say('notChanged', {}, quiet) };
      return { did: all, change: r.change, line: [usual ? m.hoursLine(usual, h.f.clock, v, from && h.f.day(from, { from: h.me.today }), !!h.me.hours) : '', m.onlyLine(r, h.f, h.me.today), most === undefined ? '' : (await h.atMost!(most)).line].filter(Boolean).join(' ') };
    }
    const can = most !== undefined && most >= w.minutes + (w.more?.minutes ?? 0) && most <= 1440, change = await h.worksAt(w, can ? most : undefined); if (!change) return { did, line: say('notChanged', {}, quiet) };
    // Hours for some days alone have no place yet: they are the usual ones now, and that is said.
    const few = set.slice(0, 2).find((x) => x.until);
    return { did, change, line: [m.hoursLine(w, h.f.clock, v), most === undefined ? '' : (await h.atMost!(most)).line, few ? say('nowUsual', { when: `until ${h.f.day(few.until!, { from: h.me.today })}` }, quiet) : ''].filter(Boolean).join(' ') };
  }
  if (a.do === 'app' && h.appIs && h.apps) { const is = h.apps().filter((x) => fold(x.name) === fold(a.what!)), as = a.kind as 'takes' | 'useful' | 'none'; if (!is.length) return { did: [a], line: say('noSuch', { thing: a.what! }, quiet) }; return { did: [a], change: await h.appIs({ ids: is.map((x) => x.id), as }), line: (await import('./app-said.ts')).appLine({ name: is[0].name, as }) }; }
  if (a.do === 'week_was' && h.differs) {
    const mondays: Day[] = [], first = addDays(a.day!, -((dow(a.day!) + 6) % 7)); for (let d = first; d <= a.until! && mondays.length < 60; d = addDays(d, 7)) if (addDays(d, 6) < h.me.today) mondays.push(d);
    const x = mondays.length ? await h.differs(mondays) : { why: 'empty' as const }; return 'day' in x ? { did: [a], line: x.line, opens: 'different', week: x.day } : { did: [a], line: x.why === 'none' ? 'Nothing stood out then.' : x.why === 'few' ? 'There is too little on record from before that to say what is usual.' : 'Nothing is on record of that time.' };
  }
  return { did: [a], line: say('notMine', {}, quiet) };
}
