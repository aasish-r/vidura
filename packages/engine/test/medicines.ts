// For the tests of medicines: one as it stands in the records, and what a phone would ring.
import type { Rec, Thing } from '@vidura/core';
import type { Host } from '../src/host.ts';
import type { Agenda, Entry } from '../src/phone.ts';

export const agenda = async (e: Host): Promise<Agenda> => { let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await Promise.resolve(); stop(); return a!; };
export const rings = async (e: Host): Promise<Entry[]> => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && !x.after);   // `after`: silent until a button of a question was pressed
/** The minute that a ring of a tablet is for. Each tablet has a ring of its own, so more than one may be for the same. */
export const minuteOf = (x: Entry): string => x.about!.split('#')[0];
export const medicine = (name: string, at: string, more: Partial<Thing> = {}, id = name.toLowerCase().replace(/\W/g, '')): Rec[] => [
  { id, role: 'line', name, by: 'meera', via: 'said', made: '2026-12-01T10:00', page: 'body', line: { unit: 'dose', shape: 'sum', kind: 'body' } },
  { id: `${id}day`, role: 'rhythm', name, by: 'meera', via: 'said', made: '2026-12-01T10:00', serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-01', at }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }], ...more }];
/** What is not simply every day is said back in full and asked (issue 73). The yes, where it is asked for: what it gives has the line and the change. That nothing is filed or rings before it stands in how-often.test.ts. */
export const yes = async <T extends { id: string; question?: { options: { key: string }[] } }>(e: Host, t: T): Promise<T> => {
  if (!t.question?.options.some((o) => o.key === 'right')) return t; const r = await e.run({ do: 'choose', turn: t.id, key: 'right' }) as unknown as T; return { ...t, question: undefined, ...r, id: t.id };
};
