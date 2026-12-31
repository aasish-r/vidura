// A subscription that is about to renew becomes a question with two futures, and before it is asked Vidura seals its guess (the philosophy, "The sealed guess"; #128, decision 210).
// Everything is worked out here from what is on record. No model is asked, and Vidura cancels nothing: it changes its own records, and says what the person has to do elsewhere.
import { addDays, type Day, dayNo, digitsOf, type Happening, isMoney, type Thing } from '@vidura/core';
import { type Asked, family, fromHabit, kindOf, lost, mayOffer, stillAsk } from '@vidura/assistant/habit';
import { guessed, waysOf } from './answers/bell.ts';
import { answersOf } from './coach-view.ts';
import { toSave } from './commands.ts';
import { paysOf } from './pays.ts';
import type { Ctx } from './views/types.ts';

/** Only what is plainly a subscription is asked about. Rent, a loan, a fee for school or an insurance is no choice of this kind, and a name that says nothing is left alone. */
const ABOUT: [string, RegExp][] = [
  ['streaming', /\b(?:netflix|hotstar|jiocinema|prime video|amazon prime|disney|hulu|hbo|sony ?liv|zee ?5|apple tv|mubi|paramount|youtube premium|crunchyroll)\b/i],
  ['music', /\b(?:spotify|apple music|gaana|jiosaavn|tidal|deezer|audible|soundcloud)\b/i],
  ['news', /\b(?:newspaper|magazine|times subscription|economist|substack|newsletter|kindle unlimited)\b/i],
  ['apps', /\b(?:icloud|google one|dropbox|canva|notion|adobe|figma|chatgpt|claude|linkedin premium|duolingo|headspace|strava|office 365|microsoft 365)\b/i],
  ['membership', /\b(?:membership|subscription|gym|club)\b/i],
];
/** Rare sums are always asked about, whatever was agreed. */
const BAND: Record<string, number> = { INR: 2000, JPY: 3000, KRW: 30_000 }, OTHERS = 25, BEFORE = 3;
/** "Hotstar, 1499": the name without its sum, and the sum in whole units if there is one. */
const SUM = /,\s*([^\d\s,]{0,4}\s?(\d[\d,]*(?:\.\d+)?)(?:\s?[A-Z]{3})?)\s*$/u, parts = (c: Ctx, t: Thing): { name: string; n?: number; sum?: string; unit: string } => {
  const p = paysOf(c, t), m = SUM.exec(t.name), unit = p?.unit ?? c.s.things('line').find((x) => x.line?.kind === 'account' && isMoney(x.line.unit))?.line?.unit ?? (c.country === 'IN' ? 'INR' : ''), n = m ? +m[2].replaceAll(',', '') : undefined;
  return { name: m ? t.name.slice(0, m.index) : t.name, unit, ...(p ? { n: p.n / 10 ** digitsOf(p.unit), sum: c.f.money(p.n, p.unit) } : n ? { n, sum: m![1].trim() } : {}) };
};
const kindFor = (name: string, n: number | undefined, unit: string): string | undefined => { const about = ABOUT.find(([, re]) => re.test(name))?.[0], most = BAND[unit] ?? OTHERS; return about && kindOf('renewal', about, n === undefined ? 'unknown' : n < most ? `<${most}` : 'above'); };
/** The next renewals that nobody was asked about yet: theirs alone, and not paid or left out already. */
function coming(c: Ctx): { h: Happening; t: Thing; kind: string; name: string; sum?: string }[] {
  const asked = new Set(c.s.things('question').flatMap((q) => q.question?.of ?? []));
  return c.s.between(addDays(c.today, 1), addDays(c.today, BEFORE)).flatMap((h) => {
    const t = h.act === 'do' && h.slot && h.state === 'planned' && !asked.has(h.id) ? c.s.find(h.thing) : undefined; if (t?.role !== 'rhythm' || t.with || t.sealed || t.state === 'dropped' || t.by === 'vidura' || t.rule?.freq !== 'month' || (t.holder && t.holder !== c.w.me)) return [];
    const p = parts(c, t), kind = kindFor(p.name, p.n, p.unit); return kind ? [{ h, t, kind, name: p.name, ...(p.sum ? { sum: p.sum } : {}) }] : [];
  });
}
export const RENEW = 'Renew', LAPSE = 'Let it lapse', slug = (label: string): string => label.toLowerCase().replace(/ /g, '-');
const permit = (c: Ctx, kind: string): Thing | undefined => { const t = c.s.find(`ask:${kind}`); return t?.always && t.state !== 'dropped' ? t : undefined; };
/** Is there anything to do? Looked at without writing, so a day without a renewal costs nothing. */
export const renewing = (c: Ctx): boolean => coming(c).length > 0;
export function askRenewals(c: Ctx): void {
  for (const x of coming(c)) {
    const all: Asked[] = answersOf(c), id = `renew:${x.h.id}`, habit = fromHabit(family(x.kind, all), [RENEW, LAPSE]); let yes = permit(c, x.kind);
    const since = yes ? all.filter((a) => a.kind === x.kind && a.day >= (yes!.made ?? '').slice(0, 10)) : [];
    // Two misses, by a check or by Undo, and it asks again. That is said on the question.
    if (yes && lost(since)) { c.s.commit('vidura', [{ ...yes, state: 'dropped', always: undefined, closed: c.now, text: 'lost' } as Thing]); yes = undefined; }
    const may = !!yes && habit !== null && mayOffer({ health: false, shared: false, aboveBand: !/ · </.test(x.kind), undoable: true }), check = may && stillAsk(since, (yes!.made ?? c.now).slice(0, 10) as Day, c.today), own = may && !check;
    const q: Thing = { id, role: 'question', name: `${x.name} renews on ${c.f.day(x.h.when.day, { from: c.today })}${x.sum ? `, ${x.sum}` : ''}`, by: 'vidura', via: 'worked', made: c.now, state: 'open', from: [{ id: x.t.id, as: 'worked' }] as never,
      question: { kind: x.kind, of: x.h.id, expires: `${x.h.when.day}T00:00`, ways: [{ label: RENEW }, { label: LAPSE, drop: [x.h.id] }], ...(habit ? { guess: `sealed:${slug(habit)}` } : {}), ...(own ? { auto: true as const } : {}), ...(check ? { checked: true as const } : {}) } };
    c.s.commit('vidura', [q]);
    // The question stands first, by itself. So one Undo of the answer brings the question back, and the person answers it.
    if (own) { const saved = c.s.find(id)!, way = waysOf(c, saved).find((w) => w.f.label === guessed(saved)); if (way) c.s.commit('vidura', [...toSave(c, way.f), ...(way.f.label === LAPSE ? [errand(c, x.name, x.h, x.t)] : []), { ...saved, state: 'done', closed: c.now, question: { ...saved.question!, answer: way.f.label } }]); }
  }
}
/** What was let go by itself still has to be cancelled by the person, so it stands on their list with its last day. */
const errand = (c: Ctx, name: string, h: Happening, t: Thing): Thing => ({ id: `cancel:${h.id}`, role: 'task', name: `Cancel ${name}`, by: 'vidura', via: 'worked', made: c.now, state: 'open', ...(t.parent ? { parent: t.parent } : {}), due: { day: addDays(h.when.day, dayNo(h.when.day) > dayNo(c.today) ? -1 : 0) } });
