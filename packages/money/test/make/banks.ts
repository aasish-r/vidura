// Statements in the shapes banks print them, ugly ones included. Every bank, person and number here is invented.
import type { Day } from '@vidura/core';
import { digitsOf } from '../../src/money.ts';
import { writePdf, type Doc, type Lock, type Page, type Word } from './pdf-writer.ts';

export interface Tx { day: Day; n: number; words: string; ref?: string; at?: string }           // n signed from the account's side
export interface Account { unit?: string; opening: number; ends: string; holder?: string; from: Day; to: Day; txs: Tx[]; bank?: string }
export interface Card { previous: number; ends: string; holder?: string; from: Day; to: Day; by: Day; least?: number; txs: Tx[]; bank?: string }

const groups = (whole: string, style: 'in' | 'west') => (style === 'west' || whole.length <= 3 ? whole.replace(/\B(?=(\d{3})+$)/g, ',') : `${whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${whole.slice(-3)}`);
/** 184000 to "1,840.00", the way banks print it. Made from the digits, as the reader reads it. */
export function print(n: number, unit = 'INR', style: 'in' | 'west' = unit === 'INR' ? 'in' : 'west'): string {
  const d = digitsOf(unit), s = String(Math.abs(n)).padStart(d + 1, '0'); return groups(d ? s.slice(0, -d) : s, style) + (d ? `.${s.slice(-d)}` : '');
}
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const dmy = (d: Day, sep = '/', y = 2) => [d.slice(8), d.slice(5, 7), d.slice(4 - y, 4)].join(sep);
export const named = (d: Day) => `${d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

/** Words cut to a width, the way a printer wraps them. */
const wrap = (s: string, at: number): string[] => { const out: string[] = []; for (const w of s.split(' ')) { const last = out.at(-1); if (last !== undefined && last.length + w.length < at) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out; };

/** Puts rows on pages. `keep: false` lets a page end in the middle of a row. */
class Sheet {
  pages: Page[] = []; y = 0; bottom: number; head: (s: Sheet) => void;
  constructor(head: (s: Sheet) => void, bottom = 790) { this.head = head; this.bottom = bottom; this.turn(); }
  turn() { this.pages.push({ words: [] }); this.y = 40; this.head(this); }
  put(...w: Omit<Word, 'y'>[]) { this.pages.at(-1)!.words.push(...w.map((x) => ({ ...x, y: this.y }))); }
  down(by: number) { this.y += by; if (this.y > this.bottom) { const n = this.pages.length; this.pages.at(-1)!.words.push({ x: 36, y: this.bottom + 20, s: `Page ${n} of many`, size: 7 }); this.turn(); } }
}

export type Shape = 'lined' | 'reversed' | 'marked' | 'typewriter' | 'middle' | 'cut' | 'daily';
export const SHAPES: Shape[] = ['lined', 'reversed', 'marked', 'typewriter', 'middle', 'cut', 'daily'];
const top = (s: Sheet, a: Account, first: boolean) => {
  s.put({ x: 36, s: `${a.bank ?? 'SAMPLE BANK'}. INVENTED STATEMENT FOR TESTS.` }); s.y += 14;
  if (first) { s.put({ x: 36, s: `Name : ${a.holder ?? 'MEERA SAMPLE'}` }, { x: 330, s: `Account No : XXXXXXXX${a.ends}` }); s.y += 14; s.put({ x: 36, s: `Statement Period : ${dmy(a.from, '/', 4)} to ${dmy(a.to, '/', 4)}` }, { x: 330, s: `Currency : ${a.unit ?? 'INR'}` }); s.y += 20; }
};

/** The pages of one account, in one shape. `alter` changes a printed figure after the sums are made, to make a statement that lies. */
export function accountPages(a: Account, shape: Shape, alter?: (what: 'amount' | 'balance', i: number, n: number) => number): Page[] {
  const u = a.unit ?? 'INR', P = (n: number) => print(n, u), change = alter ?? ((_w, _i, n) => n); let run = a.opening;
  const rows = a.txs.map((t, i) => { run += t.n; return { ...t, amount: change('amount', i, Math.abs(t.n)), bal: change('balance', i, run) }; }), closing = run, signed = (n: number) => (n < 0 ? `-${P(n)}` : P(n)); let first = true;
  const R = (x: number, s: string) => ({ x, s, to: 'right' as const });
  if (shape === 'typewriter') {
    const pad = (s: string, n: number) => s.slice(0, n).padEnd(n), left = (s: string, n: number) => s.padStart(n);
    const s = new Sheet((q) => { top(q, a, first); first = false; q.put({ x: 36, s: `${pad('Date', 10)}${pad('Particulars', 34)}${pad('Chq.No.', 14)}${left('Withdrawals', 14)}${left('Deposits', 14)}${left('Balance', 16)}`, mono: true, size: 8 }); q.y += 12; });
    s.put({ x: 36, s: `${pad('', 10)}${pad('B/F', 34)}${pad('', 14)}${left('', 28)}${left(`${P(a.opening)}Cr`, 16)}`, mono: true, size: 8 }); s.down(11);
    for (const r of rows) { const [w, ...more] = wrap(r.words, 32); s.put({ x: 36, s: `${pad(dmy(r.day, '-'), 10)}${pad(w, 34)}${pad(r.ref ?? '', 14)}${left(r.n < 0 ? P(r.amount) : '', 14)}${left(r.n < 0 ? '' : P(r.amount), 14)}${left(`${P(r.bal)}${r.bal < 0 ? 'Dr' : 'Cr'}`, 16)}`, mono: true, size: 8 }); s.down(11); for (const m of more) { s.put({ x: 36, s: `${pad('', 10)}${m}`, mono: true, size: 8 }); s.down(11); } }
    s.y += 10; s.put({ x: 36, s: `Opening Balance : ${signed(a.opening)}` }, { x: 260, s: `Closing Balance : ${signed(closing)}` }); return s.pages;
  }
  if (shape === 'reversed') {   // columns from right to left, and the newest line first
    const s = new Sheet((q) => { top(q, a, first); if (first) { q.put({ x: 330, s: `Opening Balance : ${signed(a.opening)}` }, { x: 36, s: `Closing Balance : ${signed(closing)}` }); q.y += 16; } first = false; q.put(R(100, 'Balance'), R(175, 'Credit'), R(250, 'Debit'), { x: 275, s: 'Particulars' }, { x: 500, s: 'Txn Date' }); q.y += 16; });
    for (const r of [...rows].reverse()) { const [w, ...more] = wrap(r.words + (r.ref ? ` ${r.ref}` : ''), 38); s.put(R(100, signed(r.bal)), R(175, r.n < 0 ? '0.00' : P(r.amount)), R(250, r.n < 0 ? P(r.amount) : '0.00'), { x: 275, s: w }, { x: 500, s: named(r.day) }); for (const m of more) { s.y += 10; s.put({ x: 275, s: m }); } s.down(15); }
    return s.pages;
  }
  if (shape === 'marked') {   // one amount column, a DR or CR beside it, and a serial number
    const s = new Sheet((q) => { top(q, a, first); first = false; q.put({ x: 36, s: 'S.No' }, { x: 66, s: 'Transaction Date' }, { x: 150, s: 'Description' }, R(420, `Amount (${u})`), { x: 430, s: 'Dr / Cr' }, R(540, `Balance (${u})`)); q.y += 16; });
    s.put({ x: 150, s: 'Opening Balance' }, R(540, signed(a.opening))); s.down(15);
    rows.forEach((r, i) => { const [w, ...more] = wrap(r.words + (r.ref ? ` ${r.ref}` : ''), 42); s.put({ x: 36, s: String(i + 1) }, { x: 66, s: r.day }, { x: 150, s: w }, R(420, P(r.amount)), { x: 436, s: r.n < 0 ? 'DR' : 'CR' }, R(540, signed(r.bal))); for (const m of more) { s.y += 10; s.put({ x: 150, s: m }); } s.down(15); });
    s.put({ x: 150, s: 'Closing Balance' }, R(540, signed(closing))); return s.pages;
  }
  const cut = shape === 'cut', s = new Sheet((q) => {
    top(q, a, first); first = false;
    q.put({ x: 36, s: 'Date' }, { x: 90, s: 'Narration' }, { x: 275, s: 'Chq./Ref.No.' }, { x: 345, s: 'Value Dt' }, R(440, 'Withdrawal'), R(500, 'Deposit'), R(565, 'Closing')); q.y += 9; q.put(R(440, 'Amt.'), R(500, 'Amt.'), R(565, 'Balance')); q.y += 15;
  }, cut ? 330 : 790);
  rows.forEach((r, i) => {
    const w = wrap(r.words, 34), figures = [R(440, r.n < 0 ? P(r.amount) : ''), R(500, r.n < 0 ? '' : P(r.amount)), ...(shape === 'daily' && rows[i + 1]?.day === r.day ? [] : [R(565, signed(r.bal))])].filter((x) => x.s);
    const day = [{ x: 36, s: dmy(r.day) }, ...(r.ref ? [{ x: 275, s: r.ref }] : []), { x: 345, s: dmy(r.day) }];
    if (shape === 'middle') { const y = s.y; w.forEach((m, k) => { s.y = y + k * 10; s.put({ x: 90, s: m }); }); s.y = y + (w.length - 1) * 5; s.put(...day, ...figures); s.y = y + (w.length - 1) * 10; s.down(20); return; }
    if (cut && i % 3 === 1) { s.put(...day, { x: 90, s: w[0] }); s.y = 1000; s.down(0); s.put(...figures); for (const m of w.slice(1)) { s.y += 10; s.put({ x: 90, s: m }); } s.down(15); return; }   // the figures land on the next page
    s.put(...day, { x: 90, s: w[0] }, ...figures);
    if (cut && i % 3 === 2 && w.length > 1) { s.y = 1000; s.down(0); }                                                                                                                                     // the rest of the payee lands on the next page
    else if (w.length > 1) s.y += 10;
    w.slice(1).forEach((m, k) => { if (k) s.y += 10; s.put({ x: 90, s: m }); }); s.down(15);
  });
  s.y += 12; s.put({ x: 36, s: 'STATEMENT SUMMARY' }); s.y += 14;
  s.put({ x: 36, s: 'Opening Balance' }, { x: 160, s: 'Debits' }, { x: 260, s: 'Credits' }, { x: 380, s: 'Closing Balance' }); s.y += 12;                                          // headings, with the values under them
  s.put({ x: 36, s: signed(a.opening) }, { x: 160, s: P(rows.reduce((t, r) => t + Math.min(0, r.n), 0)) }, { x: 260, s: P(rows.reduce((t, r) => t + Math.max(0, r.n), 0)) }, { x: 380, s: signed(closing) });
  s.y += 30; s.put({ x: 36, s: 'This is a computer generated statement and needs no signature.', size: 7 });
  return s.pages;
}
export const accountPdf = (a: Account, shape: Shape = 'lined', o: Omit<Doc, 'pages'> & { alter?: Parameters<typeof accountPages>[2] } = {}) => { const { alter, ...doc } = o; return writePdf({ pages: accountPages(a, shape, alter), ...doc }); };

/** A card statement: a box of totals, then lines with "Cr" on what came back. Purchases abroad print their own currency too. */
export function cardPdf(c: Card, o: Omit<Doc, 'pages'> & { alter?: (i: number, n: number) => number } = {}): Uint8Array {
  const { alter, ...doc } = o, total = c.previous - c.txs.reduce((t, x) => t + x.n, 0), P = (n: number) => print(n), R = (x: number, s: string) => ({ x, s, to: 'right' as const }), cr = (n: number) => (n < 0 ? `${P(n)} Cr` : P(n)); let first = true;
  const s = new Sheet((q) => {
    q.put({ x: 36, s: `${c.bank ?? 'SAMPLE BANK'} CREDIT CARD. INVENTED STATEMENT FOR TESTS.` }); q.y += 14;
    if (first) {
      first = false; q.put({ x: 36, s: `Name : ${c.holder ?? 'MEERA SAMPLE'}` }, { x: 330, s: `Card Number : XXXX XXXX XXXX ${c.ends}` }); q.y += 14; q.put({ x: 36, s: `Statement Period : ${named(c.from)} - ${named(c.to)}` }); q.y += 20;
      q.put({ x: 36, s: 'Previous Balance' }, { x: 190, s: 'Total Amount Due' }, { x: 330, s: 'Minimum Amount Due' }, { x: 470, s: 'Payment Due Date' }); q.y += 13; q.put({ x: 36, s: `Rs. ${cr(c.previous)}` }, { x: 190, s: `Rs. ${cr(total)}` }, { x: 330, s: `Rs. ${P(c.least ?? Math.max(0, Math.round(total / 20)))}` }, { x: 470, s: named(c.by) }); q.y += 26;
    }
    q.put({ x: 36, s: 'Date' }, { x: 120, s: 'Transaction Description' }, R(540, 'Amount (Rs.)')); q.y += 16;
  });
  c.txs.forEach((t, i) => { const [w, ...more] = wrap(t.words, 60); s.put({ x: 36, s: dmy(t.day, '/', 4) }, { x: 120, s: w }, R(540, `${P(alter ? alter(i, Math.abs(t.n)) : t.n)}${t.n > 0 ? ' Cr' : ''}`)); for (const m of more) { s.y += 10; s.put({ x: 120, s: m }); } s.down(15); });
  s.y += 10; s.put({ x: 36, s: 'Page 1 of 1. Reward points are listed on the website.', size: 7 });
  return writePdf({ pages: s.pages, ...doc });
}

/** A payment app's own statement: a block of three lines for each payment, and its own totals at the top. */
export function appPdf(a: { from: Day; to: Day; ends: string; txs: (Tx & { who: string })[]; totals?: false; lock?: Lock }): Uint8Array {
  const sum = (way: number) => print(a.txs.filter((t) => Math.sign(t.n) === way).reduce((x, t) => x + t.n, 0)); let first = true;
  const s = new Sheet((q) => { if (first) { first = false; q.put({ x: 36, s: 'Transaction statement. Invented for tests.' }); q.y += 14; q.put({ x: 36, s: `Statement period ${named(a.from)} - ${named(a.to)}` }); q.y += 14; if (a.totals !== false) { q.put({ x: 36, s: 'Sent' }, { x: 200, s: 'Received' }); q.y += 12; q.put({ x: 36, s: `₹${sum(-1)}` }, { x: 200, s: `₹${sum(1)}` }); q.y += 20; } } q.put({ x: 36, s: 'Date & time' }, { x: 150, s: 'Transaction details' }, { x: 540, s: 'Amount', to: 'right' }); q.y += 18; });
  for (const t of a.txs) {
    if (s.y > 750) { s.y = 1000; s.down(0); }
    s.put({ x: 36, s: named(t.day).replace(/ (\d{4})$/, ', $1') }, { x: 150, s: `${t.n < 0 ? 'Paid to' : 'Received from'} ${t.who}` }, { x: 540, s: `₹${print(t.n)}`, to: 'right' }); s.y += 12;
    s.put({ x: 36, s: '08:42 PM', size: 8 }, { x: 150, s: `UPI Transaction ID: ${t.ref}`, size: 8 }); s.y += 12; s.put({ x: 150, s: `${t.n < 0 ? 'Paid by' : 'Paid to'} Sample Bank ${a.ends}`, size: 8 }); s.down(20);
  }
  return writePdf({ pages: s.pages, ...(a.lock ? { lock: a.lock } : {}) });
}

/** A German account: decimal comma, points in dates, one amount column with S and H, umlauts. */
export function germanPdf(a: Account): Uint8Array {
  const P = (n: number) => print(n, 'EUR').replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')), R = (x: number, s: string) => ({ x, s, to: 'right' as const }), way = (n: number) => (n < 0 ? ' S' : ' H'); let run = a.opening;
  const s = new Sheet((q) => { q.put({ x: 36, s: 'MUSTERBANK. ERFUNDENER KONTOAUSZUG FÜR TESTS.' }); q.y += 14; q.put({ x: 36, s: `IBAN: DE00 0000 0000 0000 00${a.ends.slice(0, 2)} ${a.ends.slice(2)}` }); q.y += 14; q.put({ x: 36, s: `Zeitraum: ${dmy(a.from, '.', 4)} - ${dmy(a.to, '.', 4)}` }); q.y += 20; q.put({ x: 36, s: 'Buchungstag' }, { x: 130, s: 'Verwendungszweck' }, R(430, 'Betrag'), R(540, 'Saldo')); q.y += 16; });
  s.put({ x: 130, s: 'Alter Saldo' }, R(540, P(a.opening) + way(a.opening))); s.down(15);
  for (const t of a.txs) { run += t.n; s.put({ x: 36, s: dmy(t.day, '.', 4) }, { x: 130, s: t.words }, R(430, P(t.n) + way(t.n)), R(540, P(run) + way(run))); s.down(15); }
  s.put({ x: 130, s: 'Neuer Saldo' }, R(540, P(run) + way(run))); return writePdf({ pages: s.pages });
}
