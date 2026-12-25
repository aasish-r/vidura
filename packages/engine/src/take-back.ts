// "Undo", as a sentence. It means the last thing that was done before it was said, whenever it is read. It names what it takes back,
// and where that may not be what they meant, it takes nothing: it names the thing and asks.
import { heldByOther } from './both-said.ts';
import { type Change, EVENED, goesBy, type Id, isDoseId, isThing, livedOn, type Stamp, timeOf, wallAt } from '@vidura/core';
import type { Back } from '@vidura/assistant';
import { nameOf } from './answers/rows.ts';
import { run } from './commands.ts';
import { L } from './lines.ts';
import { causedBy } from './twins.ts';
import { type Reply, replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** The words of a sentence are not a change: they stay. */
const words = (c: Ctx, id: Id): boolean => { const r = c.s.recs.get(id); return goesBy(id, 'reads:went') || (!!r && !isThing(r) && r.act === 'said'); };
/** What the phone counted or a calendar brought was done by nobody, so nobody means it. */
const brought = (c: Ctx, x: Change): boolean => x.by === 'vidura' && !x.from && x.ops.some((o) => { const r = c.s.recs.get(o.id); return r?.via === 'measured' || r?.via === 'read'; });

/** The newest change before the sentence `own` that still stands, and when it was said or done. What was taken back and put back again stands. What was filed only after that, of a sentence said before it, counts from when it was said. */
function lastBefore(c: Ctx, own: Id): { x: Change; key: Stamp } | undefined {
  const all = [...c.s.history.fresh()], gone = new Set(all.map((x) => x.undoes).filter(Boolean)), end = c.s.wrote(own, 'act'); let best: { x: Change; key: Stamp } | undefined;
  for (const x of all) {
    if (x.undoes || x.say === EVENED || (gone.has(x.at) && c.s.undone(x.at)) || x.from === own || brought(c, x)) continue;
    if (x.forget ? x.by !== c.w.me : !x.ops.length || !(c.s.holds(x.at) || c.s.removes(x.at) || heldByOther(c, x.at)) || x.ops.every((o) => words(c, o.id))) continue;
    const key = end && x.at > end && x.from ? c.s.wrote(x.from, 'act') ?? x.at : x.at; if (end && key > end) continue;
    if (!best || key > best.key || (key === best.key && x.at > best.x.at)) best = { x, key };
  }
  return best;
}
/** What a change was about, by name: what happened or is planned before the things it needed. "Lunch", and not the account and the kind of spending that came with the first one. */
function about(c: Ctx, x: Change): { what?: string; of: Id[] } {
  const recs = [...new Set(x.ops.map((o) => o.id))].flatMap((id) => { const r = c.s.recs.get(id); return r && !words(c, id) && !(isThing(r) && r.role === 'side') ? [r] : []; });
  const best = [recs.filter((r) => !isThing(r)), recs.filter((r) => isThing(r) && r.role !== 'line'), recs].find((l) => l.length) ?? [], names = new Map<Id, string>();
  // A medicine is always among the names, and first: whoever reads "Lunch" would not know that a tablet no longer rings (#121).
  const doses = recs.filter((r) => isDoseId(c.s, r.id)); for (const r of [...doses, ...best]) { const name = isThing(r) ? r.name : nameOf(c.s, r) || (r.thing ? (c.s.recs.get(r.thing) as { name?: string } | undefined)?.name ?? '' : ''), of = isThing(r) ? r.id : r.thing ?? r.id; if (name && !names.has(of)) names.set(of, name); }
  const pills = new Set(doses.map((r) => (isThing(r) ? r.id : r.thing ?? r.id))), all = [...names], tablets = [...new Set(all.filter(([id]) => pills.has(id)).map(([, n]) => n))], rest = all.filter(([id, n]) => !pills.has(id) && !tablets.includes(n)).map(([, n]) => n), clean = (n: string) => n.replace(/[.?!]+$/, '');
  const named = tablets.length ? [...tablets, ...(rest.length === 1 ? rest : [])].map(clean).join(', ') : rest[0], more = tablets.length ? (rest.length > 1 ? rest.length : 0) : rest.length - 1; return { of: [...names.keys()], ...(named ? { what: more ? L.andMore(named, more) : clean(named) } : {}) };
}

/** `yes`: the change they said yes to. */
export function takeBack(c: Ctx, own: Id, yes?: string): Back & { of: Id[] } {
  const last = yes ? undefined : lastBefore(c, own), at = yes ? c.s.numberOf(yes) : last?.x.at, x = at ? c.s.history.get(at) : undefined;
  if (last?.x.forget) return { is: 'forgotten', of: [] };
  if (!at || !x || c.s.undone(at) || !(c.s.holds(at) || c.s.removes(at) || heldByOther(c, at))) return { is: 'nothing', of: [] };
  const { what, of } = about(c, x);
  if (last && what) {
    const end = c.s.wrote(own, 'act') ?? '~', me = c.s.get(own), day = me && !isThing(me) ? me.when.day : c.today, wall = wallAt(Math.floor(timeOf(last.key) / 60_000_000), c.w.zone), on = livedOn(c.w, wall);
    const since = [...c.s.haps()].filter((h) => { const s = c.s.wrote(h.id, 'act') ?? ''; return h.act === 'said' && h.id !== own && h.id !== x.from && s > last.key && s < end; });
    // Words that were only kept, or are still to be read: perhaps those are meant.
    const kept = since.some((h) => { const r = replyOf(h); return !causedBy(c, h.id).length && (!r || r.state === 'kept' || r.state === 'reading' || (!!r.deeds?.length && r.deeds.every((d) => d.do === 'words'))); });
    // A ring that comes or goes, with other things said since. Nobody would see which.
    const medicine = since.length > 0 && x.ops.some((o) => isDoseId(c.s, o.id));
    // Something else was answered since, and whoever says "undo" now looks at that. It may have said "Noted." and changed nothing. An "undo" is no such sentence: the next one goes a step further.
    // Its change comes right after its words, before anything else is said. A question that still stands open is left to its answer.
    const said = since.map((h) => c.s.wrote(h.id, 'act')!).sort(), undos = [...c.s.history.fresh()].filter((y) => y.undoes).map((y) => y.at), wasUndo = (at: Stamp) => { const next = said.find((s) => s > at) ?? end; return undos.some((u) => u > at && u < next); };
    const shown = (r: Reply | undefined) => !!r && (!!r.show || !!r.go || !!r.could || !!r.ask || (!!r.shows && !r.line) || !!r.cards);   // looked up, and nothing said about having done something (#75)
    const between = since.some((h) => { const r = replyOf(h); return r?.state !== 'asking' && r?.state !== 'choosing' && !shown(r) && !wasUndo(c.s.wrote(h.id, 'act')!); });
    if (between || kept || medicine || on < day) return { is: 'doubt', of, change: at, what, day: on, clock: wall.slice(11) };
  }
  const d = run(c, { do: 'undo', change: at }); if (!d.ok) return { is: 'nothing', of: [], ...(d.line ? { line: d.line } : {}) };
  return { is: 'done', of, ...(what ? { what } : {}), ...(d.line ? { line: d.line } : {}) };
}
