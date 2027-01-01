// Facts from mails to records. The other half, `mail.ts`, reads without a screen and without core; this half runs in the engine.
import { type Day, type Id, isThing, type Source, toCheck } from '@vidura/core';
import { past, sort } from './categories.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, leg, moves, total, type PaperKnown } from './draft.ts';
import { type Answers, bill, empty, fileLines, type Filing, oneEach } from './file.ts';
import type { MailFact } from './mail.ts';
import { answered, cardBills, ownMoves, unanswered } from './own.ts';
import { sortNames } from './names.ts';
import { POSTS } from './posts.ts';
import { nameOf } from './match.ts';
import { noise } from './noise.ts';
import { estimate } from './money.ts';
import type { Line } from './statement.ts';
import { alike, fold, tag } from './text.ts';
import { accountOf, type Group, groupOf, keyOf, type Loose } from './whose.ts';

/** apart: told by a payment app alone. The bank tells of the same payment, so it is counted here and not filed twice. */
export type MailFiling = Filing & { apart: number; /** Which these are: the bank's own word may stand in the next piece of the same reading. */ alone: Id[]; /** From an account that is asked about first. */ held: Id[]; /** New entries that somebody has to look at. */ maybe: number; /** Accounts that were made. */ made: Id[]; banks: Record<Id, string>; /** Where payments went whose mails name no number, or by an answer, by its key. */ loose: Record<string, Loose> };
/** `more`: the reading goes on. `banks`: which bank an account is at. `again`: what the person wants to answer anew: asked while there is no answer, and then what was filed moves. */
export interface MailWith { more?: boolean; banks?: Record<Id, string>; again?: (Loose & { was?: Id[] })[]; /** What the person says of a place under their own name: `own`, `invest`, `other`, an account, or `again`: it is asked anew. */ place?: { id: Id; is: string } }
type Entry = Extract<MailFact, { is: 'entry' }>;
/**
 * Facts from mails to records. Whose account it is, whose.ts says: one that is new here is made, and where that is open the person is asked, and until then nothing from it counts. A foreign amount is written with an estimate if the day's rate is there, and else in its own currency; the statement's own figure replaces it later.
 */
export function proposeMail(all: MailFact[], known: PaperKnown, answers: Answers = {}, o: MailWith = {}): MailFiling {
  const k: PaperKnown = { ...known, pack: { ...known.pack, issuers: POSTS.flatMap((p) => p.senders.map((x) => ({ ...x, words: [] }))) } }, out = { ...empty(), apart: 0, alone: [] as Id[], held: [] as Id[], maybe: 0, made: [] as Id[], banks: { ...o.banks }, loose: {} as Record<string, Loose> }, d = new Draft(k); oneEach(d);
  const odd = (f: MailFact) => (f.is === 'entry' ? f.line.day > addDays(k.today, 1) || f.line.day < addDays(k.today, -400) : 'day' in f && (f.day < addDays(k.today, -60) || f.day > addDays(k.today, 400)));   // a day that cannot be right is not used
  // Also when its record was taken back since: an Undo that lasts until the next reading, here or on another device, is none.
  const told = new Set([...k.s.recs.values()].flatMap((r) => ('role' in r ? [] : r.from ?? []).map((s) => s.id))), fresh = all.filter((f) => !told.has(f.id) && !k.s.forgotten.has(f.id)), facts = fresh.filter((f) => !odd(f)), seen = past(d);           // a mail read twice says nothing new
  // Every account first, the ones with a number before those without: what the one shows, the other can use.
  const groups = new Map<string, { g: Group; fs: Exclude<MailFact, { is: 'nothing' | 'unread' }>[]; at?: Id | 'waits' | undefined }>(); for (const f of facts) if (f.is !== 'nothing' && f.is !== 'unread' && !f.app) { const g = groupOf(f), key = keyOf(g), had = groups.get(key); if (had) had.fs.push(f); else groups.set(key, { g, fs: [f] }); }
  const knows = (g: Group) => [...d.things('line')].some((t) => t.ends?.includes(g.ends ?? '')), order = (g: Group) => (g.ends ? knows(g) ? 0 : 1 : 2);
  for (const [key, x] of [...groups].sort(([a, x], [b, y]) => order(x.g) - order(y.g) || a.localeCompare(b))) {
    const { g, fs } = x, of = fs.map((f) => f.id), rivals = !!g.ends && [...groups.values()].some((y) => y !== x && y.g.ends && y.g.ends !== g.ends && y.g.on === g.on && y.g.issuer === g.issuer && y.g.unit === g.unit && !knows(y.g));
    x.at = accountOf(d, g, { answers, out, banks: out.banks, lines: fs.flatMap((f) => (f.is === 'entry' && f.unit === g.unit ? [f.line] : [])), of, rivals, ...(o.more ? { more: true } : {}) });
    if (x.at === 'waits') out.held.push(...of); else if (x.at && (!g.ends || answers[key])) out.loose[key] = { g, at: x.at, of };
  }
  const account = (f: Exclude<MailFact, { is: 'nothing' | 'unread' }>): Id | undefined => { const at = groups.get(keyOf(groupOf(f)))?.at; return at === 'waits' ? undefined : at; };
  // What is certain first. What is only likely comes after it: it ticks off no bill and changes no figure, and where the same payment stands already it is that one.
  for (const maybe of [undefined, true as const]) for (const fs of Map.groupBy(facts.filter((f): f is Entry => f.is === 'entry' && !f.app && !!f.doubt === !!maybe), (f) => keyOf(groupOf(f))).values()) {
    fs.sort((a, b) => a.line.day.localeCompare(b.line.day) || (a.line.at ?? '').localeCompare(b.line.at ?? '') || a.id.localeCompare(b.id));
    const at = account(fs[0]), unit = fs[0].home; if (!at) continue;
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
  for (const x of o.again ?? []) changed(d, x, { answers, out });
  const place = o.place && d.thing(o.place.id), said = place && (o.place!.is === 'again' ? unanswered(place) : answered(d, place, o.place!.is)); if (said) d.set(said);
  ownMoves(d); cardBills(d); sortNames(d);
  out.made = out.accounts.flatMap((x) => (x.isNew ? [x.id] : []));
  out.counts.unread = fresh.filter((f) => f.is === 'unread' || odd(f)).length;
  const records = d.records(); return { ...out, records, maybe: records.filter((r) => !isThing(r) && toCheck(r)).length };
}
/** The person answers anew whose account some payments were. Until they do they stay where they are, and then they move, or go where they are not theirs. */
function changed(d: Draft, x: Loose & { was?: Id[] }, { answers, out }: { answers: Answers; out: MailFiling }): void {
  const key = keyOf(x.g), t = d.thing(x.at), ask = { answers, out, banks: out.banks, lines: [], of: x.of }; if (!answers[key]) { accountOf(d, x.g, { ...ask, anew: true }); return; }
  // Its number came to that account by the answer that is changed now.
  if (x.g.ends && t && answers[key] !== x.at) d.set({ ...t, ends: (t.ends ?? []).filter((e) => e !== x.g.ends) });
  const to = accountOf(d, x.g, ask), ids = new Set(x.of); if (to === 'waits') return; if (to) out.loose[key] = { g: x.g, at: to, of: x.of };
  for (const h of [...d.k.s.haps()]) {
    if (!h.from?.some((s) => ids.has(s.id))) continue; const on = [x.at, ...x.was ?? []].find((id) => h.effects.some((e) => e.thing === id)); if (!on || on === to) continue;
    if (to) d.set({ ...h, effects: h.effects.map((e) => (e.thing === on ? { ...e, thing: to } : e)) }); else if (h.via === 'read' && h.from.every((s) => ids.has(s.id))) d.drop(h.id);
  }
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
