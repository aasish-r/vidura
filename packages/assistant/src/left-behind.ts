// What a model left out of a sentence about something that comes again, or of one with an hour and no day. Fetched only for that.
// It brings no rules of its own about days: whoever fetches it has them already and hands them over, so no file grows by it.
import type { Day } from '@vidura/core';
import type { Act } from './acts.ts';
import type { Rhythm } from './rhythm.ts';

/** The rules about days and hours (days-said.ts). */
type Days = Pick<typeof import('./days-said.ts'), 'placesIn' | 'TOO' | 'bare' | 'daySaid' | 'partOf' | 'clocked'>;

/** Words that carry nothing by themselves. What stands beside them decides. */
const SMALL = /^(?:a|an|the|to|and|or|of|in|on|at|by|for|with|from|my|me|i|we|our|it|its|s|is|am|are|be|do|will|would|like|want|need|have|so|please|pls|plz|thanks|thank|you|sir|madam|vidura|hey|hi|hello|ok|okay|also|just|but|not|nor|except|excluding|apart|other|than|both|exactly|sharp|onwards|about|around|reminder|remind|set|put|add|ko|ka|ki|ke|mein|me|par|se|tak|aur|hai|hain|ho|karo|karna|kar|dena|do|mujhe|yaad|dila|dilana|el|la|los|las|un|una|de|del|al|con|en|por|para|que|y|a|o|os|as|um|uma|do|da|no|na|com|em|le|les|des|du|au|aux|et|avec|pour|chaque|der|die|das|den|dem|ein|eine|einen|um|mit|und|im|am|fur|mich|mir|bitte|il|lo|gli|di|con|per|alle|ogni|favor|gracias|obrigad[oa]|merci|danke|grazie)$/;
/** What of a sentence about something that comes again stands in nothing that was read: "until the holidays", "when Kiran is home". Nobody needs to know the words for it. Whatever stands behind the thing and its times, or in front of them up to a comma, and is in none of the acts, is named. */
export function leftBehind(whole: string, acts: Act[], today: Day, { placesIn, TOO, bare, daySaid, partOf, clocked }: Days): string[] {
  const said = clocked(whole.normalize('NFC')), ts = [...said.matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m) => ({ from: m.index, to: m.index + m[0].length, w: bare(m[0]) })), n = ts.length, time = new Set<number>(), thing = new Set<number>(); if (!n) return [];
  const cover = (r: RegExp) => { for (const m of said.matchAll(r)) for (const [i, t] of ts.entries()) if (t.from >= m.index && t.to <= m.index + m[0].length) time.add(i); };
  for (const p of placesIn(said, today).places) for (let i = p.i; i <= p.end; i++) time.add(i);
  cover(/(?:(?<!\p{L})(?:at|by|um|gegen|a las?|às|as|à|alle|vers|les|half past|quarter (?:past|to)) )?\d{1,2}(?:[:.]\d{2})?(?: ?(?:am|pm|a\.m|p\.m|o'?clock|baje|uhr|h|hrs))?(?!\p{L})(?! (?:days?|weeks?|months?|years?|times))/giu); cover(new RegExp(TOO.source, 'giu')); cover(/(?<!\p{L})(?:every|each|har|cada|jeden?|jede[ns]?|tous les|toutes les|todos? os|todas? as|todos? los|todas? las|ogni|tutti i|chaque)(?: (?:other|second|third|single|\d+|two|three|four|six))? \p{L}+/giu);
  for (const [i, t] of ts.entries()) if (partOf(t.w) || daySaid(t.w) || daySaid(t.w.replace(/s$/, '')) || TOO.test(t.w) || /^(?:roz|rozana|rozaana|pratidin)$/.test(t.w)) time.add(i);
  // "Until 30 March", "5 January se": the word that leads to a day or an hour goes with it. An hour is how long everything is that nobody gave a length.
  for (let i = n - 1; i >= 0; i--) if (!time.has(i) && time.has(i + 1) && /^(?:until|till|til|from|since|starting|beginning|before|after|between|desde|hasta|ate|depuis|jusqu|des|partir|ab|bis|vom|seit|vor|nach|da|dal|dalla|fino|entre|the|el|la|le|il|den|dem|zum)$/.test(ts[i].w)) time.add(i);
  cover(/(?<!\p{L})(?:for (?:an|one|1) hour|(?:ek|1) ghant[ae])(?!\p{L})/giu); if (acts.some((a) => a.until)) cover(/(?<!\p{L})(?:for )?(?:\d+|an?|one|two|three|half an) (?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)(?!\p{L})/giu);
  const read = acts.flatMap((a) => [a.what, a.gloss, a.who, a.amount, a.until].flatMap((x) => (x ?? '').match(/[\p{L}\p{M}]+|\d+/gu) ?? []).map(bare)).filter((w) => w.length > 1), like = (a: string, b: string) => a === b || (a.length > 2 && b.length > 2 && (a.startsWith(b.slice(0, -1)) || b.startsWith(a.slice(0, -1))));
  for (const [i, t] of ts.entries()) if (!time.has(i) && !SMALL.test(t.w) && read.some((w) => like(w, t.w))) thing.add(i); if (!thing.size) return [];
  const known = (i: number) => time.has(i) || thing.has(i), first = Math.min(...time, n), out: string[] = [];
  const name = (a: number, b: number) => { let from = a, to = b; while (from < to && known(from)) from++; const at = Array.from({ length: to - from }, (_, k) => from + k).filter((i) => !known(i) && !SMALL.test(ts[i].w)); if (!at.length) return; to = at.at(-1)! + 1; from = at[0]; while (from > a && !known(from - 1) && !/[,;.]/.test(said.slice(ts[from - 1].to, ts[from].from))) from--; while (to < b && /^(?:tak|par|mein|ko|se)$/.test(ts[to].w)) to++; out.push(said.slice(ts[from].from, ts[to - 1].to)); };
  // In front, up to a comma, where neither the thing nor a time stands.
  const comma = ts.findIndex((t, i) => i > 0 && /[,;]/.test(said.slice(ts[i - 1].to, t.from))); if (comma > 0 && ![...Array(comma).keys()].some((i) => time.has(i) || (thing.has(i) && acts.some((a) => bare(a.what).includes(ts[i].w))))) name(0, comma); else if (comma < 0 && first < n && ![...Array(first).keys()].some((i) => thing.has(i) && acts.some((a) => bare(a.what).includes(ts[i].w)))) name(0, first);
  // Behind: from the first time on, each stretch between two times, and there only what stands behind the thing.
  for (let i = first; i < n;) { if (time.has(i)) { i++; continue; } let end = i; while (end < n && !time.has(end)) end++; let from = i; for (let k = i; k < end; k++) if (thing.has(k) && acts.some((a) => bare(a.what).includes(ts[k].w))) from = k + 1; name(from, end); i = end; }
  return out;
}
const WHERE = 'park|gym|garden|office|school|college|home|house|flat|temple|church|mosque|gurdwara|club|pool|beach|lake|hall|studio|kitchen|bedroom|balcony|terrace|library|clinic|hospital|market|cafe|playground|stadium|parque|gimnasio|jardin|oficina|escuela|casa|piscina|playa|academia|jardim|escritorio|escola|praia|jardin|bureau|ecole|maison|piscine|plage|garten|buro|schule|hause|schwimmbad|parco|palestra|giardino|ufficio|scuola|spiaggia|ghar|mandir|daftar|bagiche|maidan';
const PLACE = new RegExp(`^(?:(?:in|at|near|en|no|na|em|au|a|à|al|alla|im|zu|zum|zur|dans|del|della) (?:(?:the|my|our|a|el|la|le|il|o|dem|der|mi|casa) )?(?:\\p{L}+ s )?(?:${WHERE})(?! (?:is|are|was|opens?|closes?|band|khula))|(?:${WHERE}) (?:mein|me|par|pe))(?= |$)`, 'u');
const REASON = /^(?:because|so that|since i|since my|kyunki|kyonki|taaki|taki|porque|para que|weil|damit|parce qu\p{L}*|pour qu\p{L}*|perche|affinche)(?= )/u;
/** What may put an end or a condition to it. Beside a reason it leaves room for doubt, and then the words are said back. */
const LIMIT = /(?:^| )(?:until|till|til|when|whenever|if|unless|only|except|during|while|before|after|as long as|not|jab|tak|agar|sirf|bas|hasta|cuando|si|solo|salvo|ate|quando|se|so|apenas|bis|wenn|solange|nur|wahrend|jusqu\p{L}*|quand|tant que|seulement|fino|finche|mentre)(?= |$)/u;
/** A reason, and a place where one does it, limit nothing: "because my back hurts", "in the park". They are the note of the thing, in the person's words. All else is `left`. */
export function asNote(piece: string, { bare }: Pick<Days, 'bare'>): { note?: string; left?: string } {
  const ts = [...piece.matchAll(/[\p{L}\p{M}]+|\d+/gu)], s = ts.map((m) => bare(m[0])).join(' ');
  if (REASON.test(s)) return LIMIT.test(s.replace(REASON, '')) ? { left: piece } : { note: piece };
  const place = PLACE.exec(s); if (!place) return { left: piece }; const n = place[0].split(' ').length; if (n >= ts.length) return { note: piece };
  const rest = asNote(piece.slice(ts[n].index), { bare }), front = piece.slice(0, ts[n - 1].index + ts[n - 1][0].length); return rest.left ? { note: front, left: rest.left } : { note: piece };
}
/** On a birthday, in languages whose words of when nobody else here knows, and what surely is another day in English. */
const ANOTHER = /(?<!\p{L})(?:(?:en|el día de) (?:su|mi|tu|el) cumpleaños|(?:an|am) (?:\p{L}+ )?geburtstag|le jour de (?:son|mon|l['’]) ?anniversaire|il giorno del (?:suo|mio) compleanno|no (?:dia do )?(?:seu |meu )?aniversário|janam ?din (?:par|pe|ko)|(?:after|before) (?:the|my|our|his|her|their) (?:exams?|wedding|interview|operation|surgery|funeral|holidays|trip|results))(?!\p{L})/iu;
/** Is a word of when left in the sentence that stands neither in the day nor in the name that was read? For a reader that wrote an hour and no day. In doubt nobody is asked: "after work", "when I get home" and "at the Leela" are today. */
export function whenUnread(said: string, what: string, whenLeft: typeof import('./says-when.ts').whenLeft): boolean {
  const t = said.normalize('NFC').replace(/(?:,? (?:at|by))? \d{1,2}(?:[:.]\d{2})? ?(?:[ap]\.?m\b\.?|o['’]clock)|,? at \d{1,2}(?::\d{2})?(?!\d)/giu, '').replace(/[.!]+$/, '');
  return (ANOTHER.test(t) && !ANOTHER.test(what)) || (whenLeft({ what: t }) === 'day' && !whenLeft({ what }));
}

/** "Mondays and Thursdays", "at 8 am and 8 pm", "Monday, Wednesday and Friday": a list of days or hours is one piece. A day that opens something new, "and Thursday call Asha", is none. */
const LISTED = String.raw`(?!(?:(?:and|aur)\s+)?(?:(?:on|at)\s+)?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|\d{1,2}(?:st|nd|rd|th|:\d\d|\s?[ap]\.?m)\.?)(?=\s*(?:[,;.]|$|(?:and|aur|at|every|each)\s)))`;
const TOGETHER = new RegExp(String.raw`(?<=[,;])\s+${LISTED}|(?<=[.!?])\s+(?=\p{Lu})|\s+${LISTED}(?=(?:and|then|aur|phir)\s)`, 'iu'), OPENS = /^(?:(?:and|then|aur|phir|also)\s+)+/iu;
/** Of several things said in one breath, the words that belong to each: "paid 900 for dinner on Monday, and remind me to call Asha at 5 pm" says Monday of the dinner and nothing of the call (#107).
 *  It is cut at commas, full stops and "and", and each piece goes to the one whose name it shares most words with. Nothing where that is not sure: then nobody may take a day out of it.
 *  `tail`: what stands behind the last of them and names none, "both on Sundays". It goes with the last one, and may be meant for all. */
export function wordsEach(said: string, acts: Act[]): Own {
  const stems = (x: string) => new Set((x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/\p{L}+|\d+/gu) ?? []).filter((w) => !SMALL.test(w) && (w.length > 2 || /\d/.test(w))).map((w) => w.slice(0, 5)));
  const names = acts.map((a) => stems([a.what, a.who, a.gloss, a.amount].join(' '))), none = acts.map(() => undefined), own: string[][] = acts.map(() => []), tail: string[] = []; let last = -1, loose = false;
  for (const piece of said.normalize('NFC').split(TOGETHER)) {
    const has = stems(piece), points = names.map((n) => [...n].filter((w) => has.has(w)).length), most = Math.max(...points), i = points.indexOf(most);
    if (!most) { if (last < 0) return none; loose = true; own[last].push(piece); tail.push(piece); continue; }                  // "on January 9, at 5 pm": it goes on with the one before
    if (points.lastIndexOf(most) !== i || (loose && i !== last)) return none; own[i].push(piece); last = i; loose = false;
  }
  return Object.assign(own.map((x) => (x.length ? x.join(' ').replace(OPENS, '').replace(/[,;.\s]+$/, '') : undefined)), { last, tail: tail.join(' ') });
}
/** The words of each act of a reader, in their order. */
export type Own = (string | undefined)[] & { last?: number; tail?: string };
/** Every day, said in so many words. */
export const DAILY = /(?<!\p{L})(?:daily|(?:every|each) ?(?:day|morning|evening|night|afternoon)|everyday|roz|rozana|rozaana|har (?:din|roz|subah|shaam|raat))(?!\p{L})(?! (?:but|except))/iu;
/** What takes days away or ends them. It may be meant for all that was said before it, wherever it stands. */
const LESS = /(?<!\p{L})(?:except|excluding|but|not|skip\p{L}*|only|unless|until|till|til|up to|from|starting|for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?)|chhod\p{L}*|nahi+n?|sirf|tak)(?!\p{L})/iu;
/** The words that say on which days a medicine rings, of several things said in one breath. Its own ones count alone only where they say how often themselves, where the reader says no more than they do, and where nothing stands behind that may be meant for all.
 *  Else it is the whole sentence, and it is asked: "Every Sunday call Asha at 9 pm and take Methotrexate at 8 pm" is no tablet for every day. */
export function dayWords(x: Act, whole: string, each: Own | undefined, i: number, today: Day, daysOf: (said: string, today: Day) => Rhythm & { odd?: string } | undefined): string {
  const own = each?.[i]; if (!own) return whole; const said = daysOf(own, today), some = !!said && !!(said.on || said.every || said.weeks || said.months || said.odd);
  if (!some && !DAILY.test(own)) return whole;
  if ((!some && (/^(?:weekly|monthly)$/.test(x.repeat) || (!!x.day && x.day !== 'today' && !said?.from))) || (x.until && !said?.until)) return whole;
  if (LESS.test(whole.replace(own, ' ')) && !LESS.test(own)) return whole;
  return each.tail && i !== each.last && (DAILY.test(each.tail) || daysOf(each.tail, today)) ? whole : own;
}

/** Several medicines in one breath, each with an hour and its own days, on the phone alone: "Metformin every day at 8 pm and Methotrexate every Sunday at 8 pm". Every part has to be a medicine with an hour, and one of them says days of its own, or there is no reading here.
 *  `part` takes one of them apart. What it gives goes the way of any reading, and is looked at again there. */
export function dosesEach(said: string, part: (x: string) => { what: string; time: string; days?: Rhythm } | undefined): Act[] | undefined {
  const parts = said.normalize('NFC').replace(/[.!\s]+$/, '').split(TOGETHER).map((x) => x.replace(OPENS, '').replace(/[,;\s]+$/, '')).filter(Boolean); if (parts.length < 2 || parts.length > 4) return undefined;
  const all = parts.map((x) => ({ d: part(x), daily: DAILY.test(x) })).map((x) => x.d && { ...x.d, daily: x.daily }); if (!all.every((d) => !!d) || !all.some((d) => d!.days) || new Set(all.map((d) => d!.what.toLowerCase())).size < all.length) return undefined;
  return all.map((d) => ({ do: 'task', what: d!.what, gloss: '', who: '', amount: '', day: '', time: d!.time, until: '', repeat: d!.days?.months ? 'monthly' : d!.days?.on || d!.days?.weeks ? 'weekly' : d!.daily || d!.days ? 'daily' : '' }) as Act);
}
