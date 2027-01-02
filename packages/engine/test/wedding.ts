// The week of the wedding: Monday 8 February 2027, twenty to nine. A launch page promised for Friday, two small tasks nobody waits for, a fixed call, the school pickup, a run, a call with Amma and the money for Goa.
// Every person in it is invented. What the AI gives back for a sentence is written by hand, in the form that the instructions ask for (prompts/act.ts). The real AI has not read these sentences yet.
import { IST } from '@vidura/core/demo';
import type { Out, Turn } from '../src/api.ts';
import { createOwn } from './ai.ts';
import { hands, type Told } from './hands.ts';
import { nodeSql } from './node-sql.ts';

export const SAID = "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000.";
/** Counted from the Monday: Friday is four days on. */
export const WEDDING: Told[] = [{ do: 'event', what: "Asha's wedding in Jaipur", who: 'Asha', in: 4 }, { do: 'event', kind: 'go', what: 'Jaipur', sum: '40000', in: 3, to: 5 }];
const MONDAY = 8, day = (n: number): string => `2027-02-${String(n).padStart(2, '0')}`, rs = (n: number) => n * 100;
export type Part = 'work' | 'home' | 'money' | 'own';
/** The records of her week. `but`: what is not there, so that each part can be tried without the others. */
export function week(but: Part[] = []): object[] {
  const by = 'me', base = { by, via: 'said', made: '2027-02-05T09:00' }, has = (p: Part, ...all: object[]) => (but.includes(p) ? [] : all), pay = (from: string, to: string, n: number) => [{ thing: from, kind: 'moves', n: -rs(n), unit: 'INR' }, { thing: to, kind: 'moves', n: rs(n), unit: 'INR' }];
  const task = (id: string, name: string, minutes: number, more = {}) => ({ ...base, id, role: 'task', name, tagWords: ['Work'], state: 'open', minutes, ...more }), piece = (id: string, n: number, d: number, at: string, minutes: number) => ({ by, via: 'worked', id: `plan:${id}:${n}`, act: 'do', thing: id, state: 'planned', effects: [{ thing: id, kind: 'serves', n: minutes, unit: 'min' }], when: { day: day(d), start: `${day(d)}T${at}`, minutes } });
  const fixed = (id: string, text: string, d: number, at: string, minutes: number) => ({ by, via: 'said', id, act: 'do', text, state: 'planned', give: 'fixed', effects: [], when: { day: day(d), start: `${day(d)}T${at}`, minutes } });
  return [
    { ...base, id: 'asha', role: 'person', name: 'Asha' }, { ...base, id: 'arjun', role: 'person', name: 'Arjun', text: 'husband' }, { ...base, id: 'amma', role: 'person', name: 'Amma', text: 'mother' }, { ...base, id: 'divya', role: 'person', name: 'Divya', text: 'daughter' },
    ...has('work', { ...base, id: 'hours', role: 'rhythm', name: 'Work', tagWords: ['Work'], give: 'hold', state: 'open', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: day(1), at: '09:00', minutes: 480 } },
      task('launch', 'Launch page', 720, { due: { day: day(12) } }), piece('launch', 1, 9, '09:00', 180), piece('launch', 2, 10, '09:00', 180), piece('launch', 3, 11, '12:00', 210), piece('launch', 4, 12, '09:00', 150),
      task('invoices', 'Invoices', 180), piece('invoices', 1, 9, '13:00', 180), task('pricing', 'Pricing notes', 180), piece('pricing', 1, 10, '13:00', 180),
      fixed('lunch9', 'Lunch with the team', 9, '12:00', 60), fixed('plan9', 'Planning', 9, '16:00', 60), fixed('lunch10', 'Lunch with Kiran', 10, '12:00', 60), fixed('plan10', 'Check of the numbers', 10, '16:00', 60), fixed('meet', 'Meetings', 8, '09:00', 480), fixed('call', 'Team call', 11, '11:00', 60)),
    ...has('home', { ...base, id: 'pickup', role: 'rhythm', name: 'School pickup', tagWords: ['Home'], about: 'divya', give: 'fixed', state: 'open', rule: { freq: 'week', on: [4, 5], from: day(4), until: day(26), at: '15:30', minutes: 30 } }),
    ...has('money', { ...base, id: 'goa', role: 'goal', name: 'Goa', state: 'open' }, { ...base, id: 'account', role: 'line', name: 'Salary account', line: { unit: 'INR', shape: 'level', kind: 'account', start: rs(90_000) } },
      { ...base, id: 'fund', role: 'line', name: 'Goa fund', parent: 'goa', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'fund', start: rs(100_000) }, target: { value: rs(120_000), by: '2027-05-31', since: '2026-09-01', start: rs(0) } },
      { ...base, id: 'deposit', role: 'rhythm', name: 'Goa deposit', serves: 'goa', give: 'fixed', state: 'open', rule: { freq: 'month', monthDay: 1, from: '2027-03-01' }, does: pay('account', 'fund', 20_000) }),
    ...has('own', { ...base, id: 'run', role: 'rhythm', name: 'Run', page: 'body', give: 'skip', state: 'open', rule: { freq: 'week', on: [4], from: day(4), at: '07:00', minutes: 45 } }, { ...base, id: 'sunday', role: 'rhythm', name: 'Call with Amma', about: 'amma', give: 'fixed', state: 'open', rule: { freq: 'week', on: [0], from: day(7), at: '11:00', minutes: 30 } }),
  ];
}
/** An app with this week in it, or with the records that are given. Said, seen and tapped as a person would. */
export async function wedding(records: object[] = week()) {
  let now = Date.parse(`${day(MONDAY)}T08:40:00+05:30`); const h = hands(), e = createOwn({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: h.relay }); if (!records.length) await e.run({ do: 'connect', source: 'model', on: true }); if (records.length) e.store.commit('me', records as never);
  const see = (id: string): Promise<Out<'ahead'>> => e.once('ahead', { turn: id }) as Promise<Out<'ahead'>>;
  return {
    e, h, see, go: (ms: number) => { now += ms; e.tick(); }, turn: (id: string) => e.once('turn', { id }) as Promise<Turn>,
    async say(words = SAID, acts: Told[] = WEDDING, here?: string) { h.hear(...acts); now += 1000; const t = await e.say(words, here ? { to: 'turn', id: here } : undefined); await e.idle(); return t; },
    tap: (id: string, key: string) => e.run({ do: 'choose', turn: id, key }),
    /** Everything on record but what was said: the same before and after means that nothing was written. */
    plan: () => JSON.stringify([[...e.store.haps()].filter((x) => x.act !== 'said'), [...e.store.things()].filter((t) => t.role !== 'service')]),
    /** What stands on one day, with its hour. */
    day: (n: number) => e.store.between(day(n) as never, day(n) as never).filter((x) => x.act === 'do' && x.state === 'planned').map((x) => `${x.when.start?.slice(11) ?? ''} ${x.text ?? e.store.find(x.thing)?.name}`.trim()),
  };
}
