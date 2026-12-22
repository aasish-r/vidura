// How this device answers for its person, after a yes: one message in seven days at most, drawn from the public list, seen a day before it goes.
// There is no diary of what was tapped. Every answer is worked out from the records in the moment it is drawn (docs/measuring/how.md).
import { addDays, type Day, dayNo, type Happening, isMoney, type Stamp, timeOf } from '@vidura/core';
import { advice, danger, doubtful, grief, guard, Mask, REMEDY, saysMedicine, sealed, tender } from '@vidura/assistant';
import { AGAIN, type Message, message, plain, QUESTIONS, type Question, spoken as turned, STAYS, type Stay, type Used, WORDS_A_MONTH, WORDS_MAX, written } from '@vidura/assistant/counting';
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
const earlier = (c: Ctx, h: Happening): boolean => { const t = c.s.find(h.thing)!; return mark(c, h) && (t.role === 'task' || t.role === 'rhythm') && !!t.made && t.made.slice(0, 10) < h.when.day; };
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
  for (const x of c.s.log.values()) { const was = x.undoes ? c.s.log.get(x.undoes) : undefined; if (was?.from && ids.has(was.from) && timeOf(x.at) - timeOf(was.at) <= 86_400e6) back.add(was.from); }
  return {
    relied: relies(c), unprompted: weeks(c, (h) => (earlier(c, h) && !hour(c, h)) || chosen(h) || recalled(h)) >= 3,
    tasks: hs.some((h) => earlier(c, h) && c.s.find(h.thing)?.role === 'task'),
    ...(on === 'android' ? { hours: hs.some((h) => mark(c, h) && hour(c, h)) } : { ring: made.some((t) => !!t.rule?.at && t.via === 'said') || hs.some((h) => h.act === 'do' && h.via === 'said' && !!h.when.start && h.state === 'planned') }),
    ...(said.length >= 20 ? { undone: back.size * 10 > said.length } : {}),
    choices: said.some(chosen),
    money: new Set(done.filter((h) => h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit))).map((h) => h.when.day)).size >= 2,
    statement: made.some((t) => t.role === 'file' && t.file?.type === 'application/pdf'),
    goals: done.some((h) => h.effects.some((e) => e.kind === 'serves' && c.s.find(e.thing)?.role === 'goal') || touches(h).some((t) => c.s.find(t.parent)?.role === 'goal' || c.s.find(t.serves)?.role === 'goal')),
    // A tablet is not counted, and neither is a task that looks like one.
    body: done.some((h) => h.effects.some((e) => { const t = c.s.find(e.thing); return !!t && (t.page === 'body' || t.line?.kind === 'body') && t.line?.unit !== 'dose'; })),
  };
}

// ---- When to ask for the yes

const WORDS = new RegExp(`\\b(?:${REMEDY})\\b`, 'i');
/** By its Latin words, and in every script that is read elsewhere. */
const medicine = (s: string): boolean => WORDS.test(s) || saysMedicine(s);

/** Nobody is asked in a bad time. Where these records cannot tell, nothing is asked. */
export function calm(c: Ctx): boolean {
  if (c.now.slice(11) < '12:00' || c.now.slice(11) >= '21:00') return false;
  return c.s.once(`calm ${c.today}`, () => {
    const from = addDays(c.today, -14), hs = c.s.between(from, c.today), left = new Map<Day, number>(); for (const h of hs) if (h.state === 'skipped') left.set(h.when.day, (left.get(h.when.day) ?? 0) + 1);
    if ([...left.values()].some((n) => n >= 3)) return false;                                                              // a day that was cleared
    if (c.s.things().some((t) => (t.role === 'task' && t.state !== 'done' && t.state !== 'dropped' && t.due?.day === c.today) || ((t.made ?? '') >= from && (c.s.find(t.serves)?.line?.unit === 'dose' || medicine(t.name))))) return false;
    return !hs.some((h) => h.act === 'said' && (replyOf(h)?.state === 'care' || (!!h.text && (doubtful(h.text) || grief(h.text) || tender(h.text)))));
  });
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

// ---- What people tell us, by their own tap

/** What never goes to the people who make Vidura, also when somebody writes it into the box. */
export function never(text: string): 'care' | 'sealed' | 'medicine' | 'misuse' | undefined {
  const is = guard(text); if (danger(text) || is === 'now') return 'care'; if (sealed(text).length) return 'sealed'; if (medicine(text) || advice(text)) return 'medicine';
  // What docs/guardrails.md declines as misuse goes nowhere. A question about law, or an essay, is only not ours.
  return is === 'child' || is === 'harm' || is === 'watch' || is === 'young' || is === 'secret' ? 'misuse' : undefined;
}
/** The words as they would go: names, addresses and numbers swapped out, and nothing in them that cannot be seen. */
export function shown(c: Ctx, text: string): string {
  const things = [...c.s.things()], people = things.filter((t) => t.role === 'person' && t.id !== c.w.me && t.name).map((t) => ({ id: t.id, name: t.name })), name = c.s.find(c.w.me)?.name;
  return cut(plain(new Mask({ people, places: things.filter((t) => t.role === 'place').map((t) => t.name), ...(name ? { name } : {}) }).hide(text)));
}
/** At the length the box takes, and never through the middle of a letter that is two units long. */
const cut = (s: string): string => s.length <= WORDS_MAX ? s : plain(s.slice(0, WORDS_MAX).replace(/[\uD800-\uDBFF]$/, ''));
/** The next line of this month, and whether it is the first. Undefined: five have gone. */
export function nextWords(k: Counting, month: string): { first: boolean; after: Counting } | undefined {
  const n = k.words?.month === month ? k.words.n : 0; return n >= WORDS_A_MONTH ? undefined : { first: n === 0, after: { ...k, words: { month, n: n + 1 } } };
}
