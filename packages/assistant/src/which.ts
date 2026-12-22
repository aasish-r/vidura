// Which medicine a sentence changes, if any. One rule: in doubt nothing about a medicine changes, and Vidura asks.
// A dose ticked by mistake hides a missed one, and that is worse than a question too many. So a reading never decides here: the person's own words do.
import { fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { DIGITS } from './digits.ts';
import type { Medicine } from './hands.ts';
import { later } from './later.ts';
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
const HOURS = later(() => {
  const all = new Map<string, number>(); for (const row of Object.values(DIGITS)) row.split('|').slice(0, 10).forEach((ws, n) => { for (const w of ws.trim().split(/\s+/)) { const k = norm(w); if (k && !all.has(k)) all.set(k, n); } });
  for (const [n, ws] of [[2, 'do'], [10, 'ten das dus diez dez dix zehn dieci padi pathu hattu'], [11, 'eleven gyarah gyara once onze elf undici padakondu pathinonnu'], [12, 'twelve barah bara baarah doce doze douze zwolf dodici noon midnight midday dopahar mediodia mezzogiorno mittag mitternacht minuit midi']] as const) for (const w of ws.split(' ')) all.set(w, n); return all;
});

const tokens = (said: string): string[] => norm(said).replace(/'/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** Was this hour said? An hour that only a reader wrote is never given to a dose. */
export function hourSaid(at: string, said: string): boolean {
  const [h, m] = at.split(':').map(Number), fits = new Set([h, h % 12, h % 12 || 12, ...(m > 30 ? [(h + 1) % 24, (h + 1) % 12 || 12] : [])]);
  return tokens(said.replace(/\p{Nd}/gu, (d) => String(digit(d)))).some((w, i, all) => { const n = /^\d{1,4}/.exec(w)?.[0]; if (saysMedicine(all[i + 1] ?? '') || /^(?:mg|mcg|ml|iu|units?|times?|baar)$/.test(all[i + 1] ?? '')) return false; return n ? fits.has(+n) || (n.length > 2 && fits.has(+n.slice(0, -2))) : HOURS().has(w) && fits.has(HOURS().get(w)!); });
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
function otherName(said: string): boolean {
  const w = tokens(inEnglish(said)), named = (x: string | undefined) => !!x && !saysMedicine(x) && content(x).length > 0;
  return w.some((x, i) => { if (!saysMedicine(x)) return false; let b = i - 1; while (/^(?:ki|ka|ke|chi|cha|wali|vali|wala)$/.test(w[b] ?? '')) b--; let a = i + 1; const of = /^(?:for|para|pour|fur|per|gegen|contra)$/.test(w[a] ?? ''); while (of && /^(?:for|para|pour|fur|per|gegen|contra|the|my|la|el|le|die|den)$/.test(w[a] ?? '')) a++; return named(w[b]) || (of && named(w[a])); });
}
/** Several records of one medicine are one: by name, or because one record has two names. */
const distinct = (list: Medicine[]): Medicine[] => { const out: Medicine[] = []; for (const m of list) if (!out.some((o) => o.id === m.id || fold(o.name) === fold(m.name))) out.push(m); return out; };

/** `near`: the medicine that was spoken of last, when the reading only says "it". `today`: no other day was said. */
export function which(d: Pick<Deed, 'do' | 'what' | 'gloss' | 'measure' | 'money'>, said: string, all: Medicine[], o: { it: boolean; near?: Medicine; today: boolean }): Which {
  if (!all.length || d.measure || d.money) return undefined; const marks = d.do === 'log' || d.do === 'done', noun = saysMedicine(said), named = namedIn(said, all), meds = all.filter((m) => !m.over);
  const waits = meds.filter((m) => m.waits), due = meds.filter((m) => m.due), asks = (list: Medicine[]): Which => ({ ask: distinct(list.length ? list : waits.length ? waits : meds).slice(0, 5) });
  if (o.it) {
    if (!o.near && !(marks && aboutIt(said))) return undefined;
    if (!aboutIt(said) && !named.length) return 'words';
    if (!marks) return named.length && !named.some((m) => m.id === o.near!.id) ? (distinct(named).length === 1 ? { m: named[0] } : asks(named)) : { m: o.near! };
    const fit = distinct(named.length ? named : due); return fit.length === 1 ? { m: fit[0] } : asks(fit);
  }
  const loose = meant(d.what, all, `${d.what} ${said}`), some = loose.length > 0 || unnamed(d.what), beside = !!d.gloss && (meant(d.gloss, all, `${d.gloss} ${said}`).length > 0 || unnamed(d.gloss)); if (!some && !beside) return undefined;
  const m0 = distinct(loose.length ? loose : beside ? meant(d.gloss!, all, `${d.gloss} ${said}`) : []), one = m0.length === 1 ? m0[0] : undefined;
  if (one && named.some((m) => m.id === one.id || fold(m.name) === fold(one.name))) return { m: one };
  if (!named.length && !noun) return !some || !marks ? undefined : one && (tookIt(said) || leftOut(said)) && tokens(said).some((w) => norm(one.name).split(' ').some((n) => fold(n) === fold(w))) ? asks([one]) : 'words';
  // "Took the blood pressure tablet", and there is none on record: it has a name of its own, so none of ours is meant and nothing is in doubt. It is written down as it was said.
  if (!one && !named.length && otherName(said)) return undefined;
  const fit = distinct(named.length ? named : marks ? (o.today ? (due.length ? due : waits) : meds) : o.today && waits.length ? waits : meds);
  return fit.length === 1 && (!one || fold(one.name) === fold(fit[0].name) || one.id === fit[0].id) ? { m: fit[0] } : asks(fit);
}
/** A repair of what was said last: "no, at nine", "no, Eltroxin". It changes a medicine only when it starts as a repair and names nothing else. */
export function repairs(said: string, what: string, all: Medicine[], strange: (w: string) => boolean): boolean {
  if (saysMedicine(said) || namedIn(said, all).length) return true; const rest = content(said), mine = tokens(what); return REPAIR.test(norm(said)) && rest.every((w) => mine.includes(w)) && (!rest.length || strange(rest.join(' ')));
}
