// A statement proves itself or it is not read, and it is proven only if every row with a day on it was read. An account: every running balance is the one before it plus what came in minus what went out. A card: what was
// owed, plus the lines, is what is owed now. A payment app: its own totals. No model reads a statement, and nothing here guesses a figure.
import type { Day } from '@vidura/core';
import { DATE, dayOfText, type DateOrder } from './dates.ts';
import { daysHold, ordersOf } from './days.ts';
import type { Money } from './money.ts';
import type { Kind, Pack, Secret } from './pack.ts';
import type { Lab } from './lab/index.ts';
import type { Row } from './pdf.ts';
import { figure, foreignIn, labelled, linesOf, says, tables, type Figure, type Printed, type Table, unreadIn } from './table.ts';
import { calm, clean, fold } from './text.ts';

/** One printed line that is proven. `n` is signed from the account's side: minus went out of the account, or onto the card. */
export interface Line { day: Day; n: number; words: string; payee: string; person?: true; ref?: string; ends?: string; kind: Kind; foreign?: Money; about?: true }        // about: `n` is our estimate of `foreign`, from a day's rate
export interface Due { n: number; least?: number; by?: Day }
export interface Statement {
  kind: 'account' | 'card' | 'app';
  unit: string;
  proof: 'balance' | 'totals' | 'none';     // none: only a payment app without totals. Its lines may explain what is known and never add anything
  from: Day; to: Day;
  lines: Line[];
  left: number;                             // lines that were read and not proven, so not returned: the first of a statement that prints no opening balance
  opening?: number; closing?: number;       // account: what was there. Card: below zero is owed
  ends?: string;                            // last four digits printed for the account
  holder?: string; issuer?: string;         // as printed; the pack's id for the bank
  due?: Due;
}
export type Paper =
  // skipped: tables in the file that did not add up. either: the same paper with days read the two ways round, 3 April or 4 March, when both fit. `propose` asks
  // damaged: a part of the file does not match its own checksum. Nothing on it is filed without asking
  | { ok: true; id: string; statements: Statement[]; shape?: string; skipped: number; either?: Either[]; damaged?: true }
  | { ok: false; id?: string; why: 'locked' | 'picture' | 'unread' | 'not a statement' | 'too big' | 'too slow' | 'broken'; missing?: Secret[]; because?: Because; rows?: string[]; due?: Due; ends?: string; issuer?: string;
      /** It is a lab's report. 'undated', 'unread': one that cannot be used. */
      lab?: Lab | 'undated' | 'unread' };
export interface Either { order: DateOrder; statements: Statement[] }
/** Why a paper is unread: its sums do not hold, or its days cannot be right. */
export type Because = 'sums' | 'days';
/** `rows`: the ones with a day on them that nobody could read, as they are printed. It is the person's own paper, so they can be shown to them. */
interface Unread { because: Because; rows?: string[] }
interface Read { statements: Statement[]; skipped: number; because?: Because; rows?: string[]; due?: Due; ends?: string; issuer?: string }

const compiled = new WeakMap<Pack, { re: RegExp; person?: true; way?: 'out' | 'in' }[]>();
const patterns = (p: Pack) => { const list = compiled.get(p) ?? p.payees.map(({ text, ...x }) => ({ re: new RegExp(text, 'iu'), ...x })); compiled.set(p, list); return list; };
/** The payee inside a bank's narration, by the pack's patterns. With no pattern, the words as they stand. */
export function payeeIn(words: string, p: Pack): { payee: string; person?: true; ref?: string; ends?: string; way?: 'out' | 'in' } {
  for (const { re, person, way } of patterns(p)) {
    const g = re.exec(words)?.groups; if (!g?.payee?.trim()) continue;
    return { payee: calm(clean(g.payee, 80)), ...(person ? { person } : {}), ...(g.ref ? { ref: g.ref } : {}), ...(g.ends ? { ends: g.ends.slice(-4) } : {}), ...(way ? { way } : {}) };
  }
  return { payee: calm(clean(words, 80)) };
}
export function kindOf(words: string, n: number, on: 'account' | 'card', p: Pack): Kind {
  const t = ` ${fold(words)} `, way = n < 0 ? 'out' : 'in';
  const hit = p.kinds.find((k) => (!k.way || k.way === way) && (!k.on || k.on === on) && k.words.some((w) => t.includes(` ${fold(w)} `)));
  return hit?.kind ?? (way === 'out' ? 'spend' : on === 'card' ? 'refund' : 'receive');              // money onto a card that is not a payment is money given back
}

/** Every statement in a paper. One file can hold several: two accounts, or one account in two currencies. */
export function readStatements(rows: Row[], p: Pack, today: Day): Read & { either?: Either[] } {
  const tries = ordersOf(rows, p).map((order) => ({ order, ...inOrder(rows, order === p.dates.order ? p : { ...p, dates: { ...p.dates, order } }, today) })), fits = tries.filter((t) => t.statements.length);
  const { order: _, ...read } = fits[0] ?? tries[0];
  return fits.length < 2 ? read : { ...read, either: fits.map(({ order, statements }) => ({ order, statements })) };
}
function inOrder(rows: Row[], p: Pack, today: Day): Read {
  const all = tables(rows, p), groups = [...Map.groupBy(all, (t) => t.at).values()], issuer = issuerOf(rows, p), holder = labelled(rows, 'holder', p, (s) => (/\p{L}{2}/u.test(s) && !/\d{3}/.test(s) ? clean(s, 60) : null))[0];
  const common = { ...(issuer ? { issuer } : {}), ...(holder ? { holder } : {}) };
  const isCard = !all.some((t) => t.heads.some((h) => h.col === 'balance')) && rows.some((r) => r.cells.some((c) => says(p, 'totalDue', c.s)));
  if (isCard) {
    const unit = p.unit, due = dueOf(rows, unit, p), ends = endsIn(rows, p), s = card(rows, all, unit, p, today, due), read = typeof s === 'object' && 'kind' in s;
    return { statements: read ? [{ ...s, ...common, ...(ends ? { ends } : {}) }] : [], skipped: read ? 0 : 1, ...(read ? {} : unread(s)), ...(due ? { due } : {}), ...(ends ? { ends } : {}), ...(issuer ? { issuer } : {}) };
  }
  const statements: Statement[] = []; let skipped = 0, start = 0, because: Because | undefined; const lost: string[] = [];
  groups.forEach((parts, g) => {
    // The rows that speak about this table: from the end of the one before to its own closing line, or to the next heading.
    const next = groups[g + 1]?.[0].at ?? rows.length; let end = next;
    for (let i = parts.at(-1)!.from; i < next; i++) if (rows[i].cells.some((c) => says(p, 'closing', c.s))) { end = !groups[g + 1] ? rows.length : rows[i].cells.some((c) => /\d/.test(c.s)) ? i + 1 : Math.min(i + 3, next); break; }   // the figure may stand under its label
    const near = rows.slice(start, end), unit = parts.find((t) => t.unit)?.unit ?? p.unit, hasBalance = parts[0].heads.some((h) => h.col === 'balance');
    const s = hasBalance ? account(rows, near, parts, unit, p, today) : app(rows, near, parts, unit, p, today), ends = endsIn(rows.slice(start, parts[0].at), p) ?? endsIn(rows.slice(0, parts[0].at), p);
    if (typeof s === 'object' && 'kind' in s) statements.push({ ...s, ...common, ...(ends && s.kind === 'account' ? { ends } : {}) }); else { const no = unread(s); skipped++; because = because === 'days' ? because : no.because; lost.push(...no.rows ?? []); }
    start = end;
  });
  return { statements, skipped, ...(because ? { because } : {}), ...(lost.length ? { rows: lost } : {}), ...(issuer ? { issuer } : {}) };
}
const unread = (s: Because | Unread): Unread => (typeof s === 'string' ? { because: s } : s);

type Bare = Omit<Statement, 'holder' | 'issuer' | 'ends'>;
const money = (unit: string, p: Pack) => (s: string) => { const f = figure(s, unit, p); return f && (f.way === 'out' ? -f.n : f.n); };

function account(rows: Row[], near: Row[], parts: Table[], unit: string, p: Pack, today: Day): Bare | Because | Unread {
  const span = periodOf(near, p), { lines: printed, lost } = linesOf(rows, parts, unit, p, span?.[1]), openings = labelled(near, 'opening', p, money(unit, p)), closings = labelled(near, 'closing', p, money(unit, p));
  if (lost.length) return { because: 'sums', rows: lost };                                                       // a row with a day whose amount nobody can read: the totals may agree without it, and then they prove nothing
  if (!printed.length) {
    const rest = unreadIn(near, p); if (rest.length) return { because: 'sums', rows: rest }; if (!span || !openings.length || !closings.some((c) => openings.includes(c))) return 'sums'; if (!daysHold([], today, 'account', span)) return 'days';            // a quiet month is a statement too
    const o = closings.find((c) => openings.includes(c))!; return { kind: 'account', unit, proof: 'balance', from: span[0], to: min(span[1], today), lines: [], left: 0, opening: o, closing: o };
  }
  const got = chain(printed, openings, closings) ?? chain([...printed].reverse(), openings, closings); if (!got) return 'sums';      // some banks print the newest first
  const lines = got.lines.map(({ l, n }) => line(l, n, 'account', unit, p));
  if (!lines.length) return 'sums';
  if (printed.some((l) => l.odd) || !daysHold(printed.map((l) => l.date!), today, 'account', span)) return 'days';
  const days = printed.map((l) => l.date!).sort();
  // With no closing balance printed, the last one is only known for the day of the last line: a page may be missing after it.
  return { kind: 'account', unit, proof: 'balance', from: min(span?.[0], days[0]), to: closings.length && span ? max(min(span[1], today), days.at(-1)!) : days.at(-1)!, lines, left: got.left, opening: got.opening, closing: got.closing };
}

/** Follow the balance from line to line. Undefined at the first place where it does not hold. */
export function chain(ls: Printed[], openings: number[], closings: number[]): { lines: { l: Printed; n: number }[]; opening: number; closing: number; left: number } | undefined {
  const signed = (l: Printed): number | undefined => (l.plain ? (l.plain.way ? (l.plain.way === 'out' ? -l.plain.n : l.plain.n) : undefined) : (l.in ?? 0) - (l.out ?? 0));
  // With no opening balance printed the first line has nothing before it to be checked against. It is only the place to start from.
  for (const opening of openings.length ? openings : [undefined]) {
    const first = ls[0]; let run = opening, i = 0, left = 0; const lines: { l: Printed; n: number }[] = [];
    if (run === undefined) { if (first.balance === undefined || ls.length < 2) return undefined; run = first.balance; i = 1; left = 1; }
    const start = run; let held = true, checked = run;
    for (; i < ls.length && held; i++) {
      const l = ls[i]; let n = signed(l);
      if (n === undefined) { if (l.balance === undefined || Math.abs(l.balance - run) !== l.plain!.n) { held = false; break; } n = l.balance - run; }   // no sign printed: the balance says which way
      run += n; lines.push({ l, n });
      if (l.balance !== undefined) { if (l.balance !== run) held = false; checked = run; }                                                           // a bank may print the balance once a day
    }
    if (!held || checked !== run || (closings.length && !closings.includes(run))) continue;            // the last line has its balance beside it, and the total below agrees
    return { lines, opening: start, closing: run, left };
  }
  return undefined;
}

function card(rows: Row[], parts: Table[], unit: string, p: Pack, today: Day, due?: Due): Bare | Because | Unread {
  const span = periodOf(rows, p), before = labelled(rows, 'previousDue', p, owed(unit, p)), now = labelled(rows, 'totalDue', p, owed(unit, p)), { lines, lost } = linesOf(rows, parts, unit, p, span?.[1]), ls = lines.filter((l) => l.date), none = lost.length ? lost : ls.length ? [] : unreadIn(rows, p); if (none.length) return { because: 'sums', rows: none };
  const signed = ls.map((l) => ({ l, n: l.plain ? (l.plain.way === 'in' ? l.plain.n : -l.plain.n) : (l.in ?? 0) - (l.out ?? 0) })), sum = signed.reduce((t, x) => t + x.n, 0);
  const pair = before.flatMap((b) => now.map((t) => [b, t] as const)).find(([b, t]) => b - sum === t); if (!pair || (!ls.length && !span)) return 'sums';
  if (ls.some((l) => l.odd) || !daysHold(ls.map((l) => l.date!), today, 'card', span)) return 'days';
  const days = ls.map((l) => l.date!).sort();
  return { kind: 'card', unit, proof: 'totals', from: min(span?.[0], days[0] ?? span![0]), to: max(span && min(span[1], today), days.at(-1) ?? min(span![1], today)), lines: signed.map(({ l, n }) => line(l, n, 'card', unit, p)), left: 0, opening: -pair[0] || 0, closing: -pair[1] || 0, ...(due ? { due } : {}) };
}
/** What is owed. A mark for money in means the card owes the person. */
const owed = (unit: string, p: Pack) => (s: string) => { const f = figure(s, unit, p); return f && (f.way === 'in' || (f.way === 'out' && /[-−(]/.test(s)) ? -f.n : f.n); };
/** The total, the least and the day, when they are printed plainly: once each, or the same each time. */
function dueOf(rows: Row[], unit: string, p: Pack): Due | undefined {
  const [n, other] = labelled(rows, 'totalDue', p, owed(unit, p)), least = labelled(rows, 'leastDue', p, owed(unit, p)), by = labelled(rows, 'dueBy', p, (s) => dayOfText(s, p.dates));
  return n === undefined || other !== undefined ? undefined : { n, ...(least.length === 1 ? { least: least[0] } : {}), ...(by.length === 1 ? { by: by[0] } : {}) };
}

function app(rows: Row[], near: Row[], parts: Table[], unit: string, p: Pack, today: Day): Bare | Because {
  if (labelled(near, 'opening', p, money(unit, p)).length || labelled(near, 'closing', p, money(unit, p)).length) return 'sums';                       // a bank's paper with its heading damaged
  const span = periodOf(near, p), { lines: printed, lost } = linesOf(rows, parts, unit, p, span?.[1]), all = printed.filter((l) => l.date); let left = lost.length;
  const lines = all.flatMap((l) => { const f: Figure = l.plain ?? { n: (l.in ?? 0) + (l.out ?? 0), way: l.in ? 'in' : 'out' }, way = f.way ?? payeeIn(l.words, p).way; if (!way) { left++; return []; } return [line(l, way === 'out' ? -f.n : f.n, 'account', unit, p)]; });
  if (!lines.length || lines.filter((l) => l.ref).length < lines.length / 2) return 'sums';                   // without references it is some other table
  const total = (way: number) => lines.filter((l) => Math.sign(l.n) === way).reduce((t, l) => t + Math.abs(l.n), 0), agrees = (label: 'sent' | 'received', way: number) => { const v = labelled(near, label, p, (s) => figure(s, unit, p)?.n ?? null); return v.length ? v.includes(total(way)) : undefined; };
  const sent = agrees('sent', -1), received = agrees('received', 1); if (sent === false || received === false) return 'sums';
  if (all.some((l) => l.odd) || !daysHold(all.map((l) => l.date!), today, 'app', span)) return 'days';
  const days = lines.map((l) => l.day).sort(), whole = !left && sent !== undefined && (received !== undefined || total(1) === 0);
  return { kind: 'app', unit, proof: whole ? 'totals' : 'none', from: min(span?.[0], days[0]), to: max(span && min(span[1], today), days.at(-1)!), lines, left };
}

function line(l: Printed, n: number, on: 'account' | 'card', unit: string, p: Pack): Line {
  const words = clean(l.words), got = payeeIn(words, p), f = foreignIn(words, unit, p), ref = got.ref ?? refIn(l.ref);
  return { day: l.date!, n, words, payee: got.payee, ...(got.person ? { person: true } : {}), ...(ref ? { ref } : {}), ...(got.ends ? { ends: got.ends } : {}), kind: kindOf(words, n, on, p), ...(f ? { foreign: { n: Math.sign(n) * f.n, unit: f.unit } } : {}) };
}
/** Eight characters or more with six digits: shorter ones repeat, and a repeated number must not join two payments. */
const refIn = (s?: string) => { const t = s?.replace(/\W/g, '').replace(/^0+/, '') ?? ''; return t.length >= 8 && t.replace(/\D/g, '').length >= 6 ? t : undefined; };

const issuerOf = (rows: Row[], p: Pack) => { const top = ` ${fold(rows.filter((r) => r.page === rows[0]?.page).slice(0, 25).flatMap((r) => r.cells.map((c) => c.s)).join(' ; '))} `; return p.issuers.find((i) => i.words.some((w) => top.includes(` ${fold(w)} `)))?.id; };
const endsIn = (rows: Row[], p: Pack): string | undefined => labelled(rows, 'account', p, (s) => { const digits = /[\dXx*•][\dXx*•\s-]{3,34}/.exec(s)?.[0].replace(/\D/g, '') ?? ''; return digits.length >= 3 ? digits.slice(-4).padStart(4, '0') : null; }).at(-1);
function periodOf(rows: Row[], p: Pack): [Day, Day] | undefined {
  const re = new RegExp(DATE, 'gu');
  for (const r of rows) { const at = r.cells.findIndex((c) => says(p, 'period', c.s)); if (at < 0) continue; const ds = [...r.cells.slice(at).map((c) => c.s).join(' ').matchAll(re)].map((m) => dayOfText(m[0], p.dates)).filter((d) => d !== null); if (ds.length >= 2 && ds[0] <= ds[1]) return [ds[0], ds[1]]; }
  return undefined;
}
const min = (a: Day | undefined, b: Day) => (a && a < b ? a : b), max = (a: Day | undefined, b: Day) => (a && a > b ? a : b);
