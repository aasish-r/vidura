// Turns the small day words a model (or the grammar) writes into a date. No model does calendar sums.
const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const iso = d => d.toISOString().slice(0, 10);
export function resolveDay(tok, now) {
  if (!tok) return '';
  const base = new Date(String(now).slice(0, 10) + 'T00:00:00Z'), add = n => { const d = new Date(base); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const t = tok.toLowerCase().trim(), today = base.getUTCDay();
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(t)) return t;
  if (t === 'today' || t === 'tonight') return add(0);
  if (t === 'tomorrow') return add(1);
  if (t === 'yesterday') return add(-1);
  let m = t.match(/^([+-]\d{1,3})d$/); if (m) return add(+m[1]);
  m = t.match(/^(last-|next-)?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/);
  if (m) {
    const w = WD.indexOf(m[2]);
    if (m[1] === 'last-') return add(-(((today - w + 7) % 7) || 7));
    const ahead = ((w - today + 7) % 7) || 7;
    // "next-mon" is the one in the next calendar week (weeks start on Monday)
    return add(m[1] === 'next-' ? ((8 - today) % 7 || 7) + ((w + 6) % 7) : ahead);
  }
  if (t === 'this-week' || t === 'next-week') return t;
  return null;
}
