// Two devices that had not met each changed another part of one field: one the days of a medicine, the other its hour. The field is written whole and the later
// one wins, so the part of the earlier one was gone, and nobody was told. Whoever sees that puts it back on top (docs/decisions/060, proposal 043).
// Each part is what was said last about it and not taken back. It says what should stand and not what to turn back, so two devices may do it at once, and once more changes nothing.
import { canon, type Change, deviceOf, type Effect, EVENED, type Id, type Op, type Rule, type Stamp } from '@vidura/core';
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
  const all = new Map<string, Write[]>();
  for (const x of c.s.history.fresh()) for (const o of x.ops) if ((o.f === 'rule' || o.f === 'effects') && o.v && o.was) { const k = `${o.id} ${o.f}`, had = all.get(k); if (had) had.push({ at: x.at, o, c: x }); else all.set(k, [{ at: x.at, o, c: x }]); }
  return [...all.values()].filter((ws) => ws.some((w) => deviceOf(w.at) !== deviceOf(ws[0].at))).map((ws) => ws.sort((a, b) => (a.at < b.at ? -1 : 1)));
}
interface Lost { id: Id; f: string; v: unknown; src: Stamp }
/** Is a part lost? Asked first, so that nothing is written, sent or drawn anew when none is. */
export const lostParts = (c: Ctx): Lost[] => apart(c).flatMap((ws) => missing(c, ws) ?? []);
export function bothParts(c: Ctx): void {
  for (const { id, f, v, src } of lostParts(c)) try { c.s.restate(c.w.me, id, f, v, src); } catch (e) { if (!/^not written/.test((e as Error).message)) throw e; /* the two do not go together: the later one holds, as before */ }
}

function missing(c: Ctx, ws: Write[]): Lost | undefined {
  const { id, f, was: start } = ws[0].o, top = ws.find((w) => w.at === c.s.wrote(id, f)); if (!top || !c.s.get(id) || c.s.newer(id)) return undefined;
  /** Taken back, and not only asked to be: an Undo that found something newer here left this alone, and said so. */
  const back = (at: Stamp): boolean => ws.some((w) => w.c.undoes === at && !back(w.at)), said = ws.filter((w) => w.c.say !== EVENED && !w.c.undoes), stand = said.filter((w) => !back(w.at));
  // One sentence that two devices read has one answer (twins.ts). Which of them holds is settled there, and nothing is put together here.
  if (said.some((w) => w.c.from && said.some((x) => x.c.from === w.c.from && deviceOf(x.at) !== deviceOf(w.at)))) return undefined;
  // A payment that was shared among more people since is another payment.
  if (f === 'effects' && [start, ...ws.map((w) => w.o.v)].some((v) => !Array.isArray(v) || v.length !== (start as Effect[]).length || !v.some((e: Effect) => e.kind === 'moves'))) return undefined;
  const here = partsOf(f, top.o.v), first = partsOf(f, start), of = said.map((w) => ({ w, v: partsOf(f, w.o.v), was: partsOf(f, w.o.was) })), gave: Record<string, unknown> = {}, by = new Set<Write>(); let lost = false;
  for (const p in here) {
    // Something wrote here that this device cannot see any more, or not yet. Then it does not know who was last, and leaves it as it is.
    const known = new Set([first[p], ...of.map((x) => x.v[p])]); if (ws.some((w) => !known.has(partsOf(f, w.o.was)[p])) || !known.has(here[p])) return undefined;
    const last = of.findLast((x) => x.v[p] !== x.was[p] && stand.includes(x.w)); gave[p] = last ? last.w.o.v : start; if (last) by.add(last.w); if ((last?.v ?? first)[p] !== here[p]) lost = true;
  }
  if (!lost) return undefined; const v = made(f, gave, start, stand.filter((w) => by.has(w))), rule = v as Rule; if (f === 'rule' && rule.until && rule.until < rule.from) return undefined;
  // Said once by this device, and nobody has said anything since: whatever another one makes of it, they do not go on in turn.
  if (ws.some((w, i) => w.c.say === EVENED && deviceOf(w.at) === c.s.device && canon(w.o.v) === canon(v) && ws.slice(i).every((x) => x.c.say === EVENED))) return undefined;
  // Undo of the last sentence that stands finds it as its own.
  return { id, f, v, src: stand.at(-1)?.at ?? ws[0].o.wasSrc ?? '0' };
}
