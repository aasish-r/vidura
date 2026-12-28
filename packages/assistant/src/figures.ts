// The sum that the AI gives, beside the figures that somebody wrote (F2). It reads nothing: it looks whether a figure of theirs was left over while the sum has one that stands nowhere.
import { type Done, worked } from './acting.ts';

/** Every figure in it, as a number, and whether a letter follows at once: "1.2 lakh", "5k". An hour, a date and "the 15th" are none. */
function figures(text: string): { n: number; more: boolean }[] {
  return [...text.matchAll(/(?<![\p{L}\d.,:/-])\d+(?:[.,]\d+)*(?![\d:/-]|(?:st|nd|rd|th)\b)(\s?\p{L})?/gu)].map((m) => ({ n: Number(m[0].replace(/[^\d.,]/g, '').replace(/,/g, '')), more: !!m[1] })).filter((x) => Number.isFinite(x.n) && x.n > 0);
}
const same = (a: number, b: number): boolean => Math.abs(a - b) < 0.005 * Math.max(1, Math.min(a, b) / 1000);
/** Written so, or in thousands and lakhs, or shared out, or added up from two of them. */
function comes(n: number, from: { n: number; more: boolean }[]): boolean {
  return from.some((x) => same(n, x.n) || (x.more && [100, 1e3, 1e5, 1e6, 1e7, 1e9].some((by) => same(n, x.n * by))) || [2, 3, 4, 5, 6, 7, 8, 9].some((by) => same(n, x.n / by) || same(n, x.n * by)) || from.some((y) => y !== x && (same(n, x.n + y.n) || same(n, x.n - y.n) || same(n, x.n * y.n) || same(n, x.n * (1 + y.n / 100)) || same(n, x.n * (1 - y.n / 100)) || same(n, (x.n * y.n) / 100)))) || (from.length > 2 && same(n, from.reduce((all, x) => all + x.n, 0)));
}
/** `known`: what else the AI had before it, where the sum may stand. Undefined where nothing is amiss, or where it is not one sum against one figure. */
export function amiss(said: string, acts: Done[], known: string): { is: Done; theirs: number; its: number } | undefined {
  const theirs = figures(said).filter((x) => x.n >= 10); if (!theirs.length) return undefined;
  const all = [...theirs, ...figures(known)], odd = acts.filter((a) => { const v = a.sum === undefined ? undefined : worked(a.sum); return v !== undefined && !comes(v, all) && !(a.sum!.match(/\d+(?:\.\d+)?/g) ?? []).some((x) => comes(+x, all)); }); if (odd.length !== 1) return undefined;
  // Whatever stands anywhere in what the AI gave was heard: the bus 42, the 15 of a day, ten at night.
  const heard = figures(JSON.stringify(acts.map(({ sum, ...a }) => a)).replace(/[-:T"]/g, ' ')).map((x) => x.n), sums = acts.flatMap((a) => (a === odd[0] || a.sum === undefined ? [] : [...(a.sum.match(/\d+(?:\.\d+)?/g) ?? []).map(Number), worked(a.sum)!]));
  const over = theirs.filter((x) => ![x.n, x.n + 12].some((n) => heard.some((h) => same(h, n))) && !sums.some((s) => comes(s, [x]))); return over.length === 1 ? { is: odd[0], theirs: over[0].n, its: worked(odd[0].sum!)! } : undefined;
}
