// What a model left out of a sentence about something that comes again, or of one with an hour and no day. Fetched only for that.
// It brings no rules of its own about days: whoever fetches it has them already and hands them over, so no file grows by it.
import type { Day } from '@vidura/core';
import type { Act } from './acts.ts';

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
/** A birthday, in the languages we read, and what hangs on something else: "after the exam", "when Kiran is home". What only names an hour of the same day is none of them: "after work", "before lunch". */
const BIRTHDAY = /(?<!\p{L})(?:birthday|cumpleaños|geburtstag|anniversaire|aniversário|compleanno|janam ?din|जन्मदिन)(?!\p{L})/iu;
const HANGS_ON = /(?<!\p{L})(?:after|before|when|once|as soon as|cuando|después de|antes de|nach|wenn|sobald|quand|après|avant|quando|depois|dopo|prima)(?: (?:the|my|our|his|her|their|i|we|he|she|el|la|mi|los|der|dem|die|das|meiner|meinem|le|les|mon|ma|a|o|il|del|della|dell))*(?: (?!at |um |a las )[\p{L}'’]+)/giu;
const SAME_DAY = / (?:work|office|school|college|class|gym|yoga|breakfast|lunch|dinner|supper|tea|coffee|bath|bed|bedtime|sleep|sunset|sunrise|dark|noon|midnight|that|this|it|then|forget|trabajo|comer|cenar|arbeit|schule|essen|travail|école|lavoro|cena|trabalho|jantar|hause)$/iu;
/** Is a word of when left in the sentence that stands neither in the day nor in the name that was read? For a reader that wrote an hour and no day. */
export function whenUnread(said: string, what: string): boolean {
  const name = what.toLowerCase(), t = said.normalize('NFC'), born = BIRTHDAY.exec(t);
  return (!!born && !name.includes(born[0].toLowerCase())) || [...t.matchAll(HANGS_ON)].some(([x]) => !SAME_DAY.test(x) && !name.includes(x.split(' ').at(-1)!.toLowerCase()));
}
