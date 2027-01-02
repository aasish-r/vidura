// One answer about a name sorts every payment to it, earlier and later ones (docs/decisions/280). The answer is a record, and each payment that it sorted leans on it, so that it can be changed and a payment sorted by hand is told apart.
// Two payments are to one name only where that is certain: the same address of payment, or the same words. Nothing here guesses who somebody is, and nothing leaves the device.
import { addDays, type Day, type Effect, EVENED, type Happening, type Id, type Thing, toCheck } from '@vidura/core';
import { cleanName } from './clean-name.ts';
import { balanceOf, type Draft } from './draft.ts';
import { owedBy } from './categories.ts';
import { digitsOf } from './money.ts';
import { noise } from './noise.ts';
import { isPlace, nameFits, placeIn } from './own.ts';
import { LINES, type LineId } from './pack.ts';
import { byHand, byName, idOf, isPayee } from './payee-id.ts';
import { POSTS } from './posts.ts';
import { fold, telling } from './text.ts';
import { UNSORTED } from './unsorted.ts';

/** A skipped name is not asked about by itself for so many days. */
export const SKIPPED = 90;
/** Somebody who was not paid for so long is not worth a question. */
const LATELY = 90;
/** Nor is less than this, all payments to one name together: some hundreds of rupees, and some tens where a dinner costs some tens. */
export const floorOf = (unit: string): number => (['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'SGD', 'CHF'].includes(unit) ? 20 : 500) * 10 ** digitsOf(unit);
/** Words in a name that say that it is a business. Without one nothing is concluded. */
const SHOP = /(?<!\p{L})(?:stores?|shop|mart|traders?|enterprises?|agenc(?:y|ies)|pvt|ltd|limited|llp|inc|gmbh|hotel|caf[eé]|bazaa?r|market|medicals?|electronics|hardware|services?|motors|textiles|bakers|sweets|company|corporation|school|college|hospital|clinic|salon|gym)(?!\p{L})/iu;

// ---- which payments are to one name
interface To { h: Happening; unit: string; name: string; /** How an earlier reader wrote it, where that was another. An answer may be kept under it. */ old?: string; first: string; whole?: string; end?: string }
const WHOLE = /(?<![\p{L}\d._*•-])([\p{L}\d._-]{3,60})@([a-z][a-z\d]{1,30})(?![\p{L}\d.-]*\.\p{L}|[\p{L}\d-])/iu;
const senders = new WeakMap<object, ReadonlySet<string>>();
const banks = (d: Draft): ReadonlySet<string> => { const had = senders.get(d.k.pack); if (had) return had; const all = new Set(POSTS.flatMap((p) => p.senders.map((x) => telling(x.name, noise(d)).join(' ') || fold(x.name)))); senders.set(d.k.pack, all); return all; };
/** A record that changes is a new one, so what was read in it holds as long as it is there. With years of payments a page would wait for it otherwise. */
const known = new WeakMap<Happening, { ends: string; to: To | undefined }>();
function payee(d: Draft, h: Happening, none: ReadonlySet<string>): To | undefined {
  const ends = h.effects.map((e) => d.thing(e.thing)?.ends ?? '').join(), had = known.get(h); if (had?.ends === ends) return had.to; const to = read(d, h, none); known.set(h, { ends, to }); return to;
}
/** Whom a payment went to, as its witnesses print it. Nothing where the bank named nobody: then its own name stands there, and that is no payee. */
function read(d: Draft, h: Happening, none: ReadonlySet<string>): To | undefined {
  const text = cleanName(h.text ?? ''), name = fold(text), old = fold(h.text ?? ''), words = telling(text, noise(d)), leg = h.effects.find((e) => e.kind === 'moves' && e.unit); if (!leg || !name || !words.length || none.has(words.join(' ')) || h.act !== 'do' || h.with) return undefined;
  const mine = h.effects.flatMap((e) => (e.kind === 'moves' ? d.thing(e.thing)?.ends ?? [] : [])), base = { h, unit: leg.unit!, name, ...(old === name ? {} : { old }), first: words[0] };
  for (const s of [...h.from ?? []].sort((a, b) => Number(b.as === 'bank mail') - Number(a.as === 'bank mail'))) {
    if (!s.words || s.as === 'said' || s.as === 'note') continue; const at = s.as === 'bank mail' ? WHOLE.exec(s.words) : null, hidden = at && /^x{2,}/i.test(at[1]), end = placeIn(s.words, mine); if (!end || (!mine.length && !end.includes('@'))) continue;
    return { ...base, end, ...(at && !hidden ? { whole: `${at[1]}@${at[2]}`.toLowerCase() } : {}) };
  }
  return base;
}
/** All payments, and under which keys each is known, the surest first. A hidden address or none at all goes with a whole one only where there is a single one that it can be. */
class Names {
  readonly all: To[]; private wholes = new Map<string, Set<string>>(); private places = new Map<string, Set<string>>(); private sure = new Set<string>(); private olds = new Map<string, Set<string>>();
  constructor(d: Draft) {
    const none = banks(d); this.all = d.between(addDays(d.k.today, -460), addDays(d.k.today, 60)).flatMap((h) => payee(d, h, none) ?? []); const put = (m: Map<string, Set<string>>, k: string, v: string) => { const s = m.get(k); if (s) s.add(v); else m.set(k, new Set([v])); };
    for (const t of this.all) if (t.old) put(this.olds, t.name, t.old);
    for (const t of this.all) if (t.whole) { put(this.wholes, `${t.end}|${t.name}`, t.whole); this.sure.add(t.whole); }
    for (const t of this.all) if (t.end) { const w = this.wholes.get(`${t.end}|${t.name}`); put(this.places, t.name, t.whole ?? (w?.size === 1 ? [...w][0] : t.end)); }
  }
  keys(t: To): [string, ...string[]] {
    const e = `${t.end}|${t.name}`, w = t.end ? this.wholes.get(e) : undefined, p = this.places.get(t.name), only = (p?.size ?? 0) <= 1, one = t.whole ?? (w?.size === 1 ? [...w][0] : !t.end && p?.size === 1 ? [...p][0] : undefined), out: string[] = [];
    // Different names at one address may be one that takes money for many: they have to share their first word.
    if (one) out.push(`${one}|${this.sure.has(one) ? t.first : t.name}`);
    if (t.end && (w?.size ?? 0) <= 1) out.push(e); if (only) out.push(`|${t.name}`); if (!out.length) out.push(`?${t.end ?? ''}|${t.name}`);
    // What was answered under the name as it was written before still holds, for these payments and for later ones.
    for (const k of [...out]) for (const o of this.olds.get(t.name) ?? []) if (k.endsWith(`|${t.name}`)) out.push(`${k.slice(0, -t.name.length)}${o}`);
    return [...new Set(out)].map((k) => `${k}|${t.unit}`) as [string, ...string[]];
  }
  /** Does another payee go by the same name? Then it has to be said which one is meant. */
  twice(t: To): boolean { return (this.places.get(t.name)?.size ?? 0) > 1; }
}
/** The answer that a payment falls under. */
const answerTo = (d: Draft, keys: string[]): Thing | undefined => keys.map((k) => d.thing(idOf(d, k))).find((t) => t?.serves && t.state !== 'dropped' && d.isSpend(t.serves));

const isLoose = (d: Draft, h: Happening): Effect | undefined => h.effects.find((e) => e.kind === 'moves' && !!e.unit && e.thing === d.find(UNSORTED, e.unit));
/** The kind it is of moves to that line, and it leans on the answer. */
const onto = (d: Draft, h: Happening, to: Id, by: Id): Happening => ({ ...h, effects: [...byHand(h.effects).map((e) => (e.kind === 'moves' && (byName(h.effects) ? d.isSpend(e.thing) : e === isLoose(d, h) || (!isLoose(d, h) && d.isSpend(e.thing))) ? { ...e, thing: to } : e)), { thing: by, kind: 'uses' as const }] });

/** Payments that came in go where their name was sorted. Those that were sorted by likeness to another shop too, because the very name says more. Nothing else that stands on a line is touched. */
export function sortNames(d: Draft): void {
  if (![...d.things('service')].some((t) => isPayee(t.id) && t.serves)) return;
  const names = new Names(d), hand = handed(d);
  for (const t of names.all) {
    const h = d.get(t.h.id) as Happening, link = byName(h.effects), mine = hand.get(h.id);
    // Two devices had not met: on one it was sorted by hand, on the other by its name. The hand counts.
    if (link && mine) { d.set({ ...h, effects: byHand(h.effects).map((e) => (e.kind === 'moves' && d.isSpend(e.thing) ? { ...e, thing: mine } : e)) }); continue; }
    const by = answerTo(d, names.keys(t)) ?? (link ? d.thing(link) : undefined), spend = h.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)); if (!by?.serves || !spend.length || h.effects.some((e) => e.kind === 'uses' && isPlace(e.thing))) continue;
    const fresh = !d.k.s.get(h.id) && spend.length === 1 && spend[0].n! > 0 && h.via === 'read'; if (!(link ? spend.some((e) => e.thing !== by.serves) : isLoose(d, h) || (fresh && ![d.find('charges', t.unit), d.find('card-bills', t.unit)].includes(spend[0].thing)))) continue;
    d.set(onto(d, h, by.serves, by.id));
  }
}
/** What somebody sorted by hand lately, and did not take back: a line in the place of another, in a change that no paper and no mail wrote. */
function handed(d: Draft): Map<Id, Id> {
  const out = new Map<Id, Id>(), { s } = d.k, line = (es: unknown): Id | undefined => (es as Effect[] | undefined)?.find((e) => e.kind === 'moves' && d.isSpend(e.thing))?.thing;
  for (const c of s.history.fresh()) {
    if (c.undoes || c.say === EVENED) continue;
    for (const o of c.ops) {
      if (o.f !== 'effects' || o.src || !o.was || byName(o.v as Effect[])) continue; const to = line(o.v), was = line(o.was); if (!to || !was || to === was || to === d.find(UNSORTED, d.thing(to)!.line!.unit)) continue;
      const from = c.ops.find((x) => x.id === o.id && x.f === 'from'), had = new Set(((from?.was ?? []) as { id: Id }[]).map((x) => x.id)); if (((from?.v ?? []) as { id: Id; as: string }[]).some((x) => !had.has(x.id) && x.as !== 'said') || s.undone(c.at)) continue;
      out.set(o.id, to);
    }
  }
  return out;
}

// ---- the question
export interface NameAsk extends Short {
  ways: { line: Id | LineId; name: string }[]; /** Somebody on record whose name this is. */ who?: { id: Id; name: string };
}
interface Short {
  /** The id under which an answer is kept. */
  id: Id; name: string; unit: string; n: number; sum: number; last: Day; /** Money that came back from there, and how often. */ back: number; /** The payments, the newest first. */ of: Happening[];
  /** Another payee has the same name: where this one is paid. */ at?: string; shop: boolean;
  /** An answer stands: its line. */ now?: Id;
}
interface Group { key: string; of: To[]; keys: Set<string> }
function groups(d: Draft, names: Names): Map<string, Group> {
  const out = new Map<string, Group>(); for (const t of names.all) { const keys = names.keys(t), g = out.get(keys[0]); if (g) { g.of.push(t); for (const k of keys) g.keys.add(k); } else out.set(keys[0], { key: keys[0], of: [t], keys: new Set(keys) }); } return out;
}
/** What an answer would sort: what nobody sorted, and what an earlier answer did. */
const open = (d: Draft, g: Group): To[] => g.of.filter(({ h }) => h.state !== 'skipped' && (isLoose(d, h) || byName(h.effects)) && !toCheck(h));
/** Money to their own name, a card's bill and an investment are asked about elsewhere (own.ts), and never here by itself. */
function elsewhere(d: Draft, h: Happening): boolean {
  const fits = (d.k.names ?? [d.thing(d.k.me)?.name ?? '']).map((n) => nameFits(n, h.text ?? ''));
  const known = [...d.things('person')].some((t) => t.id !== d.k.me && t.state !== 'dropped' && fold(t.name) === fold(cleanName(h.text ?? '')));
  return fits.includes('yes') || (fits.includes('maybe') && !known) || h.effects.some((e) => e.kind === 'uses' && isPlace(e.thing)) || (!!isLoose(d, h) && !!h.from?.some((s) => s.as === 'said' && s.id.startsWith('tap:')));
}
const whole = (d: Draft, g: Group, x: Short): NameAsk => { const who = onRecord(d, x.name); return { ...x, ways: ways(d, g, x.unit), ...(who ? { who: { id: who.id, name: who.name } } : {}) }; };
function about(d: Draft, names: Names, g: Group): Short | undefined {
  const all = open(d, g).filter(({ h }) => h.state === 'done').sort((a, b) => b.h.when.day.localeCompare(a.h.when.day) || a.h.id.localeCompare(b.h.id)), last = all[0]; if (!last) return undefined;
  const sums = all.map(({ h }) => (isLoose(d, h) ?? h.effects.find((e) => e.kind === 'moves' && d.isSpend(e.thing)))?.n ?? 0), paid = sums.filter((n) => n > 0), name = cleanName(last.h.text!), now = answerTo(d, [...g.keys])?.serves; if (!paid.length) return undefined;
  return { id: idOf(d, g.key), name, unit: last.unit, n: paid.length, sum: sums.reduce((a, b) => a + b, 0), last: all.find((_, i) => sums[i] > 0)!.h.when.day, back: sums.length - paid.length, of: all.map((t) => t.h), ...(names.twice(last) && last.end ? { at: last.end } : {}), shop: SHOP.test(name), ...(now ? { now } : {}) };
}
/** One person on record whose whole name stands in this one. Nobody is added to the records for a question: who is on record goes along with what the AI is asked. */
function onRecord(d: Draft, name: string): Thing | undefined {
  const words = fold(name).split(' '), all = [...d.things('person')].filter((t) => t.id !== d.k.me && t.state !== 'dropped' && !t.with && t.name && fold(t.name).split(' ').every((w) => words.includes(w))); return all.length === 1 ? all[0] : undefined;
}
/** Every kind of spending there is, in one order. First comes what somebody put other payments to this name under, and rent where the same sum goes there once a month. */
function ways(d: Draft, g: Group, unit: string): NameAsk['ways'] {
  const never = new Set<Id | undefined>(['charges', 'cashback', 'card-bills', UNSORTED].map((x) => d.find(x as LineId, unit))), usual = (Object.keys(LINES) as LineId[]).filter((k) => !['charges', 'cashback', UNSORTED].includes(k)).map((k) => { const at = d.find(k, unit), t = at ? d.thing(at) : undefined; return t?.state === 'dropped' ? { line: k as Id | LineId, name: LINES[k] as string } : { line: (t?.id ?? k) as Id | LineId, name: t?.name ?? LINES[k] as string }; }), have = new Set(usual.map((x) => x.line));
  const own = [...d.things('line')].filter((t) => t.line?.kind === 'spend' && t.line.unit === unit && !!t.parent && !t.with && t.state !== 'dropped' && !have.has(t.id) && !never.has(t.id)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0, 8).map((t) => ({ line: t.id, name: t.name }));
  const hand = new Map<Id, number>(); for (const { h } of g.of) if (!byName(h.effects)) for (const e of h.effects) if (e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing) && !never.has(e.thing)) hand.set(e.thing, (hand.get(e.thing) ?? 0) + 1);
  const paid = g.of.filter(({ h }) => h.state === 'done').map(({ h }) => ({ m: h.when.day.slice(0, 7), n: h.effects.find((e) => e.kind === 'moves' && e.n! > 0)?.n })), monthly = paid.length >= 2 && new Set(paid.map((x) => x.m)).size === paid.length && new Set(paid.map((x) => x.n)).size === 1;
  const all = [...usual, ...own], rank = (x: NameAsk['ways'][number]) => (hand.get(x.line) ? -1 - hand.get(x.line)! : monthly && (x.line === 'rent' || x.line === d.find('rent', unit)) ? -1 : 0); return all.map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i).map(({ x }) => x);
}
const skipped = (d: Draft, g: Group): boolean => [...g.keys].some((k) => { const t = d.thing(idOf(d, k)); return t?.state === 'dropped' && !!t.closed && t.closed.slice(0, 10) > addDays(d.k.today, -SKIPPED); });

/** The one name worth a question now: of those that nobody sorted or skipped, the one with the largest sum. */
export function askName(d: Draft): NameAsk | undefined {
  const names = new Names(d), from = addDays(d.k.today, -LATELY); let best: Short | undefined, of: Group | undefined;
  for (const g of groups(d, names).values()) {
    if (!g.of.some(({ h }) => isLoose(d, h)) || skipped(d, g) || !g.of.some(({ h }) => h.via === 'read') || g.of.some(({ h }) => elsewhere(d, h))) continue; const x = about(d, names, { ...g, of: g.of.filter(({ h }) => isLoose(d, h) || !byName(h.effects)) });
    if (x && x.sum >= floorOf(x.unit) && x.unit === d.k.pack.unit && x.last >= from && (!best || x.sum > best.sum || (x.sum === best.sum && x.id < best.id))) { best = x; of = g; }
  }
  return best && whole(d, of!, best);
}
/** The same about the name of one payment, whenever somebody opens it, however small it is. */
export function nameOn(d: Draft, h: Happening): NameAsk | undefined {
  if (!(isLoose(d, h) || byName(h.effects)) || toCheck(h)) return undefined; const names = new Names(d), t = names.all.find((x) => x.h.id === h.id); const g = t && groups(d, names).get(names.keys(t)[0]), x = g && about(d, names, g); return x && whole(d, g, x);
}
/** Names of payments that the page of every entry does not ask about one by one. */
export const named = (d: Draft, h: Happening): boolean => h.via === 'read' && !!payee(d, h, banks(d));

// ---- the answer
export type Said = { is: 'line'; line: Id | LineId } | { is: 'one'; of: Id; line: Id | LineId } | { is: 'skip' } | { is: 'lent' | 'back'; who: Id };
/** What came of it, to be said: how many payments, their sum, and where they stand now. */
export interface Sorted { name: string; n: number; sum: number; back: number; unit: string; to?: string }
export function answerName(d: Draft, id: Id, said: Said, now: string): Sorted | undefined {
  const names = new Names(d), g = [...groups(d, names).values()].find((x) => [...x.keys].some((k) => idOf(d, k) === id)), x = g && about(d, names, g); if (!g || !x) return undefined;
  const out = { name: x.name, n: x.n, sum: x.sum, back: x.back, unit: x.unit }, keep = (more: Partial<Thing>) => { for (const k of g.keys) { const at = idOf(d, k), old = d.thing(at), { state: _, closed: __, serves: ___, ...rest } = old ?? { id: at, role: 'service' as const, by: d.k.me, via: 'said' as const, made: now }; d.set({ ...rest, name: x.name, ...more } as Thing); } };
  if (said.is === 'skip') { if (x.now) return undefined; keep({ state: 'dropped', closed: now }); return out; }
  const all = open(d, g);
  if (said.is === 'line' || said.is === 'one') {
    const one = said.is === 'one' ? all.find(({ h }) => h.id === said.of)?.h : undefined; if (said.is === 'one' && !one) return undefined;
    const to = said.line in LINES ? d.line(said.line as LineId, x.unit) : said.line; if (!d.isSpend(to) || d.thing(to)!.line!.unit !== x.unit || to === d.find(UNSORTED, x.unit)) return undefined;
    // Only this payment: that is by hand, and says nothing of the name.
    if (one) { const e = one.effects.find((q) => q.kind === 'moves' && d.isSpend(q.thing))!; d.set({ ...one, effects: byHand(onto(d, one, to, idOf(d, g.key)).effects) }); return { ...out, n: 1, back: 0, sum: e.n!, to: d.thing(to)!.name }; }
    keep({ serves: to }); for (const { h } of all) d.set(onto(d, h, to, idOf(d, g.key))); return { ...out, to: d.thing(to)!.name };
  }
  // Lent, or given back: these payments and no later one. What the next one is for, nobody has said.
  const who = d.thing(said.who); if (who?.role !== 'person' || onRecord(d, x.name)?.id !== who.id) return undefined; const owed = owedBy(d, who.id, x.unit); let debt = Math.max(0, -balanceOf(d, d.thing(owed)!)), n = 0, sum = 0;
  for (const { h } of all.sort((a, b) => a.h.when.day.localeCompare(b.h.when.day))) {
    const e = isLoose(d, h); if (!e || e.n! <= 0 || h.state !== 'done') continue; const rest = h.effects.filter((q) => q !== e); n++; sum += e.n!; if (said.is === 'lent') { d.set({ ...h, effects: [...rest, { ...e, thing: owed }] }); continue; }
    // As far as a debt is on record it gets smaller. What they owed before they told of it has no line, and is no spending either.
    const part = Math.min(debt, e.n!); debt -= part; d.set({ ...h, effects: [...rest, ...(part ? [{ ...e, thing: owed, n: part }, { thing: owed, kind: 'uses' as const }] : []), ...(part < e.n! ? [{ ...e, thing: d.line('outside', x.unit), n: e.n! - part }] : [])] });
  }
  return n ? { ...out, n, sum, back: 0 } : undefined;
}
