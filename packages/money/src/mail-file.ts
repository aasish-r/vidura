// Facts from mails to records. The other half, `mail.ts`, reads without a screen and without core; this half runs in the engine.
import type { Day, Id, Source } from '@vidura/core';
import { past, sort } from './categories.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, leg, moves, total, type PaperKnown } from './draft.ts';
import { type Answers, bill, empty, fileLines, type Filing, home } from './file.ts';
import type { MailFact } from './mail.ts';
import { nameOf } from './match.ts';
import { noise } from './noise.ts';
import { estimate } from './money.ts';
import type { Line } from './statement.ts';
import { alike, fold, tag } from './text.ts';

/**
 * Facts from mails to records. Entries for accounts that are known are filed at once. An account nobody has confirmed is asked about, all of them together, and until
 * then nothing from it counts. A foreign amount is written with an estimate if the day's rate is there; the statement's own figure replaces it later.
 */
export function proposeMail(all: MailFact[], k: PaperKnown, answers: Answers = {}): Filing {
  const out = empty(), d = new Draft(k), odd = (f: MailFact) => (f.is === 'entry' ? f.line.day > addDays(k.today, 1) || f.line.day < addDays(k.today, -400) : 'day' in f && (f.day < addDays(k.today, -60) || f.day > addDays(k.today, 400))), told = new Set([...k.s.haps()].flatMap((h) => (h.from ?? []).map((s) => s.id))), fresh = all.filter((f) => !told.has(f.id)), facts = fresh.filter((f) => !odd(f)),     // a mail read twice says nothing new, and a day that cannot be right is not used
    seen = past(d), unit = k.pack.unit;
  const account = (f: { issuer: string; ends?: string; on: 'account' | 'card' }): Id | undefined => home(d, { kind: f.on, unit, proof: 'none', from: k.today, to: k.today, lines: [], left: 0, issuer: f.issuer, ...(f.ends ? { ends: f.ends } : {}) }, answers, out, true);
  const groups = Map.groupBy(facts.filter((f) => f.is === 'entry'), (f) => `${f.on}|${f.issuer}|${f.ends ?? ''}`);
  for (const fs of groups.values()) {
    const at = account(fs[0]); if (!at) continue;
    const lines = new Map(fs.map((f) => {
      if (f.unit === unit) return [f.line, f.id] as const;
      const abroad = { n: f.line.n, unit: f.unit }, e = k.rates && estimate(abroad, unit, k.rates); return [{ ...f.line, n: e?.n ?? 0, foreign: abroad, about: true } as Line, f.id] as const;
    }));
    fileLines(d, at, [...lines.keys()], { id: (l) => lines.get(l)!, as: 'bank mail', unit, add: true }, seen, out);
  }
  for (const f of facts) {
    if (f.is !== 'coming' && f.is !== 'renews' && f.is !== 'bill') continue;
    const at = account(f); if (!at || (f.money && f.money.unit !== unit)) continue; const src: Source = { id: f.id, as: 'bank mail', ...(f.money ? { n: f.money.n } : {}), words: f.words };
    if (f.is === 'bill') { if (f.money) bill(d, at, { n: f.money.n, by: f.day }, unit, src, addDays(f.day, -30)); continue; }
    commit(d, at, f.payee, f.day, f.money?.n, unit, src, seen);
  }
  out.counts.unread = fresh.filter((f) => f.is === 'unread' || odd(f)).length;
  return { ...out, records: d.records() };
}
/** Something that will happen because someone has committed to it: the bank's notice before a debit, a shop's renewal date. Drawn below now, exact. */
function commit(d: Draft, account: Id, payee: string, day: Day, n: number | undefined, unit: string, src: Source, seen: ReturnType<typeof past>): void {
  const near = d.between(addDays(day, -5), addDays(day, 5)).filter((h) => alike(nameOf(d, h), payee, noise(d)) && h.act === 'do' && !h.with);
  if (near.some((h) => (h.from ?? []).some((s) => s.id === src.id) || (h.state === 'done' && total(h, unit) === n))) return;                    // told twice, or already paid
  const old = near.filter((h) => h.state === 'planned').sort((a, b) => gap(a.when.day, day) - gap(b.when.day, day))[0], to = sort(d, payee, unit, seen)?.line ?? d.line(UNSORTED, unit), effects = n ? moves(account, to, n, unit) : [];
  if (old) { const kept = old.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing))?.thing; d.set({ ...old, when: { ...old.when, day }, effects: n ? (leg(old, account, unit) === -n ? old.effects : moves(account, kept ?? to, n, unit)) : old.effects, from: [...(old.from ?? []), src] }); return; }
  d.set({ id: `coming:${tag([account, fold(payee), day].join('|'))}`, act: 'do', state: 'planned', ...d.base([src]), text: payee, when: { day }, effects });
}
