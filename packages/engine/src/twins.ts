// One sentence, two devices that had not met yet: each read it, or each was tapped, and each filed what it understood (docs/decisions/137).
// Every answer says which changes it knew of (`Reply.counts`). When the devices have met, one answer stands, the later one, whole. What another device had made of the
// same sentence, and this answer did not know of, is taken off the records again: a tablet rings only at the hours of the answer that stands.
// Money is not taken off without a word: a sum that only the other answer had is asked about.
import { addDays, canon, type Change, type Day, deviceOf, doseName, type Effect, EVENED, type Happening, type Id, isDose, isThing, occ, type Rec, sameDose, type Rule, type Stamp, type Thing } from '@vidura/core';
import type { Deed, Option } from '@vidura/assistant';
import { say, type Voice, voiceFor } from '@vidura/assistant/lines';
import { type Less, type Reply, replyOf, WAITS_DAYS } from './reply.ts';
import { hushed } from './hush.ts';
import type { Ctx } from './views/types.ts';

/** The time in a stamp. The tag behind it changes when a device that was used alone gets its number. */
export const timeIn = (at: Stamp): string => at.slice(0, 11);
/** What a sentence caused. The evening out between two devices is no act of anybody and is left out. */
export const causedBy = (c: Ctx, id: Id): Change[] => c.s.causedBy(id).filter((x) => x.say !== EVENED);
/** An answer that made something, or that leaves nothing to do. One that only asks, waits or is being read gives way to it, whichever is later. */
const over = (r: Reply): boolean => !!r.change || r.state === 'done' || r.state === 'care' || r.state === 'stopped' || !!r.chosen;

/** "Only today", and "No" to "Is it a medicine?", are said of one medicine of the sentence, and of nothing else in it. Its name, or nothing where the answer stands for the whole sentence. */
export function aboutOne(deeds: Deed[], had: Deed[]): string | undefined {
  const [d] = deeds; if (!d || deeds.some((x) => x.do !== 'task' && x.do !== 'event')) return undefined; if (d.dose) return deeds.length === 1 && d.when.day && !d.repeat ? d.dose : undefined;
  const plain = (x: Deed) => canon({ ...x, dose: undefined, heard: undefined }), names = new Set(deeds.map((y) => had.find((x) => !!x.dose && plain(x) === plain(y))?.dose)); return names.size === 1 ? [...names][0] : undefined;
}
/** All that this sentence had made of that medicine, by change, also where it took more than one answer (#86, row 46). What else those changes hold is not named, and stays theirs: the milk, a payment, a dose that was taken.
 *  `took`: the dose of that day was marked since, so there is none left to be set. */
export function madeOf(c: Ctx, id: Id, name: string, day: Day | undefined): { less: Less[]; took: boolean } {
  const ours = (x: Id): boolean => { const r = c.s.asWritten(x); return !!r && isThing(r) && r.role === 'rhythm' && isDose(c.s, r) && (sameDose(doseName(c.s, r), name) || sameDose(r.name, name)); };
  const all = causedBy(c, id), ids = [...new Set(all.flatMap((x) => x.ops.map((o) => o.id)))], at = (x: Id): Rec | undefined => c.s.asWritten(x), took = !!day && ids.some((x) => { const h = ours(x) ? c.s.get(occ(x, day)) : undefined; return !!h && !isThing(h) && h.state === 'done' && !ids.includes(h.id); });
  const dose = (r: Rec | undefined): r is Happening => !!r && !isThing(r) && !!r.thing && ours(r.thing), marked = took || ids.some((x) => { const r = at(x); return dose(r) && r.state !== 'planned'; });
  // Its own line on the Body page goes with it, unless a dose that was taken stands on it.
  const goes = new Set(ids.filter((x) => { const r = at(x); return ours(x) || (dose(r) && r.state === 'planned') || (!!r && isThing(r) && r.line?.unit === 'dose' && sameDose(r.name, name) && !marked); }));
  return { took, less: all.flatMap((x) => { const of = [...new Set(x.ops.map((o) => o.id))].filter((i) => goes.has(i)); return of.length ? [{ at: x.at, ids: of }] : []; }) };
}
/** Does this change still stand for that record, in the answer that took some of it back? */
export const stillOf = (less: Less[] | undefined) => (x: Change, id: Id): boolean => !less?.some((l) => timeIn(l.at) === timeIn(x.at) && l.ids.includes(id));

interface Sum { n: number; unit: string; do: Deed['do']; what: string; day?: string }
/** The payments in these changes, by what each of them wrote. */
function sums(cs: Change[]): Sum[] {
  const all = new Map<Id, Sum>();
  for (const x of cs) for (const o of x.ops) {
    if ((o.f !== 'effects' && o.f !== 'does') || o.was !== undefined || !Array.isArray(o.v)) continue; const moved = (o.v as Effect[]).filter((e) => e.kind === 'moves' && e.n! > 0), of = (f: string) => x.ops.find((q) => q.id === o.id && q.f === f)?.v; if (!moved.length) continue;
    all.set(o.id, { n: moved.reduce((n, e) => n + e.n!, 0), unit: moved[0].unit!, do: 'spend', what: (of('text') ?? of('name') ?? '') as string, ...((of('when') as Happening['when'] | undefined)?.day ? { day: (of('when') as Happening['when']).day } : {}) });
  }
  return [...all.values()];
}
/** What is in the first and not in the second, one for one. */
const beyond = (a: Sum[], b: Sum[]): Sum[] => { const left = b.map((x) => `${x.n} ${x.unit}`); return a.filter((x) => { const i = left.indexOf(`${x.n} ${x.unit}`); if (i < 0) return true; left.splice(i, 1); return false; }); };

/** The answer that came with this change. */
function answerWith(c: Ctx, id: Id, at: Stamp): Reply | undefined {
  let best: { at: Stamp; r: Reply } | undefined;
  for (const x of c.s.history.values()) for (const o of x.ops) if (o.id === id && o.f === 'reply' && o.v && (!best || x.at > best.at)) { const r = o.v as Reply; if (over(r) && r.counts?.some((k) => timeIn(k) === timeIn(at))) best = { at: x.at, r }; }
  return best?.r;
}

/** The change, and what is taken back with it. The answer to the question below adds to what stood when it was asked, so it is one answer in two changes: an Undo that took only the second would leave a sum that nobody confirmed.
 *  And what a sentence did at once beside the card of its medicine goes with that card: "undone", and the medicine rang on, or stayed silent. */
export function together(c: Ctx, at: Stamp): Stamp[] {
  const id = c.s.history.get(at)?.from, same = (x: Stamp) => timeIn(x) === timeIn(at);
  for (const k of id ? c.s.writes(id) : []) for (const o of c.s.history.get(k)?.ops ?? []) {
    const r = o.id === id && o.f === 'reply' ? o.v as Reply | undefined : undefined; const was = o.was as Reply | undefined, card = !!was?.medicines && !!was.change && !r?.medicines && !!r?.counts?.some((x) => timeIn(x) === timeIn(at)); if (!r?.change || (!card && (!same(r.change) || !was?.question?.options.some((x) => x.key === 'stands')))) continue;
    return [at, ...causedBy(c, id!).map((x) => x.at).filter((x) => !same(x) && !c.s.undone(x) && c.s.holds(x) && r.counts?.some((y) => timeIn(y) === timeIn(x)))];
  }
  return [at];
}

/** A sentence was taken back and is put back. Where an answer to it stands, what that answer had replaced stays away, or a medicine would ring beside what it was made into (#86, row 56). Where the answer was taken back as well, all of it is there again. */
export function putBack(c: Ctx, at: Stamp, back: Change[]): void {
  // And the days that somebody had set after "Only today" are taken back: what lies under them is the hour of the sentence, and that answer had taken it off (#86, row 58).
  const from = (x: Stamp | undefined) => (x ? c.s.history.get(x)?.from : undefined), ids = new Set([from(c.s.history.get(at)?.undoes), ...back.flatMap((x) => x.ops.map((o) => from(o.src)))]);
  for (const id of ids) {
    const h = id ? c.s.get(id) : undefined, r = h && !isThing(h) ? replyOf(h) : undefined; if (!id || !r?.change || !r.counts) continue;
    // Their days are taken back after the answer was: what the answer had taken off stays off all the same (row 67). Not where the sentence itself was put back after that: then all of it is there again.
    if (c.s.undone(r.change)) {
      const undos = [...c.s.history.values()].filter((y) => !!y.undoes && !c.s.undone(y.at)), when = undos.findLast((y) => timeIn(y.undoes!) === timeIn(r.change!))?.at ?? '', put = (y: Change | undefined) => !!y?.undoes && from(y.undoes) === id && timeIn(y.undoes) !== timeIn(r.change!);
      if (undos.some((y) => y.at > when && put(c.s.history.get(y.undoes!)))) continue;
    }
    /** Somebody did it again after that answer was taken back: skipped, taken back, and skipped with new words. The day has one record, and what lies in it from the first time is theirs now by the second. It is not cleared away with the first. */
    const again = (i: Id): boolean => { const g = c.s.isOff(i) ? undefined : c.s.regs.get(i)?.gone, by = g ? c.s.history.get(g.src) : undefined; return !!by && by.from !== id && !by.undoes && by.say !== EVENED && !c.s.undone(by.at); };
    const known = new Set(r.counts.map(timeIn)), still = stillOf(r.less), stands = (x: Change, i: Id) => again(i) || (known.has(timeIn(x.at)) && !c.s.undone(x.at) && still(x, i)); c.s.agree(id, stands, 'vidura');
    // After a month nobody can see any more what the sentence wrote, and `agree` does nothing. But the answer names what it had taken off, and what was just lifted out goes again, or two would ring (row 68).
    const all = causedBy(c, id); if (c.s.undone(r.change) || !all.some((x) => x.old)) continue;
    const went = new Set((r.less ?? []).flatMap((l) => l.ids)), lifted = new Set(back.flatMap((x) => x.ops.flatMap((o) => (o.f === 'gone' && !o.v && went.has(o.id) && !c.s.isOff(o.id) && !all.some((y) => stands(y, o.id) && y.ops.some((z) => z.id === o.id && z.f !== 'gone')) ? [o.id] : []))));
    if (lifted.size) c.s.commit('vidura', [...lifted].map((i) => ({ id: i, gone: true as const })), { say: EVENED });
  }
}
/** Before an Undo is taken back: where only this file wrote over what that Undo had put there, it counts as untouched, or the days somebody had set would be lost for good and every day would ring (#86). */
export function asLeft(c: Ctx, at: Stamp): Map<Id, Rule> {
  const x = c.s.history.get(at), was = new Map<Id, Rule>(); if (!x?.undoes) return was;
  for (const o of x.ops) {
    const rule = o.f === 'rule' ? (c.s.asWritten(o.id) as Thing | undefined)?.rule : undefined; if (rule) was.set(o.id, rule);
    if (o.f !== 'rule' || !o.src || c.s.regs.get(o.id)?.rule?.src === o.src) continue;
    const since = c.s.writes(o.id).flatMap((k) => (k > at ? c.s.history.get(k) ?? [] : [])).filter((y) => y.ops.some((z) => z.id === o.id && z.f === 'rule')), now = c.s.asWritten(o.id) as Thing | undefined;
    if (now?.rule && since.length && since.every((y) => y.say === EVENED)) c.s.restate('vidura', o.id, 'rule', now.rule, o.src);
  }
  return was;
}
/** And after it: where "Only today" had given every other day its old hour meanwhile, that hour holds under the days that are put back. `was`: the rules as they stood just before. */
export function asItWas(c: Ctx, at: Stamp, was: Map<Id, Rule>): void {
  for (const o of c.s.history.get(at)?.ops ?? []) {
    const before = was.get(o.id), now = c.s.asWritten(o.id) as Thing | undefined, then = o.f === 'rule' ? o.v as Rule | undefined : undefined; if (!before || !then || !now?.rule || c.s.regs.get(o.id)?.rule?.src !== o.wasSrc) continue;
    if (before.at !== then.at && now.rule.at === then.at) c.s.restate('vidura', o.id, 'rule', { ...now.rule, at: before.at }, o.wasSrc!);
  }
}
/** "No, it is no medicine" is taken back, and what it had written down stays, because somebody has changed it since. Then what that had replaced stays away, or both would ring (#86). A day that was ticked stays ticked: `sameMarks`. */
export function stillReplaced(c: Ctx, at: Stamp): void {
  const x = c.s.history.get(at); if (!x || x.undoes) return; const of = (id: Id) => id.split('@')[0], days = ({ from: _, minutes: __, ...r }: Rule) => canon(r);
  const made = x.ops.filter((o) => o.f === 'rule' && o.v && c.s.get(o.id) && x.ops.some((r) => r.id === o.id && r.f === 'role' && r.v === 'rhythm' && r.was === undefined)), rules = new Set(made.map((o) => days(o.v as Rule))); if (!made.length) return;
  const went = new Map(x.ops.flatMap((o) => { const t = o.f === 'gone' && o.v ? c.s.asWritten(of(o.id)) as Rec | undefined : undefined; return t && isThing(t) && t.rule ? [[t.id, t.rule] as const] : []; }));
  // By its days and hour, and where there is only one of each, that one: its hour may have been taken back since.
  const old = new Set([...went].flatMap(([id, r]) => (rules.has(days(r)) || (went.size === 1 && x.ops.filter((o) => o.f === 'rule' && o.was === undefined).length === 1) ? [id] : [])));
  const away = [...new Set(x.ops.flatMap((o) => (o.f === 'gone' && o.v && old.has(of(o.id)) && !c.s.isOff(o.id) ? [o.id] : [])))]; if (away.length) c.s.commit('vidura', away.map((id) => ({ id, gone: true as const })), { say: EVENED });
}
/** The names of these records, where an answer has written all of them down anew as something else ("No, it is no medicine"). An Undo of what was done to them before that puts nothing back. */
export function madeAnew(c: Ctx, ids: Id[]): string[] | undefined {
  const by = (id: Id) => { const at = c.s.asWritten(id)?.gone ? c.s.wrote(id, 'gone') : undefined, x = at ? c.s.history.get(at) : undefined; return !!x?.from && !x.undoes && x.say !== EVENED && x.ops.some((o) => o.f === 'role' && o.v === 'rhythm' && o.was === undefined); };
  if (!ids.length || !ids.every(by)) return undefined;
  const names = [...new Set(ids.flatMap((id) => { const r = c.s.asWritten(id), t = r && !isThing(r) ? c.s.asWritten(r.thing!) : r; return t && isThing(t) ? [t.name] : []; }))]; return names.length ? names : undefined;
}

/** An answer had taken this off itself, and somebody took that answer back: it is there by their word, whatever the answer counts (#86, row 65). Not where another device gave the same answer and that one stands. */
function givenBack(c: Ctx, source: Id, id: Id): boolean {
  if (c.s.isOff(id)) return false; const took = (x: Change) => x.ops.some((o) => o.id === id && o.f === 'gone' && !!o.v), first = c.s.history.get(c.s.wrote(id, 'gone') ?? '');
  /** What it called the medicines that it wrote down anew. The same names: the same answer, tapped on two devices. */
  const makes = (x: Change) => { const ids = new Set(x.ops.flatMap((o) => (o.f === 'role' && o.v === 'rhythm' && o.was === undefined ? [o.id] : []))); return x.ops.flatMap((o) => (o.f === 'name' && ids.has(o.id) ? [o.v as string] : [])).sort(); };
  // An Undo, or one of an Undo that was taken back, and so on: what lies at the end of the chain is the answer.
  let x = first; for (const seen = new Set<Stamp>(); x?.undoes && !seen.has(x.at); x = c.s.history.get(x.undoes)) seen.add(x.at);
  return !!x && x !== first && x.from === source && x.say !== EVENED && took(x) && !causedBy(c, source).some((y) => !y.undoes && !c.s.undone(y.at) && (took(y) || (makes(y).length > 0 && canon(makes(y)) === canon(makes(x)))));
}

/** The Undos of one device that a tap on another came after, without having heard of them: "18:00", said later, is the last word (#190). By the change that was taken back. Nothing where the answer that stands was not tapped. */
function outlived(c: Ctx, id: Id, r: Reply): Map<string, Change[]> {
  const out = new Map<string, Change[]>(); if (!r.tapped) return out; const same = (x: Reply) => canon([x.change ?? '', x.counts ?? []].flat().map(timeIn)), key = same(r);
  // The first time it was written. A device that takes this answer over writes it once more, and later. But "this one stands", tapped under the question which of two is right, is a word of its own, also about an answer that was tapped itself.
  const all = c.s.writes(id).flatMap((k) => c.s.history.get(k)?.ops.flatMap((o) => (o.id === id && o.f === 'reply' && (o.v as Reply | undefined)?.tapped && same(o.v as Reply) === key ? [{ k, is: o.v as Reply, was: o.was as Reply | undefined }] : [])) ?? []);
  const tap = (all.findLast((x) => x.is.state !== 'asking' && x.was?.state === 'asking' && x.was.question?.options.some((o) => o.key === 'stands')) ?? all[0])?.k; if (!tap) return out;
  for (const u of c.s.history.values()) if (u.undoes && !c.s.undone(u.at)) { const k = timeIn(u.undoes); out.set(k, [...out.get(k) ?? [], u]); }
  for (const [k, us] of out) if (us.some((u) => u.at > tap || deviceOf(u.at) === deviceOf(tap))) out.delete(k);
  return out;
}
/** Makes every sentence of the last weeks one answer again. Called whenever something from another device came in. `busy`: it is being read here right now, and is looked at afterwards. */
export function even(c: Ctx, busy: (id: Id) => boolean): void { for (const [h, r, all, others] of uneven(c, busy)) one(c, h, r, all, others); }
type Uneven = [Happening, Reply, Change[], Change[]];
/** The sentences whose answer and whose records do not say the same: a change that the answer did not know of, or one that it counts and that is off the records. */
export function uneven(c: Ctx, busy: (id: Id) => boolean): Uneven[] {
  const out: Uneven[] = []; for (const h of c.s.between(addDays(c.today, -WAITS_DAYS), c.today)) {
    if (h.act !== 'said' || busy(h.id)) continue; const r = replyOf(h); if (!r || (!r.counts && r.state !== 'reading')) continue;
    const all = causedBy(c, h.id), known = new Set(r.counts?.map(timeIn)), at = c.s.wrote(h.id, 'reply') ?? '';
    // What the writer of this answer did after it belongs to its next one, which is still on its way.
    const others = all.filter((x) => !known.has(timeIn(x.at)) && !(deviceOf(x.at) === deviceOf(at) && x.at > at));
    // And what this answer counts, but another device had taken off the records for an answer of its own.
    const lost = c.s.causedBy(h.id).length > all.length && all.some((x) => known.has(timeIn(x.at)) && !c.s.undone(x.at) && !c.s.holds(x.at));
    // What this answer counts was taken back elsewhere, before they tapped it here.
    const again = !!r.tapped && all.some((x) => known.has(timeIn(x.at)) && c.s.undone(x.at)) && ((o) => all.some((x) => known.has(timeIn(x.at)) && c.s.undone(x.at) && o.has(timeIn(x.at))))(outlived(c, h.id, r));
    if (others.length || lost || again) out.push([h, r, all, others]);
  }
  return out;
}
function one(c: Ctx, h: Happening, r: Reply, all: Change[], others: Change[]): void {
  const back = (x: Change) => c.s.undone(x.at), mine = all.filter((x) => !others.includes(x)), later = outlived(c, h.id, r);
  // They tapped it after it had been taken back on the other device: that Undo is taken back, on whichever device sees it first. Then the rest is looked at.
  const again = mine.filter(back).flatMap((x) => later.get(timeIn(x.at)) ?? []).filter((u) => !u.old); if (again.length) { for (const u of again) c.s.undo(u.at, 'vidura'); return; }
  // The question below is put by an answer that stands, and gives way to none of those it asks about.
  if (others.length && !over(r) && !r.asked?.length) {
    const a = others.map((x) => answerWith(c, h.id, x.at)).find((x) => !!x); if (!a) return;      // its answer is still on its way
    c.s.commit(c.w.me, [{ ...h, reply: { ...a, ...(hushed(h) ? { hush: true } : {}), ...(r.asked ? { asked: r.asked } : {}) } as unknown as Record<string, unknown> }]); return;       // and what this one had made, if anything, is looked at with that answer
  }
  // Somebody took the sentence back on the other device, before it had heard of this answer. They meant the sentence.
  // Where their answer was about one medicine of it, and the rest stood on another change, they meant that answer: the milk stays, and so does the answer given here.
  const rest = (x: Change) => !!answerWith(c, h.id, x.at)?.counts?.some((k) => all.some((y) => timeIn(y.at) === timeIn(k) && !back(y)));
  // And where their answer had itself taken off what stood before it, their Undo gave that back: the medicine was never taken back, and it was silent (#86).
  const gave = (x: Change) => x.ops.some((o) => o.f === 'gone' && !!o.v && all.some((y) => y !== x && y.ops.some((z) => z.id === o.id && z.f === 'role' && z.v === 'rhythm' && z.was === undefined)));
  const devices = new Set(others.map((x) => deviceOf(x.at))), gone = [...devices].some((d) => { const own = others.filter((x) => deviceOf(x.at) === d); return own.some((x) => back(x) && !later.has(timeIn(x.at))) && own.every((x) => back(x) || !c.s.holds(x.at)) && !own.some((x) => back(x) && (rest(x) || gave(x))); });
  const stand = gone ? [] : mine.filter((x) => !c.s.undone(x.at)), ats = new Set(stand.map((x) => x.at)), still = stillOf(r.less); c.s.agree(h.id, (x, id) => (ats.has(x.at) && still(x, id)) || (!gone && !c.s.undone(x.at) && givenBack(c, h.id, id)), 'vidura');
  const fresh = others.filter((x) => !r.asked?.some((k) => timeIn(k) === timeIn(x.at)) && !c.s.undone(x.at)); if (gone || r.chosen === 'no' || !fresh.length || (mine.length && !stand.length)) return;
  const here = sums(stand), there = sums(fresh), more = beyond(there, here); if (!more.length) return;
  const v: Voice = { address: '', lang: voiceFor('', h.text ?? '').lang }, told = (xs: Sum[]) => xs.map((x) => c.f.money(x.n, x.unit)).join(' + '), deeds = answerWith(c, h.id, fresh.at(-1)!.at)?.deeds?.filter((d) => d.money) ?? [];
  const as = (xs: Sum[]): Deed[] => { const left = [...deeds]; return xs.map((x) => { const i = left.findIndex((d) => d.money!.minor === x.n && d.money!.currency === x.unit); return i < 0 ? { do: x.do, what: x.what, money: { minor: x.n, currency: x.unit }, when: x.day ? { day: x.day } : {} } : left.splice(i, 1)[0]; }); };
  const options: Option[] = here.length
    ? [{ key: 'stands', label: told(here), stands: true }, { key: 'other', label: told(there), deeds: as(there), instead: true }, ...(beyond(here, there).length ? [{ key: 'both', label: say('bothOf', {}, v), deeds: as(more) }] : [])]
    : [{ key: 'other', label: say('fileIt', {}, v), deeds: as(more) }, { key: 'stands', label: say('leaveIt', {}, v), stands: true }];
  const question = { text: here.length ? say('twoSums', { a: told(here), b: told(there) }, v) : say('oneSum', { b: told(more) }, v), options };
  c.s.commit(c.w.me, [{ ...h, reply: { ...r, state: 'asking', question, asked: [...r.asked ?? [], ...fresh.map((x) => x.at)] } as unknown as Record<string, unknown> }]);
}
