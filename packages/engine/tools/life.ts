// A long life, made up: Meera's month, and years of ordinary days before it. For measuring, here and in a browser. Nothing in it is a real person's.
import { addDays, type Happening, type Rec, Store } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';

/** Twenty-four things a day: what a person says, pays, does and is measured by. */
const WORDS = 'rain balcony market train letter window garden office kitchen music doctor ticket lunch cousin temple harbour monsoon blanket mango bicycle'.split(' ');
export const NOW = Date.UTC(2026, 11, 17, 11, 12), TODAY = '2026-12-17';
function past(n: number): Rec[] {
  const out: Rec[] = [], word = (i: number) => WORDS[(i * 7919) % WORDS.length], base = { by: 'meera', act: 'do' as const, state: 'done' as const };
  for (let i = 0; out.length < n; i++) {
    const day = addDays('2026-08-31', -Math.floor(i / 24)), at = `${day}T${String(8 + (i % 12)).padStart(2, '0')}:15`, id = `past${i}`, text = `${word(i)} ${word(i + 3)} ${word(i * 5 + 1)}`;
    const h = (more: Partial<Happening>): Happening => ({ id, ...base, via: 'said', text, when: { day, start: at }, effects: [], ...more });
    out.push(i % 6 === 0 ? h({ act: 'said', text: `Went to the ${text} and it was a long day, ${word(i + 9)} again`, reply: { state: 'done', line: `Noted. ${text}, today.` } }) : i % 6 === 1 ? h({ via: 'read', when: { day }, effects: [{ thing: 'account', kind: 'moves', n: -(10_000 + i), unit: 'INR' }, { thing: i % 4 ? 'food' : 'travel', kind: 'moves', n: 10_000 + i, unit: 'INR' }] })
      : i % 6 === 2 ? h({ via: 'measured', when: { day }, effects: [{ thing: 'steps', kind: 'reads', n: 6_000 + (i % 3_000), unit: 'count' }] }) : i % 6 === 3 ? { id, role: 'note', name: text, text: `${text}. ${word(i + 2)} and ${word(i + 5)}.`, by: 'meera', via: 'said', made: at } : i % 6 === 4 ? { id, role: 'task', name: text, by: 'meera', via: 'said', made: at, state: 'done', closed: at } : h({ when: { day, start: at, minutes: 45 } }));
  }
  return out;
}
/** Written as a life is: a change for each thing, on its own day. Changes older than a month lose their values at the first start, as they do in any life.
 * `me`: the name the engine gives the person whose device this is. */
export function longLife(count: number, me = 'meera'): Store {
  let clock = NOW; const store = new Store('phone', () => clock); const mine = <T>(x: T): T => JSON.parse(JSON.stringify(x).replaceAll('"meera"', JSON.stringify(me))) as T, month = mine(demoEngine().store.snapshot());
  for (const r of past(count - month.recs.length).reverse()) { clock = Date.parse(`${'role' in r ? r.made! : r.when.start ?? `${r.when.day}T09:00`}:00Z`); const n = Number(r.id.slice(4)), said = n % 6 && r.via === 'said' ? `past${n - (n % 6)}` : undefined; store.commit(me, [mine(said ? { ...r, from: [{ id: said, as: 'said' as const }] } : r)], said ? { from: said } : {}); }
  clock = NOW; store.join(month); return store;                                 // last, because a clock never goes back
}
