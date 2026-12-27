// From rows of words to the lines of a statement. Columns are found from the words at their heads, not from fixed positions, so a bank that moves
// a column or prints them in another order is read the same way. Nothing here decides whether the result is right: the sums in statement.ts do.
import type { Day } from '@vidura/core';
import { DATE, dayOfText } from './dates.ts';
import { isCurrency, digitsOf, parseMinor, type Money } from './money.ts';
import type { Column, Label, Pack } from './pack.ts';
import type { Cell, Row } from './pdf.ts';
import { fold } from './text.ts';

export interface Head { col: Column; x: number; r: number }
export interface Table { unit?: string; heads: Head[]; from: number; to: number; at: number }     // rows [from, to) hold its lines; `at` is where its heading stands
export interface Figure { n: number; way?: 'out' | 'in' }                                         // n is never negative; `way` when a mark says it
export interface Printed { date?: Day; words: string; ref?: string; out?: number; in?: number; plain?: Figure; balance?: number; odd?: true }                     // odd: something here is written like a day and cannot be right

// ---- words the pack knows
type Folded = { columns: [Column, string[]][]; labels: Record<Label, string[]>; out: Set<string>; in: Set<string> };
const folded = new WeakMap<Pack, Folded>();
const known = (p: Pack): Folded => {
  let f = folded.get(p);
  if (!f) {
    const all = (o: Record<string, string[]>) => Object.entries(o).map(([k, v]) => [k, v.map(fold)] as [string, string[]]);
    f = { columns: all(p.columns) as Folded['columns'], labels: Object.fromEntries(all(p.labels)) as Folded['labels'], out: new Set(p.out.map(fold)), in: new Set(p.in.map(fold)) }; folded.set(p, f);
  }
  return f;
};
const holds = (text: string, phrase: string) => ` ${text} `.includes(` ${phrase} `);
export const says = (p: Pack, label: Label, text: string) => { const t = fold(text); return known(p).labels[label].some((w) => t === w || t.startsWith(`${w} `)); };

// ---- a figure as printed
/** "1,840.00 Dr", "(500.00)", "₹ 1.234,56-", "+99.00". Null when it is not clearly an amount: a whole number with no grouping could be a cheque number. */
export function figure(text: string, unit: string, p: Pack): Figure | null {
  let s = text.trim(), way: Figure['way'], sure = digitsOf(unit) === 0;
  const m = /^(.*?\d)\s*([^\d\s.,)-][^\d]*)$/.exec(s);
  if (m) { const mark = fold(m[2]), code = m[2].trim(); if (known(p).out.has(mark)) way = 'out'; else if (known(p).in.has(mark)) way = 'in'; else if (currencyOf(code, p) !== unit) return null; else sure = true; s = m[1]; }
  if (/^\(.*\)$/.test(s)) { way ??= 'out'; s = s.slice(1, -1); }
  if (/^[-−]|[-−]$/.test(s)) { way ??= 'out'; s = s.replace(/^[-−]\s*|\s*[-−]$/, ''); } else if (/^\+|\+$/.test(s)) { way ??= 'in'; s = s.replace(/^\+\s*|\s*\+$/, ''); }
  const c = /^([^\d\s.,]+\.?)\s*(\d.*)$/.exec(s); if (c) { if (currencyOf(c[1], p) !== unit) return null; s = c[2]; sure = true; }
  if (!/^\d[\d.,'\s]*$/.test(s) || (!sure && !/[.,]\d{2,4}$/.test(s))) return null;
  const n = parseMinor(s, unit, p.decimal); return n === null ? null : { n, ...(way ? { way } : {}) };
}
export function currencyOf(token: string, p: Pack): string | null {
  const t = token.trim().toLowerCase(); if (t in p.symbols) return p.symbols[t];
  const code = t.toUpperCase(); return /^[A-Z]{3}$/.test(code) && isCurrency(code) ? code : null;
}
/** An amount in another currency inside a printed line: "USD 20.00". Capitals only, so that ordinary words are not taken for codes. */
export function foreignIn(text: string, unit: string, p: Pack): Money | undefined {
  for (const m of text.matchAll(/(?<![A-Za-z])([A-Z]{3}|[$€£])\s?(\d[\d.,]*\d)(?![\d])|(?<![\d.,])(\d[\d.,]*\d)\s?([A-Z]{3})(?![A-Za-z])/g)) {
    const code = currencyOf(m[1] ?? m[4], p); if (!code || code === unit) continue; const n = parseMinor(m[2] ?? m[3], code, p.decimal); if (n) return { n, unit: code };
  }
  return undefined;
}

// ---- headings
/** What a heading's words say it is. The order matters: "Debit amount" is money out, "Debit / Credit" is a mark. */
const ORDER: Column[] = ['mark', 'balance', 'debit', 'credit', 'ref', 'date', 'text', 'amount'];
function columnOf(s: string, p: Pack): Column | undefined {
  const t = fold(s.replace(/\(.*?\)/g, ' ')); if (!t || t.length > 40) return undefined; const { columns } = known(p), of = (k: Column) => columns.find(([c]) => c === k)![1];
  if (of('other').includes(t)) return 'other';
  if (of('mark').some((w) => (w.includes(' ') ? holds(t, w) : t === w))) return 'mark';
  return ORDER.slice(1).find((k) => of(k).some((w) => holds(t, w)));
}
/** One to three rows can make one heading ("Withdrawal" over "Amt"). Rows are laid over each other, then read. */
function headingAt(rows: Row[], i: number, p: Pack): { heads: Head[]; next: number; words: string } | undefined {
  let cells: Cell[] = [], found: ReturnType<typeof headingAt>;
  for (let k = 0; k < 3 && i + k < rows.length; k++) {
    const row = rows[i + k], over = (c: Cell) => cells.find((o) => Math.min(o.r, c.r) - Math.max(o.x, c.x) > 0.3 * Math.min(o.r - o.x, c.r - c.x));
    if (row.cells.length > 14 || row.cells.some((c) => c.s.length > 48 || /\d{3}|\d[.,/-]\d/.test(c.s))) break;            // a day or an amount is not a heading
    if (k && (row.page !== rows[i].page || row.y - rows[i + k - 1].y > 2.2 * row.h || (found && !row.cells.every(over)))) break;
    for (const c of row.cells) { const o = k ? over(c) : undefined; if (o) { o.s += ` ${c.s}`; o.x = Math.min(o.x, c.x); o.r = Math.max(o.r, c.r); } else cells.push({ ...c }); }
    cells = cells.sort((a, b) => a.x - b.x);
    const heads: Head[] = [];
    for (const c of cells) { const col = columnOf(c.s, p); if (col) heads.push({ col: heads.some((h) => h.col === col) ? 'other' : col, x: c.x, r: c.r }); }
    const has = (c: Column) => heads.some((h) => h.col === c);
    if (found && row.cells.length < 2 && heads.filter((h) => h.col !== 'other').length <= found.heads.filter((h) => h.col !== 'other').length) break;   // the first payee, not a heading
    if (has('date') && has('text') && ((has('debit') && has('credit')) || has('amount'))) found = { heads, next: i + k + 1, words: cells.map((c) => c.s).join(' ') };
  }
  return found;
}
/** Every table in the paper, one piece for each time its heading is printed. Pieces with the same `at` are one table: a heading printed again on the next page goes on with it, one after a closing line does not. */
export function tables(rows: Row[], p: Pack): Table[] {
  const out: Table[] = []; let closed = false;
  for (let i = 0; i < rows.length; i++) {
    const h = headingAt(rows, i, p);
    if (!h) { if (out.length && rows[i].cells.some((c) => says(p, 'closing', c.s))) closed = true; continue; }
    const last = out.at(-1), unit = unitIn(h.words, p) ?? unitBefore(rows, i, p), shape = (t: { heads: Head[] }) => t.heads.map((x) => x.col).join();
    if (last) last.to = i;
    const goesOn = last && !closed && shape(last) === shape(h) && (!unit || unit === last.unit || !last.unit);
    out.push({ ...(goesOn ? last : unit ? { unit } : {}), heads: h.heads, from: h.next, to: rows.length, at: goesOn ? last.at : i });
    closed = false; i = h.next - 1;
  }
  return out;
}
const unitIn = (s: string, p: Pack): string | undefined => { for (const m of s.matchAll(/\(\s*(?:in\s+)?([A-Za-z]{2,3}\.?|[₹$€£])\s*\)/g)) { const c = currencyOf(m[1], p); if (c) return c; } return undefined; };
/** "Currency: USD" in the few rows above a heading. */
const unitBefore = (rows: Row[], i: number, p: Pack): string | undefined => {
  for (let k = i - 1; k >= Math.max(0, i - 8); k--) { const t = rows[k].cells.map((c) => c.s).join(' '); if (rows[k].cells.some((c) => says(p, 'currency', c.s))) { const c = t.split(/[^A-Za-z]+/).filter((w) => /^[A-Z]{3}$/.test(w)).find(isCurrency); if (c) return c; } }
  return undefined;
};

// ---- lines
const TIME = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?`;
const DATED = new RegExp(String.raw`^(${DATE})(?:[\s,|]+(?:at )?${TIME})?(?:\s+(.+))?$`, 'u');
/** A cell that opens with a day: the day, and what follows it when a bank prints them as one piece of text. */
function dated(s: string, p: Pack, near?: Day): { day: Day; rest?: string } | undefined {
  const m = DATED.exec(s), day = m && dayOfText(m[1], p.dates, near);
  return day ? { day, ...(m[2] ? { rest: m[2] } : {}) } : undefined;
}
interface Part extends Printed { all: string; page: number; y: number; h: number; own: boolean; leans?: true }               // all: the row as it is printed. own: its words stand on its own row. leans: it prints no day and takes the one above
/** Which column a cell is in. By what it looks like first, by where it stands second: figures line up on the right, words on the left, and headings do either. */
function columnFor(c: Cell, heads: Head[], unit: string, p: Pack, near?: Day): Column | undefined {
  const far = (h: Head) => Math.min(Math.abs(h.x - c.x), Math.abs(h.r - c.r), Math.abs((h.x + h.r - c.x - c.r) / 2)), best = (cols: Column[]) => heads.filter((h) => cols.includes(h.col)).map((h) => ({ h, d: far(h) })).sort((a, b) => a.d - b.d)[0];
  const over = (h: Head) => Math.min(h.r, c.r) - Math.max(h.x, c.x) > 0;
  const d = dated(c.s, p, near);
  if (d && !d.rest) { const b = best(['date', 'other']); if (b && (b.d < 60 || over(b.h))) return b.h.col; }
  if (figure(c.s, unit, p)) { const m = best(['debit', 'credit', 'amount', 'balance']); if (m && (m.d <= 48 || over(m.h))) return m.h.col; }
  const f = fold(c.s); if (known(p).out.has(f) || known(p).in.has(f)) { const m = best(['mark', 'debit', 'credit', 'amount', 'balance']); if (m && m.d <= 30) return m.h.col === 'mark' ? 'mark' : undefined; }
  const n = best(['date', 'text', 'ref', 'mark', 'other']); if (!n) return undefined;
  if (n.h.col === 'ref' && /^[\w/-]*\d[\w/-]*$/.test(c.s)) return 'ref';
  if (n.h.col === 'other' && over(n.h) && n.d < 12) return 'other';
  if (n.h.col === 'date' && !over(heads.find((h) => h.col === 'text')!) && n.d < 12) return 'other';     // a time, or a day of the week, under the date
  return 'text';
}

/** A day that does not exist, or two days on one line (paid and booked) that are more than six weeks apart. */
function odd(row: Row, p: Pack, near?: Day): boolean {
  const like = row.cells.filter((c) => /^\d{1,4}([-/.])\d{1,2}\1\d{2,4}$/.test(c.s)), days = like.flatMap((c) => dated(c.s, p, near)?.day ?? []).sort();
  return days.length < like.length || (days.length > 1 && Date.parse(days.at(-1)!) - Date.parse(days[0]) > 45 * 864e5);
}
/** "14/12/26 UPI-SWIGGY" is two cells that a bank printed as one. */
const apart = (c: Cell, p: Pack, near?: Day): Cell[] => { const d = dated(c.s, p, near); if (!d?.rest) return [c]; const cut = c.x + (c.r - c.x) * (1 - d.rest.length / c.s.length); return [{ x: c.x, r: cut, s: c.s.slice(0, c.s.length - d.rest.length).trim() }, { x: cut, r: c.r, s: d.rest }]; };

/** The printed lines of one table, wrapped words joined and rows cut by a page put back together. `lost`: rows with a day and no figure, as they are printed. */
export function linesOf(rows: Row[], parts: Table[], unit: string, p: Pack, near?: Day): { lines: Printed[]; lost: string[] } {
  const out: Part[] = [], loose: { page: number; y: number; h: number; x: number; words: string; ref: string; first: boolean }[] = []; let left = Infinity;
  for (const t of parts) {
    for (let i = t.from; i < t.to; i++) {
      const row = rows[i], all = row.cells.map((c) => c.s).join(' ');
      if (row.cells.some((c) => says(p, 'noise', c.s))) continue;
      const got: Partial<Record<Column, string[]>> = {}, part: Part = { all, page: row.page, y: row.y, h: row.h, own: false, words: '' }; let x = Infinity;
      for (const c of row.cells.flatMap((c) => apart(c, p, near))) {
        const col = columnFor(c, t.heads, unit, p, near); if (!col || col === 'other') continue; got[col] = [...(got[col] ?? []), c.s];
        if (col === 'text') x = Math.min(x, c.x);
        if (col === 'debit' || col === 'credit' || col === 'amount' || col === 'balance') {
          const f = figure(c.s, unit, p)!; if (col === 'balance') part.balance = f.way === 'out' ? -f.n : f.n; else if (col === 'debit') part.out = f.n; else if (col === 'credit') part.in = f.n; else part.plain = f;
        }
      }
      if (odd(row, p, near)) part.odd = true;
      part.words = (got.text ?? []).join(' '); part.own = !!part.words; if (got.ref) part.ref = got.ref.join('');
      if (got.mark && part.plain) { const m = fold(got.mark[0]); part.plain.way ??= known(p).out.has(m) ? 'out' : known(p).in.has(m) ? 'in' : undefined; }
      const money = part.out !== undefined || part.in !== undefined || part.plain !== undefined, say = part.words || all;
      if (says(p, 'closing', say) && !part.out && !part.in) break;
      if (says(p, 'opening', say) || says(p, 'forward', say) || (says(p, 'total', say) && !got.date)) continue;
      const day = got.date && dated(got.date[0], p, near)?.day; if (day) part.date = day;
      const last = out.at(-1);
      if (part.date) { out.push(part); left = Math.min(left, x); }
      else if (money) {
        // Cut by a page: the day and the words on one side, the figures on the other.
        if (last && !hasMoney(last) && last.balance === undefined) { const { date, words, ref } = last; Object.assign(last, part, { ...(last.odd || part.odd ? { odd: true } : {}), date, words: [words, part.words].filter(Boolean).join(' '), ref: ref ?? part.ref, own: last.own || part.own }); }
        // The day is printed once for several lines. Only a table with a balance may lean on that, because the balance proves it.
        else if (last && part.balance !== undefined && part.words) out.push({ ...part, date: last.date, leans: true });
      } else if (part.words || part.ref) loose.push({ page: row.page, y: row.y, h: row.h, x, words: part.words, ref: part.ref ?? '', first: i <= t.from + 2 || rows[i - 1]?.page !== row.page });
    }
  }
  const lines = out.filter(hasMoney);
  // A bank that prints one day twice running prints it on every line. Then a line without a day has lost it.
  if (out.some((l, i) => i > 0 && !l.leans && !out[i - 1].leans && l.date === out[i - 1].date)) for (const l of out) if (l.leans) l.odd = true;
  // Some banks print the day and the figures level with the middle of the words. Then words belong to the nearest line, and not always to the one above.
  const middle = lines.some((l) => !l.own && loose.some((w) => w.page === l.page && w.y < l.y && l.y - w.y < 1.6 * l.h));
  const before = new Map<Part, string[]>();
  for (const w of loose) {
    if (w.x !== Infinity && left !== Infinity && Math.abs(w.x - left) > 14 && !middle) continue;                       // a footer, not the end of a payee
    const same = lines.filter((l) => l.page === w.page), above = same.filter((l) => l.y <= w.y).at(-1), below = same.find((l) => l.y > w.y);
    let to = above;
    if (middle && below && (!above || below.y - w.y < w.y - above.y)) to = below;
    else if (!above && w.first) to = lines.filter((l) => l.page < w.page).at(-1);                                       // the rest of a payee, at the top of the next page
    if (!to || (to.page === w.page && Math.abs(to.y - w.y) > 5.5 * w.h)) continue;
    if (to === below) before.set(to, [...(before.get(to) ?? []), w.words]); else to.words = [to.words, w.words].filter(Boolean).join(' ');
    if (w.ref) to.ref = `${to.ref ?? ''}${w.ref}`;
  }
  for (const [l, w] of before) l.words = [...w, l.words].filter(Boolean).join(' ');
  return { lines: lines.map(({ page: _p, y: _y, h: _h, own: _o, leans: _l, all: _a, ...l }) => l), lost: out.filter((l) => !hasMoney(l)).map((l) => l.all) };
}
/** Rows that look like a payment wherever they stand: a day at one end, words, and something that ends like an amount. For a paper on which no line was read: such a row says that it is not a quiet month. */
export const unreadIn = (rows: Row[], p: Pack): string[] => rows.filter((r) => {
  const cells = r.cells.flatMap((c) => apart(c, p)), day = (c: Cell | undefined) => !!c && !!dated(c.s, p), rest = cells.filter((c) => !day(c)); if (!(day(cells[0]) || day(cells.at(-1))) || cells.some((c) => isLabel(c.s, p) || says(p, 'noise', c.s))) return false;
  return rest.some((c) => /\p{L}{3}/u.test(c.s)) && rest.some((c) => /\d[.,:;]\s?\d{2}(?!\d)/.test(c.s) && !new RegExp(`^${TIME}$`).test(c.s));
}).map((r) => r.cells.map((c) => c.s).join(' '));
const hasMoney = (l: Printed) => l.out !== undefined || l.in !== undefined || l.plain !== undefined;

// ---- labelled values: "Closing balance : 48,200.00", or the value to the right, or under it
/** Every value printed beside a label, in reading order, each once. */
/** A paper prints these once, or once for each account on it. With more different figures than this it was made to be hard to read, and it is not read. */
const FIGURES = 50, ONCE = new Set<Label>(['opening', 'closing', 'previousDue', 'totalDue', 'leastDue']);
export function labelled<T>(rows: Row[], label: Label, p: Pack, read: (s: string) => T | null): T[] {
  const out = new Map<string, T>();
  for (const [i, row] of rows.entries()) for (const [k, c] of row.cells.entries()) { const v = says(p, label, c.s) ? beside(rows, i, k, p, read) : null; if (v === null) continue; out.set(JSON.stringify(v), v); if (out.size > FIGURES && ONCE.has(label)) throw new Error('too many figures'); }
  return [...out.values()];
}
function beside<T>(rows: Row[], i: number, k: number, p: Pack, read: (s: string) => T | null): T | null {
  const row = rows[i], c = row.cells[k], colon = c.s.indexOf(':'), after = colon >= 0 ? c.s.slice(colon + 1) : /\s(?=[\d₹$€£(+-]|[A-Za-z]{2,3}\.?\s?\d)(.*)$/.exec(c.s)?.[1], same = after?.trim() ? read(after.trim()) : null;
  if (same !== null) return same;
  for (const right of row.cells.slice(k + 1)) { const v = read(right.s.replace(/^:\s*/, '')); if (v !== null) return v; if (isLabel(right.s, p)) break; }
  for (const under of rows.slice(i + 1, i + 4)) for (const u of under.page === row.page ? under.cells : []) if (Math.min(u.r, c.r) > Math.max(u.x, c.x)) { const v = read(u.s); if (v !== null) return v; }
  return null;
}
const isLabel = (s: string, p: Pack) => (Object.keys(p.labels) as Label[]).some((l) => l !== 'noise' && says(p, l, s));
