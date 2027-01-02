// An engine for tests in which the AI has read each sentence already (#192). The tests about two devices, Undo, rings and lost records begin with a sentence, and what they hold comes after it.
// `said.json` holds what the AI hands over for each of these sentences, on that day. RECORD=<file> writes down what was done with each sentence, so that the list can be made anew.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { addDays, type Day } from '@vidura/core';
import type { Deed } from '../../assistant/src/acts.ts';
import type { Done } from '../../assistant/src/acting.ts';
import { createEngine as real, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { replyOf } from '../src/reply.ts';

/** An act, with the name of what it is about where the model would give its sign. */
export type Told = Omit<Done, 'id' | 'day' | 'until'> & { of?: string; /** So many days from the day on which it is said. */ in?: number; to?: number };
const at = path.join(import.meta.dirname, 'said.json'), LIST: Record<string, Told[]> = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) as Record<string, Told[]> : {}, OUT = process.env.RECORD;
/** What a test wrote for the reader of before (#192), as the one reader says the same. Its words for a day are the few that the tests use. */
type Before = { do: string; what?: string; who?: string; amount?: string; day?: string; time?: string; until?: string; repeat?: string };
const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], dayOf = (x: string | undefined, now: Day): Day | undefined => {
  if (!x) return undefined; if (/^\d{4}-/.test(x)) return x as Day; if (x === 'today') return now; if (x === 'tomorrow') return addDays(now, 1); if (x === 'yesterday') return addDays(now, -1);
  const by = /^([+-]?\d+)d$/.exec(x); if (by) return addDays(now, Number(by[1])); if (x === 'next-week') return addDays(now, 7); const at = WEEK.indexOf(x.slice(0, 3).toLowerCase()); if (at < 0) return undefined; const from = new Date(`${now}T00:00:00Z`).getUTCDay(); return addDays(now, (at - from + 7) % 7 || 7);
};
const HOURS: Record<string, string> = { morning: '09:00', noon: '12:00', afternoon: '15:00', evening: '18:00', night: '21:00' }, MOVES = /^(?:spend|receive|lend|borrow)$/;
export function asDone(acts: Before[], now: Day, unsure?: string): Record<string, unknown>[] {
  const bill = acts.find((a) => a.do === 'spend' && !a.repeat), worth = (x: string | undefined) => { const n = (x ?? '').replace(/[^\d.*/+-]/g, '').split('/'); return Number(n[0]) / Number(n[1] ?? 1); };
  return acts.map((a) => {
    const day = dayOf(a.day, now), until = dayOf(a.until, now), time = a.time && (/^\d\d:\d\d$/.test(a.time) ? a.time : HOURS[a.time]), raw = (a.amount ?? '').trim(), sum = /^[\d.,+\-*/() ]+$/.test(raw) ? raw.replace(/,/g, '') : /^(\d[\d.,]*)\s*k$/i.test(raw) ? `${Number.parseFloat(raw) * 1000}` : undefined, unit = /^([\d.,]+)\s*(\p{L}+)$/u.exec(raw);
    const beside = bill && a !== bill && (a.do === 'lend' || a.do === 'receive') && worth(a.amount) <= worth(bill.amount) ? { kind: 'share' } : {}, on = a.repeat === 'weekdays' ? { on: [1, 2, 3, 4, 5] } : {}, every = a.repeat && EVERY[a.repeat as keyof typeof EVERY];
    return { medicine: unsure === 'medicine' ? 'unsure' : 'no', do: a.do, ...(a.do === 'choice' ? { weight: 'everyday' } : {}), ...(a.what ? { what: a.what } : {}), ...(a.who ? { who: a.who } : {}), ...(sum ? { sum } : unit && !MOVES.test(a.do) ? { n: Number.parseFloat(unit[1].replace(',', '.')), unit: unit[2] } : {}), ...(day ? { day } : {}), ...(until ? { until } : {}), ...(time ? { time } : {}), ...(every ? { every, ...on } : {}), ...beside };
  });
}
const days = (a: Day, b: Day): number => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), EVERY = { daily: 'day', weekdays: 'week', weekly: 'week', monthly: 'month' } as const;

/** What was done, as the model would have said it. undefined: there is no such act, so the sentence stays out of the list. */
export function toldOf(d: Deed, today: Day, name: (id: string) => string | undefined): Told | undefined {
  const w = d.when, of = d.id ?? d.on?.id, on = d.repeat === 'weekdays' ? [1, 2, 3, 4, 5] : d.days?.on ?? (d.days?.monthDay ? [d.days.monthDay] : undefined), each = d.days?.every ?? d.days?.weeks ?? d.days?.months;
  const base: Told = { do: d.do as Done['do'], ...(d.what ? { what: d.what } : {}), ...(d.who ? { who: d.who.name } : {}), ...(d.money ? { sum: `${d.money.minor / 100}`, currency: d.money.currency } : {}), ...(d.measure ? { n: d.measure.n, unit: d.measure.unit } : {}), ...(w.day ? { in: days(today, w.day) } : {}), ...(w.untilDay ? { to: days(today, w.untilDay) } : {}), ...(w.at ? { time: w.at } : {}), ...(w.untilAt ? { end: w.untilAt } : {}), ...(d.repeat ? { every: EVERY[d.repeat] } : {}), ...(on ? { on } : {}), ...(each && each > 1 ? { each } : {}), ...(d.ahead ? { remind: d.ahead } : {}), ...(of && name(of) ? { of: name(of)! } : {}) };
  if (d.dose !== undefined && d.do === 'log') { const { what: _, ...x } = base; return { ...x, medicine: 'yes', ...(d.left ? { do: 'drop', kind: 'missed' } : { do: 'done' }), name: d.dose || d.what, ...(d.many ? { n: d.many } : {}) }; }
  if (d.dose !== undefined && d.do === 'task') { const { what: _, time, who, of: __, ...x } = base; return { ...x, do: 'task', medicine: 'yes', name: d.dose, ...(time ? { times: [time] } : {}), ...(who ? { whose: who } : {}) }; }
  return base;
}
const key = (today: Day, said: string): string => `${today} ${said.trim()}`;
/** What is meant by itself, on any day. */
const SAME: Record<string, Told[]> = { undo: [{ do: 'undo' }], 'undo that': [{ do: 'undo' }] };
const engines: Host[] = [];
if (OUT) process.on('exit', () => { for (const e of engines) try { for (const h of e.store.haps()) { const r = h.act === 'said' && h.text ? replyOf(h) : undefined; if (!r?.deeds?.length) continue; const today = h.when.day, all = r.deeds.map((d) => toldOf(d, today, (id) => { const x = e.store.get(id); return x && 'role' in x ? x.name : x ? e.store.find(x.thing)?.name ?? x.text : undefined; })); if (all.every(Boolean)) appendFileSync(OUT, `${JSON.stringify([key(today, h.text!), all])}\n`); } } catch { /* an engine that has stopped */ } });

/** As the engine's own, and what it hears is understood. `own`: what the test hands over for a sentence comes before the list. */
/** `make`: the engine of another version, which hears in the same way. */
export const createOwn = (o: Parameters<typeof real>[0], make: typeof real = real): Host => createEngine(o, true, make);
export function createEngine(o: Parameters<typeof real>[0], own = false, make: typeof real = real): Host {
  if (OUT) { const e = real(o); engines.push(e); return e; }
  const ask = o.relay as Relay | undefined; let raw = '', on = false, e!: Host;
  const relay: Relay = async (job, input, ...more) => {
    if (job !== 'act') return ask ? ask(job, input, ...more) : { ok: false, why: 'offline' };
    const i = input as Record<string, string | undefined>, said = raw || (i.said ?? ''), now = i.now!.slice(4, 14) as Day, same = SAME[said.trim().toLowerCase()];
    // What the test says for itself: as the one reader would, or as the one of before did.
    const itself = async () => { if (!ask) return undefined; const mine = await ask(job, input, ...more); if (mine.ok) return mine; const was = await ask('understand' as never, { now: i.now, currency: i.currency, people: i.people, before: i.before, said: i.said } as never, ...more) as { ok: boolean; out?: { acts?: Before[]; unsure?: string } }; return was.ok && was.out?.acts?.length ? { ok: true, out: { acts: asDone(was.out.acts, now, was.out.unsure), sure: true } } as never : mine; };
    if (own && !same) { const mine = await itself(); if (mine?.ok) return mine; }
    const told = same ?? LIST[key(now, said)]; if (!told) return await itself() ?? { ok: false, why: 'offline' };
    const rows = [i.medicines, i.open, i.goals].flatMap((x) => (x ?? '').split('\n')), sign = (name: string): string | undefined => rows.find((r) => new RegExp(`^[MTG]\\d+ ${name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}(?:,|$)`).test(r))?.split(' ')[0] ?? /* "Amma's Metformin" goes out as "P1's Metformin" */ rows.find((r) => /^[MTG]\d+ P\d+'s /.test(r) && name.toLowerCase().endsWith(r.replace(/^\S+ P\d+'s /, '').split(',')[0].toLowerCase()))?.split(' ')[0];
    const acts = told.map(({ of, in: from, to, from: later, ...a }) => { const id = of ? sign(of) : a.name && (a.do === 'done' || a.do === 'drop') ? sign(a.name) : undefined; return { ...(a.do === 'choice' ? { weight: 'everyday' } : {}), ...a, ...(id ? { id } : {}), ...(from === undefined ? {} : { day: addDays(now, from) }), ...(later === undefined ? {} : { from: addDays(now, later as unknown as number) }), ...(to === undefined ? {} : { until: addDays(now, to) }) }; });
    return { ok: true, out: { acts, sure: true } } as never;
  };
  e = make({ ...o, relay } as never); const say = e.say.bind(e), run = e.run.bind(e);
  // A button is no sentence: what goes on after a tap is read as it was sent.
  e.run = async (c) => { raw = ''; return run(c); };
  e.say = async (text, ...more) => { raw = text; if (!on) { on = true; await e.run({ do: 'connect', source: 'model', on: true }); } const t = await say(text, ...more); return make === real ? t : right(e, t as never) as never; };
  return e;
}
/** A version from before 1 January 2027 shows a medicine on a card first: "Right" on it, where nothing is missing. */
async function right<T extends { id: string; medicines?: { rows: { key: string; lacks?: unknown[] }[] } }>(e: Host, t: T): Promise<T> {
  if (!t.medicines?.rows.length || t.medicines.rows.some((r) => r.lacks?.length)) return t;
  const d = await e.run({ do: 'medicines', turn: t.id, rows: t.medicines.rows.map((r) => ({ key: r.key })) } as never); return d.ok ? (await e.once('turn', { id: t.id })) as unknown as T : t;
}
