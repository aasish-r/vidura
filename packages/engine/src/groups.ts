// The pages about groups, the steps in which somebody comes and goes, and what a tap does (docs/decisions/212). Fetched when the first of them is needed.
// It draws what shelf.ts keeps, and holds nothing itself but one meeting that is going on.
import type { Command, Done, Go } from './api.ts';
import { type Happening, type Id, wallAt } from '@vidura/core';
import { DAY_LINK } from '@vidura/sync/day-link';
import { spoken, upper } from './format.ts';
import type { Options } from './host.ts';
import { G } from './groups-lines.ts';
import { L, to } from './lines.ts';
import { LinkFailed, Offline, Refused, Resting, SaidNo } from '@vidura/sync';
import { replyOf } from './reply.ts';
import { type Meeting, readLink, type Shelf, type ShelfItem, type ShelfPerson, type Shelves, type Wanted } from './shelf.ts';
import { waitsThere } from './shelf-whose.ts';
import type { Came, Coming, Ended } from './shelf-waits.ts';
import { looksAlike, typedName } from './typed-name.ts';
import { type Along, type Askable, askedFor, type Gave, sendAlong, standsNow, takeBackAsked, whoCould } from './ask-along.ts';
import { type Gathered, gather, type Lends, type SaidAt, sharedBy } from './shelf-hands.ts';
import type { Hands } from '@vidura/assistant';
import type { Watched } from './news.ts';
import type { GroupAsks, GroupBack, GroupFace, GroupFrom, GroupPerson, GroupRow, GroupStep, GroupViews } from './views/groups.ts';
import type { Ctx, Impl } from './views/types.ts';

/** What the engine hands to the views about groups. Absent: the switch is off. */
export interface GroupsHere { all(): Shelf[]; /** Some stand in this person's records and are not open yet. */ coming(): boolean; /** Whose words an answer is made of. */ from(refs: { on: string; id: string }[]): GroupFrom[]; /** Links that wait for a day, which this person said yes to. */ comings(): Coming[]; /** Those that came to nothing while nobody looked. */ overs(): Ended[]; /** Who can be asked for these turns while a plan is looked at (ask-along.ts). */ could(of: Id[]): Askable[]; /** How it stands with a turn that was asked for. */ stands(x: Gave): ReturnType<typeof standsNow> | undefined; /** What stands beside a turn on its day, because somebody was asked for it. */ asked(h: Id): string | undefined; /** What of such links stands in the bell, on either side. */ met(): { id: string; name: string; note: string; go: Go }[] }

const calledOf = (p: ShelfPerson | null | undefined): string => p?.name || (p?.says ? G.says(p.says) : G.someone);
const nameOf = (p: ShelfPerson | null | undefined): string => (p?.me ? G.you : calledOf(p)), letter = (s: string): string => ([...s.normalize('NFC')].find((x) => /[\p{L}\p{N}]/u.test(x)) ?? '·').toUpperCase();
const others = (g: Shelf): ShelfPerson[] => g.people.filter((p) => !p.me);
const and = (x: string[]): string => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`);
/** People who stay when this one goes, and came in through them, or through somebody who did. */
const broughtBy = (g: Shelf, p: ShelfPerson): ShelfPerson[] => { const ids = new Set([p.id]); for (let n = 0; n < ids.size;) { n = ids.size; for (const x of g.people) if (x.through && ids.has(x.through) && !x.me) ids.add(x.id); } return g.people.filter((x) => x.id !== p.id && !x.unsure && ids.has(x.id)); };
/** Whoever has just come in and has not said yet who they are goes by the name they were let in with. */
const newcomer = (g: Shelf) => (p: ShelfPerson): ShelfPerson => (p.unsure && !p.says && g.came?.as && p.devices.includes(g.came.who) ? { ...p, name: g.came.as } : p);
const face = ({ people, ...rest }: Shelf, g: Shelf = { ...rest, people: people.map(newcomer({ people, ...rest })) }): GroupFace => ({ id: g.id, name: g.name, ...(g.called ? { called: g.called } : {}), people: g.people.map((p): GroupPerson => ({ id: p.id, name: calledOf(p), letter: letter(p.name || G.someone), ...(p.own ? { own: p.own } : {}), ...(p.own || p.nicks ? { calls: [p.own ? p.name : '', ...p.nicks ?? []].filter(Boolean).join(', ') } : {}), ...(p.me ? { me: true as const } : {}) })), who: others(g).map(nameOf).join(', ') || G.alone, ...(g.over ? { over: g.over === 'left' ? G.left : G.out } : {}) });
/** Written within the last minutes, by this phone's clock. An hour that has not come is only its day. */
const when = (c: Ctx, made: string): string => { const day = made.slice(0, 10); if (!day) return ''; const at = (w: string) => Date.parse(`${w}:00Z`), ago = (at(c.now) - at(made)) / 60_000; return ago >= 0 && ago < 5 ? 'just now' : spoken(c.f, day, c.today); };
function row(c: Ctx, g: Shelf, t: ShelfItem): GroupRow {
  const task = t.role === 'task', open = task && !t.done, right = task ? [t.done ? '' : t.holder ? G.has(t.holder.me ? '' : nameOf(t.holder)) : t.asked ? G.asked(t.asked.me ? '' : nameOf(t.asked)) : G.nobody, t.day ? [spoken(c.f, t.day, c.today), t.at ? c.f.clock(`${t.day}T${t.at}`) : ''].filter(Boolean).join(' ') : ''].filter(Boolean).join(' · ') : '', mine = !!t.holder?.me;
  return { id: t.id, group: g.id, name: t.name, ...(t.text ? { text: t.text } : {}), note: [t.by ? nameOf(t.by) : G.someone, when(c, t.made)].filter(Boolean).join(', '), ...(right ? { right } : {}), ...(task ? { tick: t.done ? 'done' as const : 'open' as const } : {}),
    ...(open && !g.over && (mine || !t.holder) ? { take: mine ? { how: 'give' as const, label: G.give } : { how: 'take' as const, label: G.take } } : {}), ...(t.also ? { also: t.also } : {}) };
}
const of = (c: Ctx, id: string): Shelf | { gone: string } => c.groups?.all().find((g) => g.id === id) ?? { gone: c.groups?.coming() ? G.opening : G.gone };
const isGone = (g: Shelf | { gone: string }): g is { gone: string } => 'gone' in g;
const OFF = { off: true as const };
/** "tomorrow at 09:10" */
const until = (c: Ctx, ms: number): string => { const at = wallAt(Math.floor(ms / 60_000), c.w.zone); return `${spoken(c.f, at.slice(0, 10), c.today)} at ${c.f.clock(at)}`; };
const invited = (c: Ctx, g: Shelf): string | undefined => g.invited && (g.invited.yes ? G.day.let(g.invited.as ?? '', until(c, g.invited.until)) : g.invited.answered ? G.day.came(g.invited.as ?? '') : G.day.waits(until(c, g.invited.until)));
/** The question with its one tap. Somebody in the group whose name looks the same is pointed out, whoever gave it to them. */
function asks(g: Shelf): GroupAsks | undefined {
  const { of: it, as = '', yes } = g.invited ?? {}; if (!it || yes) return undefined; const p = as ? g.people.find((x) => [x.name, x.own, x.says].some((n) => n && looksAlike(typedName(n), as))) : undefined;
  return { of: it, title: G.day.opened(as), note: as ? G.day.typed(g.name) : G.day.noName(g.name), ...(p ? { alike: p.me ? G.day.alikeYou : G.day.alike(calledOf(p), g.name) } : {}), yes: G.day.letIn(as), no: G.day.dont(as), noNote: G.day.dontNote };
}
const from = (x: { from: string }): string => typedName(x.from) || G.day.other_;

export const groupViews: Impl<GroupViews> = {
  groups(c) { if (!c.groups) return OFF; const all = c.groups.all(); return { line: c.groups.coming() ? G.opening : G.each, rows: all.map((g) => face(g)), ...((w) => (w.length ? { coming: w } : {}))([...c.groups.comings().map((x) => ({ id: String(x.n), name: x.offer.shelf || G.someone, note: G.day.waitRow(from(x.offer), until(c, x.until)) })), ...c.groups.overs().map((x) => ({ id: x.of, name: x.shelf || G.someone, note: G.day.notInRow }))]), ...(all.filter((g) => !g.over).length < MOST_GROUPS ? { make: G.make } : {}), foot: G.foot }; },
  group(c, { id }) {
    if (!c.groups) return OFF; const g = of(c, id); if (isGone(g)) return g; const rows = [...g.items].reverse().map((t) => row(c, g, t));      // the newest first
    return { face: face(g), rows: rows.filter((r) => r.tick !== 'done'), done: rows.filter((r) => r.tick === 'done'), foot: g.over ? '' : G.sees, ...(g.stuck ? { stuck: { line: G.stuck[g.stuck.why], ...(g.stuck.goOn ? { goOn: G.goOn } : {}), again: G.again } } : g.waiting && !g.over ? { waits: G.waits(g.waiting) } : {}), ...(g.over ? { letGo: G.letGo } : { ...(g.invited ? { invited: invited(c, g)!, invite: g.invited.answered && !g.invited.yes ? G.day.answer(g.invited.as ?? '') : G.day.see } : g.people.length < MOST_IN ? { invite: G.invite } : {}), ...(g.came ? { came: { line: G.day.cameIn(g.came.as, until(c, g.came.at)), who: g.came.who, out: G.day.remove(g.came.as) } } : {}), leave: G.leave }) };
  },
  groupInvite(c, { id, turn }) { if (!c.groups) return OFF; const g = of(c, id); if (isGone(g)) return g; if (g.over) return { gone: G.not.over }; return { title: g.invited?.yes ? G.day.letTitle(g.invited.as ?? '') : G.inviteTo(g.name), lead: g.invited?.yes ? '' : G.inviteHow, ...((w) => (w ? { isFor: G.isFor(w.as, w.of.flatMap((x) => g.items.find((t) => t.id === x)?.name ?? [])) } : {}))(g.invited ? g.invited.for && { as: g.invited.for.as, of: g.invited.for.of.filter((x) => g.items.some((t) => t.id === x && waitsThere(t))) } : wantedBy(c, g, turn)), send: G.send, foot: DAY_LINK ? G.day.foot : G.inviteFoot, ...(DAY_LINK ? { day: true as const } : {}), ...(g.invited ? { waits: { line: invited(c, g)!, ...(g.invited.answered ? { answered: true as const, ...((q) => (q ? { asks: q } : {}))(asks(g)), check: G.day.checkAs(g.invited.as ?? '') } : {}), anew: G.day.anew, back: G.day.back } } : {}), points: { title: G.theySee, rows: [{ yes: true, text: G.all(g.name), note: G.things(g.items.length) }, { yes: false, text: G.nothingElse, note: G.notYour }] } }; },
  groupOut(c, { id, who }) {
    if (!c.groups) return OFF; const g = of(c, id); if (isGone(g)) return g; const p = g.people.find((x) => x.id === who || x.devices.includes(who)); if (!p || g.over) return { gone: g.over ? G.not.over : G.not.none };
    if (p.me) return { title: G.leaveQ(g.name), lead: G.leaveLead, points: { title: G.stays, rows: [{ yes: true, text: G.keep, note: G.keepNote }, ...(others(g).length ? [{ yes: true, text: G.othersKeep, note: G.cannot }] : [])] }, foot: others(g).length ? G.leaveFoot : G.leaveLast, yes: G.leaveYes, no: G.asIs, me: true };
    const name = nameOf(newcomer(g)(p)), stay = broughtBy(g, p).map(nameOf), added = g.items.filter((t) => t.by?.id === p.id).map((t) => t.name), some = added.slice(-3).reverse();
    return { title: G.takeOut(name, g.name), lead: G.nothingNew(name), points: { title: G.stays, rows: [{ yes: true, text: G.addedStays(name), note: some.length ? and(some) : G.addedNone }, ...(stay.length ? [{ yes: true, text: G.theyStay(and(stay)), note: G.letInBy(name) }] : []), { yes: false, text: DAY_LINK ? G.outDay.read(name) : G.hasRead(name), note: G.cannot }] }, foot: DAY_LINK ? `${G.outDay.foot(name, g.name)} ${G.outFoot(name)}` : G.outFoot(name), yes: G.outYes(name), no: G.asIs };
  },
  shared(c) {
    if (!c.groups) return OFF; const key = (t: ShelfItem) => `${t.day ?? '9'}|${t.made}|${t.id}`, groups = c.groups.all().filter((g) => !g.over).map((g) => ({ g, open: g.items.filter((t) => t.role === 'task' && !t.done).sort((a, b) => (key(a) < key(b) ? -1 : 1)) })).filter((x) => x.open.length), all = groups.flatMap((x) => x.open);
    return { line: all.length ? G.open(all.length, all.filter((t) => t.holder?.me).length, all.filter((t) => !t.holder).map((t) => t.name), to(c.address)) : c.groups.coming() ? G.opening : G.none, groups: groups.map(({ g, open }) => ({ face: face(g), rows: open.map((t) => row(c, g, t)) })), foot: G.only };
  },
};
const MOST_GROUPS = 8, MOST_IN = 8;
/** Whom a sentence missed in this group, and what it had for them that still waits there. It is looked up in the person's own words, so nothing of it stands in the link. */
function wantedBy(c: Ctx, g: Shelf, turn: string | undefined): Wanted | undefined {
  const l = turn ? replyOf(c.s.get(turn) as Happening | undefined)?.leads : undefined; return l?.to === 'invite' && l.on === g.id ? { as: l.as, of: l.of.filter((x) => g.items.some((t) => t.id === x && waitsThere(t))) } : undefined;
}

/** Under an answer: the words themselves, as they stand in the group now. */
function groupsFrom(c: Ctx, refs: { on: string; id: string }[]): GroupFrom[] {
  return refs.flatMap(({ on, id }) => { const g = c.groups?.all().find((x) => x.id === on), t = g?.items.find((x) => x.id === id); if (!g || !t) return []; const who = nameOf(t.by), day = when(c, t.made), near = !day || /^(?:today|yesterday|tomorrow|tonight|just now)$/.test(day);
    return [{ group: on, title: G.from(g.name), letter: letter(who), words: [t.name, t.text, ...t.also ?? []].filter(Boolean).join('\n'), note: G.wrote(upper(who), near ? day : G.on(day)), foot: G.onlyOf(g.name) }]; });
}

/** Why it did not work, in words. Only what is not known here is a mistake of ours. */
function why(e: unknown, mistake: (e: unknown) => void): GroupBack {
  const { name, why: w } = (e ?? {}) as { name?: string; why?: string }; if (name === 'NotShared') return w === 'finger' ? { ok: false, need: 'finger' } : { ok: false, line: G.not[w as keyof typeof G.not] };
  if (e instanceof Offline || e instanceof Resting) return { ok: false, line: L.keys.offline }; if (e instanceof LinkFailed) return { ok: false, line: G.met }; if (e instanceof Refused && e.why === 'full') return { ok: false, line: G.day.full };
  mistake(e); return { ok: false, line: L.keys.failed };
}

/** `day`: of a link that waits for a day, whose side this is. */
/** What is said of taking back where there is more to say than that it is done. */
const backs: Partial<Record<string, string>> = { in: G.day.late, unknown: G.day.unknown, other: G.day.other };
interface Going { day?: { sid: string } | { n: number }; stop: AbortController; meeting?: Promise<Meeting>; yes?(): Promise<string | undefined>; no?(): Promise<void> | void; id?: string }
export function stepsOf(o: { shelves(): Promise<Shelves | undefined>; ctx(): Ctx; mistake(e: unknown): void }) {
  let now: Going | undefined; const begins = (g: Going): Going => { now = g; return g; };
  /** Whatever stood open is over: nobody comes in by a link whose page was left. */
  const end = async (): Promise<void> => { const was = now; now = undefined; if (!was) return; was.meeting?.catch(() => {}); if (was.no) await Promise.resolve(was.no()).catch(() => {}); was.stop.abort(); };
  const theirs = (g: Coming) => ({ title: G.day.joined(from(g.offer)), line: `${g.answered ? G.day.theirs(from(g.offer), g.as) : G.day.soon(from(g.offer))} ${G.day.till(until(o.ctx(), g.until))}`, no: G.day.no, check: G.day.checkAs(typedName(g.offer.from)) });
  const ended = (x: Pick<Ended, 'from' | 'why'>): GroupBack => ({ ok: false, line: { no: G.day.notIn, late: G.day.dayOver, used: G.day.usedUp }[x.why](from(x)) });
  const cameIn = (c: Came, g: string): GroupBack => ({ ok: true, line: G.day.in(c.as, g), out: { who: c.who, label: G.day.remove(c.as) } });
  const digits = (d: string, who: string) => ({ digits: d, title: G.same(who), lead: G.ask, yes: G.yes, no: G.no, foot: G.why });
  return {
    end,
    async step(s: GroupStep): Promise<GroupBack> {
      if (!o.ctx().groups) return { ok: false, line: G.off };
      try {
        // What a link says is read on this phone and changes nothing.
        if (s.step === 'read') { const r = readLink(s.link); if (!r) return { ok: false, line: G.not.link }; const { from: by, shelf, things } = r.offer, who = by || G.someone, day = DAY_LINK && !!r.offer.until; return { ok: true, offer: { title: G.wants(who, shelf), lead: G.before, points: { title: G.ifJoin, rows: [{ yes: true, text: G.youSee, note: things === undefined ? '' : G.things(things) }, { yes: true, text: G.seeAdds, note: G.withName }, { yes: false, text: G.theyNothing, note: G.notYour }] }, model: G.model, yes: G.join, no: G.noThanks, foot: G.noTold, name: day ? G.day.nameFor : G.nameFor, ...(day ? { mustName: G.day.needsName, sees: G.day.seen(from(r.offer)) } : {}) } }; }
        if (s.step === 'stop' || (s.step === 'no' && !s.id && !now?.day)) { await end(); return { ok: true, line: G.stopped }; }
        const all = await o.shelves(); if (!all) return { ok: false, line: G.noPlace }; const called = (id: string) => all.all().find((g) => g.id === id)?.name ?? '';
        switch (s.step) {
          case 'make': { if (!s.name.trim()) return { ok: false, line: G.nameless }; return { ok: true, id: await all.make(s.name, s.from) }; }
          case 'no': { const d = s.id ? { sid: s.id } : now?.day; await end(); if (d && 'sid' in d) { const as = all.all().find((g) => g.id === d.sid)?.invited?.as ?? ''; return { ok: true, line: backs[await all.day.takeBack(d.sid)] ?? G.day.refused(as) }; } if (d) await all.day.leaveIt(d.n); return { ok: true, line: G.day.stopped }; }
          case 'takeBack': { await end(); return { ok: true, line: backs[await all.day.takeBack(s.id)] ?? G.day.tookBack }; }
          case 'back': {
            await end(); const g = all.day.comings().find((x) => String(x.n) === s.id);
            // The row was drawn a moment before they came in, or before it was over. It leads to what has become of it.
            if (!g) { const id = all.day.entered(s.id), over = id ? undefined : all.day.told(s.id); return id ? { ok: true, id, line: G.joined(called(id)) } : over ? ended(over) : { ok: false, line: G.not.none }; }
            begins({ stop: new AbortController(), day: { n: g.n } }); return { ok: true, waits: theirs(g) }; }
          case 'invite': { await end(); if (DAY_LINK) { const mine = begins({ stop: new AbortController(), day: { sid: s.id } }); try { const link = await all.day.invite(s.id, s.base, !!s.anew, ((g) => g && wantedBy(o.ctx(), g, s.turn))(all.all().find((x) => x.id === s.id))); return now === mine ? { ok: true, link } : { ok: false, line: G.stopped }; } catch (e) { if (now === mine) now = undefined; throw e; } }
            const stop = new AbortController(), mine = begins({ stop, id: s.id }); try { const { link, meeting } = await all.invite(s.id, s.base, stop.signal, ((g) => g && wantedBy(o.ctx(), g, s.turn))(all.all().find((x) => x.id === s.id))); meeting.catch(() => {}); if (now !== mine) { stop.abort(); return { ok: false, line: G.stopped }; } mine.meeting = meeting; return { ok: true, link }; } catch (e) { if (now === mine) now = undefined; throw e; } }
          case 'came': { const mine = now; if (mine?.day) {
              const { day: d, stop } = mine, by = 'n' in d ? all.day.comings().find((y) => y.n === d.n) : undefined;
              try { const r: GroupBack = 'sid' in d ? cameIn(await all.day.settles(d.sid, stop.signal), called(d.sid)) : await all.day.comes(d.n, stop.signal).then((id) => ({ ok: true, id, line: G.joined(called(id)) })); if (now !== mine) return { ok: false, line: G.stopped }; now = undefined; return r; }
              catch (e) { if (now !== mine) return { ok: false, line: G.stopped }; now = undefined; return 'sid' in d ? { ok: false, line: G.day.over } : ended({ from: by?.offer.from ?? '', why: ((m) => (m === 'used' || m === 'late' ? m : 'no'))((e as Error)?.message) }); }
            }
            if (!mine?.meeting) return { ok: false, line: G.met }; try { const m = await mine.meeting; if (now !== mine) { void Promise.resolve(m.no()).catch(() => {}); return { ok: false, line: G.stopped }; } mine.no = () => m.no(); mine.yes = async () => { await m.yes(); return undefined; }; return { ok: true, digits: digits(m.digits, '') }; } catch { if (now === mine) { now = undefined; return { ok: false, line: G.met }; } return { ok: false, line: G.stopped }; } }
          case 'join': {
            await end(); const stop = new AbortController(), mine = begins({ stop }), read = readLink(s.link); if (!read) { now = undefined; return { ok: false, line: G.not.link }; }
            if (DAY_LINK && read.offer.until) try { if (!typedName(s.from)) { now = undefined; return { ok: false, line: G.day.needsName }; } const had = new Set(all.all().map((x) => x.id)), n = await all.day.join(s.link, s.from); if (now !== mine) return { ok: false, line: G.stopped }; mine.day = { n }; const g = all.day.comings().find((x) => x.n === n); if (g) return { ok: true, waits: theirs(g) }; const id = all.all().find((x) => !x.over && !had.has(x.id))?.id; return id ? { ok: true, id, line: G.joined(called(id)) } : ended({ from: read.offer.from, why: 'no' }); } catch (e) { if (now === mine) now = undefined; throw e; }
            try { const j = await all.join(s.link, s.from, stop.signal); if (now !== mine) { j.no(); return { ok: false, line: G.stopped }; } mine.yes = () => j.yes(); mine.no = () => j.no(); return { ok: true, digits: digits(j.digits, read.offer.from) }; }
            catch (e) { if (now !== mine) return { ok: false, line: G.stopped }; now = undefined; if ((e as Error)?.name === 'NotShared') throw e; return { ok: false, line: G.met }; }
          }
          case 'letIn': {
            // The page sends back whom it showed. Another answer than that one, and nobody comes in.
            const g = called(s.id); try { const c = await all.day.agree(s.id, s.of); return c ? cameIn(c, g) : { ok: true }; } catch (e) { if (e instanceof LinkFailed) return { ok: false, line: G.day.over }; throw e; }
          }
          case 'check': { const { day: d, stop } = now ?? (s.id ? begins({ stop: new AbortController(), day: { sid: s.id } }) : {} as Partial<Going>); if (!d || !stop) return { ok: false, line: G.day.over }; try { const x = await all.day.digits('n' in d ? d.n : d.sid, stop.signal), g = 'n' in d ? undefined : all.all().find((y) => y.id === d.sid)?.invited; return { ok: true, check: { digits: x, how: 'n' in d ? ((y) => G.day.check(from(y?.offer ?? { from: '' }), y?.as ?? ''))(all.day.comings().find((y) => y.n === d.n)) : G.day.check(g?.as ?? '', all.all().find((y) => y.id === d.sid)?.people.find((y) => y.me)?.name ?? ''), same: 'n' in d ? G.day.sameThere : G.day.sameHere(g?.as ?? ''), differ: G.day.differ } }; } catch { return { ok: false, line: G.stopped }; } }
          case 'same': {
            const mine = now;
            if (!mine?.yes) return { ok: false, line: G.met }; const { yes } = mine; delete mine.yes; delete mine.no;      // a second tap lets nobody else in
            try { const id = await yes() ?? mine.id!; if (now === mine) now = undefined; return { ok: true, id, line: mine.id ? G.in(called(id)) : G.joined(called(id)) }; } catch (e) { if (now === mine) now = undefined; else return { ok: false, line: G.stopped }; return { ok: false, line: e instanceof SaidNo ? G.saidNo : G.met }; }
          }
          case 'goOn': case 'again': { const on = await all.goOn(s.id, s.step === 'goOn'); return { ok: on, line: !on ? G.still : s.step === 'goOn' ? G.wentOn : G.fits }; }
          case 'takeOut': { const g = all.all().find((x) => x.id === s.id), p = g?.people.map(newcomer(g)).find((x) => x.id === s.who || x.devices.includes(s.who)); await all.takeOut(s.id, s.who); const left = all.all().find((g) => g.id === s.id)?.people.some((x) => x.unsure); return { ok: true, line: `${G.wentOut(nameOf(p), called(s.id))}${left ? ` ${G.unsaid}` : ''}` }; }
          case 'leave': { const name = called(s.id); if (now?.id === s.id || (now?.day && 'sid' in now.day && now.day.sid === s.id)) await end(); await all.leave(s.id); return { ok: true, line: G.leftNow(name) }; }
        }
      } catch (e) { return why(e, o.mistake); }
    },
  };
}

type Tap = Extract<Command, { do: 'shared' | 'groupName' | 'personName' | 'letGo' | 'undo' }>;
/** A tap on one of these pages. */
async function groupDone(all: Shelves | undefined, cmd: Tap, mistake: (e: unknown) => void): Promise<Done> {
  try {
    if (!all) return { ok: false, line: G.not.none };
    if (cmd.do === 'undo') return all.undo(cmd.change) ? { ok: true } : { ok: false, line: L.tooOld };
    if (cmd.do === 'groupName') { all.call(cmd.group, cmd.as); return { ok: true }; }
    if (cmd.do === 'personName') { all.callOne(cmd.group, cmd.who, cmd.as); return { ok: true }; }
    if (cmd.do === 'letGo') { all.letGo(cmd.group); return { ok: true }; }
    if (cmd.how === 'forget') { all.forget(cmd.group, cmd.id); return { ok: true }; }
    if (cmd.how !== 'edit') return { ok: true, change: all.mark(cmd.group, cmd.id, cmd.how) };
    if (cmd.set?.name !== undefined && !cmd.set.name.trim()) return { ok: false, line: G.nameless };
    return { ok: true, change: all.edit(cmd.group, cmd.id, { ...(cmd.set?.name === undefined ? {} : { name: cmd.set.name.trim() }), ...(cmd.set?.text === undefined ? {} : { text: cmd.set.text }) }) };
  } catch (e) { const b = why(e, mistake); return { ok: false, ...(b.line ? { line: b.line } : {}) }; }
}

/** All of it for the engine, which holds this one thing (host.ts). `now`: the groups, once they are open. */
export type Held = ReturnType<typeof hold>;
export function hold(h: Omit<Lends, 'o'> & { o: Options; /** Is the switch on, and are the records here and in a vault? */ can(): boolean; mistake(e: unknown): void }) {
  let shelves: Gathered | undefined, opening: Promise<Gathered> | undefined;
  /** undefined: nothing can be shared here now. */
  const open = async (): Promise<Gathered | undefined> => {
    if (!h.can()) return undefined;
    opening ??= h.joined().then(() => gather({ ...h, o: { ...h.o, sql: h.o.sql!, joins: h.o.joins! } })).then((s) => { if (h.can()) { shelves = s; takeBackAsked(h.ctx(), s); h.refresh(); } else s.stop(); return s; }).catch((e: unknown) => { opening = undefined; throw e; }); return opening;
  };
  /** Worked out once for each drawing. */
  const beside = new WeakMap<Ctx, Map<Id, string>>();
  const steps = stepsOf({ shelves: open, ctx: h.ctx, mistake: h.mistake });
  return {
    open, step: steps.step,
    could: (c: Ctx, of: Id[]): Askable[] => whoCould(c, of), stands: (c: Ctx, x: Gave) => standsNow(c, x), asked: (c: Ctx, id: Id): string | undefined => { const all = beside.get(c) ?? askedFor(c); beside.set(c, all); return all.get(id); },
    /** With "Keep", and after an Undo. */
    send: (c: Ctx, along: Along[], had?: Gave[]) => sendAlong(c, shelves, along, had), back: (c: Ctx): string | undefined => shelves && takeBackAsked(c, shelves), comings: (): Coming[] => shelves?.day.comings() ?? [], overs: (): Ended[] => shelves?.day.overs() ?? [], met: (): ReturnType<GroupsHere['met']> => (shelves ? [...shelves.all().filter((g) => g.invited?.answered && !g.invited.yes).map((g) => ({ id: `invite:${g.id}:${g.invited!.until}`, name: G.day.bell(g.invited!.as ?? '', g.name), note: G.day.bellNote, go: { to: 'groupInvite' as const, id: g.id } })), ...shelves.day.overs().map((x) => ({ id: `join:${x.of}`, name: G.day.bellNot(x.shelf), note: G.day.bellNotNote, go: { to: 'join' as const, on: x.of } }))] : []), now: (): Gathered | undefined => shelves, wake(): void { shelves?.wake(); }, from: groupsFrom, news: (): Watched[] => (shelves ? shelves.watched().map((w) => ({ ...w, ...G.news(shelves!.all().find((g) => g.id === w.id)?.name ?? ''), go: JSON.stringify({ to: 'group', id: w.id }) })) : []), sharing: (at: () => Ctx, from?: SaidAt): Hands['shelves'] => shelves && sharedBy(shelves, at, from),
    run: async (cmd: Tap): Promise<Done> => groupDone(await open(), cmd, h.mistake),
    async out(): Promise<void> { await steps.end(); await shelves?.outOfAll(); shelves = undefined; opening = undefined; },
    stop(): void { void steps.end(); shelves?.stop(); },
  };
}
