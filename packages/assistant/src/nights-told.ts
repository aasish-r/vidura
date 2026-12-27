// "Last night I was up four times, no blood", said by somebody who counts the nights they are up (#180). A model names such a night in words of its own: then it stood on a line beside the counter, or four times were four nights, and the number was wrong without a word.
// So the words are read again here, whoever read them first. A night is one night, however often somebody woke in it. What is not sure is not counted, and the answer says so. Nothing is sent, and nothing here says what a number means.
// The file is fetched only for somebody who counts nights, days, mornings or evenings (`UNITS` in turn.ts).
import { addDays, type Day } from '@vidura/core';
import { act, type Act, type Deed, type Reading } from './acts.ts';
import { cap, plainVoice, whenText } from './confirm.ts';
import { resolveDay } from './days.ts';
import type { Answer, Hands, Named } from './hands.ts';
import type { Voice } from './lines.ts';
import { commit, nothing } from './turn.ts';

type Unit = 'night' | 'day' | 'morning' | 'evening';
interface Counter { it: Named; unit: Unit; /** What is done on them, as whole words: "be up", "wake up", "drink". */ core: string[] }
/** One night of a counter. No day: it was not said. */
export interface Told { it: Named; day?: Day }
export interface Heard { told: Told[]; /** Parts of the sentence that are about something else. */ other: string[]; /** Perhaps told, and nobody can say. */ unsure: Named[]; /** A night was told with more around it, "with the baby": a model may make something of that. */ more: boolean }

const LEMMA: Record<string, string> = { am: 'be', was: 'be', were: 'be', been: 'be', is: 'be', woke: 'wake', woken: 'wake', got: 'get', drank: 'drink', ran: 'run', ate: 'eat', smoked: 'smoke', cried: 'cry', slept: 'sleep', swam: 'swim', went: 'go', walked: 'walk', trained: 'train', skipped: 'skip', fell: 'fall', worked: 'work', nights: 'night', mornings: 'morning', evenings: 'evening', days: 'day' };
const LIGHT = new Set(['also', 'again', 'still', 'just', 'already', 'have', 'had', 've', 'really', 'only']), NO = /^(?:not|no|never|without|none|\p{L}+nt)$/u, MAYBE = /(?<!\p{L})(?:will|['’]ll|going to|gonna|if|might|may|hope|hopefully|would|should|could|can|tomorrow|remind|unless|wish|think|maybe|perhaps|almost|nearly)(?!\p{L})|["“”]/iu;
const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], WEEKDAY = /^(?:mon|tues|wednes|thurs|fri|satur|sun)day$/;
const FILL = new Set(['in', 'at', 'during', 'the', 'all', 'last', 'yesterday', 'today', 'this', 'on', 'time', 'times', 'twice', 'once', 'again', 'from', 'to', 'till', 'until', 'so', 'very', 'a', 'an', 'lot', 'few', 'several', 'of', 'am', 'pm', 'night', 'morning', 'evening', 'day', 'late', 'long', 'most', 'half', 'about', 'around']);
/** After "I was up" these go on about the night. "Up on the roof" and "up for it" are something else. */
const GOES_ON = new Set([...FILL, 'with', 'because', 'since', 'feeling']); for (const x of ['on', 'to', 'of', 'a', 'an', 'the']) GOES_ON.delete(x);
const wordsOf = (s: string): string[] => s.toLowerCase().replace(/[’]/g, "'").replace(/\bi'm\b/g, 'i am').replace(/\bi've\b/g, 'i have').replace(/'/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), base = (w: string): string => LEMMA[w] ?? w, hour = (w: string | undefined): number | undefined => { const n = w === undefined ? -1 : /^\d{1,2}$/.test(w) ? +w : NUMBER.indexOf(w); return n >= 0 && n <= 24 ? n : undefined; };

/** Those of what is counted that are nights or days on which something is so: "Nights I'm up", and not "Coffees". */
export function counters(all: Named[]): Counter[] {
  return all.flatMap((it) => {
    const m = /^(nights?|days?|mornings?|evenings?)(?: that| when| on which)? (i(?:['’]m)? .+)$/iu.exec(it.name.trim()); if (!m) return [];
    const [, ...core] = wordsOf(m[2]).map(base); return core.length && core.length <= 4 && !core.some((w) => NO.test(w)) ? [{ it, unit: base(m[1].toLowerCase()) as Unit, core }] : [];
  });
}
/** Where `core` stands in the words, said by the person about themselves. -1: nowhere. */
function standsAt(w: string[], core: string[]): number {
  for (let i = 0; i + core.length <= w.length; i++) if (core.every((x, k) => w[i + k] === x) && w[i - 1] === 'i') return i + core.length;
  // "Up again last night": the rest of it goes without saying.
  const bare = core[0] === 'be' ? core.slice(1) : core; return bare.length && bare.every((x, k) => w[k] === x) ? bare.length : -1;
}
/** An hour in which people sleep: "at 3", "ten to four". Nobody can say it of "at 7". */
function byNight(w: string[]): boolean {
  if (w.includes('pm') && !w.includes('am') && !w.some((x) => (hour(x) ?? 0) >= 9)) return false;
  const two = w.findIndex((x, i) => hour(x) !== undefined && ['to', 'till', 'until'].includes(w[i + 1]) && hour(w[i + 2]) !== undefined); if (two >= 0) { const a = hour(w[two])!, b = hour(w[two + 2])!; return (a >= 9 && a !== 24 ? a <= 12 || a >= 21 : a <= 5) && b <= 6; }
  const at = w.indexOf('at'), h = at < 0 ? undefined : hour(w[at + 1]); return h !== undefined && !['time', 'times'].includes(w[at + 2]) && h <= 5;
}
const RANGE = /^(?:from )?(?:\d{1,2}|\p{L}+) (?:to|till|until) (?:\d{1,2}|\p{L}+)(?: am)?$/iu;

export function heard(text: string, all: Counter[], today: Day): Heard | undefined {
  if (!all.length || /[?？]/.test(text) || text.length > 300) return undefined;
  const parts = text.split(/[.,;!\n]+|\s+(?:and|but|then)\s+/iu).map((x) => x.trim()).filter(Boolean), out: Heard = { told: [], other: [], unsure: [], more: false }; let last: Told[] = [], day: Day | undefined, night = false;
  for (let i = 0; i < parts.length; i++) {
    const raw = wordsOf(parts[i]), here = raw.find((w) => WEEKDAY.test(w));
    if (here) { day = resolveDay(here.slice(0, 3), today)?.day; while (day && day > today) day = addDays(day, -7); night = false; } else if (raw.includes('yesterday')) { day = addDays(today, -1); night = false; } else if (/\blast night\b/.test(raw.join(' '))) { day = addDays(today, -1); night = true; } else if (raw.includes('today') || raw.includes('tonight')) { day = today; night = raw.includes('tonight'); }
    if (/\b(?:before last|ago|week|month|every|most|usually|often|always)\b/.test(raw.join(' ')) && !/\bmost of\b/.test(raw.join(' '))) return undefined;   // no one night
    // "on Tuesday and Wednesday": two nights.
    if (here && last.length && day && raw.every((x) => WEEKDAY.test(x) || FILL.has(x))) { for (const t of last) if (!out.told.some((x) => x.it.id === t.it.id && x.day === day)) out.told.push({ ...t, day }); continue; }
    if (MAYBE.test(parts[i])) { out.other.push(parts[i]); last = []; continue; }
    const w = raw.map(base).filter((x, k) => !LIGHT.has(x) && !WEEKDAY.test(x) && !(x === 'on' && WEEKDAY.test(raw[k + 1] ?? ''))), no = w.some((x) => NO.test(x)), lead = w.findIndex((x) => !FILL.has(x)), from = lead > 0 ? w.slice(lead) : w;
    const range = parts[i + 1] !== undefined && RANGE.test(parts[i + 1]) && byNight(wordsOf(parts[i + 1])), nightly = night || w.includes('night') || raw.includes('again') || byNight(w) || range, often = raw.some((x, k) => /^(?:twice|once)$/.test(x) || (/^times?$/.test(x) && hour(raw[k - 1]) !== undefined));
    const fits = all.flatMap((c) => {
      const ways = [c.core, ...(c.core.join(' ') === 'be up' && (often || w.includes('night')) ? [['wake', 'up'], ['get', 'up'], ['wake'], ['be', 'awake']] : [])], end = Math.max(...ways.map((x) => standsAt(from, x))); if (end < 0) return [];
      const next = from[end]; if (next !== undefined && hour(next) === undefined && !GOES_ON.has(next)) return []; return [{ c, end }];
    });
    if (no) { if (!fits.length && !w.every((x) => NO.test(x) || FILL.has(x)) && w.length > 3) out.other.push(parts[i]); continue; }   // "no blood", "I was not up": there is nothing to count
    if (!fits.length) { out.other.push(parts[i]); continue; }
    last = []; for (const { c, end } of fits) {
      const sure = c.unit === 'night' ? nightly : c.unit === 'day' || w.includes(c.unit); if (!sure) { if (!w.some((x) => hour(x) !== undefined)) out.unsure.push(c.it); else out.other.push(parts[i]); continue; }
      const on = day && c.unit === 'night' && raw.includes('this') && raw.includes('morning') ? addDays(today, -1) : day; const t: Told = { it: c.it, ...(on ? { day: on } : {}) }; last.push(t); if (!out.told.some((x) => x.it.id === c.it.id && x.day === on)) out.told.push(t);
      if (from.slice(end).some((x) => !FILL.has(x) && hour(x) === undefined)) out.more = true;
    }
    if (range) i++;
  }
  return out.told.length || out.unsure.length ? out : undefined;
}

const UNSURE = (x: string): string => `I have not counted that under “${x}”, because I could not tell whether it belongs there.`, ONCE = (x: string, day: string): string => `${x}: ${day} is counted already.`;
/** Told, and read by a road that knows no counter. */
export const notCounted = (x: Heard): string => [...new Set(x.told.map((t) => t.it.name))].map((n) => `I have not counted the night under “${n}”. Say it once more by itself.`).join(' ');
/** What of it is not on the counter yet, as deeds, and what the answer says of the rest. */
export async function fresh(x: Heard, h: Hands): Promise<{ deeds: Deed[]; aside: (v: Voice) => string }> {
  const deeds: Deed[] = [], had: Told[] = [];
  for (const t of x.told) { const day = t.day ?? addDays(h.me.today, -1), sum = (await h.look({ do: 'ask_records', what: t.it.name, when: { day }, said: t.it.name })).sums.find((y) => y.of?.includes(t.it.id)); if (sum && !/^0\b/.test(sum.value)) had.push({ ...t, day }); else deeds.push({ do: 'log', what: t.it.name, id: t.it.id, when: { day } }); }
  return { deeds, aside: (v) => [...had.map((t) => ONCE(cap(t.it.name), whenText({ day: t.day! }, h, plainVoice(v)))), ...x.unsure.map((it) => UNSURE(it.name))].join(' ') };
}
/** Filed by the device alone: the nights, what else in the sentence is counted ("some blood"), and a word about the rest. */
export async function filed(x: Heard, h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer> {
  const { deeds, aside } = await fresh(x, h), left: string[] = [], on = x.told.find((t) => t.day)?.day; let at = 0;
  const counts = x.other.length ? await import('./count-said.ts').catch(() => undefined) : undefined;
  for (const part of x.other) { const d = counts?.mention(part, h.me.counts!, h.me.today); if (d && !deeds.some((y) => y.id === d.id)) deeds.splice(++at, 0, on && d.when.day === h.me.today && !/today|this /i.test(part) ? { ...d, when: { day: on } } : d); else left.push(part); }
  const more = [aside(v), ...left.map((p) => `I did not understand “${p}”. It stays in your words.`)].filter(Boolean); if (!deeds.length) return { ...nothing(keep), state: 'done', sent, line: more.join(' '), show: x.told.map((t) => t.it.id) };
  const a = await commit(deeds, h, v, keep, sent); return a.question ? a : { ...a, line: [a.line, ...more].filter(Boolean).join(' ') };
}
/** Is this what a reader made of that night? Its words say no more than that somebody was awake. Whatever day it carries: every night has been read from the words themselves. */
const OF_IT = new Set(['night', 'up', 'wake', 'be', 'awake', 'get', 'sleep', 'time', 'times', 'waking', 'in', 'at', 'the', 'during', 'i', 'my', 'of', 'nighttime', 'again']), KINDS = new Set<Act['do']>(['log', 'event', 'done', 'note', 'remember', 'words', 'track']);
const isIt = (a: Act, t: Told): boolean => { const w = wordsOf(a.what).map(base); return KINDS.has(a.do) && !a.who && (w.join(' ') === wordsOf(t.it.name).map(base).join(' ') || (w.length > 0 && w.every((x) => OF_IT.has(x) || hour(x) !== undefined) && w.some((x) => ['night', 'up', 'wake', 'awake', 'waking', 'nighttime'].includes(x)))); };
/** A reading in which each told night stands on its counter, once. */
export async function onto(r: Reading, x: Heard, h: Hands): Promise<{ reading: Reading; aside: (v: Voice) => string }> {
  // "Thursday … some blood" has happened, so it was the last Thursday and not the next.
  const today = h.me.today, back = (a: Act): Act => { const d = a.do === 'log' ? resolveDay(a.day, today)?.day : undefined; return d && d > today ? { ...a, day: addDays(d, -7) } : a; }, told = x.told.map((t) => (t.day ? t : { ...t, ...((d) => (d && d <= today ? { day: d } : {}))(resolveDay(r.acts.find((a) => isIt(a, t))?.day ?? '', today)?.day) })), { deeds, aside } = await fresh({ ...x, told }, h);
  return { reading: { ...r, acts: [...deeds.map((d) => act('log', { what: d.what, day: d.when.day! })), ...r.acts.filter((a) => !told.some((t) => isIt(a, t))).map(back)] }, aside };
}
