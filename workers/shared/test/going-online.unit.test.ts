// The day a new version goes online, on real tables: three people used an older version, the new one starts over what it left, and then comes a way back.
// The Workers run in Cloudflare's local runtime, and the devices are the app's own account, keys and sync.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { carries, steps } from '../../online.ts';
import { FILE, forTomorrow, letIn, live, type Lives, older, onPaper, PHOTO, putBack, takeDown, tomorrow } from './lives.ts';
import { app, type App, folder, HERE, service, type Service, tidy, tree } from './service.ts';

/** Everybody opens the app again. `round`: what is new this time, so that nothing old is taken for it. Gives back the devices as they are afterwards. */
async function goOn(a: App, s: Service, l: Lives, round: string): Promise<Lives> {
  const phone = await a.device(s.url, l.meera.phone), laptop = await a.device(s.url, l.meera.laptop), notes = phone.notes();
  for (const d of [phone, laptop, phone]) await d.sync.round();
  assert.equal(Object.keys(notes).length, Object.keys(phone.notes()).length); assert.equal(phone.notes().m1, 'changed on the laptop'); assert.equal(phone.notes().m2, undefined, 'what was forgotten stays forgotten');
  phone.note(`m-${round}`, round); await phone.sync.round(); await laptop.sync.round(); assert.deepEqual(laptop.notes(), phone.notes()); assert.equal(laptop.notes().m4, 'said when there was no connection'); assert.equal(laptop.sync.differs, false);
  assert.deepEqual(await laptop.sync.getFile(FILE), PHOTO); assert.equal(await laptop.show('m3', l.meera.card), '1234');
  // The answer names what waits: the one that is left here, and no longer the one from the version before.
  assert.deepEqual(await phone.account.call('remind', { set: [{ id: 2, at: tomorrow(), body: new Uint8Array(200) }], drop: [1] }), { waits: [2] });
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
const now = steps(readFileSync(path.join(HERE, 'workers/vault/src/tables.ts'), 'utf8'));
/** One version over one disk. The next one finds what it left there. */
const on = async <T>(disk: string, root: string, use: (s: Service) => Promise<T>): Promise<T> => { const s = await service(root, { disk, version: 'abcdef1' }); try { return await use(s); } finally { await s.stop(); } };
before(async () => { mine = await app(HERE); }); after(tidy);

// `older` holds what an older version left: made by its own Worker and its own app with tools/older.ts, and written down, so that no test needs the network or the
// history of this repository. A file stays for as long as anybody's vault could have come from that version. One is added with every step for the tables.
for (const file of readdirSync(path.join(import.meta.dirname, 'older')).filter((f) => f.endsWith('.json'))) test(`three people who used ${file.slice(0, 7)}, and then this version over their tables: nothing is lost and nobody is shut out`, { timeout: 120_000 }, async () => {
  const was = older(file), disk = folder('disk'); assert.ok(carries(steps(was.steps), now), 'its tables go on in this version'); putBack(disk, forTomorrow(was.tables));
  const then = await on(disk, HERE, (s) => goOn(mine, s, was.lives, 'one'));
  // Meera's photo lies in her vault, from before there was a bucket, and a new one goes into the bucket. She forgets everything, and neither is left on the disk.
  const lie = () => { const all = Object.values(takeDown(disk)).map((x) => x.rows); return { vault: all.flatMap((r) => r.file ?? []).filter((r) => r.some((v) => v instanceof Uint8Array && v.length > PHOTO.length)).length, bucket: all.flatMap((r) => r._mf_objects ?? []).length }; };
  await on(disk, HERE, async (s) => { const phone = await mine.device(s.url, then.meera.phone); await phone.sync.sendFile(new Uint8Array(16).fill(6), PHOTO); assert.deepEqual(await phone.sync.getFile(new Uint8Array(16).fill(6)), PHOTO); }); assert.deepEqual(lie(), { vault: 1, bucket: 1 });
  await on(disk, HERE, async (s) => { await (await mine.device(s.url, then.meera.phone)).account.erase(); }); assert.deepEqual(lie(), { vault: 0, bucket: 0 });
});
test('back to this version from one that has a column more in every table: everything still works', { timeout: 120_000 }, async () => {
  const next = tree('here', { 'workers/vault/src/tables.ts': (t) => { const names = [...t.matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]); assert.equal(names.length, 13); return t.replace(/`\];/, `\`, \`\n${names.map((n) => `  ALTER TABLE ${n} ADD COLUMN later TEXT;`).join('\n')}\n\`];`); } });
  const disk = folder('disk'), first = await on(disk, HERE, (s) => live(mine, s)), then = await on(disk, next, (s) => goOn(mine, s, first, 'one')); await on(disk, HERE, (s) => goOn(mine, s, then, 'two'));
});
