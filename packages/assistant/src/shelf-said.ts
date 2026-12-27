// Sentences about what is shared: "Add milk to our list", "Tell the family that the school is shut on Friday", "Who has the car papers?" (docs/decisions/212). The phone reads them alone,
// in English and Hindi in Latin letters, and only for somebody who shares something. It takes what says plainly with whom, or names a thing that stands there. Everything else goes its usual way.
import type { Deed } from './acts.ts';
import type { Answer, Hands, Shares, SharedThing, SharedWith } from './hands.ts';
import type { Voice } from './lines.ts';
import { namesOne, saysMedicine } from './medicine.ts';
import { sealed } from './sealed.ts';
import { sayShelf } from './shelf-lines.ts';

export type ShelfDeed =
  | { do: 'add'; on: Meant; role: 'task' | 'known'; things: string[] }
  | { do: 'share'; on: Meant; what: string }
  | { do: 'list'; on: SharedWith[] }
  | { do: 'mark'; how: 'done' | 'take' | 'give'; what: string; of: Found[] }
  | { do: 'askone'; ways: { on: SharedWith; who: string; name: string; thing?: SharedThing }[]; sure: boolean; what: string }
  | { do: 'call'; on: SharedWith; as: string }
  | { do: 'ask'; words: string; of: Found[] };
export interface Found { on: SharedWith; thing: SharedThing }
/** Which groups a word may mean. `sure`: exactly this one, because it was named, or because there is no other. Otherwise the person is asked, and never told which is likely. */
export interface Meant { all: SharedWith[]; sure: boolean }
const flat = (s: string): string => s.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/ +/g, ' ').trim();
const bareName = (s: string): string => flat(s).replace(/^(?:the|our|my|a|an) /, '');
const cap = (s: string): string => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
const list = (all: string[], and = 'and'): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${and} ${all.at(-1)}`);
const bones = (s: string): string[] => bareName(s).split(' ').map((w) => w.replace(/'s?$/, '')).filter((w) => w.length > 2 && !/^(?:and|the|our|group|list|aur)$/.test(w));
/** A group that is called so: by its whole name, by what this person calls it, or by one word of its name, as "the flat" for "Flat 402". */
const named = (w: string, all: SharedWith[]): SharedWith[] => { const whole = all.filter((s) => bareName(s.name) === w || (s.called && bareName(s.called) === w)); return whole.length ? whole : all.filter((s) => bones(s.name).some((x) => same(x, w))); };
/**
 * The order is the whole safety, because what somebody has read cannot be taken back: a group that is named is taken. With one group in all, "our" is that one. A person is no group:
 * "tell Arjun" is taken for the group of just the two only where he is in no other, for elsewhere others would read it too. Everything else is asked.
 */
function meant(who: string, all: SharedWith[]): Meant | undefined {
  const w = bareName(who).replace(/'s?$/, ''); if (/^(?:shared|everybody|everyone|us|all|all of us|our|sab|hum|hamari|humari)$/.test(w)) return { all, sure: all.length === 1 };
  const by = named(w, all), has = all.filter((s) => s.people.some((p) => !p.me && flat(p.name) === w)), both = all.filter((s) => by.includes(s) || has.includes(s)); if (!both.length) return undefined;
  return { all: both, sure: both.length === 1 && (by.length === 1 || both[0].people.length === 2) };
}
const SMALL = new Set("the a an my our your is are was were do does did to of for in on at it that this who whom what when where which how has have had got get gets getting said say says about me i we us they them he she any some please tell know we've i've kaun kya kab kahan kiske paas hai hain ka ki ke ko mein".split(' '));
const tokens = (s: string): string[] => flat(s).split(' ').map((w) => w.replace(/'s?$/, '')).filter((w) => w && !SMALL.has(w));
const same = (a: string, b: string): boolean => a === b || (a.length > 3 && b.length > 3 && (a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`));
const every = (all: SharedWith[]) => all.flatMap((on) => on.items.map((thing) => ({ on, thing })));
/** An open thing that is called just that. */
const called = (what: string, all: SharedWith[]): Found[] => { const t = tokens(what); return !t.length ? [] : every(all).filter(({ thing }) => { const n = tokens(thing.name); return thing.role === 'task' && !thing.done && n.length === t.length && n.every((w) => t.some((x) => same(w, x))); }); };
/** What stands there about it: every word that was asked for has to be in it. The newest first. */
const about = (what: string, all: SharedWith[]): Found[] => { const t = tokens(what); return !t.length ? [] : every(all).filter(({ thing }) => { const n = tokens([thing.name, thing.text, ...thing.also ?? []].filter(Boolean).join(' ')); return t.every((w) => n.some((x) => same(w, x))); }).sort((a, b) => (a.thing.made < b.thing.made ? 1 : -1)); };

const ADD = [/^(?:please )?(?:add|put|write) (.+?) (?:to|on|onto|in) (.+?)(?:'s)?(?: shared)? list$/i, /^(.+?) (?:ki |ke |ko )?(?:shared )?list (?:mein|me|main|par) (.+?) (?:add karo|add kar do|daalo|daal do|dalo|likho|likh do|jodo|jod do)$/i];
const TELL = [/^(?:please )?(?:tell|let|inform) (.+?)(?: know)?(?: that|:|,)? (.+)$/i, /^(.+?) ko (?:batao|bata do|bolo|bol do|batana)(?: ki| ke|:|,)? (.+)$/i];
const SHARE = [/^(?:please )?share (.+?) with (.+)$/i, /^(.+?) (.+?) ke saath share (?:karo|kar do)$/i];
/** What somebody calls a group for themselves. */
const CALL: [RegExp, 1 | 2][] = [[/^(?:when i say |by |with )?["“']?(.+?)["”']?,? (?:i mean|means|is what i call) (.+)$/i, 2], [/^i call (.+?) ["“']?([\p{L}\p{M}\p{N}]+)["”']?$/iu, 1]];
const LIST = [/^(?:what(?:'s| is)|show(?: me)?)(?: still)?(?: open)?(?: on)? (.+?)(?:'s)?(?: shared)? list$/i, /^(.+?) (?:ki )?list (?:mein|me) kya (?:hai|baaki hai)$/i];
const MARK: [RegExp, 'done' | 'take' | 'give'][] = [
  [/^(?:i(?:'ll| will| can)|let me) (?:take|get|do|bring|buy|pick up|fetch|handle) (.+)$/i, 'take'], [/^(.+?) (?:main|mai|mein) (?:le lunga|le lungi|le aaunga|le aaungi|kar lunga|kar lungi|lunga|lungi)$/i, 'take'],
  [/^(?:i (?:can't|cannot|can not|won't) (?:take|get|do|bring|buy|pick up|fetch|handle)|give back|somebody else (?:can |should )?(?:take|get|do)) (.+?)(?: any ?more)?$/i, 'give'],
  [/^(?:i(?:'ve| have)? )?(?:got|bought|did|done|finished|picked up|brought) (.+)$/i, 'done'], [/^(.+?) (?:is|are) (?:done|bought|finished|here|taken care of)$/i, 'done'], [/^(.+?) (?:ho gaya|ho gayi|le aaya|le aayi|aa gaya|aa gayi)$/i, 'done'],
];
/** "Ask Neha to take the gas bill": one person is meant by name, and their phone may say so. Only where that person is in a group. */
const ASKONE = [/^(?:please |can you )?(?:ask|request) ([\p{L}\p{M}'. ]{1,40}?)(?: if (?:he|she|they) (?:can|could)| to) (.+)$/iu, /^([\p{L}\p{M}'.]+(?: [\p{L}\p{M}'.]+)?) (?:se|ko) (?:kaho|bolo|poocho|kehna|bolna|puchho)(?: ki)?,? (.+)$/iu];
const HANDS = /^(?:please )?(?:take(?: over)?|get|do|bring|buy|pick up|fetch|handle|see to) /i, HANDS_HI = / (?:le le|le lo|le aaye|le aao|kar de|kar do|kar le|la de|la do)$/i;
const ASK = /^(?:who|who's|whom|where|where's|what|what's|when|when's|kaun|kiske|kahan|kab|kya)(?: |$)/i, HINDI_ASK = / (?:kiske paas|kahan|kab|kaun) /i;

export function shelfSaid(text: string, shelves: SharedWith[]): ShelfDeed | undefined {
  const all = shelves.filter((s) => !s.over), s = text.normalize('NFC').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim(), asks = /[?？]\s*$/.test(s), t = s.replace(/[.!?？\s]+$/, ''); if (!all.length || t.length > 1200) return undefined;
  if (!asks) {
    for (const [i, re] of ADD.entries()) { const m = re.exec(t); if (!m) continue; const [what, who] = i ? [m[2], m[1]] : [m[1], m[2]], on = meant(who, all); if (!on) continue; const parts = what.includes(',') ? what.split(/\s*,\s*(?:and |aur )?|\s+(?:and|aur)\s+/i) : [what]; return { do: 'add', on, role: 'task', things: parts.map((x) => cap(x.replace(/^(?:some|the|a|an) /i, '').trim())).filter(Boolean) }; }
    for (const re of ASKONE) {
      const m = re.exec(t); if (!m) continue; const w = flat(m[1]), what = m[2].trim(), at = all.flatMap((on) => on.people.filter((p) => !p.me && p.name && flat(p.name) === w).map((p) => ({ on, who: p.id, name: p.name }))); if (!at.length || !what) continue;
      // Of what stands there already: in the group where it stands. Two of that name in one group are two people, and then it is asked which group and never guessed who.
      const bare = what.replace(HANDS, '').replace(HANDS_HI, ''), there = called(bare, at.map((x) => x.on)), ways = there.length ? there.flatMap((f) => at.filter((x) => x.on === f.on).map((x) => ({ ...x, thing: f.thing }))) : at; if (new Set(ways.map((x) => x.on)).size !== ways.length) return undefined;
      return { do: 'askone', ways, sure: ways.length === 1 && (!!there.length || ways[0].on.people.length === 2), what: cap(what) };
    }
    for (const re of TELL) {
      // The shortest beginning that names somebody: "tell the family the school is shut".
      const m = re.exec(t); if (!m) continue; const start = t.indexOf(m[1]), rest = t.slice(start), names = [...new Set([...all.flatMap((x) => [x.name, bareName(x.name), ...(x.called ? [x.called, bareName(x.called)] : []), ...bones(x.name), ...x.people.filter((p) => !p.me).map((p) => p.name)]), 'everybody', 'everyone', 'us all', 'sab'])].filter(Boolean).sort((a, b) => b.length - a.length);
      for (const n of names) {
        const at = new RegExp(`^(?:the |our |my )?${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?: ko (?:batao|bata do|bolo|bol do|batana))?(?: group)?(?: know)?(?: that| ki|:|,)?\\s+(.+)$`, 'iu').exec(rest); if (!at) continue; const on = meant(n, all); if (!on) continue;
        const what = at[1].trim(); if (/^(?:about|if|whether|how|why|what|when|who|to call me|i love|not)(?: |$)/i.test(what)) return undefined;
        const to = /^to (.+)$/i.exec(what); return { do: 'add', on, role: to ? 'task' : 'known', things: [cap(to ? to[1] : what)] };
      }
    }
    for (const re of SHARE) { const m = re.exec(t); if (!m) continue; const on = meant(m[2], all); if (on) return { do: 'share', on, what: m[1] }; }
    for (const [re, group] of CALL) { const m = re.exec(t), on = m ? named(bareName(m[group]), all) : [], as = m?.[group === 1 ? 2 : 1].trim() ?? ''; if (on.length === 1 && as.length < 40 && tokens(as).length) return { do: 'call', on: on[0], as }; }
    for (const [re, how] of MARK) { const m = re.exec(t), of = m ? called(m[1], all) : []; if (of.length) return { do: 'mark', how, what: m![1], of }; }
  }
  for (const re of LIST) { const m = re.exec(t), on = m ? meant(m[1], all) : undefined; if (on) return { do: 'list', on: on.all }; }
  if (ASK.test(t) || (asks && HINDI_ASK.test(` ${t} `))) {
    // "Who repairs the geyser at my parents'?" The group is where to look, and no word that has to stand there.
    const ws = tokens(t), at = [...new Set(ws.flatMap((w) => (named(w, all).length === 1 ? named(w, all) : [])))], rest = at.length ? ws.filter((w) => !named(w, at).length) : ws, words = ws.join(' '), here = rest.length ? about(rest.join(' '), at.length ? at : all) : [], of = here.length ? here : about(words, all); if (of.length) return { do: 'ask', words, of }; }
  return undefined;
}

/** Money that somebody names with its sign or its word. A price on a shopping list is money too. */
const MONEY = /[₹$€£]|(?<!\p{L})(?:rs\.?|inr|rupees?|rupaye|dollars?|euros?|salary|bank|account|loan|emi)(?!\p{L})/iu;
const BODY = /(?<!\p{L})(?:sugar|bp|blood|fever|period|cramps?|pregnan\p{L}*|diagnos\p{L}*|depress\p{L}*|tablet|dose|weight is|report)(?!\p{L})/iu;
/** "I take Xyzol at 8": something that is taken by the clock is a medicine, also when nobody knows the word. */
const BY_CLOCK = /(?<!\p{L})(?:take|takes|taking|took)(?!\p{L}).{0,60}(?<!\p{L})(?:at \d|every (?:day|morning|evening|night)|daily|twice|thrice|(?:one|two|three|\d) times|before (?:food|meals|bed)|after (?:food|meals))/iu;
/** May these words go to others? What is about a body, money or a secret does not, in this first piece. */
export const mayGo = (words: string, medicines: { name: string }[] = []): boolean => !saysMedicine(words) && !namesOne(words) && !medicines.some((m) => ` ${flat(words)} `.includes(` ${flat(m.name)} `)) && !BY_CLOCK.test(words) && !sealed(words).length && !MONEY.test(words) && !BODY.test(words);

/** Something of the person's own by that name: to be done, or known. */
const own = async (what: string, h: Hands) => { const open = await h.find(what, 'open'); return open.length ? open : h.find(what, 'known'); };
const short = (x: string): string => (x.length > 60 ? `${x.slice(0, 57)}…` : x), all_ = (v: Voice) => (v.lang === 'hi' ? 'aur' : 'and');
/** One of our own words, or the name that somebody gave themselves. */
const nameOf = (p: { name: string; me?: boolean } | null | undefined, v: Voice): string => (!p?.name ? sayShelf('someone', {}, v) : p.me ? sayShelf('you', {}, v) : p.name);

/** It goes to exactly this group. Whoever comes here knows which: it was named, there is no other, or they have just tapped it. */
export async function shared(x: Shares, h: Hands, v: Voice, base: Answer): Promise<Answer> {
  const on = h.shelves?.all.find((s) => s.id === x.on && !s.over), done = (line: string, change?: string): Answer => ({ ...base, state: 'done', line, ...(change ? { change, on: x.on } : {}) }); if (!on) return done(sayShelf('wentAway', {}, v));
  if (x.do === 'mark') { const thing = on.items.find((t) => t.id === x.id); return thing ? done(sayShelf(x.how === 'done' ? 'done' : x.how === 'take' ? 'yours' : 'free', { thing: thing.name, shelf: on.name }, v), await h.shelves!.mark(on.id, x.id, x.how)) : done(sayShelf('notFound', {}, v)); }
  if (x.do === 'ask') { const thing = on.items.find((t) => t.id === x.id), who = on.people.find((p) => p.id === x.ask); return thing && who ? done(sayShelf('asked', { who: who.name, thing: thing.name, shelf: on.name }, v), await h.shelves!.ask(on.id, x.id, x.ask)) : done(sayShelf('notFound', {}, v)); }
  if (x.do === 'copy') {
    const line = sayShelf('copied', { things: x.name, shelf: on.name }, v); if (x.own) { const change = await h.shelves!.copy(on.id, x.own); return change ? done(line, change) : done(sayShelf('notThere', {}, v)); }
    return done(line, await h.shelves!.add(on.id, [{ role: x.role ?? 'known', name: x.name, ...(x.text ? { text: x.text } : {}) }]));
  }
  // A name ends at two hundred letters, and what is longer stands whole below it.
  const things = x.things.map((t) => (t.length > 200 ? { role: x.role, name: `${t.slice(0, 80).replace(/\s+\S*$/, '')}…`, text: t } : { role: x.role, name: t })).map((t) => (x.ask ? { ...t, meant: x.ask } : t)), who = on.people.find((p) => p.id === x.ask);
  if (who) return done(sayShelf('asked', { who: who.name, thing: short(x.things[0]), shelf: on.name }, v), await h.shelves!.add(on.id, things));
  return done(sayShelf(x.role === 'known' ? 'told' : 'put', { things: list(x.things.map(short), all_(v)), shelf: on.name }, v), await h.shelves!.add(on.id, things));
}
type Way = { on: SharedWith; shares: Shares };
/** The groups as buttons, in the order they stand in the list and in no other, and the way in which nobody else gets it. */
const asked = (ways: Way[], mine: Deed[], v: Voice, base: Answer): Answer => ({ ...base, state: 'asking', question: { text: sayShelf('which', {}, v), options: [...ways.map(({ on, shares }) => ({ key: `group:${on.id}`, label: ways.some((w) => w.on !== on && w.on.name === on.name) ? `${on.name} (${list(on.people.filter((p) => !p.me).map((p) => p.name), all_(v))})` : on.name, shares })), ...(mine.length ? [{ key: 'mine', label: sayShelf('onlyMine', {}, v), deeds: mine }] : [])] } });

export async function shelfTurn(text: string, h: Hands, v: Voice, base: Answer): Promise<Answer | undefined> {
  const shelves = h.shelves!, d = shelfSaid(text, shelves.all); if (!d) return undefined;
  const done = (line: string): Answer => ({ ...base, state: 'done', line }), or = v.lang === 'hi' ? 'ya' : 'or', which = (ways: Way[], sure: boolean, mine: Deed[]) => (sure ? shared(ways[0].shares, h, v, base) : asked(ways, mine, v, base));
  if (d.do === 'call') { shelves.call(d.on.id, d.as); return done(sayShelf('called', { shelf: d.on.name, name: d.as }, v)); }
  if (d.do === 'askone') {
    if (!mayGo(text, h.me.medicines)) return done(sayShelf('notThere', {}, v));
    return which(d.ways.map(({ on, who, thing }) => ({ on, shares: thing ? { on: on.id, do: 'ask', id: thing.id, ask: who } : { on: on.id, do: 'add', role: 'task', things: [d.what], ask: who } })), d.sure, [{ do: 'task', what: text.trim().replace(/[.!]+$/, ''), when: {} }]);
  }
  if (d.do === 'list') return done(d.on.map((on) => { const open = on.items.filter((t) => t.role === 'task' && !t.done).map((t) => t.name); return open.length ? sayShelf('open', { shelf: on.name, things: list(open.slice(0, 12), all_(v)) }, v) : sayShelf('empty', { shelf: on.name }, v); }).join('\n'));
  if (d.do === 'add') {
    if (!mayGo(text, h.me.medicines)) return done(sayShelf('notThere', {}, v));
    return which(d.on.all.map((on) => ({ on, shares: { on: on.id, do: 'add', role: d.role, things: d.things } })), d.on.sure, d.things.map((what) => ({ do: d.role === 'task' ? 'task' : 'note', what, when: {} })));
  }
  if (d.do === 'share') {
    // One thing lives in one place. What goes to another group is a copy, and it says so.
    const mine = await own(d.what, h), there = mine.length ? [] : every(shelves.all.filter((s) => !s.over)).filter(({ thing }) => { const n = tokens(thing.name), t = tokens(d.what); return n.length === t.length && n.every((w) => t.some((x) => same(w, x))); }), n = mine.length + there.length;
    if (!n) return done(sayShelf('notFound', {}, v)); if (n > 1) return done(sayShelf('whichThing', { names: list([...mine.map((f) => f.name), ...there.map((f) => `${f.thing.name} (${f.on.name})`)].slice(0, 4), or) }, v));
    if (there.length && !mayGo(`${there[0].thing.name}\n${there[0].thing.text ?? ''}`, h.me.medicines)) return done(sayShelf('notThere', {}, v));
    const ways = d.on.all.filter((on) => on !== there[0]?.on).map((on): Way => ({ on, shares: { on: on.id, do: 'copy', ...(mine.length ? { own: mine[0].id, name: mine[0].name } : { name: there[0].thing.name, ...(there[0].thing.text ? { text: there[0].thing.text } : {}), role: there[0].thing.role === 'task' ? 'task' as const : 'known' as const }) } })); if (!ways.length) return undefined;
    return which(ways, d.on.sure, []);
  }
  if (d.do === 'mark') {
    const mine = h.me.open.filter((o) => d.of.some((x) => flat(o.name) === flat(x.thing.name))), several = d.of.filter((x, i) => d.of.some((y, j) => i !== j && y.on === x.on)); if (several.length) return done(sayShelf('whichThing', { names: list(d.of.map((x) => `${x.thing.name} (${x.on.name})`), or) }, v));
    // It stands in exactly one group, and nowhere among their own things: there it is. "I'll take it" can only be about something shared.
    return which(d.of.map(({ on, thing }) => ({ on, shares: { on: on.id, do: 'mark', how: d.how, id: thing.id } })), d.of.length === 1 && (!mine.length || d.how !== 'done'), d.how === 'done' ? mine.slice(0, 1).map((o) => ({ do: 'done', id: o.id, what: o.name, when: {} })) : []);
  }
  const mine = await own(d.words, h), found = d.of.slice(0, 4), t = found.length === 1 ? found[0].thing : undefined, whose = t?.role === 'task' && !t.done ? ` ${t.holder ? sayShelf('has', { who: nameOf(t.holder, v) }, v) : t.asked ? sayShelf('waits', { who: nameOf(t.asked, v) }, v) : sayShelf('nobody', {}, v)}` : '';
  const line = `${sayShelf('heard', { shelf: list([...new Set(shelves.all.filter((g) => found.some((x) => x.on === g)).map((g) => g.name))], all_(v)) }, v)}${whose}`;
  return { ...done([...(mine.length ? [sayShelf('yoursToo', { things: list(mine.slice(0, 3).map((f) => f.name), all_(v)) }, v)] : []), line].join('\n')), from: found.map(({ on, thing }) => ({ on: on.id, id: thing.id })) };
}
