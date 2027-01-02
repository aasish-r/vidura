// Whole engines that open a group which the version online made (docs/decisions/238): the same files, the same keys, the next app.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { createEngine } from '../src/host.ts';
import { groupViews } from '../src/groups.ts';
import { BASE, itemOf, type Person, puts, Town } from './shelf-town.ts';

// The engine once more beside ours, with groups as they are online.
const SRC = new URL('../src/', import.meta.url).href;
registerHooks({ resolve(name, from, next) { const r = next(name, from); if (!from.parentURL?.endsWith('?online') || !r.url.startsWith(SRC)) return r; return { ...r, url: `${r.url.endsWith('/shelf.ts') ? new URL('./shelf-online.ts', import.meta.url).href : r.url}?online`, shortCircuit: true }; } });
const { createEngine: online } = await import(`${SRC}host.ts?online`) as { createEngine: typeof createEngine };

test('a group that the version online made opens with the next one, and each stays who they are', async () => {
  const t = new Town(); t.engine = online; const meera = await t.person(), arjun = await t.person(), hers = (await meera.e.shelves())!, sid = await hers.make('The family', 'Meera');
  const { link, meeting } = await hers.invite(sid, BASE), [a, b] = await Promise.all([meeting, (await arjun.e.shelves())!.join(link, 'Arjun')]); await Promise.all([a.yes(), b.yes()]); await t.round(meera, arjun); await puts(arjun, sid, 'Milk', 'task'); await t.round(meera, arjun); await arjun.e.run({ do: 'shared', group: sid, id: await itemOf(arjun, sid, 'Milk'), how: 'take' }); await t.round(meera, arjun);
  const group = async (d: Person) => (await d.e.shelves())!.all()[0], ids = async (d: Person) => (await group(d)).people.map((p) => p.id).sort(); for (const id of await ids(meera)) assert.match(id, /^who:[0-9a-v]{16}$/, 'made by the version online');
  t.engine = new Town().engine; const next: Person[] = []; for (const d of [meera, arjun]) { d.e.stop(); const n = t.open(d.sql, d.seeds); next.push(n); await n.e.wake(); } await t.round(...next);
  assert.deepEqual(await ids(next[0]), await ids(next[1])); for (const id of await ids(next[0])) assert.match(id, /^who:[\w-]{43}$/, 'each has a key now');
  for (const d of next) { const g = await group(d); assert.deepEqual(g.people.map((p) => p.name).sort(), ['Arjun', 'Meera']); assert.ok(g.people.every((p) => !p.unsure)); assert.equal(g.items[0].holder?.name, 'Arjun'); assert.equal(g.items[0].by?.name, 'Arjun'); }
});
test('a device that nobody has spoken for has a line of its own in the list, with what it says', () => {
  const g = { id: 'g', name: 'Flat 402', items: [], waiting: 0, people: [{ id: 'a', name: 'Meera', me: true, devices: ['1'] }, { id: 'dev:2', name: '', me: false, devices: ['2'], unsure: true, says: 'Arjun' }, { id: 'dev:3', name: '', me: false, devices: ['3'], unsure: true }] }, v = groupViews.groups({ groups: { all: () => [g], coming: () => false, from: () => [], comings: () => [], overs: () => [], met: () => [] } } as never, {} as never) as { rows: { who: string; people: { name: string }[] }[] };
  assert.equal(v.rows[0].who, 'a device that says it is Arjun’s, Somebody'); assert.deepEqual(v.rows[0].people.map((p) => p.name), ['Meera', 'a device that says it is Arjun’s', 'Somebody']);
});
