// The first minute and the first days: how to be addressed, what people say, where the first sentence went, and one offer a day at most.
// docs/design/first-week.md has the words and the order.
import { orWhen } from '../near.ts';
import { addDays, type Day, dow, type Happening, type Id, isDose, isMoney, isThing, noDay, type Rec, type Thing, goesBy } from '@vidura/core';
import { DAYS } from '../agenda.ts';
import { say, type Voice } from '@vidura/assistant/lines';
import { UNSORTED } from '@vidura/money/unsorted';
import { WORDS_MAX } from '@vidura/assistant/counting';
import { openHours } from '../open-hour.ts';
import { byPhone, nextRing, promised, promises } from '../ringing.ts';
import { replyOf } from '../reply.ts';
import type { Row } from '../api.ts';
import { inWords, upper, weekday, tonight } from '../format.ts';
import { EXAMPLES, L } from '../lines.ts';
import { lockWords } from '../own-lock.ts';
import type { Device, FirstViews, Offer } from '../views/first.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { moment } from './futures.ts';
import { dayRow, goTo, inSentence, nameOf, ruleText, spent, asHere } from './rows.ts';

const voice = (c: Ctx): Voice => ({ address: c.address, lang: 'en' }), plain: Voice = { address: '', lang: 'en' };
const SOUTH_ASIA = new Set(['IN', 'PK', 'BD', 'LK', 'NP']);

/** The first thing said that became something, on the day it was said. Later days open it like any other answer. */
export function isFirst(c: Ctx, h: Happening, made: (id: Id) => Rec[]): boolean {
  if (h.when.day !== c.today || !made(h.id).length) return false;
  const at = (x: Happening) => x.when.start ?? x.when.day; let after = false;                        // two in one minute: the one written down first
  for (const x of c.s.haps()) { if (x.id === h.id) after = true; else if (x.act === 'said' && (at(x) < at(h) || (!after && at(x) === at(h))) && made(x.id).length) return false; } return true;
}
/** Where each thing went: what it is, when it comes, and the place it is kept in. */
export function placeRow(c: Ctx, r: Rec): Row {
  const go = goTo(c, r), base = (name: string, note: string | undefined, right: string): Row => ({ id: r.id, name, ...(note ? { note: upper(note) } : {}), right, ...(isDose(c.s, r) ? { dose: true as const } : {}), ...(go ? { go } : {}) });
  const on = (d: Day, at: string | undefined): [string, string] => { const day = c.f.day(d, { from: c.today, long: true }); return [at ? `${day}, ${c.f.clock(at)}` : day, d === c.today ? L.where.today : d <= addDays(c.today, 6 - ((dow(c.today) + 6) % 7)) ? L.where.week : L.where.later]; };
  if (!isThing(r)) { const paid = spent(r); return paid || r.effects.length ? base(dayRow(c, r).name, paid ? c.f.money(paid.n, paid.unit) : dayRow(c, r).right, L.where.track) : base(dayRow(c, r).name, ...on(r.when.day, r.when.start)); }
  if (r.rule) return base(r.name, `${ruleText(c, r.rule)}${r.rule.at ? ` ${L.at} ${c.f.clock(r.rule.at)}` : ''}`, r.rule.from > c.today ? L.where.from(c.f.day(r.rule.from, { from: c.today })) : L.where.today);
  if (r.role === 'task') { const h = c.s.touching(r.id).find((x) => x.thing === r.id && x.state === 'planned'); if (h) { const [when, where] = on(h.when.day, h.when.start); return base(r.name, `${when}${orWhen(c, h)}`, where); } return base(r.name, r.due ? `${L.by} ${c.f.day(r.due.day, { from: c.today })}` : undefined, L.where.none); }
  if (r.role === 'goal') { const t = c.s.things('line').find((l) => l.parent === r.id)?.target, day = t?.by ?? r.due?.day; return base(r.name, [t && c.f.amount(t.value, c.s.things('line').find((l) => l.parent === r.id)!.line!.unit), day && `${L.by} ${c.f.day(day, { from: c.today })}`].filter(Boolean).join(' ') || undefined, L.where.track); }
  if (r.role === 'line') return base(r.name, r.line?.unit === 'count' && r.line.shape === 'sum' ? L.countedWhenSaid : undefined, L.where.track);
  if (r.role === 'note') return base(r.name, undefined, L.where.notes);
  return base(r.name, undefined, r.role === 'known' ? L.where.known : '');
}

const small = (s: string) => /^\p{Lu}(?!\p{Lu})/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
/** What will happen now with each thing the first sentence made, from the records: the first time a person sees that they were understood. Undefined: something in it has no sentence of its own yet, and the usual answer stands.
 *  `hour`: the hour was said. One that was not is a proposal. A medicine has none that was not said or tapped. */
/** What begins with one of these is something to do: "to switch off the geyser", and not "of". */
const BEGINS = /^(?:be|go|do|switch|turn|stir|check|stretch|walk|leave|open|close|shut|wake|charge|iron|look|give|try|set|empty|unload|hang|take|bring|put|start|stop|lock|water|feed|pick|move|add|sleep|rest|breathe|get|join|help|wait|remove|drink|eat) (?=\S)|^(?:stretch|breathe|sleep|rest|walk|leave|eat)$/i;
export function understood(c: Ctx, made: Rec[], hour: boolean, said = '', sure = false): string | undefined {
  // They asked to be reminded, and the phone will ring for it: then the answer says that, in their own words (#75). Where nothing can ring it says where the thing stands.
  const theirs = /\bremind(?:er| me)\b.{0,40}?\bto\b/i.test(said), one = made.filter((r) => isThing(r) ? r.role !== 'person' : !r.thing).length === 1, reminds = (r: Thing): string | undefined => { if (!one || !promised(c, r, said, sure)) return undefined; if (/^do not /i.test(r.name)) return `not to ${r.name.slice(7)}`; const s = /^The /.test(r.name) ? small(r.name) : inSentence(r.name), first = r.name.split(' ')[0], verb = s !== r.name && /^\p{L}+ing\b/u.test(s) && !/^the /.test(s); return verb || BEGINS.test(r.name) || (theirs && !/^\p{Lu}{2}/u.test(first) && !/^Do$/.test(first)) ? `to ${small(r.name)}` : `of ${s}`; };
  const own = new Set(made.filter(isThing).map((t) => t.id)), dose = (own: string, time: string) => { const name = /\b(?:tablet|pill|capsule|drop|syrup|injection|medicine|vitamin|insulin|inhaler|spray|cream|ointment)s?\b/i.test(own) ? `the ${small(own)}` : own; return promises(c) ? W.ask(name, time) : W.repeat(name, time); }, near = (d: Day) => d === addDays(c.today, 1) ? 'tomorrow' : d < addDays(c.today, 7) ? moment(c, { day: d }) : c.f.day(d, { from: c.today, long: true }), when = (w: { day: Day; start?: string }) => `${tonight(w.start, c.today) ? 'tonight' : near(w.day)}${w.start ? ` ${L.at} ${c.f.clock(w.start)}` : ''}`, W = L.first.will;
  // "I will keep writing to the landlord" would be a promise to write. What is to be done stands in its own words.
  const asTask = (name: string) => { const s = inSentence(name); return /^\p{L}+ing\b/u.test(s) && s.toLowerCase() !== name.toLowerCase() ? L.quote(name) : s; };
  const clause = (r: Rec): string | undefined => {
    if (!isThing(r)) { if (r.via === 'read' || r.effects.some((e) => e.kind === 'serves' && isMoney(e.unit))) return undefined;   // the usual answer names the plan it was for, and what the bank had told already
      const paid = spent(r); if (paid && c.s.find(paid.into)?.line?.kind === 'spend') return paid.into === UNSORTED && r.when.day.slice(0, 7) !== c.today.slice(0, 7) ? undefined /* of another month: the usual answer names its day */ : W.count(c.f.money(paid.n, paid.unit), paid.into === UNSORTED ? undefined : small(c.s.find(paid.into)?.name ?? '')); const read = r.effects.find((e) => e.kind === 'reads'), line = c.s.find(read?.thing); if (line) return W.line(small(line.name)); return r.state === 'planned' && !r.effects.length ? W.hold(when(r.when), inSentence(nameOf(c.s, r))) : undefined; }
    if (r.rule) {
      if (isDose(c.s, r) && r.about && r.about !== c.w.me) return undefined;   // somebody else's: the usual answer names them
      if (c.s.find(r.serves)?.line?.kind === 'fund') return undefined;   // what goes into a fund has no place in the day. The usual answer says how much, how often and from when
      if (!isDose(c.s, r) && r.rule.until) return undefined;             // the usual answer says the last day
      if (r.does?.some((e) => e.kind === 'moves' && isMoney(e.unit))) return undefined;   // the rent: the usual answer says the sum
      if (isDose(c.s, r) && r.rule.until !== r.rule.from && (r.rule.until || r.rule.from > addDays(c.today, 1) || (r.rule.on?.length ?? 1) > 1)) return undefined;   // on some days, from a day or until one: the usual answer says the whole rule
      const { at, freq, every, on, from } = r.rule, days = on?.length ? on : [dow(from)], part = (every ?? 1) === 1 && freq === 'month' ? `every month on ${r.rule.monthDay === 31 ? 'the last day' : `day ${r.rule.monthDay ?? +from.slice(8)}`}` : (every ?? 1) > 1 ? ruleText(c, r.rule) : freq === 'week' ? days.length === 5 && !days.includes(0) && !days.includes(6) ? 'every weekday' : days.length === 1 ? `every ${weekday(addDays('2026-12-20', days[0]))}` : ruleText(c, r.rule) : !at ? 'every day' : at < '12:00' ? 'each morning' : at < '17:00' ? 'each afternoon' : at < '21:00' ? 'each evening' : 'each night';   // 20 December 2026 is a Sunday
      // With a day left out, not every one of them rings, and the usual line names it.
      const but = except(c, r), ring = but ? undefined : reminds(r);
      const time = at ? `${L.at} ${c.f.clock(at)}` : '', unless = at && !hour && !isDose(c.s, r) ? L.first.unless : ''; if (isDose(c.s, r) && r.rule.until === from) return `${dose(r.name, `${when({ day: from, ...(at ? { start: `${from}T${at}` } : {}) })}, ${L.first.thisOnce}`)}${unless}`; return isDose(c.s, r) ? `${dose(r.name, [time, part].filter(Boolean).join(' '))}${unless}` : `${ring ? W.remind(ring, [time, part].filter(Boolean).join(' ')) : W.repeat(inSentence(r.name), [part, time].filter(Boolean).join(' '))}${but}${unless}`;
    }
    const long = (t: Thing) => `${asTask(t.name)}${t.minutes ? `, ${c.f.minutes(t.minutes)}` : ''}`;                      // the hours that were said, and never a guess
    if (r.role === 'task') { const h = c.s.touching(r.id).find((x) => x.thing === r.id && x.state === 'planned'); const ring = h && reminds(r); return h ? ring ? W.remind(ring, when(h.when)) : W.hold(when(h.when), /^The /.test(r.name) ? small(r.name) : inSentence(r.name)) : r.due ? W.until(long(r), near(r.due.day)) : W.noDay(long(r)); }
    if (r.role === 'goal') return [...c.s.things('line')].some((x) => x.parent === r.id && x.wanted !== undefined) ? undefined /* the usual answer names the sum and asks for the day */ : W.goal(inSentence(r.name, 'the'));
    if (r.role === 'line') return r.line?.unit === 'count' && r.line.shape === 'sum' ? W.tally(small(r.name)) : r.page === 'body' || r.page === 'time' ? W.line(small(r.name)) : undefined;
    return r.role === 'note' ? W.note : undefined;
  };
  // A plan is told with its task, a line with what it serves, and nobody is told that a person was written down.
  const told = made.filter((r) => isThing(r) ? !(r.role === 'person' || r.role === 'service' || (r.role === 'line' && ((!!r.parent && own.has(r.parent)) || made.some((x) => (isThing(x) ? x.serves === r.id : x.effects.some((e) => e.thing === r.id)))))) : !(r.thing && own.has(r.thing))), all = [...told.filter((r) => isDose(c.s, r)), ...told.filter((r) => !isDose(c.s, r))].map(clause);   // a medicine first, also when its hour had to be asked for

  if (!all.length || all.length > 3 || all.some((x) => !x)) return undefined; const last = all.pop()!; return W.say(c.address ? `, ${c.address}` : '', all.length ? `${all.join(', ')}, and ${last}` : last);
}

// ---- one offer a day

/** An offer is remembered as the days it was seen. Two are enough, and one for the tile: it does not come back. */
const offered = (c: Ctx, key: Offer['key']): Thing | undefined => c.s.find(`offer:${key}`);
const daysOf = (t: Thing | undefined): Day[] => t?.text?.split(' ').filter(Boolean) ?? [];
export const KEYS = ['ring', 'home', 'lock', 'keep', 'calendar', 'health', 'statement', 'mail', 'place', 'tile', 'counts'] as const satisfies readonly Offer['key'][];
/** `seen`: it was drawn today. `taken` and `no` end it. */
/** The days that the same sentence left out: "every Monday, except Mon 28 Dec". They are read from what stands on record. */
function except(c: Ctx, r: Thing): string {
  const by = new Set(r.from?.map((x) => x.id)), days = c.s.touching(r.id).filter((h) => h.thing === r.id && !!h.slot && h.state === 'skipped' && h.from?.some((x) => by.has(x.id))).map((h) => h.slot!).sort(), say = (d: Day) => c.f.day(d, { from: c.today });
  if (!days.length) return '';
  // Days that follow one another are said by the first and the last of them, and never across one that stands.
  const stands = c.s.between(days[0], days.at(-1)!).filter((h) => h.thing === r.id && h.state === 'planned').map((h) => h.when.day), runs: Day[][] = []; for (const d of days) { const last = runs.at(-1); if (last && !stands.some((x) => x > last.at(-1)! && x < d)) last.push(d); else runs.push([d]); }
  const all = runs.flatMap((x) => (x.length > 3 ? [`${say(x[0])} to ${say(x.at(-1)!)}`] : x.map(say))); return L.first.except(all.length > 2 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all.join(' and '));
}
export function noted(c: Ctx, key: Offer['key'], how: 'seen' | 'taken' | 'no'): Thing[] {
  const was = offered(c, key), days = daysOf(was); if (how === 'seen' && (days.includes(c.today) || (was?.state === 'done' && !COMES_BACK.has(key)))) return [];
  return [{ ...(was ?? { id: `offer:${key}`, role: 'service' as const, name: key, by: c.w.me, via: 'worked' as const, made: c.now }), text: [...new Set([...days, c.today])].join(' '), state: how === 'seen' ? 'open' : 'done' }];
}
/** What one lost device would take everything without comes back, a week after it was last seen or refused, for as long as that is so. Whoever draws these has looked whether it still is. */
const COMES_BACK = new Set<Offer['key']>(['lock', 'keep']);
function open(c: Ctx, key: Offer['key']): boolean {
  const t = offered(c, key), days = daysOf(t), others = KEYS.some((k) => k !== key && daysOf(offered(c, k)).includes(c.today)); if (COMES_BACK.has(key) && days.length && !days.includes(c.today)) return days.at(-1)! <= addDays(c.today, -7) && !others;
  if (t?.state === 'done') return false; if (days.includes(c.today)) return true;
  return days.length < (key === 'tile' ? 1 : 2) && !others;
}
/** Has anything been said here for so many days? */
const since = (c: Ctx, days: number): boolean => { for (const h of c.s.haps()) if (h.act === 'said' && h.when.day <= addDays(c.today, -days)) return true; return false; };
/** Would the records outlive this device? A passkey that stays on it goes with it. */
export const copied = (c: Ctx): boolean => !!c.place.ways?.some((w) => !w.unsure && !w.stays) || !!c.place.paper || (c.place.devices ?? []).filter((d) => !d.closed).length > 1;
/** Have more than so many things been said here? */
const over = (c: Ctx, most: number): boolean => { let n = 0; for (const h of c.s.haps()) if (h.act === 'said' && ++n > most) return true; return false; };
/** More has been said here than anyone wants to say again. An empty icon would then be a loss. */
const full = (c: Ctx): boolean => over(c, 3);

function underAnswer(c: Ctx, made: Rec[], device: Device): Offer | undefined {
  const hours = made.map((r) => nextRing(c, r)?.slice(11)).filter((x): x is string => !!x), phone = c.place.kind === 'phone';
  if (device.ring === 'ask' && phone && hours.length && open(c, 'ring')) return { key: 'ring', line: say('askNotify', { time: c.f.clock(hours[0]) }, plain), button: L.offer.allow };
  // A page rings once there is a locked copy. What our server then knows stands beside the question. It is asked under every answer with an hour, because somebody asked to be reminded: a question that comes twice and then no more left them with a silence that nobody had spoken of.
  // What lies more than three weeks ahead does not wait for a browser yet, so nothing is asked with its hour.
  if (device.ring === 'ask' && !phone && c.place.vault) { const at = made.filter((r) => byPhone(c, r) !== 'yes').map((r) => nextRing(c, r)).find((x) => !!x && x.slice(0, 10) <= addDays(c.today, DAYS))?.slice(11); if (at) return { key: 'ring', line: say('askNotifyPage', { time: c.f.clock(at) }, plain), button: L.offer.allow }; }
  if (device.home && !copied(c)) {
    if (!full(c)) return !open(c, 'home') ? undefined : { key: 'home', line: say('askHome', {}, plain), button: L.offer.how, more: L.offer.homeSteps };
  }
  // Decision 070: at the first thing kept in a browser, which may clear what it holds, and at the third on a phone. Only once there is a locked copy for a way in to open.
  if (c.place.own === 'google') { /* with Google as the one way in no other is offered (issue 171) */ }
  else if (c.place.vault && !copied(c) && (!phone || over(c, 2))) {
    if (device.finger && !c.place.ways?.some((w) => w.stays)) { if (open(c, 'lock')) return { key: 'lock', line: say('askLock', lockWords(c.place.own), plain), button: L.offer.lock }; }
    else if (open(c, 'keep')) return { key: 'keep', line: say(device.home ? 'askKeep' : 'askPaper', {}, plain), button: L.offer.makeKey, go: { to: 'recovery' } };
  } else if (device.home && !copied(c) && open(c, 'keep')) return { key: 'keep', line: say('askKeep', {}, plain), button: L.offer.makeKey, go: { to: 'recovery' } };
  if (!phone) return typed(c, made);
  if (made.some((r) => !isThing(r) && r.state === 'planned' && r.give === 'fixed') && !c.s.find('reads:calendar') && open(c, 'calendar')) return { key: 'calendar', line: say(made.some((r) => !isThing(r) && /\b(doctor|dentist|clinic|hospital|scan|check-?up|physio)\b/i.test(r.text ?? '')) ? 'askCalendar' : 'askMeetings', {}, plain), button: L.offer.connect };
  if (made.some((r) => !isThing(r) && r.effects.some((e) => goesBy(e.thing, 'sleep') || goesBy(e.thing, 'steps'))) && since(c, 2) && !c.s.find('reads:health') && open(c, 'health')) return { key: 'health', line: say('askHealth', {}, plain), button: L.offer.connect };
  if (device.tile && open(c, 'tile')) return { key: 'tile', line: say('askTile', {}, plain), button: L.offer.add };
  return typed(c, made);
}
/** Three payments typed by hand, from the fifth day on. */
function typed(c: Ctx, made: Rec[]): Offer | undefined {
  if (!made.some((r) => !isThing(r) && spent(r)) || !since(c, 4) || c.s.things('file').length || !open(c, 'statement')) return undefined;
  const n = c.s.between(addDays(c.today, -14), c.today).filter((h) => h.act === 'do' && h.via === 'said' && spent(h)).length; return n >= 3 ? { key: 'statement', line: say('askStatement', { n: inWords(n) }, plain), button: L.offer.giveOne, go: { to: 'reads' } } : undefined;
}
/** Sunday evening: what has no day may be placed. */
function onDay(c: Ctx): Offer | undefined {
  const all = noDay(c.s, c.w.me, c.today), n = all.length; if (dow(c.today) !== 0 || c.now.slice(11) < '17:00' || !n || !open(c, 'place')) return mayCount(c);
  return { key: 'place', line: say(n === 1 ? 'sundayPlaceOne' : 'sundayPlace', { n: upper(inWords(n)), thing: all[0].name }, voice(c)), button: L.offer.place };
}

/** After something Vidura cannot do yet: shall it tell the people who make it? One offer for a kind of wish in a week, and none to somebody who said that nothing about their use may go. */
function wishOffer(c: Ctx, h: Happening): Offer | undefined {
  const kind = replyOf(h)?.wish, text = h.text ?? '', last = kind && c.s.find(`offer:wish:${kind}`), [day, turn] = last?.text?.split(' ') ?? [];
  if (!kind || !c.counts || c.counts.state === 'no' || !c.telling || c.telling.never(text) || (last?.state === 'done' && turn === h.id) || (day && turn !== h.id && day > addDays(c.today, -7))) return undefined;
  return { key: 'wish', line: say('askWish', {}, plain), button: L.offer.showWords, no: L.offer.noThanks, words: kind === 'language' ? L.offer.answerIn('my own language') : c.telling.shown(c, text), max: WORDS_MAX };
}
/** What became of it, by its kind and the answer it stood under. */
export function wished(c: Ctx, turn: Id | undefined, how: 'seen' | 'taken' | 'no'): Thing[] {
  const h = c.s.get(turn ?? ''), kind = h && !isThing(h) ? replyOf(h)?.wish : undefined; if (!h || !kind) return []; const id = `offer:wish:${kind}`, was = c.s.find(id), text = `${c.today} ${h.id}`, state = how === 'seen' ? 'open' as const : 'done' as const;
  return was?.text?.endsWith(` ${h.id}`) && (was.state === 'done' || how === 'seen') ? [] : [{ ...(was ?? { id, role: 'service' as const, name: 'wish', by: c.w.me, via: 'worked' as const, made: c.now }), text, state }];
}

/** In the second week and on a calm day: may this device answer? Both answers are as near, and neither is asked for again. */
function mayCount(c: Ctx): Offer | undefined {
  return c.counts?.state === 'ask' && since(c, 7) && open(c, 'counts') && c.telling?.calm(c) ? { key: 'counts', line: say('askCounts', {}, plain), about: L.counts.about, button: L.counts.yes, no: L.counts.no, go: { to: 'leaves' } } : undefined;
}

/** One question at a time: while one of Vidura's is open on this page, nothing else is offered on it. What would have been waits for the answer, or for the next sentence that has one. */
function asking(c: Ctx, turn: Id | undefined): boolean {
  if (turn === undefined) return openHours(c).open.length > 0;
  const h = c.s.get(turn), r = h && !isThing(h) ? replyOf(h) : undefined; return r?.state === 'asking' || r?.state === 'choosing' || r?.state === 'stopped' || (r?.waits === 'unasked' && c.model === 'ask');
}

export const firstViews: Impl<FirstViews> = {
  hello(c) {
    const h = c.now.slice(11), key = h >= '23:00' || h < '05:00' ? 'hello' : h < '12:00' ? 'helloMorning' : h < '17:00' ? 'helloAfternoon' : 'helloEvening', name = { label: L.first.byName }, titles = [{ label: L.first.madam, as: 'madam' }, { label: L.first.sir, as: 'sir' }];
    return { line: say(key, {}, plain), about: L.first.about, leaves: L.whatLeaves(c.place.kind), ask: say('helloAddress', {}, plain), ways: SOUTH_ASIA.has(c.country) ? [...titles, name] : [name, ...titles] };
  },
  begin: (c) => ({ line: c.address ? say('firstSay', {}, voice(c)) : say('firstSayBare', {}, plain), title: L.first.title, could: EXAMPLES.first.filter((x) => !c.medicines || x !== EXAMPLES.dose).map((x) => asHere(c, x)), foot: L.first.foot }),
  offer(c, { turn, device }) {
    if (asking(c, turn)) return {};
    const bad = !c.telling || c.telling.bad(c);
    if (turn === undefined) { if (bad) return {}; const offer = onDay(c); return offer ? { offer } : {}; }
    const h = c.s.get(turn); if (!h || isThing(h) || h.when.day !== c.today) return {};
    const state = h.reply?.state, made = c.s.witnessedBy(turn).filter((r) => r.id !== turn), offer = (state === 'done' || state === 'asking') && made.length ? underAnswer(c, made, device) : undefined;
    // On a bad day nothing is offered. Only a medicine that could not ring still says so.
    if (bad) return offer?.key === 'ring' && made.some((r) => isDose(c.s, r)) ? { offer } : {};
    const wish = offer ? undefined : wishOffer(c, h), one = offer ?? wish; return one ? { offer: one } : {};
  },
};
