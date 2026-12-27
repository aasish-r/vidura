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
const days = (a: Day, b: Day): number => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), EVERY = { daily: 'day', weekdays: 'week', weekly: 'week', monthly: 'month' } as const;

/** What was done, as the model would have said it. undefined: there is no such act, so the sentence stays out of the list. */
export function toldOf(d: Deed, today: Day, name: (id: string) => string | undefined): Told | undefined {
  const w = d.when, of = d.id ?? d.on?.id, on = d.repeat === 'weekdays' ? [1, 2, 3, 4, 5] : d.days?.on ?? (d.days?.monthDay ? [d.days.monthDay] : undefined), each = d.days?.every ?? d.days?.weeks ?? d.days?.months;
  const base: Told = { do: d.do as Done['do'], ...(d.what ? { what: d.what } : {}), ...(d.who ? { who: d.who.name } : {}), ...(d.money ? { sum: `${d.money.minor / 100}`, currency: d.money.currency } : {}), ...(d.measure ? { n: d.measure.n, unit: d.measure.unit } : {}), ...(w.day ? { in: days(today, w.day) } : {}), ...(w.untilDay ? { to: days(today, w.untilDay) } : {}), ...(w.at ? { time: w.at } : {}), ...(w.untilAt ? { end: w.untilAt } : {}), ...(d.repeat ? { every: EVERY[d.repeat] } : {}), ...(on ? { on } : {}), ...(each && each > 1 ? { each } : {}), ...(d.ahead ? { remind: d.ahead } : {}), ...(of && name(of) ? { of: name(of)! } : {}) };
  if (d.dose !== undefined && d.do === 'log') { const { what: _, ...x } = base; return { ...x, do: d.left ? 'med_missed' : 'med_taken', name: d.dose || d.what, ...(d.many ? { n: d.many } : {}) }; }
  if (d.dose !== undefined && d.do === 'task') { const { what: _, time, who, of: __, ...x } = base; return { ...x, do: 'med_set', name: d.dose, ...(time ? { times: [time] } : {}), ...(who ? { whose: who } : {}) }; }
  return base;
}
const key = (today: Day, said: string): string => `${today} ${said.trim()}`;
/** What is meant by itself, on any day. */
const SAME: Record<string, Told[]> = { undo: [{ do: 'undo' }], 'undo that': [{ do: 'undo' }] };
const engines: Host[] = [];
if (OUT) process.on('exit', () => { for (const e of engines) try { for (const h of e.store.haps()) { const r = h.act === 'said' && h.text ? replyOf(h) : undefined; if (!r?.deeds?.length) continue; const today = h.when.day, all = r.deeds.map((d) => toldOf(d, today, (id) => { const x = e.store.get(id); return x && 'role' in x ? x.name : x ? e.store.find(x.thing)?.name ?? x.text : undefined; })); if (all.every(Boolean)) appendFileSync(OUT, `${JSON.stringify([key(today, h.text!), all])}\n`); } } catch { /* an engine that has stopped */ } });

/** As the engine's own, and what it hears is understood. The card of a medicine is tapped "Right" when nothing is missing on it. */
export function createEngine(o: Parameters<typeof real>[0]): Host {
  if (OUT) { const e = real(o); engines.push(e); return e; }
  const ask = o.relay as Relay | undefined; let raw = '', on = false, e!: Host;
  const relay: Relay = async (job, input, ...more) => {
    if (job !== 'act') return ask ? ask(job, input, ...more) : { ok: false, why: 'offline' };
    const said = raw, now = (input as { now: string }).now.slice(4, 14) as Day, told = SAME[said.trim().toLowerCase()] ?? LIST[key(now, said)]; if (!told) return ask ? ask(job, input, ...more) : { ok: false, why: 'offline' };
    const i = input as Record<string, string | undefined>, rows = [i.medicines, i.open, i.goals].flatMap((x) => (x ?? '').split('\n')), sign = (name: string): string | undefined => rows.find((r) => new RegExp(`^[MTG]\\d+ ${name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}(?:,|$)`).test(r))?.split(' ')[0];
    const acts = told.map(({ of, in: from, to, ...a }) => { const id = of ? sign(of) : a.do === 'med_taken' || a.do === 'med_missed' ? sign(a.name ?? '') : undefined; return { ...a, ...(id ? { id } : {}), ...(from === undefined ? {} : { day: addDays(now, from) }), ...(to === undefined ? {} : { until: addDays(now, to) }) }; });
    return { ok: true, out: { acts, sure: true } } as never;
  };
  e = real({ ...o, relay } as never); const say = e.say.bind(e);
  e.say = async (text, ...more) => { raw = text; if (!on) { on = true; await e.run({ do: 'connect', source: 'model', on: true }); } const t = await say(text, ...more); return right(e, t as never) as never; };
  return e;
}
/** "Right" on the card, where there is one and nothing is missing. */
async function right<T extends { id: string; medicines?: { rows: { key: string; lacks?: unknown[] }[] } }>(e: Host, t: T): Promise<T> {
  if (!t.medicines?.rows.length || t.medicines.rows.some((r) => r.lacks?.length)) return t;
  const d = await e.run({ do: 'medicines', turn: t.id, rows: t.medicines.rows.map((r) => ({ key: r.key })) }); return d.ok ? (await e.once('turn', { id: t.id })) as unknown as T : t;
}
