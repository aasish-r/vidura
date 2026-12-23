// Which medicine a sentence changes, if any. One rule: in doubt nothing about a medicine changes, and Vidura asks.
// A dose ticked by mistake hides a missed one, and that is worse than a question too many. So a reading never decides here: the person's own words do.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { type DayPart, partOf } from './daywords.ts';
import { DIGITS } from './digits.ts';
import { figures, isAmount } from './amount.ts';
import type { Medicine } from './hands.ts';
import { likeness } from './alike.ts';
import { later } from './later.ts';
import { byMeal, mealed, plain } from './meals.ts';
import { inEnglish } from './remedy.ts';
import { leftOut, meant, namedIn, norm, saysMedicine, tookIt, unnamed } from './medicine.ts';

/** `m`: this one. `ask`: several fit, or none, and these are offered. `words`: it is about no medicine that anybody spoke of, so what was said is kept. */
export type Which = { m: Medicine } | { ask: Medicine[] } | 'words' | undefined;

const VERB = /^(?:took|taken|take|taking|had|swallowed|popped|gave|given|skip|skipped|skipping|miss|missed|forgot|leave|left|stop|stopped|move|moved|shift|push|postpone|delay|change|make|put|set|cancel|drop|done|did|do|didnt|dont|not|no|without|havent|hasnt|wont|le|li|liya|lena|leni|lo|kha|khaya|khayi|khali|ho|gaya|gayi|kar|karo|do|diya|de|chod|chhod|chhodo|chhoda|chhodi|choot|chhut|bhool|bhul|nahi|nahin|nhi|tome|tomei|tomado|pris|presa|preso|genommen|buy)$/;
/** Of these, the ones that do nothing by themselves: "No, at nine" takes, leaves out and moves nothing. */
const HELPS = /^(?:no|not|nahi|nahin|nhi|did|do|didnt|dont|havent|hasnt|wont|without|ho|gaya|gayi|buy)$/;
const IT = /^(?:it|this|that|them|one|isko|ise|usko|use|yeh|ye|woh|wo|vo|eso|isso|lo|la|le|es|sie|ihn)$/;
/** What says when, how or how politely, and names nothing. */
const SMALL = /^(?:\d+(?:am|pm)?|am|pm|a|an|the|my|to|at|by|for|on|in|of|off|out|up|and|is|was|be|will|ill|i|ive|im|me|we|have|has|just|already|yet|now|then|again|late|later|early|earlier|only|also|too|so|because|please|pls|ok|okay|yes|yeah|today|todays|tonight|tonights|tomorrow|tomorrows|yesterday|morning|evening|night|afternoon|noon|midnight|time|hour|hours|minutes|min|mins|ago|half|quarter|past|oclock|day|daily|every|once|twice|instead|dose|doses|main|maine|mainne|mene|nenu|nan|naan|nanu|njan|ami|yo|eu|je|jai|ich|io|mi|mis|meu|minha|mon|ma|mes|meine|meinen|mia|naa|naaku|enakku|enoda|nanna|ente|amar|majhi|maari|mera|meri|mere|hai|hain|hu|hoon|tha|thi|ko|ka|ki|ke|se|pe|par|ab|abhi|aaj|kal|raat|raatri|ratri|iravu|kaalai|night|udayam|podhunna|sakali|shokal|savare|savere|subah|shaam|dopahar|baje|bhi|aur|toh|to|kyunki|der|pehle|baad|ghante|sir|madam|sorry|wait|actually|meant|mean|instead|correction|wrong|galat|nope|nahi|no|hoy|hoje|oggi|heute|ya|ja|oui|si|sim)$/;
const REPAIR = /^(?:no|nope|nahi|nahin|na|sorry|wait|actually|i meant|i mean|correction|wrong|galat|not)\b/;
/** The languages whose words for hours are read. With all of the 118, "at" and "ng" would be hours too. English first: where two languages share a word, the first one keeps it. */
const READ = 'en hi es pt fr de it te ta kn ml mr bn gu pa or ur nl sv da fi pl cs hu ro ru uk el tr ar fa he id vi fil sw ja zh ko th'.split(' ');
const HOURS = later(() => {
  const all = new Map<string, number>(); for (const code of READ) (DIGITS[code] ?? '').split('|').slice(0, 10).forEach((ws, n) => { for (const w of ws.trim().split(/\s+/)) { const k = norm(w); if (k && !all.has(k) && !/^(?:at|a|an|to|on|in|as|or|be|he|me|the|day|is|by|and|of|go|we|so|no)$/.test(k)) all.set(k, n); } });
  for (const [n, ws] of [[2, 'do'], [10, 'ten das dus diez dez dix zehn dieci padi pathu hattu'], [11, 'eleven gyarah gyara once onze elf undici padakondu pathinonnu'], [12, 'twelve barah bara baarah doce doze douze zwolf dodici noon midnight midday dopahar mediodia mezzogiorno mittag mitternacht minuit midi']] as const) for (const w of ws.split(' ')) all.set(w, n); return all;
});

/** A figure or a word for one. */
export const isNumber = (x: string): boolean => /^\d+(?::\d\d)?$/.test(x) || HOURS().has(x);
const tokens = (said: string): string[] => norm(said).replace(/'/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** Was this hour said? An hour that only a reader wrote is never given to a dose. */
export function hourSaid(at: string, said: string): boolean {
  const [h, m] = at.split(':').map(Number), fits = new Set([h, h % 12, h % 12 || 12, ...(m > 30 ? [(h + 1) % 24, (h + 1) % 12 || 12] : []), ...(/\p{Script=Ethiopic}|\bsaa\b/u.test(said) ? [(h + 6) % 12 || 12] : [])]);   // in Ethiopia and in Swahili the day is counted from six
  // A script with no spaces between words has its figures inside them: 夜8時に薬.
  return tokens(said.replace(/\p{Nd}/gu, (d) => String(digit(d))).replace(/(?<=\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Thai}|\p{Script=Hangul})(?=\d)|(?<=\d)(?=\p{Script=Han})/gu, ' ')).some((w, i, all) => { const n = /^\d{1,4}/.exec(w)?.[0]; if (isAmount(all, i, isNumber)) return false; return n ? fits.has(+n) || (n.length > 2 && fits.has(+n.slice(0, -2))) : HOURS().has(w) && fits.has(HOURS().get(w)!); });
}
const EARLY = { test: (w: string) => partOf(w) === 'morning' }, LATE = { test: (w: string) => ['afternoon', 'evening', 'night'].includes(partOf(w) ?? '') };
/** The part of the day that was said, when no hour was. It helps to read the answer to "At what time?", and gives no hour by itself. */
export const partSaid = (said: string): DayPart | undefined => { const all = [...new Set((said.match(/[\p{L}\p{M}]+/gu) ?? []).map(partOf).filter((x): x is DayPart => !!x))]; return all.length === 1 ? all[0] : all.length === 2 && all.includes('night') && all.includes('evening') ? 'night' : undefined; };
/** With each meal as one word. Where there is none, nothing is changed. */
const withMeals = (said: string): string => { const p = plain(said), m = mealed(p); return m === p ? norm(said) : m; };
/** Is this an answer that says an hour and nothing else? */
export const timeOnly = (said: string): boolean => content(withMeals(said)).every((w) => EARLY.test(w) || LATE.test(w) || /^meal(?:breakfast|lunch|dinner|any)$/.test(w) || /^(?:oclock|uhr|um|as|a|alle|heures?|horas?|ore|gante\w*|gantala\w*|mani\w*|vaje|vage|bje|ta|la|er|i|e|y|et|und|both|noon|midnight|sharp|around|about|roughly|nearly|exactly|tay|lo|ku|ki|ge|inu)$/.test(w));
/** The words that belong to one hour: up to the next hour on either side. */
const around = (w: string[], i: number): string[] => { const stop = (x: string) => /\d/.test(x) || HOURS().has(x); let a = i, b = i; while (a > 0 && !stop(w[a - 1]) && i - a < 4) a--; while (b < w.length - 1 && !stop(w[b + 1]) && b - i < 4) b++; const cut = w.slice(i + 1, b + 1).findIndex((x) => /^(?:and|aur|y|e|et|und)$/.test(x)); return [...w.slice(a, i).slice(w.slice(a, i).findLastIndex((x) => /^(?:and|aur|y|e|et|und)$/.test(x)) + 1), ...w.slice(i + 1, cut < 0 ? b + 1 : i + 1 + cut)]; };
/** Every hour in an answer to "At what time?": "8", "8 pm", "raat 9 baje", "8:30 and 20:30". Two for an hour that could be of the morning or of the evening: that is asked, and never guessed. `part`: a part of the day that was said before. */
export function hoursIn(text: string, part = ''): string[][] {
  const s = figures(withMeals(text.replace(/\p{Nd}/gu, (d) => String(digit(d))))).replace(/(\d)\.(?=\d\d(?!\d))/g, '$1:').replace(/([ap])\.m\b\.?/g, '$1m'), out: string[][] = [], w = s.match(/(?<![a-z\d:])\d{1,2}:\d\d|(?<![a-z\d:])\d+(?!\d)|[\p{L}\p{M}]+/gu) ?? [], pad = (h: number, m: string) => `${String(h).padStart(2, '0')}:${m}`;
  w.forEach((x, i) => {
    const t = /^(\d{1,2})(?::(\d\d))?$/.exec(x), h = t ? +t[1] : HOURS().get(x); if (h === undefined || (!t && /^(?:a|an|un|una|une|uno|um|uma|ein|eine|et|ek|do)$/.test(x) && !/^(?:am|pm|baje|bje|uhr|heures?|gante|gantala|mani|manikku|vaje|vage)$/.test(w[i + 1] ?? '')) || h > 23 || +(t?.[2] ?? 0) > 59) return;
    if (isAmount(w, i, isNumber)) return;   // "2 tablets", "500 mg", "for 5 days", "6 at 9 pm"
    const m = t?.[2] ?? '00', near = /^[ap]m$/.test(w[i + 1] ?? '') ? [w[i + 1]] : around(w, i).filter((y) => !/^[ap]m$/.test(y));   // "8 am 8 pm": its own am or pm, and never its neighbour's
    if (/^(?:noon|midday|mediodia|mezzogiorno|mittag|midi)$/.test(x)) { out.push(['12:00']); return; } if (/^(?:midnight|mitternacht|minuit)$/.test(x)) { out.push(['00:00']); return; }
    if (h > 12 || h === 0 || (t && t[1].length === 2 && t[1][0] === '0' && t[2])) { out.push([pad(h, m)]); return; }
    const early = near.some((y) => EARLY.test(y)) || (!near.some((y) => LATE.test(y)) && part === 'morning'), late = near.some((y) => LATE.test(y)) || (!near.some((y) => EARLY.test(y)) && /^(?:afternoon|evening|night)$/.test(part)), night = near.some((y) => y !== 'pm' && partOf(y) === 'night') || part === 'night';
    const meal = byMeal(near.join(' '), h); if (meal !== undefined) {
      // "In the evening at 6 before breakfast": the two contradict each other, and nobody can tell which is meant.
      const clash = (early && !late && meal >= 12) || (late && !early && meal < 12 && !near.some((y) => partOf(y) === 'afternoon')); out.push(clash && near.some((y) => partOf(y)) ? [pad(h % 12, m), pad(h % 12 + 12, m)] : [pad(meal, m)]); return;
    }
    if (late && h >= 10 && h < 12 && (near.some((y) => partOf(y) === 'afternoon') || part === 'afternoon')) { out.push([pad(h, m)]); return; }   // "11 baje dopahar" is before noon
    if (early === late) out.push([pad(h % 12, m), pad(h % 12 + 12, m)].sort()); else out.push([pad(early ? h % 12 : night && (h === 12 || h < 5) ? h % 12 : h % 12 + 12, m)]);
  });
  return out;
}
/** Does the hour stand as one, with a word that says so? Without it "nu" (now) is nine to somebody and "two more" is two o'clock, and an hour that nobody said would ring. */
export const hourMarked = (said: string): boolean => { const s = norm(said.replace(/\p{Nd}/gu, (d) => String(digit(d)))), n = (x: string) => /^\d{1,2}(?::\d\d)?$/.test(x) || HOURS().has(x), w = s.match(/\d{1,2}[:.]\d\d|\d+|[\p{L}\p{M}]+/gu) ?? [];
  return /\d\s?[ap]\.?m\b|\d\s?(?:時|点|點|시)|\d{1,2}:\d\d/u.test(s) || w.some((x, i) => n(x) && !isAmount(w, i, isNumber) && (/^(?:at|by|around|um|gegen|alle|las|as|kl|klo|saat|jam|pukul|saa|alas)$/.test(w[i - 1] ?? '') || /^(?:baje|bje|baj|oclock|uhr|heures?|horas?|gante\w*|gantala\w*|gantege|manikku|mani|vage|vaje|vajta|vajata|hours?)$/.test(w[i + 1] ?? ''))); };
/** "In an hour", "20 minute mein": the hour is worked out from what was said, so it was said. */
export function soonSaid(at: string, said: string, now: string): boolean {
  const s = norm(said), m = /\b(\d+|an?|one|ek|half an|una?|une|eine[r]?|um|uma) (hours?|hrs?|ghant[ae]|minutes?|mins?|minuten?|stunden?|heures?|horas?|ore|ora|minut[oi]s?|gante|gantala?|mani neram|nimisham\w*|nimidam\w*)\b/.exec(s); if (!m) return false;
  const n = m[1] === 'half an' ? 0.5 : /^\d/.test(m[1]) ? +m[1] : 1, far = (/^(?:min|nim)/.test(m[2]) ? n : n * 60), mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5); return Math.abs((mins(now) + far) % 1440 - mins(at)) <= 5;
}
/** The figure of a digit in any script: they stand ten in a row. */
const digit = (d: string): number => { let c = d.codePointAt(0)!, n = 0; while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - 1)) && (c > 57 || c > 48)) { c--; n++; } return d.codePointAt(0)! < 58 ? +d : n; };

/** Words that name something: what is left when verbs, hours, "it" and small words are gone. */
const content = (said: string): string[] => tokens(said).filter((w) => !VERB.test(w) && !IT.test(w) && !SMALL.test(w) && !HOURS().has(w));
/** Is the sentence about "it"? It takes, leaves out or moves something, and that something is "it", or nothing at all is named: "skipped it", "chhod do", "move to nine". */
export function aboutIt(said: string): boolean {
  if (saysMedicine(said)) return true; const w = tokens(said), at = w.map((x) => VERB.test(x) && !HELPS.test(x)); if (!at.some(Boolean)) return false; if (!content(said).length) return true;
  // "Skipped it because of the gym": the verb has its object, and what follows is why.
  return w.some((x, i) => IT.test(x) && ((at[i - 1] && !/^(?:li|la)$/.test(w[i - 1])) || at[i + 1]));
}
/** "The blood pressure tablet", "BP ki goli", "tablet for the knee": the word for medicine with a name beside it. */
export function otherName(said: string): boolean {
  const w = tokens(inEnglish(said)), named = (x: string | undefined) => !!x && !saysMedicine(x) && content(x).length > 0;
  return w.some((x, i) => { if (!saysMedicine(x)) return false; let b = i - 1; while (/^(?:ki|ka|ke|chi|cha|wali|vali|wala)$/.test(w[b] ?? '')) b--; let a = i + 1; const of = /^(?:for|para|pour|fur|per|gegen|contra)$/.test(w[a] ?? ''); while (of && /^(?:for|para|pour|fur|per|gegen|contra|the|my|la|el|le|die|den)$/.test(w[a] ?? '')) a++; return named(w[b]) || (of && named(w[a])); });
}
/** Several records of one medicine are one: by name, or because one record has two names. */
const distinct = (list: Medicine[]): Medicine[] => { const out: Medicine[] = []; for (const m of list) if (!out.some((o) => o.id === m.id || fold(o.name) === fold(m.name))) out.push(m); return out; };

/** `near`: the medicine that was spoken of last, when the reading only says "it". `today`: no other day was said. */
export function which(d: Pick<Deed, 'do' | 'what' | 'gloss' | 'measure' | 'money'>, said: string, all: Medicine[], o: { it: boolean; near?: Medicine; today: boolean }): Which {
  if (!all.length || d.measure || d.money) return undefined; const marks = d.do === 'log' || d.do === 'done', noun = saysMedicine(said), named = namedIn(said, all), meds = all.filter((m) => !m.over);
  const waits = meds.filter((m) => m.waits), due = meds.filter((m) => m.due), asks = (list: Medicine[]): Which => ({ ask: distinct(list.length ? list : waits.length ? waits : meds).slice(0, 5) });
  // Taken, and no name: with one medicine that has an hour today it is that one. With several it is asked, also when only one is due (#69): the other may have been taken early, and a wrong "taken" is worse than a question.
  const sure = (by: Medicine[], open: Medicine[]): Which => { const fit = distinct(by), left = leftOut(said), only = distinct(meds.filter((m) => m.doses?.length)); return fit.length === 1 ? { m: fit[0] } : fit.length ? asks(fit) : left ? ((x) => (x.length === 1 ? { m: x[0] } : asks(x)))(distinct(open)) : only.length === 1 && open.length ? { m: only[0] } : asks(open.length ? [...open, ...only] : []); };
  if (o.it) {
    if (!o.near && !(marks && aboutIt(said))) return undefined;
    if (!aboutIt(said) && !named.length) return 'words';
    if (!marks) return named.length && !named.some((m) => m.id === o.near!.id) ? (distinct(named).length === 1 ? { m: named[0] } : asks(named)) : { m: o.near! };
    return sure(named, due);
  }
  const mine = all.filter((m) => likeness(d.what, m.name, true) !== 'other' && likeness(said, m.name) !== 'other'), loose = meant(d.what, mine, `${d.what} ${said}`), some = loose.length > 0 || unnamed(d.what), beside = !!d.gloss && (meant(d.gloss, all, `${d.gloss} ${said}`).length > 0 || unnamed(d.gloss)); if (!some && !beside) return undefined;
  const m0 = distinct(loose.length ? loose : beside ? meant(d.gloss!, all, `${d.gloss} ${said}`) : []), one = m0.length === 1 ? m0[0] : undefined;
  if (one && named.some((m) => m.id === one.id || fold(m.name) === fold(one.name))) return { m: one };
  // A name with a slip in it may be another one's, so it is asked about and marks nothing.
  const close = named.length ? [] : distinct(loose.filter((m) => likeness(said, m.name) === 'near')); if (close.length) return asks(close);
  if (!named.length && !noun) return !some || !marks ? undefined : one && (tookIt(said) || leftOut(said)) && tokens(said).some((w) => norm(one.name).split(' ').some((n) => fold(n) === fold(w))) ? asks([one]) : 'words';
  // "Took the blood pressure tablet", and there is none on record: it has a name of its own, so none of ours is meant and nothing is in doubt. It is written down as it was said.
  if (!one && !named.length && otherName(said)) return undefined;
  if (marks && o.today && !one && !named.length) return sure([], due.length ? due : waits);
  const fit = distinct(named.length ? named : marks ? (o.today ? (due.length ? due : waits) : meds) : o.today && waits.length ? waits : meds);
  return fit.length === 1 && (!one || fold(one.name) === fold(fit[0].name) || one.id === fit[0].id) ? { m: fit[0] } : asks(fit);
}
/** A repair of what was said last: "no, at nine", "no, Eltroxin". It changes a medicine only when it starts as a repair and names nothing else. */
export function repairs(said: string, what: string, all: Medicine[], strange: (w: string) => boolean): boolean {
  if (saysMedicine(said) || namedIn(said, all).length) return true; const rest = content(said), mine = tokens(what); return REPAIR.test(norm(said)) && rest.every((w) => mine.includes(w)) && (!rest.length || strange(rest.join(' ')));
}
