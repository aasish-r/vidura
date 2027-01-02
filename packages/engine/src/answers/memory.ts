// What Vidura knows (docs/decisions/259, 260): the list under the tag Memory, one of them opened, and the page of a person. Each says where it is from, and each is changed and deleted like a note.
import { addDays, carries, type Day, dayNo, dow, goesBy, type Happening, type Id, isMemory, isTask, isThing, keptForThem, LIMIT_IDS, linksOf, livedOn, memories, spotOf, tagKey, type Thing } from '@vidura/core';
import type { Row } from '../api.ts';
import { ways } from '../deleting.ts';
import { upper, weekday } from '../format.ts';
import { P } from '../further-lines.ts';
import { L } from '../lines.ts';
import type { Memories, NoteViews } from '../views/notes.ts';
import type { Ctx } from '../views/types.ts';
import { isQuiet, mayWarn, warning } from '../quiet.ts';
import { shortDate } from './drawing.ts';
import { byHand, cardSent, dateOf as date, factText, live, whence } from './known.ts';
import { goTo, nameOf, nextDay, taskRow } from './rows.ts';
import { tagsOf } from './tags.ts';

/** How many of a list are shown first. */
const FEW = 6, WEEKS = 13, AHEAD = 60;
export const ALL = `tag:${tagKey('Memory')}`, QUIET = 'memory:quiet', ENDED = 'memory:ended';

/** What the days themselves show: what is done with somebody on the same weekday in most of the last thirteen weeks. Counted anew each time and never kept, so it cannot go stale, and there is nothing to correct. */
function counted(c: Ctx, of?: Id): Row[] {
  const by = new Map<string, { who: Thing; name: string; hs: Happening[] }>(), out: Row[] = [], middle = <T>(xs: T[]): T => [...xs].sort((a, b) => (a < b ? -1 : 1))[Math.floor(xs.length / 2)];
  for (const h of c.s.between(addDays(c.today, -7 * WEEKS), addDays(c.today, -1))) {
    if (h.act !== 'do' || h.state !== 'done' || !h.when.start) continue; const t = c.s.find(h.thing), who = [h.about, t?.about].map((id) => c.s.find(id)).find((x) => x?.role === 'person' && x.id !== c.w.me && (!of || x.id === of)), name = who && nameOf(c.s, h); if (!who || !name) continue;
    const k = `${who.id}|${name}`, x = by.get(k); if (x) x.hs.push(h); else by.set(k, { who, name, hs: [h] });
  }
  for (const [k, { who, name, hs }] of [...by].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const days = Array.from({ length: 7 }, (_, d) => hs.filter((h) => dow(h.when.day) === d)), most = days.reduce((a, b) => (b.length > a.length ? b : a)), weeks = new Set(most.map((h) => Math.floor((dayNo(c.today) - 1 - dayNo(h.when.day)) / 7))).size; if (weeks <= WEEKS / 2) continue;
    out.push({ id: `counted:${k}`, name: P.mostDays(name, weekday(most[0].when.day), c.f.clock(middle(most.map((h) => h.when.start!.slice(11))))), note: [P.countedToday(weeks, WEEKS), ...(of ? [] : [who.name])].join('. '), go: { to: 'person', id: who.id } });
  }
  return out;
}
/** One of them in a list: where it is from, and its tags. `of`: whose page or which list it stands on, which need not say it again. */
const row = (c: Ctx, t: Thing, of?: Id | string): Row => { const tags = tagsOf(c, t).filter((x) => x.on && tagKey(x.name) !== tagKey('Memory') && x.of !== of && `tag:${tagKey(x.name)}` !== of).map((x) => x.name); return { id: t.id, name: factText(c, t), note: [whence(c, t), tags.join(', ')].filter(Boolean).map((s, i, all) => (i < all.length - 1 && !/[.!?]$/.test(s) ? `${s}.` : s)).join(' '), go: { to: 'note', id: t.id } }; };
/** What was concluded and nobody has looked at comes first, then the newest. */
const sorted = (ts: Thing[]): Thing[] => { const key = (t: Thing) => `${t.via === 'worked' && !t.right ? 1 : 0}${t.made ?? '0'}${t.id}`; return [...ts].sort((a, b) => (key(a) < key(b) ? 1 : -1)); };
const listOf = (rows: Row[]): Memories | undefined => (rows.length ? { rows, few: FEW, ...(rows.length > FEW ? { all: P.moreOf(rows.length - FEW) } : {}) } : undefined);
const inUse = (c: Ctx): Thing[] => memories(c.s).filter(live), told = (c: Ctx): Thing[] => inUse(c).filter((t) => !isQuiet(c, t));
/** All of them about one person or thing, as they stand on its page. */
export function memoriesOf(c: Ctx, of: Thing): Memories | undefined { const all = sorted(told(c).filter((t) => carries(c.s, t, of))), own = all.map((t) => row(c, t, of.id)), days = of.role === 'person' ? counted(c, of.id) : []; return listOf([...own.slice(0, 1), ...days, ...own.slice(1)]); }
/** Under "All": one quiet line. */
export const keptRow = (c: Ctx): Row | undefined => { const n = told(c).filter(keptForThem).length; return n ? { id: 'memory', name: P.memoriesKept(c.f.count(n, 'thing', 'things')), go: { to: 'notes', filter: ALL } } : undefined; };
/** The words on them, beside the ones on notes: each has its list. */
export const memoryWords = (c: Ctx): string[] => told(c).flatMap((t) => (t.tagWords ?? []).filter((w) => tagKey(w) !== tagKey('Memory')));

type List = Pick<NoteViews['notes']['out'], 'memories' | 'more' | 'places' | 'line'>;
/** The places they said where they are. Never where that is. */
export const placesOf = (c: Ctx): { id: Id; name: string; ask: string }[] => c.s.things('place').filter((t) => !!spotOf(t)).sort((a, b) => (a.name < b.name ? -1 : 1)).map((t) => ({ id: t.id, name: t.name, ask: P.forgetPlace(t.name) }));
/** What of them stands under this filter. */
export function underFilter(c: Ctx, filter: string): List {
  const before = memories(c.s).filter((t) => !live(t)).sort((a, b) => ((a.closed ?? a.made ?? '') < (b.closed ?? b.made ?? '') ? 1 : -1)), hush = sorted(inUse(c).filter((t) => isQuiet(c, t))), list = (ts: Thing[]): List => { const m = listOf(ts.map((t) => row(c, t, filter))); return m ? { memories: m } : {}; };
  if (filter === ENDED) return { ...list(before), line: P.endedLine }; if (filter === QUIET) return { ...list(hush), line: P.quietLine };
  if (filter !== ALL) { const of = c.s.find(filter); return list(sorted(told(c).filter((t) => (of ? carries(c.s, t, of) : t.tagWords?.some((w) => `tag:${tagKey(w)}` === filter))))); }
  const own = sorted(told(c)).map((t) => row(c, t, ALL)), first = own.findIndex((_, i) => { const t = sorted(told(c))[i]; return t.via !== 'worked' || !!t.right; }), at = first < 0 ? own.length : first, rows = [...own.slice(0, at), ...counted(c), ...own.slice(at)], m = listOf(rows), sent = cardSent(c).length;
  const places = placesOf(c);
  const more: Row[] = [...(hush.length ? [{ id: 'quiet', name: P.quietOnes(hush.length), go: { to: 'notes' as const, filter: QUIET } }] : []), ...(before.length ? [{ id: 'ended', name: P.endedOnes(before.length), go: { to: 'notes' as const, filter: ENDED } }] : []), ...(sent ? [{ id: 'card', name: P.always, note: P.goWithAll(sent), go: { to: 'card' as const } }] : [])];
  return { ...(m ? { memories: m } : { line: P.knowNothing }), more, ...(places.length ? { places } : {}) };
}

/** Something it stands on: a sentence with its day, or a note. */
function ground(c: Ctx, id: Id): Row[] {
  const r = c.s.get(id); if (!r) return []; const go = goTo(c, r); if (isThing(r)) return [{ id, name: r.name, note: P.noteKind, ...(go ? { go } : {}) }];
  return [{ id, name: r.act === 'said' ? L.quote(r.text ?? '') : nameOf(c.s, r), note: date(c, r.when.day), ...(go ? { go } : {}) }];
}
/** One memory. It is the page of a note, with where it is from in the middle of it. */
export function memoryPage(c: Ctx, t: Thing): NoteViews['note']['out'] {
  const called = goesBy(t.id, 'address'), limit = (Object.values(LIMIT_IDS) as string[]).includes(t.id), on = live(t), day = t.made ? date(c, livedOn(c.w, t.made)) : '', from = (t.from ?? []).flatMap((x) => ground(c, x.id)), was: Thing[] = []; for (let b = c.s.find(t.replaces); b && isMemory(b) && !was.includes(b); b = c.s.find(b.replaces)) was.push(b);
  const used = c.s.touching(t.id).filter((h) => h.act === 'said' && h.effects.some((e) => e.kind === 'uses' && e.thing === t.id)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1)).slice(0, 20), del = on || t.state === 'dropped' ? ways(c, t.id) : undefined;
  const source = t.via === 'worked' ? P.concludedOn(day, from.length, !!t.right) : t.own || !from.length ? whence(c, t) : t.from?.some((x) => x.as === 'note') ? P.fromANote(day) : P.saidOn(day);
  return {
    title: factText(c, t), text: t.text && t.text !== t.name && !called ? t.text : '', when: day, ...(on && !limit ? { words: called ? t.text ?? '' : t.name } : {}), files: [], ...(on ? { tags: tagsOf(c, t) } : {}), ...(del ? { del } : {}),
    memory: {
      source, from, ...(on && t.via === 'worked' && !t.right ? { judge: true as const } : {}), ...(on && !called && !limit && !warning(t) ? { quiet: isQuiet(c, t) } : {}), ...(on && !called && !isQuiet(c, t) ? { card: !!t.always } : {}), ...(on ? {} : { ended: P.endedOn(t.closed ? date(c, livedOn(c.w, t.closed)) : '') }),
      foot: on ? [isQuiet(c, t) ? P.quietLine : '', limit ? '' : byHand(t) ? P.yours : P.rewrite].filter(Boolean).join(' ') : '', before: was.map((x) => ({ id: x.id, name: factText(c, x), note: x.closed ? P.until(date(c, livedOn(c.w, x.closed))) : P.neverUsed, go: { to: 'note' as const, id: x.id } })),
      usedIn: used.map((h) => ({ id: h.id, name: h.text ?? '', lead: shortDate(c, h.when.day), go: { to: 'turn' as const, id: h.id } })),
    },
  };
}

/** Everything that carries one person's tag: what Vidura knows, their own notes, and what is coming. */
export function personPage(c: Ctx, id: Id): NoteViews['person']['out'] {
  const p = c.s.find(id); if (p?.role !== 'person' || p.id === c.w.me) return { title: '', note: '', notes: [], coming: [], more: [] };
  const mine = (t: Thing): boolean => !t.with && !t.sealed && (t.about === id || linksOf(c.s, t).includes(p)), notes = c.s.things('note').filter((t) => !keptForThem(t) && mine(t)).sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? 1 : -1)), m = memoriesOf(c, p), hush = inUse(c).filter((t) => isQuiet(c, t) && carries(c.s, t, p)).length;
  const ahead = c.s.between(c.today, addDays(c.today, AHEAD)).filter((h) => h.act === 'do' && h.state === 'planned' && (h.about === id || [c.s.find(h.thing)].some((t) => !!t && mine(t))) && (h.when.start ?? '9') > c.now), seen = new Set<Id>(), next = ahead.filter((h) => { const k = h.thing ?? h.id; return !seen.has(k) && !!seen.add(k); });
  const tasks = c.s.things('task').filter((t) => isTask(t) && mine(t) && !seen.has(t.id) && !nextDay(c, t)), n = told(c).filter((t) => carries(c.s, t, p)).length + notes.length;
  return {
    title: p.name, note: [p.text ? `${upper(/^(a|an|the|my|your) /i.test(p.text) ? p.text.replace(/^my /i, 'your ') : P.yourWho(p.text))}.` : '', P.carryTag(n)].filter(Boolean).join(' '), ...((x) => (x.length ? { called: x } : {}))((c.groups?.all() ?? []).filter((g) => !g.over).flatMap((g) => g.people.filter((m) => m.is === id).map((m) => ({ group: g.id, who: m.id, title: g.name, name: m.own ?? m.name, as: [m.own ? m.name : '', ...m.nicks ?? []].filter(Boolean).join(', ') || m.name })))), ...(m ? { memories: m } : {}),
    notes: notes.map((t) => { const g = tagsOf(c, t).filter((x) => x.on && x.of !== id).map((x) => x.name); return { id: t.id, name: t.name, strong: true as const, note: [...g, t.made ? date(c, livedOn(c.w, t.made)) : ''].filter(Boolean).join(', '), go: { to: 'note' as const, id: t.id } }; }),
    coming: [...next.map((h): Row => { const go = goTo(c, h); return { id: h.id, name: nameOf(c.s, h), note: `${upper(h.when.day === c.today ? 'today' : dayNo(h.when.day) - dayNo(c.today) < 7 ? weekday(h.when.day) : date(c, h.when.day))}${h.when.start ? `, ${c.f.clock(h.when.start)}` : ''}`, ...(go ? { go } : {}) }; }), ...tasks.map((t) => taskRow(c, t))],
    more: hush ? [{ id: 'quiet', name: P.quietOnes(hush), go: { to: 'notes', filter: QUIET } }] : [],
  };
}
