// Two devices that had not met each changed another part of one field: one the days of a medicine, the other its hour. The field is written whole and the later
// one wins, so the part of the earlier one was gone, and nobody was told. Whoever sees that puts it back on top (docs/decisions/060, proposal 043).
// Each part is what was said last about it and not taken back. It says what should stand and not what to turn back, so two devices may do it at once, and once more changes nothing.
import { canon, type Change, deviceOf, type Effect, EVENED, History, type Id, isThing, type Op, type Rec, type Rule, type Stamp, isUndone, overUndos } from '@vidura/core';
import { replyOf } from './reply.ts';
import { stillOf, timeIn } from './twins.ts';
import type { Ctx } from './views/types.ts';

type Parts = Record<string, string>;
/** The parts of a field, each as text that can be compared. The first day is none of them: it goes with the others. */
const partsOf = (f: string, v: unknown): Parts => {
  if (f === 'rule') { const { freq, every, on, monthDay, until, at, zone, minutes } = v as Rule; return { days: canon({ freq, every: every ?? 1, on, monthDay }), last: canon(until), hour: canon({ at, zone }), long: canon(minutes) }; }
  return { sum: canon((v as Effect[]).map((e) => [e.n, e.unit])), lines: canon((v as Effect[]).map(({ n: _, unit: __, ...e }) => e)) };
};
/** Put together from the writes that gave each part. `by`: all of them, oldest first. */
function made(f: string, gave: Record<string, unknown>, start: unknown, by: Write[]): unknown {
  if (f === 'effects') return (gave.lines as Effect[]).map(({ n: _, unit: __, ...line }, i) => { const { n, unit } = (gave.sum as Effect[])[i]; return { ...line, ...(n === undefined ? {} : { n }), ...(unit === undefined ? {} : { unit }) }; });
  const { days, last, hour, long } = gave as Record<string, Rule>, moved = by.findLast((w) => (w.o.v as Rule).from !== (w.o.was as Rule).from);
  // What comes every so many days or weeks is counted from its first day, so that day goes with the days.
  const from = (days.every ?? 1) > 1 ? days.from : ((moved?.o.v ?? start) as Rule).from;
  return Object.fromEntries(Object.entries({ freq: days.freq, every: days.every, on: days.on, monthDay: days.monthDay, from, until: last.until, at: hour.at, minutes: long.minutes, zone: hour.zone }).filter(([, v]) => v !== undefined));
}

interface Write { at: Stamp; o: Op; c: Change }
/** Every write of a rule or of a payment that can still be undone, by record and field, oldest first. Only where two devices wrote. */
function apart(c: Ctx): Write[][] {
  const all = new Map<string, Write[]>(), limit = History.before(c.s.history.now());
  for (const x of c.s.history.fresh()) if (x.at >= limit) for (const o of x.ops) if ((o.f === 'rule' || o.f === 'effects') && o.v && o.was) { const k = `${o.id} ${o.f}`, had = all.get(k); if (had) had.push({ at: x.at, o, c: x }); else all.set(k, [{ at: x.at, o, c: x }]); }
  return [...all.values()].filter((ws) => ws.some((w) => deviceOf(w.at) !== deviceOf(ws[0].at))).map((ws) => ws.sort((a, b) => (a.at < b.at ? -1 : 1)));
}
interface Lost { id: Id; f: string; v: unknown; src: Stamp; whole: boolean }
/** Is a part lost? Asked first, so that nothing is written, sent or drawn anew when none is. */
export const lostParts = (c: Ctx): Lost[] => apart(c).flatMap((ws) => missing(c, ws) ?? []);
export function bothParts(c: Ctx): void {
  for (const { id, f, v, src } of lostParts(c)) try { c.s.restate(c.w.me, id, f, v, src); } catch (e) { if (!/^not written/.test((e as Error).message)) throw e; /* the two do not go together: the later one holds, as before */ }
}
/** `at` was taken back, and `kept` is what the Undo left alone because the whole field has been written since. Where only another part was, this one goes all the same. What is still left alone comes back, to be named. */
export function partsBack(c: Ctx, at: Stamp, kept: Op[]): Op[] {
  const done = new Set<Id>(), left = kept.filter((o) => {
    const ws = apart(c).find((x) => x[0].o.id === o.id && x[0].o.f === o.f), m = ws && missing(c, ws, at); if (!m) return true;
    try { c.s.restate(c.w.me, m.id, m.f, m.v, m.src, at); } catch (e) { if (!/^not written/.test((e as Error).message)) throw e; return true; } if (m.whole) done.add(o.id); return !m.whole;
  });
  return left.filter((o) => o.f !== 'from' || (!done.has(o.id) && left.some((x) => x.id === o.id && x.f !== 'from')));       // which sentences stand behind it is nothing that anybody changed
}
/** The parts that a sentence named, also where they were so before and the field does not show it: "every day at 9", and it was every day. What the answer said back counts as said.
 *  Nothing comes back when nobody can know any more, or not yet: its words were forgotten, or its answer is still on its way. */
function named(c: Ctx, w: Write): string[] | undefined {
  if (w.o.f !== 'rule' || !w.c.from || w.c.say === EVENED || w.c.undoes) return []; const h = c.s.get(w.c.from) as Rec | undefined, rec = c.s.get(w.o.id) as Rec | undefined; if (h && (isThing(h) || h.act !== 'said')) return [];
  const r = h && !isThing(h) ? replyOf(h) : undefined, card = r?.carded?.find((x) => rec && isThing(rec) && x.of === rec.serves); if (card) return card.said ?? [];       // confirmed on a card, which keeps what it changed
  const deeds = r?.deeds; if (!deeds || !rec || !isThing(rec)) return undefined;
  const same = (x?: string) => (x ?? '').toLowerCase() === rec.name.toLowerCase(), own = deeds.filter((d) => same(d.dose) || same(d.what)); return [...(own.some((d) => d.repeat || d.days) ? ['days'] : []), ...(own.some((d) => d.when.at) ? ['hour'] : [])];
}

/** Its own sentence was answered again, and what this wrote was taken off the records for that ("Only today", tapped on the laptop, of what the phone had filed for every day). The evening out of that sentence says so (`agree`), and the last one counts. */
function replaced(c: Ctx, ws: Write[], w: Write): boolean {
  const mine = (at?: Stamp) => !!at && timeIn(at) === timeIn(w.at), last = w.c.from ? ws.findLast((x) => x.c.say === EVENED && x.c.from === w.c.from && (mine(x.o.src) || mine(x.o.wasSrc))) : undefined; if (last && !mine(last.o.src)) return true;
  // Where somebody had written that field since, no evening out names it, and the answer itself says what it took back (#86, row 58).
  const h = w.c.from ? c.s.get(w.c.from) as Rec | undefined : undefined, r = h && !isThing(h) ? replyOf(h) : undefined, among = (all?: Stamp[]) => !!all?.some((x) => mine(x)); return !!r && (!stillOf(r.less)(w.c, w.o.id) || (among(r.asked) && !among(r.counts)));
}

/** `gone`: a change that is just being taken back. `whole`: nothing of it was said anew since. */
function missing(c: Ctx, ws: Write[], gone?: Stamp): Lost | undefined {
  const { id, f, was: start } = ws[0].o, top = ws.find((w) => w.at === c.s.wrote(id, f)); if (!top || !c.s.get(id) || c.s.newer(id)) return undefined;
  /** Taken back, and not only asked to be: an Undo that found something newer here left this alone, and said so. */
  const undos = new Map<Stamp, Stamp[]>(), known = new Map<Stamp, boolean>(); for (const w of ws) if (w.c.undoes) undos.set(w.c.undoes, [...undos.get(w.c.undoes) ?? [], w.at]);
  const back = (at: Stamp): boolean => overUndos(at, (x) => undos.get(x) ?? [], (x, got) => x === gone || settled.has(x) || isUndone(x, got), true, known), said = ws.filter((w) => w.c.say !== EVENED && !w.c.undoes), settled = new Set(ws.filter((w) => replaced(c, ws, w)).map((w) => w.at)), stand = said.filter((w) => !back(w.at));
  // One sentence that two devices read has one answer (twins.ts). Which of them holds is settled there, and nothing is put together here.
  if (said.some((w) => w.c.from && said.some((x) => x.c.from === w.c.from && deviceOf(x.at) !== deviceOf(w.at)))) return undefined;
  // What was taken back is older than what can be seen here. Then this device does not know what it was.
  if (ws.some((w) => w.c.undoes && !ws.some((x) => x.at === w.c.undoes))) return undefined;
  // A payment that was shared among more people since is another payment.
  if (f === 'effects' && [start, ...ws.map((w) => w.o.v)].some((v) => !Array.isArray(v) || v.length !== (start as Effect[]).length || !v.some((e: Effect) => e.kind === 'moves'))) return undefined;
  const here = partsOf(f, top.o.v), first = partsOf(f, start), all = ws.map((w) => ({ w, v: partsOf(f, w.o.v), was: partsOf(f, w.o.was), says: named(c, w) })), sure = History.before(c.s.history.now() + 7 * 86_400_000), gave: Record<string, unknown> = {}, by = new Set<Write>(); let lost = false, whole = true;
  if (all.some((x) => !x.says)) return undefined;
  for (const p in here) {
    // Something wrote here that this device cannot see any more, or not yet. Then it does not know who was last, and leaves it as it is.
    const known = new Set([first[p]]); for (const x of all) { if (!known.has(x.was[p])) return undefined; if (said.includes(x.w)) known.add(x.v[p]); else if (!known.has(x.v[p])) return undefined; }
    const gives = all.filter((x) => said.includes(x.w) && (x.v[p] !== x.was[p] || x.says!.includes(p))), last = gives.findLast((x) => stand.includes(x.w)), want = (last?.v ?? first)[p]; gave[p] = last ? last.w.o.v : start; if (last) by.add(last.w);
    if (gone && last && last.w.at > gone && gives.some((x) => x.w.at === gone && x.v[p] !== x.was[p])) whole = false;
    if (want === here[p]) continue; lost = true;
    // Nobody who stands has said anything about it. Then it goes back only from what is known to have been taken back, and never because the one who said it is too old to be seen.
    // Another device may have said the same a few days before. So for the last week in which it can be seen at all, it is left alone.
    if (!last && !gives.some((x) => back(x.w.at) && x.v[p] === here[p] && x.w.at >= sure)) return undefined;
  }
  if (!lost) return undefined; const v = made(f, gave, start, stand.filter((w) => by.has(w))), rule = v as Rule; if (f === 'rule' && rule.until && rule.until < rule.from) return undefined;
  // Said once by this device, and nobody has said anything since: whatever another one makes of it, they do not go on in turn.
  if (ws.some((w, i) => w.c.say === EVENED && deviceOf(w.at) === c.s.device && canon(w.o.v) === canon(v) && ws.slice(i).every((x) => x.c.say === EVENED))) return undefined;
  // Undo of the last sentence that stands finds it as its own.
  return { id, f, v, src: stand.at(-1)?.at ?? ws[0].o.wasSrc ?? '0', whole };
}
