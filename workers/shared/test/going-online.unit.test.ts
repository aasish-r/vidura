// The day a new version goes online, on real tables: three people use an older version, the new one starts over what it left, and then comes a way back.
// Each version is its own Worker, its own app and its own page, taken from its commit, in Cloudflare's local runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { decode, encode } from '../../../packages/sync/src/cbor.ts';
import { carries, steps } from '../../online.ts';
import { app, type App, BEFORE, type Device, folder, HERE, KEYS, type Kept, service, type Service, tidy, tree } from './service.ts';

/** The oldest version whose vaults this one takes over: the last before the tables got their second step. Stays here for as long as anybody could have come from it. */
const OLD = '1012ca03';

const invites = async (s: Service, count: number): Promise<string[]> => { const r = await fetch(`${s.url}/v1/invites`, { method: 'POST', headers: { 'x-owner': KEYS.OWNER_KEY }, body: encode({ count, days: 1 }) as Uint8Array<ArrayBuffer> }); assert.equal(r.status, 200); return (decode(new Uint8Array(await r.arrayBuffer())) as { codes: string[] }).codes; };
const letIn = async (a: App, old: Device, fresh: Device) => { const secret = a.secret(), [x, y] = await Promise.all([old.account.linkOther(secret), fresh.account.linkHere(secret)]); assert.equal(x.digits, y.digits); await Promise.all([x.letIn(), y.come()]); await fresh.sync.round(); };
const onPaper = async (d: Device): Promise<string> => { const paper = await d.account.newPaper(); await d.account.wroteDown(); return paper; };
const HOOK = 'https://fcm.googleapis.com/fcm/send/x', FILE = new Uint8Array(16).fill(5), PHOTO = new Uint8Array(1_300_000).fill(7), at = Math.ceil(Date.now() / 1000 / 300) * 300 + 86_400;

interface Lives { meera: { phone: Kept; laptop: Kept; paper: string; card: Uint8Array }; arjun: Kept; asha: { fresh: Kept; lost: Kept; paper: string } }
/** Three people. Meera has two devices, a key on paper, a snapshot, a photo, a sealed number, reminders and a note that has not left yet. Arjun has one device and nothing else. Asha lost a phone, so her records have a second key. */
async function live(a: App, s: Service): Promise<Lives> {
  const codes = await invites(s, 3), phone = await a.device(s.url), laptop = await a.device(s.url);
  await phone.account.begin(codes[0]); for (let i = 0; i < 20; i++) phone.note(`m${i}`, `Meera's note ${i}`); await phone.sync.round();
  const paper = await onPaper(phone); await letIn(a, phone, laptop); laptop.note('m1', 'changed on the laptop'); phone.forget('m2'); for (const d of [laptop, phone]) await d.sync.round();
  assert.equal(await phone.sync.fold(), true); await phone.sync.sendFile(FILE, PHOTO); const card = await phone.hide('m3', '1234');
  assert.deepEqual([await phone.account.call('endpoint', { url: HOOK }), await phone.account.call('remind', { set: [{ id: 1, at, body: new Uint8Array(200) }], drop: [] })], [{}, {}]);
  phone.note('m4', 'said when there was no connection');
  const arjun = await a.device(s.url); await arjun.account.begin(codes[1]); arjun.note('a1', 'Arjun has one device'); await arjun.sync.round();
  const lost = await a.device(s.url), fresh = await a.device(s.url); await lost.account.begin(codes[2]); lost.note('d1', 'Asha, before'); await lost.sync.round();
  const key = await onPaper(lost); assert.equal(await fresh.account.enterWithPaper(key), true); await fresh.sync.round();
  await fresh.account.remove([lost.account.holders.find((h) => h.me)!.id]); fresh.note('d2', 'Asha, after the phone was lost'); await fresh.sync.round();
  return { meera: { phone: phone.keep(), laptop: laptop.keep(), paper, card }, arjun: arjun.keep(), asha: { fresh: fresh.keep(), lost: lost.keep(), paper: key } };
}
/** Everybody opens the app again. `round`: what is new this time, so that nothing old is taken for it. Gives back the devices as they are afterwards. */
async function goOn(a: App, s: Service, l: Lives, round: string): Promise<Lives> {
  const phone = await a.device(s.url, l.meera.phone), laptop = await a.device(s.url, l.meera.laptop), notes = phone.notes();
  for (const d of [phone, laptop, phone]) await d.sync.round();
  assert.equal(Object.keys(notes).length, Object.keys(phone.notes()).length); assert.equal(phone.notes().m1, 'changed on the laptop'); assert.equal(phone.notes().m2, undefined, 'what was forgotten stays forgotten');
  phone.note(`m-${round}`, round); await phone.sync.round(); await laptop.sync.round(); assert.deepEqual(laptop.notes(), phone.notes()); assert.equal(laptop.notes().m4, 'said when there was no connection'); assert.equal(laptop.sync.differs, false);
  assert.deepEqual(await laptop.sync.getFile(FILE), PHOTO); assert.equal(await laptop.show('m3', l.meera.card), '1234');
  assert.deepEqual(await phone.account.call('remind', { set: [{ id: 2, at, body: new Uint8Array(200) }], drop: [1] }), {});
  assert.equal(await phone.sync.fold(), true, 'and folding goes on'); await laptop.sync.round();
  const third = await a.device(s.url); assert.equal(await third.account.enterWithPaper(l.meera.paper), true, 'the key on paper still finds the vault'); await third.sync.round(); assert.deepEqual(third.notes(), phone.notes());

  const arjun = await a.device(s.url, l.arjun); await arjun.sync.round(); assert.equal(arjun.notes().a1, 'Arjun has one device'); arjun.note(`a-${round}`, round); await arjun.sync.round();
  const paper = await onPaper(arjun), other = await a.device(s.url); await letIn(a, arjun, other); assert.deepEqual(other.notes(), arjun.notes(), 'a first key on paper, and then a second device');
  await other.account.remove(other.account.holders.filter((h) => !h.me && h.kind === 'paper').map((h) => h.id)); await arjun.sync.round(); assert.equal(await (await a.device(s.url)).account.enterWithPaper(paper), false, 'and its note is gone with it');

  const fresh = await a.device(s.url, l.asha.fresh), lost = await a.device(s.url, l.asha.lost); fresh.note(`d-${round}`, round); await fresh.sync.round();
  await assert.rejects(lost.sync.round(), /./, 'the lost phone stays out'); const again = await a.device(s.url); assert.equal(await again.account.enterWithPaper(l.asha.paper), true); await again.sync.round();
  assert.deepEqual(again.notes(), fresh.notes()); assert.equal(again.notes().d1, 'Asha, before');
  return { meera: { ...l.meera, phone: phone.keep(), laptop: laptop.keep() }, arjun: arjun.keep(), asha: { ...l.asha, fresh: fresh.keep() } };
}

let mine: App;
/** One version over one disk. The next one finds what it left there. */
const on = async <T>(disk: string, root: string, use: (s: Service) => Promise<T>): Promise<T> => { const s = await service(root, { disk, version: 'abcdef1' }); try { return await use(s); } finally { await s.stop(); } };
before(async () => { mine = await app(HERE); }); after(tidy);

test('three people, an older version, and then this one over their tables: nothing is lost and nobody is shut out', { timeout: 120_000 }, async () => {
  const old = tree(OLD), theirs = await app(old), disk = folder('disk');
  assert.equal(steps(readFileSync(path.join(old, 'workers/vault/src/tables.ts'), 'utf8'))!.length, 1, 'the older version has the first tables only');
  const lives = await on(disk, old, (s) => live(theirs, s)); await on(disk, HERE, (s) => goOn(mine, s, lives, 'one'));
});
test('back to this version from one that has a column more in every table: everything still works', { timeout: 120_000 }, async () => {
  const next = tree('here', { 'workers/vault/src/tables.ts': (t) => { const names = [...t.matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]); assert.equal(names.length, 12); return t.replace(/`\];/, `\`, \`\n${names.map((n) => `  ALTER TABLE ${n} ADD COLUMN later TEXT;`).join('\n')}\n\`];`); } });
  const disk = folder('disk'), first = await on(disk, HERE, (s) => live(mine, s)), then = await on(disk, next, (s) => goOn(mine, s, first, 'one')); await on(disk, HERE, (s) => goOn(mine, s, then, 'two'));
});
test('what is online since 21 December: none of its vaults goes on here, and there is no way back to it once somebody came in here', { timeout: 120_000 }, async () => {
  const was = tree(BEFORE), tables = (root: string) => steps(readFileSync(path.join(root, 'workers/vault/src/tables.ts'), 'utf8')); assert.equal(carries(tables(was), tables(HERE)), false); assert.equal(carries(tables(tree(OLD)), tables(HERE)), true);
  const disk = folder('disk'), lives = await on(disk, HERE, (s) => live(mine, s));
  await on(disk, was, async (s) => { const d = await mine.device(s.url, lives.arjun); d.note('a2', 'said meanwhile'); await assert.rejects(d.sync.round(), /./, 'nothing is copied');
    assert.deepEqual(Object.keys(d.notes()), ['a1', 'a2'], 'the device keeps its own copy'); await assert.rejects(d.account.newPaper(), /./); await assert.rejects((await mine.device(s.url)).account.enterWithPaper(lives.meera.paper), /./, 'and nobody new comes in'); });
  await on(disk, HERE, (s) => goOn(mine, s, lives, 'one'));       // and nothing was harmed by the visit
});
