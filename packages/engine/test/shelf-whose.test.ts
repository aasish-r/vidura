// Whose device is whose in a group (docs/decisions/238), with real keys, the server in memory, and devices of the version online beside ours.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Rec, Store } from '@vidura/core';
import { shelvesOf } from '../src/shelf.ts';
import { UNTIL } from '../src/shelf-whose.ts';
import { DAY, type Dev, family, type Town } from './shelf-homes.ts';
import { shelvesOf as online } from './shelf-online.ts';
import { personOf, saysTheirs, unb64 } from '@vidura/crypto';
import { load } from '../src/saved.ts';
import { apart } from '../src/shelf-sql.ts';

const was = online as unknown as typeof shelvesOf;
const mineOf = (d: Dev, sid: string) => d.records.find(`shelf:${sid}`) as unknown as { who: string; door: string };
const person = (d: Dev, name: string) => d.shelf().people.find((p) => p.name === name)!, names = (d: Dev) => d.shelf().people.map((p) => p.name).filter(Boolean).sort();
const count = (d: Dev) => d.shelf().people.reduce((n, p) => n + p.devices.length, 0);
/** One more device, with the app of the version online and records of its own. */
async function another(t: Town, by: Dev, sid: string, who: string, app = was): Promise<Dev> {
  const { door } = mineOf(by, sid), records = new Store('other0', () => t.time); records.commit('me', [{ id: `shelf:${sid}`, role: 'service', name: 'x', by: 'me', via: 'said', door, who } as unknown as Rec]);
  const d = t.device(`More${t.n}`, records, undefined, app); await d.shelves.start(); await t.round(d); return d;
}
const readOn = (d: Dev, id: string) => load(apart(d.sql, 1), () => 0, () => 'x').store.find(id), holders = (d: Dev) => d.shelf().people.flatMap((p) => p.devices);
/** What is written from now on is read by those, and by nobody else. */
async function reads(t: Town, sid: string, by: Dev, yes: Dev[], no: Dev[]) {
  t.time += DAY; by.shelves.add(sid, [{ role: 'known', name: 'Later' }]); await t.round(by, ...yes, ...no);
  for (const d of yes) assert.ok(d.names().includes('Later'), `${d.id} goes on reading`); for (const d of no) assert.ok(!d.names().includes('Later'), `${d.id} reads nothing new`);
}

test('devices of a group are told apart: one more device', async () => {
  for (const whose of ['Meera', 'Arjun', 'nobody']) {
    const { t, meera, arjun, kiran, all, sid } = await family(), more = await another(t, kiran, sid, whose === 'nobody' ? 'who:nobody' : mineOf(whose === 'Meera' ? meera : arjun, sid).who); await t.round(...all, more);
    if (whose !== 'nobody') { const d = whose === 'Meera' ? meera : arjun, [from] = person(d, whose).devices, word = readOn(more, `yes:${from}`)!; assert.ok(word); for (const id of holders(more)) if (id !== from) more.shelves.raw(sid, [{ ...word, id: `yes:${id}` } as Rec]); await t.round(more, meera, arjun); }
    for (const d of [meera, arjun]) { assert.equal(d.shelf().people.length, 4, `${whose}: one more stands there`); assert.equal(person(d, 'Meera').devices.length, 1); assert.equal(person(d, 'Arjun').devices.length, 1); }
    await arjun.shelves.takeOut(sid, person(arjun, 'Kiran').id); await t.round(...all, more); assert.equal(count(meera), 2); await reads(t, sid, meera, [meera, arjun], [kiran, more]);
  }
});
test('devices of a group are told apart: somebody new', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); t.time = UNTIL + DAY; await t.round(...all); const next = t.device('Arjun', arjun.records, arjun.devices); await next.shelves.start(); await t.round(next, ...all);
  const more = await another(t, kiran, sid, 'who:nobody', shelvesOf); await t.round(...all, next, more); for (const d of [meera, arjun, next]) { assert.equal(d.shelf().people.length, 4); assert.equal(d.shelf().people.filter((p) => p.unsure).length, 1); assert.equal(person(d, 'Arjun').devices.length, 2); }
  await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); assert.equal(count(meera), 3); await reads(t, sid, meera, [meera, arjun, next], [kiran, more]);
});
test('devices of a group are told apart: a group of two', async () => {
  const { t, meera, arjun, kiran, sid } = await family(); await meera.shelves.takeOut(sid, person(meera, 'Arjun').id); await t.round(meera, arjun, kiran); const more = await another(t, kiran, sid, mineOf(meera, sid).who); await t.round(meera, kiran, more);
  assert.equal(meera.shelf().people.length, 3); await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); await t.round(meera, kiran, more); assert.equal(meera.shelf().people.length, 1); await reads(t, sid, meera, [meera], [kiran, more]);
});
test('devices of a group are told apart: a device of somebody who is in', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), hers = mineOf(meera, sid).who; kiran.app = was; const own = mineOf(kiran, sid) as unknown as Rec; kiran.records.commit('me', [{ ...own, id: `shelf:${sid}`, who: hers } as unknown as Rec]); await kiran.again(); await t.round(...all);
  for (const d of [meera, arjun]) { assert.equal(d.shelf().people.length, 3); assert.equal(person(d, 'Meera').devices.length, 1); }
  const fresh = t.device('Arjun', arjun.records, arjun.devices); await fresh.shelves.start(); await t.round(fresh, ...all); assert.equal(fresh.shelf().people.length, 3); assert.equal(person(fresh, 'Meera').devices.length, 1);
  await arjun.shelves.takeOut(sid, arjun.shelf().people.find((p) => !p.me && p.name !== 'Meera')!.id); await t.round(...all, fresh); await reads(t, sid, meera, [meera, arjun, fresh], [kiran]);
});
test('devices of a group are told apart: later on', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), tablet = t.device('Kiran', kiran.records, kiran.devices); await tablet.shelves.start(); await t.round(tablet, ...all); assert.equal(person(meera, 'Kiran').devices.length, 2);
  tablet.shelves.stop();
  const who = mineOf(meera, sid).who; kiran.shelves.raw(sid, ['dev', 'yes'].flatMap((k) => person(meera, 'Kiran').devices.map((x) => ({ id: `${k}:${x}`, role: 'service', name: '', about: who, by: who, via: 'said' }))) as unknown as Rec[]); kiran.shelves.wake(); await new Promise((r) => { setTimeout(r, 50); }); await t.round(meera, arjun); assert.equal(person(meera, 'Meera').devices.length, 1); assert.equal(person(arjun, 'Meera').devices.length, 1);
  await arjun.shelves.takeOut(sid, person(arjun, 'Kiran').id); await t.round(meera, arjun); assert.equal(count(meera), 2);
});
test('devices of a group are told apart: four and two more', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), asha = t.device('Asha'); await t.meet(meera, asha, 'Asha'); await t.round(...all, asha);
  const one = await another(t, kiran, sid, mineOf(asha, sid).who), two = await another(t, asha, sid, mineOf(kiran, sid).who); await t.round(...all, asha, one, two); assert.equal(count(meera), 6); assert.equal(person(meera, 'Asha').devices.length, 1); assert.equal(person(meera, 'Kiran').devices.length, 1);
  await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); await t.round(meera, arjun, asha, one, two); assert.deepEqual(names(meera), ['Arjun', 'Asha', 'Meera']); await reads(t, sid, meera, [meera, arjun, asha], [kiran, one, two]);
});
test('devices of a group are told apart: after somebody left', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), gone = mineOf(arjun, sid).who; await arjun.shelves.leave(sid); await t.round(...all); assert.equal(count(meera), 2);
  const more = await another(t, kiran, sid, gone); await t.round(meera, kiran, more); assert.equal(meera.shelf().people.length, 3); assert.ok(!names(meera).includes('Arjun')); await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); await reads(t, sid, meera, [meera], [kiran, more]);
});
test('devices of a group are told apart: names and lines', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), hers = mineOf(meera, sid).who, his = mineOf(kiran, sid).who, [dev] = person(arjun, 'Meera').devices, more = await another(t, kiran, sid, hers);
  more.shelves.add(sid, [{ role: 'known', name: 'Not hers' }]); await t.round(more, meera, arjun); assert.notEqual(arjun.item('Not hers').by?.name, 'Meera'); assert.notEqual(meera.item('Not hers').by?.me, true);
  kiran.shelves.raw(sid, [{ id: hers, role: 'person', name: 'Somebody else', state: 'dropped', by: his, via: 'said' }, { id: `dev:${dev}`, role: 'service', name: '', about: his, by: his, via: 'said' }, { id: `yes:${dev}`, role: 'service', name: '', about: his, by: his, via: 'said' }] as unknown as Rec[]); await t.round(...all);
  const fresh = t.device('Arjun', arjun.records, arjun.devices); await fresh.shelves.start(); await t.round(fresh, ...all);
  for (const d of [arjun, fresh]) { assert.deepEqual(names(d), ['Arjun', 'Kiran', 'Meera']); assert.deepEqual(person(d, 'Meera').devices, [dev]); }
  await arjun.shelves.takeOut(sid, person(arjun, 'Kiran').id); await reads(t, sid, meera, [meera, arjun, fresh], [kiran, more]);
});
test('devices of a group are told apart: both have to say it', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), key = unb64((mineOf(kiran, sid) as unknown as { key: string }).key), who = `who:${personOf(key)}`, [dev] = person(arjun, 'Meera').devices, ring = [...t.server.spaces.values()].find((x) => x.rings.vault.ring!.members.has(dev))!.rings.vault.ring!.ring;
  meera.shelves.stop(); assert.equal(who, mineOf(kiran, sid).who); kiran.shelves.raw(sid, [{ id: `yes:${dev}`, role: 'service', name: '', about: who, as: 'Kiran', sig: saysTheirs(key, ring, dev, 'Kiran'), by: who, via: 'said' }, { id: `dev:${dev}`, role: 'service', name: '', about: who, by: who, via: 'said' }] as unknown as Rec[]); await t.round(kiran);
  // Somebody new, who has nothing in their own records yet, and Meera's device is switched off.
  const asha = t.device('Asha'); await t.meet(arjun, asha, 'Asha'); await t.round(asha, arjun, kiran); assert.deepEqual(asha.shelf().people.find((p) => p.name === 'Kiran')?.devices.length, 1); assert.ok(asha.shelf().people.find((p) => p.devices.includes(dev))!.unsure);
  await meera.again(); await t.round(...all, asha); assert.deepEqual(person(asha, 'Meera').devices, [dev]); assert.equal(asha.shelf().people.filter((p) => p.unsure).length, 0);
});
test('a new device is its person’s at once, also while the others are switched off, and after a loss', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(); arjun.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); await t.round(...all); arjun.shelves.stop();
  const tablet = t.device('Arjun', arjun.records, arjun.devices); await tablet.shelves.start(); await t.round(tablet, meera, kiran); for (const d of [meera, kiran, tablet]) { assert.equal(d.shelf().people.length, 3); assert.equal(person(d, 'Arjun').devices.length, 2); } assert.ok(person(tablet, 'Arjun').me);
  // The phone is lost and never comes back. The tablet stays, with his name and what he wrote.
  tablet.devices.all = tablet.devices.all.filter((x) => x !== arjun.id); await t.round(tablet, meera, kiran); assert.equal(person(meera, 'Arjun').devices.length, 1); assert.equal(meera.item('Milk').by?.name, 'Arjun');
  const next = t.device('Arjun', arjun.records, arjun.devices); await next.shelves.start(); await t.round(next, tablet, meera, kiran); assert.equal(person(meera, 'Arjun').devices.length, 2); await meera.shelves.takeOut(sid, person(meera, 'Arjun').id); await t.round(next, tablet, meera, kiran); assert.equal(count(meera), 2); await reads(t, sid, meera, [meera, kiran], [tablet, next]);
});
test('a group that the version online made goes on, whoever gets the new version first and last', async () => {
  for (const order of [['meera', 'arjun', 'tablet', 'kiran'], ['tablet', 'kiran', 'meera', 'arjun'], ['kiran', 'arjun', 'meera', 'tablet']] as const) {
    const { t, meera, arjun, kiran, all, sid } = await family(was), tablet = t.device('Arjun', arjun.records, arjun.devices, was); await tablet.shelves.start(); await t.round(tablet, ...all); const of = { meera, arjun, tablet, kiran }, each = Object.values(of);
    arjun.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); arjun.shelves.mark(sid, arjun.item('Milk').id, 'take'); tablet.shelves.add(sid, [{ role: 'known', name: 'Car papers' }]); await t.round(...each); meera.records.commit('me', [{ ...meera.records.find(`shelf:${sid}`)!, [`as_${mineOf(arjun, sid).who}`]: 'brother' } as unknown as Rec]);
    for (const who of order) {
      const d = of[who]; d.app = shelvesOf; await d.again(); await t.round(...each); d.shelves.add(sid, [{ role: 'known', name: `From ${who}` }]); await t.round(...each);
      for (const x of each) { assert.equal(x.shelf().over, undefined, `${order}, ${who}: ${x.id}`); assert.ok(x.names().includes(`From ${who}`)); assert.equal(count(x), 4); assert.equal(x.shelf().people.filter((p) => p.me).length, 1); }
    }
    // What she calls him goes along where her device has seen him before he got a key. Else his own name stands there.
    const his = order[0] === 'meera' ? 'brother' : 'Arjun';
    for (const x of each) { assert.deepEqual([x.shelf().people.length, person(x, x === meera ? his : 'Arjun').devices.length], [3, 2], `${order}: ${x.id}`); assert.equal(x.item('Milk').holder?.me ?? false, x === arjun || x === tablet); assert.equal(x.item('Milk').holder?.own ?? x.item('Milk').holder?.name, 'Arjun'); assert.equal(x.item('Car papers').by?.own ?? x.item('Car papers').by?.name, 'Arjun'); }
    await meera.shelves.takeOut(sid, person(meera, his).id); await t.round(...each); await reads(t, sid, meera, [meera, kiran], [arjun, tablet]);
  }
});
test('a device that goes in the moment it comes in comes in again with the next key, and its person stays', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(), tablet = t.device('Arjun', arjun.records, arjun.devices);
  // It is in, and what it writes does not arrive yet.
  t.late = tablet.id;
  await tablet.shelves.start(); await tablet.shelves.round().catch(() => {}); await t.round(meera); assert.equal(count(meera), 4); assert.equal(meera.shelf().people.filter((p) => p.unsure).length, 1, 'nobody has spoken for it yet'); await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); assert.equal(count(meera), 2);
  t.late = ''; await t.round(tablet, ...all); await t.round(tablet, ...all); assert.equal(arjun.shelf().over, undefined); assert.equal(person(meera, 'Arjun').devices.length, 2); await reads(t, sid, meera, [arjun, tablet], [kiran]);
});
test('two devices of one person that begin with the new version at the same moment stay one person', async () => {
  const { t, meera, arjun, kiran, all, sid } = await family(was), tablet = t.device('Arjun', arjun.records, arjun.devices, was); await tablet.shelves.start(); await t.round(tablet, ...all); arjun.shelves.add(sid, [{ role: 'task', name: 'Milk' }]); arjun.shelves.mark(sid, arjun.item('Milk').id, 'take'); await t.round(tablet, ...all);
  // Each knows only its own copy of their records, and then both copies become one.
  const phones = arjun.records, tablets = new Store('tablet', () => t.time); const copy = () => { for (const [a, b] of [[phones, tablets], [tablets, phones]]) b.receiveAll([...a.log.values()]); }; copy(); tablet.shelves.stop(); tablet.records = tablets;
  const two = t.device('Arjun', tablets, arjun.devices); void two; copy();
  for (const d of [meera, arjun, kiran]) { d.app = shelvesOf; await d.again(); } await two.shelves.start(); await t.round(arjun); await t.round(two); copy(); await t.round(arjun, two, meera, kiran); copy(); await t.round(arjun, two, meera, kiran);
  for (const d of [meera, kiran, arjun, two]) { assert.ok(person(d, 'Arjun').devices.length >= 2, d.id); assert.equal(d.item('Milk').holder?.name, 'Arjun'); assert.equal(names(d).length, 3, d.id); }
});
test('a group that is made now has no time of changing over, and one from before has it until the day it ends', async () => {
  for (const app of [shelvesOf, was]) {
    // Kiran's device, and one more that says it is of somebody from the version before.
    const { t, meera, arjun, kiran, all, sid } = await family(app), old = t.device('Asha', undefined, undefined, was); await t.meet(meera, old, 'Asha'); await t.round(...all, old); for (const d of [meera, arjun, kiran]) { d.app = shelvesOf; await d.again(); } await t.round(...all, old);
    const more = await another(t, kiran, sid, mineOf(old, sid).who); await t.round(...all, old, more); assert.equal(person(meera, 'Asha').devices.length, 1); assert.equal(meera.shelf().people.filter((p) => p.unsure).length, 1); await meera.shelves.takeOut(sid, person(meera, 'Kiran').id); await t.round(meera, arjun, old, more);
    if (app === was) { assert.equal(count(meera), 4, 'it stays in a line of its own'); await meera.shelves.takeOut(sid, meera.shelf().people.find((p) => p.unsure)!.id); }
    assert.equal(count(meera), 3); assert.deepEqual(names(meera), ['Arjun', 'Asha', 'Meera']); await reads(t, sid, meera, [meera, arjun, old], [kiran, more]);
  }
});
