// What happened when something went wrong: from the diary of this device (diary.ts) and the records, by code alone. No model is asked, nothing is sent, and nothing is guessed: where neither of the two says why, the answer says that, and what was ruled out.
// About a medicine it says what rang and when, and never whether to take it now.
import { addDays, deviceOf, type Happening, type Id, instant, isDose, isThing, span, type Stamp, type Thing, timeOf, type Wall, wall, wallAt } from '@vidura/core';
import { doses, leadOf, ringsAt } from '../agenda.ts';
import type { MailKept } from '../bank-mail.ts';
import { mended } from '../mail-ended.ts';
import { fits, type Here as Given, type Mark, thingOf } from '../diary.ts';
import type { Mistake } from '../fault.ts';
import { spokenAt } from '../format.ts';
import { hushed } from '../hush.ts';
import { L } from '../lines.ts';
import { replyOf, waits } from '../reply.ts';
import { byPhone } from '../ringing.ts';
import { kept } from '../saved.ts';
import { same, tabletOf } from '../tablets.ts';
import type { Ctx } from '../views/types.ts';
import type { Fix, Wrong, WrongViews } from '../views/wrong.ts';
import { R } from '../wrong-lines.ts';
import { inCalendar, nameOf } from './rows.ts';
import { becameRows, causes, onlyWords } from './said.ts';

type Out = WrongViews['wrong']['out'];
type Said = Pick<Out, 'line' | 'more' | 'fix'>;
/** How things stand on this device at this moment. `heard`: when something of each device last came here. */
interface Here { marks: Mark[]; sync: string; copy?: string; stopped: boolean; unsent: number; copied?: number; heard: { id: string; at: number }[]; mail?: { on: boolean; /** What the log on this device has of the last reading that did not go well. */ log?: string; after?: number; part?: number; ended?: number; none?: true; gave?: MailKept['gave'] } }
function standing(c: Ctx, g: Given): Here {
  const { vault, status: v, sql } = g, was = sql ? kept<MailKept>(sql, 'mail') : undefined, k = was && mended(was), copied = vault?.copied() ?? (sql && kept<number>(sql, 'copied')), last = new Map<string, number>();
  for (const [tag, at] of g.seen) { const id = vault?.account.holderOf(tag), ms = timeOf(at) / 1000; if (id && ms > (last.get(id) ?? 0)) last.set(id, ms); }
  return { marks: g.marks, sync: v?.sync ?? 'offline', ...(v?.copy ? { copy: v.copy } : {}), stopped: !!v?.stopped, unsent: vault?.unsent() ?? 0, ...(copied ? { copied } : {}), heard: [...last].map(([id, at]) => ({ id, at })), ...(g.reads ? { mail: { ...(sql ? { log: (kept<Mistake[]>(sql, 'mistakes') ?? []).findLast((x) => x.what.startsWith('Mail '))?.what ?? '' } : {}), on: c.s.find('reads:mail')?.state === 'open', ...(k?.after === undefined ? {} : { after: k.after }), ...(k?.part === undefined ? {} : { part: k.part }), ...(k?.ended ? { ended: k.ended.at } : {}), ...(k?.none ? { none: true as const } : {}), ...(k?.gave ? { gave: k.gave } : {}) } } : {}) };
}
const DAYS = 3, WEEK = 7, MOST = 8, OTHER = 'other', LONGEST = 80;
/** A browser is told the hour in steps of five minutes, and a phone rings within one or two. */
const SOON = { web: 6, phone: 2 }, OVER = 3 * 1440, STILL = 3;

/** "at 08:00", or "yesterday at 08:00": a minute as it is said now. `bare`: "08:00", for a list and between two hours. */
const said = (c: Ctx, w: Wall): string => (w.slice(0, 10) === c.now.slice(0, 10) ? `at ${c.f.clock(w)}` : `${spokenAt(c.f, w, c.now)} at ${c.f.clock(w)}`), bare = (c: Ctx, w: Wall): string => said(c, w).replace(/^at /, ''), when = (c: Ctx, min: number): string => said(c, wallAt(min, c.w.zone)), since = (c: Ctx, min: number): string => bare(c, wallAt(min, c.w.zone));
const minuteOf = (at: Stamp): number => Math.floor(timeOf(at) / 60_000_000), short = (s: string): string => (s.length > LONGEST ? `${s.slice(0, LONGEST - 1).trimEnd()}…` : s);
const called = (name: string | undefined): string => (!name || name === L.keys.aDevice ? R.another : name);
const good = (more: (string | undefined | false)[]): Pick<Said, 'more'> => { const all = more.filter((x): x is string => !!x); return all.length ? { more: all } : {}; };

// ---- a reminder ----

/** Something with an hour that is over. `h`: left out for a task that was ticked before its hour, which keeps none: there the diary knows it. */
interface Rang { key: string; t?: Thing; h?: Happening; at: Wall; dose: boolean }
function hours(c: Ctx, marks: Mark[]): Rang[] {
  // After midnight the day that is lived is still the one before, and an hour of the new day is over all the same.
  const from = addDays(c.today, 1 - DAYS), to = c.now.slice(0, 10), out: Rang[] = [], silent: Rang[] = [];
  for (const { h, about } of doses(c, from, to)) out.push({ key: h.id, t: c.s.find(h.thing), h, at: about.slice(5), dose: true });
  for (const h of c.s.between(from, to)) {
    const t = c.s.find(h.thing); if (h.act !== 'do' || h.gone || isDose(c.s, h) || t?.give === 'hold' || t?.role === 'line' || (h.via !== 'said' && !inCalendar(h)) || !nameOf(c.s, h)) continue;
    const rings = ringsAt(c, { ...h, state: 'planned' }), at = rings ?? h.when.start; if (at) (rings || t?.role === 'task' ? out : silent).push({ key: h.id, ...(t ? { t } : {}), h, at, dose: false });
  }
  for (const m of marks) if (m.is === 'given') { const t = c.s.find(m.id), at = wallAt(m.to!, c.w.zone); if (t?.role === 'task' && at.slice(0, 10) >= from && !out.some((x) => x.t?.id === t.id && x.at === at)) out.push({ key: `${t.id} ${m.to}`, t, at, dose: false }); }
  const over = (all: Rang[]) => all.filter((x) => x.at <= c.now).sort((a, b) => (a.at < b.at ? 1 : -1)), own = over(out); return [...own, ...over(silent)].slice(0, Math.max(MOST, Math.min(own.length, 2 * MOST)));     // what rings comes before a dinner, a night and the calendar, which nobody asked to ring
}
/** Every id under which its ring may stand in the diary: the thing, its turn, the sentence that asked for it, and the same tablet written down twice. */
function idsOf(c: Ctx, x: Rang): Set<string> {
  const { t, h } = x, twins = x.dose && h ? doses(c, h.when.day, h.when.day).filter((y) => y.about === `dose@${x.at}` && same(tabletOf(c, y.h), tabletOf(c, h))).flatMap((y) => [y.h.thing, ...y.h.from?.map((f) => f.id) ?? []]) : [];
  return new Set([t?.id, h?.id, ...t?.from?.map((f) => f.id) ?? [], ...h?.from?.map((f) => f.id) ?? [], ...twins].filter((i): i is string => !!i));
}
function reminder(c: Ctx, here: Here, noted: Mark[], x: Rang): Said {
  const { t, h, dose } = x, web = c.place.kind === 'web', zone = c.w.zone, at = instant(x.at, zone), due = said(c, x.at), ids = idsOf(c, x), clock = x.at.slice(11, 16), all = [...here.marks, ...noted].sort((a, b) => a.at - b.at);
  const mine = (m: Mark, is: Mark['is']) => m.is === is && !!m.id && ids.has(m.id) || m.is === is && !!m.id && (m.id.startsWith('dose@') ? m.id.startsWith(`dose@${x.at}`) && (ids.has(thingOf(m.id)) || !m.id.includes('#')) : !dose && ids.has(thingOf(m.id)) && (!/@\d{4}-/.test(m.id) || m.id === h?.id)), near = (m: Mark) => m.at >= at - SOON.web && m.at <= at + OVER;
  const [first, second] = all.filter((m) => mine(m, 'rang') && near(m)), later = all.find((m) => mine(m, 'answered') && m.why === 'later' && near(m)), quieted = all.find((m) => mine(m, 'elsewhere') && near(m)), shut = all.find((m) => mine(m, 'shut') && near(m));
  const ring = c.place.ring, may = here.marks.findLast((m) => m.is === 'may' && m.at <= at), allow: Fix | undefined = ring === 'ask' ? { label: R.allow, do: 'ring' } : web ? undefined : { label: R.settings, do: 'settings' };
  if (first) {
    if (first.at - at <= (web ? SOON.web : SOON.phone)) return { line: R.rang(due, when(c, Math.max(first.at, at))), ...good([second && R.again(when(c, second.at)), later && R.later(when(c, later.at)), quieted && R.quieted(when(c, quieted.at)), R.sound]), ...(web ? {} : { fix: { label: R.settings, do: 'settings' } }) };
    const on = all.find((m) => m.is === 'started' && m.at > at - 1 && m.at <= first.at);
    return { line: R.late(due, when(c, first.at)), more: on ? [R.wasOff(when(c, on.at))] : shut ? [R.shutThen] : [R.lateWhy, ...(web ? [R.lateWeb] : [])] };
  }
  // One device rings for a tablet, and here it is not this one.
  if (dose && h && byPhone(c, h) === 'yes') return { line: R.elsewhere, more: [R.elsewhereMore] };
  // The records say it: it was done, left out, written down or moved too late, or nobody asked for a ring.
  const wrote = (id: Id | undefined, f: string): number | undefined => { const s = id ? c.s.wrote(id, f) : undefined; return s ? minuteOf(s) : undefined; };
  const done = h?.state === 'done' ? wrote(h.id, 'state') : t?.state === 'done' ? wrote(t.id, 'state') : undefined; if (done !== undefined && done < at) return { line: (dose ? R.takenBefore : R.doneBefore)(when(c, done), due) };
  if (h?.state === 'skipped') return { line: R.leftOut(when(c, wrote(h.id, 'state') ?? at)) };
  const moved = h?.moves?.at(-1), known = moved?.at ?? t?.made ?? h?.made ?? ''; if (known >= x.at) return { line: (moved ? R.movedLate : R.madeLate)(said(c, known), bare(c, x.at)) };
  if (h && !dose && ringsAt(c, { ...h, state: 'planned' }) === undefined && t?.state !== 'done' && t?.state !== 'dropped') {
    const open: { fix?: Fix } = t?.role === 'task' ? { fix: { label: R.openIt, do: 'go', go: { to: 'task', id: t.id } } } : {};
    if (inCalendar(h)) return { line: R.calendar }; if (moved?.by === 'vidura') return { line: R.mine, ...open }; if (leadOf(c, h) === undefined && t?.role !== 'task') return { line: R.appointment };
  }
  // Nothing could be shown.
  const off = ring !== undefined && ring !== 'yes', now = good([off ? !allow && R.browserSwitch : R.onNow]), mend = off && allow ? { fix: allow } : {};
  if (shut) return { line: R.shut(due), ...now, ...mend };
  if (web && !c.joined) return { line: R.pageAlone, fix: { label: R.signIn, do: 'go', go: { to: 'devices' } } }; if (web && ring === undefined) return { line: R.cannot };
  if (off) return may && may.why !== 'yes' ? { line: R.off(due), ...good([!allow && R.browserSwitch]), ...mend } : { line: R.offNow, ...good([R.offSince, !allow && R.browserSwitch]), ...mend };
  if (may && may.why !== 'yes') return { line: R.wasShut(due) };
  if (web && !c.place.rings) return { line: R.notReached, fix: { label: R.allow, do: 'ring' } };
  // Did this device have it in time?
  const given = here.marks.find((m) => m.is === 'given' && ids.has(m.id!) && m.clock === clock && m.from! <= at + 1 && m.to! >= at - 1); if (given && given.at < at) return { line: R.unknown, more: [R.ruled(since(c, given.at), web), R.unchanged, ...(web ? [R.lateWeb] : [])] };
  const stamp = c.s.wrote(h?.id ?? t!.id, h?.moves?.length ? 'when' : 'by') ?? (t && c.s.wrote(t.id, 'by')), from = stamp && deviceOf(stamp) !== c.s.device ? minuteOf(stamp) : undefined;
  if (from !== undefined && stamp) { const heard = here.marks.filter((m) => m.is === 'sync' && m.why === 'synced' && (m.to ?? m.at) >= from).map((m) => Math.max(m.at, from))[0]; if (heard !== undefined && heard > at) return { line: R.heardLate(called(c.wrote?.(stamp).where), when(c, from), when(c, heard)) }; }
  const left = here.marks.findLast((m) => m.is === 'left' && m.at <= at); if (web && left) return { line: R.notLeft(when(c, Math.min(left.to ?? left.at, at))) };
  const begins = here.marks[0]?.at; if (begins === undefined || begins > at) return { line: R.noNotes, ...good([begins !== undefined && R.notesFrom(when(c, begins)), R.unchanged]) };
  return { line: R.notGiven, more: [R.unchanged] };
}

// ---- another device ----

function device(c: Ctx, here: Here): Said {
  if (!c.joined) return { line: R.alone, fix: { label: R.signIn, do: 'go', go: { to: 'devices' } } };
  const all = here.marks.filter((m) => m.is === 'sync'), others = (c.place.devices ?? []).filter((d) => !d.thisOne && !d.closed), last = here.copied === undefined ? undefined : when(c, Math.floor(here.copied / 60_000));
  const names = others.map((d) => { const at = here.heard.find((x) => x.id === d.id)?.at; return at === undefined ? R.notHeard(called(d.name)) : R.last(called(d.name), when(c, Math.floor(at / 60_000))); });
  if (here.stopped) { const from = all.findLast((m, i) => m.why === 'stopped' && all[i - 1]?.why !== 'stopped'); return { line: R.halted(from ? since(c, from.at) : ''), ...good([here.copy]), fix: { label: R.look, do: 'go', go: { to: 'devices' } } }; }
  const why = R.why[here.sync] ?? R.why.other, again: Fix = { label: R.tryNow, do: 'again' };
  if (here.unsent) return { line: R.unsent(here.unsent, last ?? ''), more: [why], fix: again };
  if (here.sync !== 'synced') return { line: last ? R.behind(last) : R.never, more: [why, ...names], fix: again };
  const gap = all.findLast((m) => m.why === 'offline' && (m.to ?? m.at) >= c.w.now - 1440), end = gap && all.find((m) => m.why === 'synced' && m.at >= gap.at)?.at;
  return { line: R.inStep(last ?? when(c, c.w.now)), ...good([gap && end !== undefined && R.gap(since(c, gap.at), since(c, end)), ...names, others.length > 0 && R.there]) };
}

// ---- mail ----

/** Google's own number for its no, from the log (`mailLog`), so that it can be read out. Only from the line of this very kind of stop: an older one says nothing about it. */
const answered = (log: string | undefined, why: string): string => {
  const [, of, ...rest] = (log ?? '').split(' '), all = of === why ? rest.flatMap((x) => { const m = /^(\d{1,3})(?:\.([A-Za-z_]{1,40}))?:(\d+)$/.exec(x); return m ? [{ status: m[1], ...(m[2] ? { word: m[2] } : {}), n: Number(m[3]) }] : []; }) : []; return all.length ? R.google(all) : '';
};
/** Which step gave up, for each bank, so that it can be read out to the people who mend it. Numbers, and no word of a mail. */
function mail(c: Ctx, here: Here): Said { const x = stopped(c, here), gave = here.mail?.on ? here.mail.gave : undefined; return gave ? { ...x, more: [...x.more ?? [], R.gaveUp(Object.entries(gave))] } : x; }
function stopped(c: Ctx, here: Here): Said {
  const { mail: k } = here, on: Fix = { label: R.readOn, do: 'mail' }, m = here.marks.findLast((x) => x.is === 'mail' && x.why !== 'ended');     // an end is known by `ended` alone, as long as it lasts
  if (!k?.on) return { line: R.noMail, fix: { label: R.openReads, do: 'go', go: { to: 'reads' } } };
  if (k.none) return { line: R.mailNone, more: [R.mailNoneMore], fix: { label: R.openReads, do: 'go', go: { to: 'reads' } } };
  if (k.ended !== undefined) return { line: R.ended(since(c, Math.floor(k.ended / 60_000))), more: [R.endedMore], fix: { label: R.openReads, do: 'go', go: { to: 'reads' } } };
  if (!m) return k.part !== undefined ? { line: R.notToEnd(when(c, Math.floor(k.part / 60_000))), more: [R.kept], fix: on } : k.after !== undefined ? { line: R.lastRead(when(c, Math.floor(k.after / 60) + 1440)), fix: on } : { line: R.noReading, fix: on };
  const to = m.to ?? m.at, far = m.n === undefined ? '' : R.far(m.n, m.of);
  if (m.why === 'all') return { line: R.all(when(c, to)), ...good([far]), fix: on };
  if (m.why === 'begun' || m.why === 'more') return c.w.now - to < STILL ? { line: R.still(when(c, m.at)), ...good([far]) } : { line: R.broke(when(c, m.at), when(c, to)), ...good([far, R.brokeWhy, R.kept]), fix: on };
  return { line: `${R.stopped(when(c, to))} ${R.mailWhy[m.why!] ?? R.mailWhy.later}`, ...good([answered(k.log, m.why!), far, R.kept]), fix: on };
}

// ---- something they said ----

const sentences = (c: Ctx): Happening[] => c.s.between(addDays(c.today, 1 - WEEK), c.today).filter((h) => h.act === 'said' && h.by === c.w.me && !!h.text && !hushed(h)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? 1 : -1));
function told(c: Ctx, h: Happening): Said {
  const r = replyOf(h), at = said(c, h.when.start ?? wall(h.when.day, '00:00')), answer: Fix = { label: R.openAnswer, do: 'go', go: { to: 'turn', id: h.id } };
  if (waits(h)) { const m = c.model ?? 'alone', why = m === 'yes' ? 'late' : m; return { line: R.waits(at), more: [R.waitsWhy[why]], fix: why === 'late' ? { label: R.readNow, do: 'again' } : answer }; }
  if (r?.state === 'asking' || r?.state === 'choosing' || r?.state === 'stopped') return { line: R.asks, fix: answer };
  if (r?.change && c.s.undone(r.change)) { let last: Stamp | undefined; for (const [, x] of c.s.history) if (x.undoes === r.change) last = x.at; return { line: R.back(last ? when(c, minuteOf(last)) : ''), fix: answer }; }
  const rows = becameRows(c, h.id), [row] = rows;
  if (!row) { const { made, changed } = causes(c, h.id); return r?.deeds?.length && !onlyWords(c, h) && !made.length && changed.length ? { line: R.gone } : onlyWords(c, h) ? { line: R.words, fix: { label: R.openWords, do: 'go', go: { to: 'said', id: h.id } } } : { line: R.answered, fix: answer }; }
  const rec = c.s.get(row.id), plan = rec && (isThing(rec) ? c.s.touching(rec.id).filter((x) => x.act === 'do' && x.thing === rec.id && x.state !== 'skipped').sort((a, b) => (a.when.day < b.when.day ? -1 : 1)).find((x) => x.state === 'planned' && x.when.day >= c.today) : rec), move = plan?.moves?.at(-1), place = [row.note, row.right].filter(Boolean).join(', ');
  const from = move && (move.from.start ? bare(c, move.from.start) : spokenAt(c.f, wall(move.from.day, '00:00'), c.now)), shut = rec && isThing(rec) ? rec.state === 'done' && rec.closed ? R.isDone(said(c, rec.closed)) : rec.state === 'dropped' ? R.isDropped : '' : '';
  return { line: [R.became(short(row.name), shut ? '' : place), shut].filter(Boolean).join(' '), ...good([move && R.moved(from!, said(c, move.at), move.by === 'vidura' ? R.byMe : R.byHand), rows.length > 1 && R.more(rows.length - 1)]), fix: row.go ? { label: R.openIt, do: 'go', go: row.go } : answer };
}

const KINDS = Object.keys(R.kinds) as Wrong[];
export const wrongViews = { wrong(c: Ctx, x: WrongViews['wrong']['in']): Out {
  const here = standing(c, c.here ?? { marks: [], seen: new Map() });
  // Of mail only where it is read, or was: nobody is asked about something they have not.
  if (!x.what) return { ask: R.ask, note: R.note, kinds: KINDS.filter((k) => k !== 'mail' || here.mail?.on || here.marks.some((m) => m.is === 'mail')).map((key) => ({ key, label: R.kinds[key] })) };
  if (x.what === 'device') return device(c, here); if (x.what === 'mail') return mail(c, here); const last = here.copied === undefined ? undefined : when(c, Math.floor(here.copied / 60_000));
  if (x.what === 'reminder') {
    const all = hours(c, here.marks), one = all.find((y) => y.key === x.of || (x.of !== undefined && y.t?.id === x.of)); if (one) return reminder(c, here, fits(x.marks, (id) => !!c.s.get(id)), one);
    return !all.length || x.of === OTHER ? { line: R.noRing, more: [R.noRingMore, ...(last && c.joined ? [R.otherSync(last)] : [])] } : { ask: R.which, which: [...all.map((y) => ({ key: y.key, label: short(y.h ? nameOf(c.s, y.h) : y.t!.name), note: bare(c, y.at) })), { key: OTHER, label: R.other }] };
  }
  const all = sentences(c), one = x.of === undefined ? undefined : all.find((h) => h.id === x.of || causes(c, h.id).made.some((r) => r.id === x.of)); if (one) return told(c, one);
  return !all.length || x.of === OTHER ? { line: all.length ? R.other7 : R.noWords, ...good([last && c.joined && R.otherSync(last)]) } : { ask: R.which, which: [...all.slice(0, MOST).map((h) => ({ key: h.id, label: short(h.text!), note: bare(c, h.when.start ?? wall(h.when.day, '00:00')) })), { key: OTHER, label: R.other }] };
} };
