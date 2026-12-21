// Short ways to write records by hand, for the example lives and the tests.
import type { Effect, Happening, Id, Role, Thing, When } from './schema.ts';
import { wall } from './time.ts';

export const at = (day: string, c: string, minutes?: number): When => ({ day, start: wall(day, c), ...(minutes === undefined ? {} : { minutes }) });
export const T = (id: Id, role: Role, name: string, more: Partial<Thing> = {}): Thing => ({ id, role, name, by: 'meera', via: 'said', ...more });
let n = 0;
/** The example life starts counting afresh each time it is built, so its ids are always the same. */
export const restart = () => { n = 0; };
export const H = (when: When, more: Partial<Happening>): Happening => ({ id: `h${++n}`, act: 'do', by: 'meera', via: 'said', state: 'planned', effects: [], when, ...more });
export const rs = (r: number) => r * 100;
export const pay = (from: Id, to: Id, r: number, ...more: Effect[]): Effect[] => [{ thing: from, kind: 'moves', n: -rs(r), unit: 'INR' }, { thing: to, kind: 'moves', n: rs(r), unit: 'INR' }, ...more];
/** A measurement on a line. */
export const reads = (thing: Id, n: number, unit: string): Effect => ({ thing, kind: 'reads', n, unit });
