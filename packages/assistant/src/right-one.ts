// Which thing on record a sentence means that cancels, moves or ends one, and which days of it. The search is loose, so what it found is held against what was said before anything is changed (#75, 11 to 13).
import { addDays, type Day, fold, type Id, type Wall } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import type { Place } from './days-said.ts';
import { bare } from './daywords.ts';

/** A thing as it stands on record: whose names it carries, whether it repeats, and its days that are still ahead, the soonest first. `over`: of today, its hour has passed and nobody has said anything. `last`: the last day it was given. `now`: the hour. */
export interface Standing { names: string[]; repeats: boolean; last?: Day; now?: string; turns: { id: Id; day: Day; at?: Wall; over?: true }[] }

const MONTHS = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', WEEKDAY = '(?:sun|mon|tues|wednes|thurs|fri|satur)day';
const tokens = (s: string): string[] => (s.match(/[\p{L}\p{M}]+/gu) ?? []).map(fold).filter((w) => w.length > 1);
/** Written alike, but for an ending that says what is done with a name: "Ashaku", "Ashas". Anila is not Anil. */
const alike = (a: string, b: string): boolean => { const [x, y] = a.length < b.length ? [a, b] : [b, a]; return x === y || (x.length >= 3 && y.startsWith(x) && /^(?:s|es|ku|kku|ko|ki|ke|ka|ji|ni|nu|ne|la|ge|ge|cha|chi|che|gari|garu|akku)$/.test(y.slice(x.length))); };
const NO_NAME = new RegExp(`^(?:${MONTHS}|${WEEKDAY}|the|my|our|me|us|him|her|them|it|this|that|everyone|all|some|no|and|on|at|for|today|tomorrow|tonight|yesterday|next|last)$`);

/** Somebody was named, and what was found has nobody of that name in it: "Cancel lunch with Divya", with only Asha's lunch on record. */
export function someoneElse(d: Pick<Deed, 'what' | 'who'>, said: string, found: string, names: string[]): boolean {
  const has = [found, ...names].flatMap(tokens), after = /\b(?:with|avec|con|com|mit)\s+([\p{L}\p{M}]+)/iu.exec(d.what)?.[1], what = new Set(tokens(d.what));
  // A capital inside the sentence is a name in most scripts that have one. German writes every noun so, and there only what the reader calls a person counts.
  const inside = /\b(?:der|die|das|den|dem|mein\w*|und|mit|am|um)\b/i.test(said) ? [] : [...said.matchAll(/(?<=[\p{Ll}\d,]\s+)\p{Lu}[\p{L}\p{M}]+/gu)].map((m) => fold(m[0])).filter((w) => what.has(w));
  return [...tokens(d.who?.name ?? ''), ...(after ? [fold(after)] : []), ...inside].some((w) => !NO_NAME.test(w) && !has.some((x) => alike(x, w)));
}
/** The days a "no yoga then" is about, as the reader has them. */
export function spanOf(w: When, today: Day): [Day, Day] | undefined {
  if (w.untilDay) return [w.day ?? w.week ?? today, w.untilDay]; if (w.day) return [w.day, w.day]; if (w.week) return [w.week, addDays(w.week, 6)]; return w.month ? [`${w.month}-01`, `${w.month}-31`] : undefined;
}
type Turn = Standing['turns'][number];
/** What is taken off a thing that comes again. `span`: these days of it. `on`: from that day on, for good. `all`: the whole of it. `ask`: nobody can tell, and these are offered. */
export type Off = { span: [Day, Day] } | { on: Day } | { all: true } | { ask: { span?: [Day, Day]; on?: Day }[] };

/** "From" that can only mean "from then on". English "from" and Italian "dal" may also say off which day it is taken: "remove yoga from Wednesday". */
const SURE = /^(?:starting|beginning|desde|partir|ab|dès)$/, LOOSE = /^(?:from|dal|dalla|dall)$/, LINK = /^(?:to|till|until|through|thru|bis|a|al|au|ate|hasta|fino|tak|se)$/;
const REMOVES = /^(?:remove|delete|take|clear|cross|strike|cancel|drop|skip|hata\w*|quita\w*|saca\w*|borra\w*|elimina\w*|retir\w*|tira\w*|togli\w*|leva\w*|cancel\w*|annul\w*|supprim\w*|enlev\w*|streich\w*|losch\w*|entfern\w*)$/, NEVER = /^(?:no|not|stop|quit|end|nahi\w*|nahin|nahim|band|mat|non|niente|basta)$/;
/** Words that end a thing for good, when nothing else is said beside it and its name. */
const ENDS = /^(?:stop|quit|end|ended|over|finished|anymore|more|good|ever|forever|all|every|whole|entire|series|completely|altogether|band|khatam|bas|terminar?|acab\w*|dejar|deja|parar?|todas?|todos?|siempre|sempre|mais|mas|plus|arret\w*|toute?s?|beende\w*|aufhoren|mehr|alle|ganz|basta|smett\w*|piu|tutt[ei])$/;
const SMALL = /^(?:i|im|we|my|our|the|a|an|to|of|for|it|is|are|am|do|doing|going|want|please|pls|now|just|and|no|not|with|class|classes|session|sessions|reminder|reminders|vidura|sir|madam|ko|ki|ka|ke|kar|karo|do|do|de|mera|meri|mere|el|la|le|les|los|las|il|lo|gli|die|der|das|den|mein\w*|mi|mis|minha|meu|mon|ma|mes|mio|mia|con|avec|mit|com|por|para|pour|kein\w*|ne|pas|n|y|e|et|und)$/;
const words = (s: string): string[] => (s.match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare);

/** What "no yoga", "stop yoga", "remove yoga" takes off. Whatever is not certain is asked: cancelling never ends or takes more than was named. */
export function takenOff(w: When, said: string, name: string, x: Standing, places: Place[], today: Day): Off {
  const all = words(said), next = x.turns.find((t) => !t.over) ?? x.turns[0], has = (re: RegExp) => all.some((y) => re.test(y)), given = spanOf(w, today), fits = (p: Place) => !!given && (p.from === given[0] || (!!p.whole && given[0] >= p.from && given[0] <= p.to));
  if (given && w.untilDay) return { span: given };
  // The reader left the time out, and one was said: it is taken from the words.
  const p = given ? places.find(fits) : places.length === 1 ? places[0] : places.find((y) => SURE.test(y.lead) || LOOSE.test(y.lead)), span: [Day, Day] | undefined = given ?? (p && [p.from, p.to]);
  if (!span) {
    if (places.length) return { ask: places.map((y) => ({ span: [y.from, y.to] })) }; const named = new Set(words(name)), rest = all.filter((y) => !named.has(y) && !SMALL.test(y) && !ENDS.test(y) && !REMOVES.test(y));
    // "Stop yoga" is the whole of it. "Cancel yoga", "no yoga at seven", "no yoga during the fast" is nobody's guess.
    return !next || (!w.at && !w.part && !rest.length && has(ENDS)) ? { all: true } : { ask: [{ span: [next.day, next.day] }, { on: next.day }] };
  }
  const behind = p && places.find((y) => y.i > p.end), range = p && behind && LINK.test(p.tail[0]) && behind.i <= p.end + 4 && behind.to > p.from ? behind : undefined; if (range) return { span: [p!.from, range.to] };
  // A weekday that is today: this evening's, or the one in a week.
  if (p?.twice && span[0] === p.from && x.turns.some((t) => t.day === today)) return { ask: [{ span: [today, today] }, { span: [p.from, p.from] }] };
  const onward = p && (/^onwards?$/.test(p.tail[0]) || (p.tail[0] === 'on' && /^(?:|and|please|pls|sir|madam)$/.test(p.tail[1]))), se = p?.tail[0] === 'se', from = !!p && (LOOSE.test(p.lead) || se);
  if (p && (onward || SURE.test(p.lead) || (from && has(NEVER) && !has(REMOVES)))) return { on: span[0] }; if (from) return { ask: [{ span }, { on: span[0] }] };
  return given ? { span } : { ask: [{ span }, ...(next ? [{ on: next.day }] : [])] };
}

/** Which one of several days is moved. `turn`: this one. `ask`: these, and nobody can tell. `none`: a day was named on which it does not stand. `days`: to which day is what nobody can tell. */
export function movedFrom(w: When, x: Standing, { places, loose }: { places: Place[]; loose: number[] }, today: Day): { turn?: Turn; ask?: Turn[]; none?: Day; days?: Day[] } {
  const next = x.turns.find((t) => !t.over) ?? x.turns[0]; if (!x.repeats || !w.day || !next) return {};
  const on = (d: Day) => x.turns.find((t) => t.day === d), pick = (ts: (Turn | undefined)[]) => [...new Map(ts.filter((t) => t !== undefined).map((t) => [t.id, t])).values()], one = (ts: Turn[]) => (ts.length > 1 ? { ask: ts.slice(0, 5) } : ts[0] && ts[0].id !== next.id ? { turn: ts[0] } : {});
  const goal = places.findLast((p) => p.from === w.day && !p.whole), days = places.filter((p) => !p.whole && p !== goal), OF = /^(?:from|of|de|del|du|vom|von|dal|dalla|da|do|di)$/, HIS = /^(?:s|ka|ki|ke|wala|wali|wale)$/;
  // The day it is taken from stands before the new one, or a word says so. "Move it to Thursday, on Friday I travel": Friday is only told.
  const source = days.filter((p) => !goal || p.i < goal.i || OF.test(p.lead) || HIS.test(p.tail[0])), told = days.filter((p) => !source.includes(p)), stands = pick(source.flatMap((p) => [p.twice ? on(today) : undefined, on(p.from)]));
  if (source.length && !stands.length) return { none: source[0].from };                          // said first: no other one is moved in its place, whatever is asked besides
  if (goal?.twice && stands.length < 2 && (w.at ?? next.at?.slice(11) ?? '24') > (x.now ?? '')) return { days: [today, w.day] };
  if (source.length) return stands.length > 1 ? { ask: stands } : { turn: stands[0] };
  if (w.at || w.part) { const turn = on(w.day); if (turn) return { turn }; }                                           // "yoga on 6 January to eight": that day's
  const also = [...told.map((p) => on(p.from)), ...loose.filter((n) => n !== +w.day!.slice(8) && n !== +(w.at ?? '99').slice(0, 2) % 12 && n !== +(w.at ?? '99').slice(0, 2)).map((n) => x.turns.find((t) => +t.day.slice(8) === n))].filter((t) => t && t.day !== w.day); if (also.length) return one(pick([next, ...also]));
  // Once a week or less, and another one stands nearer to the new day than the next one does: "Move yoga to 7 January", said on 28 December.
  const far = (d: Day) => Math.abs(Date.parse(d) - Date.parse(w.day!)), near = x.turns.filter((t) => t.day !== w.day).sort((a, b) => far(a.day) - far(b.day))[0], later = x.turns.filter((t) => t.id !== next.id && t.day > next.day)[0], apart = later ? Date.parse(later.day) - Date.parse(next.day) : 0;
  return near && near.id !== next.id && apart >= 5 * 864e5 ? { ask: pick([next, near]).sort((a, b) => (a.day < b.day ? -1 : 1)) } : {};
}
