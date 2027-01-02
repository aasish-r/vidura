// A look ahead (#143): something is asked for, and before anybody answers they see their days before and after it. Nothing is saved until they keep it.
// What was asked and how it was changed stands on the sentence. The picture is worked out from the records each time it is drawn; only what was kept is stored as it was.
// Fetched when a sentence opens one. When it does not come nothing is changed, and that is said.
import type { Answer, Away, Hands } from '@vidura/assistant';
import { addDays, type Ahead, ASSUMED, type Clock, type Day, dayNo, dow, type Happening, type Id, instant, isThing, keepAhead, limitsOf, longerDays, lookAhead, type Part, type Rec, type Said, type Stamp, type Thing, type Wall, type Wanted, wallAt } from '@vidura/core';
import type { Done } from './api.ts';
import { happening } from './commands.ts';
import { goodWorks, holdsOf, workRecs } from './hours-record.ts';
import { DOES, saysIn, type Says } from './ahead-lines.ts';
import type { AheadOut, Bar, DayBars, LimitsForm } from './views/day.ts';
import type { Along, Gave } from './ask-along.ts';
import { askedNow, asksOf, stillWith } from './ask-line.ts';
import { linesOf, type LookLine, asLine } from './look-lines.ts';
import { HOME, knowsNothing, lookGone, lookOn } from './look-open.ts';
import { apartOf, asked, inOrder, toldTasks, untaken } from './look-told.ts';
import { madeOf } from './made-of.ts';
import type { Reply } from './reply.ts';
import type { Ctx, Impl } from './views/types.ts';
import type { Views } from './views/index.ts';

/** What stands on the sentence. `later`: the day behind the second answer. `kept`: the picture as it was when it was kept. */
/** `back`: how it was before the last change, for "undo" said on its page. */
export interface Look { /** What Keep put into the groups, for somebody there to take (ask-along.ts). */ gave?: Gave[]; /** Days away: what all of it costs, and what they go for, each on its day. */ trip?: Away; /** What was picked in a line, by the id of the line (look-lines.ts). */ picks?: Record<string, string>; back?: Pick<Look, 'wants' | 'said' | 'way' | 'later' | 'first' | 'called' | 'back' | 'sure' | 'picks'> & { /** The last change beside the picture, when this one was made. */ other?: Stamp }; /** What could be taken back before each thing was told. */ older?: { t: Id; back?: NonNullable<Look['back']> }[]; wants: Wanted[]; said: Said; way: 'asked' | 'later' | 'no'; later?: Day; /** Another hour was taken than the one that was asked for, and this one was. */ first?: Wall; /** "The Meridian website": as the person said it. */ called?: Record<Id, string>; /** They were asked what else there is, and said nothing. */ sure?: true; /** The sentences in which something else was told on its page, in their order. */ told?: Id[]; /** A question: it waits in the bell and does not ring. */ ask?: true; /** They said that it is so, and asked nothing: a day off. */ stated?: true; /** It stood on the list before it was looked at. */ task?: true; /** The change that kept it, and the one in which the hours of work were told here. */ change?: Stamp; hours?: Stamp; left?: true; kept?: AheadOut }
export type Asked = NonNullable<Parameters<NonNullable<Hands['ahead']>>[0]>;

const TAKES = /^(?:(?:please|kya main|should i|shall i|can i)\s+)?(?:take on|accept|agree to|say yes to|commit to|do|take up|aceptar|aceitar|accepter|assumere|accettare)\s+(?:the |a |an |la |le |el |o |il |l['’])?|\s+(?:übernehmen|annehmen|kar dun|kar loon|le lun|le loon|karun)$/iu;
const nameOf = (what: string): string => { const n = what.replace(TAKES, '').trim() || what; return n.charAt(0).toUpperCase() + n.slice(1); };
const TOO = /(?<!\p{L})(?:too|also|as well|bhi|también|também|aussi|auch|anche)(?!\p{L})/iu;

/** The look that a sentence opens, or nothing: then it is answered as before. `page`: where it was said. If a look is open there, "too" lays the new one beside it. */
export function begin(c: Ctx, id: Id, asks: Asked, text: string, page?: Id, question?: true): Look | undefined {
  const [one] = asks; if (one?.listed) { const t = c.s.find(one.listed); return t?.role === 'task' && t.state === 'open' && !t.gone && !t.with && !!t.due && t.due.day >= c.today && !hasHours(c, t.id) ? listed(t, one.minutes) : undefined; }
  const before = lookOn(c, page);
  const things = [...c.s.things('task')].filter((t) => t.state !== 'done' && t.state !== 'dropped' && !t.gone);
  const wants = asks.flatMap((x, i): Wanted[] => {
    const name = nameOf(x.name), w = { id: madeOf(id, 'look', i + 1), name, ...(x.about ? { about: x.about } : {}) }; if (things.some((t) => t.name.toLowerCase() === name.toLowerCase())) return [];
    // A day without hours of work is off already, and nothing is worked out for it.
    // From midnight to midnight: nobody said at what hour they leave or come back.
    if (x.off && x.away) { const at = x.off.filter((d) => d >= c.today).map((d) => ({ start: `${d}T00:00` as Wall, minutes: 1440 })); return at.length ? [{ ...w, at, off: true as const, away: true as const }] : []; }
    if (x.off) { const at = x.off.filter((d) => d >= c.today).flatMap((d) => { const hs = hoursOn(c, d); return hs.length ? [{ start: wallAt(Math.max(hs[0].a, d === c.today ? Math.ceil(c.w.now / 15) * 15 : 0), c.w.zone), minutes: hs.at(-1)!.b - Math.max(hs[0].a, d === c.today ? Math.ceil(c.w.now / 15) * 15 : 0) }] : []; }).filter((p) => p.minutes > 0); return at.length ? [{ ...w, name: saysIn(c.today)('dayOff'), at, off: true as const }] : []; }
    if (x.at) { const ahead = x.at.filter((p) => p.start > c.now); return ahead.length && inWork(c, ahead) ? [{ ...w, at: ahead }] : []; }
    if (!x.due || x.due < c.today) return []; 
    return [{ ...w, due: x.due, ...(x.minutes ? { minutes: x.minutes } : {}), ...(HOME.test(name) ? { home: true as const } : {}) }];
  });
  if (!wants.length || wants.length !== asks.length) return undefined;
  const called = Object.fromEntries(wants.flatMap((w) => { const at = text.toLowerCase().indexOf(w.name.toLowerCase()), the = at > 0 ? /(?<!\p{L})(?:the|la|le|el|il|lo|os|die|das|l['’])\s*$/iu.exec(text.slice(0, at))?.[0] : undefined; return the ? [[w.id, `${the}${text.slice(at, at + w.name.length)}`]] : []; }));
  // Said and not asked: where nothing has to move and nothing is fixed, there is nothing to show, and it is written down at once.
  if (wants.every((w) => w.off) && !question) { const trip = asks[0].away, l: Look = { wants, said: {}, way: 'asked', ask: true, stated: true, ...(trip ? { trip } : {}) }, { a } = work(c, l); return a.moved.length || a.clash.length || lined(c, id, l, a, saysIn(c.today)).some((x) => x.opens) ? l : undefined; }
  return before && TOO.test(text) ? { ...before, wants: [...before.wants, ...wants], way: 'asked', called: { ...before.called, ...called } } : { wants, said: {}, way: 'asked', ...(question ? { ask: true as const } : {}), ...(Object.keys(called).length ? { called } : {}) };
}
/** A task that was filed with its hours and a last day, looked at before it has any on the plan. */
export function fit(c: Ctx, r: Reply): Look | undefined {
  const t = [...c.s.history.get(r.change as Stamp)?.ops ?? []].map((o) => c.s.find(o.id)).find((x) => x?.role === 'task' && x.state === 'open' && !!x.due && !!x.minutes); if (!t || hasHours(c, t.id)) return undefined; return listed(t);
}
const hasHours = (c: Ctx, id: Id): boolean => c.s.touching(id).some((h) => h.thing === id && h.state === 'planned' && !!h.when.start);
/** What stands on the list with a last day, looked at. How long it takes may not be known yet: then the page asks. */
function listed(t: Thing, minutes = t.minutes): Look {
  return { wants: [{ id: t.id, name: t.name, ...(minutes ? { minutes } : {}), due: t.due!.day, mine: true, ...(t.about ? { about: t.about } : {}), ...(HOME.test(t.name) ? { home: true as const } : {}) }], said: {}, way: 'asked', task: true };
}
/** A film in the evening is a choice like any other. Only what stands in the hours of work, or takes whole days, can push work aside. */
const hoursOn = (c: Ctx, d: Day): { a: number; b: number }[] => { if (!holdsOf(c).length && !c.s.hoursOnly(d, d).size) { const a = instant(`${d}T${ASSUMED.at}` as Wall, c.w.zone); return ASSUMED.on.includes(dow(d)) ? [{ a, b: a + ASSUMED.minutes }] : []; } return c.s.between(d, d).flatMap((h) => (h.act === 'do' && h.state === 'planned' && h.when.start && c.s.find(h.thing)?.give === 'hold' ? [{ a: instant(h.when.start, c.w.zone), b: instant(h.when.start, c.w.zone) + (h.when.minutes ?? 0) }] : [])).sort((x, y) => x.a - y.a); };
function inWork(c: Ctx, at: { start: Wall; minutes: number }[]): boolean {
  if (at.length > 1) return true; const a = instant(at[0].start, c.w.zone), b = a + at[0].minutes;
  const d = at[0].start.slice(0, 10) as Day; return (holdsOf(c).length > 0 || c.s.hoursOnly(d, d).size > 0) && hoursOn(c, d).some((x) => x.a < b && x.b > a);
}

const over = (l: Look, r: Pick<Reply, 'change'>, c: Ctx): boolean => { const at = l.change ?? r.change; return !!l.kept && !!at && !c.s.undone(at as Stamp); };
const dueTo = (l: Look, d: Day): Wanted[] => l.wants.map((w) => (w.due && w.due < d ? { ...w, due: d } : w));
/** Kept, they are away: what they go for stands on its own day, or on each of its days, beside the days away. The money has its line (look-money.ts). */
const marks = (c: Ctx, id: Id, l: Look): Happening[] => (l.trip?.on ?? []).flatMap((x) => Array.from({ length: x.until && x.until > x.day ? dayNo(x.until) - dayNo(x.day) + 1 : 1 }, (_, k) => ({ ...x, day: addDays(x.day, k) }))).filter((x) => x.day >= c.today).map((x, i) => ({ id: madeOf(id, 'on', i + 1), by: c.w.me, via: 'said', act: 'do', text: x.name, state: 'planned', give: 'fixed', ...(x.about ? { about: x.about } : {}), effects: [], when: { day: x.day, ...(x.at ? { start: `${x.day}T${x.at}` as Wall, ...(x.minutes ? { minutes: x.minutes } : {}) } : {}) } }));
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
  const told = (ps: Part[]): string => { const m = new Map<string, number>(); for (const p of ps) { const k = mark(p), n = k === 'room' ? say('roomFor', { x: p.name! }) : k === 'free' || k === 'taken' ? ` ${say(`${k}Word`).toLowerCase()}` : p.name!; m.set(n, (m.get(n) ?? 0) + p.b - p.a); } return [...m].map(([n, x]) => (n.startsWith(' ') ? `${say.hours(x)}${n}` : `${n} ${say.hours(x)}`)).join(', ') || say('noWork').toLowerCase(); };
  const changed = (d: Ahead['days'][number]) => JSON.stringify(d.before) !== JSON.stringify(d.after), shown = a.days.length > 21 ? a.days.filter((d, i) => i < 10 || changed(d)).slice(0, 28) : a.days, rows: DayBars[] = shown.map((d, i) => ({ id: d.day, day: say.day(d.day, true), ...(i && dow(d.day) <= dow(shown[i - 1].day) ? { gap: true as const } : {}), before: bars(d.before), after: bars(d.after), spoken: `${say.day(d.day)}. ${say('before')}: ${told(d.before)}. ${say('after')}: ${told(d.after)}.` }));
  const last = shown.at(-1)?.day ?? c.today, fixed = [...new Map(c.s.between(c.today, last).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.when.start && h.when.start >= c.now && !a.dropped.some((x) => x.id === h.id) && !a.clash.some((x) => x.id === h.id) && shown.some((d) => d.before.some((p) => p.id === (h.thing ?? h.id))) && (h.give ?? c.s.find(h.thing)?.give ?? (h.via === 'read' || !h.thing ? 'fixed' : '')) === 'fixed').map((h) => [h.id, h] as const)).values()].filter((h, _, all) => all.filter((y) => (y.text ?? y.thing) === (h.text ?? h.thing)).length === 1).slice(0, 2).map((h) => use(h.id, `${h.text ?? c.s.find(h.thing)?.name ?? ''} ${say.day(h.when.day, true)}`));

  // What it says. What somebody would notice most stands first: an older promise that breaks, then two things at one hour, then the day it is ready.
  const open = no ? [] : untaken(c, l), beyond = no ? [] : toldTasks(c, l).filter((t) => !!t.minutes && !!t.due && t.due.day > a.free.until), blank = !no && !l.sure && !open.length && !beyond.length && !a.held.length && knowsNothing(c, l);
  const line: string[] = [], late = a.moved.filter((m) => m.promised && (m.late || !m.to)), bad = late.filter((m) => !late.some((n) => taskOf(n.id) === taskOf(m.id) && n !== m && ((n.late ?? 999) > (m.late ?? 999) || ((n.late ?? 999) === (m.late ?? 999) && late.indexOf(n) < late.indexOf(m))))), due = (f: Ahead['fresh'][number]): Day | undefined => (l.way === 'later' && later ? later : l.wants.find((w) => w.id === f.id)?.due);
  const readyDay = (f: Ahead['fresh'][number]): Day => { const p = f.pieces.at(-1)!; return (f.ready!.slice(11) === '00:00' ? p.start : f.ready!).slice(0, 10) as Day; };
  const heard = (f: { id: Id; name: string }): string => l.called?.[f.id] ?? (DOES.test(f.name) ? `“${cap(f.name)}”` : f.name);
  const lines = l.stated ? lined(c, turn, l, a, say) : [], head = lines.flatMap((x) => x.says ?? []).slice(0, 2); for (const x of lines) for (const id of x.of ?? []) names.add(id);
  if (no) line.push(say('asIs', { n: say.hours(roughly(a.free.before)), d: say.day(a.free.until) }));
  else {
    for (const m of bad.slice(0, 2)) line.push(m.to ? say('breaks', { x: cap(use(m.id, m.name)), d: say.day(m.to.day), n: say.days(m.late!) }) + (m.short ? ` ${say('short', { n: say.hours(m.short), d: say.day(m.promised!) })}` : '') : say('homeless', { x: use(m.id, m.name), d: say.day(m.promised!) }));
    for (const h of a.held) if (h.late && h.ready) line.push(say('breaks', { x: cap(use(h.id, h.name)), d: say.day(h.ready), n: say.days(h.late) }));
    if (a.clash.length && !l.stated) { const xs = [...new Set(a.clash.map((x) => use(x.id, x.name)))]; line.push(say(xs.length > 1 ? 'clashes' : 'clash', { x: xs.join(', ') })); }
    for (const f of a.fresh) {
      const x = cap(heard(f)), d = due(f); if (f.unknown) line.push(say('ask', { d: say.day(a.free.until), n: say.hours(roughly(a.free.before)) })); else if (f.none) line.push(say('noRoom', { x: heard(f) }));
      else if (l.trip) { const p = f.pieces.map((y) => say.day(y.start.slice(0, 10) as Day)); line.push(head.length ? say('forTrip', { x: heard(f), y: head.map((x) => x.replace(/^The /, 'the ')).join(say('andAlso')) }) : p.length > 1 ? say('awayFrom', { a: p[0], b: p.at(-1)! }) : say('awayOn', { d: p[0] })); }
      else if (l.stated) { const m = a.moved.find((y) => !y.promised || !(y.late || !y.to)), d = f.pieces.length > 1 ? say('span', { a: say.day(f.pieces[0].start.slice(0, 10) as Day), b: say.day(f.pieces.at(-1)!.start.slice(0, 10) as Day) }) : say.day(f.pieces[0].start.slice(0, 10) as Day); if (bad.length || !m) line.push(say('offSo', { d })); else line.push(m.to ? say('offMoves', { d, x: use(m.id, m.name), e: m.to.day === m.from.day ? `${say.day(m.to.day)}, ${clock(m.to.start!)}` : say.day(m.to.day) }) : say('offOut', { d, x: use(m.id, m.name) })); }
      else if (l.wants.find((w) => w.id === f.id)?.off) { const on = f.pieces.map((p) => say.day(p.start.slice(0, 10) as Day)); line.push(on.length > 1 ? say('offFrom', { a: on[0], b: on.at(-1)! }) : say('offOn', { d: on[0] })); }
      else if (!f.ready) { const p = f.pieces[0], q = f.pieces.at(-1)!; line.push(f.pieces.length > 1 ? say('over', { x, n: say.days(f.pieces.length), a: say.day(p.start.slice(0, 10) as Day), b: say.day(q.start.slice(0, 10) as Day) }) : say('at', { x, d: say.day(p.start.slice(0, 10) as Day), a: clock(p.start), b: clock(endOf(p.start, p.minutes)) })); }
      else { const r = say.day(readyDay(f)); line.push(f.late ? say('late', { l: say.last(d!), x, d: r, n: say.days(f.late) }) : a.fresh.length === 1 && !a.moved.length && !a.clash.length && !blank && !open.length && !beyond.length ? (l.way === 'later' ? say('later', { l: say.last(d!), x, d: r }) : say('fits', { x, d: r })) : say('isReady', { x, d: r })); if (f.onLast && !f.late) line.push(say('lastDay')); }
    }
    const other = l.trip ? [] : a.moved.filter((m) => !late.includes(m)), rest = other.filter((m) => m.to), first = rest[0]; if (!bad.length) for (const m of other.filter((x) => !x.to && !(l.stated && x === other[0])).slice(0, 2)) line.push(say('skips', { x: use(m.id, m.name) })); if (first?.to && !bad.length) { if (!l.stated || first !== other[0]) line.push(first.also ? say('halves', { x: use(first.id, first.name), d: say.day(first.to.day), l: say.day(first.also.day) }) : say('moves', { x: use(first.id, first.name), d: first.to.day === first.from.day ? `${say.day(first.to.day)}, ${clock(first.to.start!)}` : say.day(first.to.day) })); if (rest.length > 1) line.push(rest.length === 2 ? say('more1') : say('more', { n: String(rest.length - 1) })); }
    // Nobody has asked whether the day can be free, so what is fixed there stands in nobody's way: it stays until they say otherwise.
    if (l.stated && a.clash.length && !l.wants.some((x) => x.away)) { const xs = [...new Set(a.clash.map((x) => use(x.id, x.name)))]; line.push(say(xs.length > 1 ? 'offFixedAll' : 'offFixed', { x: xs.join(', ') })); }
  }

  // The way that is offered says it itself, right below. What was said in own words is said back here.
  const lim = limitsOf(c.s), said = l.way === 'asked' ? l.said.more : undefined, really = said && Math.min(said.minutes, lim.extra, lim.day - a.longest), more = said && really! > 0 ? { ...said, minutes: really! } : undefined; if (more && a.moreUntil && !(l.wants.some((x) => x.off) && !late.length) && !(more.still && !a.open && !a.moved.length)) line.push(say('moreTaken', { n: say.longer(more.minutes), d: say.day(a.moreUntil) }));
  if (blank && !a.fresh.some((f) => f.unknown)) line.push(say('blank'));
  // What was told and is not counted is named, and what is missing is asked: one thing at a time.
  const wants = asked(open); if (open.length) { line.push(say('notTaken', { x: [...open.slice(0, open.length > 4 ? 3 : 4).map((x) => `“${cap(x.text)}”`), ...(open.length > 4 ? [say('andMore', { n: String(open.length - 3) }).toLowerCase()] : [])].join(', ') })); if (!l.sure && !a.fresh.some((f) => f.unknown)) line.push(open.length > 1 && wants ? say('howLongIs', { x: `“${cap(wants.text)}”` }) : wants ? say('howLong') : open.some((x) => x.words) ? say('sayLike') : ''); }
  const changes: AheadOut['changes']['rows'] = [], where = (w: { day: Day; start?: Wall }, by = false) => `${say.day(w.day, true)}${by && w.start ? `, ${clock(w.start)}` : ''}`, unknown = a.fresh.some((f) => f.unknown);
  if (!no) for (const f of a.fresh) { const d = due(f); if (f.ready) changes.push({ id: f.id, what: cap(f.name), ...(f.late && d ? { from: say.day(d, true), to: say.day(readyDay(f), true) } : { to: say('ready', { d: say.day(readyDay(f), true) }).toLowerCase().replace(say.day(readyDay(f), true).toLowerCase(), say.day(readyDay(f), true)) }) }); else if (f.none) changes.push({ id: f.id, what: cap(f.name), to: say('nowhere').toLowerCase() }); }
  for (const m of a.moved) { const same = m.to?.day === m.from.day; use(m.id, m.name); changes.push({ id: m.id, what: ((y: string) => (m.also ? say('inTwo', { x: y }) : y))(m.promised ? cap(say('promised', { x: m.name, d: say.day(m.promised, true) })) : cap(m.name)), from: where(m.from, same), to: m.to && m.also ? `${where(m.to, m.to.day === m.also.day)} + ${where(m.also, m.to.day === m.also.day)}` : m.to ? where(m.to, same) : m.promised ? say('nowhere').toLowerCase() : say('out').toLowerCase() }); }
  if (!no && l.stated) for (const x of a.clash) { const h = happening(c, x.id); if (h) changes.push({ id: x.id, what: cap(use(x.id, x.name)), stays: `${say('stays').toLowerCase()} `, to: say.day(h.when.day, true) }); }
  if (!no) for (const x of a.dropped) changes.push({ id: x.id, what: cap(use(x.id, x.name)), from: say.day(x.day, true), to: say('out').toLowerCase() });
  for (const id of l.said.keep ?? []) { const p = a.days.flatMap((d) => d.before.map((q) => ({ q, d: d.day }))).find((x) => x.q.id && taskOf(x.q.id) === id); if (p && !moved.has(id) && !no) changes.push({ id, what: cap(use(id, p.q.name!)), stays: `${say('stays').toLowerCase()} `, to: say.day(p.d, true) }); }
  for (let i = changes.length; i-- > 1;) if (changes.findIndex((x) => x.what === changes[i].what && x.from === changes[i].from && x.to === changes[i].to) < i) changes.splice(i, 1);
  if (more && a.moreUntil) changes.push({ id: 'longer', what: say('moreRow'), to: say('moreTo', { n: say.longer(more.minutes), d: say.day(a.moreUntil, true) }) });
  const count = (m: number) => c.f.number(roughly(m) / 60, 1); if (!unknown && !no && count(a.free.before) !== count(a.free.after)) changes.push({ id: 'free', what: say('freeUntil', { d: say.day(a.free.until) }), from: count(a.free.before), to: count(a.free.after) });

  const w = l.wants[0], timed = l.wants.length === 1 && !w.at && !no, held = no ? [] : a.held.filter((h) => !h.home).map((h) => use(h.id, h.name)), apart = no ? [] : a.held.filter((h) => h.home).map((h) => use(h.id, h.name)), none = no ? [] : a.uncounted.filter((n) => !open.some((x) => x.text === n)).slice(0, 3);
  for (const n of none) { const t = [...c.s.things('task')].find((x) => x.name === n); if (t) names.add(t.id); }
  const away = l.wants.some((x) => x.off), chips: AheadOut['chips'] = [], chip = (key: string, label: string, on: boolean) => { if (!chips.some((x) => x.key === key)) chips.push({ key, label, on }); };
  if (blank && !a.fresh.some((f) => f.unknown)) chip('sure', say('noMore'), false);
  if (l.way === 'asked' && !unknown) {
    // Something at an hour of its own: the nearest hour at which nothing has to give way.
    const hour = l.wants.length === 1 && w.at?.length === 1 && !w.off ? w.at[0] : undefined, near = hour && (a.clash.length || l.first) ? l.first ? hour.start : nearest(c, l, hour) : undefined; if (near) { const y = heard(w).replace(/[“”]/g, ''); chip(`at:${near}`, near.slice(0, 10) === (l.first ?? hour!.start).slice(0, 10) ? say('giveAt', { x: cap(y), a: clock(near) }) : say('giveOn', { x: cap(y), d: say.day(near.slice(0, 10) as Day, true), a: clock(near) }), !!l.first); }
    for (const id of waits) { const t = c.s.find(id); if (t) chip(`wait:${id}`, w.due && a.fresh.every((f) => !f.late && !f.none) && moved.has(id) ? say('waits', { d: say.last(w.due), x: use(id, t.name) }) : say('mayWait', { x: use(id, t.name) }), true); }
    for (const id of kept) { if (a.own.some((x) => x.thing === id)) continue; const p = a.days.flatMap((d) => d.before.map((q) => ({ q, d: d.day }))).find((x) => x.q.id && taskOf(x.q.id) === id); if (p) chip(`stay:${id}`, say('stay1', { x: use(id, p.q.name!), d: say.day(p.d, true) }), true); }
    if (!l.wants.some((x) => x.away)) for (const x of a.dropped) chip(`drop:${x.id}`, say('drop', { x: use(x.id, x.name) }), true);
    for (const d of l.said.offers ?? []) chip(`offer:${d}`, say('offer', { d: say.day(d, true) }), true);
    for (const d of l.said.free ?? []) chip(`free:${d}`, say('freeDay', { d: say.day(d, true) }), true);
    if (!l.wants.some((x) => x.away)) for (const x of a.clash) chip(`drop:${x.id}`, say('drop', { x: use(x.id, x.name) }), false);
    // An older promise may wait only when somebody says so. It is offered where that makes the new thing ready in time.
    if (a.fresh.some((f) => f.late) && w.due) for (const id of promises(c, a, w.due)) { if (waits.has(id)) continue; const b = lookAhead(c.w, l.wants, { ...l.said, waits: [...waits, id], keep: [...kept].filter((x) => x !== id) }, a.free.until); if (b.fresh.every((f) => !f.late && !f.none)) { chip(`wait:${id}`, say('waits', { d: say.last(w.due), x: use(id, c.s.find(id)!.name) }), false); break; } }
    // Days that fall away, and a promise that does not fit before them: another promise that could give it its room, if they say so.
    const tight = away ? a.moved.find((m) => m.short) : undefined; if (tight) for (const id of promises(c, a, tight.promised!)) { if (waits.has(id) || id === taskOf(tight.id)) continue; const b = lookAhead(c.w, l.wants, { ...l.said, waits: [...waits, id] }, a.free.until).moved.find((m) => m.id === tight.id); if (b && !b.late) { chip(`wait:${id}`, say('mayWait', { x: use(id, c.s.find(id)!.name) }), false); break; } }
    for (const m of a.moved.filter((x) => !waits.has(taskOf(x.id)) && x.from.start && !l.wants.some((q) => q.at)).slice(0, 2)) chip(`stay:${taskOf(m.id)}`, say('stay1', { x: use(m.id, m.name), d: say.day(m.from.day, true) }), false);
    if (timed) { if (w.home || HOME.test(w.name)) chip('home', say('home'), !!w.home); }
  }
  if (a.clash.length && !no && !l.stated) chip('no', say('no'), false);
  // Nothing is offered that would not do, and taken it stands there to be taken off again.
  const does = away ? !!said && !late.length : said?.still && !a.open && !a.moved.length, way = said && (does || (!a.open && !a.moved.length)) ? undefined : longerFor(c, l), taken = said?.still || (away && said) ? { key: `more:${said.minutes}@${said.until}`, on: true as const } : undefined;
  // One that was taken and is no longer enough, because a limit or a promise came after it: the way that is enough now, or the limit. Where there is neither it stays, to be taken off.
  const longer: AheadOut['longer'] = does && more ? { text: away ? say('moreTaken', { n: say.longer(more.minutes), d: say.day(more.until) }) : say('moreStill', { n: say.longer(more.minutes), d: say.day(more.until) }), ...taken! } : !way && taken ? { text: more ? say('moreTaken', { n: say.longer(more.minutes), d: say.day(more.until) }) : say('moreMost', { n: say.hours(lim.extra), m: say.hours(lim.day) }), ...taken } : way && 'until' in way ? { text: away ? say('moreOff', { x: cap(use(late[0].id, late[0].name)), n: say.longer(way.minutes), d: say.day(way.until) }) : say(a.open ? 'moreInTime' : 'moreStill', { n: say.longer(way.minutes), d: say.day(way.until) }), key: `more:${way.minutes}@${way.until}` } : way && 'most' in way ? { text: [way.most && way.open ? say('moreShort', { n: say.longer(way.most), m: say.hours(way.open) }) : '', !way.need ? '' : way.need.day > way.limits.day ? say('limitDay', { n: say.hours(way.need.day), m: say.hours(way.limits.day), k: short2(way.need.day), l: short2(way.limits.day) }) : say('limitExtra', { n: say.longer(way.need.minutes), m: say.hours(way.limits.extra) })].filter(Boolean).join(' '), ...(way.need ? { limits: limitsForm(way.limits, say) } : {}) } : undefined;
  const stop = !no && (unknown || (a.clash.length > 0 && !l.stated) || a.fresh.some((f) => f.none)), notes = [...(held.length ? [say('held', { x: held.join(', ') })] : []), ...(apart.length ? [say('heldHome', { x: apart.join(', ') })] : []), ...(beyond.length ? [say('beyond', { x: beyond.map((t) => use(t.id, t.name)).join(', ') })] : []), ...(no ? [] : apartOf(c, l, a)).map((x) => say('apartAt', { x })), ...(none.length ? [say('uncounted', { x: none.join(', ') })] : [])];
  const out: AheadOut = {
    turn, lang: 'en', title: say('title'), status: say(l.task ? 'listed' : 'open'), saved: false, line: line.filter(Boolean).join(' '),
    ways: { name: say(l.stated ? 'yours' : 'answer'), value: l.way, options: [{ key: 'asked', label: say(l.stated ? 'asYouSaid' : 'asked') }, ...(later ? [{ key: 'later' as const, label: say('by', { d: say.last(later) }) }] : []), { key: 'no', label: say('no') }] },
    days: { title: say('days'), before: say('before'), after: say('after'), rows, note: [say('grey'), ...(fixed.length ? [say('stay', { x: fixed.join(', ') })] : [])].join(' ') }, changes: { title: say('changes'), rows: changes },
    ...(longer ? { longer } : {}),
    ...(timed ? { hours: { ...(w.minutes ? { text: say('told', { n: say.hours(w.minutes) }), value: String(w.minutes / 60) } : { open: true as const }), button: say('change'), label: say('hours'), set: say('set') } } : {}),
    ...(notes.length ? { notes } : {}), ...(stop ? {} : { keep: { key: no ? 'leave' : `keep:${face(a)}`, label: say(no ? 'leave' : 'keep') } }), chips: chips.filter((x, i) => x.on || i < 6),
  };
  if (lines.length) {
    out.leave = { key: 'leave', label: say('leave') }; out.lines = lines.map((x) => asLine(x, say));
    const and = lines.flatMap((x) => x.andKeep ?? []); if (out.keep && and.length) out.keep.label = say('keepAnd', { x: and.join(', ') });
  }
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
  const parts = [...a.fresh.map((f) => { const p = f.pieces[0], q = f.pieces.at(-1)!; return f.ready ? say('nowReady', { x: of(f), d: on(f.ready.slice(11) === '00:00' ? q.start : f.ready) }) : f.pieces.length > 1 ? say('nowFrom', { x: of(f), a: on(p.start), b: on(q.start) }) : say('nowOn', { x: of(f), d: l.wants.some((w) => w.off && w.id === f.id) ? on(p.start) : `${on(p.start)}, ${c.f.clock(p.start)}` }); }), ...a.moved.map((m) => (m.to ? say('nowOn', { x: m.name, d: say.day((m.also ?? m.to).day) }) : say('nowOut', { x: m.name }))), ...a.dropped.map((x) => say('nowOut', { x: x.name }))];
  const shown = [...new Set(parts)], rest = shown.length - 4; return say('isKept', { x: [...shown.slice(0, rest > 1 ? 4 : 5), ...(rest > 1 ? [say('andMore', { n: String(rest) }).toLowerCase()] : [])].join(', ') });
}
const NOTHING: AheadOut = { turn: '', gone: true, lang: 'en', title: '', status: '', saved: false, line: '', ways: { name: '', value: 'no', options: [] }, days: { title: '', before: '', after: '', rows: [], note: '' }, changes: { title: '', rows: [] }, chips: [] };
const lookAt = (c: Ctx, id: Id): { r: Reply; l: Look; say: Says } | undefined => { const h = c.s.get(id), r = h && !isThing(h) ? h.reply as Reply | undefined : undefined, l = r?.look; return h && !isThing(h) && r && l && !lookGone(c, r) ? { r, l, say: saysIn(c.today) } : undefined; };
export const aheadViews: Pick<Impl<Views>, 'ahead'> = {
  ahead(c, { turn }) {
    const x = lookAt(c, turn); if (!x) return NOTHING; const { r, l, say } = x;
    if (over(l, r, c)) { const open = untaken(c, l); return { ...l.kept!, ...(l.kept!.lines ? { lines: askedNow(c, l, l.kept!.lines) } : {}), turn, ...(open.length ? { notes: [say('notTaken', { x: open.map((q) => `“${q.text}”`).join(', ') }), ...l.kept!.notes ?? []] } : {}), saved: true, status: say('saved'), kept: { text: say('kept'), change: (l.change ?? r.change)! }, chips: [] }; }
    const { out } = picture(c, turn, l, say), still = stillWith(c, l); if (still) out.notes = [still, ...out.notes ?? []]; return l.left ? { ...out, kept: { text: say(l.task ? 'staysListed' : 'nothing') }, chips: [] } : out;
  },
};

const has = <T,>(xs: T[] | undefined, x: T, on: boolean): T[] => (on ? [...new Set([...xs ?? [], x])] : (xs ?? []).filter((y) => y !== x));
/** So many steps can be taken back, and no more. */
const deep = (b: NonNullable<Look['back']>, n: number): NonNullable<Look['back']> => { const { back, ...rest } = b; return back && n > 1 ? { ...rest, back: deep(back, n - 1) } : rest; };
/** One tap, or one thing that was said, on the look as it stands. The same tap again takes it back. undefined: it is none of these. */
export function tapped(l: Look, key: string, set?: boolean): Look | undefined {
  const [k, id = ''] = key.split(/:(.*)/s), s = l.said, step = { wants: l.wants, said: l.said, way: l.way, ...(l.sure ? { sure: l.sure } : {}), ...(l.back ? { back: deep(l.back, 8) } : {}), ...(l.later ? { later: l.later } : {}), ...(l.first ? { first: l.first } : {}), ...(l.called ? { called: l.called } : {}), ...(l.picks ? { picks: l.picks } : {}) }, usual = ({ more: _m, ...x }: Said): Said => x, on = (xs?: string[]) => set ?? !(xs ?? []).includes(id), { left: _, kept: __, back: ___, ...plain } = l, rest: Look = { ...plain, back: step }, now = (said: Said, way: Look['way'] = 'asked'): Look => ({ ...rest, way, said }), same = l.way === 'later' ? 'later' : 'asked';
  switch (k) {
    case 'asked': case 'later': case 'no': return id ? undefined : { ...rest, said: usual(s), way: k };
    case 'wait': { const yes = on(s.waits); return now({ ...s, waits: has(s.waits, id, yes), ...(yes ? { keep: has(s.keep, id, false) } : {}) }); }
    case 'stay': { const yes = on(s.keep); return now({ ...s, keep: has(s.keep, id, yes), ...(yes ? { waits: has(s.waits, id, false), here: has(s.here, id, false) } : {}) }, same); }
    // What is fixed while they are away: it stays and they join on the way, or it is left out. One takes the place of the other, the same once more takes it off, and all turns of it go together.
    case 'join': case 'out': { const ids = id.split('|'), at = k === 'join' ? 'join' : 'drop', other = at === 'join' ? 'drop' : 'join', yes = set ?? !ids.every((x) => s[at]?.includes(x)), rest_ = (xs?: string[]) => (xs ?? []).filter((x) => !ids.includes(x)); return now({ ...s, [at]: [...rest_(s[at]), ...(yes ? ids : [])], [other]: rest_(s[other]) }, same); }
    // "Not while I am away": said of a thing of their own.
    case 'here': { const yes = on(s.here); return now({ ...s, here: has(s.here, id, yes), ...(yes ? { keep: has(s.keep, id, false) } : {}) }, same); }
    case 'drop': return now({ ...s, drop: has(s.drop, id, on(s.drop)) });
    case 'offer': { const yes = on(s.offers); return now({ ...s, offers: has(s.offers, id as Day, yes), ...(yes ? { free: has(s.free, id as Day, false) } : {}) }, same); }
    // "No work on Tuesday": the day is kept free, and it is offered no more.
    case 'free': { const yes = on(s.free); return now({ ...s, free: has(s.free, id as Day, yes), ...(yes ? { offers: has(s.offers, id as Day, false) } : {}) }, same); }
    case 'at': { const { first, ...on } = rest, w = rest.wants[0], put = (start: Wall) => [{ ...w, at: [{ ...w.at![0], start }] }]; if (rest.wants.length !== 1 || w.at?.length !== 1 || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(id)) return undefined; return first ? { ...on, way: 'asked', wants: put(first) } : { ...on, way: 'asked', first: w.at[0].start, wants: put(id as Wall) }; }
    // The same key once more takes it off. Said, it holds for the days that were named, and older work may move as before.
    case 'more': { const m = /^(\d{2,4})@(\d{4}-\d\d-\d\d)$/.exec(id), { more, ...rest_ } = s; if (!m || +m[1] < 30 || +m[1] > 1440 || +m[1] % 30) return undefined; return now(set !== true && more?.minutes === +m[1] && more.until === m[2] ? rest_ : { ...rest_, more: { minutes: +m[1], until: m[2] as Day, ...(set || l.wants.some((w) => w.off) ? {} : { still: true as const }) } }); }
    case 'home': return { ...rest, wants: rest.wants.map(({ home, ...w }) => (home ? w : { ...w, home: true as const })) };
    case 'sure': return { ...rest, sure: true };
    // A way in a line. The same once more takes it off.
    case 'line': { const at = id.lastIndexOf('='), line = id.slice(0, at), way = id.slice(at + 1); if (at < 1 || !way) return undefined; const { [line]: was, ...others } = l.picks ?? {}; return { ...rest, picks: was === way && set !== true ? others : { ...others, [line]: way } }; }
    case 'undo': { if (!l.back) return undefined; const { other: _o, ...was } = l.back; return { ...(l.ask ? { ask: l.ask } : {}), ...(l.stated ? { stated: l.stated } : {}), ...(l.trip ? { trip: l.trip } : {}), ...(l.task ? { task: l.task } : {}), ...(l.hours ? { hours: l.hours } : {}), ...(l.told ? { told: l.told } : {}), ...(l.older ? { older: l.older } : {}), ...was }; }
    // An earlier last day is another wish. A later one is the second answer.
    case 'due': { const d = id as Day, { later: _l, ...on } = rest; return rest.wants.some((w) => w.due && w.due < d) ? { ...rest, way: 'later', later: d } : { ...on, way: 'asked', wants: rest.wants.map((w) => (w.due ? { ...w, due: d } : w)) }; }
    case 'hours': { const n = Math.round(+id.replace(',', '.') * 60); return n >= 15 && n <= 24_000 && rest.wants.length === 1 && !rest.wants[0].at ? { ...rest, way: rest.way === 'no' ? 'asked' : rest.way, wants: rest.wants.map((w) => ({ ...w, minutes: n })) } : undefined; }
    default: return undefined;
  }
}
/** The lines of this picture, where it has any. */
const lined = (c: Ctx, turn: Id, l: Look, a: Ahead, say: Says): LookLine[] => (l.way === 'no' ? [] : linesOf({ c, l, a, say, turn }));
interface Pen { ctx(): Ctx; change<T>(work: (c: Ctx) => T): T; write(id: Id, r: Reply): void; since: string; /** What goes to somebody in a group with the plan. */ asks?(along: Along[], had?: Gave[]): { gave: Gave[]; line?: string } }
/** A tap on the page. Keeping is one change, so one Undo takes all of it back. */
/** `said`: in their own words, and not with the button. Then longer days hold for the days that were named, and said twice they stay. */
export function choose(o: Pen, id: Id, key: string, said?: true): Done {
  const c = o.ctx(), x = lookAt(c, id); if (!x) return { ok: false }; const { r, l, say } = x; if (over(l, r, c)) return { ok: false };
  if (key === 'open') { const { left: _, ...rest } = l; o.write(id, { ...r, look: rest }); return { ok: true }; }
  if (key === 'leave') { const line = say(l.task ? 'staysListed' : 'nothing'); o.write(id, { ...r, ...(l.task ? {} : { line }), look: { ...l, left: true } }); return { ok: true, line }; }
  if (key.startsWith('works:')) {
    const m = /^works:([0-6](?:\.[0-6])*)@(\d\d):(\d\d)-(\d\d):(\d\d)$/.exec(key), from = m ? +m[2] * 60 + +m[3] : 0, w = m && { on: [...new Set(m[1].split('.').map(Number))].sort((a, b) => a - b), at: `${m[2]}:${m[3]}` as Clock, minutes: (+m[4] * 60 + +m[5] - from + 1440) % 1440 }; if (!w || !goodWorks(w)) return { ok: false, line: say('hoursOdd') };
    const ch = o.change((y) => y.s.commit(y.w.me, workRecs(y, w), { from: id })); const { back: _b, ...on } = l; o.write(id, { ...r, look: { ...on, hours: ch.at } }); return { ok: true, change: ch.at };   // what was changed before it is older, and "undo" means the last thing
  }
  if (key === 'unhours') { if (!l.hours || c.s.undone(l.hours)) return { ok: false }; o.change((y) => y.s.undo(l.hours!, y.w.me)); return { ok: true, line: say('goneHours') }; }
  if (key === 'keep' || key.startsWith('keep:')) {
    if (l.way === 'no') return choose(o, id, 'leave'); const { a } = work(c, l), { out, names } = picture(c, id, l, say), lines = lined(c, id, l, a, say), own: Rec[] = [...marks(c, id, l), ...lines.flatMap((x) => x.writes ?? [])], along = asksOf(lines); if (!out.keep) return { ok: false, line: out.line }; if (key !== 'keep' && key !== out.keep.key) return { ok: false, line: o.since };
    // The same thing, asked for twice and kept once, is not planned a second time.
    if (!l.task && l.wants.some((x) => !x.off && [...c.s.things('task')].some((t) => t.name.toLowerCase() === x.name.toLowerCase() && t.state === 'open'))) return { ok: false, line: say('already') };
    const ch = o.change((y) => keepAhead(y.s, y.w.me, own.length ? { ...a, recs: [...new Map([...a.recs, ...own].map((r) => [r.id, r])).values()] } : a, id)); if (!ch.ops.length) return { ok: false };
    // The plan is kept first, so nothing goes out for a plan that was not. What did not go out stays theirs, and that is said.
    const sent = along.length || l.gave ? o.asks?.(along, l.gave) : undefined, { gave: _g, ...now } = l, said_ = [say('kept'), sent?.line].filter(Boolean).join(' ');
    o.write(id, { ...r, state: 'done', ...(l.task ? {} : { line: said_, change: ch.at }), of: [...new Set([...r.of ?? [], ...names])], look: { ...now, ...(sent?.gave.length ? { gave: sent.gave } : {}), change: ch.at, kept: (({ asks, works: _w, ...x }) => ({ ...x, line: keptLine(c, l, a, say), ...(asks ? { notes: [asks.text, ...x.notes ?? []] } : {}) }))(out) } }); return { ok: true, change: ch.at, line: said_ };
  }
  const next = tapped(l, key, said && key.startsWith('more:') ? true : undefined); if (!next) return { ok: false, ...(key.startsWith('hours') ? { line: say('hoursBad') } : {}) };
  const { line: _, ...plain } = r; o.write(id, { ...plain, look: inOrder(c, id, l, next) }); return { ok: true };
}

/** What was said on the page of a look is about the look itself: how long the new thing takes, longer days, a yes to the plan, or the answer to what else there is, in the words of its own button. Then it is as if it had been tapped. */
export function toldOfIt(o: Pen, of: Id, text: string, plan: Answer['onPlan'], r: Reply): Reply | undefined {
  const x = lookAt(o.ctx(), of), none = !!x && text.trim().replace(/[.!]$/, '').toLowerCase() === x.say('noMore').toLowerCase(); if (!x || !(plan || none)) return undefined; const { line: _, ...rest } = r;
  if (plan === 'keep' || plan === 'leave') { const d = choose(o, of, plan); return { ...rest, state: 'done', shows: { view: 'ahead', in: { turn: of } }, ...(d.line ? { line: d.line } : {}), ...(d.ok && d.change ? { change: d.change } : {}) }; }
  const d = choose(o, of, none ? 'sure' : 'more' in plan! ? `more:${plan.more}@${plan.until}` : `hours:${plan!.takes / 60}`, true); return { ...rest, state: 'done', shows: { view: 'ahead', in: { turn: of } }, ...(none && d.ok ? {} : { line: x.say(d.ok ? 'seen' : 'hoursBad') }) };
}

export { beside } from './look-told.ts';
export { onPlan } from './look-said.ts';
