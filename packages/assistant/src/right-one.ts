// Which thing on record a sentence means that cancels, moves or ends one, and which days of it. The search is loose, so what it found is held against what was said before anything is changed (#75, 11 to 13).
import { addDays, type Day, fold, type Id, type Wall } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import type { Place, Tongue } from './days-said.ts';
import { bare } from './daywords.ts';

const later = <X>(make: () => X): (() => X) => { let had: X | undefined; return () => had ??= make(); };

/** A thing as it stands on record: whose names it carries, whether it repeats, and its days that are still ahead, the soonest first. `over`: of today, its hour has passed and nobody has said anything. `last`: the last day it was given. `now`: the hour. `first`: it has not begun, and this is its first day. */
export interface Standing { names: string[]; repeats: boolean; first?: Day; last?: Day; now?: string; turns: { id: Id; day: Day; at?: Wall; over?: true }[] }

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
export type Off = { unread: true } | { span: [Day, Day]; but?: [Day, Day][] } | { on: Day } | { all: true } | { ask: { span?: [Day, Day]; on?: Day }[] };

/** The words that lead on from a day or up to it, language by language. They count only in the language of the word for the day itself, and only where they touch it. `sure`: from then on. `from`: may also say off which day it is taken: "remove yoga from Wednesday". `after`: from the day behind it on. `but`: all but that one. `to`: joins two days, when nothing else stands between them. */
const LEADS: Record<Tongue, { sure?: RegExp; from?: RegExp; until: RegExp; before: RegExp; after: RegExp; but: RegExp; to: RegExp }> = {
  en: { sure: /^(?:starting|beginning)$/, from: /^from$/, until: /^(?:until|till|til)$/, before: /^before$/, after: /^after$/, but: /^(?:except|excluding|but)$/, to: /^(?:to|till|til|until|through|thru)$/ }, hi: { until: /^$/, before: /^$/, after: /^$/, but: /^$/, to: /^(?:se|to)$/ },
  es: { sure: /^(?:desde|partir)$/, until: /^hasta$/, before: /^antes$/, after: /^(?:despues|tras)$/, but: /^(?:excepto|salvo|menos)$/, to: /^(?:a|al|hasta)$/ }, pt: { sure: /^(?:desde|partir)$/, until: /^ate$/, before: /^antes$/, after: /^(?:depois|apos)$/, but: /^(?:exceto|menos|salvo)$/, to: /^(?:a|ao|ate)$/ }, fr: { sure: /^(?:dès|partir)$/, until: /^jusqu\w*$/, before: /^avant$/, after: /^apres$/, but: /^(?:sauf|excepte)$/, to: /^(?:au|a|jusqu\w*)$/ },
  de: { sure: /^ab$/, until: /^bis$/, before: /^vor$/, after: /^nach$/, but: /^(?:ausser|bis auf)$/, to: /^bis$/ }, it: { sure: /^partire$/, from: /^(?:da|dal|dalla|dall)$/, until: /^fino$/, before: /^prima$/, after: /^dopo$/, but: /^(?:tranne|eccetto|salvo)$/, to: /^(?:a|al|alla|fino)$/ },
};
const BETWEEN = /^(?:the|on|in|im|en|em|this|el|la|le|il|o|den|dem|der|am|zum|zur|de|del|du|da|do|di|dal|a|al|alla|ao|au|s)$/;
/** What stands in front of a day, or behind it in Hindi, and says how it is meant. */
function leads(p: Place, kind: 'sure' | 'from' | 'until' | 'before' | 'after' | 'but'): boolean {
  if (p.in.includes('hi')) { const [x, y] = kind === 'but' && p.ahead[0] === 'tak' ? p.ahead.slice(1) : p.ahead; if (x === 'ke' && ((/^baa?d$/.test(y ?? '') && kind === 'after') || (/^(?:alawa|alava|siva|siwa|sivay)$/.test(y ?? '') && kind === 'but')) || (/^(?:chh?od[ae]?kar|chh?od)$/.test(x === 'ko' ? y ?? '' : x ?? '') && kind === 'but')) return true; if (x === 'se' ? kind === (/^(?:pehle|pahale|pahle)$/.test(y ?? '') ? 'before' : 'from') : x === 'tak' && kind === 'until') return true; }
  // "Apart from 6 January", "other than on the 6th": this "from" is no beginning.
  const apart = p.in.includes('en') && /^(?:(?:the|on|in) )*(?:from (?:apart|aside)|than other|unless|(?:is |its |it )+unless)(?: |$)/.test(p.back.join(' ')); if (apart) return kind === 'but';
  for (const w of p.back) { if (p.in.some((code) => LEADS[code][kind]?.test(w))) return true; if (!BETWEEN.test(w)) return false; } return false;
}
/** "Starting on Wednesday", "from Wednesday on": it is meant for good. */
export const fromThen = (p: Place): boolean => leads(p, 'sure') || /^onwards?$/.test(p.ahead[0] ?? '') || (leads(p, 'from') && p.ahead[0] === 'on');
/** "From March", "starting in March": it begins there. */
export const beginsThen = (p: Place): boolean => fromThen(p) || leads(p, 'from');
/** Weeks, days or months that are counted, or a word for "while": then it is said for how long, and nothing ends for good. */
const HOW_LONG = /^(?:days?|weeks?|months?|fortnights?|year|years|din|dino|hafte|hafton|haphte|mahine|mahina|mahino|dias?|semanas?|mes|meses|jours?|semaines?|mois|tage?n?|wochen?|monate?n?|giorn[oi]|settiman[ae]|mesi|mese|during|while|durante|mientras|enquanto|pendant|wahrend|solange|mentre)$/;
/** Does this time belong to the thing that is cancelled? Nothing may stand between them but small words: "No yoga, exams from Wednesday" and "Wednesday se exam hai, yoga nahi" speak of the exams. */
function belongs(p: Place, said: string, name: string, places: Place[]): boolean {
  const marks = [...said.normalize('NFC').replace(/(?<=\d)\.(?= ?\p{L})/gu, ' ').matchAll(/[\p{L}\p{M}]+|\d+|[,;:.!?…–—()।]+/gu)].map((m) => (/^[\p{L}\p{M}\d]/u.test(m[0]) ? bare(m[0]) : ',')), all = marks.filter((w) => w !== ','), named = words(name).filter((w) => w.length > 2), at = marks.flatMap((w, k) => (w === ',' ? [] : [k]));
  const is = (w: string) => /^(?:it|this|that|isko|ise|usko|lo|la|le|es|sie|ihn)$/.test(w) || named.some((n) => n === w || (w.length > 2 && (n.startsWith(w) || w.startsWith(n)))), mine = new Set(places.flatMap((x) => Array.from({ length: x.end - x.i + 1 }, (_, k) => x.i + k)));
  if (all.some((w, k) => !mine.has(k) && HOW_LONG.test(w))) return false;
  const light = (w: string) => w !== ',' && (SMALL.test(w) || ENDS.test(w) || REMOVES.test(w) || NEVER.test(w) || BETWEEN.test(w) || Object.values(LEADS).some((of) => [of.sure, of.from, of.until, of.before, of.after, of.to].some((x) => x?.test(w))) || /^(?:partir|se|tak|baad|pehle|pahale|pahle|on|onwards?|off|me|hoga|hogi|hai|won|dont|dem|zum|zur|mehr|vom|von|del|du)$/.test(w));
  const second = joined(p, places), end = second?.end ?? p.end;                                    // "4 January se 6 January tak" is one time, and the thing stands before or behind all of it
  // On record it may be written otherwise, "ioga" for "Yoga". Then the one word that is left over in a sentence without a comma is the thing.
  const left = all.flatMap((w, k) => (mine.has(k) || light(w) ? [] : [k])), lone = !all.some((w, k) => is(w) && !mine.has(k)) && left.length === 1 && !marks.slice(0, -1).includes(',') ? left[0] : -1; if (lone >= 0) return true;
  return all.some((w, k) => is(w) && !mine.has(k) && marks.slice(...(k < p.i ? [at[k] + 1, at[p.i]] : [at[end] + 1, at[k]])).every((x) => light(x)));
}
/** "From 4 to 10 January": the second of two days that are joined, with nothing between them but the word that joins them. */
const joined = (p: Place, places: Place[]): Place | undefined => { const q = tied(p, places); return q && q.to > p.from ? q : undefined; };
/** Whichever of the two comes first: "4 January to 28 December" is joined as well, and nobody can tell what it means. */
const tied = (p: Place, places: Place[]): Place | undefined => { const q = places[places.indexOf(p) + 1]; if (!q) return undefined; if (p.dash) return q; const between = p.ahead.slice(0, q.i - p.end - 1), [first, ...rest] = between; return between.length === q.i - p.end - 1 && !!first && q.in.some((code) => LEADS[code].to.test(first)) && rest.every((w) => BETWEEN.test(w)) && !between.includes(',') ? q : undefined; };
const REMOVES = /^(?:remove|delete|take|clear|cross|strike|cancel|drop|skip|hata\w*|quita\w*|saca\w*|borra\w*|elimina\w*|retir\w*|tira\w*|togli\w*|leva\w*|cancel\w*|annul\w*|supprim\w*|enlev\w*|streich\w*|losch\w*|entfern\w*)$/, NEVER = /^(?:no|not|kein\w*|nicht|sin|sem|pas|stop|quit|end|nahi\w*|nahin|nahim|band|mat|non|niente|basta)$/;
/** Words that end a thing for good, when nothing else is said beside it and its name. */
const ENDS = /^(?:stop|quit|end|ended|over|finished|anymore|more|good|ever|forever|all|every|whole|entire|series|completely|altogether|band|khatam|bas|terminar?|acab\w*|dejar|deja|parar?|todas?|todos?|siempre|sempre|mais|mas|plus|arret\w*|toute?s?|beende\w*|aufhoren|mehr|alle|ganz|basta|smett\w*|piu|tutt[ei])$/;
const SMALL = /^(?:i|im|ya|don|dont|won|wont|t|will|longer|any|hago|hacer|haré|mache|fais|faccio|we|my|our|the|a|an|to|of|for|it|is|are|am|do|doing|going|want|please|pls|now|just|and|no|not|with|class|classes|session|sessions|reminder|reminders|vidura|sir|madam|ko|ki|ka|ke|kar|karo|do|do|de|mera|meri|mere|el|la|le|les|los|las|il|lo|gli|die|der|das|den|mein\w*|mi|mis|minha|meu|mon|ma|mes|mio|mia|con|avec|mit|com|por|para|pour|kein\w*|ne|pas|n|y|e|et|und)$/;
/** For how long, or when: then it is not simply over. */
const WHILE = /(?<!\p{L})(?:during|while|for|until|till|when|unless|if|only|next|this|jab|agar|durante|mientras|pendant|während|solange|mentre|enquanto|para|por|pour|für)(?!\p{L})/iu, ENDS_ALL = /(?:^| )(?:stop|quit|end|anymore|no more|any more|band|for good|forever|ya no|nunca mas|plus|nicht mehr|non .* piu)(?: |$)/;
/** "The last yoga is on the 13th": that one stays, and none comes after it. */
const LAST_ONE = /(?:^| )(?:last (?!week|month|year|night|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ultim[oa] |derniere? |letzte[srn]? |aakhri |akhri )/;
const words = (s: string): string[] => (s.match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare);

/** Words that leave something out and nothing else. "But" alone is not one of them. */
const EXCEPT = /(?:^| )(?:except|apart from|aside from|other than|unless|excluding|excepto|exceto|excepte|sauf|ausser|tranne|eccetto|chh?od[ae]?kar|ke (?:alawa|alava|siva|siwa|sivay))(?= |$)/;
/** "The first week of January" is a piece of the month, and a reader has only the month for it. Which seven days these are, two people may see differently. */
function pieceOf(all: string[], given: [Day, Day], places: Place[]): [Day, Day][] | 'unread' | undefined {
  const month = places.find((y) => y.whole && y.from.endsWith('-01') && y.from.slice(0, 7) === given[0].slice(0, 7)); if (!month || !(given[0] === month.from || given[0].slice(0, 7) === given[1].slice(0, 7))) return undefined;
  const front = all.slice(Math.max(0, month.i - 5), month.i).join(' '), behind = all.slice(month.end + 1, month.end + 6).join(' '), d = (n: number) => addDays(month.from, n), last = month.to, back = (n: number) => addDays(last, -n), weekday = (x: Day) => (new Date(`${x}T00:00Z`).getUTCDay() + 6) % 7;
  const m = /(?:^| )(first|1st|last|second|2nd|third|3rd|fourth|4th) (week|half)(?: of| in)?(?: the)?$/.exec(front) ?? /^(?:ke|ki|ka) (pehle|pahale|pahle|aakhri|akhri|akhiri|aakhiri)(?: ke)? (hafte|haphte|haphate)(?: |$)/.exec(behind);
  if (!m) return /(?:^| )(?:first|last|second|third|fourth|early|mid|middle|late|end|beginning|start|half|weeks?|weekends?|days?|halfte|anfang|mitte|ende|woche|semanas?|semaine|quincena|mitad|debut|fin|fine|inizio|meta|settimana|comeco|inicio|principios|finales|metade)(?: of| in| de| do| di| des)?(?: the)?$/.test(front) || /^(?:ke|ki|ka) (?:\p{L}+ )?(?:hafte|haphte|haphate|shuru|shuruaat|aakhir|akhir|ant|beech|bich)(?: |$)/u.test(behind) ? 'unread' : undefined;
  const which = /^(?:first|1st|pehle|pahale|pahle)$/.test(m[1]) ? 0 : /^(?:last|aakhri|akhri|akhiri|aakhiri)$/.test(m[1]) ? -1 : +/2nd|second/.test(m[1]) || (/3rd|third/.test(m[1]) ? 2 : 3);
  if (m[2] === 'half') return which === 0 ? [[month.from, d(14)]] : which === 1 || which === -1 ? [[d(15), last]] : 'unread';
  const whole = which < 0 ? back(6 + ((weekday(last) + 1) % 7)) : d((7 - weekday(month.from)) % 7 + 7 * which); return [which < 0 ? [back(6), last] : [d(7 * which), d(7 * which + 6)], [whole, addDays(whole, 6)]];
}
/** Whichever is meant, the same days of the thing are in it. */
const sameDays = (x: Standing, spans: [Day, Day][]): boolean => new Set(spans.map(([a, b]) => x.turns.filter((t) => t.day >= a && t.day <= b).map((t) => t.id).join())).size === 1;
/** "Don't stop yoga", "yoga band mat karo": what is said not to be cancelled or moved stays as it is. */
const DROPS = 'stop|quit|end|cancel\\w*|delet\\w*|remov\\w*|drop|skip|pare[ns]?|quite[ns]?|suspend\\w*|elimin\\w*|borre\\w*|tire|apague|annul\\w*|supprim\\w*|arret\\w*|togli\\w*|ferm\\w*|sag\\w*|absag\\w*|streich\\w*|losch\\w*|beend\\w*|stopp\\w*|ausfall\\w*|band|radd|khatam|hata\\w*|rok\\w*|chh?od\\w*', MOVES = 'move|shift|postpone|reschedule|change|muev\\w*|mude\\w*|deplac\\w*|spost\\w*|verschieb\\w*|badl\\w*';
/** "Don't", with the one thing that is not to be done: cancelled, or moved. */
const DONT = later(() => [DROPS, MOVES].map((verb) => { const V = `(?:${verb})`, ANY = `(?:${DROPS}|${MOVES})`; return {
  verb: new RegExp(`(?:^| )${V}(?= |$)`),
  not: [
    new RegExp(`(?:^| )(?:do not|don t|dont|never|not|won t|wont|shouldn t|didn t|haven t|havent|have not|hasn t|has not|nao|ne|n|non|no(?= (?:cancele|pare|quite|suspend|elimin|borre|muev))) (?:(?:please|let me|let us|let him|let her|let them|ever|want to|wish to|need to|have to|going to|gonna|to|me|lo|la|le) )*(?:${ANY} (?:or|nor|oder|ou|ya) )*${V}(?= |$)`),
    new RegExp(`(?:^| )${V}(?: kar\\w*)? (?:mat|na|nahi\\w*)(?: kar\\w*)?(?= |$)|(?:^| )mat ${V}(?= |$)`), new RegExp(`(?:^| )${V} (?:\\p{L}+ )*nicht(?: ab| auf)?(?= |$)|(?:^| )nicht ${V}(?= |$)`, 'u'),
  ] }; }));
/** `alone`: nothing else is cancelled or moved in this sentence. A "don't" counts for its own verb and for what stands beside it: "Move yoga to Thursday, don't cancel it" moves it, and "Don't stop gym but cancel yoga" cancels yoga. */
export function leftAlone(said: string, name: string, move: boolean, alone: boolean): boolean {
  const named = words(name).filter((y) => y.length > 2), { verb, not } = DONT()[move ? 1 : 0], has = (s: string) => s.split(' ').some((y) => named.some((n) => alike(n, y))), it = /(?:^| )(?:it|this|that)(?= |$)/, no: string[] = [], rest: string[] = [];
  for (const part of said.split(/[,;.!?।]|(?<![\p{L}\p{M}])(?:but|and|aber|und|sondern|pero|sino|mas|mais|ma|aur|lekin|balki|instead|rather|so|because|since|therefore|denn|weil|deshalb|porque|donc|perche|kyunki|isliye)(?![\p{L}\p{M}])/iu)) {
    let s = words(part).join(' '), m = not.map((re) => re.exec(s)).find((x) => x); if (!m) { rest.push(s); continue; }
    // "No yoga on Wednesday the rain will not stop": what stands in front says for itself what is to be done.
    const front = s.slice(0, m.index); if (has(front) && (verb.test(front) || front.split(' ').some((w) => NEVER.test(w)))) { rest.push(front); s = s.slice(m.index); m = not.map((re) => re.exec(s)).find((x) => x)!; }
    const end = m.index + m[0].length, again = s.slice(end).search(verb); no.push(again < 0 ? s : s.slice(0, end + again)); if (again >= 0) rest.push(s.slice(end + again));
  }
  if (!no.length || rest.some((s) => (has(s) || it.test(s)) && (verb.test(s) || s.split(' ').some((w) => NEVER.test(w))))) return false;
  return no.some((s) => has(s) || it.test(s)) || (alone && !rest.some((s) => has(s) || verb.test(s)));
}
/** "But not on Tuesday", "but keep 6 January", "I will still go on the 6th": these words stand right in front of a day that stays, the nearest first. */
const STAYS = /^(?:(?:not|nor|nicht)(?: |$)|(?:no|nao|pas|non) (?:pero|mas|mais|ma|sino)(?: |$)|(?:keep|keeping)(?: |$)|(?:\p{L}+ )?still(?: |$))/u;
/** "But on Tuesday I have a meeting" says something else of that day, and leaves nothing out. "But 6 January is fine" does, and so does a "but" with the day alone. */
const stays = (p: Place): boolean => { const front = p.back.filter((w) => !BETWEEN.test(w)); if (STAYS.test(front.join(' '))) return true; return leads(p, 'but') && (front[0] !== 'but' || /^(?:$|, |,$|and |or |please|(?:is|will be) (?:fine|ok|okay|good|on|all)|stays|remains|stands|works)/.test(p.ahead.join(' '))); };
/** "Yoga or gym", "no yoga and no gym": two things that are said in one breath, with nothing between them but small words. */
const together = (said: string, a: string, b: string): boolean => {
  const ws = said.split(/[.!?;।]/).map((x) => words(x)), at = (s: string[], name: string) => { const own = words(name).filter((w) => w.length > 2); return s.flatMap((w, i) => (own.some((x) => alike(x, w)) ? [i] : [])); };
  return ws.some((s) => at(s, a).some((i) => at(s, b).some((k) => i !== k && s.slice(Math.min(i, k) + 1, Math.max(i, k)).every((w) => /^(?:and|or|nor|no|not|my|the|class|classes|aur|ya|na|und|oder|kein\w*|y|o|ni|sin|e|ou|nem|sem|et|pas|de|ne|non|niente)$/.test(w)))));
};
/** Is this thing named in front of the day, with no comma and no point between them? */
const besides = (p: Place, said: string, as: string): boolean => { const text = said.normalize('NFC'), ts = [...text.matchAll(/[\p{L}\p{M}]+|\d+/gu)], front = text.slice(0, ts[p.i].index).split(/[,;.!?।]/).at(-1)!, named = words(as).filter((w) => w.length > 2); return words(front).some((w) => named.some((n) => alike(n, w))); };
/** What this thing is called in the sentence, and everything that is to be done in it. */
export interface Beside { as: string; all: string[] }
const EVERYONE = /^(?:everyone|everybody|anyone|anybody|nobody|people|all|us|family|sab|sabko|sabhi|todos|todas|tous|toutes|alle|allen|jeder|tutti|tutte)$/;
/** The days that are left out of this one thing. An exception holds for its own thing alone, and only one that is about time is one: "everyone except Kiran" is none. 'unread': there is one, and nobody can tell what it leaves out, or of what. */
export function leftOutOf(said: string, places: Place[], { as, all }: Beside): (Place & { shared?: true; no?: true })[] | 'unread' {
  const out: (Place & { no?: true })[] = places.filter((p, i) => stays(p) || (i > 0 && stays(places[i - 1]) && listed(p, places[i - 1]))), own = out.map((p) => (all.length > 1 ? whose(p, places, said, all) : [as]));
  if (own.some((x) => !x.length)) return 'unread'; for (const [k, p] of out.entries()) if (!leads(p, 'but') && /^(?:not|nor|nicht|no|nao|pas|non)$/.test(p.back.find((w) => !BETWEEN.test(w)) ?? '')) out[k] = { ...p, no: true };
  // "No yoga and no gym in January except on 6 January": it may be said of both, so neither takes it.
  if (out.length) return out.flatMap((p, k) => (own[k].includes(as) ? [p] : besides(p, said, as) || own[k].some((x) => together(said, as, x)) ? [{ ...p, shared: true as const }] : []));
  // "Except in the holidays": no day that is known, but said of this thing.
  const named = words(as).filter((w) => w.length > 2), vague = said.split(/[,;.!?।]/).some((part) => { const ws = words(part), s = ws.join(' '), m = EXCEPT.exec(s); if (!m || !(ws.some((w) => named.some((n) => alike(n, w))) || (all.length < 2 && !/[,;.!?।]\s*\S/.test(said)))) return false; const at = s.slice(0, m.index).split(' ').filter(Boolean); return !at.some((w) => EVERYONE.test(w)); });
  return vague ? 'unread' : [];
}
/** What "no yoga", "stop yoga", "remove yoga" takes off. Whatever is not certain is asked: cancelling never ends or takes more than was named. */
export function takenOff(w: When, said: string, name: string, x: Standing, places: Place[], today: Day, kept = leftOutOf(said, places, { as: name, all: [name] })): Off {
  if (kept === 'unread') return { unread: true };
  const all = words(said), next = x.turns.find((t) => !t.over) ?? x.turns[0], has = (re: RegExp) => all.some((y) => re.test(y)), given = spanOf(w, today), fits = (p: Place) => !!given && (p.from === given[0] || (!!p.whole && given[0] >= p.from && given[0] <= p.to));
  // What turns a day into its opposite, whatever the reader made of it: all but that one, only what comes after it, the last one there is.
  const near = places.filter((y) => !given || y.from === given[0] || y.to === given[1] || fits(y)); const others = places.filter((y) => !leads(y, 'but') && !kept.some((k) => k.i === y.i));
  // "Cancel yoga on Wednesday, not Thursday": the day that goes is said by itself.
  if (kept.length && given && given[0] === given[1] && !kept.some((y) => y.from <= given[0] && y.to >= given[0])) return takenOff(w, said, name, x, others, today, []);
  if (kept.length) {
    // "No yoga this week except Friday": the week without that day. Only where the time around it is certain and every day that stays is understood; otherwise nothing is taken.
    const inner = given && !kept.some((y) => y.from === given[0]) && given[0] !== given[1] ? w : others.length === 1 && others[0].whole && !(['sure', 'from', 'until', 'before', 'after'] as const).some((k) => leads(others[0], k)) ? { day: others[0].from, untilDay: others[0].to } : undefined, base = kept.length && inner ? takenOff(inner, said.replace(/\p{L}+/gu, (y) => (EXCEPT.test(bare(y)) ? ',' : y)), name, x, others, today, []) : undefined;
    if (!base || !('span' in base)) return { unread: true }; const [a, b] = base.span;
    // A weekday by its name alone is that day of every week in the time that was said.
    const but = kept.flatMap((y): [Day, Day][] => (!y.plain ? [[y.from, y.to]] : x.turns.filter((t) => t.day >= a && t.day <= b && (Date.parse(t.day) - Date.parse(y.from)) % (7 * 864e5) === 0).map((t) => [t.day, t.day])));
    return kept.every((y) => y.plain || (y.to >= a && y.from <= b)) ? { span: [a, b], but } : { unread: true };
  }
  const piece = given && !w.untilDay ? pieceOf(all, given, places) : undefined; if (piece) return piece === 'unread' ? { unread: true } : sameDays(x, piece) ? { span: piece[0] } : { ask: piece.map((span) => ({ span })) };
  const past = near.find((y) => leads(y, 'after')); if (past) return has(NEVER) && !has(REMOVES) && belongs(past, said, name, places) ? { on: addDays(past.to, 1) } : { ask: [{ on: addDays(past.to, 1) }] };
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
    // Said of something else, or for a time that is counted: then these words decide nothing alone, and in doubt it is the one day.
    const its = belongs(p, said, name, places), until = joined(p, places), upTo: [Day, Day] | undefined = until ? [p.from, until.to] : leads(p, 'before') ? [today, addDays(p.from, -1)] : leads(p, 'until') ? [today, p.whole ? addDays(p.from, -1) : p.to] : undefined;
    if (upTo) return its ? { span: upTo } : given ? { span } : { ask: [{ span: upTo }] };
    // A weekday that is today: this evening's, or the one in a week.
    if (p.twice && span[0] === p.from && x.turns.some((t) => t.day === today)) return { ask: [{ span: [today, today] }, { span: [p.from, p.from] }] };
    const from = leads(p, 'from'), onward = /^onwards?$/.test(p.ahead[0] ?? '') || (from && p.ahead[0] === 'on' && /^(?:,|and|please|pls|sir|madam|)$/.test(p.ahead[1] ?? ''));
    if (from === false && !p.whole && /(?:^| )(?:ends?|finish(?:es)?|endet|endet|termina|acaba|finisce|finit)(?: |$)/.test(all.join(' '))) return { ask: [{ span }, { on: addDays(p.to, 1) }] };
    const sure = onward || leads(p, 'sure'); if (its && (sure || (from && has(NEVER) && !has(REMOVES)))) return { on: span[0] }; if (sure || from) return { ask: [{ span }, { on: span[0] }] };
  }
  return given ? { span } : { ask: [{ span }, ...(next ? [{ on: next.day }] : [])] };
}

/** Words that leave something out and nothing else, with what stands behind them, or in Hindi before them. "But" alone is not one of them. */
export const exceptIn = (said: string, loose = false): string | undefined => (/(?<!\p{L})(?:except|excluding|apart from|aside from|other than|unless|excepto|exceto|excepté|sauf|außer|ausser|tranne|eccetto)(?!\p{L}).*$/isu.exec(said) ?? /^.*?(?<!\p{L})(?:chhod ?kar|ke (?:alawa|siva|siwa|sivay)|छोड़ ?कर|छोड़ ?कर|के अलावा|के सिवा(?:य)?)(?![\p{L}\p{M}])/isu.exec(said) ?? (loose ? /(?<!\p{L})(?:but|not|aber|nicht|pero|no|mas|não|mais|pas|ma|non)(?!\p{L}).*$/isu.exec(said) : null))?.[0].replace(/[.!।]+$/, '');
/** "28 December and 4 January": nothing stands between them but what makes a list. */
const listed = (p: Place, before: Place): boolean => { let n = p.i - before.end - 1; if (n > 3) return false; for (const w of p.back) { if (w !== ',' && n-- === 0) return true; if (!/^(?:and|or|nor|not|und|y|e|et|aur|o|ou|oder|ya|,)$/.test(w) && !BETWEEN.test(w)) return false; } return true; };
/** The days that something which comes again leaves out: "every Monday except 28 December", "but not on 4 January, nor on the 11th". A weekday by its name alone is a rule of its own ("every day but Sunday"). `rest`: is anything left of these words when they are read? */
export function leftOutDays(places: Place[], said: string): { days: Place[]; other?: string } {
  // "At seven, but on 4 January at eight" is another hour, and no day off. That cannot be filed, so it is said back.
  const twice = (said.match(/(?<!\p{L})(?:at|um|a las|às|à|alle) \d{1,2}/giu) ?? []).length > 1; let other: string | undefined;
  const NOT = /^(?:not|nor|nicht|no|nao|pas|non)$/, out: Place[] = []; let open = false;
  /** "Except from 24 to 26 December": the word that opens a stretch of days stands between. */
  const OPENS = /^(?:from|between|vom|von|del|desde|du|dal|do|de)$/, leftOut = (p: Place, upTo?: Place) => (upTo ? leads({ ...p, back: p.back.filter((w) => !OPENS.test(w)) }, 'but') || leads(upTo, 'but') : leads(p, 'but'));
  let skip = -1; for (const [i, p] of places.entries()) {
    if (i === skip) continue;
    // "Except Fridays and 28 December": the Fridays are a rule of their own, and the date is left out as well.
    const upTo = joined(p, places), back = !upTo && !!tied(p, places), past = p.back.findIndex((w) => !/^(?:and|or|nor|on|the|,|(?:sun|mon|tues|wednes|thurs|fri|satur)days?)$/.test(w)), too = past > 0 && /^(?:except|excluding|but)$/.test(p.back[past]) && p.back.slice(0, past).some((w) => /days?$/.test(w)), own = leftOut(p, upTo) || too || p.back.find((w) => !BETWEEN.test(w))?.match(NOT) || (p.in.includes('hi') && /^nahi+n?$/.test((upTo ?? p).ahead.find((w) => !/^(?:ko|tak)$/.test(w)) ?? '')), more: boolean = open && i > 0 && listed(p, places[i - 1]);
    open = !!own || more; if (!open || p.plain) continue; if (upTo || back) skip = i + 1;
    if (back || (twice && /^(?:at|um|a|as|alle)$/.test((upTo ?? p).ahead[0] ?? ''))) other = /(?<!\p{L})(?:but|except|excepto|exceto|salvo|sauf|außer|ausser|tranne|aber|pero|mas|mais|ma)(?!\p{L}).*$/iu.exec(said)?.[0].replace(/[.!]+$/, ''); else out.push(upTo ? { ...p, to: upTo.to, end: upTo.end } : p);
  } return { days: out, ...(other ? { other } : {}) };
}
const BOTH = /^(?:both|each|dono|donon|beide|beides|ambos|ambas|entrambi|entrambe|deux)$/;
/** Whose exception is it, where several things stand in one sentence or two: the one that is named last before it, in the same sentence if there is one, and all of them beside "both". Nothing, when none of them is found. */
export function whose(p: Place, places: Place[], said: string, names: string[]): string[] {
  if ([...p.back, ...p.ahead].some((w) => BOTH.test(w))) return names;
  const text = said.normalize('NFC'), ts = [...text.matchAll(/[\p{L}\p{M}]+|\d+/gu)], dated = new Set(places.flatMap((x) => Array.from({ length: x.end - x.i + 1 }, (_, k) => x.i + k))); let n = 0;
  // A point ends a sentence, but not in "24. bis 26. Dezember".
  const sentence = ts.map((m, i) => { const was = ts[i - 1], gap = was ? text.slice(was.index + was[0].length, m.index) : ''; if (/[!?;।\n]/.test(gap) || (/\.\s/.test(gap) && (!/^\d+$/.test(was[0]) || (/^\p{Lu}/u.test(m[0]) && !dated.has(i))))) n++; return n; });
  // "Morning walk" and "evening walk": only the word that they do not share tells them apart.
  const at = names.flatMap((name) => { const every = words(name).filter((w) => w.length > 2), only = every.filter((w) => !names.some((y) => y !== name && words(y).some((x) => alike(x, w)))), own = only.length ? only : every; return ts.flatMap((m, i) => (own.some((w) => alike(w, bare(m[0]))) ? [{ name, i }] : [])); }), here = at.filter((x) => sentence[x.i] === sentence[p.i]), before = (xs: typeof at) => xs.filter((x) => x.i < p.i).sort((a, b) => b.i - a.i)[0];
  const one = before(here) ?? here.sort((a, b) => a.i - b.i)[0] ?? before(at); return one ? [one.name] : [];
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
/** "I met Divya yesterday": nobody has that on a list, and "I found nothing open called met Divya" is no answer to it. It happened, so it is noted, with its Undo. '' for everything else: "called the plumber" may tick off something that is called otherwise here, and that is asked. */
const MET = /(?<!\p{L})(?:met|visited|ran into|bumped into|caught up with|hung out with|se mil(?:a|i|e))(?!\p{L})/iu, WITH_THEM = /(?<!\p{L})(?:saw|spoke|talked|chatted|spent (?:the|an?|some) |came (?:over|by|to see)|had (?:a |an |some )?(?:lunch|dinner|breakfast|coffee|tea|drinks?|chat) with|(?:lunch|dinner|breakfast|coffee|tea|drinks?) with)(?!\p{L})/iu;
/** What is no meeting: a target, and what did not happen. */
const NOT_MET = /(?<!\p{L})(?:deadlines?|targets?|goals?|quotas?|requirements?|criteria|not|never|no|nahi\p{L}?|nai|\p{L}+n['’]t|(?:did|have|has|had|could|would|was)nt|should|could|would|wish|if|almost|nearly|supposed)(?!\p{L})/iu;
export function metSomebody(d: Deed, said: string): string {
  const past = (t: string) => (d.who ? MET.test(t) || WITH_THEM.test(t) : /(?<!\p{L})met(?!\p{L})/iu.test(t)), bare = d.what.trim(), all = `${said} ${d.gloss ?? ''} ${bare}`; if (NOT_MET.test(all) || /[?]/.test(said)) return '';
  if (/\s/.test(bare) && past(`${bare} ${d.gloss ?? ''}`)) return bare.replace(/^(?:i|we) /i, '');
  // The model's own short form, or only the name: then the sentence itself has to say that it happened. Any other words are another act of the same sentence.
  if (!past(said) || !(/^(?:meet|visit|see)(?: up)?(?: with)? /i.test(bare) || !bare || bare.toLowerCase() === d.who?.name.toLowerCase())) return '';
  return /^meet/i.test(bare) ? bare.replace(/^meet/i, 'met') : /^visit/i.test(bare) ? bare.replace(/^visit/i, 'visited') : /^see/i.test(bare) ? bare.replace(/^see/i, 'saw') : said.trim().replace(/[.!]+$/, '').replace(/^(?:i|we) /i, '').replace(/ (?:yesterday|today|this morning|last night)$/i, '');
}
export const happened = (d: Deed, what: string, h: { me: { today: Day } }): Deed => ({ ...d, do: 'log', what, when: d.when.day ? d.when : { ...d.when, day: h.me.today } });
