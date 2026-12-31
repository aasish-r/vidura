// One Google account, one set of records (docs/decisions/244): the way in, played with whole engines, real keys, the server in memory and folders that are only lists.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Town } from '../../../packages/engine/test/shelf-town.ts';

Object.assign(globalThis, { location: { hostname: 'app.example', hash: '', origin: 'https://app.example', search: '', pathname: '/' } });
const { LOOKS, withGoogle } = await import('../src/google-flow.ts'), { newKey, written, readKey, newClaim, claimed } = await import('../src/google-key.ts');
type Folder = Parameters<typeof withGoogle>[0]; type Here = Parameters<typeof withGoogle>[3]; type Device = Awaited<ReturnType<typeof device>>;
const soon = () => new Promise<void>((next) => { setImmediate(next); });
/** The hidden folder of one account. `slow`: how long each answer takes, in turns. `cut`: what does not come through. */
class Drive {
  files: { id: string; words: string }[] = []; n = 0; cut?: (words: string) => boolean; slow = 0;
  get keys() { return this.files.filter((f) => readKey(f.words)); }
  async late() { for (let i = 0; i < this.slow; i++) await soon(); }
  of(): Folder { return { all: async () => { await this.late(); const now = [...this.files].reverse(); await this.late(); return now; }, put: async (words) => { await this.late(); if (this.cut?.(words)) throw new Error('cut'); const id = `f${++this.n}`; this.files.push({ id, words }); await this.late(); return id; }, drop: async (id) => { this.files = this.files.filter((f) => f.id !== id); } }; }
}
async function device(t: Town) {
  const d = t.open(), code = t.server.invite(); await d.e.wake(); let as: string | boolean = false, left: string | undefined = code;
  const here: Here = { code: async () => left, done: () => { left = undefined; }, begins: async (x) => { as = x; }, begun: async () => as }; LOOKS.apart = 5;
  return { ...d, here, set begun(x: string | boolean) { as = x; }, get begun() { return as; }, in: (f: Drive) => withGoogle(f.of(), { how: 'go' }, (s) => d.e.keys(s), here) };
}
const vaults = (t: Town) => [...t.server.spaces.values()].filter((s) => s.log.length || s.rings.vault.ring).length;
const write = (d: Device, name: string) => { d.e.store.commit('me', [{ id: `t-${name}`, role: 'task', name, state: 'open', by: 'me', via: 'said', made: '2026-12-28T09:00' } as never]); };
const tasks = (d: Device) => [...d.e.store.things('task')].map((t) => t.name).sort();
const round = async (...ds: Device[]) => { for (let i = 0; i < 4; i++) for (const d of ds) { await d.e.wake(); await d.e.idle(); await new Promise((r) => { setTimeout(r, 20); }); } };

test('two devices that begin in the same moment have one set of records, and a third sees all of it', async () => {
  for (const [a, b] of [[0, 0], [1, 0], [0, 3], [2, 2], [7, 1]]) {
    const t = new Town(), f = new Drive(), phone = await device(t), web = await device(t), other = new Drive(); other.files = f.files; write(phone, 'Milk'); write(web, 'Bread');
    f.slow = a; const one = phone.in(f); for (let i = 0; i < b; i++) await soon(); const two = web.in(f), came = await Promise.all([one, two]); assert.ok(came.every((x) => x.ok), JSON.stringify(came));
    assert.equal(vaults(t), 1, `${a}, ${b}`); assert.equal(f.keys.length, 1); assert.equal(f.files.length, 1, 'nothing else stays in the folder'); assert.deepEqual([phone.begun, web.begun], [false, false]);
    await round(phone, web); const third = await device(t); assert.ok((await third.in(f)).ok); await round(phone, web, third); for (const d of [phone, web, third]) assert.deepEqual(tasks(d), ['Bread', 'Milk'], `${a}, ${b}`);
  }
});
test('a key that lies there and opens nothing yet is tried again, and nobody begins beside it', async () => {
  const t = new Town(), f = new Drive(), phone = await device(t), web = await device(t); let laid = () => {}, tried = () => {}; const lies = new Promise<void>((d) => { laid = d; }), goes = new Promise<void>((d) => { tried = d; });
  // The phone has put its key there and is about to say so to the server, when the browser looks and tries it. Then the phone comes to its end, before the browser looks again.
  const one = withGoogle(f.of(), { how: 'go' }, async (s) => { if (s.step === 'passkey') { laid(); await goes; } return phone.e.keys(s); }, phone.here); await lies; let first = true;
  const came = await withGoogle(f.of(), { how: 'go' }, async (s) => { const d = await web.e.keys(s); if (s.step === 'enter' && first) { first = false; assert.ok(d.nothing); tried(); assert.ok((await one).ok); } return d; }, web.here);
  assert.ok(came.ok, came.line); assert.equal(first, false); assert.equal(vaults(t), 1); assert.equal(f.keys.length, 1); assert.equal(f.files.length, 1);
});
test('records that were begun go on in the folder where they were begun, and in no other', async () => {
  for (const full of [false, true]) {
    const t = new Town(), hers = new Drive(), his = new Drive(), web = await device(t); if (full) assert.ok((await (await device(t)).in(his)).ok); const was = his.files.map((x) => x.words), n = vaults(t);
    hers.cut = (w) => !!readKey(w); assert.equal((await web.in(hers)).ok, false); assert.equal(vaults(t), n + 1); assert.equal(hers.keys.length, 0); hers.cut = undefined;
    const no = await web.in(his); assert.equal(no.ok, false); assert.equal(no.other, true); assert.deepEqual(his.files.map((x) => x.words), was, 'nothing is put there');
    assert.ok((await web.in(hers)).ok); assert.equal(hers.files.length, 1); const next = await device(t); assert.ok((await next.in(hers)).ok); assert.equal(vaults(t), n + 1);
  }
});
test('a device that said it would begin keeps the others waiting for a while, and not for ever', async () => {
  const t = new Town(), f = new Drive(), web = await device(t); f.files.push({ id: 'x', words: claimed(newClaim()) }); const no = await web.in(f); assert.equal(no.ok, false); assert.match(no.line, /beginning with this account just now/); assert.equal(vaults(t), 0); assert.equal(f.files.length, 1, 'and takes its own word away');
  f.files = [{ id: 'x', words: claimed({ ...newClaim(), at: Date.now() - 3_600_000 }) }]; assert.ok((await web.in(f)).ok); assert.equal(vaults(t), 1); assert.equal(f.files.length, 1);
});
test('a device that was cut off goes on where it was, and one that finds other records by then changes nothing', async () => {
  const t = new Town(), f = new Drive(), web = await device(t); f.cut = () => true; assert.equal((await web.in(f)).ok, false); assert.equal(vaults(t), 0); f.cut = undefined; assert.ok((await web.in(f)).ok); assert.equal(f.files.length, 1);
  // What it left before is old by now, and another one is at it: it waits like everybody else.
  const h = new Drive(), slow = await device(t), n = vaults(t), old = { ...newClaim(), at: 1 }; slow.begun = old.begins; h.files = [{ id: 'old', words: claimed(old) }, { id: 'x', words: claimed(newClaim()) }]; assert.match((await slow.in(h)).line, /beginning with this account just now/); assert.equal(vaults(t), n); assert.deepEqual(h.files.map((x) => x.id), ['x']);
  const g = new Drive(), late = await device(t), quick = await device(t); g.cut = (w) => !!readKey(w); assert.equal((await late.in(g)).ok, false); write(late, 'Milk'); g.cut = undefined; g.files = g.files.map((x) => ({ ...x, words: x.words.replace(/"at":\d+/, '"at":1') })); assert.ok((await quick.in(g)).ok);
  const no = await late.in(g); assert.equal(no.ok, false); assert.match(no.line, /opens other records already/); assert.equal(g.keys.length, 1); assert.deepEqual(tasks(late), ['Milk']);
});
test('the word opens nothing, and an app from before passes over it', () => { assert.equal(readKey(claimed(newClaim())), undefined); assert.ok(readKey(written(newKey(new Uint8Array(32))))); });
