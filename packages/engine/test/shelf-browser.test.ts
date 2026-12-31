// A group and the other devices of the one who made it, with whole engines on both sides. The tests of the shelf itself play the person's own records with one store for all their devices, so nothing travelled there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goodName } from '../../core/src/shape.ts';
import { asMeant, wellNamed } from '../src/shelf.ts';
import { type Person, Town } from './shelf-town.ts';

/** What stands on a person's own record of their first group. */
const mine = (d: Person) => ([...d.e.store.things('service')].find((x) => x.id.startsWith('shelf:')) ?? {}) as unknown as Record<string, unknown>;
const about = async (t: Town, ...ds: Person[]) => { for (let i = 0; i < 6; i++) { t.time += 60_000; for (const d of ds) { await d.e.wake(); await d.e.idle(); await (await d.e.shelves())!.round(); await d.e.idle(); } } };
const browser = (t: Town): Person => t.open(undefined, undefined, true, true);
/** In a browser the lock of what is sealed is opened first, with the key on paper as well as with Google. */
const makes = async (d: Person, paper: string) => { await d.e.keys({ step: 'finger', paper }); return (await d.e.shelves())!.make('Flat 402', 'Meera'); };
async function begins(t: Town, d: Person) { assert.ok((await d.e.keys({ step: 'invite', code: t.server.invite() })).ok); await d.e.wake(); const { paper } = await d.e.keys({ step: 'paper' }); await d.e.keys({ step: 'wrote' }); return paper!; }

for (const [what, first, next] of [['a browser and a phone', browser, (t: Town) => t.open()], ['a phone and a browser', (t: Town) => t.open(), browser], ['two browsers', browser, browser]] as const) test(`a group comes to the other devices of the one who made it: ${what}`, async () => {
  const t = new Town(), a = first(t), paper = await begins(t, a), sid = await makes(a, paper); (await a.e.shelves())!.add(sid, [{ role: 'task', name: 'Milk' }]); await about(t, a);
  const b = next(t); assert.ok((await b.e.keys({ step: 'enter', paper })).ok); await about(t, a, b);
  for (const [who, d] of [['the first', a], ['the next', b]] as const) { const all = (await d.e.shelves())!.all(); assert.deepEqual(all.map((x) => [x.name, x.items.map((i) => i.name)]), [['Flat 402', ['Milk']]], who); assert.equal(all[0].people.length, 1, `${who}: one person with two devices, and not two`); assert.equal(all[0].people[0].devices.length, 2, who); }
  assert.deepEqual(mine(b), mine(a), 'both hold the same about it'); for (const f of Object.keys(mine(a))) assert.ok(f === 'id' || goodName(f), `${f} is no name that another device takes`);
});
test('a group that a browser made with the version of 28 December comes too, once that browser has ours', async () => {
  const t = new Town(), a = browser(t), paper = await begins(t, a), sid = await makes(a, paper); await about(t, a);
  // As it lay there: the device under the name that nobody takes, and with it a key that nobody has. The change with both went out and was passed over.
  const old = mine(a), [f, v] = Object.entries(old).find(([k]) => k.startsWith('devt_'))!, was = old.door; const { [f]: _, ...rest } = old; a.e.store.commit('me', [{ ...rest, [asMeant(f)]: v } as never]); assert.ok(!goodName(asMeant(f)));
  await about(t, a); assert.notEqual(mine(a).door, was, 'the key is made anew, and goes out'); const again = mine(a).door; await about(t, a); assert.equal(mine(a).door, again, 'once');
  const b = t.open(); assert.ok((await b.e.keys({ step: 'enter', paper })).ok); await about(t, a, b); assert.deepEqual((await b.e.shelves())!.all().map((x) => x.name), ['Flat 402']); void sid;
});
test('each name of such a field passes, and is read as it was meant', () => {
  for (const what of ['as', 'is', 'nm', 'was', 'dev']) for (const id of ['who:7e9odom2m6i0jn25', `who:${'aB3_-'.repeat(9)}`, '~SxlwK2dJbrLFiuRWxg7P2Q', '~--w_t_', 'SLkNkQjyPBPAfZ1cRrVUKg']) { const f = `${what}_${id}`; assert.ok(goodName(wellNamed(f)), wellNamed(f)); assert.equal(asMeant(wellNamed(f)), f); }
  assert.ok(!wellNamed('dev_~x').startsWith('dev_'), 'a device from before would take it for one that was lost');
});
