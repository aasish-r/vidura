// Facts from mails to records. The other half, `mail.ts`, reads without a screen and without core; this half runs in the engine.
import { type Day, type Id, isThing, type Source, toCheck } from '@vidura/core';
import { past, sort } from './categories.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, leg, moves, total, type PaperKnown } from './draft.ts';
import { type Answers, bill, empty, fileLines, type Filing, home, oneEach } from './file.ts';
import type { MailFact } from './mail.ts';
import { POSTS } from './posts.ts';
import { nameOf } from './match.ts';
import { noise } from './noise.ts';
import { estimate } from './money.ts';
import type { Line } from './statement.ts';
import { alike, fold, tag } from './text.ts';

/** apart: told by a payment app alone. The bank tells of the same payment, so it is counted here and not filed twice. */
export type MailFiling = Filing & { apart: number; /** Which these are: the bank's own word may stand in the next piece of the same reading. */ alone: Id[]; /** From an account that is asked about first. */ held: Id[]; /** New entries that somebody has to look at. */ maybe: number };
type Entry = Extract<MailFact, { is: 'entry' }>;
/**
 * Facts from mails to records. Entries for accounts that are known are filed at once. An account nobody has confirmed is asked about, all of them together, and until
 * then nothing from it counts. A foreign amount is written with an estimate if the day's rate is there, and else in its own currency; the statement's own figure replaces it later.
 */
export function proposeMail(all: MailFact[], known: PaperKnown, answers: Answers = {}): MailFiling {
  const k: PaperKnown = { ...known, pack: { ...known.pack, issuers: POSTS.flatMap((p) => p.senders.map((x) => ({ ...x, words: [] }))) } }, out = { ...empty(), apart: 0, alone: [] as Id[], held: [] as Id[], maybe: 0 }, d = new Draft(k); oneEach(d);
  const odd = (f: MailFact) => (f.is === 'entry' ? f.line.day > addDays(k.today, 1) || f.line.day < addDays(k.today, -400) : 'day' in f && (f.day < addDays(k.today, -60) || f.day > addDays(k.today, 400)));   // a day that cannot be right is not used
  // Also when its record was taken back since: an Undo that lasts until the next reading, here or on another device, is none.
  const told = new Set([...k.s.recs.values()].flatMap((r) => ('role' in r ? [] : r.from ?? []).map((s) => s.id))), fresh = all.filter((f) => !told.has(f.id) && !k.s.forgotten.has(f.id)), facts = fresh.filter((f) => !odd(f)), seen = past(d);           // a mail read twice says nothing new
  const homes = new Map<string, Id | undefined>(), account = (f: Exclude<MailFact, { is: 'nothing' | 'unread' }>): Id | undefined => {
    const key = [f.on, f.issuer, f.home, f.ends].join('|'); if (!homes.has(key)) homes.set(key, home(d, { kind: f.on, unit: f.home, proof: 'none', from: k.today, to: k.today, lines: [], left: 0, issuer: f.issuer, ...(f.ends ? { ends: f.ends } : {}) }, answers, out, true));
    const at = homes.get(key); if (!at && out.needs.some((n) => n.kind === f.on && n.issuer === f.issuer && n.ends === f.ends && n.unit === f.home)) out.held.push(f.id); return at;
  };
  // What is certain first. What is only likely comes after it: it ticks off no bill and changes no figure, and where the same payment stands already it is that one.
  for (const maybe of [undefined, true as const]) for (const fs of Map.groupBy(facts.filter((f): f is Entry => f.is === 'entry' && !f.app && !!f.doubt === !!maybe), (f) => [f.on, f.issuer, f.home, f.ends].join('|')).values()) {
    fs.sort((a, b) => a.line.day.localeCompare(b.line.day) || (a.line.at ?? '').localeCompare(b.line.at ?? '') || a.id.localeCompare(b.id));
    const [at] = fs.map(account), unit = fs[0].home; if (!at) continue;
    const lines = new Map(fs.map((f) => {
      if (f.unit === unit) return [f.line, f.id] as const;
      const abroad = { n: f.line.n, unit: f.unit }, e = k.rates && estimate(abroad, unit, k.rates); return [{ ...f.line, n: e?.n ?? 0, foreign: abroad, about: true } as Line, f.id] as const;
    }));
    fileLines(d, at, [...lines.keys()], { id: (l) => lines.get(l)!, as: 'bank mail', unit, add: true, ...(maybe ? { maybe } : {}) }, seen, out);
  }
  for (const f of facts) if (f.is === 'entry' && f.app) { if (explains(d, f)) out.counts.agreed++; else { out.apart++; out.alone.push(f.id); } }
  for (const f of facts) {
    if (f.is !== 'coming' && f.is !== 'bill') continue; if (f.app) { out.apart++; continue; }
    const at = account(f), unit = f.home; if (!at || f.money.unit !== unit) continue; const src: Source = { id: f.id, as: 'bank mail', n: f.money.n, words: f.words };
    if (f.is === 'bill') bill(d, at, { n: f.money.n, by: f.day }, unit, src, addDays(f.day, -30)); else commit(d, at, f.payee, f.day, f.money.n, unit, src, seen);
  }
  out.counts.unread = fresh.filter((f) => f.is === 'unread' || odd(f)).length;
  const records = d.records(); return { ...out, records, maybe: records.filter((r) => !isThing(r) && toCheck(r)).length };
}
/** One more witness to a payment that a bank has told of: the same reference, or the only one of that sum on that day with that name. It changes no figure. */
function explains(d: Draft, f: Entry): boolean {
  const n = Math.abs(f.line.n), near = d.between(addDays(f.line.day, -3), addDays(f.line.day, 3)).filter((h) => h.act === 'do' && h.state === 'done' && !h.with && total(h, f.unit) === n), ref = f.line.ref;
  const same = ref ? near.filter((h) => h.from?.some((s) => s.ref === ref)) : [], alone = same.length ? same : near.filter((h) => h.when.day === f.line.day && alike(nameOf(d, h), f.line.payee, noise(d)) && !(ref && h.from?.some((s) => s.ref && s.ref !== ref))); if (alone.length !== 1) return false;
  d.set({ ...alone[0], from: [...(alone[0].from ?? []), { id: f.id, as: 'app', n, ...(ref ? { ref } : {}), words: f.line.words }] }); return true;
}
/** Something that will happen because someone has committed to it: the bank's notice before a debit, a shop's renewal date. Drawn below now, exact. */
function commit(d: Draft, account: Id, payee: string, day: Day, n: number | undefined, unit: string, src: Source, seen: ReturnType<typeof past>): void {
  const near = d.between(addDays(day, -5), addDays(day, 5)).filter((h) => alike(nameOf(d, h), payee, noise(d)) && h.act === 'do' && !h.with);
  if (near.some((h) => (h.from ?? []).some((s) => s.id === src.id) || (h.state === 'done' && total(h, unit) === n))) return;                    // told twice, or already paid
  const old = near.filter((h) => h.state === 'planned').sort((a, b) => gap(a.when.day, day) - gap(b.when.day, day))[0], to = sort(d, payee, unit, seen)?.line ?? d.line(UNSORTED, unit), effects = n ? moves(account, to, n, unit) : [];
  if (old) { const kept = old.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing))?.thing; d.set({ ...old, when: { ...old.when, day }, effects: n ? (leg(old, account, unit) === -n ? old.effects : moves(account, kept ?? to, n, unit)) : old.effects, from: [...(old.from ?? []), src] }); return; }
  d.set({ id: `coming:${tag([account, fold(payee), day].join('|'))}`, act: 'do', state: 'planned', ...d.base([src]), text: payee, when: { day }, effects });
}
