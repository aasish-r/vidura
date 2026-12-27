// A medicine whose owner stands only in its name, as records before 23 December had it, keeps its owner (#192). Invented people.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { onRecord } from '../src/medicine-card.ts';
import { owners } from '../src/owner.ts';

const made = '2026-12-20T09:00', person = (id: string, name: string) => ({ id, role: 'person', name, by: 'vidura', via: 'said', made });
const pill = (id: string, name: string, more: object = {}) => [{ id, role: 'line', name, page: 'body', by: 'meera', via: 'said', made, state: 'open', line: { unit: 'dose', shape: 'sum', kind: 'body' }, ...more },
  { id: `${id}r`, role: 'rhythm', name, by: 'meera', via: 'said', made, state: 'open', serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-20', at: '20:00' }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }], ...more }];
let later = 0; const life = (...recs: object[]) => { later = 0; const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-28T10:00:00+05:30') + later, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' }); e.change(() => e.store.commit('meera', recs as never)); return e; };
const link = (e: ReturnType<typeof life>) => { const set = owners(e.ctx()); if (set.length) e.change(() => e.store.commit('vidura', set)); };
const who = (e: ReturnType<typeof life>) => Object.fromEntries(onRecord(e.ctx()).map((x) => [x.called, `${x.is.whoName}|${x.is.name}|${x.is.times}`]));

test('the person of that name stands on the medicine and on its hours, and it rings as before', () => {
  const e = life(person('amma', 'Amma'), person('arjun', 'Arjun Rao'), ...pill('a', "Amma's Telma"), ...pill('b', 'Arjun’s Pan 40'), ...pill('c', 'Telma')); assert.equal(who(e)["Amma's Telma"].split('|')[0], '');
  link(e); assert.deepEqual(who(e), { "Amma's Telma": 'Amma|Telma|20:00', 'Arjun’s Pan 40': 'Arjun Rao|Pan 40|20:00', Telma: '|Telma|20:00' });
  for (const id of ['a', 'ar']) assert.equal(e.store.find(id)?.about, 'amma'); assert.equal(e.store.find('c')?.about, undefined);
  const face = e.store.face(), n = e.store.log.size; link(e); assert.equal(e.store.face(), face); assert.equal(e.store.log.size, n, 'a second time writes nothing'); e.stop();
});
test('nobody is made up, two of one name are not guessed between, and what is on record already stands', () => {
  const e = life(person('amma', 'Amma'), person('k1', 'Kiran Rao'), person('k2', 'Kiran Das'), ...pill('a', "Women's multivitamin"), ...pill('b', "Kiran's Telma"), ...pill('c', "Amma's Ecosprin", { about: 'k1' }), ...pill('d', 'Vitamin D').map((r, i) => (i ? r : { ...r, about: 'meera' }))), before = e.store.face(), people = [...e.store.things('person')].length;
  link(e); assert.equal(e.store.face(), before); assert.equal([...e.store.things('person')].length, people); e.stop();
});
test('it happens by itself, with the tidying of the day', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const e = life(person('amma', 'Amma'), ...pill('a', "Amma's Telma")); later = 86_400_000; e.tick();
  for (let i = 0; i < 180; i++) { t.mock.timers.tick(500); await new Promise((r) => { setImmediate(r); }); } assert.equal(e.store.find('a')?.about, 'amma'); assert.equal(e.store.find('ar')?.about, 'amma'); e.stop();
});
