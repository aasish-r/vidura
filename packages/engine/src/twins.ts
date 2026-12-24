// One sentence, two devices that had not met yet: each read it, or each was tapped, and each filed what it understood (docs/decisions/137).
// Every answer says which changes it knew of (`Reply.counts`). When the devices have met, one answer stands, the later one, whole. What another device had made of the
// same sentence, and this answer did not know of, is taken off the records again: a tablet rings only at the hours of the answer that stands.
// Money is not taken off without a word: a sum that only the other answer had is asked about.
import { addDays, canon, type Change, type Day, deviceOf, doseName, type Effect, EVENED, type Happening, type Id, isDose, isThing, occ, type Rec, sameDose, type Stamp } from '@vidura/core';
import type { Deed, Option } from '@vidura/assistant';
import { say, tongue, type Voice } from '@vidura/assistant/lines';
import { type Reply, replyOf, WAITS_DAYS } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** The time in a stamp. The tag behind it changes when a device that was used alone gets its number. */
export const timeIn = (at: Stamp): string => at.slice(0, 11);
/** What a sentence caused. The evening out between two devices is no act of anybody and is left out. */
export const causedBy = (c: Ctx, id: Id): Change[] => c.s.causedBy(id).filter((x) => x.say !== EVENED);
/** An answer that made something, or that leaves nothing to do. One that only asks, waits or is being read gives way to it, whichever is later. */
const over = (r: Reply): boolean => !!r.change || r.state === 'done' || r.state === 'care' || r.state === 'stopped' || !!r.chosen;

/** "Only today", and "No" to "Is it a medicine?", are said of one medicine of the sentence, and of nothing else in it. Its name, or nothing where the answer stands for the whole sentence. */
export function aboutOne(deeds: Deed[], had: Deed[]): string | undefined {
  const [d] = deeds; if (deeds.length !== 1 || (d.do !== 'task' && d.do !== 'event')) return undefined; if (d.dose) return d.when.day && !d.repeat ? d.dose : undefined;
  const plain = (x: Deed) => canon({ ...x, dose: undefined, heard: undefined }); return had.find((x) => !!x.dose && plain(x) === plain(d))?.dose;
}
/** All that this sentence had made of that medicine goes, also where it took more than one answer: `out` gets every change that gave it an hour (#86, row 46).
 *  `rest`: what else those changes hold, as it is now, so that it is written again: the milk of "..., and buy milk", and a dose that was taken. `took`: the dose of that day was marked since, so there is none left to be set. */
export function besides(c: Ctx, id: Id, name: string, day: Day | undefined, out: Set<Stamp>): { rest: (Rec | { id: Id; gone: true })[]; took: boolean } {
  const ours = (x: Id): boolean => { const r = c.s.asWritten(x); return !!r && isThing(r) && r.role === 'rhythm' && isDose(c.s, r) && (sameDose(doseName(c.s, r), name) || sameDose(r.name, name)); }, all = causedBy(c, id);
  for (const x of all) if (!c.s.undone(x.at) && x.ops.some((o) => ours(o.id))) out.add(x.at);
  const ids = [...new Set(all.filter((x) => out.has(x.at)).flatMap((x) => x.ops.map((o) => o.id)))], rest = ids.filter((x) => !ours(x)).map((x) => c.s.get(x) ?? { id: x, gone: true as const }).filter((r) => r.gone || isThing(r) || !r.thing || !ours(r.thing) || r.state !== 'planned');
  const took = !!day && ids.some((x) => { const h = ours(x) ? c.s.get(occ(x, day)) : undefined; return !!h && !isThing(h) && h.state === 'done' && !ids.includes(h.id); });
  // Its own line on the Body page goes with it, unless a dose that was taken stands on it.
  return { took, rest: rest.filter((r) => r.gone || !isThing(r) || r.line?.unit !== 'dose' || !sameDose(r.name, name) || took || rest.some((h) => !h.gone && !isThing(h) && h.effects.some((e) => e.thing === r.id))) };
}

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

/** The change, and what is taken back with it. The answer to the question below adds to what stood when it was asked, so it is one answer in two changes: an Undo that took only the second would leave a sum that nobody confirmed. */
export function together(c: Ctx, at: Stamp): Stamp[] {
  const id = c.s.history.get(at)?.from, same = (x: Stamp) => timeIn(x) === timeIn(at);
  for (const k of id ? c.s.writes(id) : []) for (const o of c.s.history.get(k)?.ops ?? []) {
    const r = o.id === id && o.f === 'reply' ? o.v as Reply | undefined : undefined; if (!r?.change || !same(r.change) || !(o.was as Reply | undefined)?.question?.options.some((x) => x.key === 'stands')) continue;
    return [at, ...causedBy(c, id!).map((x) => x.at).filter((x) => !same(x) && !c.s.undone(x) && c.s.holds(x) && r.counts?.some((y) => timeIn(y) === timeIn(x)))];
  }
  return [at];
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
    if (others.length || lost) out.push([h, r, all, others]);
  }
  return out;
}
function one(c: Ctx, h: Happening, r: Reply, all: Change[], others: Change[]): void {
  const back = (x: Change) => c.s.undone(x.at), mine = all.filter((x) => !others.includes(x));
  // The question below is put by an answer that stands, and gives way to none of those it asks about.
  if (others.length && !over(r) && !r.asked?.length) {
    const a = others.map((x) => answerWith(c, h.id, x.at)).find((x) => !!x); if (!a) return;      // its answer is still on its way
    c.s.commit(c.w.me, [{ ...h, reply: { ...a, ...(r.asked ? { asked: r.asked } : {}) } as unknown as Record<string, unknown> }]); return;       // and what this one had made, if anything, is looked at with that answer
  }
  // Somebody took the sentence back on the other device, before it had heard of this answer. They meant the sentence.
  const devices = new Set(others.map((x) => deviceOf(x.at))), gone = [...devices].some((d) => { const own = others.filter((x) => deviceOf(x.at) === d); return own.some(back) && own.every((x) => back(x) || !c.s.holds(x.at)); });
  const stand = gone ? [] : mine.filter((x) => !c.s.undone(x.at)), ats = new Set(stand.map((x) => x.at)); c.s.agree(h.id, (x) => ats.has(x.at), 'vidura');
  const fresh = others.filter((x) => !r.asked?.some((k) => timeIn(k) === timeIn(x.at)) && !c.s.undone(x.at)); if (gone || r.chosen === 'no' || !fresh.length || (mine.length && !stand.length)) return;
  const here = sums(stand), there = sums(fresh), more = beyond(there, here); if (!more.length) return;
  const v: Voice = { address: '', lang: tongue(h.text ?? '') }, told = (xs: Sum[]) => xs.map((x) => c.f.money(x.n, x.unit)).join(' + '), deeds = answerWith(c, h.id, fresh.at(-1)!.at)?.deeds?.filter((d) => d.money) ?? [];
  const as = (xs: Sum[]): Deed[] => { const left = [...deeds]; return xs.map((x) => { const i = left.findIndex((d) => d.money!.minor === x.n && d.money!.currency === x.unit); return i < 0 ? { do: x.do, what: x.what, money: { minor: x.n, currency: x.unit }, when: x.day ? { day: x.day } : {} } : left.splice(i, 1)[0]; }); };
  const options: Option[] = here.length
    ? [{ key: 'stands', label: told(here), stands: true }, { key: 'other', label: told(there), deeds: as(there), instead: true }, ...(beyond(here, there).length ? [{ key: 'both', label: say('bothOf', {}, v), deeds: as(more) }] : [])]
    : [{ key: 'other', label: say('fileIt', {}, v), deeds: as(more) }, { key: 'stands', label: say('leaveIt', {}, v), stands: true }];
  const question = { text: here.length ? say('twoSums', { a: told(here), b: told(there) }, v) : say('oneSum', { b: told(more) }, v), options };
  c.s.commit(c.w.me, [{ ...h, reply: { ...r, state: 'asking', question, asked: [...r.asked ?? [], ...fresh.map((x) => x.at)] } as unknown as Record<string, unknown> }]);
}
