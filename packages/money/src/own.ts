// Money that only moves between one's own pockets (docs/decisions/276). A payment to one's own name is no spending, and what comes from there is no income. Where it went is told by the address in the bank's sentence and not by the name:
// each such place is one line, asked about once. And a card's bill is not counted beside the purchases on that card, but it is counted where these are not known.
import type { Day, Effect, Happening, Id, Thing } from '@vidura/core';
import { cleanName } from './clean-name.ts';
import { addDays, type Draft, gap } from './draft.ts';
import { fold, tag } from './text.ts';
import { UNSORTED } from './unsorted.ts';

const TITLE = /^(?:mr|mrs|ms|miss|dr|shri|smt|sri|kumari|prof)$/;
const words = (s: string): string[] => fold(s).split(' ').filter((w) => w && !TITLE.test(w));
/** Is this printed name the person's own? `yes`: the whole name, in any order. `maybe`: a part of it, or initials. A parent or a sister has the family name too, and is somebody else. */
export function nameFits(own: string, printed: string): 'yes' | 'maybe' | 'no' {
  const A = words(own), B = words(cleanName(printed)); if (!A.length || !B.length) return 'no'; if (A.length === B.length && A.length > 1 && A.toSorted().join(' ') === B.toSorted().join(' ')) return 'yes';
  const [few, many] = A.length <= B.length ? [A, [...B]] : [B, [...A]]; let whole = 0;
  for (const w of few.toSorted((a, b) => b.length - a.length)) { const i = many.findIndex((x) => x === w), j = i >= 0 ? i : many.findIndex((x) => (w.length === 1 || x.length === 1) && x[0] === w[0]); if (j < 0) return 'no'; if (i >= 0 && w.length > 2) whole++; many.splice(j, 1); }
  return whole ? 'maybe' : 'no';
}
/** What the sentence shows of the other side: the visible end of its address and what stands behind the @, or the end of another account. `mine`: the numbers of the account that the mail is about. */
export function placeIn(sentence: string, mine: readonly string[] = []): string | undefined {
  const at = /(?<![\p{L}\d._*-])([\p{L}\d._*•-]{1,60})@([a-z][a-z\d]{1,30})(?![\p{L}\d.-]*\.\p{L}|[\p{L}\d-])/iu.exec(sentence); if (at) { const end = at[1].replace(/^.*[*•]/, '').slice(-4); return `${end}@${at[2].toLowerCase()}`; }
  const other = [...sentence.matchAll(/(?:[Xx*•]{2,}|ending (?:in |with )?)(\d{3,4})(?!\d)/gu)].map((m) => m[1]).find((n) => !mine.some((e) => e.endsWith(n))); return other && `ending ${other}`;
}
export const isPlace = (id: Id): boolean => id.startsWith('place:');
export type PlaceIs = 'own' | 'invest' | 'other';
const nameOf = (place: string, is: PlaceIs | undefined): string => `${is === 'own' ? 'My account' : is === 'invest' ? 'Investment' : 'My own name'}${place ? `, ${place}` : ''}`;
/** What they said of it, as the line that it then is. An investment counts from nothing, so it shows what was sent there and no worth of today. `is`: one of the three, or an account or a place on record. */
export function answered(d: Draft, t: Thing, is: string): Thing | undefined {
  const { kind: _, start: __, ...line } = t.line!, { serves: ___, state: ____, ...rest } = t, place = t.text ?? '', as = (x: PlaceIs, more: Partial<NonNullable<Thing['line']>>): Thing => ({ ...rest, state: 'open', name: nameOf(place, x), line: { ...line, ...more } });
  if (is === 'own') return as('own', { kind: 'account' }); if (is === 'invest') return as('invest', { kind: 'fund', start: 0 }); if (is === 'other') return { ...as('other', {}), state: 'done' };
  const to = d.thing(is); return to?.line && to.id !== t.id && ['account', 'fund'].includes(to.line.kind ?? '') ? { ...rest, state: 'open', name: nameOf(place, 'own'), line, serves: to.id } : undefined;
}
export const unanswered = (t: Thing): Thing => { const { kind: _, start: __, ...line } = t.line!, { serves: ___, ...rest } = t; return { ...rest, state: 'waiting', name: nameOf(t.text ?? '', undefined), line }; };

/** Payments that mails alone have told of, and that nobody has changed. */
const read = (d: Draft): Happening[] => d.between(addDays(d.k.today, -400), addDays(d.k.today, 2)).filter((h) => h.act === 'do' && h.state === 'done' && !h.with && h.via === 'read' && !!h.from?.length && h.from.every((s) => s.as === 'bank mail' || s.as === 'app' || s.as === 'statement') && h.from.some((s) => s.as === 'bank mail'));
const real = (d: Draft, id: Id): boolean => !isPlace(id) && ['account', 'loan'].includes(d.thing(id)?.line?.kind ?? '') && !d.thing(id)?.about;
const put = (d: Draft, h: Happening, was: Effect, to: Id, link?: Id): Happening => ({ ...h, effects: [...h.effects.filter((e) => e.kind !== 'uses' || !(isPlace(e.thing) || (d.thing(e.thing)?.line?.kind === 'loan' && !d.thing(e.thing)!.about))).map((e) => (e === was ? { ...e, thing: to } : e)), ...(link && link !== to ? [{ thing: link, kind: 'uses' as const }] : [])] });
const same = (a: Happening, b: Happening): boolean => JSON.stringify(a.effects) === JSON.stringify(b.effects);

/** Every payment to or from the person's own name goes to its place, by what they have said of that place so far. The same records give the same result on every device. */
export function ownMoves(d: Draft): void {
  const names = d.k.names ?? [d.thing(d.k.me)?.name ?? ''], others = [...d.things('person')].filter((t) => t.id !== d.k.me && t.state !== 'dropped').map((t) => t.name), all = read(d);
  for (const was of all) {
    const h = d.isDropped(was.id) ? undefined : d.get(was.id) as Happening; if (!h) continue; const legs = h.effects.filter((e) => e.kind === 'moves'); if (legs.length !== 2) continue;
    const held = legs.filter((e) => real(d, e.thing)), bank = held[0]; if (!bank) continue;
    const mine = held.flatMap((e) => d.thing(e.thing)?.ends ?? []), printed = h.from!.flatMap((s) => (s.as === 'bank mail' && s.words ? placeIn(s.words, mine) ?? [] : []))[0], unit = bank.unit!, id = d.free(`place:${tag([printed ?? (bank.n! < 0 ? 'out' : 'in'), unit].join())}`), linked = h.effects.find((e) => isPlace(e.thing))?.thing, known = d.thing(linked ?? id);
    const fits = names.map((n) => nameFits(n, h.text ?? '')), fit = fits.includes('yes') ? 'yes' : fits.includes('maybe') && !others.some((n) => nameFits(n, h.text ?? '') === 'yes' || fold(n) === fold(cleanName(h.text ?? ''))) ? 'maybe' : 'no';
    // Both ends are known, so nobody has to be asked what that place is.
    if (held.length === 2) { if (fit !== 'no' && printed) { const to = held.find((e) => e.n! > 0)!.thing, t = known ?? fresh(id, printed, unit, d); if (!known || known.state === 'waiting') d.set({ ...t, state: 'open', name: nameOf(printed, 'own'), serves: to }); } continue; }
    const other = legs.find((e) => e !== bank)!, line = d.thing(other.thing)?.line, loose = other.thing === d.find(UNSORTED, unit) || other.thing === d.find('money-in', unit); if (!line || !(loose || isPlace(other.thing) || linked)) continue;
    if (!known && fit === 'no') continue; if (known && !linked && fit === 'no' && !(printed && (known.serves || known.line?.kind))) continue;
    const t = known ?? fresh(id, printed ?? '', unit, d); if (!known) d.set(t);
    const plain = (): Id => (isPlace(other.thing) || (linked && real(d, other.thing)) ? d.line(bank.n! < 0 ? UNSORTED : 'money-in', unit) : other.thing), to = t.serves ?? (t.line!.kind ? t.id : t.state === 'waiting' && fit !== 'maybe' ? t.id : plain());
    // The other account has told of it too, before anybody knew that this place is that account: one payment and not two.
    const twin = t.serves && bank.n! < 0 ? all.find((x) => x.id !== h.id && !d.isDropped(x.id) && gap(x.when.day, h.when.day) <= 1 && (d.get(x.id) as Happening).effects.some((e) => e.thing === t.serves && e.n === -bank.n! && e.unit === unit) && (d.get(x.id) as Happening).effects.filter((e) => e.kind === 'moves').every((e) => e.thing === t.serves || !real(d, e.thing)) && names.some((n) => nameFits(n, x.text ?? '') !== 'no')) : undefined;
    const next = put(d, h, other, to, t.id), from = twin ? (d.get(twin.id) as Happening).from ?? [] : []; if (twin) d.drop(twin.id); if (twin || !same(next, h)) d.set({ ...next, from: [...h.from!, ...from] });
  }
}
/** "It was something else": a payment that was taken for a card's bill is an ordinary one, and stays so. */
export function notBill(d: Draft, id: Id, from: { id: Id; at?: string }): void {
  const h = d.get(id) as Happening | undefined, to = h?.effects.find((e) => e.kind === 'moves' && e.n! > 0); if (!h || !to) return; d.set({ ...put(d, h, to, d.line(UNSORTED, to.unit!)), from: [...h.from ?? [], { ...from, as: 'said' }] });
}
const fresh = (id: Id, place: string, unit: string, d: Draft): Thing => ({ id, role: 'line', name: nameOf(place, undefined), text: place, state: 'waiting', ...d.base(), line: { unit, shape: 'level' } });

/** So long before a bill the purchases on it can lie. */
const BEHIND = 62;
/** A card's bill is no spending where the purchases on that card are known. Where they are not, it is counted, as what it is, until they are. */
export function cardBills(d: Draft): void {
  const all = read(d), cards = new Map<Id, Day[]>(), isCard = (id: Id) => { const t = d.thing(id); return t?.line?.kind === 'loan' && !t.about && !!t.ends?.length; };
  for (const h of d.between(addDays(d.k.today, -460), addDays(d.k.today, 2))) if (h.state === 'done' && h.effects.some((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing) && e.thing !== d.find('card-bills', e.unit!))) for (const e of h.effects) if (e.kind === 'moves' && e.n! < 0 && isCard(e.thing)) cards.set(e.thing, [...cards.get(e.thing) ?? [], h.when.day]);
  const bought = (card: Id | undefined, day: Day): boolean => (card ? [cards.get(card) ?? []] : [...cards.values()]).some((days) => days.some((x) => x <= day && gap(x, day) <= BEHIND));
  for (const was of all) {
    const h = d.isDropped(was.id) ? undefined : d.get(was.id) as Happening, legs = h?.effects.filter((e) => e.kind === 'moves') ?? []; if (!h || legs.length !== 2) continue; const to = legs.find((e) => e.n! > 0), from = legs.find((e) => e.n! < 0); if (!to || !from) continue;
    const u = to.unit!, hold = d.find('card-payments', u), bills = d.find('card-bills', u); if (!(to.thing === hold || to.thing === bills || isCard(to.thing)) || !(from.thing === hold || d.thing(from.thing)?.line?.kind === 'account')) continue;
    const card = isCard(to.thing) ? to.thing : h.effects.find((e) => e.kind === 'uses' && isCard(e.thing))?.thing, next = put(d, h, to, bought(card, h.when.day) ? card ?? d.line('card-payments', u) : d.line('card-bills', u), card); if (!same(next, h)) d.set(next);
  }
}
