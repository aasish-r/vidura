// Which planned turn of something that repeats is this line, when its name says nothing (#99, proposal 048)? Asked only of what the rules in match.ts left over, so nothing that they join is touched.
import type { Happening, Id } from '@vidura/core';
import { type Draft, gap, leg, total } from './draft.ts';
import { noise } from './match.ts';
import { named } from './payee.ts';
import type { Line } from './statement.ts';
import { telling } from './text.ts';

/** One and the same name: each telling word of the shorter one stands in the longer. A surname that two people share is not enough. A bank cuts long words off. */
function sameWho(a: string, b: string, none: ReadonlySet<string>): boolean {
  const [few, many] = [telling(a, none), telling(b, none)].sort((x, y) => x.length - y.length);
  return few.length > 0 && few.every((x) => many.some((y) => x === y || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x)))));
}
/** Has an earlier turn been paid by, or to, this name? Only a name that the bank's own form shows counts: words like "transfer" and "paid" stand in every line. */
function paidBefore(d: Draft, h: Happening, l: Line): boolean {
  const who = named(l.words, d.k.pack)?.payee; if (!who) return false;
  return d.turns(h.thing!).some((x) => x.id !== h.id && x.state === 'done' && (x.from ?? []).some((s) => { const had = s.as === 'statement' && s.words && named(s.words, d.k.pack)?.payee; return !!had && sameWho(had, who, noise(d)); }));
}
/**
 * `known`: who paid it once pays it again, and a salary may have risen. Money out has to be the same sum: a loan to the landlord is not the rent, and would make money look free that is not.
 * `sum`: income to the very sum and about its day, under a name nobody said. Money out is never taken by its sum alone, nor what one person pays, nor what somebody on record sends.
 */
export function turnOf(d: Draft, h: Happening, l: Line, account: Id, unit: string): 'known' | 'sum' | undefined {
  if (h.act !== 'do' || h.state !== 'planned' || h.with || !h.slot || !h.thing || !['spend', 'receive', 'salary'].includes(l.kind)) return undefined;
  const days = (Date.parse(l.day) - Date.parse(h.when.day)) / 864e5, n = Math.abs(l.n), t = total(h, unit), here = leg(h, account, unit), into = l.n > 0; if (days < -4 || days > 7 || !t || Math.sign(here) !== Math.sign(l.n)) return undefined;
  if (t !== n && !(into && Math.abs(t - n) <= n / 4)) return undefined;
  // Money between their own accounts is neither.
  const me = d.thing(d.k.me)?.name ?? '', of = noise(d); if (d.lines('account', unit).some((x) => x.id !== account && x.ends?.some((e) => l.ends === e)) || (me && sameWho(me, l.payee, of))) return undefined;
  if (paidBefore(d, h, l)) return 'known';
  const about = d.thing(h.thing)?.about, from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0);
  if (t !== n || (about && about !== d.k.me) || d.thing(from?.thing ?? '')?.line?.kind !== 'income') return undefined;
  return [...d.things('person')].some((p) => sameWho(p.name, l.payee, of)) ? undefined : 'sum';
}

/** The lines that are left, held against the planned turns that are left. A known name goes first, to the nearest turn. By the sum alone only one line and one turn that have nobody else, or that share their very day. Whoever is found so is known for the rest of the paper. */
export function turns(d: Draft, open: () => Happening[], left: ReadonlySet<Line>, account: Id, unit: string, join: (h: Happening, l: Line) => void): void {
  for (;;) {
    const hs = open(); if (!hs.length) return;
    const pairs = [...left].flatMap((l) => hs.flatMap((h) => { const is = turnOf(d, h, l, account, unit); return is ? [{ h, l, is, off: gap(h.when.day, l.day) }] : []; }));
    const known = pairs.filter((p) => p.is === 'known').sort((a, b) => a.off - b.off || a.l.day.localeCompare(b.l.day))[0]; if (known) { join(known.h, known.l); continue; }
    const free = (p: typeof pairs[number], all: typeof pairs) => all.every((o) => o === p || (o.h !== p.h && o.l !== p.l)), one = pairs.find((p) => free(p, pairs)) ?? pairs.find((p) => !p.off && free(p, pairs.filter((o) => !o.off))); if (!one) return;
    join(one.h, one.l);
  }
}
