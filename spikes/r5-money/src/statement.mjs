import { parseMinor } from './money.mjs';
// Columns are found from the header words, not from fixed positions. A statement is accepted only if it adds up:
// every running balance must equal the one before it plus credit minus debit, and end at the closing balance.
const HEAD = { date: /^(txn )?date$/i, text: /narration|description|details|particulars/i, ref: /ref/i, debit: /withdrawal|debit/i, credit: /deposit|credit/i, balance: /balance/i };
const DATE = /^(\d{2})[/-](\d{2})[/-](\d{2}|\d{4})$/;

export function readAccountStatement(rows, cur = 'INR') {
  const h = rows.findIndex((r) => ['date', 'debit', 'credit', 'balance'].every((k) => r.cells.some((c) => HEAD[k].test(c.s))));
  if (h < 0) return { ok: false, reason: 'no-header' };
  const cols = Object.entries(HEAD).map(([k, re]) => [k, rows[h].cells.find((c) => re.test(c.s))]).filter(([, c]) => c);
  // Amounts are right-aligned, words left-aligned; so compare whichever edge is nearer.
  const near = (c) => cols.reduce((b, [k, q]) => { const d = Math.min(Math.abs(q.x - c.x), Math.abs(q.r - c.r)); return d < b[1] ? [k, d] : b; }, [null, 1e9])[0];
  const lines = []; let opening = null, closing = null;
  for (const r of rows) {
    const t = r.cells.map((c) => c.s).join(' ');
    let m;
    if ((m = /opening balance\s*:?\s*([\d,]+\.\d{2})/i.exec(t))) opening = parseMinor(m[1], cur);
    if ((m = /closing balance\s*:?\s*([\d,]+\.\d{2})/i.exec(t))) closing = parseMinor(m[1], cur);
  }
  for (const r of rows.slice(h + 1)) {
    const cell = {}; for (const c of r.cells) { const k = near(c); if (k) cell[k] = cell[k] ? `${cell[k]} ${c.s}` : c.s; }
    const d = DATE.exec(cell.date ?? '');
    if (d) lines.push({ date: `${d[3].length === 2 ? '20' + d[3] : d[3]}-${d[2]}-${d[1]}`, text: cell.text ?? '', ref: cell.ref ?? null,
      minor: cell.debit ? -parseMinor(cell.debit, cur) : cell.credit ? parseMinor(cell.credit, cur) : null, balance: cell.balance ? parseMinor(cell.balance, cur) : null });
    else if (lines.length && r.cells.length === 1 && cell.text && !/balance|page|\*/i.test(cell.text)) lines.at(-1).text += ' ' + cell.text; // wrapped narration
  }
  let bal = opening; const bad = [];
  lines.forEach((l, i) => { if (bal === null || l.minor === null || bal + l.minor !== l.balance) bad.push(i); bal = l.balance; });
  const ok = lines.length > 0 && bad.length === 0 && bal === closing;
  return { ok, reason: ok ? null : 'does-not-add-up', opening, closing, lines, bad };
}
