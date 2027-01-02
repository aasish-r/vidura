// The invented week of the wedding, Monday 8 February 2027, 08:40, for wedding.jsonl. The records are those of packages/engine/test/wedding.ts, with an electricity bill that stands on the list already.
import { Store } from '../../packages/core/src/index.ts'; import { agreed, demoEngine } from '../../packages/engine/src/demo.ts'; import { week } from '../../packages/engine/test/wedding.ts';

const AT = Date.parse('2027-02-08T08:40:00+05:30'), day = (n) => `2027-02-${String(n).padStart(2, '0')}`;
/** `o`: what goes to the engine besides, such as the AI. `but`: what is not there yet, because the sentence itself brings it. */
export function weddingLife(o = {}, but = []) {
  const s = new Store('wedding', () => AT - 864e5), base = { by: 'me', via: 'said', made: '2027-02-05T09:00' };
  s.commit('me', [{ ...base, id: 'me', role: 'person', name: 'Meera' }, { ...base, id: 'electricity', role: 'task', name: 'Pay the electricity bill', tagWords: ['Home'], state: 'open', from: [{ id: 'said1', as: 'said' }] }, { by: 'me', via: 'said', id: 'said1', act: 'said', state: 'done', text: 'Pay the electricity bill', effects: [], when: { day: '2027-02-05', start: '2027-02-05T09:00', minutes: 0 } }, ...week(but)]); return demoEngine({ names: true, me: 'me', records: agreed(s, 'me'), at: AT, ...o });
}
/** What is on record in these days: what stands on each by its name, what will be paid and when (the deposits for Goa apart), the last day of the launch page, and how often the bill is there. */
export const stands = (e) => {
  const on = (d) => e.store.between(d, d).filter((h) => h.act === 'do' && h.state === 'planned');
  return { days: Object.fromEntries([8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => [day(n), on(day(n)).map((h) => h.text ?? e.store.find(h.thing ?? '')?.name ?? '')])), costs: [...e.store.haps()].flatMap((h) => (h.state === 'planned' && h.act === 'do' && h.thing !== 'deposit' ? h.effects.filter((f) => f.kind === 'moves' && f.n > 0).map((f) => `${h.when.day} ${f.n / 100}`) : [])).join(', '), ready: `launch ${e.store.find('launch')?.due?.day}`, bills: [...e.store.things()].filter((t) => /electricity/i.test(t.name ?? '') && t.state === 'open').length };
};
