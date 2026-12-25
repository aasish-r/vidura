// Which planned turn of an income that repeats is this line of a statement, when its name says nothing (#99, proposal 048)? Asked only of what the rules in match.ts left over, so nothing that they join is touched.
// Never of money that goes out: a loan to the landlord, or a sofa paid through the same service, would close the rent and make money look free that is not. That needs a question.
// Never of a mail either: it is one line without the ones beside it, and what is kept of it does not always say who paid.
import type { Happening, Id } from '@vidura/core';
import { type Draft, gap, leg, total, whole } from './draft.ts';
import { noise } from './match.ts';
import { named } from './payee.ts';
import type { Line } from './statement.ts';
import { telling } from './text.ts';

/** One and the same name: each telling word of the shorter one stands in the longer. A word that two of them share is not enough. A bank cuts long words off. */
function sameWho(a: string, b: string, none: ReadonlySet<string>): boolean {
  const [few, many] = [telling(a, none), telling(b, none)].sort((x, y) => x.length - y.length);
  return few.length > 0 && few.every((x) => many.some((y) => x === y || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x)))));
}
/** Who paid a turn of something that repeats, as its statements print it. */
export const payers = (d: Draft, h: Happening): string[] => (h.slot ? (h.from ?? []).flatMap((s) => (s.as === 'statement' && s.words ? named(s.words, whole(d))?.payee ?? [] : [])) : []);
const ALL: ReadonlySet<string> = new Set();
interface Pair { h: Happening; l: Line; who?: string; sum: boolean; off: number }
/** Could this line be that turn? `sum`: by the very sum alone, under a name nobody said. Not what one person pays, nor what somebody on record sends. */
function pair(d: Draft, h: Happening, l: Line, account: Id, unit: string, people: string[]): Pair[] {
  const days = (Date.parse(l.day) - Date.parse(h.when.day)) / 864e5; if (days < -4 || days > 7 || h.act !== 'do' || h.with) return [];
  const t = total(h, unit), about = d.thing(h.thing!)?.about, from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0);
  if (!t || leg(h, account, unit) !== t || Math.abs(t - l.n) > l.n / 4 || d.thing(from?.thing ?? '')?.line?.kind !== 'income') return [];
  const who = named(l.words, whole(d))?.payee, sum = t === l.n && (!about || about === d.k.me) && !people.some((p) => sameWho(p, l.payee, noise(d)));
  return who || sum ? [{ h, l, ...(who ? { who } : {}), sum, off: gap(h.when.day, l.day) }] : [];
}

/**
 * The lines that are left, held against the planned turns that are left. Who paid it once pays it again, and may pay a quarter more or less: that goes first, to the nearest turn.
 * By the sum alone only one line and one turn that have nobody else, or that share their very day. Whoever is found so is known for the rest of the paper.
 */
export function turns(d: Draft, open: Happening[], left: ReadonlySet<Line>, account: Id, unit: string, join: (h: Happening, l: Line) => void): void {
  if (!open.length) return;
  // Money between their own accounts, or under their own name, is no income.
  const me = d.thing(d.k.me)?.name ?? '', people = [...d.things('person')].map((p) => p.name), others = d.lines('account', unit).filter((x) => x.id !== account).flatMap((x) => x.ends ?? []);
  const lines = [...left].filter((l) => l.n > 0 && (l.kind === 'receive' || l.kind === 'salary') && !(l.ends && others.includes(l.ends)) && !(me && sameWho(me, l.payee, noise(d))));
  let pairs = lines.flatMap((l) => open.flatMap((h) => pair(d, h, l, account, unit, people))).sort((a, b) => a.off - b.off || a.l.day.localeCompare(b.l.day)); if (!pairs.length) return;
  // Only a name that the bank's own form shows counts: words like "transfer" and "deposit" stand in many lines.
  const names = new Map<Id, string[]>(); for (const { h } of pairs) if (!names.has(h.thing!)) names.set(h.thing!, d.k.s.touching(h.thing!).flatMap((x) => (x.thing === h.thing && x.state === 'done' ? payers(d, x) : [])));
  const gone = new Set<Happening | Line>(), rest = () => { pairs = pairs.filter((p) => !gone.has(p.h) && !gone.has(p.l)); return pairs; }, take = (p: Pair) => { if (gone.has(p.h) || gone.has(p.l)) return; gone.add(p.h).add(p.l); if (p.who) names.get(p.h.thing!)!.push(p.who); join(p.h, p.l); };
  const known = (p: Pair) => !!p.who && names.get(p.h.thing!)!.some((x) => sameWho(x, p.who!, ALL));
  const alone = (ps: Pair[]) => { const n = new Map<Happening | Line, number>(); for (const p of ps) for (const x of [p.h, p.l]) n.set(x, (n.get(x) ?? 0) + 1); return ps.filter((p) => n.get(p.h) === 1 && n.get(p.l) === 1); };
  for (;;) {
    for (const p of pairs) if (!gone.has(p.h) && !gone.has(p.l) && known(p)) take(p);
    const sums = rest().filter((p) => p.sum), one = alone(sums), now = one.length ? one : alone(sums.filter((p) => !p.off)); if (!now.length) return;
    for (const p of now) take(p);
  }
}
