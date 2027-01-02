// "What is Sharma Stores?": the one question about a name that nobody sorted, on the page of money, and the same on the page of each of its payments (docs/decisions/280). Worked out on this device, and no name goes anywhere for it.
import { accountUnit, EVENED, type Happening, type Id } from '@vidura/core';
import { answerName, askName, Draft, type NameAsk, named, nameOn, type Said, sortNames } from '@vidura/money';
import type { Asks, Done } from './api.ts';
import { spoken } from './format.ts';
import { M } from './name-lines.ts';
import { packOf } from './place.ts';
import { mailsOf } from './behind.ts';
import type { NameNow } from './views/track.ts';
import type { Ctx } from './views/types.ts';

/** Under this name its answers come back (`paper`). */
export const NAMES = 'names';
/** So many earlier payments can be unfolded. */
const OTHERS = 20;
const ONE = /^one:(.+)>(.+)$/, SKIP = 'skip', LENT = 'lent:', BACK = 'back:';
const draft = (c: Ctx): Draft => new Draft({ s: c.s, me: c.w.me, pack: packOf(c.unit ?? accountUnit(c.s) ?? 'INR'), today: c.today, now: c.now, names: [c.s.find(c.w.me)?.name ?? '', c.address].filter((x) => x && !/^(?:me|you|sir|madam|ma['’]am)$/i.test(x)) });
function asks(c: Ctx, x: NameAsk): Asks {
  const sum = c.f.money(x.sum, x.unit), day = spoken(c.f, x.last, c.today);
  return { paper: NAMES, key: x.id, title: x.shop ? M.what(x.name) : M.whatFor(x.name), text: [M.paid(x.n, sum, day, x.back), x.at ? M.which(x.name, x.at) : ''].filter(Boolean).join(' '), options: [...x.ways.map((w) => ({ key: w.line, label: w.name })), ...(x.who && !x.now ? [{ key: `${LENT}${x.who.id}`, label: M.lent(x.who.name) }, { key: `${BACK}${x.who.id}`, label: M.back(x.who.name) }] : [])], note: x.now ? M.holdsAgain : M.holds };
}
/** The newest payment's mail stands in the question, and the others behind a tap. */
function behind(c: Ctx, x: NameAsk): Pick<Asks, 'mails' | 'rest'> {
  const [first, ...others] = x.of, mails = x.of.slice(0, OTHERS + 1).map((h) => mailsOf(c, h)[0] ?? null); if (!mails.some(Boolean)) return {};
  const line = (h: Happening) => `${c.f.money(Math.abs(h.effects.find((e) => e.kind === 'moves' && e.unit === x.unit)?.n ?? 0), x.unit)}, ${spoken(c.f, h.when.day, c.today)}`;
  return first ? { mails, ...(others.length ? { rest: { label: M.others(others.length), rows: others.slice(0, OTHERS).map(line) } } : {}) } : {};
}
/** For the page of money: one at a time, the largest sum first, or none. */
export const nameAsk = (c: Ctx): NameNow | undefined => { const x = c.s.once(`name ${c.today}`, () => askName(draft(c))); return x && { asks: { ...asks(c, x), ...behind(c, x) }, skip: { label: M.skip, note: M.ifSkipped } }; };
/** For the page of one payment, also a small one and one whose name was skipped. Where an answer stands, it is said first. */
export function nameHere(c: Ctx, h: Happening): NameNow | undefined { const d = draft(c), x = nameOn(d, h), n = h.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing))?.n ?? 0; return x && { asks: asks(c, x), one: { label: M.onlyThis(c.f.money(n, x.unit)), note: M.othersStay, before: `one:${h.id}>` }, ...(x.now ? { now: { text: M.stands(x.name, d.thing(x.now)?.name ?? ''), label: M.again } } : {}) }; }
/** Is it asked about by its name? Then no list asks about it by itself. */
export const hasName = (c: Ctx, h: Happening): boolean => named(draft(c), h);

export function answered(c: Ctx, key: Id, option: string): Done {
  const d = draft(c), one = ONE.exec(option), said: Said = one ? { is: 'one', of: one[1], line: one[2] } : option === SKIP ? { is: 'skip' } : option.startsWith(LENT) ? { is: 'lent', who: option.slice(LENT.length) } : option.startsWith(BACK) ? { is: 'back', who: option.slice(BACK.length) } : { is: 'line', line: option };
  const x = answerName(d, key, said, c.now), ch = x && c.s.commit(c.w.me, d.records()); if (!x || (!ch!.ops.length && said.is !== 'skip')) return { ok: false, line: M.gone };
  const sum = c.f.money(x.sum, x.unit), who = 'who' in said ? c.s.find(said.who)?.name ?? '' : ''; return { ok: true, ...(ch!.ops.length ? { change: ch!.at } : {}), line: said.is === 'skip' ? M.skipped(x.name) : said.is === 'one' ? M.sortedOne(x.name, sum, x.to!) : said.is === 'line' ? M.sorted(x.n, x.name, sum, x.to!, x.back) : said.is === 'lent' ? M.isLent(x.n, sum, who) : M.isBack(x.n, sum, who) };
}
/** Devices that had not met may have answered differently, or filed a payment before they heard of the answer: the later answer holds for all of them. Every device writes the same. */
export function namesEven(c: Ctx): void { const d = draft(c); sortNames(d); const all = d.records(); if (all.length) c.s.commit('vidura', all, { say: EVENED }); }
/** Whether that would change anything. */
export const namesApart = (c: Ctx): boolean => { const d = draft(c); sortNames(d); return d.records().length > 0; };
