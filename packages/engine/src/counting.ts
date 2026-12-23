// How this device answers for its person, after a yes: one message in seven days at most, drawn from the public list, seen a day before it goes.
// There is no diary of what was tapped. Every answer is worked out from the records in the moment it is drawn (docs/measuring/how.md).
// It knows no rule about a sentence: those are in telling.ts, and come after the first day.
import { addDays, type Day, dayNo, type Happening, isMoney, type Stamp, timeOf, livedOn } from '@vidura/core';
import { AGAIN, type Message, message, QUESTIONS, type Question, spoken as turned, STAYS, type Stay, type Used, WORDS_A_MONTH, written } from '@vidura/assistant/counting';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** The answer to "may this device answer?" is a record like any other: it reaches every device, and has an Undo. */
export const COUNTS = 'reads:counts';
/** What this device remembers beside the records. `yes`: the very yes that was said here. A yes said elsewhere, or a no from anywhere, is another stamp, and then this device is silent. */
export interface Counting {
  yes?: Stamp; asked: Partial<Record<Question, Day>>; stays: Stay[]; last?: number;
  next?: { m: Message; truth?: boolean; due: number; tries?: number };
  went: { m: Message; truth?: boolean; day: Day }[];
  words?: { month: string; n: number };
}
export const nothing = (): Counting => ({ asked: {}, stays: [], went: [] });

// ---- The answers, from the records alone

const SPAN = 28;
const mark = (c: Ctx, h: Happening): boolean => h.act === 'do' && h.state === 'done' && h.via !== 'measured' && h.via !== 'read' && !!c.s.find(h.thing);
/** Somebody marked as done what they had given Vidura on an earlier day. */
const earlier = (c: Ctx, h: Happening): boolean => { const t = c.s.find(h.thing)!; return mark(c, h) && (t.role === 'task' || t.role === 'rhythm') && !!t.made && livedOn(c.w, t.made) < h.when.day; };
const chosen = (h: Happening): boolean => h.act === 'said' && !!replyOf(h)?.chosen;
const recalled = (h: Happening): boolean => { const r = h.act === 'said' ? replyOf(h) : undefined; return r?.state === 'done' && !!(r.sums?.length || r.show?.length); };
const hour = (c: Ctx, h: Happening): boolean => !!h.when.start || !!c.s.find(h.thing)?.rule?.at;
/** In how many of the last four weeks was something of use that had been given on an earlier day? */
function weeks(c: Ctx, of: (h: Happening) => boolean): number {
  let n = 0; for (let w = 0; w < 4; w++) if (c.s.between(addDays(c.today, -7 * w - 6), addDays(c.today, -7 * w)).some(of)) n++; return n;
}
export const relies = (c: Ctx): boolean => weeks(c, (h) => earlier(c, h) || chosen(h) || recalled(h)) >= 3;
/** The first day anything was said here. */
export function began(c: Ctx): Day | undefined { let first: Day | undefined; for (const h of c.s.haps()) if (h.act === 'said' && (!first || h.when.day < first)) first = h.when.day; return first; }

/** Yes or no to every question that can be put to this device now. One that it cannot answer is left out: that is not a no. */
export function truths(c: Ctx, on: Used): Partial<Record<Question, boolean>> {
  const from = addDays(c.today, 1 - SPAN), hs = c.s.between(from, c.today), done = hs.filter((h) => h.act === 'do' && h.state === 'done'), said = hs.filter((h) => h.act === 'said' && h.by === c.w.me), made = [...c.s.things()].filter((t) => t.made && t.made.slice(0, 10) >= from);
  const touches = (h: Happening) => [h.thing, ...h.effects.map((e) => e.thing)].flatMap((id) => { const t = c.s.find(id); return t ? [t] : []; });
  // Taken back within a day of being said.
  const ids = new Set(said.map((h) => h.id)), back = new Set<string>();
  for (const x of c.s.history.values()) { const was = x.undoes ? c.s.history.get(x.undoes) : undefined; if (was?.from && ids.has(was.from) && timeOf(x.at) - timeOf(was.at) <= 86_400e6) back.add(was.from); }
  return {
    relied: relies(c), unprompted: weeks(c, (h) => (earlier(c, h) && !hour(c, h)) || chosen(h) || recalled(h)) >= 3,
    tasks: hs.some((h) => earlier(c, h) && c.s.find(h.thing)?.role === 'task'),
    ...(on === 'android' ? { hours: hs.some((h) => mark(c, h) && hour(c, h)) } : { ring: made.some((t) => !!t.rule?.at && t.via === 'said') || hs.some((h) => h.act === 'do' && h.via === 'said' && !!h.when.start && h.state === 'planned') }),
    ...(said.length >= 20 ? { undone: back.size * 10 > said.length } : {}),
    choices: said.some(chosen),
    money: new Set(done.filter((h) => h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit))).map((h) => h.when.day)).size >= 2,
    statement: made.some((t) => t.role === 'file' && t.file?.type === 'application/pdf' && t.page !== 'body'),    // a lab's report is no statement, and that there is one is told to nobody
    goals: done.some((h) => h.effects.some((e) => e.kind === 'serves' && c.s.find(e.thing)?.role === 'goal') || touches(h).some((t) => c.s.find(t.parent)?.role === 'goal' || c.s.find(t.serves)?.role === 'goal')),
    // A tablet is not counted, and neither is a task that looks like one.
    body: done.some((h) => h.effects.some((e) => { const t = c.s.find(e.thing); return !!t && (t.page === 'body' || t.line?.kind === 'body') && t.line?.unit !== 'dose'; })),
  };
}

// ---- One message in seven days

const DAY = 86_400_000, HOUR = 3_600_000;
export interface CountsFrom {
  ctx(): Ctx; clock(): number; random(n: number): Uint8Array; on(): Used;
  read(): Counting; write(k: Counting): void;
  /** Is the yes that was said on this device still the last word, and is there a way out? Asked again right before each message leaves. */
  may(): boolean;
  /** Resolves when the server has answered, whatever it said. Throws when nothing got through. */
  post(m: string): Promise<unknown>;
}
export function countsFrom(o: CountsFrom) {
  let busy = false;
  const month = () => new Date(o.clock()).toISOString().slice(0, 7), dice = (n: number) => { const [a, b, c, d] = o.random(4); return ((a << 24 | b << 16 | c << 8 | d) >>> 0) % n; };
  /** The next message, or none. What is drawn counts as asked, also when the person stops it: it is not drawn again to try for another answer. */
  const draw = (k: Counting): Counting => {
    const c = o.ctx(), first = began(c), now = o.clock(), due = now + DAY + dice(24) * HOUR; if (!first) return k;
    const joined = first.slice(0, 7) > month() ? month() : first.slice(0, 7), age = dayNo(c.today) - dayNo(first);
    if (!k.stays.includes(0)) return { ...k, stays: [0], next: { m: { stay: 0, joined, on: o.on() }, due } };
    // The newest one that is reached. An older one that was never sent would say "after 28 days" about today.
    const stay = [...STAYS].reverse().find((s) => s > 0 && age >= s);
    if (stay && !k.stays.some((s) => s >= stay)) return { ...k, stays: [...k.stays, stay], next: { m: { stay, joined, relies: relies(c), on: o.on() }, due } };
    if (age < SPAN) return k;
    const all = truths(c, o.on()), may = (Object.keys(QUESTIONS) as Question[]).filter((q) => all[q] !== undefined && dayNo(c.today) - dayNo(k.asked[q] ?? '1970-01-01') >= AGAIN[QUESTIONS[q].about]); if (!may.length) return k;
    const ask = may[dice(may.length)], truth = all[ask]!; return { ...k, asked: { ...k.asked, [ask]: c.today }, next: { m: { ask, yes: turned(ask, truth, o.random(1)[0]), on: o.on() }, truth, due } };
  };
  return {
    /** Looked at when the app comes to the front and once a minute. */
    async go(): Promise<void> {
      if (busy) return; busy = true;
      try {
        let k = o.read(); if (!o.may()) return;
        const now = o.clock(); if (k.last !== undefined && k.last > now) { k = { ...k, last: now }; o.write(k); }          // a clock that was put back must not silence it for years
        // Drawn on the sixth day after the last one at the earliest and seen for a day: never two in seven days.
        if (!k.next) { if (now >= (k.last ?? 0) + 6 * DAY) { const next = draw(k); if (next !== k) o.write(next); } return; }
        const { m, truth, due, tries = 0 } = k.next; if (now < due) return;
        const { next: _, ...rest } = k; if (!message(m, month())) { o.write(rest); return; }
        // Written down first. If the app ends now, one answer is lost, and none is counted twice.
        o.write({ ...rest, last: now, went: [{ m, ...(truth === undefined ? {} : { truth }), day: o.ctx().today }, ...rest.went].slice(0, 30) });
        try { await o.post(written(m)); } catch { if (tries < 3 && o.may()) o.write({ ...k, next: { m, ...(truth === undefined ? {} : { truth }), due: now + 6 * HOUR, tries: tries + 1 } }); }
      } finally { busy = false; }
    },
    /** The person looked at it and does not want it to go. */
    stop(): void { const { next, ...rest } = o.read(); if (next) o.write({ ...rest, last: o.clock() }); },
  };
}

/** The next line of this month, and whether it is the first. Undefined: five have gone. */
export function nextWords(k: Counting, month: string): { first: boolean; after: Counting } | undefined {
  const n = k.words?.month === month ? k.words.n : 0; return n >= WORDS_A_MONTH ? undefined : { first: n === 0, after: { ...k, words: { month, n: n + 1 } } };
}
