// A person who has just begun: nothing on record but what they say in the test.
import { IST } from '@vidura/core/demo';
import type { Out } from '../src/api.ts';
import type { Agenda } from '../src/phone.ts';
import { createEngine, createOwn } from './ai.ts';
import type { hands, Told } from './hands.ts';
import { nodeSql } from './node-sql.ts';

const BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
export const DAY = 864e5;
/** Monday 28 December 2026, nine in the morning, an empty life. `model` false: the phone reads alone. Hands: what the AI gives back is said with each sentence. */
export async function begun(by: boolean | ReturnType<typeof hands> = true) {
  const own = typeof by === 'object' ? by : undefined, model = !!by;
  let now = Date.parse('2026-12-28T09:00:00+05:30'), acts: object[] = [], asked = 0; const e = (own ? createOwn : createEngine)({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'phone' }) as never, ...(own ? { relay: own.relay } : model ? { relay: (async (job: string) => { asked++; return job === 'understand' && acts.length ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' }; }) as never } : {}) }); if (model) await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' });
  const agenda = () => new Promise<Agenda>((y) => { const stop = e.agenda((a) => queueMicrotask(() => { stop(); y(a); })); });
  return { e, asked: () => asked, go: (ms: number) => { now += ms; e.tick(); }, async say(words: string, a: object[] = [], here?: string) { acts = a; own?.hear(...a as Told[]); now += 60_000; const t = await e.say(words, here ? { to: 'turn', id: here } : undefined); await e.idle(); return t; }, see: (id: string): Promise<Out<'ahead'>> => e.once('ahead', { turn: id }) as Promise<Out<'ahead'>>, tap: (id: string, key: string) => e.run({ do: 'choose', turn: id, key }),
    tasks: () => e.store.things('task').filter((t) => t.state !== 'dropped').map((t) => [t.name, t.minutes, t.due?.day]), bell: async () => (await e.once('bell', {})).tasks.map((r) => `${r.name}, ${r.note ?? ''}, ${r.right ?? ''}`), rings: async () => (await agenda()).entries.map((x) => `${new Date(x.at + 19_800_000).toISOString().slice(0, 16)} ${x.title}`), hours: () => e.store.things('rhythm').filter((t) => t.give === 'hold' && t.state !== 'dropped').map((t) => [t.rule!.on!.join(''), t.rule!.at, t.rule!.minutes]) };
}
