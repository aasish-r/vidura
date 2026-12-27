// The real client against the real server: the core, sync and the keyring on two devices, and the vault in Cloudflare's own runtime.
import { type Change, packChange } from '@vidura/core';
import { Account, Forgotten, Loop, Removed, type Seeds, Sync, httpTransport, tagOf } from '@vidura/sync';
import { newLinkSecret, rand } from '@vidura/crypto';
import { expect, test } from 'vitest';
import { Disk } from '../../../packages/sync/test/disk.ts';
import { HOST, invite, main, newAddress } from './client.ts';

async function device() {
  const seeds: Record<string, Uint8Array> = {}, wallet: Seeds = { load: async (w) => seeds[w] ?? null, save: async (w, s) => { seeds[w] = s; } }, address = newAddress(), disk = new Disk();
  const fetch = async (url: RequestInfo | URL, init?: RequestInit) => { const { method, body, headers } = init!, r = new Request(url as string, { method, body, headers }); r.headers.set('cf-connecting-ip', address); return main.fetch(r); };
  const account = await Account.open({ store: disk, seeds: wallet, transport: httpTransport(`https://${HOST}`, { fetch: fetch as typeof globalThis.fetch }), host: HOST, wait: () => new Promise((d) => { setTimeout(d, 5); }) });
  const { core, merge } = disk.open(tagOf(account.dev), () => sync.now(), 2000), sync: Sync = new Sync({ store: disk, merge, account, now: Date.now });
  const sent = (c: Change) => sync.add([{ at: c.at, change: packChange(c) }], !!c.forget);
  return { account, sync, core, merge, disk, say: (id: string, text: string) => sent(core.commit('me', [{ id, role: 'note', name: '', by: 'me', via: 'said', ...core.find(id), text }])), forget: (id: string) => sent(core.forget(id, 'me')) };
}

test('two devices, from an invite to forgetting everything', async () => {
  const [code] = await invite(), phone = await device(), laptop = await device(); phone.say('a', 'said before there was a server');
  await phone.account.begin(code); await phone.sync.round(); const paper = await phone.account.newPaper(); await phone.account.wroteDown();
  const secret = newLinkSecret(), [old, fresh] = await Promise.all([phone.account.linkOther(secret), laptop.account.linkHere(secret)]); expect(old.digits).toBe(fresh.digits);
  laptop.say('b', 'said on the laptop alone'); await Promise.all([old.letIn(), fresh.come()]);
  const kept = phone.account.holders.find((h) => h.kind === 'paper')!.id; expect(await laptop.account.call('paperPut', { id: kept, name: rand(16), note: rand(72) })).toEqual({ no: 'taken' });      // the key on paper opens the third device below
  for (const d of [laptop, phone, laptop]) await d.sync.round();
  expect(phone.core.thing('b').text).toBe('said on the laptop alone'); expect(phone.merge.face()).toBe(laptop.merge.face());

  // Both write the same note without seeing each other: both versions stand, on both.
  phone.say('a', 'from the phone'); laptop.say('a', 'from the laptop'); for (const d of [laptop, phone, laptop]) await d.sync.round();
  expect(phone.core.versions('a', 'text')).toHaveLength(1); expect(phone.merge.face()).toBe(laptop.merge.face());

  // A fold, a file, and a third device that has only the snapshot to read.
  for (let i = 0; i < 30; i++) phone.say(`n${i}`, `note number ${i}`); phone.forget('b'); await phone.sync.round();
  expect(await phone.sync.fold()).toBe(true); await phone.sync.round(); await laptop.sync.round(); expect(laptop.sync.differs).toBe(false);
  const file = rand(16), body = new Uint8Array(1_500_000).fill(7); await phone.sync.sendFile(file, body); expect(await laptop.sync.getFile(file)).toEqual(body); await phone.account.call('fileDrop', { files: [file] }); expect(await laptop.sync.getFile(file)).toBeNull();
  const third = await device(); expect(await third.account.enterWithPaper(paper)).toBe(true); await third.sync.round();
  expect(third.merge.face()).toBe(phone.merge.face()); expect(third.core.forgotten.has('b')).toBe(true); expect(third.sync.differs).toBe(false);

  // The phone is lost. The key changes, and it can neither read nor write.
  await third.account.remove([phone.account.holders.find((h) => h.me)!.id]); third.say('c', 'after'); await third.sync.round(); phone.say('d', 'too late');
  await expect(phone.sync.round()).rejects.toBeInstanceOf(Removed); await laptop.sync.round(); expect(laptop.core.thing('c').text).toBe('after');

  await laptop.account.erase(); await expect(third.sync.round()).rejects.toSatisfy((e) => e instanceof Forgotten);
  const states: string[] = [], loop = new Loop(laptop.sync, () => true, (s) => states.push(s.state)); await loop.now(); loop.stop(); expect(states.at(-1)).toBe('forgotten');
}, 60_000);
