// "Is Zorbix a medicine?", answered "No" after somebody had put it to another hour, moved one evening of it, ticked it or stopped it. The answer writes it down anew, as no
// medicine, and what they had done to it goes with it. Without that it rang at both hours, or came again after it was ticked (#86, rows 55 and 57).
import { addDays, canon, deviceOf, fold, type Change, doseName, EVENED, type Happening, isDose, isThing, occ, occurrence, type Rec, type Rule, sameDose, type Stamp, type Id, type Thing } from '@vidura/core';
import type { Deed } from '@vidura/assistant';
import { oftenOf } from './doses.ts';
import { replyOf, WAITS_DAYS } from './reply.ts';
import { aboutOne, causedBy, timeIn } from './twins.ts';
import type { Ctx } from './views/types.ts';

type Next = Rec | { id: Id; gone: true };
/** An hour of that medicine as the sentence said it, as it stands now, and its days that somebody ticked, left out or moved. */
interface Hour { said: Rule; now: Thing; days: Happening[] }
/** `goes`: all that the sentence had made of that medicine and that is there still. */
export interface Since { name: string; deeds: Deed[]; hours: Hour[]; goes?: Id[] }

/** What the button says, on the hours and the days that stand now. One that was stopped is not begun again. Nothing where the answer is about something else, or where none of its hours is there. */
export function sinceSaid(c: Ctx, id: Id, deeds: Deed[], had: Deed[]): Since | undefined {
  const name = deeds.some((d) => d.dose) ? undefined : aboutOne(deeds, had); if (!name) return undefined;
  const said = new Map<Id, Rule>(), called = new Map<Id, string>(); for (const x of causedBy(c, id)) for (const o of x.ops) { if (o.f === 'rule' && o.v) said.set(o.id, o.v as Rule); if (o.f === 'name' && o.v) called.set(o.id, o.v as string); }
  const hours = [...said].flatMap(([k, rule]): Hour[] => { const t = c.s.get(k); return t && isThing(t) && t.role === 'rhythm' && t.rule && isDose(c.s, t) && [called.get(k) ?? '', doseName(c.s, t), t.name].some((n) => sameDose(n, name)) ? [{ said: rule, now: t, days: c.s.touching(k).filter((x) => x.act === 'do' && x.thing === k && !!x.slot && (x.state !== 'planned' || !!x.moves?.length)) }] : []; }), renamed = (h: Hour) => !sameDose(h.now.name, name);
  // Also where nobody has touched it: what goes, goes with the answer, and an Undo of the answer brings it back. Without that nothing rang any more (#86, row 72).
  if (!hours.length) return undefined;
  const left = [...hours]; return { name, hours, deeds: deeds.flatMap((d) => {
    const i = left.findIndex((h) => h.said.at === d.when.at); if (i < 0) return [d]; const [hour] = left.splice(i, 1), { said: was, now } = hour, what = renamed(hour) ? under(d.what, name, now.name) : d.what; if (now.state === 'dropped') return []; if (canon(now.rule) === canon(was)) return [{ ...d, what }];
    const { until, ...often } = oftenOf(now.rule) ?? {}, { days: _, ...rest } = d, { untilDay: __, ...when } = d.when;
    return [{ ...rest, what, repeat: often.months ? 'monthly' as const : often.on ? 'weekly' as const : 'daily' as const, ...(Object.keys(often).length ? { days: often } : {}), when: { ...when, at: now.rule!.at, ...(until ? { untilDay: until } : {}) } }];
  }) };
}
/** The words with the new name in the place of the old one. */
const under = (what: string, was: string, name: string): string => { const i = what.toLowerCase().indexOf(was.toLowerCase()); return i < 0 ? name : what.slice(0, i) + name + what.slice(i + was.length); };

/** The same records, with what was done since. What it was before goes, all of it, or two would ring. */
export function withSince(c: Ctx, since: Since, recs: Next[]): Next[] {
  const out = [...recs], used = new Set<Id>();
  for (const h of [...since.hours].sort((a, b) => Number(a.now.state === 'dropped') - Number(b.now.state === 'dropped'))) {
    const i = out.findIndex((r) => 'role' in r && r.role === 'rhythm' && !used.has(r.id) && r.rule?.at === h.now.rule!.at), to = i < 0 ? undefined : out[i] as Thing;
    if (to) { used.add(to.id); out[i] = { ...to, rule: h.now.rule! }; }
    for (const x of h.days) { if (to) out.push({ ...x, id: occ(to.id, x.slot!), thing: to.id, effects: x.effects.filter((e) => e.unit !== 'dose') }); out.push({ id: x.id, gone: true }); }
  }
  const there = new Set(out.map((r) => r.id)); for (const id of new Set([...since.hours.map((h) => h.now.id).filter((i) => c.s.get(i)), ...since.goes ?? []])) if (!there.has(id)) out.push({ id, gone: true });
  return out;
}
/** "Only today", after somebody gave the medicine other days than the sentence that had moved it: their days stay, and every other day has the hour again that it had before (#86, row 58).
 *  Said as an evening out and under their change, so an Undo of theirs still finds it. Where they have said another hour as well, that one stands. */
export function hourBefore(c: Ctx, id: Id, ids: Id[]): void {
  for (const k of new Set(ids)) {
    const now = c.s.get(k), ours = causedBy(c, id).filter((x) => !c.s.undone(x.at)).flatMap((x) => x.ops.flatMap((o) => (o.id === k && o.f === 'rule' && o.v ? [{ at: x.at, o }] : []))), first = ours[0]?.o.was as Rule | undefined, last = ours.at(-1)?.o.v as Rule | undefined;
    if (!now || !isThing(now) || !now.rule || !first?.at || !last || first.at === last.at || now.rule.at !== last.at) continue; const by = c.s.wrote(k, 'rule');
    if (by && !ours.some((x) => x.at === by)) c.s.restate('vidura', k, 'rule', { ...now.rule, at: first.at }, by);
  }
}

const pairDays = ({ from: _, minutes: __, ...r }: Rule) => canon(r);
/** A medicine of a sentence, and what "No, it is no medicine" had made of it. One of them is there and the other is away; where both or neither is, there is nothing to take over. */
function pairs(c: Ctx): [Thing, Thing][] {
  const out: [Thing, Thing][] = [], thing = (id: Id) => { const r = c.s.forgotten.has(id) ? undefined : c.s.asWritten(id); return r && isThing(r) && r.role === 'rhythm' && r.rule && !c.s.newer(id) ? r : undefined; };
  const makes = (x: Change): Id[] => x.ops.flatMap((o) => (o.f === 'role' && o.v === 'rhythm' && o.was === undefined ? [o.id] : []));
  for (const h of c.s.between(addDays(c.today, -WAITS_DAYS), c.today)) {
    const r = h.act === 'said' ? replyOf(h) : undefined; if (!r?.change || (!r.less?.length && !r.asked?.length)) continue;
    const all = causedBy(c, h.id), no = all.find((x) => timeIn(x.at) === timeIn(r.change!)); if (!no || no.old) continue;
    const made = makes(no).flatMap((id) => thing(id) ?? []).filter((t) => !t.serves && !t.does?.some((e) => e.unit === 'dose')), old = [...new Set(all.flatMap((x) => (x.at < no.at ? makes(x) : [])))].flatMap((id) => thing(id) ?? []).filter((t) => !!t.serves || !!t.does?.some((e) => e.unit === 'dose'));
    for (const y of made) {
      const rule = no.ops.find((o) => o.id === y.id && o.f === 'rule')?.v as Rule | undefined, alike = old.filter((x) => !!rule && pairDays(x.rule!) === pairDays(rule)), named = alike.filter((x) => fold(y.name).includes(fold(x.name))), same = alike.length > 1 ? named : alike, [x] = same.length ? same : made.length === 1 ? old : [];
      if (x && (same.length === 1 || old.length === 1) && c.s.isOff(x.id) !== c.s.isOff(y.id)) out.push(c.s.isOff(x.id) ? [y, x] : [x, y]);
    }
  }
  return out;
}
type Put = { id: Id; f: string; v: unknown; src: Stamp };
/** A day that was ticked or left out on the one that is away now was this very day of the one that is there, or it would ring once more (#86, row 66). It says what should be and not what to turn back:
 *  the last thing somebody did to that day holds, whichever of the two they did it to. Is a mark that went over taken back, the day is open again. The mark keeps the change it came from. Nothing comes back when all is well. */
export function sameMarks(c: Ctx): (() => void) | undefined {
  const set: Put[] = [], gone: Id[] = [], at = (id: Id, f: string) => c.s.regs.get(id)?.[f];
  /** The change that said how this day stands, where somebody did it to this very record, and it was not taken back. */
  const deed = (id: Id, f = 'state'): Stamp | undefined => { const src = at(id, f)?.src, x = src ? c.s.history.get(src) : undefined; return x && !x.old && x.say !== EVENED && x.ops.some((o) => o.id === id && o.f === f) && !c.s.undone(x.at) ? x.at : undefined; };
  for (const [to, off] of pairs(c)) for (let i = -WAITS_DAYS; i <= WAITS_DAYS; i++) {
    const d = addDays(c.today, i), id = occ(to.id, d), from = occ(off.id, d), here = c.s.asWritten(id) as Happening | undefined, lies = c.s.asWritten(from) as Happening | undefined; if ((!here && !lies) || c.s.forgotten.has(id) || c.s.forgotten.has(from) || c.s.newer(id) || c.s.newer(from)) continue;
    // Taken on one device and moved on the other, apart: it was taken.
    const mark = lies?.did !== undefined ? deed(from, 'did') : undefined, there: Happening | undefined = mark ? { ...lies!, state: 'done', when: lies!.did! } : lies;
    const theirs = mark ?? deed(from), did = deed(id), by = did ? c.s.history.get(did) : undefined;
    // An answer that took a day along is nobody's word about that day where it is only planned, or where that answer does not stand any more: what was taken stays taken.
    const own = by?.from && theirs && (here?.state === 'planned' || c.s.isOff(id)) ? undefined : did, src = at(id, 'state')?.src, copied = !!src && src !== '0' && !!here && !own && !c.s.history.get(src)?.ops.some((o) => o.id === id) && c.s.history.get(at(id, 'state')!.at)?.say === EVENED;
    if (theirs && there && (there.state === 'done' || there.state === 'skipped') && !(own && own > theirs)) {
      const next = { ...occurrence(to, d), state: there.state, when: there.when, ...(there.did !== undefined ? { did: there.did } : {}) } as unknown as Record<string, unknown>, now = (here ?? {}) as unknown as Record<string, unknown>;
      // Only what differs, or it would be written for ever. And what this device has said once, and nobody has touched since, it does not say again: two versions that know other rules would never stop.
      const differs = [...new Set([...Object.keys(next), 'moves', 'did'])].filter((f) => f !== 'id' && canon(now[f]) !== canon(next[f])), away = c.s.isOff(id);
      const changes = [...c.s.writes(id), ...c.s.writes(from)].flatMap((k) => c.s.history.get(k) ?? []), end = changes.filter((x) => x.say !== EVENED).map((x) => x.at).sort().at(-1) ?? '';
      const said = changes.some((x) => x.say === EVENED && deviceOf(x.at) === c.s.device && x.at > end && x.ops.some((o) => o.id === id && o.src === theirs));
      if (!said && (away || differs.length)) { for (const f of differs) set.push({ id, f, v: next[f], src: theirs }); if (away) set.push({ id, f: 'gone', v: undefined, src: '0' }); }
      if (!c.s.isOff(from)) gone.push(from);
    }
    // And what had gone over to the other one goes from there, now that this one is there again.
    if (own && !theirs && there && !c.s.isOff(from) && at(from, 'state')?.src === own) gone.push(from);
    if (theirs) continue; if (copied && !c.s.isOff(id) && c.s.undone(src)) gone.push(id);
    // It is away again itself, by the hand of nobody, and what was done to it stands.
    else if (own && c.s.isOff(id) && here && here.state !== 'planned' && c.s.history.get(at(id, 'gone')?.at ?? '')?.say === EVENED) set.push({ id, f: 'gone', v: undefined, src: '0' });
  }
  return set.length || gone.length ? () => { c.s.restateAll('vidura', set); if (gone.length) c.s.commit('vidura', gone.map((id) => ({ id, gone: true as const })), { say: EVENED }); } : undefined;
}
