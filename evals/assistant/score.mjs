// Compares one reading with what a case expects. Plain code: no model grades a model here.
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { resolveDay } from '../../packages/assistant/src/days.ts';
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
export function score(c, out, world) {
  const today = (c.now || world.now).slice(0, 10), e = c.expect, bad = [];
  if (e.local) return { ok: out.local === e.local, bad: out.local === e.local ? [] : [`should stop on the phone (${e.local})`] };
  if (out.local) return { ok: false, bad: ['stopped on the phone for nothing'] };
  const left = [...(out.acts || [])];
  for (const w of e.acts) {
    const tries = left.map((g, i) => [fits(w, g, today, world.currency), i]).sort((a, b) => (a[0].includes('do') ? 9 : a[0].length) - (b[0].includes('do') ? 9 : b[0].length));
    if (tries[0] && !tries[0][0].length) left.splice(tries[0][1], 1); else bad.push(`${w.do.join('/')}: ${tries[0] ? tries[0][0].join(',') : 'missing'}`);
  }
  for (const g of out.acts || []) if (e.forbid?.includes(g.do)) bad.push(`must not ${g.do}`);
  const spare = left.filter((g) => g.do !== 'words'); // keeping their words as well is never wrong
  if (spare.length > (e.extra || 0)) bad.push(`extra: ${spare.map((g) => g.do).join(',')}`);
  if (e.unsure && out.unsure !== e.unsure) bad.push(`unsure should be ${e.unsure}`);
  if (!e.unsure && out.unsure && out.unsure !== 'none') bad.push('asked when it need not');
  return { ok: !bad.length, bad };
}
