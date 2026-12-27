// A look ahead (#143): something is asked for, and before anybody answers they see their days before and after it. Nothing is saved until they keep it.
// What was asked and how it was changed stands on the sentence. The picture is worked out from the records each time it is drawn; only what was kept is stored as it was.
// Fetched when a sentence opens one. When it does not come nothing is changed, and that is said.
import { english, foreign, type Hands, lengthOf, tongue as tongueOf } from '@vidura/assistant';
import { addDays, type Ahead, ASSUMED, type Clock, type Day, dow, type Id, instant, isThing, keepAhead, limitsOf, longerDays, lookAhead, type Part, type Said, type Stamp, tookBefore, type Wall, type Wanted, wallAt } from '@vidura/core';
import type { Done } from './api.ts';
import { goodWorks, holdsOf, sides, usualDay, workRecs } from './hours-record.ts';
import { allOf, saysIn, type Says, type Tongue, TONGUES } from './ahead-lines.ts';
import type { AheadOut, Bar, DayBars, LimitsForm } from './views/day.ts';
import { HOME, knowsNothing, lookGone, lookOn } from './look-open.ts';
import { apartOf, asked, inOrder, lastBeside, lastStep, mend, putAside, toldTasks, untaken, withTold } from './look-told.ts';
import { madeOf } from './made-of.ts';
import type { Reply } from './reply.ts';
import type { Ctx, Impl } from './views/types.ts';
import type { Views } from './views/index.ts';

/** What stands on the sentence. `later`: the day behind the second answer. `kept`: the picture as it was when it was kept. */
/** `back`: how it was before the last change, for "undo" said on its page. */
export interface Look { back?: Pick<Look, 'wants' | 'said' | 'way' | 'later' | 'first' | 'called' | 'back' | 'sure'> & { /** The last change beside the picture, when this one was made. */ other?: Stamp }; /** What could be taken back before each thing was told. */ older?: { t: Id; back?: NonNullable<Look['back']> }[]; wants: Wanted[]; said: Said; way: 'asked' | 'later' | 'no'; later?: Day; /** Another hour was taken than the one that was asked for, and this one was. */ first?: Wall; /** "The Meridian website": as the person said it. */ called?: Record<Id, string>; /** They were asked what else there is, and said nothing. */ sure?: true; /** The sentences in which something else was told on its page, in their order. */ told?: Id[]; /** A question: it waits in the bell and does not ring. */ ask?: true; /** It stood on the list before it was looked at. */ task?: true; /** The change that kept it, and the one in which the hours of work were told here. */ change?: Stamp; hours?: Stamp; left?: true; kept?: AheadOut }
export type Asked = NonNullable<Parameters<NonNullable<Hands['ahead']>>[0]>;

const tongueIn = (said: string): Tongue => { if (english.only) return 'en'; const f = foreign(said); return TONGUES.find((t) => t === f) ?? (tongueOf(said) === 'hi' ? 'hi' : 'en'); };
const TAKES = /^(?:(?:please|kya main|should i|shall i|can i)\s+)?(?:take on|accept|agree to|say yes to|commit to|do|take up|aceptar|aceitar|accepter|assumere|accettare)\s+(?:the |a |an |la |le |el |o |il |l['’])?|\s+(?:übernehmen|annehmen|kar dun|kar loon|le lun|le loon|karun)$/iu;
const nameOf = (what: string): string => { const n = what.replace(TAKES, '').trim() || what; return n.charAt(0).toUpperCase() + n.slice(1); };
/** "Write the report would be ready" is no sentence. What begins with something to do is quoted. */
const DOES = /^(?:write|paint|give|go|make|build|design|prepare|draft|translate|edit|finish|help|visit|attend|join|take|move|clean|fix|plan|meet|teach|record|cook|bake|drive|run)(?!\p{L})/iu;
const TOO = /(?<!\p{L})(?:too|also|as well|bhi|también|também|aussi|auch|anche)(?!\p{L})/iu;

/** The look that a sentence opens, or nothing: then it is answered as before. `page`: where it was said. If a look is open there, "too" lays the new one beside it. */
export function begin(c: Ctx, id: Id, asks: Asked, text: string, page?: Id, question?: true): Look | undefined {
  const before = lookOn(c, page);
  const things = [...c.s.things('task')].filter((t) => t.state !== 'done' && t.state !== 'dropped' && !t.gone);
  const wants = asks.flatMap((x, i): Wanted[] => {
    const name = nameOf(x.name), w = { id: madeOf(id, 'look', i + 1), name, ...(x.about ? { about: x.about } : {}) }; if (things.some((t) => t.name.toLowerCase() === name.toLowerCase())) return [];
    // A day without hours of work is off already, and nothing is worked out for it.
    if (x.off) { const at = x.off.flatMap((d) => { const hs = hoursOn(c, d); return hs.length ? [{ start: wallAt(Math.max(hs[0].a, d === c.today ? Math.ceil(c.w.now / 15) * 15 : 0), c.w.zone), minutes: hs.at(-1)!.b - Math.max(hs[0].a, d === c.today ? Math.ceil(c.w.now / 15) * 15 : 0) }] : []; }).filter((p) => p.minutes > 0); return at.length ? [{ ...w, name: saysIn(tongueIn(text), c.today)('dayOff'), at, off: true as const }] : []; }
    if (x.at) { const ahead = x.at.filter((p) => p.start > c.now); return ahead.length && inWork(c, ahead) ? [{ ...w, at: ahead }] : []; }
    if (!x.due || x.due < c.today) return []; const guess = x.minutes ? undefined : tookBefore(c.s, name);
    return [{ ...w, due: x.due, ...(x.minutes ? { minutes: x.minutes } : guess ? { minutes: guess.minutes, guessed: true as const } : {}), ...(HOME.test(name) ? { home: true as const } : {}) }];
  });
  if (!wants.length || wants.length !== asks.length) return undefined;
  const called = Object.fromEntries(wants.flatMap((w) => { const at = text.toLowerCase().indexOf(w.name.toLowerCase()), the = at > 0 ? /(?<!\p{L})(?:the|la|le|el|il|lo|os|die|das|l['’])\s*$/iu.exec(text.slice(0, at))?.[0] : undefined; return the ? [[w.id, `${the}${text.slice(at, at + w.name.length)}`]] : []; }));
  return before && TOO.test(text) ? { ...before, wants: [...before.wants, ...wants], way: 'asked', called: { ...before.called, ...called } } : { wants, said: {}, way: 'asked', ...(question ? { ask: true as const } : {}), ...(Object.keys(called).length ? { called } : {}) };
}
/** A task that was filed with its hours and a last day, looked at before it has any on the plan. */
export function fit(c: Ctx, r: Reply): Look | undefined {
  const t = [...c.s.history.get(r.change as Stamp)?.ops ?? []].map((o) => c.s.find(o.id)).find((x) => x?.role === 'task' && x.state === 'open' && !!x.due && !!x.minutes); if (!t || c.s.touching(t.id).some((h) => h.thing === t.id && h.state === 'planned' && !!h.when.start)) return undefined;
  return { wants: [{ id: t.id, name: t.name, minutes: t.minutes!, due: t.due!.day, mine: true, ...(t.about ? { about: t.about } : {}), ...(HOME.test(t.name) ? { home: true as const } : {}) }], said: {}, way: 'asked', task: true };
}
/** A film in the evening is a choice like any other. Only what stands in the hours of work, or takes whole days, can push work aside. */
const hoursOn = (c: Ctx, d: Day): { a: number; b: number }[] => { const own = new Set(holdsOf(c).map((t) => t.id)); if (!own.size) { const a = instant(`${d}T${ASSUMED.at}` as Wall, c.w.zone); return ASSUMED.on.includes(dow(d)) ? [{ a, b: a + ASSUMED.minutes }] : []; } return c.s.between(d, d).flatMap((h) => (h.act === 'do' && h.state === 'planned' && h.when.start && own.has(h.thing ?? '') ? [{ a: instant(h.when.start, c.w.zone), b: instant(h.when.start, c.w.zone) + (h.when.minutes ?? 0) }] : [])).sort((x, y) => x.a - y.a); };
function inWork(c: Ctx, at: { start: Wall; minutes: number }[]): boolean {
  if (at.length > 1) return true; const a = instant(at[0].start, c.w.zone), b = a + at[0].minutes;
  return holdsOf(c).length > 0 && hoursOn(c, at[0].start.slice(0, 10) as Day).some((x) => x.a < b && x.b > a);
}

const over = (l: Look, r: Pick<Reply, 'change'>, c: Ctx): boolean => { const at = l.change ?? r.change; return !!l.kept && !!at && !c.s.undone(at as Stamp); };
const dueTo = (l: Look, d: Day): Wanted[] => l.wants.map((w) => (w.due && w.due < d ? { ...w, due: d } : w));
const clean = (a: Ahead): boolean => a.fresh.every((f) => !f.late && !f.none && !f.unknown) && !a.moved.length && !a.clash.length;
/** The day behind the second answer: the first one, whole weeks on, at which it fits and nothing moves. One that was said stands there as it was said. */
function laterDay(c: Ctx, l: Look, asked: Ahead): Day | undefined {
  if (l.later) return l.later; const due = l.wants.flatMap((w) => (w.due ? [w.due] : [])).sort().at(-1); if (!due || clean(asked) || asked.fresh.some((f) => f.unknown)) return undefined;
  for (let k = 1; k <= 4; k++) { const d = addDays(due, 7 * k); if (clean(lookAhead(c.w, dueTo(l, d), { ...l.said, still: true }))) return d; } return undefined;
}
/** As far as something told on this page has its day, but for what is months away: that is said beside the picture. */
const edgeOf = (c: Ctx, l: Look, later: Day | undefined): Day | undefined => { const last = ownEdge(l, later), far = last ? addDays(last, 28) : undefined; return last && far ? [last, ...toldTasks(c, l).flatMap((t) => (t.due && t.due.day <= far ? [t.due.day] : []))].sort().at(-1) : last; };
const ownEdge = (l: Look, later: Day | undefined): Day | undefined => [...l.wants.flatMap((w) => [w.due, ...(w.at ?? []).map((p) => p.start.slice(0, 10) as Day)]), l.way === 'later' ? later : undefined].filter((d): d is Day => !!d).sort().at(-1);
/** The way in which nothing has to give. Under "Not now" and beside a later day there is nothing to reckon it for. */
const longerFor = (c: Ctx, l: Look): ReturnType<typeof longerDays> => (l.way === 'asked' ? longerDays(c.w, l.wants, l.said, edgeOf(c, l, undefined)) : undefined);
function work(c: Ctx, l: Look): { a: Ahead; later?: Day } {
  const asked = lookAhead(c.w, l.wants, l.said, edgeOf(c, l, undefined)), later = laterDay(c, l, asked);
  return { a: l.way === 'later' && later ? lookAhead(c.w, dueTo(l, later), { ...l.said, still: true }, edgeOf(c, l, later)) : l.way === 'no' ? lookAhead(c.w, [], {}, edgeOf(c, l, undefined)) : asked, ...(later ? { later } : {}) };
}
/** The same picture has the same face. A plan that has changed since it was drawn is drawn again, and nothing is written. */
const face = (a: Ahead): string => { let h = 5381; for (const x of JSON.stringify([a.fresh, a.moved, a.clash])) h = (Math.imul(h, 33) ^ x.charCodeAt(0)) >>> 0; return h.toString(36); };

/** Hours in figures, for a form and beside a word: never more than two places. */
const short2 = (min: number): string => String(+(min / 60).toFixed(2));
const limitsForm = (l: { day: number; extra: number }, say: Says): LimitsForm => ({ button: say('limitChange'), day: { label: say('mostADay'), text: say.hours(l.day), value: short2(l.day) }, extra: { label: say('mostOnTop'), text: say.hours(l.extra), value: short2(l.extra) }, set: say('useLimits') });
function picture(c: Ctx, turn: Id, l: Look, say: Says): { out: AheadOut; names: Id[] } {
  const { a, later } = work(c, l), names = new Set<Id>(), taskOf = (h: Id): Id => { const r = c.s.get(h); return r && !isThing(r) && r.thing ? r.thing : h; }, clock = (w: Wall) => c.f.clock(w), no = l.way === 'no', cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), use = (id: Id, name: string): string => { names.add(taskOf(id)); return name; };
  const promiseOf = (id: Id): Day | undefined => { const t = c.s.find(taskOf(id)); return t?.role === 'task' ? t.due?.day : undefined; }, fresh = new Set(a.fresh.map((f) => f.id)), moved = new Set(a.moved.map((m) => taskOf(m.id))), kept = new Set(l.said.keep ?? []), waits = new Set(l.said.waits ?? []), mark = (p: Part): Bar['kind'] => (!p.id ? 'free' : p.room ? 'room' : fresh.has(p.id) ? 'new' : promiseOf(p.id) ? 'promise' : moved.has(taskOf(p.id)) || kept.has(taskOf(p.id)) ? 'moved' : 'taken');
  // The first word is enough on a bar. All of it stands in the line that is read aloud, and below.
  // A name that would be cut on a narrow phone is left out: about 120 px for the whole day.
  const short = (n: string) => n.replace(/^(?:the|an?|my|our|der|die|das|den|ein(?:en?)?|el|la|los|las|una?|o|os|as|uma?|le|les|une?|il|lo|gli) (?=\p{L}{2})/iu, '').split(/\s+/)[0].replace(/['’]s$/u, '').replace(/[,.;:]$/, '');
  // With longer days a bar is as long as its day, so that the longer ones are seen to be longer. Otherwise each day fills its row.
  const full = l.said.more && l.way === 'asked' ? Math.max(0, ...a.days.flatMap((d) => [d.before, d.after]).map((ps) => ps.reduce((n, p) => n + p.b - p.a, 0))) : 0;
  const bars = (ps: Part[]): Bar[] => { const all = Math.max(full, ps.reduce((n, p) => n + p.b - p.a, 0)), out: (Bar & { n: number })[] = []; for (const p of ps) { const kind = mark(p), was = out.at(-1), text = kind === 'taken' || kind === 'free' ? undefined : l.wants.some((w) => w.off && w.id === p.id) ? p.name! : short(p.name!); if (was && was.kind === kind && was.text === text && was.more === p.more) was.n += p.b - p.a; else out.push({ kind, n: p.b - p.a, share: 0, ...(text ? { text } : {}), ...(p.more ? { more: true as const } : {}) }); if (text && !fresh.has(p.id!)) use(p.id!, text); } return out.map(({ n, text, ...b }) => ({ ...b, share: n / all, ...(text && n / all >= (text.length * 6.5 + 8) / 120 ? { text } : {}) })); };
  const told = (ps: Part[]): string => { const m = new Map<string, number>(); for (const p of ps) { const k = mark(p), n = k === 'room' ? say('roomFor', { x: p.name! }) : k === 'free' || k === 'taken' ? ` ${say(`${k}Word`).toLowerCase()}` : p.name!; m.set(n, (m.get(n) ?? 0) + p.b - p.a); } return [...m].map(([n, x]) => (n.startsWith(' ') ? (say.tongue === 'en' ? `${say.hours(x)}${n}` : `${n.trim()}: ${say.hours(x)}`) : `${n} ${say.hours(x)}`)).join(', ') || say('noWork').toLowerCase(); };
  const changed = (d: Ahead['days'][number]) => JSON.stringify(d.before) !== JSON.stringify(d.after), shown = a.days.length > 21 ? a.days.filter((d, i) => i < 10 || changed(d)).slice(0, 28) : a.days, rows: DayBars[] = shown.map((d, i) => ({ id: d.day, day: say.day(d.day, true), ...(i && dow(d.day) <= dow(shown[i - 1].day) ? { gap: true as const } : {}), before: bars(d.before), after: bars(d.after), spoken: `${say.day(d.day)}. ${say('before')}: ${told(d.before)}. ${say('after')}: ${told(d.after)}.` }));
  const last = shown.at(-1)?.day ?? c.today, fixed = [...new Map(c.s.between(c.today, last).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && h.when.start >= c.now && !a.dropped.some((x) => x.id === h.id) && !a.clash.some((x) => x.id === h.id) && shown.some((d) => d.before.some((p) => p.id === (h.thing ?? h.id))) && (h.give ?? c.s.find(h.thing)?.give ?? (h.via === 'read' || !h.thing ? 'fixed' : '')) === 'fixed').map((h) => [h.id, h] as const)).values()].filter((h, _, all) => all.filter((y) => (y.text ?? y.thing) === (h.text ?? h.thing)).length === 1).slice(0, 2).map((h) => use(h.id, `${h.text ?? c.s.find(h.thing)?.name ?? ''} ${say.day(h.when.day, true)}`));

  // What it says. What somebody would notice most stands first: an older promise that breaks, then two things at one hour, then the day it is ready.
  const open = no ? [] : untaken(c, l), beyond = no ? [] : toldTasks(c, l).filter((t) => !!t.minutes && !!t.due && t.due.day > a.free.until), blank = !no && !l.sure && !open.length && !beyond.length && !a.held.length && knowsNothing(c, l);
  const line: string[] = [], late = a.moved.filter((m) => m.promised && (m.late || !m.to)), bad = late.filter((m) => !late.some((n) => taskOf(n.id) === taskOf(m.id) && n !== m && ((n.late ?? 999) > (m.late ?? 999) || ((n.late ?? 999) === (m.late ?? 999) && late.indexOf(n) < late.indexOf(m))))), one = a.fresh[0], due = (f: Ahead['fresh'][number]): Day | undefined => (l.way === 'later' && later ? later : l.wants.find((w) => w.id === f.id)?.due);
  const readyDay = (f: Ahead['fresh'][number]): Day => { const p = f.pieces.at(-1)!; return (f.ready!.slice(11) === '00:00' ? p.start : f.ready!).slice(0, 10) as Day; };
  const heard = (f: { id: Id; name: string }): string => l.called?.[f.id] ?? (DOES.test(f.name) ? `“${cap(f.name)}”` : f.name);
  if (no) line.push(say('asIs', { n: say.hours(roughly(a.free.before)), d: say.day(a.free.until) }));
  else {
    for (const m of bad.slice(0, 2)) line.push(m.to ? say('breaks', { x: cap(use(m.id, m.name)), d: say.day(m.to.day), n: say.days(m.late!) }) : say('homeless', { x: use(m.id, m.name), d: say.day(m.promised!) }));
    if (a.clash.length) { const xs = [...new Set(a.clash.map((x) => use(x.id, x.name)))]; line.push(say(xs.length > 1 ? 'clashes' : 'clash', { x: xs.join(', ') })); }
    for (const f of a.fresh) {
      const x = cap(heard(f)), d = due(f); if (f.unknown) line.push(say('ask', { d: say.day(a.free.until), n: say.hours(roughly(a.free.before)) })); else if (f.none) line.push(say('noRoom', { x: heard(f) }));
      else if (l.wants.find((w) => w.id === f.id)?.off) { const on = f.pieces.map((p) => say.day(p.start.slice(0, 10) as Day)); line.push(on.length > 1 ? say('offFrom', { a: on[0], b: on.at(-1)! }) : say('offOn', { d: on[0] })); }
      else if (!f.ready) { const p = f.pieces[0], q = f.pieces.at(-1)!; line.push(f.pieces.length > 1 ? say('over', { x, n: say.days(f.pieces.length), a: say.day(p.start.slice(0, 10) as Day), b: say.day(q.start.slice(0, 10) as Day) }) : say('at', { x, d: say.day(p.start.slice(0, 10) as Day), a: clock(p.start), b: clock(endOf(p.start, p.minutes)) })); }
      else { const r = say.day(readyDay(f)); line.push(f.late ? say('late', { l: say.last(d!), x, d: r, n: say.days(f.late) }) : a.fresh.length === 1 && !a.moved.length && !a.clash.length && !blank && !open.length && !beyond.length ? (l.way === 'later' ? say('later', { l: say.last(d!), x, d: r }) : say('fits', { x, d: r })) : say('isReady', { x, d: r })); if (f.onLast && !f.late) line.push(say('lastDay')); }
    }
    const other = a.moved.filter((m) => !late.includes(m)), rest = other.filter((m) => m.to), first = rest[0]; if (!bad.length) for (const m of other.filter((x) => !x.to).slice(0, 2)) line.push(say('skips', { x: use(m.id, m.name) })); if (first?.to && !bad.length) { line.push(first.also ? say('halves', { x: use(first.id, first.name), d: say.day(first.to.day), l: say.day(first.also.day) }) : say('moves', { x: use(first.id, first.name), d: first.to.day === first.from.day ? `${say.day(first.to.day)}, ${clock(first.to.start!)}` : say.day(first.to.day) })); if (rest.length > 1) line.push(rest.length === 2 ? say('more1') : say('more', { n: String(rest.length - 1) })); }
  }

  // The way that is offered says it itself, right below. What was said in own words is said back here.
  const lim = limitsOf(c.s), said = l.way === 'asked' ? l.said.more : undefined, really = said && Math.min(said.minutes, lim.extra, lim.day - a.longest), more = said && really! > 0 ? { ...said, minutes: really! } : undefined; if (more && a.moreUntil && !(more.still && !a.open && !a.moved.length)) line.push(say('moreTaken', { n: say.longer(more.minutes), d: say.day(a.moreUntil) }));
  if (blank && !a.fresh.some((f) => f.unknown)) line.push(say('blank'));
  // What was told and is not counted is named, and what is missing is asked: one thing at a time.
  const wants = asked(open); if (open.length) { line.push(say('notTaken', { x: [...open.slice(0, open.length > 4 ? 3 : 4).map((x) => `“${cap(x.text)}”`), ...(open.length > 4 ? [say('andMore', { n: String(open.length - 3) }).toLowerCase()] : [])].join(', ') })); if (!l.sure && !a.fresh.some((f) => f.unknown)) line.push(open.length > 1 && wants ? say('howLongIs', { x: `“${cap(wants.text)}”` }) : wants ? say('howLong') : open.some((x) => x.words) ? say('sayLike') : ''); }
  const changes: AheadOut['changes']['rows'] = [], where = (w: { day: Day; start?: Wall }, by = false) => `${say.day(w.day, true)}${by && w.start ? `, ${clock(w.start)}` : ''}`, unknown = a.fresh.some((f) => f.unknown);
  if (!no) for (const f of a.fresh) { const d = due(f); if (f.ready) changes.push({ id: f.id, what: cap(f.name), ...(f.late && d ? { from: say.day(d, true), to: say.day(readyDay(f), true) } : { to: say('ready', { d: say.day(readyDay(f), true) }).toLowerCase().replace(say.day(readyDay(f), true).toLowerCase(), say.day(readyDay(f), true)) }) }); else if (f.none) changes.push({ id: f.id, what: cap(f.name), to: say('nowhere').toLowerCase() }); }
  for (const m of a.moved) { const same = m.to?.day === m.from.day; use(m.id, m.name); changes.push({ id: m.id, what: ((y: string) => (m.also ? say('inTwo', { x: y }) : y))(m.promised ? cap(say('promised', { x: m.name, d: say.day(m.promised, true) })) : cap(m.name)), from: where(m.from, same), to: m.to && m.also ? `${where(m.to, m.to.day === m.also.day)} + ${where(m.also, m.to.day === m.also.day)}` : m.to ? where(m.to, same) : m.promised ? say('nowhere').toLowerCase() : say('out').toLowerCase() }); }
  if (!no) for (const x of a.dropped) changes.push({ id: x.id, what: cap(use(x.id, x.name)), from: say.day(x.day, true), to: say('out').toLowerCase() });
  for (const id of l.said.keep ?? []) { const p = a.days.flatMap((d) => d.before.map((q) => ({ q, d: d.day }))).find((x) => x.q.id && taskOf(x.q.id) === id); if (p && !moved.has(id) && !no) changes.push({ id, what: cap(use(id, p.q.name!)), stays: `${say('stays').toLowerCase()} `, to: say.day(p.d, true) }); }
  for (let i = changes.length; i-- > 1;) if (changes.findIndex((x) => x.what === changes[i].what && x.from === changes[i].from && x.to === changes[i].to) < i) changes.splice(i, 1);
  if (more && a.moreUntil) changes.push({ id: 'longer', what: say('moreRow'), to: say('moreTo', { n: say.longer(more.minutes), d: say.day(a.moreUntil, true) }) });
  const count = (m: number) => c.f.number(roughly(m) / 60, 1); if (!unknown && !no && count(a.free.before) !== count(a.free.after)) changes.push({ id: 'free', what: say('freeUntil', { d: say.day(a.free.until) }), from: count(a.free.before), to: count(a.free.after) });

  const w = l.wants[0], timed = l.wants.length === 1 && !w.at && !no, g = timed && w.guessed ? tookBefore(c.s, w.name) : undefined, held = no ? [] : a.held.filter((h) => !h.home).map((h) => use(h.id, h.name)), apart = no ? [] : a.held.filter((h) => h.home).map((h) => use(h.id, h.name)), none = no ? [] : a.uncounted.filter((n) => !open.some((x) => x.text === n)).slice(0, 3);
  for (const n of none) { const t = [...c.s.things('task')].find((x) => x.name === n); if (t) names.add(t.id); }
  const chips: AheadOut['chips'] = [], chip = (key: string, label: string, on: boolean) => { if (!chips.some((x) => x.key === key)) chips.push({ key, label, on }); };
  if (l.way === 'asked' && !unknown) {
    // Something at an hour of its own: the nearest hour at which nothing has to give way.
    const hour = l.wants.length === 1 && w.at?.length === 1 && !w.off ? w.at[0] : undefined, near = hour && (a.clash.length || l.first) ? l.first ? hour.start : nearest(c, l, hour) : undefined; if (near) { const y = heard(w).replace(/[“”]/g, ''); chip(`at:${near}`, near.slice(0, 10) === (l.first ?? hour!.start).slice(0, 10) ? say('giveAt', { x: cap(y), a: clock(near) }) : say('giveOn', { x: cap(y), d: say.day(near.slice(0, 10) as Day, true), a: clock(near) }), !!l.first); }
    for (const id of waits) { const t = c.s.find(id); if (t) chip(`wait:${id}`, w.due && a.fresh.every((f) => !f.late && !f.none) && moved.has(id) ? say('waits', { d: say.last(w.due), x: use(id, t.name) }) : say('mayWait', { x: use(id, t.name) }), true); }
    for (const id of kept) { const p = a.days.flatMap((d) => d.before.map((q) => ({ q, d: d.day }))).find((x) => x.q.id && taskOf(x.q.id) === id); if (p) chip(`stay:${id}`, say('stay1', { x: use(id, p.q.name!), d: say.day(p.d, true) }), true); }
    for (const x of a.dropped) chip(`drop:${x.id}`, say('drop', { x: use(x.id, x.name) }), true);
    for (const d of l.said.offers ?? []) chip(`offer:${d}`, say('offer', { d: say.day(d, true) }), true);
    for (const d of l.said.free ?? []) chip(`free:${d}`, say('freeDay', { d: say.day(d, true) }), true);
    for (const x of a.clash) chip(`drop:${x.id}`, say('drop', { x: use(x.id, x.name) }), false);
    // An older promise may wait only when somebody says so. It is offered where that makes the new thing ready in time.
    if (a.fresh.some((f) => f.late) && w.due) for (const id of promises(c, a, w.due)) { if (waits.has(id)) continue; const b = lookAhead(c.w, l.wants, { ...l.said, waits: [...waits, id], keep: [...kept].filter((x) => x !== id) }, a.free.until); if (b.fresh.every((f) => !f.late && !f.none)) { chip(`wait:${id}`, say('waits', { d: say.last(w.due), x: use(id, c.s.find(id)!.name) }), false); break; } }
    for (const m of a.moved.filter((x) => !waits.has(taskOf(x.id)) && x.from.start && !l.wants.some((q) => q.at)).slice(0, 2)) chip(`stay:${taskOf(m.id)}`, say('stay1', { x: use(m.id, m.name), d: say.day(m.from.day, true) }), false);
    if (timed) { if (w.home || HOME.test(w.name)) chip('home', say('home'), !!w.home); }
  }
  if (a.clash.length && !no) chip('no', say('no'), false);
  // Nothing is offered that would not do, and taken it stands there to be taken off again.
  const does = said?.still && !a.open && !a.moved.length, way = said && (does || (!a.open && !a.moved.length)) ? undefined : longerFor(c, l), taken = said?.still ? { key: `more:${said.minutes}@${said.until}`, on: true as const } : undefined;
  // One that was taken and is no longer enough, because a limit or a promise came after it: the way that is enough now, or the limit. Where there is neither it stays, to be taken off.
  const longer: AheadOut['longer'] = does && more ? { text: say('moreStill', { n: say.longer(more.minutes), d: say.day(more.until) }), ...taken! } : !way && taken ? { text: more ? say('moreTaken', { n: say.longer(more.minutes), d: say.day(more.until) }) : say('moreMost', { n: say.hours(lim.extra), m: say.hours(lim.day) }), ...taken } : way && 'until' in way ? { text: say(a.open ? 'moreInTime' : 'moreStill', { n: say.longer(way.minutes), d: say.day(way.until) }), key: `more:${way.minutes}@${way.until}` } : way && 'most' in way ? { text: [way.most && way.open ? say('moreShort', { n: say.longer(way.most), m: say.hours(way.open) }) : '', !way.need ? '' : way.need.day > way.limits.day ? say('limitDay', { n: say.hours(way.need.day), m: say.hours(way.limits.day), k: short2(way.need.day), l: short2(way.limits.day) }) : say('limitExtra', { n: say.longer(way.need.minutes), m: say.hours(way.limits.extra) })].filter(Boolean).join(' '), ...(way.need ? { limits: limitsForm(way.limits, say) } : {}) } : undefined;
  const stop = !no && (unknown || a.clash.length > 0 || a.fresh.some((f) => f.none)), notes = [...(held.length ? [say('held', { x: held.join(', ') })] : []), ...(apart.length ? [say('heldHome', { x: apart.join(', ') })] : []), ...(beyond.length ? [say('beyond', { x: beyond.map((t) => use(t.id, t.name)).join(', ') })] : []), ...(no ? [] : apartOf(c, l, a)).map((x) => say('apartAt', { x })), ...(none.length ? [say('uncounted', { x: none.join(', ') })] : [])];
  const out: AheadOut = {
    turn, lang: say.tongue === 'hi' ? 'hi-Latn' : say.tongue, title: say('title'), status: say(l.task ? 'listed' : 'open'), saved: false, line: line.filter(Boolean).join(' '),
    ways: { name: say('answer'), value: l.way, options: [{ key: 'asked', label: say('asked') }, ...(later ? [{ key: 'later' as const, label: say('by', { d: say.last(later) }) }] : []), { key: 'no', label: say('no') }] },
    days: { title: say('days'), before: say('before'), after: say('after'), rows, note: [say('grey'), ...(fixed.length ? [say('stay', { x: fixed.join(', ') })] : [])].join(' ') }, changes: { title: say('changes'), rows: changes },
    ...(longer ? { longer } : {}),
    ...(timed ? { hours: { ...(w.minutes ? { text: g ? say('guess', { n: say.hours(w.minutes), x: g.name }) : say('told', { n: say.hours(w.minutes) }), value: String(w.minutes / 60) } : { open: true as const }), button: say('change'), label: say('hours'), set: say('set') } } : {}),
    ...(notes.length ? { notes } : {}), ...(stop ? {} : { keep: { key: no ? 'leave' : `keep:${face(a)}`, label: say(no ? 'leave' : 'keep') } }), chips: chips.filter((x, i) => x.on || i < 6),
  };
  const spell = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, end = (at: string, n: number) => spell((+at.slice(0, 2) * 60 + +at.slice(3) + n) % 1440);
  // It is worked out from hours that nobody said, so that is said, right under the headline. One question at a time: where the headline asks something, this is one line (the lead, 25 December).
  if (a.assumed && !no) { const { on, at, minutes } = a.assumed, to = end(at, minutes), one = blank || unknown || open.length > 0 || a.clash.length > 0; out.asks = { text: say(one ? 'counted' : 'assumed', { d: daysOf(on, say), a: c.f.clock(at as never), b: c.f.clock(to as never) }), ...(one ? {} : { yes: { key: `works:${on.join('.')}@${at}-${to}`, label: say('right') } }), change: say(one ? 'changeIt' : 'otherHours'), daysName: say('workDays'), days: [1, 2, 3, 4, 5, 6, 0].map((n) => ({ n, label: say.week(n, true), on: on.includes(n) })), from: { label: say('fromHour'), value: at }, to: { label: say('toHour'), value: to }, set: say('useHours') }; }
  const theirs = l.hours && !c.s.undone(l.hours) ? holdsOf(c).map((t) => t.rule!) : []; if (theirs[0]?.at) out.works = { text: theirs.map((x) => say('worksNow', { d: daysOf(x.on ?? [], say), a: c.f.clock(x.at!), b: c.f.clock(end(x.at!, x.minutes ?? 0) as never) })).join(' '), change: l.hours! };
  return { out, names: [...names] };
}
/** What is free is no exact figure: whole hours, and halves where there are few. Never more than there is. */
const roughly = (m: number): number => (m >= 240 ? Math.floor(m / 60) * 60 : Math.floor(m / 30) * 30);
/** Monday to Friday; or each by its short name. */
const daysOf = (on: number[], say: Says): string => { if (on.length === 7) return say('everyDay').toLowerCase(); const from = on.find((d) => !on.includes((d + 6) % 7)) ?? 0, run = on.map((_, i) => (from + i) % 7); return on.length > 2 && run.every((d) => on.includes(d)) ? say('span', { a: say.week(from), b: say.week(run.at(-1)!) }) : [...on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => say.week(d, true)).join(', '); };
const endOf = (w: Wall, n: number): Wall => { const t = Date.parse(`${w}:00Z`.replace(/(T\d\d:\d\d:\d\d):00Z$/, '$1Z')) + n * 60_000; return new Date(t).toISOString().slice(0, 16) as Wall; };
/** Older promises that stand in the plan and could move, the one of the latest day first. */
const promises = (c: Ctx, a: Ahead, due: Day): Id[] => [...new Set(a.days.flatMap((d) => d.before).flatMap((p) => { const r = p.id ? c.s.find(p.id) : undefined; return r?.role === 'task' && r.due && r.due.day <= due && r.give !== 'fixed' ? [r] : []; }))].sort((x, y) => (x.due!.day < y.due!.day ? 1 : -1)).map((t) => t.id).slice(0, 4);

/** The nearest hour of work at which nothing clashes and nothing moves: on that day, or else on one of the next ten. */
function nearest(c: Ctx, l: Look, hour: { start: Wall; minutes: number }): Wall | undefined {
  const day = hour.start.slice(0, 10) as Day, want = instant(hour.start, c.w.zone), base = lookAhead(c.w, [], {}, addDays(day, 10)); for (let k = 0; k <= 10; k++) {
    const d = addDays(day, k), at = base.days.find((x) => x.day === d)?.before.filter((p) => !p.id && p.b - p.a >= hour.minutes).map((p) => { const i = instant(`${d}T${hour.start.slice(11)}` as Wall, c.w.zone); return Math.min(Math.max(i, p.a), p.b - hour.minutes); }).sort((x, y) => Math.abs(x - want) - Math.abs(y - want)) ?? [];
    for (const t of at) { const start = wallAt(t, c.w.zone), a = lookAhead(c.w, [{ ...l.wants[0], at: [{ start, minutes: hour.minutes }] }], l.said); if (!a.clash.length && !a.moved.length) return start; }
  } return undefined;
}
/** Once it is kept, the page says what is so now, and no longer what would be. */
function keptLine(c: Ctx, l: Look, a: Ahead, say: Says): string {
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), on = (w: Wall) => say.day(w.slice(0, 10) as Day), of = (f: Ahead['fresh'][number]) => cap(l.called?.[f.id] ?? (DOES.test(f.name) ? `“${cap(f.name)}”` : f.name));
  const parts = [...a.fresh.map((f) => { const p = f.pieces[0], q = f.pieces.at(-1)!; return f.ready ? say('nowReady', { x: of(f), d: on(f.ready.slice(11) === '00:00' ? q.start : f.ready) }) : f.pieces.length > 1 ? say('nowFrom', { x: of(f), a: on(p.start), b: on(q.start) }) : say('nowOn', { x: of(f), d: `${on(p.start)}, ${c.f.clock(p.start)}` }); }), ...a.moved.map((m) => (m.to ? say('nowOn', { x: m.name, d: say.day((m.also ?? m.to).day) }) : say('nowOut', { x: m.name }))), ...a.dropped.map((x) => say('nowOut', { x: x.name }))];
  const shown = [...new Set(parts)], rest = shown.length - 4; return say('isKept', { x: [...shown.slice(0, rest > 1 ? 4 : 5), ...(rest > 1 ? [say('andMore', { n: String(rest) }).toLowerCase()] : [])].join(', ') });
}
const NOTHING: AheadOut = { turn: '', gone: true, lang: 'en', title: '', status: '', saved: false, line: '', ways: { name: '', value: 'no', options: [] }, days: { title: '', before: '', after: '', rows: [], note: '' }, changes: { title: '', rows: [] }, chips: [] };
const lookAt = (c: Ctx, id: Id): { r: Reply; l: Look; say: Says } | undefined => { const h = c.s.get(id), r = h && !isThing(h) ? h.reply as Reply | undefined : undefined, l = r?.look; return h && !isThing(h) && r && l && !lookGone(c, r) ? { r, l, say: saysIn(tongueIn(h.text ?? ''), c.today) } : undefined; };
export const aheadViews: Pick<Impl<Views>, 'ahead'> = {
  ahead(c, { turn }) {
    const x = lookAt(c, turn); if (!x) return NOTHING; const { r, l, say } = x;
    if (over(l, r, c)) { const open = untaken(c, l); return { ...l.kept!, turn, ...(open.length ? { notes: [say('notTaken', { x: open.map((q) => `“${q.text}”`).join(', ') }), ...l.kept!.notes ?? []] } : {}), saved: true, status: say('saved'), kept: { text: say('kept'), change: (l.change ?? r.change)! }, chips: [] }; }
    const { out } = picture(c, turn, l, say); return l.left ? { ...out, kept: { text: say(l.task ? 'staysListed' : 'nothing') }, chips: [] } : out;
  },
};

const has = <T,>(xs: T[] | undefined, x: T, on: boolean): T[] => (on ? [...new Set([...xs ?? [], x])] : (xs ?? []).filter((y) => y !== x));
/** So many steps can be taken back, and no more. */
const deep = (b: NonNullable<Look['back']>, n: number): NonNullable<Look['back']> => { const { back, ...rest } = b; return back && n > 1 ? { ...rest, back: deep(back, n - 1) } : rest; };
/** One tap, or one thing that was said, on the look as it stands. The same tap again takes it back. undefined: it is none of these. */
export function tapped(l: Look, key: string, set?: boolean): Look | undefined {
  const [k, id = ''] = key.split(/:(.*)/s), s = l.said, step = { wants: l.wants, said: l.said, way: l.way, ...(l.sure ? { sure: l.sure } : {}), ...(l.back ? { back: deep(l.back, 8) } : {}), ...(l.later ? { later: l.later } : {}), ...(l.first ? { first: l.first } : {}), ...(l.called ? { called: l.called } : {}) }, usual = ({ more: _m, ...x }: Said): Said => x, on = (xs?: string[]) => set ?? !(xs ?? []).includes(id), { left: _, kept: __, back: ___, ...plain } = l, rest: Look = { ...plain, back: step }, now = (said: Said, way: Look['way'] = 'asked'): Look => ({ ...rest, way, said }), same = l.way === 'later' ? 'later' : 'asked';
  switch (k) {
    case 'asked': case 'later': case 'no': return id ? undefined : { ...rest, said: usual(s), way: k };
    case 'wait': { const yes = on(s.waits); return now({ ...s, waits: has(s.waits, id, yes), ...(yes ? { keep: has(s.keep, id, false) } : {}) }); }
    case 'stay': { const yes = on(s.keep); return now({ ...s, keep: has(s.keep, id, yes), ...(yes ? { waits: has(s.waits, id, false) } : {}) }, same); }
    case 'drop': return now({ ...s, drop: has(s.drop, id, on(s.drop)) });
    case 'offer': { const yes = on(s.offers); return now({ ...s, offers: has(s.offers, id as Day, yes), ...(yes ? { free: has(s.free, id as Day, false) } : {}) }, same); }
    // "No work on Tuesday": the day is kept free, and it is offered no more.
    case 'free': { const yes = on(s.free); return now({ ...s, free: has(s.free, id as Day, yes), ...(yes ? { offers: has(s.offers, id as Day, false) } : {}) }, same); }
    case 'at': { const { first, ...on } = rest, w = rest.wants[0], put = (start: Wall) => [{ ...w, at: [{ ...w.at![0], start }] }]; if (rest.wants.length !== 1 || w.at?.length !== 1 || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(id)) return undefined; return first ? { ...on, way: 'asked', wants: put(first) } : { ...on, way: 'asked', first: w.at[0].start, wants: put(id as Wall) }; }
    // The same key once more takes it off. Said, it holds for the days that were named, and older work may move as before.
    case 'more': { const m = /^(\d{2,4})@(\d{4}-\d\d-\d\d)$/.exec(id), { more, ...rest_ } = s; if (!m || +m[1] < 30 || +m[1] > 1440 || +m[1] % 30) return undefined; return now(set !== true && more?.minutes === +m[1] && more.until === m[2] ? rest_ : { ...rest_, more: { minutes: +m[1], until: m[2] as Day, ...(set ? {} : { still: true as const }) } }); }
    case 'home': return { ...rest, wants: rest.wants.map(({ home, ...w }) => (home ? w : { ...w, home: true as const })) };
    case 'sure': return { ...rest, sure: true };
    case 'undo': { if (!l.back) return undefined; const { other: _o, ...was } = l.back; return { ...(l.ask ? { ask: l.ask } : {}), ...(l.task ? { task: l.task } : {}), ...(l.hours ? { hours: l.hours } : {}), ...(l.told ? { told: l.told } : {}), ...(l.older ? { older: l.older } : {}), ...was }; }
    // An earlier last day is another wish. A later one is the second answer.
    case 'due': { const d = id as Day, { later: _l, ...on } = rest; return rest.wants.some((w) => w.due && w.due < d) ? { ...rest, way: 'later', later: d } : { ...on, way: 'asked', wants: rest.wants.map((w) => (w.due ? { ...w, due: d } : w)) }; }
    case 'hours': { const n = Math.round(+id.replace(',', '.') * 60); return n >= 15 && n <= 24_000 && rest.wants.length === 1 && !rest.wants[0].at ? { ...rest, way: rest.way === 'no' ? 'asked' : rest.way, wants: rest.wants.map(({ guessed: _g, ...w }) => ({ ...w, minutes: n })) } : undefined; }
    default: return undefined;
  }
}
interface Pen { ctx(): Ctx; change<T>(work: (c: Ctx) => T): T; write(id: Id, r: Reply): void; since: string }
/** A tap on the page. Keeping is one change, so one Undo takes all of it back. */
export function choose(o: Pen, id: Id, key: string): Done {
  const c = o.ctx(), x = lookAt(c, id); if (!x) return { ok: false }; const { r, l, say } = x; if (over(l, r, c)) return { ok: false };
  if (key === 'open') { const { left: _, ...rest } = l; o.write(id, { ...r, look: rest }); return { ok: true }; }
  if (key === 'leave') { const line = say(l.task ? 'staysListed' : 'nothing'); o.write(id, { ...r, ...(l.task ? {} : { line }), look: { ...l, left: true } }); return { ok: true, line }; }
  if (key.startsWith('works:')) {
    const m = /^works:([0-6](?:\.[0-6])*)@(\d\d):(\d\d)-(\d\d):(\d\d)$/.exec(key), from = m ? +m[2] * 60 + +m[3] : 0, w = m && { on: [...new Set(m[1].split('.').map(Number))].sort((a, b) => a - b), at: `${m[2]}:${m[3]}` as Clock, minutes: (+m[4] * 60 + +m[5] - from + 1440) % 1440 }; if (!w || !goodWorks(w)) return { ok: false, line: say('hoursOdd') };
    const ch = o.change((y) => { sides(y); return y.s.commit(y.w.me, workRecs(y, w), { from: id }); }); const { back: _b, ...on } = l; o.write(id, { ...r, look: { ...on, hours: ch.at } }); return { ok: true, change: ch.at };   // what was changed before it is older, and "undo" means the last thing
  }
  if (key === 'unhours') { if (!l.hours || c.s.undone(l.hours)) return { ok: false }; o.change((y) => y.s.undo(l.hours!, y.w.me)); return { ok: true, line: say('goneHours') }; }
  if (key === 'keep' || key.startsWith('keep:')) {
    if (l.way === 'no') return choose(o, id, 'leave'); const { a } = work(c, l), { out, names } = picture(c, id, l, say); if (!out.keep) return { ok: false, line: out.line }; if (key !== 'keep' && key !== out.keep.key) return { ok: false, line: o.since };
    // The same thing, asked for twice and kept once, is not planned a second time.
    if (!l.task && l.wants.some((x) => !x.off && [...c.s.things('task')].some((t) => t.name.toLowerCase() === x.name.toLowerCase() && t.state === 'open'))) return { ok: false, line: say('already') };
    const ch = o.change((y) => { sides(y); return keepAhead(y.s, y.w.me, a, id); }); if (!ch.ops.length) return { ok: false };
    o.write(id, { ...r, state: 'done', ...(l.task ? {} : { line: say('kept'), change: ch.at }), of: [...new Set([...r.of ?? [], ...names])], look: { ...l, change: ch.at, kept: (({ asks, works: _w, ...x }) => ({ ...x, line: keptLine(c, l, a, say), ...(asks ? { notes: [asks.text, ...x.notes ?? []] } : {}) }))(out) } }); return { ok: true, change: ch.at, line: say('kept') };
  }
  const next = tapped(l, key); if (!next) return { ok: false, ...(key.startsWith('hours') ? { line: say('hoursBad') } : {}) };
  const { line: _, ...plain } = r; o.write(id, { ...plain, look: inOrder(c, id, l, next) }); return { ok: true };
}

// ---- What is said on the page. Only what is plainly about the picture is taken for that, and everything else goes the way of any sentence.
const any = (...words: string[]) => new RegExp(String.raw`(?<!\p{L})(?:${words.join('|')})(?!\p{L})`, 'iu');
const KEEP = any("don['’]?t move", 'do not move', 'keep', 'leave', 'stays?', 'rakho', 'rakhna', 'rakhein', 're?h[ae]?ne do', 'mat hatao', 'mat hilao', 'deja', 'dejar', 'mant[eé]n', 'no muevas', 'se queda', 'mantenha', 'deix[ae]', 'deixar', 'n[aã]o mova', 'fica', 'gardez?', 'laissez?', 'reste', 'lass', 'lassen', 'behalten?', 'bleibt', 'lascia', 'tieni', 'non spostare', 'resta');
const WAIT = any('(?:can|may|could) wait', 'waits', 'let .{2,40} wait', 'ruk sakt[aie]', 'baad mein', 'puede esperar', 'pode esperar', 'peut attendre', 'kann warten', 'pu[oò] aspettare'), OUT = any('leave out', 'leave .{2,40} out', 'skip', 'drop', 'cancel', 'chhod do', 'omite', 'quita', 'tira', 'enl[eè]ve', 'streich', 'weglassen', 'salta', 'togli');
const MOVE = any('moves?', 'hat[ae]\\p{L}*', 'mover', 'mueva', 'bouger?', 'bouge', 'verschieben', 'spostare');
const NO = /^(?:not now|no,? not now|leave (?:my plan|everything|it all) as it is|abhi nahi|ahora no|agora n[aã]o|pas maintenant|jetzt nicht|non ora)[.!]*$/iu, YES = /^(?:(?:yes,? )?keep (?:it|this|that|the plan|this plan|the new plan)|(?:yeh )?(?:plan )?rakh lo|qu[eé]date con este plan|ficar com este plano|garder? ce plan|(?:diesen )?plan behalten|tieni questo piano)[.!]*$/iu, ALL = any('everything(?: else)?', 'nothing', 'sab', 'sab kuch', 'todo', 'tudo', 'tout', 'alles', 'tutto'), OFFERED = any('i could', 'i can', 'work', 'use', 'also', 'too', 'free', 'fine', 'bhi', 'tambi[eé]n', 'tamb[eé]m', 'aussi', 'auch', 'anche', 'kar sakt[aei]', 'puedo', 'posso', 'peux', 'kann');
const BY = any('by', 'until', 'till', 'tak', 'para', 'at[eé]', "d['’]ici", 'pour', 'bis', 'entro', 'due'), ASKS = /[?？]\s*$/u;
const WEEK = ['sun(?:day)?s?|ravivaar|itwaar|domingo|dimanche|sonntag|domenica', 'mon(?:day)?s?|som(?:vaar|waar)|lunes|segunda(?:-feira)?|lundi|montag|luned[iì]', 'tue(?:s|sday)?s?|mangal(?:vaar|waar)?|martes|ter[cç]a(?:-feira)?|mardi|dienstag|marted[iì]', 'wed(?:nesday)?s?|budh(?:vaar|waar)?|mi[eé]rcoles|quarta(?:-feira)?|mercredi|mittwoch|mercoled[iì]', 'thu(?:rs|rsday)?s?|guru(?:vaar|waar)?|jueves|quinta(?:-feira)?|jeudi|donnerstag|gioved[iì]', 'fri(?:day)?s?|shukra?(?:vaar|waar)?|viernes|sexta(?:-feira)?|vendredi|freitag|venerd[iì]', 'sat(?:urday)?s?|shani(?:vaar|waar)?|s[aá]bado|samedi|samstag|sabato'].map((x) => any(x));
/** The month beside a number: 1 to 12. "May" alone is a word like any other. */
const MONTHS = ['jan(?:uary|uar|eiro|v(?:ier)?)?|ene(?:ro)?|gen(?:naio)?', 'feb(?:ruary|ruar|rero|braio)?|fev(?:ereiro)?|f[eé]v(?:rier)?', 'mar(?:ch|zo|[cç]o|s)?|m[aä]rz', 'apr(?:il|ile)?|abr(?:il)?|avr(?:il)?', 'may(?:o)?|mai(?:o)?|mag(?:gio)?', 'jun(?:e|i|io|ho)?|juin|giu(?:gno)?', 'jul(?:y|i|io|ho)?|juillet|lug(?:lio)?', 'aug(?:ust)?|ago(?:sto)?|ao[uû]t', 'sep(?:t(?:ember|embre|iembre)?)?|set(?:embro|tembre)', 'oct(?:ober|ubre|obre)?|okt(?:ober)?|outubro|ott(?:obre)?', 'nov(?:ember|iembre|embro|embre)?', 'dec(?:ember)?|dic(?:iembre|embre)?|dez(?:ember|embro)?|d[eé]c(?:embre)?'];
const NEAR = MONTHS.map((m) => new RegExp(String.raw`(?<![\p{L}\p{N}])(?:\d{1,2}(?:st|nd|rd|th|\.|º|er)?\s+(?:of |de |di )?(?:${m})|(?:${m})\.?\s+\d{1,2})(?![\p{L}\p{N}])`, 'iu'));
const monthIn = (x: string): number => NEAR.findIndex((m) => m.test(x)) + 1;
/** A day that is named: the next one of that name or of that number, today included. */
function dayIn(text: string, today: Day): Day | undefined {
  if (any('today', 'aaj', 'hoy', 'hoje', "aujourd['’]hui", 'heute', 'oggi').test(text)) return today; if (any('tomorrow', 'ma[nñ]ana', 'amanh[aã]', 'demain', 'morgen', 'domani').test(text)) return addDays(today, 1);
  const n = /(?<![\p{N}\p{L}.,:])(\d{1,2})(?:st|nd|rd|th|\.|º)?(?![\p{N}\p{L}:,]|\s*(?:(?:more|extra|aur|zyada|mais)\s+)?(?:h|hours?|hrs?|ghant\p{L}*|stunden?|heures?|horas?|ore|min\p{L}*)(?!\p{L}))/iu.exec(text), month = monthIn(text), i = WEEK.findIndex((x) => x.test(text)); if (n && +n[1] >= 1 && +n[1] <= 31) for (let k = 0; k < (month ? 366 : 62); k++) { const d = addDays(today, k); if (+d.slice(8) === +n[1] && (month ? +d.slice(5, 7) === month : i < 0 || dow(d) === i)) return d; }
  if (i < 0 || n) return undefined; for (let k = 0; k < 7; k++) if (dow(addDays(today, k)) === i) return addDays(today, k); return undefined;
}
const words = (x: string): string[] => x.toLowerCase().normalize('NFC').replace(/['’]s(?!\p{L})/gu, '').match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? [];
const EMPTY = new Set([...WEEK.flatMap((x) => x.source.match(/[\p{L}]{3,}/gu) ?? []), ...'the for and with from her his their that this keep leave stay stays wait can may let out where are not don move day days hours hour work please also could'.split(' ')]);
/** Words of the change itself, in the seven languages. What is left besides them and the names is something else that was said. */
const FILL = /^(?:no|not|never|nothing|none|cannot|cant|wont|without|except|want|any|anything|that|then|empty|clear|nahi|nahin|khaali|kaam|nada|nunca|sin|trabajo|trabajar|n[aã]o|sem|trabalho|trabalhar|pas|rien|sans|travail\p{L}*|nicht|nichts|kein\p{L}*|ohne|arbeit\p{L}*|frei|non|niente|senza|lavor\p{L}*|liber[oa]|libre|livre|keep|leave|stays?|where|move|moves|please|still|just|always|there|same|place|plan|here|instead|exactly|dont|don|not|can|may|could|wait|waits|let|skip|drop|cancel|leave|out|rakh\p{L}*|reh?n[ae]|rahn?e|rahne|wahi|wahin|yahin|mat|hat\p{L}*|hil\p{L}*|ruk\p{L}*|sakt[aei]|baad|mein|hai|hain|karo|kar|chhod|bhi|ko|dej[ae]r?|mant[eé]n\p{L}*|muevas|queda|puede|esperar|los|las|una|quita|omite|donde|est[aá]|mantenha|deix\p{L}*|mova|fica|pode|uma|onde|tira|gard\p{L}*|laiss\p{L}*|reste|peut|attendre|les|une|enl[eè]ve|o[uù]|lass|lassen|behalt\p{L}*|bleibt|der|die|das|den|dem|kann|warten|streich|weglassen|wo|ist|lascia\p{L}*|tieni|resta|pu[oò]|aspettare|gli|una|salta|togli|dove|am|on|also|too|work|use|free|fine|tambi[eé]n|tamb[eé]m|aussi|auch|anche|puedo|posso|peux|by|until|till|tak|para|pour|bis|zum|entro|due|ready|yes|okay|dia|d[ií]a|tareekh)$/iu;
/** Beside a number of hours these say nothing of their own. */
const LENGTH = /^(?:takes?|taking|needs?|only|maybe|about|around|roughly|rather|more|like|think|actually|make|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|half|quarter|minutes?|hrs?|ghant\p{L}*|lag\p{L}*|kareeb|sirf|horas?|heures?|stunden?|ore|ora|son|ser[aá]n|llevar?[aá]?|dura|leva|prend|prendra|faut|environ|dauert|braucht|etwa|nur|circa|richiede|servono|thing)$/iu;
/** The answer to "What else have you promised?" when there is nothing. */
const NONE_ELSE = /^(?:no,? )?(?:no(?:,? thank(?:s| you))?|none|nothing(?: else| more)?|that(?: i|['’])s (?:all|it|everything)|kuch (?:aur )?nahi|aur kuch nahi|bas|nada(?: m[aá]s| mais)?|eso es todo|[eé] s[oó] isso|rien(?: d['’]autre)?|c['’]est tout|nichts(?: weiter| anderes| mehr)?|das ist alles|nient['’]altro|niente(?: altro)?|[eè] tutto)$/iu;
const FREE = any('free', 'empty', 'clear', 'khaali', 'libre', 'livre', 'frei', 'libero', 'libera'), BOUND = any('before', 'after', 'until', 'till', 'by', 'earlier', 'later', 'than', 'pehle', 'baad', 'tak', 'antes', 'despu[eé]s', 'hasta', 'depois', 'at[eé]', 'avant', 'apr[eè]s', "jusqu['’]?\\p{L}*", 'vor', 'nach', 'bis', 'prima', 'dopo', 'entro'), ALL_MOVES = any('moves?', 'mueva', 'bouge', 'sposta');
const UNDO = /^(?:undo(?: that| it)?|take (?:it|that) back|wapas(?: lo| karo)?|deshaz(?:lo)?|deshacer|desfaz(?:er)?|annuler?|r[uü]ckg[aä]ngig(?: machen)?|annulla)$/iu, CLOCK = /(?<!\p{L})(?:at|baje|um|alle|a las|às|à)\s*\d|\d\s*(?:[ap]\.?m\b|baje|uhr)|\d:\d\d/iu, JOIN = /\s*(?:[,;]|(?<!\p{L})(?:and|but|aur|lekin|und|aber|y|pero|et|mais|mas|ma|e)(?!\p{L}))\s*/iu;
type Heard = { look: Look; /** The new headline is the answer, and there is no line beside it. */ quiet?: true } | { undo?: Stamp; look: Look; quiet?: true } | { key: string } | { line: string } | undefined;
/** A no in the seven languages. What was said with one is never taken for its opposite. */
const NOT = /(?<!\p{L})(?:no|not|never|nothing|none|cannot|(?:can|don|won|doesn|didn|isn|shouldn|couldn|wouldn)['’]?t|without|except|nahi|nahin|mat|na|nada|nunca|sin|n[aã]o|sem|ne|pas|rien|sans|jamais|nicht|nichts|kein\p{L}*|nie|ohne|non|niente|senza|mai)(?!\p{L})/iu, STAY_PUT = any("don['’]?t move", 'do not move', "not (?:be )?moved?", 'mat hatao', 'mat hilao', 'no (?:lo |la )?muevas', 'n[aã]o mova', "ne (?:le |la )?bouge\\p{L}* pas", '(?:nicht|nie) verschieben', 'non spostare');
const plainly = (x: string): string => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Every button of the page can be said by its own words. */
function pressed(c: Ctx, id: Id, l: Look, say: Says, s: string): Heard {
  const { out } = picture(c, id, l, say), is = (x?: string) => !!x && plainly(x) === plainly(s); if (l.left) return UNDO.test(s) ? { key: 'open' } : undefined;
  if (is(out.keep?.label)) return { key: out.keep!.key }; const way = out.ways.options.find((x) => is(x.label)); if (way) return { look: tapped(l, way.key)! };
  const chip = out.chips.find((x) => is(x.label)); if (chip) { const next = tapped(l, chip.key, ...(chip.key.startsWith('at:') || chip.key === 'home' || chip.key === 'no' ? [] : [true])); return chip.on || !next ? { look: l } : { look: next }; }
  const a = out.asks; if (a && is(say('right'))) return { key: `works:${a.days.filter((d) => d.on).map((d) => d.n).join('.')}@${a.from.value}-${a.to.value}` }; if (a && (is(a.change) || is(say('otherHours')))) return { line: say('sayWork') }; return is(out.hours?.button) ? { line: say('sayHours') } : undefined;
}
/** What came of a sentence that was said on the page of a look. undefined: it is not about the picture. Of two things that are said in one breath both are understood, or neither is done. */
function hears(c: Ctx, id: Id, text: string): Heard {
  const x = lookAt(c, id); if (!x || over(x.l, x.r, c)) return undefined; const own = tongueIn(text), say = own === 'en' ? x.say : saysIn(own, c.today), s = text.trim().replace(/[.!]+$/, ''); if (s.length > 160) return undefined;
  // "I can do 2 more hours a day this week": longer days, reckoned like the way that is offered.
  const longer = ASKS.test(s) && !/^(?:(?:and |so )?what if|and if|if|agar|(?:y |¿y )?si|¿?qu[eé] tal si|e se|et si|und wenn|was wenn)(?!\p{L})/iu.test(s) ? undefined : moreHours(c, x.l, s);
  if (longer === 'puzzled') return { line: say('puzzled').split(/(?<=\.) /)[0] }; if (longer === 'most') return { line: say('moreMost', { n: say.hours(limitsOf(c.s).extra), m: say.hours(limitsOf(c.s).day) }) };
  if (longer === 'none') { const on = x.l.said.more; return { look: on ? tapped(x.l, `more:${on.minutes}@${on.until}`, false)! : x.l }; } if (longer) return { look: tapped(x.l, longer, true)! };
  if (ASKS.test(s)) return undefined;
  // "I only work Monday and Tuesday" is a rule about their work, and more than one day.
  if (/(?<!\p{L})(?:only|sirf|s[oó]lo|solamente|só|apenas|seulement|nur|solo|soltanto)(?!\p{L})/iu.test(s) && WEEK.some((w) => w.test(s))) return { line: say('sayWork') };
  // When they work is said here too, and is no day that is offered.
  if (/(?<!\p{L})(?:work|working|office|kaam|duty|shift)(?!\p{L})/iu.test(s) && /\d.*\d/.test(s)) return undefined;
  if (NONE_ELSE.test(s) && !x.l.sure && (x.l.told?.length || knowsNothing(c, x.l))) return { look: tapped(x.l, 'sure')!, quiet: true };
  const press = pressed(c, id, x.l, x.say, s) ?? (say.tongue !== x.say.tongue ? pressed(c, id, x.l, say, s) : undefined); if (press) return press;
  // The last thing goes first. What was told here is a change like any other, and "undo" takes that back as it does everywhere.
  if (UNDO.test(s)) { const other = lastBeside(c, x.l, id), before = x.l.back ? undefined : lastStep(c, x.l), page = before?.undo, drawn = x.l.back ?? (page ? undefined : before?.look.back); if (other && (drawn ? other > (drawn.other ?? '') : (!page || other > page) && (!x.l.hours || c.s.undone(x.l.hours) || other > x.l.hours))) return undefined; const step = lastStep(c, x.l), told = step?.undo, hours = x.l.hours && !c.s.undone(x.l.hours) ? x.l.hours : undefined; return x.l.back ? { look: tapped(x.l, 'undo')! } : step && (!hours || !told || told > hours) ? step : hours ? { key: 'unhours' } : { line: say('open') }; }
  const parts = s.split(JOIN).filter(Boolean); if (parts.length < 2) return one(c, x.l, s, say);
  // "Ravi's draft, 4 hours, by Thursday" names a thing, how long it takes and its day: it is told, and no change to what was asked for.
  if (!/^(?:it|that|this|make it|yeh|es|das|cela|ça|isso|questo)(?!\p{L})/iu.test(s) && tells(c, x.l, s)) return undefined;
  if (lengthOf(s) && dayIn(s, c.today) && !/^(?:it|that|this|make it|yeh|es|das|cela|ça|isso|questo)(?!\p{L})/iu.test(s) && !NOT.test(s) && !one(c, x.l, parts[0], say) && !x.l.wants.some((w) => words(w.name).some((y) => words(parts[0]).includes(y)))) return undefined;
  // "On Saturday and Sunday": the second day belongs to the words before it.
  let l = x.l, known = 0; const all = parts.map((p, i) => (i && !parts[i - 1].match(CLOCK) && (OFFERED.test(parts[0]) || NOT.test(parts[0])) && WEEK.some((w) => p.replace(w, '').trim() === '') ? `${NOT.test(parts[0]) ? 'not on' : 'also'} ${p}` : p));
  for (const p of all) { const got = one(c, l, p, say); if (got && 'look' in got) { l = got.look; known++; } }
  if (known === all.length) return { look: { ...l, ...(l.later && l.later !== x.l.later ? { way: 'later' as const } : {}), back: { ...(x.l.back ? { back: deep(x.l.back, 8) } : {}), wants: x.l.wants, said: x.l.said, way: x.l.way, ...(x.l.later ? { later: x.l.later } : {}), ...(x.l.first ? { first: x.l.first } : {}), ...(x.l.called ? { called: x.l.called } : {}) } } }; const whole = one(c, x.l, s, say); if (whole && !known) return whole;
  return known && all.every((p) => words(p).length < 9) && !TAKES.test(s) ? { line: say('puzzled') } : undefined;
}
const EACH_DAY = any('(?:a|per|each|every) day', 'daily', 'roz(?:ana)?', 'har din', 'al d[ií]a', 'por d[ií]a', 'cada d[ií]a', 'por dia', 'ao dia', 'par jour', 'chaque jour', '(?:am|pro) tag', 'jeden tag', 't[aä]glich', 'al giorno', 'ogni giorno'), LONGER_BY = any('more', 'extra', 'longer', 'zyada', 'aur', 'm[aá]s', 'a mais', 'mais', 'de plus', 'mehr', 'l[aä]nger', 'in pi[uù]', 'pi[uù]');
const AMOUNT = /(?<![\p{L}\p{N}])(\d{1,3}(?:[.,]\d+)?|half an|an?|one|two|three|four|ek|do|teen|chaar|aadha|una?|uma?|une?|eine?)\s*(?:more |extra |zyada )?(hours?|hrs?|h|min\p{L}*|ghant\p{L}*|horas?|heures?|stunden?|ore|ora)(?!\p{L})/iu;
const NEXT_WEEK = any('next week', 'agle hafte', '(?:la )?pr[oó]xima semana', 'semana que vem', 'semaine prochaine', 'n[aä]chste woche', '(?:la )?(?:prossima settimana|settimana prossima)'), THIS_WEEK = any('this week', 'is hafte', 'esta semana', 'cette semaine', 'diese woche', 'questa settimana'), UNTIL = any('until', 'till', 'til', 'by', 'through', 'tak', 'hasta', 'at[eé]', 'jusqu\\p{L}*', 'bis', 'fino');
/** Everything else that may stand in such a sentence, in the seven languages. Whatever is left besides makes it another one: sleep, somebody's name, "I worked", "at most". */
const OWN_WORK = /^(?:i|we|id|ll|d|can|could|would|will|to|do|put|in|if|what|so|ok|okay|yes|maybe|then|work|working|the|it|and|on|top|at|for|hours?|main|mai|hum|kar|karu[nm]?|karoon|sakt[aei]|hoo?n|hain?|kaam|karung[ai]|karenge|agar|mein|me|ke|toh?|puedo|podr[ií]a|podemos|trabaj\p{L}*|hacer|y|si|qu[eé]|tal|el|la|de|horas?|posso|poderia|podemos|trabalh\p{L}*|fazer|e|se|os?|a|que|je|j|peux|pourrais|travaill\p{L}*|faire|et|le|au|heures?|du|ich|wir|kann|k[oö]nnen|k[oö]nnte|arbeite[nt]?|machen|und|wenn|was|zum|zur|den|die|stunden?|potrei|lavor\p{L}*|fare|gli?|ore|ora|un|una|uma|une|al|il)$/iu;
/** These make it a part of the days, or only some of them. That is no answer that the picture can show. */
const ONLY_SOME = /^(?:but|only|not|from|except|starting|between|weekends?|weekdays?|yesterday|lekin|sirf|pero|menos|excepto|desde|mas|exceto|mais|partir|sauf|depuis|ab|von|ausser|außer|aber|nur|ma|tranne|dal|solo|s[oó]|kal)$/iu;
/** How much longer somebody says that they can work each day, and until when. Half an hour is the smallest step, and is never rounded down to less than was said.
 *  'none': they cannot. 'puzzled': it is about longer days, and says more than the picture can show. */
function moreHours(c: Ctx, l: Look, s0: string): string | 'most' | 'none' | 'puzzled' | undefined {
  const whole = s0.replace(/’/g, "'"); if (!LONGER_BY.test(whole)) return undefined;
  const x = AMOUNT.exec(whole), each = EACH_DAY.test(whole), spans = NEXT_WEEK.test(whole) || THIS_WEEK.test(whole), left0 = whole.replace(AMOUNT, ' '), d = dayIn(left0, c.today), said = UNTIL.test(left0), never = NOT.test(left0); if (!x && !never) return undefined;
  // What is left when the hours, the day, the week and the no are taken out.
  let rest = left0; for (const r of [EACH_DAY, NEXT_WEEK, THIS_WEEK, ...NEAR, ...WEEK, any('today', 'aaj', 'hoy', 'hoje', "aujourd'hui", 'heute', 'oggi', 'tomorrow', 'ma[nñ]ana', 'amanh[aã]', 'demain', 'domani'), LONGER_BY, LONGER_BY, UNTIL]) rest = rest.replace(r, ' ');
  const left = (rest.replace(/(?<!\p{L})(?:can|don|won|couldn|wouldn)'t(?!\p{L})|(?<!\p{L})(?:cannot|not|never|nahi|nahin|no|n[aã]o|ne|pas|nicht|kein\p{L}*|non|n)(?!\p{L})/giu, ' ').match(/[\p{L}\p{M}]+|\p{N}+/gu) ?? []), some = left.filter((w) => ONLY_SOME.test(w)), other = left.filter((w) => !ONLY_SOME.test(w) && !OWN_WORK.test(w) && !/^\p{N}/u.test(w));
  if (other.length || (!x && !/(?<!\p{L})(?:hours?|work|kaam|ghant\p{L}*|horas?|trabaj\p{L}*|trabalh\p{L}*|heures?|travaill\p{L}*|stunden?|arbeite[nt]?|ore|lavor\p{L}*)(?!\p{L})/iu.test(whole))) return undefined;
  if (never) return some.length ? 'puzzled' : 'none'; if (some.length || (!each && d)) return 'puzzled'; if (!each) return undefined;
  if ((said || left.some((w) => /^\p{N}/u.test(w)) || NEAR.some((m) => m.test(left0))) && !d && !spans) return 'puzzled'; if (d && !said) return 'puzzled';
  const n = (/^\d/.test(x![1]) ? +x![1].replace(',', '.') : ({ two: 2, do: 2, three: 3, teen: 3, four: 4, chaar: 4, 'half an': 0.5, aadha: 0.5 } as Record<string, number>)[x![1].toLowerCase()] ?? 1) * (/^m/i.test(x![2]) ? 1 : 60); if (!n || n < 15) return undefined;
  const m = Math.ceil(n / 30) * 30, lim = limitsOf(c.s), long = usualDay(c) || ASSUMED.minutes; if (m > lim.extra || long + m > lim.day) return 'most';
  const sunday = (q: Day): Day => addDays(q, (7 - dow(q)) % 7), last = l.wants.flatMap((w) => (w.due ? [w.due] : [])).sort().at(-1) ?? c.today, until = NEXT_WEEK.test(whole) ? sunday(addDays(sunday(c.today), 1)) : THIS_WEEK.test(whole) ? sunday(c.today) : d ?? last; return `more:${m}@${until}`;
}
const RIGHTS = /^(?:no|sorry|actually|i mean|nahi|nein|perd[oó]n|non|scusa|pardon|n[aã]o|desculp\p{L}*)[,.]?\s+(?:it|that|the|its|yeh|woh|es|das|der|die|el|la|le|il|o|a|c)(?!\p{L})/iu;
/** Something of its own is named, with hours or a day beside it: it is told, and no change of the picture. It goes where any sentence goes, and is never turned away here. */
function tells(c: Ctx, l: Look, s: string): boolean {
  if (KEEP.test(s) || WAIT.test(s) || OUT.test(s) || MOVE.test(s) || (!dayIn(s, c.today) && !/\d\s*(?:h(?!\p{L})|hours?|hrs?|min|ghant|horas?|heures?|stunden?|ore(?!\p{L}))/iu.test(s))) return false;
  const known = new Set([...l.wants.map((w) => w.name), ...[...c.s.things('task')].filter((t) => t.state === 'open').map((t) => t.name)].flatMap(words)); return words(s).some((w) => !EMPTY.has(w) && !known.has(w) && !FILL.test(w) && !LENGTH.test(w) && !/^\p{N}/u.test(w) && !WEEK.some((y) => y.test(w)));
}
function one(c: Ctx, l: Look, s: string, say: Says): Heard {
  const same = (k: 'no' | 'asked') => allOf(k).some((y) => y.toLowerCase() === s.toLowerCase());
  if (NO.test(s) || same('no')) return { look: tapped(l, 'no')! }; if (YES.test(s)) return { key: l.way === 'no' ? 'leave' : 'keep' }; if (same('asked')) return { look: tapped(l, 'asked')! };
  const { a } = work(c, l), day = dayIn(s, c.today), taskOf = (h: Id): Id => { const r = c.s.get(h); return r && !isThing(r) && r.thing ? r.thing : h; }, base = l.way === 'no' ? work(c, { ...l, way: 'asked' }).a : a, no = { line: l.wants.length === 1 && !l.wants[0].at ? say('puzzled') : say('puzzled').split(/(?<=\.) /)[0] };
  const every = [...base.days.flatMap((d) => d.before.flatMap((p) => (p.id ? [{ id: taskOf(p.id), name: p.name!, day: d.day }] : []))), ...base.moved.map((m) => ({ id: taskOf(m.id), name: m.name, day: m.from.day }))], things = [...new Map([...every].reverse().map((t) => [t.id, t] as const)).values()].reverse(), said = new Set(words(s).filter((w) => !EMPTY.has(w)));
  const own = (t: { id: Id; name: string }) => words(`${t.name} ${c.s.find(c.s.find(t.id)?.about)?.name ?? ''}`), fits = things.map((t) => ({ t, n: own(t).filter((w) => said.has(w)).length })), best = Math.max(0, ...fits.map((f) => f.n)), named = best ? fits.filter((f) => f.n === best).map((f) => f.t) : [];
  const spare = [...said].filter((w) => !named.some((t) => own(t).includes(w)) && !l.wants.some((x) => words(x.name).includes(w)) && !LENGTH.test(w) && !FILL.test(w) && !/^\p{N}/u.test(w) && !WEEK.some((y) => y.test(w))), few = s.split(/\s+/).length <= 9;
  // "No, it is 10 to 4" puts something right, and is no day that stays free. What it means is found out where any sentence is read.
  if (RIGHTS.test(s) || /\d\s*(?:to|till|until|[-–]|bis|se|a|à|às)\s*\d/iu.test(s)) return undefined; const never = NOT.test(s) && !STAY_PUT.test(s);
  // A clock names a meeting, and no change to a plan of whole days.
  if (CLOCK.test(s)) return undefined; const long = lengthOf(s), hours = l.wants.length === 1 && !l.wants[0].at;
  // "Ravi can't wait" keeps Ravi where that is. Any other no about something in the plan is no order that is known here, and never the opposite of one.
  if (named.length && never) { if (spare.length > 1) return undefined; if (/(?<!\p{L})(?:can['’]?t|cannot|can not|won['’]?t) wait(?!\p{L})/iu.test(s) && !day && !spare.length) return { look: named.reduce((n, t) => tapped(n, `stay:${t.id}`, true)!, l) }; return no; }
  if (named.length && (KEEP.test(s) || WAIT.test(s) || OUT.test(s))) {
    if (spare.length || /(?<!\p{L})for (?:me|us|him|her|them)(?!\p{L})/iu.test(s)) return spare.length > 1 || !spare.length ? undefined : no; if (long) return no;
    const fixed = named.filter((t) => { const h = c.s.get(t.id); return c.s.find(t.id)?.give === 'fixed' || (!!h && !isThing(h)); });
    if (OUT.test(s) && !/don['’]?t|\bnot\b|mat |nicht|non |n[aã]o |no /iu.test(s)) { const hit = base.clash.filter((y) => named.some((t) => t.id === taskOf(y.id))); return hit.length ? { look: hit.reduce((n, y) => tapped(n, `drop:${y.id}`, true)!, l) } : no; }
    if (WAIT.test(s)) return day ? no : fixed.length ? { line: say('fixedStays', { x: fixed[0].name }) } : { look: named.reduce((n, t) => tapped(n, `wait:${t.id}`, true)!, l) };
    if (!KEEP.test(s)) return no; if (fixed.length === named.length) return { line: say('fixedStays', { x: fixed[0].name }) }; if (day && !named.some((t) => every.some((e) => e.id === t.id && e.day === day))) return { line: say('elsewhere', { x: named[0].name, d: say.day(named[0].day) }) };
    return { look: named.filter((t) => !fixed.includes(t)).reduce((n, t) => tapped(n, `stay:${t.id}`, true)!, l) };
  }
  // "No work on Tuesday", "I can't on Saturday", "Keep Friday free": the day stays free.
  if (day && !spare.length && !long && (never ? !BOUND.test(s) && !ALL_MOVES.test(s) : FREE.test(s) && KEEP.test(s))) return { look: tapped(l, `free:${day}`, true)! };
  if (never && (day || long || WAIT.test(s) || OUT.test(s)) && spare.length < 2) return no;
  if (spare.length > 1 || named.length) return undefined;
  if (long && few) { if (spare.length) return undefined; const next = !day && hours ? tapped(l, `hours:${long.n / 60}`) : undefined; return next ? { look: next } : day || !hours ? no : { line: say('hoursBad') }; }
  if ((KEEP.test(s) || MOVE.test(s)) && ALL.test(s) && few && !day) { const go = [...new Set(base.moved.map((m) => taskOf(m.id)))]; return { look: go.reduce((n, t) => tapped(n, `stay:${t}`, true)!, tapped(l, 'asked')!) }; }
  if (day && few && OFFERED.test(s) && spare.every((w) => /^(?:next|morning|afternoon|evening|night|noon|subah|dopahar|shaam|raat|ma[nñ]ana|tarde|noche|manh[aã]|noite|matin|soir|morgen|vormittag|nachmittag|abend|mattina|pomeriggio|sera|pr[oó]ximo|prochain|n[aä]chsten?|prossimo|agle)$/iu.test(w)) && spare.length) return no;
  // "4 hours on Saturday": a day can be offered, and not a part of one.
  if (day && few && !spare.length && /\d\s*(?:h(?!\p{L})|hours?|hrs?|ghant|horas?|heures?|stunden?|ore(?!\p{L}))/iu.test(s)) return no;
  if (day && few && !spare.length) { if (BY.test(s) && l.wants.some((w) => w.due)) return { look: tapped(l, `due:${day}`)! }; if (OFFERED.test(s) && !KEEP.test(s)) return { look: tapped(l, `offer:${day}`, true)! }; return no; }
  // Words of change that fit nothing here: said, and the picture stays. "Keep the receipt" is a sentence like any other.
  return (KEEP.test(s) || WAIT.test(s)) && few && !spare.length ? no : undefined;
}
/** What the answer to such a sentence says, when it was understood: the picture says the rest. */
const seenLine = (c: Ctx, text: string): string => saysIn(tongueIn(text), c.today)('seen');
/** A sentence on the page of a look: what came of it, with the picture under it. `page`: the answer it was said under, where that is not the look itself. */
export async function saidOn(o: { ctx(): Ctx; write: Pen['write']; change: Pen['change']; choose(id: Id, key: string): Promise<Done> }, own: Id, page: Id, of: Id, text: string): Promise<Reply | undefined> {
  const c = o.ctx(), x = lookAt(c, of), shows = { view: 'ahead' as const, in: { turn: of } }; if (!x || over(x.l, x.r, c)) return undefined;
  const aside = x.l.left ? undefined : putAside(c, x.l, of, text); if (aside) { if (aside.look) { o.write(of, { ...x.r, look: aside.look }); return { state: 'done', shows }; } text = 'undo'; }
  const m = x.l.left ? undefined : mend(c, x.l, page, of, text, (w) => dayIn(w, c.today)); if (m?.which) return { state: 'done', line: x.say('whichOne', { x: m.which.map((q) => `“${q}”`).join(', ') }), shows }; if (m?.fresh) { const next = tapped(x.l, `hours:${m.fresh / 60}`), { line: _, ...rest } = x.r; if (!next) return { state: 'done', line: x.say('hoursBad'), shows }; o.write(of, { ...rest, look: inOrder(c, of, x.l, next) }); return { state: 'done', line: seenLine(c, text), shows }; } if (m?.none) return { state: 'done', line: x.say('puzzled').split(/(?<=\.) /)[0], shows };
  if (m) {
    const ch = o.change((y) => y.s.commit(y.w.me, m.recs, { from: own })); o.write(of, { ...x.r, look: withTold(x.l, own) }); const start = m.from?.when.start;
    return { state: 'done', change: ch.at, of: m.recs.map((r) => r.id), line: m.due ? x.say('nowBy', { x: m.name, d: x.say.day(m.due) }) : start ? x.say('nowFromTo', { x: m.name, d: x.say.day(m.from!.when.day), a: c.f.clock(start), b: c.f.clock(endOf(start, m.from!.when.minutes ?? 0)) }) : m.from ? `${m.name}: ${x.say.day(m.from.when.day)}.` : x.say('nowLong', { x: m.name, n: x.say.hours(m.minutes!) }), shows };
  }
  const heard = hears(c, of, text), got: Heard = heard && 'look' in heard && !('undo' in heard) && UNDO.test(text.trim().replace(/[.!]+$/, '')) && !x.l.back && heard.look.back ? { look: tapped(heard.look, 'undo')! } : heard; if (!got) return undefined;
  if ('undo' in got && got.undo) { const at = got.undo; const recs = c.s.history.get(at)?.ops.map((q) => c.s.get(q.id)).filter((r) => !!r) ?? [], named = recs.map((r) => (isThing(r) ? r.role === 'side' ? '' : r.name : r.text ?? c.s.find(r.thing)?.name ?? '')).find(Boolean) ?? ''; o.change((y) => y.s.undo(at, y.w.me)); o.write(of, { ...x.r, look: got.look }); return { state: 'done', line: x.say('backAs', { x: named }), shows }; }
  if ('line' in got) return { state: 'done', line: got.line, shows }; if ('look' in got) { const { line: _, ...rest } = x.r; o.write(of, { ...rest, look: UNDO.test(text.trim().replace(/[.!]+$/, '')) ? got.look : inOrder(c, of, x.l, got.look) }); return { state: 'done', ...(got.quiet ? {} : { line: seenLine(c, text) }), shows }; }
  // What a button does goes the way of the tap. Past it the change was nobody's, and the tidying at the end of the turn took it away again.
  const done = await o.choose(of, got.key); return { state: 'done', line: done.line ?? seenLine(c, text), shows };
}
export { beside } from './look-told.ts';
