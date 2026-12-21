// One happening, several witnesses. Rank decides field by field: what a bank can see, the bank says; what only she knows, she says.
const RANK = { statement: 3, alert: 2, shop: 1, said: 0 };
const dayN = (d) => Date.parse(d + 'T00:00:00Z') / 864e5;
const words = (s) => new Set((s ?? '').toLowerCase().replace(/upi|sample|payment|ltd|limited|pvt|india/g, ' ').split(/[^a-z]+/).filter((w) => w.length > 2));
const alike = (a, b) => { const A = words(a), B = words(b); for (const w of A) for (const v of B) if (w.startsWith(v) || v.startsWith(w)) return true; return false; };

// Speech rounds: "600" can be 612.40, "1200" can be 1,184. A figure said with paise or odd rupees is taken as exact to 1%.
export function saidFits(said, real) {
  const r = Math.abs(said) / 100, step = r % 1000 === 0 ? 500 : r % 100 === 0 ? 50 : r % 50 === 0 ? 25 : r % 10 === 0 ? 5 : 1;
  return Math.sign(said) === Math.sign(real) && Math.abs(said - real) <= Math.min(step * 100, Math.max(100, Math.abs(real) * 0.1));
}
export function same(a, b) { // 'yes' | 'maybe' | 'no'
  if (a.ref && b.ref) return a.ref === b.ref && Math.abs(a.minor) === Math.abs(b.minor) ? 'yes' : 'no';
  if (a.cur !== b.cur || Math.sign(a.minor) !== Math.sign(b.minor)) return 'no';
  const gap = Math.abs(dayN(a.date) - dayN(b.date)), said = a.source === 'said' ? a : b.source === 'said' ? b : null, other = said === a ? b : a;
  if (said) {
    if (/\bcash\b/i.test(said.payee ?? '')) return 'no'; // cash she mentions can never be a card or bank entry
    if (gap > 1 || !saidFits(said.minor, other.minor)) return 'no';
    return alike(said.payee, other.payee) || said.minor === other.minor ? 'yes' : 'maybe';
  }
  if (a.acct && b.acct && a.acct !== b.acct) return 'no';
  if (a.source === b.source || a.minor !== b.minor || gap > 5) return 'no'; // two lines of one statement are two happenings
  return alike(a.payee, b.payee) ? 'yes' : gap <= 1 ? 'maybe' : 'no';
}
export function join(seen) {
  const out = [];
  for (const s of [...seen].sort((a, b) => RANK[b.source] - RANK[a.source])) {
    // One witness per source, closest day first, so two equal teas on one day stay two teas.
    const free = out.filter((h) => !h.from.some((f) => f.source === s.source));
    const pick = (want) => free.filter((h) => h.from.some((f) => same(f, s) === want)).sort((x, y) => Math.abs(dayN(x.date) - dayN(s.date)) - Math.abs(dayN(y.date) - dayN(s.date)));
    const yes = pick('yes'), maybe = yes.length ? [] : pick('maybe');
    const h = yes[0] ?? (maybe.length === 1 ? maybe[0] : null);
    if (!h) { out.push({ ...s, from: [s], category: s.category ?? null, purpose: s.purpose ?? null }); continue; }
    h.from.push(s);
    h.payee ??= s.payee; h.time ??= s.time; h.acct ??= s.acct;
    if (s.source === 'said') { // hers to say: what it was for. Not hers: how much.
      h.category = s.category ?? h.category; h.purpose = s.purpose ?? h.purpose;
      if (s.minor !== h.minor) h.told = `${s.minor}`;
    }
  }
  return out;
}

// Effects: a happening lands on things. Only a real outflow lands on the spending line.
export function effects(e, own) {
  const from = { on: `account:${e.acct}`, minor: e.minor };
  const t = `${e.payee ?? ''}`.toLowerCase();
  const card = own.cards.find((c) => /credit card/.test(t) && t.includes(c));
  if (e.kind === 'card-payment') return [{ on: `owe:card:${e.acct}`, minor: e.minor }];
  if (card) return [from, { on: `owe:card:${card}`, minor: -e.minor }];
  if (/\batm\b|cash wdl/.test(t)) return [from, { on: 'cash', minor: -e.minor }];
  const mine = own.accounts.find((a) => a !== e.acct && t.includes(a));
  if (mine) return [from, { on: `account:${mine}`, minor: -e.minor }];
  const saved = own.saves.find((s) => t.includes(s.match));
  if (saved) return [from, { on: `saved:${saved.name}`, minor: -e.minor }];
  const loan = own.loans.find((l) => t.includes(l.match));
  if (loan) return [from, { on: `paid:loan:${loan.name}`, minor: -e.minor }];
  return [from, { on: 'spending', minor: -e.minor, category: e.category ?? null }]; // a refund is the same effect with the sign turned
}
