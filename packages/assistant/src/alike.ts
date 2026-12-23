// Is this the medicine on record, or another one? Two are the same only when their whole names are: Vitamin C is not Vitamin D, B6 is not B12, Metformin SR is not Metformin, and
// Thyronorm 50 is not Thyronorm 25. Capitals, spaces, "tablet" and a strength that only one of the two names has make no difference. What is close and not the same is asked, never guessed (#57).
import { fold } from '@vidura/core';
import { lettersOf } from './remedy.ts';

/** `same`: this one. `part`: a piece of its name and nothing against it, as "my vitamin" for Vitamin D. `near`: close, and something in it is different. `other`: another medicine. `none`: it is not spoken of. */
export type Likeness = 'same' | 'part' | 'near' | 'other' | 'none';
/** What stands behind a name and makes it another one. */
const KIND = /^(?:sr|xr|er|cr|mr|la|xl|od|ds|dt|md|hct|forte|plus|duo|trio|max|mini|junior|retard|depot|rapid|extra|advance|cold|h|am|ct|lb|mf|af|gm|gp|dsr|nano|active|gold)$/;
const FORM = /^(?:tab|tabs|tablets?|pills?|medicines?|medication|meds|capsules?|caps|syrup|drops?|inhalers?|injections?|puffs?|sachets?|doses?|goli\w*|gooli|dawa\w*|dava\w*|pastillas?|comprimidos?|comprimes?|tabletten?|compress[ae]|medicina|remedio|maathirai|mathirai|marundhu|mandu|matra|tableta|tabletu|the|my|a|an|of|for|ki|ka|ke|de|del|da|do|la|el|le|mera|meri|apni|mi|minha|meine|ma|mon)$/, UNIT = /^(?:mg|mcg|ml|iu|g|units?|ug)$/;
/** The letters of a vitamin as they are said in the scripts of India. */
const LETTER: Record<string, string> = { e: 'a', ei: 'a', ay: 'a', bi: 'b', bii: 'b', si: 'c', ci: 'c', di: 'd', ti: 'd', dii: 'd', i: 'e', ii: 'e', ke: 'k' };
const VITAMIN = /^(?:vit|vitamins?|vitami|vitamina|vitamine|multivitamins?)$/;

export const KIN = 'amma|ammi|mummy|mom|mum|mother|maa|papa|appa|abba|dad|daddy|father|nanna|naanna|dadi|dada|nani|nana|thatha|ammamma|paati|husband|wife|son|daughter|beta|beti|baby|bhai|didi|sister|brother|grandma|grandpa|mama|madre|padre|mae|pai|mere|pere|mutter|vater|oma|opa|nonna|nonno|abuela|abuelo';
const OWNER = [/(?<!\p{L})(\p{L}[\p{L}\p{M}]+)['’]s(?!\p{L})/u, new RegExp(`(?<!\\p{L})(?:de |da |do |del |della |di |von |für |for )?(?:my |mi |ma |minha |meu |meine[rn]? |meri |mera |mia |mio )?(${KIN})(?!\\p{L})`, 'u')];
/** Whose medicine it is, when somebody else is named: "Amma's thyroid tablet", "Kiran's insulin", "Amma ki goli". What is for a time of day is nobody's: "today's". */
export function ownerOf(said: string): string | undefined { const s = lettersOf(said).toLowerCase().normalize('NFC'); for (const re of OWNER) { const w = re.exec(s)?.[1]; if (w && !/^(?:today|tonight|yesterday|tomorrow|doctor|let|it|that|what|day|night|morning|evening|sunday|monday|tuesday|wednesday|thursday|friday|saturday|here|there|he|she|who)$/.test(w)) return fold(w); } return undefined; }

interface Token { w: string; raw: string; far: boolean }
function tokens(s: string): Token[] {
  const all: Token[] = []; for (const raw of lettersOf(s).normalize('NFC').toLowerCase().replace(/\p{Nd}/gu, (d) => String(digit(d))).match(/\d{1,2}:\d\d|\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? []) {
    const far = !/^[\p{Script=Latin}\p{M}\d:.]+$/u.test(raw), bare = raw.normalize('NFD').replace(/\p{M}/gu, (m) => (far ? m : '')).normalize('NFC'); let w = fold(bare); if (VITAMIN.test(w) || VITAMIN.test(bare)) w = 'vitamin'; if (w === 'bipi') w = 'bp'; const last = all.at(-1);
    if (last?.w === 'vitamin' && far) w = LETTER[w] ?? w; else if (last?.w === 'vitamin' && /^[a-z]$/.test(bare)) w = bare;
    // "B 12" and "B12", and "SR500", are one way of writing and another.
    if (last && /^\d{1,2}$/.test(w) && /^[abcdekq]$/.test(last.w) && s.toLowerCase().includes(raw)) { last.w += w; continue; } all.push({ w, raw: bare, far });
  } return all;
}
const digit = (d: string): number => { let n = d.codePointAt(0)!; while (/\p{Nd}/u.test(String.fromCodePoint(n - 1)) && d.codePointAt(0)! - n < 9) n--; const v = d.codePointAt(0)! - n; return /[0-9]/.test(d) ? +d : v; };
const isKind = (t: Token, after: Token | undefined): boolean => /^[a-z]\d{1,2}$/.test(t.w) || KIND.test(t.raw) || (after?.w === 'vitamin' && /^[a-ek]$/.test(t.w));
/** A number behind a name is how strong it is, unless it is an hour or how many: "Thyronorm 50", and not "Thyronorm at 6" or "Thyronorm 6 baje". */
const strength = (ts: Token[], i: number): number | undefined => { const t = ts[i]; if (!t || !/^\d+(?:\.\d+)?$/.test(t.w)) return undefined; const next = ts[i + 1]?.raw ?? ''; return UNIT.test(next) || (+t.w > 24 && !/^(?:am|pm|baje|uhr|tablets|pills|minutes?|min|days?|din)$/.test(next)) ? +t.w : undefined; };
const bones = (w: string) => w.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
export function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3; let before: number[] = [], row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1); } before = row; row = next; }
  return row[b.length];
}
/** One word against one word of a name. A name in another script is the same when it sounds the same. */
const word = (t: Token, n: Token): 'same' | 'near' | undefined => (t.w === n.w && (t.far || n.far || n.w.length < 5 || t.raw.replace(/s$/, '') === n.raw.replace(/s$/, ''))) || (t.far !== n.far && bones(n.w).length >= 3 && bones(t.w) === bones(n.w)) ? 'same' : t.w === n.w || (Math.min(t.w.length, n.w.length) >= 5 && t.w[0] === n.w[0] && slips(t.far || n.far ? t.w : t.raw, t.far || n.far ? n.w : n.raw) <= (Math.min(t.raw.length, n.raw.length) >= 9 ? 2 : 1)) ? 'near' : undefined;

/** `whole`: `said` is a name and nothing else, so a word more in it is a word of the name. */
export function likeness(said: string, name: string, whole = false): Likeness {
  const is = alike(said, name, whole), a = ownerOf(said), b = ownerOf(name); if (a === b || is === 'none') return is;
  // Two people with the same medicine have two medicines.
  return a ? 'other' : is === 'other' ? is : 'near';   // "The BP tablet", and only Papa's is on record: that may be his, so it is asked
}
function alike(said: string, name: string, whole: boolean): Likeness {
  const s = tokens(said), all = tokens(name), n = all.filter((t) => !FORM.test(t.raw) && !UNIT.test(t.raw)), words = n.filter((t, i) => !isKind(t, n[i - 1]) && !/^\d/.test(t.w)), kinds = n.filter((t, i) => isKind(t, n[i - 1])).map((t) => t.w), strong = all.map((_, i) => strength(all, i)).find((x) => x !== undefined) ?? n.filter((t) => /^\d+$/.test(t.w)).map((t) => +t.w)[0];
  if (!words.length) return kinds.length && kinds.every((k) => s.some((t) => t.w === k)) ? 'same' : n.length && n.every((t) => s.some((x) => x.w === t.w)) ? 'same' : 'none';
  // "B12" is said for Vitamin B12 as often as not.
  if (words.length === 1 && words[0].w === 'vitamin' && kinds.length && !s.some((t) => t.w === 'vitamin')) return kinds.every((k) => k.length > 1 && s.some((t) => t.w === k)) ? 'same' : s.some((t) => /^[a-z]\d/.test(t.w)) ? 'other' : 'none';
  const RANK: Likeness[] = ['none', 'other', 'near', 'part', 'same']; let best: Likeness = 'none'; const last = words.at(-1)!;
  // The name may stand there more than once with something else behind it: "vitamin C and vitamin D".
  s.forEach((t, at) => {
    const hit = words.length > 1 && !word(t, last) ? undefined : word(t, last); let found = hit ? 1 : 0, near = hit === 'near'; if (!hit) return;
    for (let k = words.length - 2, i = at - 1; k >= 0; k--, i--) { const w = s[i] && word(s[i], words[k]); if (w) { found++; near ||= w === 'near'; } else if (s[i] && FORM.test(s[i].raw)) k++; }
    let i = at + 1; const mine: string[] = []; let much: number | undefined; while (s[i]) { if (isKind(s[i], s[i - 1])) mine.push(s[i].w); else if (much === undefined && strength(s, i) !== undefined) { much = strength(s, i); if (UNIT.test(s[i + 1]?.raw ?? '')) i++; } else if (!FORM.test(s[i].raw)) break; i++; }
    if (s[at - 1] && isKind(s[at - 1], undefined)) mine.push(s[at - 1].w);
    const vitamin = last.w === 'vitamin', extra = whole ? s.filter((x, k) => (k < at - found + 1 || k >= i) && !FORM.test(x.raw) && !UNIT.test(x.raw) && !/^\d/.test(x.w) && !isKind(x, s[k - 1])) : [];
    let is: Likeness = near ? 'near' : found < words.length ? 'part' : 'same';
    if (mine.length && !(mine.length === kinds.length && mine.every((x) => kinds.includes(x)))) is = vitamin && kinds.length ? 'other' : 'near'; else if (!mine.length && kinds.length && is === 'same') is = 'part';
    if (is !== 'other' && ((much !== undefined && strong !== undefined && much !== strong) || extra.length)) is = 'near'; if (RANK.indexOf(is) > RANK.indexOf(best)) best = is;
  });
  if (best === 'none' && words.length > 1 && s.some((t) => words.some((x) => x.w.length >= 5 && word(t, x)))) return 'part'; return best;
}
