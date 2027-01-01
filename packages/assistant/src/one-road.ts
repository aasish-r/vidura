// The one road (#192): the model understands the sentence, and this file turns its acts into deeds. Code checks the form, does the sums and says what was done. Nothing here looks at the words of the sentence,
// but for the two things that stay: what is under the lock is blanked before anything leaves, and where no model can be reached the help page still opens.
import { addDays, type Clock, counted, type Day, dow, fold, wall } from '@vidura/core';
import { asMedicine, cardRow, type Done, type Heard, heard, worked } from './acting.ts';
import { ABOUT, type Deed, type Query, WAYS, type When, type Who } from './acts.ts';
import { decimals, parseMeasure } from './amounts.ts';
import { confirm, notTold, partLine, plainVoice, ringsSay, whenText } from './confirm.ts';
import { amiss } from './figures.ts';   // here and not fetched: a sentence with a sum has to go through where no file can be had any more
import { WISHES } from './hands.ts';
import type { Answer, Asks, FocusSaid, Hands, MustNot, Named, OnRoad, Option, Took, Why } from './hands.ts';
import { jobs } from './jobs.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { medicineAct, type MedicineAct } from './medicine-act.ts';
import { dangerAlone } from './no-connection.ts';
import { given } from './road.ts';
import { blank, sealed } from './secrets.ts';
import { care, neverLine, nothing, secretStop, without } from './shared.ts';
import { actsOf, ofAButton, type Typed } from './typed.ts';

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
interface Made { deeds: Deed[]; cards: MedicineAct[]; queries: [Query, Done][]; medicine: string[]; /** The medicines on the card, by name, and for whom each is. */ pills: { name: string; who: string; /** They are on record. Of somebody who is not, nothing was told, and what one must not have oneself is not said of them. */ known: boolean }[]; lines: string[]; lost: boolean; doubt: boolean; /** What came or is owed beside a payment, and the model did not say whether it is a part of it. It is asked, and the rest is filed meanwhile. */ open: { part: Deed; own: Deed; bill: Deed }[] }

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
/** So many minutes after an hour of the clock. */
const later = (at: Clock, n: number): Clock => { const m = (+at.slice(0, 2) * 60 + +at.slice(3) + n) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` as Clock; };
const past = (a: Done): When => ({ ...(a.day ? { day: a.day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : {}) });

/** The deeds of one answer. `on`: what each sign stands for. */
function made(got: Heard, on: OnRoad, said: string, h: Hands, v: Voice): Made {
  const out: Made = { deeds: [], cards: [], queries: [], medicine: [], pills: [], lines: [], lost: false, doubt: false, open: [] }, quiet = plainVoice(v), lose = () => { out.lost = true; }, shares: { d: Deed; at: number; said: boolean }[] = [];
  const who = (x: string | undefined): Who | undefined => { if (!x) return undefined; const p = on.is.get(x); return p ? { name: p.name, id: p.ids[0] } : SELF.has(x.trim().toLowerCase()) ? { name: x, self: true } : { name: x }; };   // "No, that is me": nobody new is called "Me"
  // "No, ten", with no sign, about a medicine that was said last: it goes onto its card, as with the sign.
  const last = h.me.last, pill = last?.medicine ? [...on.is].find(([k, x]) => k[0] === 'M' && (x.ids.includes(last.id) || x.name === last.name))?.[0] : undefined;
  // The 15th and the 30th of every month are two of them, each with its own days, and neither is lost. A medicine says on its card what fits no field.
  for (const raw of got.acts.flatMap((x) => (x.every === 'month' && (x.on?.length ?? 0) > 1 && !x.do.startsWith('med_') ? x.on!.map((d) => ({ ...x, on: [d] })) : [x]))) {
    const a = raw.do === 'correct' && !raw.id && pill ? asMedicine({ ...raw, id: pill }) : raw; if (a.do === 'correct' && !a.id && last?.medicine) { lose(); continue; }
    const what = (a.what ?? '').trim(), of = a.id ? on.is.get(a.id) : undefined, w = who(a.who ?? a.whose), whose = w ? { who: w } : {}, ahead = a.remind === undefined ? {} : { ahead: a.remind };
    const sum = a.sum === undefined ? undefined : worked(a.sum), currency = a.currency ?? /* a payment that is put right stays in its own money */ (a.do === 'correct' && !a.id ? h.me.last?.in : undefined) ?? h.me.currency, money = sum === undefined ? {} : { money: { minor: Math.round(sum * 10 ** decimals(currency)), currency } }, measured = a.n === undefined ? undefined : parseMeasure(`${a.n} ${a.unit ?? ''}`.trim()), measure = measured ? { measure: measured } : {}, long = measured?.unit === 'min' ? { work: measured } : {}, deep = a.kind === 'work' ? { concentrate: true as const } : {};
    if (a.id && !of) { lose(); continue; }
    if (MONEY.has(a.do)) {
      // Their own share of what somebody else paid was never handed to them, and somebody else's share of what came in is not theirs to keep: both are owed, and no account gets that sum.
      const mineToGive = a.do === 'borrow' && a.kind === 'share' && !a.every;
      const back = !a.every && w && (a.do === 'spend' || a.do === 'receive') ? { back: a.kind === 'back' ? 'yes' as const : a.kind === 'apart' || a.kind === 'share' ? 'no' as const : 'unsaid' as const } : {};
      const d: Deed = { do: a.do as 'spend', what, ...whose, ...money, ...back, ...((a.kind === 'owed' && (a.do === 'lend' || a.do === 'borrow')) || mineToGive ? { owes: true as const } : {}), ...(mineToGive && got.acts.some((x) => x.do === 'receive' && !x.every && (worked(x.sum ?? '') ?? 0) >= (sum ?? 0)) ? { part: true as const } : {}), ...(of ? { on: { id: of.ids[0], name: of.name } } : {}), when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, ...rhythm(a) };
      if ((a.do === 'lend' || a.do === 'receive') && !a.every && !/^(?:apart|owed|back)$/.test(a.kind ?? '')) shares.push({ d, at: out.deeds.length, said: a.kind === 'share' }); else out.deeds.push(d); continue; }
    if (ASKS.has(a.do)) { if (of && a.id![0] === 'M') out.medicine.push(of.name); out.queries.push([{ do: a.do as Query['do'], what: a.do === 'choice' ? what || said : of?.name ?? what, ...(a.do === 'choice' ? { ...(of ? { of: of.ids[0] } : {}), way: (WAYS as readonly string[]).includes(a.kind ?? '') ? a.kind as Query['way'] : 'go' as const, ...(a.kind === 'eat' ? { eats: true as const } : {}), ...long, ...(a.until && !a.day && !a.time ? { last: true as const } : {}) } : {}), ...((ABOUT as readonly string[]).includes(a.kind ?? '') ? { about: a.kind as Query['about'] } : a.do === 'ask_records' ? { about: 'open' as const } : {}), ...whose, ...money, when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, said }, raw]); continue; }
    if (a.do.startsWith('med_')) { medicine(a, got, of, on, h, out); continue; }
    // What is moved or put right keeps the day it has, unless another one was said: the record knows it, and here nobody does.
    const day = a.do === 'move' || a.do === 'correct' ? a.day : next(a, h), when: When = { ...(day ? { day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : a.do === 'event' && a.time && long.work?.n && long.work.n < 1440 ? { untilAt: later(a.time, long.work.n) } : {}), ...(a.until ? { untilDay: a.until } : {}) };
    // Another aim for a goal that has one puts that one right. Where it has none yet, this is the first, and its day is asked for.
    const aim = (of?.goal || of?.aim) && (a.do === 'goal' || a.do === 'correct') && !a.every && (sum !== undefined || a.n !== undefined || (!!of.goal && !of.aim && !!(a.until ?? a.day))) ? of : undefined;
    if (aim) { const till = a.until ?? a.day; out.deeds.push(aim.aim ? { do: 'correct', what: '', id: aim.ids[0], ...money, ...measure, when: till ? { untilDay: till } : {} } : { do: 'goal', what: aim.name, ...money, ...measure, when: till ? { untilDay: till } : {} }); continue; }
    switch (a.do) {
      // A sum on something to come stands in its title, where it is read. An event does not say which way the money goes, so nothing is planned to leave.
      case 'task': case 'event': out.deeds.push({ do: a.do, what: `${titled(what || said, w)}${'money' in money && !a.every ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, ...whose, ...(a.do === 'task' || a.every ? money : {}), ...(a.do === 'task' && !a.every ? { ...long, ...deep } : {}), when, ...rhythm(a), ...ahead }); break;   // "14 hours" is how long it takes, or half an hour would be kept for it
      // "Yoga every Monday except on the 28th": what is dropped on a day is what this sentence has just begun, so that day is not one of its days.
      case 'move': case 'done': case 'drop': { const begun = a.do === 'drop' && !of && a.day ? out.deeds.findLast((d) => (d.do === 'task' || d.do === 'event') && !!d.repeat && d.what.toLowerCase() === titled(what, w).toLowerCase()) : undefined; if (begun) { begun.but = [...begun.but ?? [], [a.day!, a.until ?? a.day!]]; break; }
        const d: Deed = { do: a.do, what: of?.name ?? what, ...(of ? { id: of.ids[0] } : {}), ...money, when: a.do === 'move' ? when : { ...past(a), ...(a.do === 'drop' && a.until ? { untilDay: a.until } : {}) }, ...(a.do === 'move' ? rhythm(a) : {}), ...ahead }; if (of || a.do === 'done') out.deeds.push(d); else lose(); break; }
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
        const theirs = w && !w.self ? w.name : undefined, still = h.me.noMedicines || (got.ask && !got.sure) /* then it asks that itself */ ? [] : on.on.medicines.filter((m) => m.times.length && m.whose === theirs && fold(m.name.split(',')[0]) === fold(what));
        for (const m of still) out.lines.push(say('stillRings', { name: `${m.whose ? `${m.whose}'s ` : ''}${m.name}`, at: m.times.map((t) => h.f.clock(t)).join(' and ') }, quiet));
        out.deeds.push({ do: 'remember', what: `Must not have ${what}`, ...whose, when: {} }); break; }
      case 'note': case 'words': out.deeds.push({ do: a.do, what: `${titled(what || said, w)}${'money' in money ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, when: {} }); break;
      case 'correct': {
        // The thing it is about is named and nothing of it changes: the money that was told just now is for that one.
        if (of && a.id![0] !== 'M' && h.me.last?.in && !of.ids.includes(h.me.last.id) && !w && sum === undefined && a.n === undefined && !a.day && !a.time && (!what || fold(what) === fold(of.name))) { out.deeds.push({ do: 'correct', what: '', id: h.me.last.id, on: { id: of.ids[0], name: of.name }, when: {} }); break; }
        const id = of?.ids[0] ?? h.me.last?.id; if (id) out.deeds.push({ do: 'correct', what, id, ...whose, ...money, ...measure, ...deep, when, ...rhythm(a) }); else lose(); break; }
      case 'plan_day': case 'plan_week': out.deeds.push({ do: a.do, what, when: { day: a.day ?? h.me.today } }); break;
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
/** So many minutes before its hour a dose can be the one that was taken, as on its row in the day. */
const EARLY = 240;
/** A dose that was taken or left out goes to the turn it belongs to. What is set, changed or stopped goes onto the card. Doubt marks nothing. */
function medicine(a: Done, got: Heard, of: { ids: string[]; name: string } | undefined, on: OnRoad, h: Hands, out: Made): void {
  if (a.do === 'med_doubt') { out.doubt = true; return; }
  if (a.do !== 'med_taken' && a.do !== 'med_missed') {
    const row = cardRow(a, got, h.me.today), who = row?.who as string | undefined, card = row && medicineAct({ ...row, ...(who ? { who: on.is.get(who)?.ids[0] ?? (SELF.has(who.toLowerCase()) ? 'me' : who) } : {}) }); if (!card) return;
    // Left out or stopped, and no medicine of that name is on record or in this sentence: there is nothing to end, and a card for a new one would ring for what they do not take.
    const name = (x: string) => x.trim().toLowerCase(), is = card.ref || card.how === 'set' || card.how === 'change' || (!!card.name && ((h.me.medicines ?? []).some((m) => name(m.name) === name(card.name!) || name(m.name).endsWith(`s ${name(card.name!)}`)) || got.acts.some((x) => x.do === 'med_set' && !x.id && name(x.name ?? '') === name(card.name!)))); if (is) { out.cards.push(card); if (card.how === 'set' || (card.how === 'change' && (card.name || who))) out.pills.push({ name: card.name ?? of?.name ?? '', who: who && !SELF.has(who.toLowerCase()) ? on.is.get(who)?.name ?? who : '', known: !who || on.is.has(who) || [...on.is].some(([k, x]) => k[0] === 'P' && x.name.toLowerCase() === who.toLowerCase()) }); } else out.lost = true; return;
  }
  if ((a.times?.length ?? 0) > 1) { for (const t of a.times!) medicine({ ...a, times: [t] }, got, of, on, h, out); return; }   // both of its hours were said, and one alone would leave the other open
  const whose = a.whose ?? a.who, theirs = !of && whose && !SELF.has(whose.toLowerCase()) ? on.is.get(whose)?.name ?? whose : '', bare = a.name?.trim() ?? '', name = of?.name ?? (bare && theirs ? `${theirs}'s ${bare}` : bare), left = a.do === 'med_missed' ? { left: true as const } : {}, many = a.n !== undefined && a.n > 1 ? { many: a.n } : {}, day = a.day ?? h.me.today, at = a.times?.[0] ?? a.time; if (!name) { out.lost = true; return; }
  const mine = of && day === h.me.today ? (h.me.medicines ?? []).filter((m) => of.ids.includes(m.id) || m.name.toLowerCase() === of.name.toLowerCase()).flatMap((m) => m.doses ?? []).sort((x, y) => (x.at < y.at ? -1 : 1)) : [], min = (x: string) => Date.parse(`${x.slice(0, 16)}:00Z`) / 6e4, said = min(at ? wall(day, at) : h.me.now), now = min(a.time ? wall(day, a.time) : h.me.now);
  // The hour that they name has its mark: it is that one, and never another one that is open. The tablet of the morning that was missed would stand there as taken.
  const has = a.do === 'med_taken' && a.times?.length ? mine.find((d) => d.took && d.at.slice(11, 16) === at) : undefined; if (has) { out.lines.push(say('marked', { dose: `${name}, ${h.f.clock(has.at)}`, time: h.f.clock(has.took!) }, { address: '', lang: 'en' })); return; }
  // Somebody else's that is on no list bears their name, or it would mark one's own of the same name.
  // The hour they said, or else the one that is nearest to now. Which it was stands in the line, with Undo. One that is far ahead is not marked by a word about now: the tablet of the evening would fall silent.
  const open = mine.filter((d) => !d.took), fits = open.filter((d) => !!a.times?.length || (a.do === 'med_missed' && !!a.time) || min(d.at) - now <= (a.do === 'med_missed' ? 0 : EARLY)), turn = [...fits].sort((x, y) => Math.abs(min(x.at) - said) - Math.abs(min(y.at) - said))[0];
  if (!turn && mine.length) {
    const quiet: Voice = { address: '', lang: 'en' }, took = mine.findLast((d) => d.took), next = open[0];
    if (a.do === 'med_taken' && took && now - min(took.took!) <= EARLY) { out.lines.push(say('marked', { dose: `${name}, ${h.f.clock(took.at)}`, time: h.f.clock(took.took!) }, quiet)); return; }   // said twice, it is one
    if (next) out.lines.push(say('todayAt', { at: h.f.clock(next.at) }, quiet));
    // Marked as taken, and now "I did not take it": the newest word is about that one, and the mark goes.
    const marked = a.do === 'med_missed' && !a.times?.length ? mine.findLast((d) => d.took && min(d.at) <= now) : undefined; if (marked) { out.lines.pop(); out.deeds.push({ do: 'log', what: name, dose: name, ...left, turn: { id: marked.id, at: marked.at }, picked: true, when: { day } }); return; }
    // Told as forgotten before its hour, it is the one of the day before.
    if (a.do === 'med_missed' && !a.day) { out.deeds.push({ do: 'log', what: name, dose: name, ...left, when: { day: addDays(day, -1) } }); return; }
  }
  out.deeds.push({ do: 'log', what: name, dose: name, ...left, ...many, ...(!turn && mine.length && !a.times?.length && a.do === 'med_taken' ? { another: true as const } : {}), ...(turn ? { turn: { id: turn.id, at: turn.at }, picked: true as const } : {}), when: { day, ...(a.time ?? at ? { at: a.time ?? at } : {}) } });
}

/** A contact can be named by somebody else, "Farah, call 1800 555 0199". Such a name is said without its number or its link, and is still found and hidden as it stands on record. */
const ODD = /\p{Nd}(?:[\s().-]{0,2}\p{Nd}){6}|[@/<[]|\p{L}\.\p{L}{2}|(?:\p{L}+ ){8}/u;
async function tamed(on: OnRoad): Promise<OnRoad> {
  if (!on.on.people.some((p) => ODD.test(p.name))) return on; const { tame } = await import('./guard.ts');
  return { ...on, on: { ...on.on, people: on.on.people.map((p) => (ODD.test(p.name) ? { ...p, name: tame(p.name), also: [p.name, ...p.also ?? []] } : p)) }, is: new Map([...on.is].map(([k, x]) => [k, k[0] === 'P' && ODD.test(x.name) ? { ...x, name: tame(x.name) } : x])) };
}
/** `answers`: what they tapped or said in reply to a question of ours, about `said`. `typed`: what stood in the fields of a form. */
export async function oneRoad(raw: string, h: Hands, answers?: Answers, typed?: Typed): Promise<Answer> {
  // What found no room was read by nobody, so it is said how far it was read, whatever came of the rest.
  const far: { cut?: string } = {}, a = await read(raw, h, answers, typed, far); return !far.cut || a.again || a.state === 'care' ? a : { ...a, line: [a.line, say('cutAt', { words: far.cut.slice(-60) }, plainVoice({ address: h.me.address, lang: 'en' }))].filter(Boolean).join(' ') };
}
type Answers = { asked: string; with: string; /** What of it is on record already. */ filed?: Deed[]; /** What else was done for it, and is no deed (`Asks.done`). */ done?: string };
async function read(raw: string, h: Hands, answers: Answers | undefined, typed: Typed | undefined, far: { cut?: string }): Promise<Answer> {
  const said = raw.trim(), v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), keep = blank(said, h.me.cleared), base = nothing(keep); if (!said) return base;
  // The one button that ends everything sends its own name, letter for letter. It opens that page also where no AI can be reached, and nothing goes by being said.
  if (said === ALL_GONE) return { ...base, state: 'done', opens: 'forgetEverything' };
  // Of a long page the AI hears only the beginning, so danger is looked for here.
  // A sentence that stays here, because of what stands in it, is heard by no AI. Danger in it opens the page all the same, and nothing is sent.
  if (dangerAlone(said) && (said.length > jobs.act.fields.said.max || (said !== h.me.cleared && sealed(said).length))) return care(keep, h, v);
  // What is under the lock never leaves, and it is said so.
  // Nothing of it goes to the AI, so here too the short list hears danger, and the page comes before the lock.
  if (sealed(said).length && said !== h.me.cleared) return dangerAlone(said) ? care(keep, h, v) : secretStop(said, h, v, keep);
  // A note is a note as it stands, and no model reads it. Danger in it opens the page all the same.
  if (h.me.noting) return dangerAlone(said) ? care(keep, h, v) : written([{ do: 'note', what: said, when: {} }], h, quiet, base);
  // The people on record go under signs, as they do today. What of the lists goes along is the owner's to decide (#192).
  // Where the records cannot be looked up, somebody in danger still has the page.
  let list: OnRoad | undefined; try { list = await h.road?.(); } catch (e) { if (dangerAlone(said)) return care(keep, h, v); throw e; } if (!list) return { ...base, line: say('failed', {}, quiet) }; const on = await tamed(list);
  const before = answers ? [...on.on.before ?? [], `They said: ${keep}. ${answers.filed?.length || answers.done ? `Of it this is written down already, so do not give it again: ${[...(answers.filed ?? []).map((d) => [d.what, d.who?.name, d.money && h.f.money(d.money.minor, d.money.currency)].filter(Boolean).join(', ')), answers.done].filter(Boolean).join('; ')}.` : 'Nothing of it is written down yet.'} Vidura asked: ${answers.asked}`] : on.on.before, { input, ids, shown, cut } = given({ ...on.on, ...(h.me.places?.length ? { places: h.me.places } : {}), ...(h.me.name ? { name: h.me.name } : {}), ...(before ? { before } : {}) }, answers?.with ?? keep, true), sent: Answer['sent'] = [];
  if (cut && !typed) far.cut = cut;
  // Each line of a list stands beside the records that it was drawn from, so that whatever is forgotten goes from what was sent as well: from any line, and not from the first one alone.
  const all = (mark: string) => [...on.is].filter(([k]) => k[0] === mark && ids.has(k)).flatMap(([, x]) => x.ids), rows = (field: string, mark: string): Took[] => [...on.is].flatMap(([k, x]) => (k[0] === mark && ids.has(k) ? [{ field, row: +k.slice(1) - 1, of: x.ids }] : []));
  const earlier = [...on.before, ...h.me.from?.last ?? []], took: Took[] = [{ field: 'people', of: all('P') }, ...rows('medicines', 'M'), ...rows('open', 'T'), ...rows('goals', 'G'), { field: 'hours', of: h.me.from?.hours ?? [] }, ...(input.before ?? '').split('\n').map((_, row) => ({ field: 'before', row, of: earlier }))];
  const ours = typed ? actsOf(typed, h.me.today) : answers ? undefined : ofAButton(said), r = ours ? { ok: true as const, out: { acts: ours.map((a) => ({ medicine: 'no', ...a })), sure: true } } : await h.send('act', input, took.filter((t) => t.of.length)), late = (why: Why): Answer => (dangerAlone(said) ? { ...care(keep, h, v), again: true } : { ...base, sent, line: without(why, h, v), again: true });   // after a no, too: it is held here, can be made a task with a tap, and is offered after a later yes
  if (!r.ok) return late(r.why);
  // Danger that the AI heard is believed, also when the rest of its answer is of no form.
  const raws = (r.out as { acts?: unknown } | null)?.acts; if (Array.isArray(raws) && raws.some((x) => (x as { do?: unknown } | null)?.do === 'care')) return { ...care(keep, h, v), sent, ...(!answers && (r.out as { answers?: unknown }).answers === true ? { answers: true as const } : {}) }; const x = heard(shown(r.out), ids); if (!x) return late('broken');
  const { got, bad } = x;
  const has = (d: Done['do']) => got.acts.find((a) => a.do === d), b: Answer = { ...base, sent, ...(got.answers && !answers ? { answers: true as const } : {}) }; if (has('foreign')) return { ...b, line: say('englishKept', {}, quiet) };
  // It says itself that it cannot tell. What stands whatever the answer is, is written, and only the rest is asked. A medicine asks on its own card. A dose has none, so who else had theirs is asked here.
  const asks: Asks[] = got.ask && !got.sure && !got.acts.some((a) => /^med_(?:set|stop|skip|doubt)$/.test(a.do)) ? [{ text: got.ask.text, options: got.ask.options.map((o, i): Option => ({ key: `s${i + 1}`, label: o, says: o })) }] : []; if (asks.length && !got.acts.length && !bad.length) return { ...b, state: 'asking', question: asks[0] };
  // A sum that stands nowhere in the sentence, while a figure of the sentence went nowhere: nothing is written on that, and the tap says which it is. What was asked once is not asked again.
  if (!asks.length && !answers && !typed && !ours && got.acts.some((x) => x.sum !== undefined)) { const x = amiss(keep, got.acts, [input.medicines, input.open, input.goals, input.before].map((t) => shown(t ?? '')).join(' ; ')), of = x?.is.currency ?? h.me.last?.in ?? h.me.currency, says = (n: number) => h.f.money(Math.round(n * 10 ** decimals(of)), of); if (x) return { ...b, state: 'asking', question: { text: say('whichSum', { one: says(x.theirs), two: says(x.its) }, quiet), options: [x.theirs, x.its].map((n, i): Option => ({ key: `s${i + 1}`, label: says(n), says: says(n) })) } }; }
  // What lies further back, or is a medicine with something said since, is named with its hour, and nothing is taken back before the tap.
  if (has('undo') && got.acts.length === 1 && !bad.length) return { ...b, ...await takenBack(h, v) };
  // "It takes 10 hours", "keep this plan", on the page of a look: that is about what they look at, and nothing that is on record. The question that it answers is the page's own.
  if (h.onLook) { const p = await h.onLook(got.acts.map((a) => { const n = a.n !== undefined && a.sum === undefined ? parseMeasure(`${a.n} ${a.unit ?? ''}`.trim()) : undefined; return { ...a, long: (n?.unit === 'min' && n.n) || 0, ids: on.is.get(a.id ?? '')?.ids }; }), !!got.answers); if (p) { const { answers: _, ...c } = b; return { ...c, state: 'done', onPlan: p }; } }
  // A value of a lab stands on the line of its reports, in their unit, and the table of what a lab measures is asked on this device.
  if (h.lab && got.acts.length && got.acts.every((x) => x.do === 'log' && x.what && x.n !== undefined && !x.whose && !x.who)) { const l = await h.lab(got.acts.map((x) => ({ what: x.what!, n: x.n!, ...(x.unit ? { unit: x.unit } : {}), day: x.day ?? h.me.today }))); if (l) return { ...b, state: 'done', ...l }; }
  // What is for others is looked up on the device, for somebody who is in a group. The model has not heard of any.
  const name = (x: string): string => on.is.get(x)?.name ?? x, others = h.shelves ? await (await import('./shelf-said.ts')).toGroups(got, said, input.said ?? '', name, () => made(got, on, said, h, v).deeds, h, v, b) : undefined; if (others && 'answer' in others) return others.answer;
  if (others) got.acts = others.acts; const m = made(got, on, said, h, v), also = got.acts.length + bad.length > 1, left: Done[] = []; if (others) m.lines.push(others.aside);
  if (m.doubt) m.deeds.push({ do: 'words', what: keep, when: {} });
  // Beside the card of a medicine there is no room for a second question. A share is then a part of its bill, as nearly always, and it is said and can be undone.
  if (m.cards.length) m.deeds.push(...m.open.splice(0).map((x) => x.part));
  // Medicines are not open for this person: nothing of one is taken in or marked, the words are a note, and they are told to keep the alarm they have.
  const shut = !!h.me.noMedicines && (m.cards.length > 0 || m.doubt || m.deeds.some((d) => d.dose !== undefined)); if (shut) { m.cards = []; m.doubt = false; m.deeds = [...m.deeds.filter((d) => d.dose === undefined), { do: 'note', what: keep, when: {} }]; m.lines.push((await import('./not-ready.ts')).notReadyLine(true)); }
  const twice = m.deeds.some((d) => d.repeat && d.money) ? await againPaid(m, h, v) : undefined; if (twice?.kept) m.lines.push(twice.kept); if (twice?.question) { if (m.cards.length) m.lines.push(twice.question.text); else asks.unshift(twice.question); }
  if (!m.cards.length) asks.push(...whichOne(m, on.on.people.flatMap((p, i) => { const x = on.is.get(`P${i + 1}`); return x ? [{ id: x.ids[0], name: x.name, ...(p.is ? { is: p.is } : {}) }] : []; }), (b) => `${h.f.money(b.money!.minor, b.money!.currency)} for ${b.what}`));
  // What is wrong in its form is said, and never bent into shape.
  // "Undo that, and add milk": the last thing goes back first. Not beside a card, where nothing could be asked about it, and not beside words that put that very thing right.
  const back: Pick<Answer, 'line' | 'question'> | undefined = also && has('undo') ? m.cards.length || got.acts.some((x) => x.do === 'correct') ? { line: say('notBack', {}, quiet) } : await takenBack(h, v) : undefined; if (back?.line) m.lines.unshift(back.line);
  const aside = [...m.lines, m.doubt ? say('doubtDose', {}, quiet) : '', m.lost ? say(m.deeds.length ? 'onePartMeant' : 'whichMeant', {}, quiet) : '', ...bad.map((y) => say('notUnderstood', { words: y.act.what || y.act.name || keep }, quiet))].filter(Boolean);
  let a: Answer = m.deeds.length ? await written(m.deeds, h, got.hard ? quiet : v, b) : b; { const [d, more] = m.deeds; if (a.change && !more && d.do === 'task' && !d.when.day && d.when.untilDay && (d.work?.n ?? 0) >= 120) a = { ...a, fits: true }; }   // hours of work with a last day: how they fit into the days can be seen
  if (aside.length) a = { ...a, whole: true, state: a.change ? 'done' : m.lines.length ? 'done' : 'kept', line: [m.doubt ? '' : a.line, ...aside].filter(Boolean).join(' ') };
  // What Vidura cannot do yet may be told to the people who make it: only when nothing else was declined, on no hard day and beside no medicine. The words go nowhere before they say so themselves (hands.ts, WISHES).
  const no = got.hard ? [] : got.acts.filter((x) => x.do === 'cannot'), [wish] = no.map((x) => WISHES.find((w) => w === x.kind)); if (wish && no.every((x) => (WISHES as readonly string[]).includes(x.kind ?? '')) && got.acts.every((x) => x.medicine !== 'yes' && x.medicine !== 'unsure')) a = { ...a, wish };
  if (m.doubt) a = { ...a, state: 'done', beside: true };
  // From here on each act that is no deed is done beside the others, or stands in `left` and is named. None goes without a word (226).
  const card = m.cards.length > 0, done: string[] = [], gave = (x: Done): string => [x.do.replace('_', ' '), x.what ?? x.name, x.day, x.until, x.time, x.end].filter(Boolean).join(' ');
  const plus = ({ line, change, deeds, ...x }: Partial<Answer>): void => { const all = [a.line, line === a.line ? '' : line].filter(Boolean).join(' '), at = a.change || change; a = { ...a, ...x, state: a.state === 'choosing' || a.state === 'asking' ? a.state : 'done', deeds: [...a.deeds, ...deeds ?? []], ...(a.line ? { whole: true as const } : {}), ...(all ? { line: all } : {}), ...(at ? { change: at } : {}) }; };
  // Is it a part of the bill or money of its own? Both are ready behind a tap.
  asks.push(...m.open.map(({ part, own, bill }): Asks => ({ text: say(part.who ? 'partOf' : 'partOfBare', { who: part.who?.name ?? '', amount: h.f.money(part.money!.minor, part.money!.currency), all: h.f.money(bill.money!.minor, bill.money!.currency), what: bill.what }, quiet).replace(/ for (?=\?)/, ''), options: [{ key: 'part', label: 'A part of it', deeds: [part] }, { key: 'apart', label: 'On its own', deeds: [own] }] })), ...(back?.question ? [back.question] : []));
  // Each thing that is to be forgotten is asked by itself, one after the other.
  const forget = got.acts.filter((x) => x.do === 'forget'), gone = (x: Asks): string | undefined => x.options[0]?.deeds?.find((d) => d.do === 'forget')?.id; if (card) left.push(...forget);
  else for (const x of forget) { const q = await forgets(x, on, h, quiet), name = x.what ?? x.name; if (!q) a = { ...a, line: [a.line, say(also && name ? 'noSuch' : 'whichMeant', { thing: name ?? '' }, quiet)].filter(Boolean).join(' ') }; else if (!asks.some((y) => gone(y) === gone(q))) asks.push(q); }
  const run = got.acts.filter((x) => FOCUS[x.do]); if (run.length && h.focus) {
    const f = await h.focus(run.map((x) => focusIn(x, on))), x = f.other && run.find((y) => on.is.get(y.id ?? '')?.ids[0] === f.other), over = x ? on.is.get(x.id!) : undefined; done.push(...run.map(gave));
    plus(over ? await written([{ do: 'done', what: over.name, id: over.ids[0], when: past(x as Done) }], h, v, b) : { line: f.line, ...(f.change ? { change: f.change } : {}) });
  }
  const own = await settings(got.acts, h, v); left.push(...own.left); done.push(...got.acts.filter((x) => SETS.has(x.do) && !own.left.includes(x)).map(gave));
  for (const { opens, week, ...x } of own.did) { const page = opens && !a.opens && !card && !asks.length ? { opens, ...(week ? { week } : {}) } : {}; plus({ ...x, ...page }); }
  const weighs = m.queries.filter(([q]) => q.do === 'choice'), known = got.acts.filter((x) => x.do === 'ask_known' && !x.what && !x.name && !x.who && !x.id);
  // Asked for everything and not for one thing: that is a page, and no search with nothing in it. Beside something else the answer to that stays on the screen.
  if (known.length && !also && !asks.length) return { ...a, state: 'done', opens: 'known' }; left.push(...known);
  const asked = m.queries.filter(([q, x]) => q.do !== 'choice' && !known.includes(x));
  if (asked.length) {
    const r = await (await import('./road-answers.ts')).answersTo(asked.map(([q]) => q), answers ? `${keep} (${answers.with})` : keep, m.medicine, on.on.medicines, h, v, a, card); left.push(...asked.filter(([q]) => r.left.includes(q)).map(([, x]) => x));
    // Under a card, or a question, stand no rows of something else.
    if (r.left.length < asked.length) { const { show: _, ...x } = told(a, r.answer); a = card || asks.length ? x : told(a, r.answer); }
  }
  // Whether to take, stop or change a medicine is weighed by a pharmacist, and only what they must not have is said here.
  const warned = (q: Query): MustNot | undefined => { const w = h.never?.(q); return w && (w.warn.length || w.lifted.length || w.likely) ? w : undefined; }, pill = (x: Done): boolean => x.medicine === 'yes' || x.id?.[0] === 'M', some = weighs.filter(([q, x]) => !pill(x) || warned(q)); if (some.length < weighs.length) plus({ line: say(LINE.medical, {}, quiet) });
  // A choice has the page to itself: the first one is weighed. Of any other, and beside a card or a question, only what they must not have is told.
  for (const [i, [q, x]] of some.entries()) {
    if (i || card || asks.length) { const w = warned(q); if (w) plus({ line: neverLine(w, quiet) }); else left.push(x); continue; }
    const did = a.deeds.length && a.deeds.every((d) => d.do === 'words') ? '' : a.line;
    a = told({ ...a, line: did }, await (await import('./answered.ts')).answerIt(q, keep, h, new Mask(h.me), v, { ...a, line: undefined }, false, /* an investment is not picked, and what it would cost is shown all the same */ got.acts.some((y) => y.do === 'cannot' && y.kind === 'invest') ? say('invest', {}, quiet) : undefined, !!got.hard));
  }
  // One answer opens one page, and none beside a card or a question.
  const free = (): boolean => !card && !asks.length && !a.opens && a.state !== 'choosing' && a.state !== 'asking', next = got.acts.filter((x) => x.do === 'plan_now'), helps = got.acts.filter((x) => x.do === 'help');
  if (next.length) { if (free()) a = { ...a, state: 'done', opens: 'whatNow' }; else left.push(next[0]); }
  for (const x of helps) {
    const topic = ABOUT_LIFE[x.what?.trim().toLowerCase() ?? ''];
    if (x.what === 'fault' && free()) plus({ line: say('whatWrong', {}, quiet), opens: 'wrong', of: on.is.get(x.id ?? '')?.ids[0] });   // what happened is looked up on this device, under the answer (engine, answers/wrong.ts). A medicine too, because it is said only what rang
    else if (x.what === 'privacy') plus({ line: say('whoSees', {}, quiet) });
    // On a hard day what was done is enough, and no examples stand beside it.
    else if (got.hard && a.line && x.what !== 'fault') continue; else if (!free()) left.push(x);
    // Beside a remark ("I have been tired. I want to keep an eye on my health.") the wish is answered as well, and not only kept.
    else plus({ line: say('couldSay', {}, quiet), opens: 'could', ...(topic ? { about: topic } : {}) });
  }
  if (left.length) a = { ...a, whole: true, line: [a.line, say('notDone', { things: [...new Set(left.map((x) => undone(x, on)))].join(', ') }, quiet)].filter(Boolean).join(' ') };
  if (card) {
    // One that somebody must not have is told on its card, before anybody taps "Right".
    const warn = [...new Set(m.pills.filter((p) => p.known).flatMap((p) => h.never?.(p.who ? { do: 'choice', what: p.name, who: { name: p.who }, when: {}, said: `Give ${p.who} ${p.name}` } : { do: 'choice', what: p.name, when: {}, said: p.name }, p.who ? 'task' : 'own')?.warn ?? []))], line = [a.line, warn.length ? mustNot(warn, quiet) : ''].filter(Boolean).join(' ');
    return { ...a, state: 'asking', medicines: m.cards, ...(line ? { line } : {}) };
  }
  // A tap on an answer of the reader has the sentence read once more, so it hears what was done meanwhile, and what is asked behind it: in the words that it gave itself, and nothing of the records.
  const did = [...done, ...forget.map(gave)].join('; '), [first, ...rest] = asks.map((x) => (did && x.options.some((o) => o.says) ? { ...x, done: did } : x)); if (first) return { ...a, state: 'asking', question: { ...first, ...(rest.length ? { next: rest } : {}) } };
  return a.line || a.opens ? a : { ...a, line: say('kept', {}, quiet) };
}
/** What an act is about, in the words that stand on it, for the line that says what was not done. */
const called = (x: Done, on: OnRoad): string => { const name = (x.what ?? x.name ?? on.is.get(x.id ?? '')?.name ?? '').trim(); return name && x.do !== 'help' ? `“${name}”` : ''; };
/** What was not done, as a thing to do. */
const undone = (x: Done, on: OnRoad): string => { const name = called(x, on), ask = name ? `answer your question about ${name}` : 'answer your question'; return ({ forget: `forget ${name || 'that'}`, choice: `weigh ${name || 'that'}`, ask_records: ask, ask_words: ask, ask_known: name ? ask : 'show what I know about you', plan_now: 'say what comes next', help: x.what === 'fault' ? 'look up what went wrong' : 'show what I can do', work_hours: 'note the other hours of work' } as Partial<Record<Done['do'], string>>)[x.do] ?? (name || 'the rest'); };
/** Shall this be forgotten? What is forgotten does not come back, so it is asked, whoever understood it. Nothing where nobody knows what is meant. */
async function forgets(x: Done, on: OnRoad, h: Hands, quiet: Voice): Promise<Asks | undefined> {
  // Two of the same name are told apart by whom each is about, or by its day: two buttons never look the same (issue 136, row 40).
  const f = x.id ? on.is.get(x.id) : undefined, of = x.who ?? x.whose, one: Named[] = f ? [{ id: f.ids[0], name: f.name }] : [], words = [x.what ?? '', of ? on.is.get(of)?.name ?? of : ''].filter(Boolean).join(' ');
  // A fact first, then an entry, then what stands on a list. A medicine is stopped on its card, and is never forgotten by a loose word.
  for (const among of ['known', 'entry', 'open'] as const) if (!one.length) one.push(...(await h.find(words, among)).filter((n) => !n.theirs && !h.me.medicines?.some((y) => y.id === n.id)));
  const label = (y: Named) => [y.name, y.note].filter(Boolean).join(', '); if (!one.length) return undefined;
  return { text: one.length === 1 ? say('forgetThis', { thing: label(one[0]) }, quiet) : say('whichMeant', {}, quiet), options: [...one.slice(0, 4).map((o, i): Option => ({ key: `f${i + 1}`, label: one.length === 1 ? 'Forget it' : label(o), deeds: [{ do: 'forget', id: o.id, what: '', when: {} }] })), { key: 'leave', label: 'Leave it', stands: true }] };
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
/** "Make it a task", under a sentence that no AI will read: the words stand on the list as they are. Nobody reads a day or an hour out of them. */
export async function asItStands(said: string, h: Hands): Promise<Answer> { const v: Voice = { address: h.me.address, lang: 'en' }; return written([{ do: 'task', what: blank(said, h.me.cleared), when: {} }], h, v, nothing(blank(said, h.me.cleared))); }
/** The last thing, or exactly this one after a tap. Where something else was said since, the older thing is named first, and nothing goes back before the yes. */
async function takenBack(h: Hands, v: Voice, yes?: string): Promise<Pick<Answer, 'line' | 'state' | 'question'>> {
  const u = await h.undo(yes), quiet = plainVoice(v); if (u.is === 'doubt') return { state: 'asking', question: { text: say('undoThis', { thing: u.what, day: u.day === h.me.today ? h.f.clock(u.clock) : `${h.f.day(u.day, { from: h.me.today })}, ${h.f.clock(u.clock)}` }, quiet), options: [{ key: 'undo', label: say('takeItBack', {}, v), undo: u.change }, { key: 'leave', label: say('leaveIt', {}, v), stands: true }] } };
  return { state: 'done', line: u.is === 'forgotten' ? say('undoForgotten', {}, quiet) : u.line ?? (u.is === 'nothing' ? say('nothingToUndo', {}, quiet) : u.what ? say('undoneThing', { thing: u.what }, quiet) : say('undone', {}, quiet)) };
}
/** A button was tapped. It does what stands on it and nothing is read again. */
export async function tapped(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  const v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), base = nothing(blank(said, h.me.cleared));
  if (o.stands) return { ...base, state: 'done', line: say('noted', {}, quiet) };
  if (o.undo) return { ...base, ...await takenBack(h, v, o.undo) };
  // Which fund gives way was chosen: it is marked, and the choice that waited for it is weighed.
  if (o.gives) { const { id, choice, line } = o.gives, change = await h.givesWay(id), a = await (await import('./answered.ts')).answerIt(choice, said, h, new Mask(h.me), v, base, false, line); return { ...a, ...(change ? { change } : {}) }; }
  if (o.shares) return (await import('./shelf-said.ts')).shared(o.shares, h, v, base);
  if (o.deeds?.length) {
    // Where medicines are not open to somebody, a button of an earlier day sets none either.
    if (h.me.noMedicines && o.deeds.some((d) => d.dose !== undefined)) return { ...base, state: 'done', line: (await import('./not-ready.ts')).notReadyLine(true) };
    // What a button puts in the place of a payment may be stopped, paid or of another sum by now.
    const now = { deeds: o.deeds }, x = o.deeds.some((d) => d.repeat && d.money) ? await againPaid(now, h, v) : {}; if (x.question) return { ...base, state: 'asking', question: x.question }; if (x.kept) return { ...base, state: 'done', line: x.kept };
    return written(now.deeds, h, v, base, o.instead ? before : undefined);
  }
  // A question of a version before this one, that would have gone on asking by rules that are gone. Nothing is guessed, and that is said.
  return { ...base, line: say('sayOnceMore', {}, quiet) };
}
/** Their own words as a note, as they stand. No model reads them. */
export async function asNote(said: string, h: Hands): Promise<Answer> { const what = blank(said, h.me.cleared); return written([{ do: 'note', what, when: {} }], h, { address: '', lang: 'en' }, nothing(what)); }
/** One change with one Undo, and the line that says what it was. What is forgotten leaves no change behind it, and it is gone all the same. */
async function written(deeds: Deed[], h: Hands, v: Voice, base: Answer, instead?: string): Promise<Answer> {
  const done = await h.commit(deeds, instead), quiet = plainVoice(v); const planned = deeds.every((d) => d.do === 'plan_day' || d.do === 'plan_week');
  // What did not fit is said with what did.
  if (planned && !done.cannot) return { ...base, state: 'done', deeds, ...(done.change ? { change: done.change, opens: 'planned' as const } : {}), line: [done.left ? say('placedNotAll', { n: `${done.placed ?? 0}`, left: `${done.left}` }, v) : done.placed ? say('placed', { n: `${done.placed}` }, v) : done.unknown ? '' : say('nothingToPlace', {}, v), done.unknown === 1 ? say('noLengthOne', {}, v) : done.unknown ? say('noLengthMore', { n: `${done.unknown}` }, v) : ''].filter(Boolean).join(' ') };
  if (!done.change && deeds.every((d) => d.do === 'words')) return { ...base, state: 'done', deeds, line: say('kept', {}, quiet) }; if (done.cannot || (!done.change && !deeds.every((d) => d.do === 'forget'))) return { ...base, line: say(done.same ? 'standsSo' : 'notChanged', {}, quiet), ...(done.same && deeds.length === 1 && deeds[0].id ? { same: deeds[0].id } : {}) };   // `same`: the next "No, …" is still about it
  const a: Answer = { ...base, state: 'done', deeds, ...(done.change ? { change: done.change } : {}) };
  // What stands on record against something that was just filed is said with it.
  const warn = [...new Set(deeds.filter((d) => d.do === 'task' || d.do === 'event').flatMap((d) => h.never?.({ do: 'choice', what: d.what, ...(d.who ? { who: d.who } : {}), when: {}, said: d.what }, 'task')?.warn ?? []))];
  // What was put right reached the one and not what else was said with it, and of work in pieces one piece was moved: both are said as they are.
  if (done.rest?.length) return { ...a, line: say('correctedPart', { now: done.now ?? '', rest: done.rest.map((t) => `“${t}”`).join(', ') }, quiet) };
  const said = done.days ? deeds.map((d, i) => (done.days![i] ? { ...d, when: { ...d.when, day: done.days![i] } } : d)) : deeds; return { ...a, line: [done.part && deeds.length === 1 ? [partLine(done.part, h, v), ...(done.untold === undefined ? [] : [notTold(done.untold, v)])].join(' ') : confirm(said, h, v, done.untold), done.had && done.untold === undefined ? say('wasAt', { when: whenText(done.had, h, quiet) }, quiet) : '', done.stays ? say('staysToo', { when: whenText(done.stays, h, quiet) }, quiet) : '', done.told ? say('bankHasIt', { amount: h.f.money(done.told.n, done.told.unit) }, quiet) : '', done.settled ? open(done.settled, h, quiet) : '', ringsSay(done.rings, h, v), warn.length ? mustNot(warn, quiet) : ''].filter(Boolean).join(' ') };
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
const SETS = new Set<Done['do']>(['work_hours', 'app', 'week_was']);
/** Each by itself, in the order in which they were said. `left`: what found no place. */
type Part = Pick<Answer, 'line' | 'change' | 'opens' | 'week'>;
async function settings(acts: Done[], h: Hands, v: Voice): Promise<{ did: Part[]; left: Done[] }> {
  const quiet = plainVoice(v), out: { did: Part[]; left: Done[] } = { did: [], left: [] };
  for (const a of acts.filter((x, i) => SETS.has(x.do) && (x.do !== 'work_hours' || acts.findIndex((y) => y.do === 'work_hours') === i))) {
    if (a.do === 'work_hours' && h.worksAt) { const x = await (await import('./work-hours.ts')).hours(acts.filter((y) => y.do === 'work_hours'), h, v); out.did.push(...x.did); out.left.push(...x.left); }
    else if (a.do === 'app' && h.appIs && h.apps) { const is = h.apps().filter((x) => fold(x.name) === fold(a.what!)), as = a.kind as 'takes' | 'useful' | 'none'; out.did.push(is.length ? { change: await h.appIs({ ids: is.map((x) => x.id), as }), line: (await import('./app-said.ts')).appLine({ name: is[0].name, as }) } : { line: say('noSuch', { thing: a.what! }, quiet) }); }
    else if (a.do === 'week_was' && h.differs) {
      const mondays: Day[] = [], first = addDays(a.day!, -((dow(a.day!) + 6) % 7)); for (let d = first; d <= a.until! && mondays.length < 60; d = addDays(d, 7)) if (addDays(d, 6) < h.me.today) mondays.push(d);
      const x = mondays.length ? await h.differs(mondays) : { why: 'empty' as const }; out.did.push('day' in x ? { line: x.line, opens: 'different', week: x.day } : { line: x.why === 'none' ? 'Nothing stood out then.' : x.why === 'few' ? 'There is too little on record from before that to say what is usual.' : 'Nothing is on record of that time.' });
    } else out.did.push({ line: say('notMine', {}, quiet) });
  }
  return out;
}
