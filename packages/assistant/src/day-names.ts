// The days, the months and "tomorrow" by their names, in the languages whose days are read. A file of its own, because every opening needs these names and only a medicine that is set needs the rest (days-said.ts).
// No native speaker has read this list.
import { bare } from './daywords.ts';
import { later } from './later.ts';

export const LANGS = 'en hi es pt fr de it te ta kn ml mr bn gu pa or ur nl sv da fi pl cs hu ro ru uk el tr ar fa he id vi fil sw ja zh ko th ka hy km lo my si am mn kk uz az bg sr hr sk sl et lv lt sq mk ca eu gl is ne as sd ps ku'.split(' ');

/** The days by their names, from the platform itself, with the ways people shorten, double and spell them. `many`: a form that means each of them. */
const dayNames = later((): Map<string, number> => {
  const out = new Map<string, number>(), add = (w: string, i: number) => { const b = bare(w); if (b.length > 2 && !out.has(b)) out.set(b, i); };
  for (const code of 'en hi mr te ta kn ml bn gu pa or ur es pt fr de it nl sv da fi pl cs hu ro ru uk el tr'.split(' ')) for (let i = 0; i < 7; i++) { const w = new Intl.DateTimeFormat(code, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i)).split(/[\s-]/)[0]; if (w.length > 3) add(w, i); }
  ['sun ravivar raviwar itvaar itwar itvar aaditvar adivaram domingo domenica', 'mon somvar somwar somavaram lunedi segunda', 'tue tues mangalvar mangalwar mangal mangalavaram martedi terca', 'wed weds budhvar budhwar budh budhavaram mercoledi quarta', 'thu thur thurs guruvar guruwar veervar brihaspativar guruvaram giovedi quinta', 'fri shukravar shukrawar shukra sukravaram venerdi sexta', 'sat shanivar shaniwar shanivaram sabado sabato'].forEach((all, i) => { for (const w of all.split(' ')) add(w, i); });
  return out;
});
const MANY: [RegExp, string][] = [[/^(.+(?:day|di|dag|tag))s$/, '$1'], [/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday|domingo|sabado|segunda|terca|quarta|quinta|sexta|dimanche|sabato)s$/, '$1'], [/^(.+dag)en$/, '$1'], [/^(sun|mon|tue|wed|thu|fri|sat)s$/, '$1']];
/** "सात" is seven, and "sat" only once it is in Latin letters: the short English names count only where they were written so. */
export const dayOf = (w: string): { i: number; many: boolean } | undefined => { const all = dayNames(), b = bare(w); if (b.length < 5 && SHORT.test(b) && !/^[\p{Script=Latin}\p{M}]+$/u.test(w)) return undefined; const i = all.get(b); if (i !== undefined) return { i, many: false }; for (const [re, as] of MANY) { const one = b.replace(re, as), n = one === b ? undefined : all.get(one); if (n !== undefined) return { i: n, many: true }; } return undefined; };

const SHORT = /^(?:sun|mon|tues?|weds?|thurs?|thu|thur|fri|sat|sats|suns|mons)$/;
/** "Tomorrow", in one word that means nothing else. "Kal" is also yesterday, and "morgen" and "mañana" are also the morning. */
export const TOMORROW = later((): Set<string> => { const out = new Set(['tmrw', 'repu', 'naale', 'nale', 'naalai', 'naalaikku', 'udya']); for (const code of LANGS) { const w = bare(new Intl.RelativeTimeFormat(code, { numeric: 'auto' }).format(1, 'day')); if (w.length > 3 && /^[\p{L}\p{M}]+$/u.test(w) && !/^(?:kal|morgen|manana|main[ae]|huomenna morgen)$/.test(w)) out.add(w); } return out; });
/** The months by their names, in the languages whose dates are read. */
export const MONTHS = later((): Map<string, number> => { const out = new Map<string, number>(); for (const code of ['en', 'hi', 'es', 'pt', 'fr', 'de', 'it', 'te', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu']) for (const month of ['long', 'short'] as const) for (let i = 0; i < 12; i++) { const w = bare(new Intl.DateTimeFormat(code, { month, timeZone: 'UTC' }).format(Date.UTC(2026, i, 15))).replace(/[^\p{L}]/gu, ''); if (w.length > 2 && !out.has(w)) out.set(w, i + 1); } out.set('sept', 9); return out; });
export const monthOf = (w: string): number | undefined => { const b = bare(w); return b.length > 2 ? MONTHS().get(b) : undefined; };
export const isTomorrow = (w: string): boolean => TOMORROW().has(bare(w));
