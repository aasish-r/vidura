// What is shared with others: "Add milk to our list", "Tell the family that the school is shut on Friday", "Who has the car papers?" (docs/decisions/212, 228). The model says what was asked for, beside
// the ordinary act and without hearing whether there is a group at all. Which group it is, who is in it and what stands there is found here, on the device, and none of it goes to a model.
import { bareCall, type Day } from '@vidura/core';
import type { Done, Heard } from './acting.ts';
import type { Deed } from './acts.ts';
import type { Answer, Hands, Leads, Option, Shares, SharedThing, SharedWith } from './hands.ts';
import type { Voice } from './lines.ts';
import { saysMedicine } from './medicine-words.ts';
import { sealed } from './secrets.ts';
import { sayShelf } from './shelf-lines.ts';
import { called as calledSo } from './shelf-whom.ts';
import { apartBy } from './which.ts';

type ShelfDeed =
  /** `whom`: one person whom it is for. `unknown`: they named a group that is none of theirs, and each of theirs is offered. */
  | { do: 'add'; on: Meant; role: 'task' | 'known'; things: string[]; whom?: string; unknown?: string; day?: Day }
  | { do: 'share'; on: Meant; what: string }
  | { do: 'list'; on: SharedWith[] }
  | { do: 'mark'; how: 'done' | 'take' | 'give'; of: Found[] }
  | { do: 'askone'; ways: { on: SharedWith; who: string; name: string; thing?: SharedThing; maybe?: true }[]; sure: boolean; what: string; name: string; day?: Day; /** The same on several days, in their order. */ days?: Day[] }
  /** Nobody in any group is called so, as far as anybody has said. `among`: several are, and only these are offered. */
  | { do: 'whois'; name: string; what: string; day?: Day; among?: { on: SharedWith; who: string; name: string }[] }
  /** The thing stands in a group, and nobody there is called so. */
  | { do: 'who'; of: Found[]; name: string }
  | { do: 'call'; on: SharedWith; as: string }
  | { do: 'ask'; words: string; of: Found[] }
  /** It is for others, and not from here: a medicine, a sum of money. */
  | { do: 'stays' };
export interface Found { on: SharedWith; thing: SharedThing }
/** Which groups a word may mean. `sure`: exactly this one, because it was named, or because there is no other. Otherwise the person is asked, and never told which is likely. */
export interface Meant { all: SharedWith[]; sure: boolean }
const flat = (s: string): string => s.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/ +/g, ' ').trim();
const bareName = (s: string): string => flat(s).replace(/^(?:the|our|my|a|an) /, '');
const cap = (s: string): string => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
/** Without the mark of whose it is: "my parents'" is "my parents". */
const plain = (s: string): string => flat(s).replace(/'s?(?= |$)/g, '');
/** The words that the instructions let stand for all groups in place of a name. */
const OURS = new Set(['our', 'us', 'everybody', 'everyone', 'all of us']);
const list = (all: string[], and = 'and'): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${and} ${all.at(-1)}`);
const bones = (s: string): string[] => bareName(s).split(' ').map((w) => w.replace(/'s?$/, '')).filter((w) => w.length > 2 && !/^(?:and|the|our|group|list|aur)$/.test(w));
/** "The family group" and "the family list" are said of a group that is called "Family". */
const bare = (w: string): string => w.replace(/(?<=\S) (?:group|list)$/, '');
/** A group that is called so: by its whole name, by what this person calls it, or by one word of its name, as "the flat" for "Flat 402". */
const named = (w: string, all: SharedWith[]): SharedWith[] => { const by = byName(w, all); return by.length || bare(w) === w ? by : byName(bare(w), all); };
const byName = (w: string, all: SharedWith[]): SharedWith[] => { const whole = all.filter((s) => bareName(s.name) === w || (s.called && bareName(s.called) === w)); return whole.length ? whole : all.filter((s) => bones(s.name).some((x) => same(x, w))); };
/**
 * The order is the whole safety, because what somebody has read cannot be taken back: a group that is named is taken. With one group in all, "our" is that one. A person is no group:
 * "tell Arjun" is taken for the group of just the two only where he is in no other, for elsewhere others would read it too. Everything else is asked.
 */
function meant(who: string, all: SharedWith[]): Meant | undefined {
  const w = plain(bareName(who)); if (OURS.has(w) || OURS.has(bare(flat(who)))) return { all, sure: all.length === 1 };
  const by = named(w, all), has = all.filter((s) => s.people.some((p) => !p.me && isCalled(p, w))), both = all.filter((s) => by.includes(s) || has.includes(s)); if (!both.length) return undefined;
  return { all: both, sure: both.length === 1 && (by.length === 1 || both[0].people.length === 2) };
}
const SMALL = new Set(['the', 'a', 'an', 'my', 'our', 'your', 'to', 'of', 'for', 'in', 'on', 'at']);
const tokens = (s: string): string[] => flat(s).split(' ').map((w) => w.replace(/'s?$/, '')).filter((w) => w && !SMALL.has(w));
const same = (a: string, b: string): boolean => a === b || (a.length > 3 && b.length > 3 && (a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`));
const every = (all: SharedWith[]) => all.flatMap((on) => on.items.map((thing) => ({ on, thing })));
/** An open thing that is called just that. */
const called = (what: string, all: SharedWith[]): Found[] => { const t = tokens(what); return !t.length ? [] : every(all).filter(({ thing }) => { const n = tokens(thing.name); return thing.role === 'task' && !thing.done && n.length === t.length && n.every((w) => t.some((x) => same(w, x))); }); };
/** What stands there about it: every word that was asked for has to be in it. The newest first. */
const about = (what: string, all: SharedWith[]): Found[] => { const t = tokens(what); return !t.length ? [] : every(all).filter(({ thing }) => { const n = tokens([thing.name, thing.text, ...thing.also ?? []].filter(Boolean).join(' ')); return t.every((w) => n.some((x) => same(w, x))); }).sort((a, b) => (a.thing.made < b.thing.made ? 1 : -1)); };

/** What the model takes for a change to something on record, and names nothing there: "Add milk to family group for my sister" is that as easily as a new task. It is about the group then, or it would be about nothing. */
const LOOSE = new Set<Done['do']>(['correct', 'move', 'put_in', 'take_out']);
/** Acts that may stand beside something for others. A payment, a dose and whatever else changes their own records is done as it stands. */
const BESIDE = new Set<Done['do']>(['task', 'event', 'note', 'words', 'remember', 'done', 'drop', 'log', 'cannot', 'ask_records', 'ask_words', 'ask_known']), LOOKS = new Set<Done['do']>(['ask_records', 'ask_words', 'ask_known']), OPEN = new Set<string | undefined>([undefined, 'open', 'due', 'when', 'last']);
/** What the model calls by a sign comes back as its name. `stands`: do these words stand in the sentence, letter for letter? A group or a person that nobody named is taken for none. */
interface Said { text: string; name(x: string): string; stands(x: string): boolean; /** The group whose page they are looking at. */ here?: string }

/** What one act means for the groups there are, or nothing: then it is done as it stands. */
export function forGroups(a: Done, all: SharedWith[], said: Said): ShelfDeed | undefined {
  if (!all.length) return undefined;
  const s = a.shared, things = (s?.things ?? []).map((x) => said.name(x).trim()).filter(Boolean), on = s?.with && said.stands(s.with) ? meant(said.name(s.with), all) : undefined;
  if (LOOKS.has(a.do)) {
    if (s?.how === 'list') return on && { do: 'list', on: on.all }; if (a.id || (a.do === 'ask_records' && !OPEN.has(a.kind))) return undefined;
    // "Who repairs the geyser at my parents'?" The group is where to look, and no word that has to stand there.
    const what = said.name(a.what ?? things[0] ?? ''), ws = tokens(what), at = [...new Set([...a.who ? named(plain(bareName(said.name(a.who))), all) : [], ...on?.sure ? on.all : [], ...ws.flatMap((w) => (named(w, all).length === 1 ? named(w, all) : []))])], rest = at.length ? ws.filter((w) => !named(w, at).length) : ws;
    const here = rest.length ? about(rest.join(' '), at.length ? at : all) : [], of = here.length ? here : about(ws.join(' '), all); return of.length ? { do: 'ask', words: ws.join(' '), of } : undefined;
  }
  if (!s || !things.length) return undefined; const goes = s.how === 'put' || s.how === 'tell' || s.how === 'ask' || s.how === 'copy';
  // A medicine is set and marked in one's own records alone, and a sum of money stands there. That it did not go to the others is said.
  if (goes && (a.sum !== undefined || (a.medicine && a.medicine !== 'no'))) return on ?? (s.asks && asks(said.name(s.asks), all).length) ? { do: 'stays' } : undefined;
  if (!(BESIDE.has(a.do) || (LOOSE.has(a.do) && !a.id)) || a.sum !== undefined || (a.medicine && a.medicine !== 'no')) return undefined;
  if (s.how === 'put') { const unknown = !on && s.with && said.stands(s.with) ? said.name(s.with).trim() : '', to = on ?? (unknown ? { all, sure: false } : undefined), whom = oneWhom(s, a, things, all, said); return to && { do: 'add', on: to, role: 'task', things: things.map(cap), ...(whom ? { whom } : {}), ...(unknown ? { unknown } : {}) }; }
  if (s.how === 'tell') return on && { do: 'add', on, role: 'known', things: things.map(cap) };
  if (s.how === 'copy') return on && { do: 'share', on, what: things[0] };
  if (s.how === 'call') { const by = s.with && said.stands(s.with) ? named(plain(bareName(said.name(s.with))), all) : []; return by.length === 1 && things[0].length < 40 && tokens(things[0]).length ? { do: 'call', on: by[0], as: things[0] } : undefined; }
  if (s.how === 'ask') {
    if (!s.asks || !said.stands(s.asks)) return undefined; const who = said.name(s.asks), name = who.trim().replace(/^(?:my|our|the)\s+/i, ''), everywhere = asks(who, all), day = a.until ?? a.day, when = day ? { day } : {}, what = cap(things[0]);
    // A group that was named, or else the one they are looking at, where this person is in it.
    const spoken = on ?? spokenOf(said.text, all), group = spoken ?? (everywhere.some((x) => x.on.id === said.here) ? { all: all.filter((g) => g.id === said.here), sure: true } : undefined), at = group ? everywhere.filter((x) => group.all.includes(x.on)) : everywhere;
    // The group is clear and the person is not in it: the thing goes there, and who is missing is said.
    if (group && !at.length && !isMe(who, all)) return { do: 'add', on: group, role: 'task', things: things.map(cap), whom: who.trim(), ...when };
    if (!at.length) {
      if (isMe(who, all)) return undefined; const of = called(things[0], all), met = all.filter((g) => g.unmet?.some((u) => bareCall(u.name) === bareCall(name)));
      // It was asked before. Whoever is waited for gets it where they will come in, and for nobody it is a task of one's own.
      const yet = met.filter((g) => g.unmet!.some((u) => u.is === 'yet' && bareCall(u.name) === bareCall(name))); if (yet.length) return { do: 'add', on: { all: yet, sure: yet.length === 1 }, role: 'task', things: things.map(cap), whom: who.trim(), ...when };
      if (all.every((g) => met.includes(g)) || !somebody(who)) return undefined;
      return of.length ? { do: 'who', of, name } : { do: 'whois', name, what, ...when };
    }
    const there = called(things[0], at.map((x) => x.on)), ways = there.length ? there.flatMap((f) => at.filter((x) => x.on === f.on).map((x) => ({ ...x, thing: f.thing }))) : at;
    // Two of that name in one group are two people, and nobody is guessed.
    if (new Set(ways.map((x) => x.on)).size !== ways.length) return there.length ? undefined : { do: 'whois', name, what, ...when, among: at };
    // Of what stands there already: in the group where it stands. With one group that they share, it is that one.
    return { do: 'askone', ways, sure: ways.length === 1, what, name, ...when };
  }
  if (s.how === 'list' || things.length > 1) return undefined; const of = called(things[0], all); return of.length ? { do: 'mark', how: s.how, of } : undefined;
}
const SELF = new Set(['me', 'i', 'my', 'mine', 'myself', 'self']), isMe = (who: string, all: SharedWith[]): boolean => SELF.has(plain(who)) || all.some((g) => g.people.some((p) => p.me && isCalled(p, plain(who))));
/** For whom a thing is that goes onto a list: the one who is asked, or the person of the act, where the thing itself does not name them. "A gift for Amma" says it already, and Amma is not asked for it. */
function oneWhom(s: NonNullable<Done['shared']>, a: Done, things: string[], all: SharedWith[], said: Said): string | undefined {
  const x = s.asks ?? a.who ?? a.whose; if (!x || !said.stands(x)) return undefined; const who = said.name(x).trim(), w = plain(bareName(who));
  return !w || isMe(who, all) || w === plain(bareName(said.name(s.with ?? ''))) || named(w, all).length || (!s.asks && things.some((t) => ` ${plain(t)} `.includes(` ${w} `))) ? undefined : who;
}
/** The model gives no group beside somebody who is asked. "The family group" and "the family list" name one all the same, word for word. "The family doctor" does not. */
function spokenOf(text: string, all: SharedWith[]): Meant | undefined {
  const t = ` ${plain(text)} `, by = all.filter((g) => [bareName(g.name), g.called ? bareName(g.called) : '', ...bones(g.name)].some((n) => n && [' group ', ' list '].some((x) => t.includes(` ${n}${x}`)))); return by.length ? { all: by, sure: by.length === 1 } : undefined;
}
/** By what this person calls them, or by what they call themselves. */
const isCalled = (p: { name: string; own?: string; calls?: string[] }, w: string): boolean => !!w && [p.name, p.own, ...p.calls ?? []].some((n) => !!n && (flat(n) === w || bareName(n) === bareName(w)));
/** Everybody in a group who is called so, and in which. Never oneself. Once it was said who Amma is, it is that one, and not somebody else who goes by Amma there; one who has the same name in another group may be the same person, so that group is offered too. */
function asks(who: string, all: SharedWith[]): { on: SharedWith; who: string; name: string; /** Only the name says so: a tap on that group makes it certain. */ maybe?: true }[] {
  const w = plain(who), every = all.flatMap((on) => on.people.filter((p) => !p.me).map((p) => ({ on, p }))), told = every.filter(({ p }) => p.calls?.length && isCalled({ name: '', calls: p.calls }, w)), own = new Set(told.map(({ p }) => flat(p.own ?? p.name))), is = told.length ? every.filter((x) => told.includes(x) || (!x.p.calls && own.has(flat(x.p.own ?? x.p.name)) && !told.some((y) => y.on === x.on))) : every.filter(({ p }) => isCalled(p, w));
  return is.map(({ on, p }) => ({ on, who: p.id, name: p.name, ...(told.length && !p.calls ? { maybe: true as const } : {}) }));
}
/** A name or a relative. "The doctor" and "family doctor" are neither, and nobody is asked who that is. */
const somebody = (said: string): boolean => { const name = said.trim().replace(/^(?:my|our|the|an?)\s+/i, ''); return calledSo(name).who !== name || /\p{Lu}/u.test(name) || !/\s/.test(said.trim().replace(/^(?:my|our)\s+/i, '')); };

/** Money that somebody names with its sign or its word. A price on a shopping list is money too. */
const MONEY = /[₹$€£]|(?<!\p{L})(?:rs\.?|inr|rupees?|rupaye|dollars?|euros?|salary|bank|account|loan|emi)(?!\p{L})/iu;
const BODY = /(?<!\p{L})(?:sugar|bp|blood|fever|period|cramps?|pregnan\p{L}*|diagnos\p{L}*|depress\p{L}*|tablet|dose|weight is|report)(?!\p{L})/iu;
/** "I take Xyzol at 8": something that is taken by the clock is a medicine, also when nobody knows the word. */
const BY_CLOCK = /(?<!\p{L})(?:take|takes|taking|took)(?!\p{L}).{0,60}(?<!\p{L})(?:at \d|every (?:day|morning|evening|night)|daily|twice|thrice|(?:one|two|three|\d) times|before (?:food|meals|bed)|after (?:food|meals))/iu;
/** May these words go to others? What is about a body, money or a secret does not, in this first piece. */
export const mayGo = (words: string, medicines: { name: string }[] = []): boolean => !saysMedicine(words) && !medicines.some((m) => ` ${flat(words)} `.includes(` ${flat(m.name)} `)) && !BY_CLOCK.test(words) && !sealed(words).length && !MONEY.test(words) && !BODY.test(words);

/** Something of the person's own by that name: to be done, or known. */
const own = async (what: string, h: Hands) => { const open = await h.find(what, 'open'); return open.length ? open : h.find(what, 'known'); };
const short = (x: string): string => (x.length > 60 ? `${x.slice(0, 57)}…` : x);
/** One of our own words, or the name that somebody gave themselves. */
const nameOf = (p: { name: string; me?: boolean } | null | undefined, v: Voice): string => (!p?.name ? sayShelf('someone', {}, v) : p.me ? sayShelf('you', {}, v) : p.name);

/** It goes to exactly this group. Whoever comes here knows which: it was named, there is no other, or they have just tapped it. */
export async function shared(x: Shares, h: Hands, v: Voice, base: Answer): Promise<Answer> {
  const on = h.shelves?.all.find((s) => s.id === x.on && !s.over), done = (line: string, change?: string): Answer => ({ ...base, state: 'done', line, ...(change ? { change, on: x.on } : {}) }); if (!on) return done(sayShelf('wentAway', {}, v));
  if (x.do === 'mark') { const thing = on.items.find((t) => t.id === x.id); return thing ? done(sayShelf(x.how === 'done' ? 'done' : x.how === 'take' ? 'yours' : 'free', { thing: thing.name, shelf: on.name }, v), await h.shelves!.mark(on.id, x.id, x.how)) : done(sayShelf('notFound', {}, v)); }
  if (x.do === 'ask') { const thing = on.items.find((t) => t.id === x.id), who = on.people.find((p) => p.id === x.ask); if (!thing || !who) return done(sayShelf('notFound', {}, v));
    const more = on.items.filter((t) => x.more?.includes(t.id)), changes = x.after ? [x.after] : []; for (const t of [thing, ...more]) changes.push(await h.shelves!.ask(on.id, t.id, x.ask)); return done(await askedNow(on, who, list([thing, ...more].map((t) => t.name)), x.calls, changes, h, v), changes.filter(Boolean).join('|')); }
  if (x.do === 'copy') {
    const line = sayShelf('copied', { things: x.name, shelf: on.name }, v); if (x.own) { const change = await h.shelves!.copy(on.id, x.own); return change ? done(line, change) : done(sayShelf('notThere', {}, v)); }
    return done(line, await h.shelves!.add(on.id, [{ role: x.role ?? 'known', name: x.name, ...(x.text ? { text: x.text } : {}) }]));
  }
  if (x.whom && x.role === 'task') return forOne(on, x.things, x.whom, h, v, base, x);
  const things = asThings(x.things, x.role).flatMap((t) => (x.days ?? [x.day]).map((day) => ({ ...t, ...(x.ask ? { meant: x.ask } : {}), ...(day ? { due: { day } } : {}) }))), who = on.people.find((p) => p.id === x.ask);
  if (who) { const changes = [await h.shelves!.add(on.id, things)]; return done(await askedNow(on, who, x.days ? `${short(x.things[0])}, ${list(x.days.map((d) => h.f.day(d, { from: h.me.today })))}` : dated(short(x.things[0]), x.day, h), x.calls, changes, h, v), changes.filter(Boolean).join('|')); }
  return done(sayShelf(x.role === 'known' ? 'told' : 'put', { things: list(x.things.map(short)), shelf: on.name }, v), await h.shelves!.add(on.id, things));
}
/** In the middle of a sentence: "your sister", "Amma". */
const whoOf = (p: { name: string }, v: Voice): string => (p.name ? calledSo(p.name).who : nameOf(p, v));
const dated = (thing: string, day: Day | undefined, h: Hands): string => (day ? `${thing}, ${h.f.day(day, { from: h.me.today })}` : thing);
/** They have just said who that is: it is kept for every later sentence, and the one Undo takes it back as well. Who it is in one more group is no news. */
async function askedNow(on: SharedWith, who: { id: string; name: string; own?: string }, thing: string, calls: string | undefined, changes: string[], h: Hands, v: Voice): Promise<string> {
  const line = (p: { name: string }) => sayShelf('asked', { who: whoOf(p, v), thing, shelf: on.name }, v); if (!calls) return line(who);
  const own = nameOf({ name: who.own ?? who.name }, v), had = h.shelves!.all.some((g) => g.people.some((p) => p.calls?.includes(bareCall(calls)))); changes.push(await h.shelves!.named(on.id, who.id, calls));
  const now = line(h.shelves!.all.find((g) => g.id === on.id)?.people.find((p) => p.id === who.id) ?? { name: calls }); return had || flat(own) === flat(calls) ? now : `${now} ${sayShelf('whoNow', { who: own, name: calls }, v)}`;
}
/** A name ends at two hundred letters, and what is longer stands whole below it. */
const asThings = (things: string[], role: 'task' | 'known'): { role: 'task' | 'known'; name: string; text?: string }[] => things.map((t) => (t.length > 200 ? { role, name: `${t.slice(0, 80).replace(/\s+\S*$/, '')}…`, text: t } : { role, name: t }));
/** Somebody who is not in the group yet, and the way to let them in. Vidura writes to nobody: the page makes the link, and they send it themselves. */
const inviteOf = (on: string, name: string, of: string[], v: Voice): Leads => { const c = calledSo(name); return { to: 'invite', label: sayShelf('invite', { whom: c.whom }, v), on, as: c.as, of }; };
const notYet = (on: SharedWith, name: string, of: string[], v: Voice, label = ''): Option => ({ key: `notin:${on.id}`, label: `${sayShelf('notInIt', { they: calledSo(name).they }, v)}${label}`, leads: inviteOf(on.id, name, of, v) });
/** They said that this person is not in the group yet. What went there stays there. */
export function toldNotIn(l: Leads, h: Hands, v: Voice, base: Answer): Answer {
  const on = l.to === 'invite' ? h.shelves?.all.find((s) => s.id === l.on && !s.over) : undefined; if (l.to !== 'invite' || !on) return { ...base, state: 'done', line: sayShelf('wentAway', {}, v) };
  return { ...base, state: 'done', line: sayShelf('notIn', { they: calledSo(l.as).they, shelf: on.name }, v), on: on.id, leads: l };
}
/** Things for one person, in a group that is certain. They go there first. Whoever is meant is asked for them; who cannot be found is asked about, or is not in it yet, and that is said. What stands there already does not come twice. */
async function forOne(on: SharedWith, things: string[], name: string, h: Hands, v: Voice, base: Answer, { day, yet }: { day?: Day; yet?: true } = {}): Promise<Answer> {
  const shelves = h.shelves!, had = things.map((t) => called(t, [on])[0]?.thing.id), miss = things.filter((_, i) => !had[i]), is = on.people.filter((p) => !p.me && isCalled(p, plain(name))), others = on.people.filter((p) => !p.me), words = { things: dated(list(things.map(short)), day, h), shelf: on.name }, changes: string[] = [], waited = on.unmet?.some((u) => u.is === 'yet' && bareCall(u.name) === bareCall(name));
  const before = new Set(on.items.map((t) => t.id)), one = is.length === 1 ? is[0] : undefined, c = calledSo(name); if (miss.length) changes.push(await shelves.add(on.id, asThings(miss, 'task').map((t) => ({ ...t, ...(one ? { meant: one.id } : {}), ...(day ? { due: { day } } : {}) }))));
  const old = had.filter((x) => x !== undefined), told = (a: Partial<Answer>): Answer => ({ ...base, state: 'done', on: on.id, ...(changes.length ? { change: changes.join('|') } : {}), ...a }); if (one) { for (const id of old) changes.push(await shelves.ask(on.id, id, one.id)); return told({ line: sayShelf('asked', { who: whoOf(one, v), thing: words.things, shelf: on.name }, v) }); }
  const of = [...old, ...(shelves.all.find((s) => s.id === on.id)?.items ?? []).filter((t) => !before.has(t.id) && miss.length && t.role === 'task').map((t) => t.id)];
  if (yet) changes.push(await shelves.unmet(on.id, c.as, 'yet'));
  if (!others.length || yet || waited) return told({ line: sayShelf('putFor', { ...words, who: c.who, they: c.they }, v), leads: inviteOf(on.id, name, of, v) });
  const text = sayShelf('putWho', { ...words, name: c.as }, v), ask = is.length ? is : others;
  return told({ state: 'asking', line: text, question: { text, options: [...ask.map((p): Option => ({ key: `who:${on.id}:${p.id}`, label: nameOf(p, v), shares: { on: on.id, do: 'ask', id: of[0], ...(of.length > 1 ? { more: of.slice(1) } : {}), ask: p.id, ...(is.length ? {} : { calls: c.as }), ...(changes.length ? { after: changes.join('|') } : {}) } })), ...(is.length ? [] : [notYet(on, name, of, v)])] } });
}
type Way = { on: SharedWith; shares: Shares };
/** The groups as buttons, in the order they stand in the list and in no other, and the way in which nobody else gets it. */
const asked = (ways: Way[], mine: Deed[], v: Voice, base: Answer, things?: string[], unknown?: string): Answer => ({ ...base, state: 'asking', question: { text: unknown && !things ? sayShelf('noSuchGroup', { name: unknown }, v) : things ? sayShelf('whichFor', { things: list(things.map(short)) }, v) : sayShelf('which', {}, v), options: [...ways.map(({ on, shares }) => ({ key: `group:${on.id}`, label: ways.some((w) => w.on !== on && w.on.name === on.name) ? `${on.name} (${list(on.people.filter((p) => !p.me).map((p) => p.name))})` : on.name, shares })), ...(mine.length ? [{ key: 'mine', label: sayShelf('onlyMine', {}, v), deeds: mine }] : [])] } });

/** Do these words stand in the sentence, letter for letter, as it was said or as the model had it? */
export const standsIn = (x: string, ...said: string[]): boolean => { const w = plain(x); return !!w && said.some((s) => ` ${plain(s)} `.includes(` ${w} `)); };
/** "Milk onto the list" and "ask my sister for the milk", given as two acts, are one thing for one person. */
function asOne(acts: Done[]): Done[] {
  const [x, y] = acts, same = (p: string[] = [], q: string[] = []): boolean => p.length > 0 && p.map(flat).sort().join() === q.map(flat).sort().join(); if (acts.length !== 2 || !x.shared || !y.shared || !same(x.shared.things, y.shared.things)) return acts;
  const put = acts.find((a) => a.shared!.how === 'put'), ask = acts.find((a) => a.shared!.how === 'ask' && a.shared!.asks); return put && ask && [put, ask].every((a) => a.sum === undefined && (!a.medicine || a.medicine === 'no')) ? [{ ...put, shared: { ...put.shared!, asks: ask.shared!.asks! } }] : acts;
}
/**
 * What goes to no group after all, and would have changed something that is nowhere: then it is a task of their own, in the words the model gave for it. Nothing that was understood ends in "which one do you mean".
 * `last`: what was said last. A change that is about that one is done as it stands.
 */
export const asTasks = (acts: Done[], last: string | undefined): Done[] => acts.map((a) => { const s = a.shared, t = s?.things?.map((x) => x.trim()).filter(Boolean) ?? []; return !LOOSE.has(a.do) || a.id || a.sum !== undefined || (a.medicine && a.medicine !== 'no') || !t.length || (s!.how !== 'put' && s!.how !== 'ask') || (a.do === 'correct' && last !== undefined && t.some((x) => ` ${flat(last)} `.includes(` ${flat(x)} `))) ? a : { do: 'task', medicine: 'no', what: t.join(', '), ...(s!.asks ?? a.who ? { who: s!.asks ?? a.who! } : {}), shared: s! }; });
/** In no group, and they named one: it is among their own things, and a group can be made. "Our list" names none. */
export function noGroup(acts: Done[], stands: (x: string) => boolean, v: Voice, name = (x: string): string => x, known = false): { line: string; leads: Leads } | undefined {
  const s = acts.length === 1 ? acts[0].shared : undefined, leads: Leads = { to: 'make', label: sayShelf('make', {}, v) }, on = s?.how === 'put' && s.with && stands(s.with) ? s.with.trim() : '';
  if (s?.how === 'ask' && s.asks && stands(s.asks) && !known) { const who = name(s.asks).trim().replace(/^(?:my|our|the)\s+/i, ''); return somebody(name(s.asks)) && !SELF.has(plain(who)) ? { line: sayShelf('couldGroup', { who: calledSo(who).who }, v), leads } : undefined; }
  return !on || OURS.has(plain(bareName(on))) || OURS.has(bare(flat(on))) ? undefined : { line: sayShelf('noGroup', { name: on }, v), leads };
}
/** "Ask Arjun to do the school pickup on Thursday and Friday", given as an act for each day: one thing, asked of one person, for each of these days. */
function onDays(hits: ShelfDeed[]): Extract<ShelfDeed, { do: 'askone' }> | undefined {
  const all = hits.filter((d) => d.do === 'askone'), [x] = all, whom = (d: (typeof all)[number]) => d.ways.map((w) => `${w.on.id} ${w.who}`).join(), days = [...new Set(all.flatMap((d) => d.day ?? []))].sort();
  return hits.length > 1 && all.length === hits.length && days.length === all.length && all.every((d) => d.what === x.what && whom(d) === whom(x) && !d.ways.some((w) => w.thing)) ? { ...x, day: days[0], days } : undefined;
}
/**
 * What of these acts is for others. `answer`: that was all of it, and it is done or asked. `aside`: a part of it was, and was not shared, which is said beside the rest. Nothing: no act is about a group.
 * `own`: what the same sentence makes among their own things. `sent`: the sentence as the model had it, with signs in place of names.
 */
export async function toGroups(got: Heard, text: string, sent: string, name: (x: string) => string, own: () => Deed[], h: Hands, v: Voice, base: Answer): Promise<{ answer: Answer } | { aside: string; acts: Done[] } | undefined> {
  got = { ...got, acts: asOne(got.acts) }; const all = h.shelves?.all.filter((s) => !s.over) ?? []; if (!all.length) return undefined;
  const said: Said = { text, name, stands: (x) => standsIn(x, text, sent), ...(h.shelves!.here ? { here: h.shelves!.here } : {}) }, of = got.acts.map((a) => forGroups(a, all, said)), hits = of.filter((d) => !!d); if (!hits.length) return undefined;
  const acts = got.acts.filter((a, i) => !of[i] || a.do !== 'cannot'), stays = { aside: sayShelf('notThere', {}, v), acts }; if (hits.some((d) => d.do === 'stays')) return stays;
  // Things for one list may come as an act each. Whatever else stands beside it would have an Undo of its own, so nothing is shared, and that is said.
  const [first] = hits, turns = onDays(hits), one = turns ?? (hits.every((d) => d.do === 'add' && first.do === 'add' && d.role === first.role && d.on.all.join() === first.on.all.join() && d.on.sure === first.on.sure) && first.do === 'add' ? { ...first, things: hits.flatMap((d) => (d.do === 'add' ? d.things : [])) } : hits.length === 1 ? first : undefined);
  if (!one || one.do === 'stays' || hits.length !== got.acts.length) return { aside: sayShelf('byItself', {}, v), acts };
  const answer = await carried(one, said, own, h, v, base); return answer ? { answer } : one.do === 'share' ? undefined : stays;
}
/** Nothing comes back where it may not go to others, or where nothing is left to do. */
async function carried(d: Exclude<ShelfDeed, { do: 'stays' }>, said: Said, own_: () => Deed[], h: Hands, v: Voice, base: Answer): Promise<Answer | undefined> {
  const shelves = h.shelves!, words = tokens(said.text), done = (line: string): Answer => ({ ...base, state: 'done', line }), which = (ways: Way[], sure: boolean, mine: Deed[], things?: string[], unknown?: string) => (sure ? shared(ways[0].shares, h, v, base) : asked(ways, mine, v, base, things, unknown));
  /** Something that they did not say in this sentence, as after "add that to our list", is shown before it goes. */
  const theirs = (things: string[]): boolean => things.every((t) => tokens(t).every((w) => words.some((x) => same(w, x)))), may = (...things: string[]): boolean => mayGo([said.text, ...things].join('\n'), h.me.medicines), mine = (role: 'task' | 'note', things: string[]): Deed[] => { const x = own_(); return x.length ? x : things.map((what) => ({ do: role, what, when: {} })); };
  if (d.do === 'call') { shelves.call(d.on.id, d.as); return done(sayShelf('called', { shelf: d.on.name, name: d.as }, v)); }
  if (d.do === 'askone') {
    if (!may(d.what)) return undefined; const known = theirs([d.what]) || !!d.ways[0].thing, when = d.days ? { days: d.days } : d.day ? { day: d.day } : {};
    return which(d.ways.map(({ on, who, thing, maybe }) => ({ on, shares: { ...(thing ? { on: on.id, do: 'ask' as const, id: thing.id, ask: who } : { on: on.id, do: 'add' as const, role: 'task' as const, things: [d.what], ask: who, ...when }), ...(maybe ? { calls: calledSo(d.name).as } : {}) } })), d.sure && known, mine('task', [said.text.trim().replace(/[.!]+$/, '')]), known && d.ways.length === 1 ? undefined : [d.what]);
  }
  if (d.do === 'whois') {
    // A tap says both who it is and, where there are several groups, in which of them. It is remembered, and then what they said is done.
    if (!may(d.what)) return undefined; const { name, what } = d, c = calledSo(name), all = shelves.all.filter((g) => !g.over), more = all.length > 1, when = d.day ? { day: d.day } : {}, own = mine('task', [said.text.trim().replace(/[.!]+$/, '')]), first = [...all].sort((x, y) => Number(y.id === shelves.here) - Number(x.id === shelves.here));
    const people = d.among ?? first.flatMap((on) => on.people.filter((p) => !p.me).map((p) => ({ on, who: p.id, name: nameOf(p, v) })));
    return { ...base, state: 'asking', question: { text: sayShelf('whoIs', { who: c.who, thing: dated(short(what), d.day, h) }, v), options: [
      ...people.map((p): Option => ({ key: `who:${p.on.id}:${p.who}`, label: more ? `${p.name} (${p.on.name})` : p.name, shares: { on: p.on.id, do: 'add', role: 'task', things: [what], ask: p.who, calls: c.as, ...when } })),
      ...first.map((on): Option => ({ key: `notin:${on.id}`, label: sayShelf(more ? 'notInThat' : 'notInAny', { they: c.they, shelf: on.name }, v), shares: { on: on.id, do: 'add', role: 'task', things: [what], whom: name, yet: true, ...when } })),
      { key: 'mine', label: sayShelf('nobodyHere', {}, v), deeds: own, nobody: c.as }] } };
  }
  if (d.do === 'who') {
    // Whoever they pick is known by that name from then on, to them alone. With several groups the name of the group stands beside the person.
    if (!may()) return undefined; const { name } = d, thing = d.of[0].thing.name, groups = [...new Set(d.of.map((f) => f.on))], shelf = list(groups.map((g) => g.name)), ways = d.of.flatMap(({ on, thing: t }) => on.people.filter((p) => !p.me).map((p) => ({ key: `who:${on.id}:${p.id}:${t.id}`, label: `${nameOf(p, v)}${groups.length > 1 ? ` (${on.name})` : ''}`, shares: { on: on.id, do: 'ask' as const, id: t.id, ask: p.id, calls: name } })));
    const missing = groups.map((on) => notYet(on, name, d.of.filter((f) => f.on === on).map((f) => f.thing.id), v, groups.length > 1 ? ` (${on.name})` : ''));
    return ways.length ? { ...base, state: 'asking', question: { text: sayShelf('who', { shelf, name, thing }, v), options: [...ways, ...missing, { key: 'mine', label: sayShelf('onlyMine', {}, v), deeds: mine('task', [said.text.trim().replace(/[.!]+$/, '')]) }] } } : { ...done(sayShelf('onlyYou', { shelf, who: calledSo(name).who, thing }, v)), on: groups[0].id, leads: missing[0].leads! };
  }
  if (d.do === 'list') return done(d.on.map((on) => { const open = on.items.filter((t) => t.role === 'task' && !t.done).map((t) => t.name); return open.length ? sayShelf('open', { shelf: on.name, things: list(open.slice(0, 12)) }, v) : sayShelf('empty', { shelf: on.name }, v); }).join('\n'));
  if (d.do === 'add') {
    if (!may(...d.things)) return undefined; const known = theirs(d.things);
    return which(d.on.all.map((on) => ({ on, shares: { on: on.id, do: 'add', role: d.role, things: d.things, ...(d.whom ? { whom: d.whom } : {}), ...(d.day ? { day: d.day } : {}) } })), d.on.sure && known, mine(d.role === 'task' ? 'task' : 'note', d.things), known ? undefined : d.things, d.unknown);
  }
  if (d.do === 'share') {
    // One thing lives in one place. What goes to another group is a copy, and it says so.
    const mine = await own(d.what, h), there = mine.length ? [] : every(shelves.all.filter((s) => !s.over)).filter(({ thing }) => { const n = tokens(thing.name), t = tokens(d.what); return n.length === t.length && n.every((w) => t.some((x) => same(w, x))); }), n = mine.length + there.length;
    if (!n) return done(sayShelf('notFound', {}, v)); 
    // Each button says what goes, and where it goes when that is open too.
    if (n > 1) {
      const all: { name: string; note?: string; on?: SharedWith; copy: Omit<Extract<Shares, { do: 'copy' }>, 'on' | 'do'> }[] = [...mine.map((f) => ({ name: f.name, ...(f.note ? { note: f.note } : {}), copy: { own: f.id, name: f.name } })), ...there.filter((f) => mayGo(`${f.thing.name}\n${f.thing.text ?? ''}`, h.me.medicines)).map((f) => ({ name: `${f.thing.name} (${f.on.name})`, on: f.on, copy: { name: f.thing.name, ...(f.thing.text ? { text: f.thing.text } : {}), role: f.thing.role === 'task' ? 'task' as const : 'known' as const } }))].slice(0, 4), names = apartBy(all), to = d.on.all.length > 1;
      const options = all.flatMap((x, i) => d.on.all.filter((on) => on !== x.on).map((on): Option => ({ key: `thing:${i}:${on.id}`, label: to ? `${names[i]}, to ${on.name}` : names[i], shares: { on: on.id, do: 'copy', ...x.copy } }))); return options.length ? { ...base, state: 'asking', question: { text: sayShelf('whichThing', {}, v), options } } : done(sayShelf('notThere', {}, v));
    }
    if (there.length && !mayGo(`${there[0].thing.name}\n${there[0].thing.text ?? ''}`, h.me.medicines)) return done(sayShelf('notThere', {}, v));
    const ways = d.on.all.filter((on) => on !== there[0]?.on).map((on): Way => ({ on, shares: { on: on.id, do: 'copy', ...(mine.length ? { own: mine[0].id, name: mine[0].name } : { name: there[0].thing.name, ...(there[0].thing.text ? { text: there[0].thing.text } : {}), role: there[0].thing.role === 'task' ? 'task' as const : 'known' as const }) } })); if (!ways.length) return undefined;
    return which(ways, d.on.sure, []);
  }
  if (d.do === 'mark') {
    const mine = h.me.open.filter((o) => d.of.some((x) => flat(o.name) === flat(x.thing.name))), several = d.of.filter((x, i) => d.of.some((y, j) => i !== j && y.on === x.on)); if (several.length) { const names = apartBy(d.of.map((x) => ({ name: `${x.thing.name} (${x.on.name})` }))); return { ...base, state: 'asking', question: { text: sayShelf('whichThing', {}, v), options: [...d.of.map((x, i): Option => ({ key: `thing:${i}`, label: names[i], shares: { on: x.on.id, do: 'mark', how: d.how, id: x.thing.id } })), ...(d.how === 'done' ? mine.slice(0, 2).map((o, i): Option => ({ key: `own:${i}`, label: o.name, deeds: [{ do: 'done', id: o.id, what: o.name, when: {} }] })) : [])] } }; }
    // It stands in exactly one group, and nowhere among their own things: there it is. "I'll take it" can only be about something shared.
    return which(d.of.map(({ on, thing }) => ({ on, shares: { on: on.id, do: 'mark', how: d.how, id: thing.id } })), d.of.length === 1 && (!mine.length || d.how !== 'done'), d.how === 'done' ? mine.slice(0, 1).map((o) => ({ do: 'done', id: o.id, what: o.name, when: {} })) : []);
  }
  const mine_ = await own(d.words, h), found = d.of.slice(0, 4), t = found.length === 1 ? found[0].thing : undefined, whose = t?.role === 'task' && !t.done ? ` ${t.holder ? sayShelf('has', { who: nameOf(t.holder, v) }, v) : t.asked ? sayShelf('waits', { who: nameOf(t.asked, v) }, v) : sayShelf('nobody', {}, v)}` : '';
  const line = `${sayShelf('heard', { shelf: list([...new Set(shelves.all.filter((g) => found.some((x) => x.on === g)).map((g) => g.name))]) }, v)}${whose}`;
  return { ...done([...(mine_.length ? [sayShelf('yoursToo', { things: list(mine_.slice(0, 3).map((f) => f.name)) }, v)] : []), line].join('\n')), from: found.map(({ on, thing }) => ({ on: on.id, id: thing.id })) };
}
