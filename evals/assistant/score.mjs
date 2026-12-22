// Compares one reading with what a case expects. Plain code: no model grades a model here.
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { resolveDay, resolveWhen } from '../../packages/assistant/src/days.ts';
const low = (s) => String(s || '').toLowerCase();
const PART = { morning: [5, 12], afternoon: [12, 17], evening: [16, 21], night: [19, 24] };
const sameTime = (want, got) => { // "evening" is met by "evening" or by an hour inside it
  if (low(want) === low(got)) return true; const p = PART[want], h = /^\d\d:\d\d$/.test(got) ? +got.slice(0, 2) : null; return !!(p && h != null && h >= p[0] && h < p[1]);
};
const day = (word, today) => { const d = resolveDay(String(word || ''), today); return d ? d.day ?? d.week ?? d.month ?? null : null; };
export function fits(want, got, today, usual = 'INR') {
  const why = [];
  if (!want.do.includes(got.do)) return ['do'];
  if (want.what && !want.what.some((w) => low([got.what, got.gloss, got.who].join(' ')).includes(low(w)))) why.push('what');
  if (want.who && !low([got.who, got.what].join(' ')).includes(low(want.who))) why.push('who');
  if (want.amount != null) { const a = parseAmount(String(got.amount).replace(/ ?(kg|km)$/i, ''), usual); if (!a || a.minor !== Math.round(want.amount * 100) || (want.currency && a.currency !== want.currency)) why.push('amount'); }
  if (want.day && day(got.day, today) !== (day(want.day, today) ?? want.day)) why.push('day');
  if (want.until && !(got.until === want.until || day(got.until, today) === want.until)) why.push('until');
  if (want.time && !sameTime(want.time, got.time)) why.push('time');
  if (want.repeat && !low(got.repeat).startsWith(want.repeat)) why.push('repeat');
  return why;
}
/** An hour with no day is a day all the same: the app works out which, and that is what a person gets. */
const dated = (g, now, said) => (g.day || !g.time || !['task', 'event'].includes(g.do) ? g : { ...g, day: resolveWhen({ repeat: '', until: '', ...g }, { today: now.slice(0, 10), now, said }).when.day ?? '' });
export function score(c, out, world) {
  const today = (c.now || world.now).slice(0, 10), e = c.expect, bad = [];
  if (e.local) return { ok: out.local === e.local, bad: out.local === e.local ? [] : [`should stop on the phone (${e.local})`] };
  if (out.local) return { ok: false, bad: ['stopped on the phone for nothing'] };
  // Pairs are made by the best fit over all of them, not in the order they were written: the first act that is wanted must not take the one that only the second could use.
  const got = (out.acts || []).map((g) => dated(g, c.now || world.now, c.text)), off = e.acts.map((w) => got.map((g) => fits(w, g, today, world.currency))), price = (why) => (why.includes('do') ? 9 : why.length), left = [...got];
  const best = (i, free) => { if (i === e.acts.length) return { cost: 0, at: [] }; let top = null; for (const g of [-1, ...free]) { const next = best(i + 1, free.filter((x) => x !== g)), cost = next.cost + (g < 0 ? 10 : price(off[i][g])); if (!top || cost < top.cost) top = { cost, at: [g, ...next.at] }; } return top; };
  best(0, got.map((_, i) => i)).at.forEach((g, i) => { const why = g < 0 ? ['missing'] : off[i][g]; if (why.length) bad.push(`${e.acts[i].do.join('/')}: ${why.join(',')}`); else left.splice(left.indexOf(got[g]), 1); });
  for (const g of got) if (e.forbid?.includes(g.do)) bad.push(`must not ${g.do}`);
  const spare = left.filter((g) => g.do !== 'words'); // keeping their words as well is never wrong
  if (spare.length > (e.extra || 0)) bad.push(`extra: ${spare.map((g) => g.do).join(',')}`);
  if (e.unsure && out.unsure !== e.unsure) bad.push(`unsure should be ${e.unsure}`);
  if (!e.unsure && out.unsure && out.unsure !== 'none') bad.push('asked when it need not');
  return { ok: !bad.length, bad };
}
