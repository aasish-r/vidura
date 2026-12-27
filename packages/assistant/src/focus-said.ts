// "Focus on the Meridian deck till 11:30", "Stopped at 6", "Worked 3 hours on the website yesterday" (#191, #144): read by the phone alone, and nobody else is asked. English only for now.
// Only a whole sentence counts. "Focus" may name anything, because somebody asks for it. "Started on", "worked on" and "spent" say so of many things, a medicine too, so there it has to be a task or a project that is on record.
// What is over is looked for behind this minute and what is still to come before it: whoever says "stopped at 6" at seven in the evening means the six that was.
import { addDays, type Day, fold, type Wall } from '@vidura/core';
import type { Answer, OnNow, FocusAct, Hands, Me, Named } from './hands.ts';
import { inSentence } from './phrase.ts';
import { namesOne, saysMedicine } from './medicine.ts';

const MINUTE = 60_000, ms = (w: Wall): number => Date.parse(`${w}:00Z`), wallOf = (n: number): Wall => new Date(n).toISOString().slice(0, 16) as Wall, plus = (w: Wall, m: number): Wall => wallOf(ms(w) + m * MINUTE);
/** The longest stretch anybody is taken at their word for. */
const MOST = 16 * 60;
const NUM = '\\d{1,3}(?:[.,]\\d{1,2})?', WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty-five': 45, fifty: 50, sixty: 60, ninety: 90 };
const N = `(?:${NUM}|${Object.keys(WORDS).sort((a, b) => b.length - a.length).join('|')})`, LONG = `(?:half an hour|${N}(?: and a half)? ?(?:hours?|hrs?|h)(?: (?:and )?${N} ?(?:minutes?|mins?|m))?|an hour and a half|${N} ?(?:minutes?|mins?|min|m))`;
const AT = '(?:noon|midday|midnight|\\d{1,2}(?:[:.]\\d{2})?(?: ?[ap]\\.?m\\.?)?)', END = '(?: please| now)?[.! ]*$';
const num = (s: string): number => WORDS[s] ?? Number(s.replace(',', '.'));
export function minutesIn(s: string): number | undefined {
  const t = s.toLowerCase().trim(); if (t === 'half an hour') return 30; if (t === 'an hour and a half') return 90;
  const g = new RegExp(`^(${N})( and a half)? ?(hours?|hrs?|h|minutes?|mins?|min|m)(?: (?:and )?(${N}) ?(?:minutes?|mins?|m))?$`).exec(t); if (!g) return undefined;
  const hours = g[3].startsWith('h'), n = Math.round((num(g[1]) + (g[2] ? 0.5 : 0)) * (hours ? 60 : 1) + (g[4] ? num(g[4]) : 0)); return n > 0 && n <= MOST ? n : undefined;
}
/** The two hours of a clock that may be meant, in minutes of the day. */
function clocks(s: string): number[] {
  const t = s.toLowerCase().replace(/\./g, (_, i: number, all: string) => (/\d/.test(all[i + 1] ?? '') ? ':' : '')); if (t === 'noon' || t === 'midday') return [720]; if (t === 'midnight') return [0];
  const g = /^(\d{1,2})(?::(\d{2}))? ?([ap]m)?$/.exec(t), h = Number(g?.[1]), m = Number(g?.[2] ?? 0); if (!g || h > 23 || m > 59 || (g[3] && (h > 12 || h < 1))) return [];
  return g[3] ? [(h % 12) * 60 + m + (g[3] === 'pm' ? 720 : 0)] : h > 12 || h === 0 || /^0/.test(g[1]) ? [h * 60 + m] : [(h % 12) * 60 + m, (h % 12) * 60 + m + 720];
}
const around = (s: string, day: Day): number[] => [-1, 0, 1].flatMap((d) => clocks(s).map((c) => ms(`${addDays(day, d)}T00:00` as Wall) + c * MINUTE));
/** The next time that a clock shows this, and the last time it did. */
const next = (s: string, from: Wall): Wall | undefined => { const x = around(s, from.slice(0, 10)).filter((n) => n > ms(from) && n - ms(from) <= MOST * MINUTE).sort((a, b) => a - b)[0]; return x === undefined ? undefined : wallOf(x); };
const last = (s: string, to: Wall): Wall | undefined => { const x = around(s, to.slice(0, 10)).filter((n) => n <= ms(to)).sort((a, b) => b - a)[0]; return x === undefined ? undefined : wallOf(x); };

const bare = (s: string): string => fold(s.trim().replace(/^(?:the|my|our|a|an|some) /i, '').replace(/[.!]+$/, '')).trim();
/** Which task or project is it? The whole name first, and else all that hold every word of it. */
export function named(what: string, all: Named[]): Named[] {
  const w = bare(what); if (!w) return []; const same = all.filter((t) => bare(t.name) === w); if (same.length) return same;
  const words = w.split(/\s+/); return all.filter((t) => { const has = new Set(bare(t.name).split(/\s+/)); return words.every((x) => has.has(x)); });
}
/** Tasks, goals and projects, and never a medicine, whatever it is called. */
export const ofWork = (me: Me): Named[] => { const pills = new Set(me.medicines?.map((m) => m.id)), seen = new Set<string>(); return [...me.plans ?? [], ...me.open].filter((t) => !pills.has(t.id) && !t.theirs && !saysMedicine(t.name) && !namesOne(t.name) && !seen.has(t.id) && !!seen.add(t.id)); };

const re = (s: string): RegExp => new RegExp(`^(?:ok(?:ay)?,? )?${s}${END}`, 'iu'), X = '(?<what>[\\p{L}\\p{N}][^,;:?!\\n]{0,60}?)', TILL = `(?: (?:till|until|til|to) (?<till>${AT})| for (?<for>${LONG}))?`;
const FOCUS = [re(`(?:(?:please |let me |let['’]?s |i want to |i['’]?m going to |i['’]?ll )?(?:start (?:a |my )?)?focus(?:ing|sed)?(?: time| session)?|(?:start )?deep work)(?: on ${X})?${TILL}`), re(`(?:i['’]?m |i am )?focus(?:ing|sed)(?: on ${X})?${TILL}`), re(`(?:start )?(?<for2>${LONG}) (?:of )?(?:focus|deep work)(?: on ${X})?`)];
const BEGUN = [re(`(?:i )?(?:have |['’]ve )?(?:just )?(?:started|begun|began)(?: work(?:ing)?)?(?: on)? ${X}(?: at (?<at>${AT}))?${TILL}`), re(`(?:i['’]?m |i am )?(?:starting|beginning|working)(?: work)?(?: on)? ${X}${TILL}`)];
const OVER = re(`(?:i )?(?:have |['’]ve |['’]?m |am )?(?:just )?(?:stopped|stop|stopping|done|finished)(?: (?:the )?(?:focus(?:ing)?|clock|working|work))?(?: (?:at|around) (?<at>${AT})| (?<ago>${LONG}) ago)?`), OVER_X = re(`(?:i )?(?:have |['’]ve )?(?:just )?(?:(?:stopped|stop)(?: work(?:ing)?)?(?: on)?|(?:['’]m |i am )?done with) ${X}(?: at (?<at>${AT})| (?<ago>${LONG}) ago)?`);
const MORE = re(`(?:(?<n>${LONG}) more|(?<u>${N}) more (?<w>minutes?|mins?|hours?)|(?:another|give me) (?<m>${LONG})(?: more)?)`), WHEN = '(?: (?<day>today|yesterday|(?:on |last )?(?:mon|tues|wednes|thurs|fri|satur|sun)day))?';
const SPENT = [re(`(?:i )?(?:have |['’]ve )?(?:worked|focus(?:s)?ed)(?: for)? (?<n>${LONG}) on ${X}${WHEN}`), re(`(?:i )?(?:have |['’]ve )?(?:worked|focus(?:s)?ed) on ${X} for (?<n>${LONG})${WHEN}`), re(`(?:i )?(?:have |['’]ve )?spent (?<n>${LONG}) (?:working )?on ${X}${WHEN}`), re(`(?:i )?(?:have |['’]ve )?(?:worked|focus(?:s)?ed) on ${X} from (?<a>${AT}) (?:to|till|until) (?<b>${AT})${WHEN}`)];
const RUNS = /^(?:is (?:a|the|my|any) (?:clock|focus|timer) (?:still )?(?:running|on)|am i (?:still )?focus(?:ing|ed|sed)|what am i (?:working on|focus(?:s)?ing on|on)(?: right)?(?: now)?|how long have i been (?:on (?:this|it)|focus(?:s)?ing|working on (?:this|it)))[? .]*$/i;
/** How long it has been so far, of all that is on record. A stretch of days is another question, and goes its usual way. */
const ASKED = new RegExp(`^how (?:long|much time|many hours) (?:have i|did i|i have|i['’]ve) (?:spen[dt]|work(?:ed)?|focus(?:s?ed)?|put in)(?: (?:working )?(?:on|into)) ${X}(?: so far| in all| altogether| in total)?[? .]*$`, 'iu');
/** "No, 2 hours", right after hours were told or a clock was ended. */
const RATHER = re(`(?:no|nope|sorry|actually)[,. ]+(?:it was |that was |i mean(?:t)? |make (?:it|that) )?(?:only |just )?(?<n>${LONG})(?: not .+)?`);
/** What begins later, or is a way of life, is no clock that starts now. */
const LATER = /(?<!\p{L})(?:today|tomorrow|tonight|yesterday|later|next|this|every|each|daily|weekly|always|more|less|week|month|year|morning|afternoon|evening|night|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|when|if|after|before|because|instead|not|at|from|till|until|for|and then)(?!\p{L})/iu;
const LIFE = /^(?:my |the )?(?:health|life|self|myself|family|sleep|breath(?:ing)?|positives?|good(?: things)?|future|present|me|you|what matters|it|this|that|them|things?|something|stuff)$/i;
const DAYS = ['sun', 'mon', 'tues', 'wednes', 'thurs', 'fri', 'satur'];

/** The first look, cheap enough for every sentence. */
export type Heard = { asked: Named[] } | { act: FocusAct } | { which: Named[]; acts: FocusAct[] } | { runs: true };
export function focusSaid(text: string, me: Me): Heard | undefined {
  const s = text.trim().replace(/\s+/g, ' '), run = me.focus; if (s.length > 120) return undefined; if (RUNS.test(s)) return { runs: true }; const how = ASKED.exec(s)?.groups; if (how) { const hits = LATER.test(how.what) ? [] : named(how.what, ofWork(me)); return hits.length && hits.length <= 4 ? { asked: hits } : undefined; }
  const no = me.told && RATHER.exec(s)?.groups, right = no && minutesIn(no.n); if (right) return { act: { do: 'rather', id: me.told!.id, minutes: right } };
  if (/[?？\n]/.test(s) || saysMedicine(s) || namesOne(s)) return undefined;
  const all = ofWork(me), one = (what: string, make: (n: { name: string; art?: 'the' | 'your'; thing?: string }) => FocusAct, any: boolean): Heard | undefined => {
    const w = what.trim(), hits = named(w, all); if (me.medicines?.some((m) => bare(m.name) === bare(w))) return undefined;
    if (hits.length === 1) return { act: make({ name: clean(w), ...artOf(w), thing: hits[0].id }) }; if (hits.length > 1) return hits.length <= 4 ? { which: hits, acts: hits.map((h) => make({ name: h.name, thing: h.id })) } : undefined;
    return any && !LATER.test(w) && !LIFE.test(w) ? { act: make({ name: clean(w), ...artOf(w) }) } : undefined;
  };
  const till = (g: Record<string, string | undefined>, from: Wall): { until?: Wall } | undefined => { const l = g.for ?? g.for2; if (l) { const n = minutesIn(l); return n ? { until: plus(from, n) } : undefined; } if (g.till) { const u = next(g.till, from); return u ? { until: u } : undefined; } return {}; };
  // While one runs: its end, or more of it. A medicine that has just rung is meant by "Done" as well as a clock is, so then it is not taken for the clock.
  if (run) {
    const more = MORE.exec(s)?.groups, n = more && minutesIn(more.u ? `${more.u} ${more.w}` : more.n ?? more.m ?? ''); if (n && run.until && !me.reminds?.length) return { act: { do: 'until', id: run.id, until: plus(run.until > me.now ? run.until : me.now, n) } };
    const end = (g: Record<string, string | undefined>): Wall | undefined => { if (g.ago) { const m = minutesIn(g.ago); return m ? plus(me.now, -m) : undefined; } return g.at ? last(g.at, me.now) : me.now; };
    const o = OVER.exec(s)?.groups; if (o && !me.medicines?.some((m) => m.waits && m.due)) { const at = end(o); return at && at > run.from ? { act: { do: 'end', id: run.id, at } } : undefined; }
    const x = OVER_X.exec(s)?.groups; if (x?.what && (bare(x.what) === bare(run.name) || named(x.what, [run]).length)) { const at = end(x); return at && at > run.from ? { act: { do: 'end', id: run.id, at } } : undefined; }
  }
  for (const r of FOCUS) { const g = r.exec(s)?.groups; if (!g) continue; const t = till(g, me.now); if (!t) return undefined; const u = t.until;
    if (!g.what) return u && run?.until ? { act: { do: 'until', id: run.id, until: u } } : u || /^(?:start|deep|focus(?:ing)?[.! ]*$)/i.test(s) ? { act: { do: 'begin', name: '', from: me.now, ...t } } : undefined;
    return one(g.what, (n) => ({ do: 'begin', ...n, from: me.now, ...t }), true); }
  for (const r of SPENT) { const g = r.exec(s)?.groups; if (!g) continue; const day = dayIn(g.day, me.today); if (g.n) { const n = minutesIn(g.n); return n ? one(g.what!, (x) => ({ do: 'spent', ...x, day, minutes: n }), false) : undefined; }
    // From two to five: the last time it was five, and the two before that.
    const to = last(g.b!, day === me.today ? me.now : `${addDays(day, 1)}T00:00` as Wall), from = to && last(g.a!, to), n = from && to ? (ms(to) - ms(from)) / MINUTE : 0; return n > 0 && n <= 720 ? one(g.what!, (x) => ({ do: 'spent', ...x, day: from!.slice(0, 10), from: from!, minutes: n }), false) : undefined; }
  for (const r of BEGUN) { const g = r.exec(s)?.groups; if (!g) continue; const from = g.at ? last(g.at, me.now) : me.now, t = from && till(g, from); if (!from || !t || ms(me.now) - ms(from) > MOST * MINUTE || (t.until && t.until <= me.now)) return undefined; return one(g.what!, (n) => ({ do: 'begin', ...n, from, ...t }), false); }
  return undefined;
}
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1), clean = (w: string): string => w.replace(/^(?:the|my|our) /i, '');
/** How a sentence of ours says it: "the deck", "your thesis", "writing". */
const artOf = (w: string): { art?: 'the' | 'your' } => { const a = /^(the|my|our) /i.exec(w)?.[1].toLowerCase(); return a ? { art: a === 'the' ? 'the' : 'your' } : {}; };
const dayIn = (s: string | undefined, today: Day): Day => { const w = s?.toLowerCase().replace(/^(?:on|last) /, ''); if (!w || w === 'today') return today; if (w === 'yesterday') return addDays(today, -1); const at = DAYS.findIndex((d) => w === `${d}day`), now = new Date(`${today}T00:00Z`).getUTCDay(); return addDays(today, -(((now - at + 6) % 7) + 1)); };

/** Their name for it in the middle of a sentence. */
export const inside = (x: { name: string; art?: 'the' | 'your' }): string => (!x.name ? '' : x.art ? `${x.art} ${x.name}` : inSentence(x.name));
/** What is said when something was done. The names are theirs, and nothing is praised. */
export function focusLine(x: FocusAct, was: OnNow | undefined, f: Hands['f'], of?: { minutes?: number; before?: { name: string; art?: 'the' | 'your'; minutes: number } }): string {
  const on = (y: { name: string; art?: 'the' | 'your' } | undefined) => (y?.name ? `You are on ${inside(y)}` : 'You are in focus');
  if (x.do === 'begin') return `${on(x)} ${x.until ? `until ${f.clock(x.until)}` : `since ${f.clock(x.from)}`}.${of?.before ? ` ${of.before.name ? cap(inside(of.before)) : 'The focus before'} ended there, after ${f.minutes(of.before.minutes)}.` : ''}`;
  if (x.do === 'until') return `${on(was)} until ${f.clock(x.until)}.`;
  if (x.do === 'rather') return of?.before ? `${f.minutes(x.minutes)}${of.before.name ? ` on ${inside(of.before)}` : ''}, instead of ${f.minutes(of.before.minutes)}.` : `${f.minutes(x.minutes)}.`;
  if (x.do === 'spent') return `${f.minutes(x.minutes)} on ${inside(x)}, ${x.from ? `from ${f.clock(x.from)}` : f.day(x.day)}.`;
  return `${f.minutes(of?.minutes ?? 0)}${was?.name ? ` on ${inside(was)}` : ' of focus'}, ${f.clock(was!.from)} to ${f.clock(x.at)}.`;
}
/** The whole of it: what was heard is done, asked about, or told. Undefined: this sentence is about something else. */
export async function focusTurn(text: string, h: Hands, nothing: Omit<Answer, 'line'>): Promise<Answer | undefined> {
  const x = focusSaid(text, h.me), run = h.me.focus; if (!x || !h.focus) return undefined;
  if ('runs' in x) return { ...nothing, state: 'done', line: run ? focusLine({ do: 'begin', name: run.name, ...(run.art ? { art: run.art } : {}), from: run.from, ...(run.until ? { until: run.until } : {}) }, undefined, h.f) : 'No focus is running.' };
  if ('asked' in x) {
    const all = x.asked.map((t) => ({ t, n: h.spentOn?.(t.id) ?? { minutes: 0, times: 0 } })), some = all.filter((y) => y.n.minutes > 0);
    const line = some.length ? `${some.map(({ t, n }) => `${cap(inside({ name: t.name }))}: ${h.f.minutes(n.minutes)}${n.times > 1 ? `, in ${n.times} stretches` : ''}.`).join(' ')} I count only what you told me.` : `Nothing yet for ${x.asked.map((t) => inside({ name: t.name })).join(' or ')}. I count only what you tell me.`; return { ...nothing, state: 'done', line, show: x.asked.map((t) => t.id) };
  }
  if ('which' in x) return { ...nothing, state: 'asking', question: { text: 'Which one do you mean?', options: x.which.map((t, i) => ({ key: `f${i + 1}`, label: t.name, focus: x.acts[i] })) } };
  return done(x.act, h, nothing);
}
export async function done(x: FocusAct, h: Hands, nothing: Omit<Answer, 'line'>): Promise<Answer> {
  const got = await h.focus!(x); return { ...nothing, state: 'done', ...(got ? { change: got.change, line: focusLine(x, h.me.focus, h.f, got) } : { line: 'That focus is over already.' }) };
}
