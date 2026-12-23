// Which thing on record a sentence means that cancels, moves or ends one, and which days of it. The search is loose, so what it found is held against what was said before anything is changed (#75, 11 to 13).
import { addDays, type Day, fold, type Id, type Wall } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import type { Place, Tongue } from './days-said.ts';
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
/** What is taken off a thing that comes again. `span`: these days of it. `on`: from that day on, for good. `all`: the whole of it. `ask`: nobody can tell, and these are offered. `unread`: all but some, which is not done here. */
export type Off = { unread: true } | { span: [Day, Day] } | { on: Day } | { all: true } | { ask: { span?: [Day, Day]; on?: Day }[] };

/** The words that lead on from a day or up to it, language by language. They count only in the language of the word for the day itself, and only where they touch it. `sure`: from then on. `from`: may also say off which day it is taken: "remove yoga from Wednesday". `after`: from the day behind it on. `but`: all but that one. `to`: joins two days, when nothing else stands between them. */
const LEADS: Record<Tongue, { sure?: RegExp; from?: RegExp; until: RegExp; before: RegExp; after: RegExp; but: RegExp; to: RegExp }> = {
  en: { sure: /^(?:starting|beginning)$/, from: /^from$/, until: /^(?:until|till|til)$/, before: /^before$/, after: /^after$/, but: /^(?:except|excluding|but)$/, to: /^(?:to|till|til|until|through|thru)$/ }, hi: { until: /^$/, before: /^$/, after: /^$/, but: /^$/, to: /^(?:se|to)$/ },
  es: { sure: /^(?:desde|partir)$/, until: /^hasta$/, before: /^antes$/, after: /^(?:despues|tras)$/, but: /^(?:excepto|salvo|menos)$/, to: /^(?:a|al|hasta)$/ }, pt: { sure: /^(?:desde|partir)$/, until: /^ate$/, before: /^antes$/, after: /^(?:depois|apos)$/, but: /^(?:exceto|menos|salvo)$/, to: /^(?:a|ao|ate)$/ }, fr: { sure: /^(?:dès|partir)$/, until: /^jusqu\w*$/, before: /^avant$/, after: /^apres$/, but: /^(?:sauf|excepte)$/, to: /^(?:au|a|jusqu\w*)$/ },
  de: { sure: /^ab$/, until: /^bis$/, before: /^vor$/, after: /^nach$/, but: /^(?:ausser|bis auf)$/, to: /^bis$/ }, it: { sure: /^partire$/, from: /^(?:da|dal|dalla|dall)$/, until: /^fino$/, before: /^prima$/, after: /^dopo$/, but: /^(?:tranne|eccetto|salvo)$/, to: /^(?:a|al|alla|fino)$/ },
};
const BETWEEN = /^(?:the|on|in|im|en|em|this|el|la|le|il|o|den|dem|der|am|zum|zur|de|del|du|da|do|di|dal|a|al|alla|ao|au|s)$/;
/** What stands in front of a day, or behind it in Hindi, and says how it is meant. */
function leads(p: Place, kind: 'sure' | 'from' | 'until' | 'before' | 'after' | 'but'): boolean {
  if (p.in.includes('hi')) { const [x, y] = p.ahead; if (x === 'ke' && ((/^baad$/.test(y ?? '') && kind === 'after') || (/^(?:alawa|siva|siwa|sivay)$/.test(y ?? '') && kind === 'but')) || (/^(?:chhodkar|chhod|chodkar)$/.test(x === 'ko' ? y ?? '' : x ?? '') && kind === 'but')) return true; if (x === 'se' ? kind === (/^(?:pehle|pahale|pahle)$/.test(y ?? '') ? 'before' : 'from') : x === 'tak' && kind === 'until') return true; }
  for (const w of p.back) { if (p.in.some((code) => LEADS[code][kind]?.test(w))) return true; if (!BETWEEN.test(w)) return false; } return false;
}
/** "From 4 to 10 January": the second of two days that are joined, with nothing between them but the word that joins them. */
const joined = (p: Place, places: Place[]): Place | undefined => { const q = places[places.indexOf(p) + 1]; if (!q || q.to <= p.from) return undefined; const between = p.ahead.slice(0, q.i - p.end - 1), [first, ...rest] = between; return between.length === q.i - p.end - 1 && !!first && q.in.some((code) => LEADS[code].to.test(first)) && rest.every((w) => BETWEEN.test(w)) && !between.includes(',') ? q : undefined; };
const REMOVES = /^(?:remove|delete|take|clear|cross|strike|cancel|drop|skip|hata\w*|quita\w*|saca\w*|borra\w*|elimina\w*|retir\w*|tira\w*|togli\w*|leva\w*|cancel\w*|annul\w*|supprim\w*|enlev\w*|streich\w*|losch\w*|entfern\w*)$/, NEVER = /^(?:no|not|kein\w*|nicht|sin|sem|pas|stop|quit|end|nahi\w*|nahin|nahim|band|mat|non|niente|basta)$/;
/** Words that end a thing for good, when nothing else is said beside it and its name. */
const ENDS = /^(?:stop|quit|end|ended|over|finished|anymore|more|good|ever|forever|all|every|whole|entire|series|completely|altogether|band|khatam|bas|terminar?|acab\w*|dejar|deja|parar?|todas?|todos?|siempre|sempre|mais|mas|plus|arret\w*|toute?s?|beende\w*|aufhoren|mehr|alle|ganz|basta|smett\w*|piu|tutt[ei])$/;
const SMALL = /^(?:i|im|ya|don|dont|won|wont|t|will|longer|any|hago|hacer|haré|mache|fais|faccio|we|my|our|the|a|an|to|of|for|it|is|are|am|do|doing|going|want|please|pls|now|just|and|no|not|with|class|classes|session|sessions|reminder|reminders|vidura|sir|madam|ko|ki|ka|ke|kar|karo|do|do|de|mera|meri|mere|el|la|le|les|los|las|il|lo|gli|die|der|das|den|mein\w*|mi|mis|minha|meu|mon|ma|mes|mio|mia|con|avec|mit|com|por|para|pour|kein\w*|ne|pas|n|y|e|et|und)$/;
/** For how long, or when: then it is not simply over. */
const WHILE = /(?<!\p{L})(?:during|while|for|until|till|when|unless|if|only|next|this|jab|agar|durante|mientras|pendant|während|solange|mentre|enquanto|para|por|pour|für)(?!\p{L})/iu, ENDS_ALL = /(?:^| )(?:stop|quit|end|anymore|no more|any more|band|for good|forever|ya no|nunca mas|plus|nicht mehr|non .* piu)(?: |$)/;
/** "The last yoga is on the 13th": that one stays, and none comes after it. */
const LAST_ONE = /(?:^| )(?:last (?!week|month|year|night|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ultim[oa] |derniere? |letzte[srn]? |aakhri |akhri )/;
const words = (s: string): string[] => (s.match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare);

/** What "no yoga", "stop yoga", "remove yoga" takes off. Whatever is not certain is asked: cancelling never ends or takes more than was named. */
export function takenOff(w: When, said: string, name: string, x: Standing, places: Place[], today: Day): Off {
  const all = words(said), next = x.turns.find((t) => !t.over) ?? x.turns[0], has = (re: RegExp) => all.some((y) => re.test(y)), given = spanOf(w, today), fits = (p: Place) => !!given && (p.from === given[0] || (!!p.whole && given[0] >= p.from && given[0] <= p.to));
  // What turns a day into its opposite, whatever the reader made of it: all but that one, only what comes after it, the last one there is.
  const near = places.filter((y) => !given || y.from === given[0] || y.to === given[1] || fits(y)); if (near.some((y) => leads(y, 'but'))) return { unread: true };
  const past = near.find((y) => leads(y, 'after')); if (past) return has(NEVER) && !has(REMOVES) ? { on: addDays(past.to, 1) } : { ask: [{ on: addDays(past.to, 1) }] };
  if (near.length === 1 && !near[0].whole && LAST_ONE.test(all.join(' '))) return { ask: [{ on: addDays(near[0].to, 1) }] };
  if (given && w.untilDay) return { span: given };
  // The reader left the time out, or has the last day for the only one: it is taken from the words.
  const p = given ? places.find(fits) : places.length === 1 ? places[0] : places.find((y) => (['sure', 'from', 'until', 'before'] as const).some((k) => leads(y, k)) || joined(y, places)), span: [Day, Day] | undefined = given ?? (p && [p.from, p.to]);
  if (!span) {
    if (places.length) return { ask: places.map((y) => ({ span: [y.from, y.to] })) };
    // "Stop yoga, my knee hurts": why is no matter. But whatever says for how long is.
    const [head] = said.split(/[,;.!।]|(?<!\p{L})(?:because|since|as|kyunki|porque|parce que|weil|perche|perché)(?!\p{L})/iu), named = words(name), rest = words(ENDS_ALL.test(words(head).join(' ')) && !WHILE.test(said) ? head : said).filter((y) => !named.some((n) => n === y || (y.length > 2 && n.startsWith(y)) || (n.length > 2 && y.startsWith(n))) && !SMALL.test(y) && !ENDS.test(y) && !REMOVES.test(y));
    // "Stop yoga" is the whole of it. "Cancel yoga", "no yoga at seven", "no yoga during the fast" is nobody's guess.
    return !next || (!w.at && !w.part && !rest.length && has(ENDS)) ? { all: true } : { ask: [{ span: [next.day, next.day] }, { on: next.day }] };
  }
  if (p) {
    const until = joined(p, places); if (until) return { span: [p.from, until.to] };
    if (leads(p, 'before')) return { span: [today, addDays(p.from, -1)] }; if (leads(p, 'until')) return { span: [today, p.whole ? addDays(p.from, -1) : p.to] };
    // A weekday that is today: this evening's, or the one in a week.
    if (p.twice && span[0] === p.from && x.turns.some((t) => t.day === today)) return { ask: [{ span: [today, today] }, { span: [p.from, p.from] }] };
    const from = leads(p, 'from'), onward = /^onwards?$/.test(p.ahead[0] ?? '') || (from && p.ahead[0] === 'on' && /^(?:,|and|please|pls|sir|madam|)$/.test(p.ahead[1] ?? ''));
    if (from === false && !p.whole && /(?:^| )(?:ends?|finish(?:es)?|endet|endet|termina|acaba|finisce|finit)(?: |$)/.test(all.join(' '))) return { ask: [{ span }, { on: addDays(p.to, 1) }] };
    if (onward || leads(p, 'sure') || (from && has(NEVER) && !has(REMOVES))) return { on: span[0] }; if (from) return { ask: [{ span }, { on: span[0] }] };
  }
  return given ? { span } : { ask: [{ span }, ...(next ? [{ on: next.day }] : [])] };
}

/** "28 December and 4 January": nothing stands between them but what makes a list. */
const listed = (p: Place, before: Place): boolean => { let n = p.i - before.end - 1; if (n > 3) return false; for (const w of p.back) { if (w !== ',' && n-- === 0) return true; if (!/^(?:and|or|nor|not|und|y|e|et|aur|o|ou|oder|ya|,)$/.test(w) && !BETWEEN.test(w)) return false; } return true; };
/** The days that something which comes again leaves out: "every Monday except 28 December", "but not on 4 January, nor on the 11th". A weekday by its name alone is a rule of its own ("every day but Sunday"). `rest`: is anything left of these words when they are read? */
export function leftOutDays(places: Place[], said: string): { days: Place[]; other?: string } {
  // "At seven, but on 4 January at eight" is another hour, and no day off. That cannot be filed, so it is said back.
  const twice = (said.match(/(?<!\p{L})(?:at|um|a las|às|à|alle) \d{1,2}/giu) ?? []).length > 1; let other: string | undefined;
  const NOT = /^(?:not|nor|nicht|no|nao|pas|non)$/, out: Place[] = []; let open = false;
  for (const [i, p] of places.entries()) {
    const own = leads(p, 'but') || p.back.find((w) => !BETWEEN.test(w))?.match(NOT) || (p.in.includes('hi') && /^nahi+n?$/.test((p.ahead[0] === 'ko' ? p.ahead[1] : p.ahead[0]) ?? '')), more: boolean = open && i > 0 && listed(p, places[i - 1]);
    open = !!own || more; if (!open || p.plain) continue; if (twice && /^(?:at|um|a|as|alle)$/.test(p.ahead[0] ?? '')) other = /(?<!\p{L})(?:but|except|aber|pero|mas|mais|ma)(?!\p{L}).*$/iu.exec(said)?.[0].replace(/[.!]+$/, ''); else out.push(p);
  } return { days: out, ...(other ? { other } : {}) };
}
/** Which one of several days is moved. `turn`: this one. `ask`: these, and nobody can tell. `none`: a day was named on which it does not stand. `days`: to which day is what nobody can tell. */
export function movedFrom(w: When, x: Standing, { places, loose }: { places: Place[]; loose: number[] }, today: Day): { turn?: Turn; ask?: Turn[]; none?: Day; days?: Day[] } {
  const next = x.turns.find((t) => !t.over) ?? x.turns[0]; if (!x.repeats || !w.day || !next) return {};
  const on = (d: Day) => x.turns.find((t) => t.day === d), within = (p: Place) => (p.whole ? x.turns.filter((t) => t.day >= p.from && t.day <= p.to) : [p.twice ? on(today) : undefined, on(p.from)]), pick = (ts: (Turn | undefined)[]) => [...new Map(ts.filter((t) => t !== undefined).map((t) => [t.id, t])).values()], one = (ts: Turn[]) => (ts.length > 1 ? { ask: ts.slice(0, 5) } : ts[0] && ts[0].id !== next.id ? { turn: ts[0] } : {});
  // The new day is the last one that is it, or that has at least its weekday: a reader may put "Thursday" into the next week.
  const goal = places.findLast((p) => p.from === w.day && !p.whole) ?? places.findLast((p) => !p.whole && (Date.parse(p.from) - Date.parse(w.day!)) % (7 * 864e5) === 0), days = places.filter((p) => p !== goal), OF = /^(?:from|of|de|del|du|vom|von|dal|dalla|da|do|di)$/, HIS = /^(?:s|ka|ki|ke|wala|wali|wale)$/;
  // The day it is taken from stands before the new one, or a word says so. "Move it to Thursday, on Friday I travel": Friday is only told.
  const source = days.filter((p) => !goal || p.i < goal.i || OF.test(p.lead) || HIS.test(p.ahead[0] ?? '')), told = days.filter((p) => !source.includes(p)), stands = pick(source.flatMap(within));
  if (source.length && !stands.length) return { none: source[0].from };                          // said first: no other one is moved in its place, whatever is asked besides
  if (goal?.twice && stands.length < 2 && (w.at ?? next.at?.slice(11) ?? '24') > (x.now ?? '')) return { days: [today, w.day] };
  if (source.length) return stands.length > 1 ? { ask: stands } : { turn: stands[0] };
  if (w.at || w.part) { const turn = on(w.day); if (turn) return { turn }; }                                           // "yoga on 6 January to eight": that day's
  const also = [...told.filter((p) => !p.whole).map((p) => on(p.from)), ...loose.filter((n) => n !== +w.day!.slice(8) && n !== +(w.at ?? '99').slice(0, 2) % 12 && n !== +(w.at ?? '99').slice(0, 2)).map((n) => x.turns.find((t) => +t.day.slice(8) === n))].filter((t) => t && t.day !== w.day); if (also.length) return one(pick([next, ...also]));
  // Once a week or less, and another one stands nearer to the new day than the next one does: "Move yoga to 7 January", said on 28 December.
  const far = (d: Day) => Math.abs(Date.parse(d) - Date.parse(w.day!)), near = x.turns.filter((t) => t.day !== w.day).sort((a, b) => far(a.day) - far(b.day))[0], later = x.turns.filter((t) => t.id !== next.id && t.day > next.day)[0], apart = later ? Date.parse(later.day) - Date.parse(next.day) : 0;
  return near && near.id !== next.id && apart >= 5 * 864e5 ? { ask: pick([next, near]).sort((a, b) => (a.day < b.day ? -1 : 1)) } : {};
}
