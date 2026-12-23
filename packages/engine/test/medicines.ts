// For the tests of medicines: one as it stands in the records, and what a phone would ring.
import type { Rec, Thing } from '@vidura/core';
import type { Host } from '../src/host.ts';
import type { Agenda, Entry } from '../src/phone.ts';

export const agenda = async (e: Host): Promise<Agenda> => { let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await Promise.resolve(); stop(); return a!; };
export const rings = async (e: Host): Promise<Entry[]> => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && !x.after);   // `after`: silent until a button of a question was pressed
export const medicine = (name: string, at: string, more: Partial<Thing> = {}, id = name.toLowerCase().replace(/\W/g, '')): Rec[] => [
  { id, role: 'line', name, by: 'meera', via: 'said', made: '2026-12-01T10:00', page: 'body', line: { unit: 'dose', shape: 'sum', kind: 'body' } },
  { id: `${id}day`, role: 'rhythm', name, by: 'meera', via: 'said', made: '2026-12-01T10:00', serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-01', at }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }], ...more }];
