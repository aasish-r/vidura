// The demo: Meera's life in the real engine. The only thing made up is the model, because a demo has no account to ask one with:
// a few sentences have their reading and their wording written here, in the shape a model gives them. The engine does all the rest.
import type { Act } from '@vidura/assistant';
import { demoEngine } from '@vidura/engine/demo';
import { createEngine, type Host, type Options } from '@vidura/engine/host';
import type { Relay } from '@vidura/engine/relay';

const act = (does: Act['do'], more: Partial<Act>): Act => ({ do: does, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
/** Sentences the device cannot read by itself, and what a model makes of them. People arrive as stand-ins: the first one named is P1. */
const READ: [RegExp, Act[]][] = [
  [/see a film/i, [act('choice', { what: 'a film', who: 'P1', amount: '600', day: 'today', time: '19:30' })]],
  [/drinks/i, [act('choice', { what: 'team drinks', amount: '1200', day: 'today', time: '19:30', until: '22:30' })]],
  [/buy.*shoes/i, [act('choice', { what: 'buy shoes', amount: '5000' })]],
  [/landlord.*about/i, [act('task', { what: 'Write to the landlord about the heating' })]],
  [/good film/i, [act('words', { what: 'Good film. Tired, but glad I went.' })]],
];

const model = async (job: Parameters<Relay>[0], input: Parameters<Relay>[1]): ReturnType<Relay> => {
  const { said = '', choice = '', facts = '' } = input as Record<string, string | undefined>;
  if (job === 'understand') { const acts = READ.find(([words]) => words.test(said))?.[1]; if (acts) return { ok: true, out: { acts, unsure: 'none' } }; }
  if (job === 'sort') return { ok: true, out: { kind: 'everyday' } };
  if (job === 'weigh') {
    const review = facts.match(/^(F\d+) if they do: (?:the )?review\b.*moved to/im)?.[1], what = /film/i.test(choice) ? 'The film fits' : 'The drinks fit';
    if (review) return { ok: true, out: { quote: '', line: `${what}, {address}, if the review moves to {${review}}.` } };
  }
  if (job === 'recall' && /goa budget/i.test((input as { question: string }).question)) {
    const rows = (input as { found: string }).found.split('\n').filter((r) => !/places/.test(r)).map((r) => r.split(' ')[0]);
    return { ok: true, out: { line: 'Twice, {address}. The figure went up once.', show: rows, enough: 'yes' } };
  }
  return { ok: false, why: 'resting' };
};

const at = (moment: string) => Date.parse(`${moment}:00+05:30`), THURSDAY = '2026-12-17T16:42';

/** `?demo=new`: somebody's first minute, with nothing kept yet and nothing agreed to. The records are gone with the window, so it can be walked through again and again. */
export const newLife = (): Host => {
  const now = at('2026-12-17T18:42');
  return createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job, input) => { await new Promise((r) => setTimeout(r, 250)); return model(job, input); } });
};

/** Her laptop, on which the example is looked at, and her phone. A demo has no vault, so these are only for the eyes. */
const HERS: NonNullable<ReturnType<NonNullable<Options['place']>>> = {
  kind: 'web', vault: true, lock: 'passkey', copy: 'Last locked copy: 16:40.',
  devices: [{ id: 'laptop', name: 'Chrome on Linux', note: 'This one', thisOne: true }, { id: 'phone', name: 'Vidura on Android', note: 'Since 3 December', thisOne: false }], ways: [{ id: 'passkey', name: 'Your device’s lock', note: 'Since 3 December' }],
};
/** Her life at a moment. From Friday on she has lived Thursday's evening: she asked, she went, and she said how it was. */
export async function demoLife(moment = THURSDAY): Promise<Host> {
  let now = at(moment), wait = 250; const to = now, lived = to >= at('2026-12-18T00:00');
  if (lived) { now = at(THURSDAY); wait = 0; }
  // A model takes a moment, and the page must look right meanwhile. The evening that is lived beforehand does not wait.
  const relay: Relay = async (job, input) => { if (wait) await new Promise((r) => setTimeout(r, wait)); return model(job, input); };
  const life = demoEngine({ clock: () => now, relay, seal: async () => {}, place: () => HERS });
  if (!lived) return life;
  await life.say('Asha wants to see a film tonight. Should I say yes?', undefined, undefined, 'film');
  const { change } = await life.run({ do: 'choose', turn: 'film', key: 'yes' });
  const film = change && (await life.once('changed', { change })).rows.find((r) => r.name.startsWith('Film'));
  now = at('2026-12-17T22:31');
  if (film) await life.run({ do: 'tick', id: film.id, done: true });
  await life.say('Good film. Tired, but glad I went.', undefined, undefined, 'after');
  now = to; wait = 250; life.tick();
  return life;
}
/** `?demo=calendar`: the same Thursday, with a calendar that the phone may read (#140). */
export async function calendarLife(): Promise<Host> {
  const life = await demoLife(), day = (d: string) => at(`2026-12-${d}`), ev = (id: string, title: string, from: string, to: string) => ({ id, title, calendar: 'Meera', from: day(from), to: day(to) });
  await life.run({ do: 'connect', source: 'calendar', on: true });
  await life.take([{ id: 'calendar@1', at: at(THURSDAY), source: 'calendar', kind: 'events', body: { from: day('17T00:00'), to: day('31T00:00'), events: [
    ev('sync', 'Weekly call with the bank', '17T17:00', '17T17:45'), ev('school', 'School concert, Divya', '17T18:45', '17T19:15'), ev('hiring', 'Interview: designer', '18T11:00', '18T12:00'),
    { ...ev('neighbours', 'Meeting of the neighbours', '19T16:00', '19T17:00'), open: true as const }, ev('dentist', 'Dentist', '18T17:30', '18T18:15'), ev('lunch', 'Lunch at Kiran’s', '20T12:30', '20T15:00'), { id: 'fair', title: 'Book fair', calendar: 'Meera', day: '2026-12-19', last: '2026-12-20' },
  ] } }], async () => null);
  return life;
}
/** `?demo=step`: the same Thursday in the evening, with nothing in play for deep work, a higher aim, and three answers about streaming before: the coach offers a step, and a renewal is asked about with a sealed guess (#128). */
export async function stepLife(): Promise<Host> {
  const life = await demoLife('2026-12-17T20:40'), s = life.store, base = { by: 'me', via: 'said' as const };
  s.commit('meera', [{ id: 'step1', gone: true }, { id: 'step2', gone: true }, { ...s.find('deep')!, target: { value: 240, by: '2027-01-31', since: '2026-11-01', start: 110 } }, { ...base, id: 'netflix', role: 'rhythm', name: 'Netflix', serves: 'bills', parent: 'personal', state: 'open', rule: { freq: 'month', monthDay: 19, from: '2026-12-19' }, does: [{ thing: 'account', kind: 'moves', n: -64_900, unit: 'INR' }, { thing: 'bills', kind: 'moves', n: 64_900, unit: 'INR' }] },
    ...['2026-09-19', '2026-10-19', '2026-11-19'].map((day, i) => ({ ...base, id: `before${i}`, role: 'question' as const, name: 'Netflix renews', state: 'done' as const, closed: `${day}T10:00`, question: { kind: 'renewal · streaming · <2000', of: `was${i}`, ways: [{ label: 'Renew' }, { label: 'Let it lapse' }], answer: 'Renew' } }))]);
  life.tick(); await life.idle(); return life;
}
/** `?demo=ask`: a quiet afternoon in somebody's second week, when Vidura asks whether this device may answer. `?demo=counted`: weeks after a yes. Nothing is sent anywhere: a demo has no server. */
export async function countedLife(which: 'ask' | 'counted'): Promise<Host> {
  let now = at('2026-12-17T13:00'), n = 0; const relay: Relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [act('cannot', { what: 'share' })], unsure: 'none' } } : { ok: false, why: 'resting' });
  const life = createEngine({ rules: true, clock: () => now, random: (k) => Uint8Array.from({ length: k }, () => (n = (n * 73 + 41) % 251)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => HERS, send: async () => ({ ok: true }), ...(which === 'counted' ? { relay } : {}) });
  life.store.commit('me', [{ id: 'kiran', role: 'person', name: 'Kiran', by: 'me', via: 'said' }]); await life.say('Paid 600 for dinner'); now += 8 * 864e5;
  if (which === 'counted') { await life.run({ do: 'connect', source: 'model', on: true }); await life.run({ do: 'connect', source: 'counts', on: true }); for (let d = 0; d < 60; d++) { now += 864e5; life.tick(); await life.idle(); } }
  return life;
}
