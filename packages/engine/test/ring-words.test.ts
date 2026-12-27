// Every kind of ring that the agenda can hand over, and what each says to a locked phone: fixed lines and hours, and no word of the person's own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import type { Done } from '../../assistant/src/acting.ts';
import { demoEngine } from '../src/demo.ts';
import type { Entry } from '../src/phone.ts';
import type { Relay } from '../src/relay.ts';
import { agenda } from './medicines.ts';

type Act = Partial<Done>; const ist = (day: string, at: string) => Date.parse(`${day}T${at}:00+05:30`);
const base = { by: 'meera', via: 'said' as const, made: '2026-12-01T10:00' };
const FIXED = /^(?:(?:Tablet|Medicine|Another tablet|Another medicine|A tablet for somebody else|A medicine for somebody else), \d\d:\d\d|A reminder, \d\d:\d\d|One thing needs an answer|One thing has its last day today|Open Vidura once, so that I can go on reminding you\.|You asked me to remind you\b[^"]*[.?])$/;
const kindOf = (x: Entry, tasks: Set<string>, questions: Set<string>): string => { const a = x.about ?? '', of = x.after ? 'answer: ' : '';
  return a.startsWith('dose@') ? `${of}tablet` : a.startsWith('then@') ? `${of}errand` : a.startsWith('hour@') ? /:\d$/.test(a) ? 'open hour behind' : 'open hour' : x.id.startsWith('open/') ? `${of}end of the list` : questions.has(a) ? 'question' : x.body === 'Today is the last day.' && tasks.has(a) ? 'last day' : /^\d\d:\d\d$/.test(x.body ?? '') ? 'reminder' : `unknown: ${x.id}`; };

test('whatever kind of ring it is, a locked phone gets a fixed line and an hour, and no word that the person wrote', async () => {
  let next: Act[] | undefined; const relay: Relay = async (job) => job === 'act' && next ? { ok: true, out: { acts: next, sure: true, ...(next.length ? {} : { sure: false, ask: 'When shall I remind you to call Asha?', options: ['At 5', 'At 6'] }) } } as never : { ok: false, why: 'late' };
  const live = (own: boolean) => { const e = demoEngine({ relay, clock: () => ist('2026-12-17', '08:00'), place: () => ({ kind: 'phone' as const }), random: (k) => crypto.getRandomValues(new Uint8Array(k)) }); if (!own) e.change(() => e.store.commit('meera', [...e.store.things('rhythm')].filter((x) => isDose(e.store, x)).map((x) => ({ ...x, state: 'dropped' as const })))); return e; };
  const put: Rec[] = [{ id: 'loan', role: 'task', name: 'Call Asha about the clinic loan', ...base, state: 'open', parent: 'personal' }, { id: 'plan:loan', act: 'do', by: 'meera', via: 'said', thing: 'loan', state: 'planned', effects: [], when: { day: '2026-12-18', start: '2026-12-18T16:00', minutes: 30 } },
    { id: 'fees', role: 'task', name: 'Pay Kiran 2,400 rupees', ...base, state: 'open', parent: 'personal', due: { day: '2026-12-17' } }], seen = new Set<string>(), all: Entry[] = [];
  const look = async (own: boolean, words?: string, ...acts: Act[]) => { const e = live(own); if (!e.store.find('personal')) put.unshift({ id: 'personal', role: 'side', name: 'Personal', ...base }); e.change(() => e.store.commit('meera', put)); if (words) { next = acts; await e.run({ do: 'connect', source: 'model', on: true }); await e.say(words); }
    const tasks = new Set([...e.store.things('task')].map((t) => t.id)), questions = new Set([...e.store.things('question')].map((t) => t.id)); for (const x of (await agenda(e)).entries) { seen.add(kindOf(x, tasks, questions)); all.push(x); } };
  await look(true); await look(false, 'Methotrexate at 6', { do: 'med_set', name: 'Methotrexate', times: ['18:00'] });
  await look(false, 'Thyroid tablet at 6 and Sertraline at 9, and Amma\'s', { do: 'med_set', name: 'Thyroid tablet', times: ['18:00'] }, { do: 'med_set', name: 'Sertraline', times: ['21:00'] }, { do: 'med_set', name: 'Insulin', whose: 'Amma' }); await look(false, 'Remind me to call Asha');
  // Two people's tablets at one minute, and two of one person: whose and which stands on the open phone only.
  { const e = live(false), dose = (id: string, name: string, more: object): Rec[] => [{ id, role: 'line', name, ...base, page: 'body', line: { unit: 'dose', shape: 'sum', kind: 'body' }, ...more }, { id: `${id}day`, role: 'rhythm', name, ...base, serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-01', at: '20:00' }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }], ...more }] as Rec[];
    e.change(() => e.store.commit('meera', [{ id: 'mother', role: 'person', name: 'Amma', ...base } as Rec, ...dose('a', 'Methotrexate', {}), ...dose('b', 'Thyroid tablet', {}), ...dose('c', 'Sertraline', { about: 'mother' })])); const at8 = (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@')); assert.ok(at8.some((x) => x.body === 'Amma') && at8.some((x) => x.body === 'Methotrexate')); all.push(...at8); }
  for (const k of ['tablet', 'reminder', 'last day', 'question', 'open hour', 'end of the list']) assert.ok(seen.has(k), `no ring of this kind was made: ${k}. There are ${[...seen].join(', ')}`);
  assert.deepEqual([...seen].filter((k) => k.startsWith('unknown')), []);
  for (const x of all) { assert.match(x.locked, FIXED); for (const b of x.buttons) if (b.whileLocked) assert.ok(!/amma|asha|kiran|thyroid|sertraline|methotrexate|clinic|loan/i.test(b.label), b.label); }
});
