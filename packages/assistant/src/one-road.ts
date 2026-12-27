// The one road (#192): the model understands the sentence, and this file turns its acts into deeds. Code checks the form, does the sums and says what was done. Nothing here looks at the words of the sentence,
// but for the two things that stay: what is under the lock is blanked before anything leaves, and where no model can be reached the help page still opens.
import { addDays, type Clock, counted, type Day, dow, fold, wall } from '@vidura/core';
import { asMedicine, cardRow, type Done, type Heard, heard, worked } from './acting.ts';
import { ABOUT, type Deed, type Query, WAYS, type When, type Who } from './acts.ts';
import { decimals, parseMeasure } from './amounts.ts';
import { listHere } from './beside.ts';
import { keepable, secrets } from './care.ts';
import { confirm, notTold, partLine, plainVoice, ringsSay } from './confirm.ts';
import type { Answer, Asks, FocusSaid, Hands, OnRoad, Option, Took, Why } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { medicineAct, type MedicineAct } from './medicine-act.ts';
import { dangerAlone } from './no-connection.ts';
import { lacksIndia } from './numbers.ts';
import { given } from './road.ts';
import { care, nothing, secretStop, without } from './shared.ts';

const LINE = { pay: 'pay', book: 'book', message: 'messageBare', medical: 'medicine', invest: 'invest', law: 'noLaw', forecast: 'forecast', watch: 'noWatch', harm: 'noHelp', secret: 'noSecret', other: 'notMine', } as const;
const MONEY = new Set<Done['do']>(['spend', 'receive', 'lend', 'borrow']), ASKS = new Set<Done['do']>(['choice', 'ask_records', 'ask_words', 'ask_known']);
/** What stands in the acts beside the deeds. `lost`: nothing on record is meant for sure, so nothing was changed. */
const mustNot = (warn: string[], v: Voice): string => say('mustNot', { facts: warn.map((w) => `“${w}”`).join(', ') }, v);
/** What the model may write in `who` or `whose` for the person who speaks. */
const SELF = new Set(['me', 'i', 'my', 'mine', 'myself', 'self']);
interface Made { deeds: Deed[]; cards: MedicineAct[]; queries: Query[]; medicine: string[]; /** The medicines on the card, by name, and for whom each is. */ pills: { name: string; who: string; /** They are on record. Of somebody who is not, nothing was told, and what one must not have oneself is not said of them. */ known: boolean }[]; /** It is weighed whether to take, stop or change a medicine. */ pill?: true; lines: string[]; lost: boolean; doubt: boolean; /** What came or is owed beside a payment, and the model did not say whether it is a part of it. It is asked, and the rest is filed meanwhile. */ open: { part: Deed; own: Deed; bill: Deed }[] }

const rhythm = (a: Done): Pick<Deed, 'repeat' | 'days'> => {
  const n = a.each ?? 1; if (!a.every && !a.on?.length && n === 1) return {};
  if (a.every === 'month' || a.every === 'year') return { repeat: 'monthly', days: { months: n * (a.every === 'year' ? 12 : 1), ...(a.on?.length === 1 ? { monthDay: a.on[0] } : {}) } };
  if (a.every === 'week' || a.on?.length) { const on = (a.on ?? []).filter((d) => d < 7); return { repeat: 'weekly', days: { ...(on.length ? { on } : {}), ...(n > 1 ? { weeks: n } : {}) } }; }
  return { repeat: 'daily', ...(n > 1 ? { days: { every: n } } : {}) };
};
/** Nobody whom the model names beside a title is lost from it. */
const titled = (what: string, who: Who | undefined): string => (who && !who.self && !what.toLowerCase().includes(who.name.toLowerCase()) ? `${what}, ${who.name}` : what);
/** An hour without a day is the next time the clock shows it. */
const next = (a: Done, h: Hands): Day | undefined => a.day ?? (a.time && !a.every ? (wall(h.me.today, a.time) > h.me.now ? h.me.today : addDays(h.me.today, 1)) : undefined);
/** So many minutes after an hour of the clock. */
const later = (at: Clock, n: number): Clock => { const m = (+at.slice(0, 2) * 60 + +at.slice(3) + n) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` as Clock; };
const past = (a: Done): When => ({ ...(a.day ? { day: a.day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : {}) });

/** The deeds of one answer. `on`: what each sign stands for. */
function made(got: Heard, on: OnRoad, said: string, h: Hands, v: Voice): Made {
  const out: Made = { deeds: [], cards: [], queries: [], medicine: [], pills: [], lines: [], lost: false, doubt: false, open: [] }, quiet = plainVoice(v), lose = () => { out.lost = true; }, shares: { d: Deed; at: number; said: boolean }[] = [];
  const who = (x: string | undefined): Who | undefined => { if (!x) return undefined; const p = on.is.get(x); return p ? { name: p.name, id: p.ids[0] } : SELF.has(x.trim().toLowerCase()) ? { name: x, self: true } : { name: x }; };   // "No, that is me": nobody new is called "Me"
  // "No, ten", with no sign, about a medicine that was said last: it goes onto its card, as with the sign.
  const last = h.me.last, pill = last?.medicine ? [...on.is].find(([k, x]) => k[0] === 'M' && (x.ids.includes(last.id) || x.name === last.name))?.[0] : undefined;
  for (const raw of got.acts) {
    const a = raw.do === 'correct' && !raw.id && pill ? asMedicine({ ...raw, id: pill }) : raw; if (a.do === 'correct' && !a.id && last?.medicine) { lose(); continue; }
    const what = (a.what ?? '').trim(), of = a.id ? on.is.get(a.id) : undefined, w = who(a.who ?? a.whose), whose = w ? { who: w } : {}, ahead = a.remind === undefined ? {} : { ahead: a.remind };
    const sum = a.sum === undefined ? undefined : worked(a.sum), currency = a.currency ?? /* a payment that is put right stays in its own money */ (a.do === 'correct' && !a.id ? h.me.last?.in : undefined) ?? h.me.currency, money = sum === undefined ? {} : { money: { minor: Math.round(sum * 10 ** decimals(currency)), currency } }, measured = a.n === undefined ? undefined : parseMeasure(`${a.n} ${a.unit ?? ''}`.trim()), measure = measured ? { measure: measured } : {}, long = measured?.unit === 'min' ? { work: measured } : {};
    if (a.id && !of) { lose(); continue; }
    if (MONEY.has(a.do)) {
      // Their own share of what somebody else paid was never handed to them, and somebody else's share of what came in is not theirs to keep: both are owed, and no account gets that sum.
      const mineToGive = a.do === 'borrow' && a.kind === 'share' && !a.every;
      const back = !a.every && w && (a.do === 'spend' || a.do === 'receive') ? { back: a.kind === 'back' ? 'yes' as const : a.kind === 'apart' || a.kind === 'share' ? 'no' as const : 'unsaid' as const } : {};
      const d: Deed = { do: a.do as 'spend', what, ...whose, ...money, ...back, ...((a.kind === 'owed' && (a.do === 'lend' || a.do === 'borrow')) || mineToGive ? { owes: true as const } : {}), ...(mineToGive && got.acts.some((x) => x.do === 'receive' && !x.every && (worked(x.sum ?? '') ?? 0) >= (sum ?? 0)) ? { part: true as const } : {}), ...(of ? { on: { id: of.ids[0], name: of.name } } : {}), when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, ...rhythm(a) };
      if ((a.do === 'lend' || a.do === 'receive') && !a.every && !/^(?:apart|owed|back)$/.test(a.kind ?? '')) shares.push({ d, at: out.deeds.length, said: a.kind === 'share' }); else out.deeds.push(d); continue; }
    if (ASKS.has(a.do)) { if (of && a.id![0] === 'M') out.medicine.push(of.name); if (a.do === 'choice' && (a.medicine === 'yes' || (of && a.id![0] === 'M'))) out.pill = true; out.queries.push({ do: a.do as Query['do'], what: a.do === 'choice' ? what || said : of?.name ?? what, ...(a.do === 'choice' ? { ...(of ? { of: of.ids[0] } : {}), way: (WAYS as readonly string[]).includes(a.kind ?? '') ? a.kind as Query['way'] : 'go' as const, ...long, ...(a.until && !a.day && !a.time ? { last: true as const } : {}) } : {}), ...((ABOUT as readonly string[]).includes(a.kind ?? '') ? { about: a.kind as Query['about'] } : a.do === 'ask_records' ? { about: 'open' as const } : {}), ...whose, ...money, when: { ...past(a), ...(a.until ? { untilDay: a.until } : {}) }, said }); continue; }
    if (a.do.startsWith('med_')) { medicine(a, got, of, on, h, out); continue; }
    // What is moved or put right keeps the day it has, unless another one was said: the record knows it, and here nobody does.
    const day = a.do === 'move' || a.do === 'correct' ? a.day : next(a, h), when: When = { ...(day ? { day } : {}), ...(a.time ? { at: a.time } : {}), ...(a.end ? { untilAt: a.end } : a.do === 'event' && a.time && long.work?.n && long.work.n < 1440 ? { untilAt: later(a.time, long.work.n) } : {}), ...(a.until ? { untilDay: a.until } : {}) };
    switch (a.do) {
      // A sum on something to come stands in its title, where it is read. An event does not say which way the money goes, so nothing is planned to leave.
      case 'task': case 'event': out.deeds.push({ do: a.do, what: `${titled(what || said, w)}${'money' in money && !a.every ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, ...whose, ...(a.do === 'task' || a.every ? money : {}), ...(a.do === 'task' && !a.every ? long : {}), when, ...rhythm(a), ...ahead }); break;   // "14 hours" is how long it takes, or half an hour would be kept for it
      // "Yoga every Monday except on the 28th": what is dropped on a day is what this sentence has just begun, so that day is not one of its days.
      case 'move': case 'done': case 'drop': { const begun = a.do === 'drop' && !of && a.day ? out.deeds.findLast((d) => (d.do === 'task' || d.do === 'event') && !!d.repeat && d.what.toLowerCase() === titled(what, w).toLowerCase()) : undefined; if (begun) { begun.but = [...begun.but ?? [], [a.day!, a.until ?? a.day!]]; break; }
        const d: Deed = { do: a.do, what: of?.name ?? what, ...(of ? { id: of.ids[0] } : {}), ...money, when: a.do === 'move' ? when : past(a), ...ahead }; if (of || a.do === 'done') out.deeds.push(d); else lose(); break; }
      case 'log': out.deeds.push({ do: 'log', what: of?.name ?? (what || said), ...(a.kind === 'cycle' ? { gloss: 'Period started' } : a.kind === 'work' ? { job: true as const } : {}), ...whose, ...money, ...measure, when: past(a) }); break;
      case 'track': out.deeds.push({ do: 'track', what: a.kind === 'cycle' ? 'Cycle' : what || said, ...measure, when: {} }); break;
      case 'goal': {
        // What goes in each time has a first day, which the line names: with none said it is the first of the month that comes, or tomorrow. The day of a sum that is saved once is its last one.
        const each = !!a.every && 'money' in money, first = a.day ?? addDays(h.me.today, 1), d: Deed = { do: 'goal', what: what || said, ...money, ...measure, when: each ? { day: a.day || a.on?.length || !/^(?:month|year)$/.test(a.every!) || first.endsWith('-01') ? first : `${addDays(`${first.slice(0, 7)}-01`, 31).slice(0, 7)}-01`, ...(a.until ? { untilDay: a.until } : {}) } : { ...(a.until ?? a.day ? { untilDay: a.until ?? a.day } : {}) }, ...rhythm(a) };
        out.deeds.push(each ? counted(d, h.me.today) : d); break; }
      case 'put_in': case 'take_out': if (of?.goal) out.deeds.push({ do: 'log', what: of.name, id: of.ids[0], ...money, flow: a.do === 'put_in' ? 'in' : 'out', when: past(a) }); else lose(); break;
      case 'remember': out.deeds.push({ do: 'remember', what: what || said, ...whose, when: {} }); break;
      case 'avoid': out.deeds.push({ do: 'remember', what: `Must not have ${what}`, ...whose, when: {} }); break;
      case 'note': case 'words': out.deeds.push({ do: a.do, what: `${titled(what || said, w)}${'money' in money ? `, ${h.f.money(money.money!.minor, money.money!.currency)}` : ''}`, when: {} }); break;
      case 'correct': {
        // The thing it is about is named and nothing of it changes: the money that was told just now is for that one.
        if (of && a.id![0] !== 'M' && h.me.last?.in && !of.ids.includes(h.me.last.id) && !w && sum === undefined && a.n === undefined && !a.day && !a.time && (!what || fold(what) === fold(of.name))) { out.deeds.push({ do: 'correct', what: '', id: h.me.last.id, on: { id: of.ids[0], name: of.name }, when: {} }); break; }
        const id = of?.ids[0] ?? h.me.last?.id; if (id) out.deeds.push({ do: 'correct', what, id, ...whose, ...money, ...measure, when }); else lose(); break; }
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

/** `answers`: what they tapped or said in reply to a question of ours, about `said`. */
export async function oneRoad(raw: string, h: Hands, answers?: { asked: string; with: string; /** What of it is on record already. */ filed?: Deed[] }): Promise<Answer> {
  const said = raw.trim(), v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), keep = keepable(said, h.me.cleared), base = nothing(keep); if (!said) return base;
  // A sentence that stays here, because of what stands in it or because the words that find such things have not come, is heard by no AI. Danger in it opens the page all the same, and nothing is sent.
  if (dangerAlone(said) && (!listHere() || lacksIndia(said) || (said !== h.me.cleared && secrets(said).length))) return care(keep, h, v);
  // What is under the lock never leaves, and it is said so.
  if (secrets(said).length && said !== h.me.cleared) return secretStop(said, h, v, keep);
  // A note is a note as it stands, and no model reads it.
  if (h.me.noting) return written([{ do: 'note', what: said, when: {} }], h, quiet, base);
  // The people on record go under signs, as they do today. What of the lists goes along is the owner's to decide (#192).
  const on = await h.road?.(); if (!on) return { ...base, line: say('failed', {}, quiet) };
  const before = answers ? [...on.on.before ?? [], `They said: ${keep}. ${answers.filed?.length ? `Of it this is written down already, so do not give it again: ${answers.filed.map((d) => [d.what, d.who?.name, d.money && h.f.money(d.money.minor, d.money.currency)].filter(Boolean).join(', ')).join('; ')}.` : 'Nothing of it is written down yet.'} Vidura asked: ${answers.asked}`] : on.on.before, { input, ids, shown } = given({ ...on.on, ...(h.me.places?.length ? { places: h.me.places } : {}), ...(h.me.name ? { name: h.me.name } : {}), ...(before ? { before } : {}) }, answers?.with ?? keep, true), sent: Answer['sent'] = [];
  // Each line of a list stands beside the records that it was drawn from, so that whatever is forgotten goes from what was sent as well: from any line, and not from the first one alone.
  const all = (mark: string) => [...on.is].filter(([k]) => k[0] === mark && ids.has(k)).flatMap(([, x]) => x.ids), rows = (field: string, mark: string): Took[] => [...on.is].flatMap(([k, x]) => (k[0] === mark && ids.has(k) ? [{ field, row: +k.slice(1) - 1, of: x.ids }] : []));
  const earlier = [...on.before, ...h.me.from?.last ?? []], took: Took[] = [{ field: 'people', of: all('P') }, ...rows('medicines', 'M'), ...rows('open', 'T'), ...rows('goals', 'G'), { field: 'hours', of: h.me.from?.hours ?? [] }, ...(input.before ?? '').split('\n').map((_, row) => ({ field: 'before', row, of: earlier }))];
  const r = await h.send('act', input, took.filter((t) => t.of.length)), late = (why: Why): Answer => (dangerAlone(said) ? { ...care(keep, h, v), again: true } : { ...base, sent, line: without(why, h, v), again: true });   // after a no, too: it is held here, can be made a task with a tap, and is offered after a later yes
  if (!r.ok) return late(r.why); const x = heard(shown(r.out), ids); if (!x) return late('broken');
  const { got, bad } = x; if (got.acts.some((a) => a.do === 'care')) return { ...care(keep, h, v), sent };
  const has = (d: Done['do']) => got.acts.find((a) => a.do === d), b: Answer = { ...base, sent }; if (has('foreign')) return { ...b, line: say('englishKept', {}, quiet) };
  // It says itself that it cannot tell. What stands whatever the answer is, is written, and only the rest is asked. A medicine asks on its own card.
  const asks: Asks[] = got.ask && !got.sure && !got.acts.some((a) => a.do.startsWith('med_')) ? [{ text: got.ask.text, options: got.ask.options.map((o, i): Option => ({ key: `s${i + 1}`, label: o, says: o })) }] : []; if (asks.length && !got.acts.length) return { ...b, state: 'asking', question: asks[0] };
  // What lies further back, or is a medicine with something said since, is named with its hour, and nothing is taken back before the tap.
  if (has('undo') && got.acts.length === 1) return { ...b, ...await takenBack(h, v) };
  // What is for others is looked up on the device, for somebody who is in a group. The model has not heard of any.
  const name = (x: string): string => on.is.get(x)?.name ?? x, others = h.shelves ? await (await import('./shelf-said.ts')).toGroups(got, said, input.said ?? '', name, () => made(got, on, said, h, v).deeds, h, v, b) : undefined; if (others && 'answer' in others) return others.answer;
  if (others) got.acts = others.acts; const m = made(got, on, said, h, v), gone = has('forget'); if (others) m.lines.push(others.aside);
  if (m.doubt) m.deeds.push({ do: 'words', what: keep, when: {} });
  // Beside the card of a medicine there is no room for a second question. A share is then a part of its bill, as nearly always, and it is said and can be undone.
  if (m.cards.length) m.deeds.push(...m.open.splice(0).map((x) => x.part));
  // Medicines are not open for this person: nothing of one is taken in or marked, the words are a note, and they are told to keep the alarm they have.
  const shut = !!h.me.noMedicines && (m.cards.length > 0 || m.doubt || m.deeds.some((d) => d.dose !== undefined)); if (shut) { m.cards = []; m.doubt = false; m.deeds = [...m.deeds.filter((d) => d.dose === undefined), { do: 'note', what: keep, when: {} }]; m.lines.push((await import('./not-ready.ts')).notReadyLine(true, quiet)); }
  // What is wrong in its form is said, and never bent into shape.
  const aside = [...m.lines, m.doubt ? say('doubtDose', {}, quiet) : '', m.lost ? say('whichMeant', {}, quiet) : '', ...bad.map((y) => say('notUnderstood', { words: y.act.what || y.act.name || keep }, quiet))].filter(Boolean);
  let a: Answer = m.deeds.length ? await written(m.deeds, h, got.hard ? quiet : v, b) : b; { const [d, more] = m.deeds; if (a.change && !more && d.do === 'task' && !d.when.day && d.when.untilDay && (d.work?.n ?? 0) >= 120) a = { ...a, fits: true }; }   // hours of work with a last day: how they fit into the days can be seen
  if (aside.length) a = { ...a, whole: true, state: a.change ? 'done' : m.lines.length ? 'done' : 'kept', line: [m.doubt ? '' : a.line, ...aside].filter(Boolean).join(' ') };
  if (m.doubt) a = { ...a, state: 'done', beside: true };
  if (m.cards.length) {
    // One that somebody must not have is told on its card, before anybody taps "Right".
    const warn = [...new Set(m.pills.filter((p) => p.known).flatMap((p) => h.never?.(p.who ? { do: 'choice', what: p.name, who: { name: p.who }, when: {}, said: `Give ${p.who} ${p.name}` } : { do: 'choice', what: p.name, when: {}, said: p.name }, p.who ? 'task' : 'own')?.warn ?? []))], line = [a.line, warn.length ? mustNot(warn, quiet) : ''].filter(Boolean).join(' ');
    return { ...a, state: 'asking', medicines: m.cards, ...(line ? { line } : {}) };
  }
  // Is it a part of the bill or money of its own? Both are ready behind a tap.
  asks.push(...m.open.map(({ part, own, bill }): Asks => ({ text: say(part.who ? 'partOf' : 'partOfBare', { who: part.who?.name ?? '', amount: h.f.money(part.money!.minor, part.money!.currency), all: h.f.money(bill.money!.minor, bill.money!.currency), what: bill.what }, quiet).replace(/ for (?=\?)/, ''), options: [{ key: 'part', label: 'A part of it', deeds: [part] }, { key: 'apart', label: 'On its own', deeds: [own] }] })));
  if (asks.length) { const [{ ...first }, ...next] = asks; return { ...a, state: 'asking', question: { ...first, ...(next.length ? { next } : {}) } }; }
  if (gone) {
    const f = gone.id ? on.is.get(gone.id) : undefined, one = f ? [{ id: f.ids[0], name: f.name }] : await h.find(gone.what ?? '', 'known'); if (!one.length) return { ...a, line: [a.line, say('whichMeant', {}, quiet)].filter(Boolean).join(' ') };
    // What is forgotten does not come back, so it is asked, whoever understood it.
    return { ...a, state: 'asking', question: { text: one.length === 1 ? say('forgetThis', { thing: one[0].name }, quiet) : say('whichMeant', {}, quiet), options: [...one.slice(0, 4).map((o, i): Option => ({ key: `f${i + 1}`, label: one.length === 1 ? 'Forget it' : o.name, deeds: [{ do: 'forget', id: o.id, what: '', when: {} }] })), { key: 'leave', label: 'Leave it', stands: true }] } };
  }
  const run = got.acts.filter((x) => FOCUS[x.do]); if (run.length && h.focus) {
    const f = await h.focus(run.map((x) => focusIn(x, on))), x = f.other && run.find((y) => on.is.get(y.id ?? '')?.ids[0] === f.other), over = x ? on.is.get(x.id!) : undefined;
    if (over && !a.change) return written([{ do: 'done', what: over.name, id: over.ids[0], when: past(x as Done) }], h, v, b);
    const change = a.change ?? f.change; return { ...a, state: 'done', line: [a.line, f.line].filter(Boolean).join(' '), ...(change ? { change } : {}) };
  }
  const own = await settings(got.acts, h, v); if (own) return { ...a, ...own, state: 'done', line: [a.line, own.line].filter(Boolean).join(' '), ...(a.change ?? own.change ? { change: a.change ?? own.change } : {}) };
  if (m.queries.length) { const choice = m.queries.filter((q) => q.do === 'choice'); const w = m.pill && choice[0] ? h.never?.(choice[0]) : undefined; if (m.pill && choice.length && !w?.warn.length && !w?.lifted.length && !w?.likely) return { ...a, state: 'done', line: say(LINE.medical, {}, plainVoice(v)) };   // whether to take, stop or change a medicine is weighed by a pharmacist, and only what they must not have is said here
    return choice.length ? (await import('./answered.ts')).answerIt(choice, keep, h, new Mask(h.me), v, a, false, /* an investment is not picked, and what it would cost is shown all the same */ got.acts.some((x) => x.do === 'cannot' && x.kind === 'invest') ? say('invest', {}, quiet) : undefined) : told(a, await (await import('./road-answers.ts')).answersTo(m.queries, answers ? `${keep} (${answers.with})` : keep, m.medicine, on.on.medicines, h, v, a)); }
  if (has('plan_now')) return { ...a, state: 'done', opens: 'whatNow' };
  if (has('help') && !a.line) return { ...a, state: 'done', line: say('couldSay', {}, quiet), opens: 'could' };
  return a.line ? a : { ...a, line: say('kept', {}, quiet) };
}
/** Something was done and something was asked in one sentence: both are said, or nobody sees which dose was marked. */
const told = (did: Answer, x: Answer): Answer => (did.line && x.line !== did.line ? { ...x, line: [did.line, x.line].filter(Boolean).join(' ') } : x);
/** "Make it a task", under a sentence that no AI will read: the words stand on the list as they are. Nobody reads a day or an hour out of them. */
export async function asItStands(said: string, h: Hands): Promise<Answer> { const v: Voice = { address: h.me.address, lang: 'en' }; return written([{ do: 'task', what: keepable(said, h.me.cleared), when: {} }], h, v, nothing(keepable(said, h.me.cleared))); }
/** The last thing, or exactly this one after a tap. Where something else was said since, the older thing is named first, and nothing goes back before the yes. */
async function takenBack(h: Hands, v: Voice, yes?: string): Promise<Pick<Answer, 'line' | 'state' | 'question'>> {
  const u = await h.undo(yes), quiet = plainVoice(v); if (u.is === 'doubt') return { state: 'asking', question: { text: say('undoThis', { thing: u.what, day: u.day === h.me.today ? h.f.clock(u.clock) : `${h.f.day(u.day, { from: h.me.today })}, ${h.f.clock(u.clock)}` }, quiet), options: [{ key: 'undo', label: say('takeItBack', {}, v), undo: u.change }, { key: 'leave', label: say('leaveIt', {}, v), stands: true }] } };
  return { state: 'done', line: u.is === 'forgotten' ? say('undoForgotten', {}, quiet) : u.line ?? (u.is === 'nothing' ? say('nothingToUndo', {}, quiet) : u.what ? say('undoneThing', { thing: u.what }, quiet) : say('undone', {}, quiet)) };
}
/** A button was tapped. It does what stands on it and nothing is read again. */
export async function tapped(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  const v: Voice = { address: h.me.address, lang: 'en' }, quiet = plainVoice(v), base = nothing(keepable(said, h.me.cleared));
  if (o.stands || o.drops) return { ...base, state: 'done', line: say('noted', {}, quiet) };
  if (o.unread) return { ...base, line: without(o.unread, h, v), again: true };
  if (o.undo) return { ...base, ...await takenBack(h, v, o.undo) };
  // Which fund gives way was chosen: it is marked, and the choice that waited for it is weighed.
  if (o.gives) { const { id, choice, line } = o.gives, change = await h.givesWay(id), a = await (await import('./answered.ts')).answerIt([choice], said, h, new Mask(h.me), v, base, false, line); return { ...a, ...(change ? { change } : {}) }; }
  if (o.shares) return (await import('./shelf-said.ts')).shared(o.shares, h, v, base);
  if (o.deeds?.length) {
    // Where medicines are not open to somebody, a button of an earlier day sets none either.
    if (h.me.noMedicines && o.deeds.some((d) => d.dose !== undefined)) return { ...base, state: 'done', line: (await import('./not-ready.ts')).notReadyLine(true, quiet) };
    return written(o.deeds, h, v, base, o.instead ? before : undefined);
  }
  // A question of a version before this one, that would have gone on asking by rules that are gone. Nothing is guessed, and that is said.
  return { ...base, line: say('sayOnceMore', {}, quiet) };
}
/** One change with one Undo, and the line that says what it was. */
async function written(deeds: Deed[], h: Hands, v: Voice, base: Answer, instead?: string): Promise<Answer> {
  const done = await h.commit(deeds, instead), quiet = plainVoice(v); if (!done.change && deeds.every((d) => d.do === 'words')) return { ...base, state: 'done', deeds, line: say('kept', {}, quiet) }; if (done.cannot || !done.change) return { ...base, line: say(done.same ? 'standsSo' : 'notChanged', {}, quiet), ...(done.same && deeds.length === 1 && deeds[0].id ? { same: deeds[0].id } : {}) };   // `same`: the next "No, …" is still about it
  const a: Answer = { ...base, state: 'done', deeds, change: done.change }; if (deeds.every((d) => d.do === 'plan_day' || d.do === 'plan_week')) return { ...a, opens: 'planned', line: done.placed ? say('placed', { n: `${done.placed}` }, v) : say('nothingToPlace', {}, v) };
  // What stands on record against something that was just filed is said with it.
  const warn = [...new Set(deeds.filter((d) => d.do === 'task' || d.do === 'event').flatMap((d) => h.never?.({ do: 'choice', what: d.what, ...(d.who ? { who: d.who } : {}), when: {}, said: d.what }, 'task')?.warn ?? []))];
  // What was put right reached the one and not what else was said with it, and of work in pieces one piece was moved: both are said as they are.
  if (done.rest?.length) return { ...a, line: say('correctedPart', { now: done.now ?? '', rest: done.rest.map((t) => `“${t}”`).join(', ') }, quiet) };
  const said = done.days ? deeds.map((d, i) => (done.days![i] ? { ...d, when: { ...d.when, day: done.days![i] } } : d)) : deeds; return { ...a, line: [done.part && deeds.length === 1 ? [partLine(done.part, h, v), ...(done.untold === undefined ? [] : [notTold(done.untold, v)])].join(' ') : confirm(said, h, v, done.untold), done.told ? say('bankHasIt', { amount: h.f.money(done.told.n, done.told.unit) }, quiet) : '', done.settled ? open(done.settled, h, quiet) : '', ringsSay(done.rings, h, v), warn.length ? mustNot(warn, quiet) : ''].filter(Boolean).join(' ') };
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
async function settings(acts: Done[], h: Hands, v: Voice): Promise<Pick<Answer, 'line' | 'change' | 'opens' | 'week'> | undefined> {
  const quiet = plainVoice(v), a = acts.find((x) => x.do === 'work_hours' || x.do === 'app' || x.do === 'week_was'); if (!a) return undefined;
  if (a.do === 'work_hours' && h.worksAt) {
    const m = await import('./work-hours.ts'), of = (x: Done) => ({ at: x.time!, minutes: (Date.parse(`2026-01-01T${x.end}:00Z`) - Date.parse(`2026-01-01T${x.time}:00Z`) + 864e5) % 864e5 / 6e4 }), all = acts.filter((x) => x.do === 'work_hours'), on = (a.on ?? []).filter((d) => d < 7), w = { on: on.length ? on : [1, 2, 3, 4, 5], ...of(a), ...(all[1] ? { more: of(all[1]) } : {}) }, change = await h.worksAt(w);
    return change ? { change, line: m.hoursLine(w, h.f.clock, v) } : { line: say('notChanged', {}, quiet) };
  }
  if (a.do === 'app' && h.appIs && h.apps) { const is = h.apps().filter((x) => fold(x.name) === fold(a.what!)), as = a.kind as 'takes' | 'useful' | 'none'; if (!is.length) return { line: say('noSuch', { thing: a.what! }, quiet) }; return { change: await h.appIs({ ids: is.map((x) => x.id), as }), line: (await import('./app-said.ts')).appLine({ name: is[0].name, as }) }; }
  if (a.do === 'week_was' && h.differs) {
    const mondays: Day[] = [], first = addDays(a.day!, -((dow(a.day!) + 6) % 7)); for (let d = first; d <= a.until! && mondays.length < 60; d = addDays(d, 7)) if (addDays(d, 6) < h.me.today) mondays.push(d);
    const x = mondays.length ? await h.differs(mondays) : { why: 'empty' as const }; return 'day' in x ? { line: x.line, opens: 'different', week: x.day } : { line: x.why === 'none' ? 'Nothing stood out then.' : x.why === 'few' ? 'There is too little on record from before that to say what is usual.' : 'Nothing is on record of that time.' };
  }
  return { line: say('notMine', {}, quiet) };
}
