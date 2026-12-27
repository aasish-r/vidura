// What a closed phone learns of a group (docs/decisions/218): whole engines, real keys, the server in memory, and the phone's half in an engine without a page's helpers, as Android has it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { inflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import type { Watched } from '../src/news.ts';
import { family, groups, type Person, type Town } from './shelf-town.ts';

const script = (await build({ entryPoints: [new URL('../src/news-alone.ts', import.meta.url).pathname], bundle: true, format: 'iife', target: 'chrome110', write: false, minify: true })).outputFiles[0].text;
/** Nothing of a page's: whatever the script needs and this has not, is missed here and not on a phone. */
const bare = vm.createContext({}); vm.runInContext(script, bare);
const run = <T>(name: 'openBoxes' | 'askedIn', x: object): T => JSON.parse(vm.runInContext(`${name}(${JSON.stringify(JSON.stringify(x))})`, bare) as string) as T;
const list = async (d: Person): Promise<Watched[]> => { let got: Watched[] | undefined; const stop = d.e.news!((all) => { got = all; }); for (let i = 0; i < 50 && !got; i++) await new Promise((r) => { setTimeout(r, 5); }); stop(); return got!; };
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url');
/** One look, as Kotlin makes it: with the token alone, and nothing else that this person has. */
async function look(t: Town, w: Watched, was: string[] = []): Promise<{ head: number; asked: string[]; news: boolean; lines: number }> {
  const r = await t.server.transport().call('pull', { after: w.after, max: 200_000 }, w.token); assert.ok(!('no' in r)); if (!r.rows.length) return { head: r.head, asked: was, news: false, lines: 0 };
  const squeezed = run<string[]>('openBoxes', { of: w, rows: r.rows.map((x) => ({ dev: x.dev, n: x.n, box: b64(x.box) })) }), boxes = squeezed.map((x) => b64(inflateRawSync(Buffer.from(x, 'base64url'), { maxOutputLength: 4_000_000 })));
  return { head: r.rows.at(-1)!.seq, ...run<{ asked: string[]; news: boolean }>('askedIn', { who: w.who, boxes, was }), lines: boxes.length };
}

test('a closed phone hears that it was asked by name, and only that', async () => {
  const { t, meera, arjun, kiran, all } = await family(); await t.round(...all); const [k] = await list(kiran), [a] = await list(arjun);
  assert.deepEqual([k.title, k.text], ['Something new in The family', 'You were asked to take something.']); assert.deepEqual(JSON.parse(k.go), { to: 'group', id: k.id }); assert.deepEqual(await look(t, k), { head: k.after, asked: [], news: false, lines: 0 }, 'nothing new costs one small answer');
  await t.say(meera, 'Add gas bill to our list'); await t.round(meera); const one = await look(t, k); assert.deepEqual([one.asked, one.news], [[], true], 'something on the list rings nobody');
  await t.say(meera, 'Ask Kiran to take the gas bill'); await t.round(meera); const two = await look(t, k); assert.equal(two.asked.length, 1); assert.deepEqual((await look(t, a)).asked, [], 'and nobody else');
  assert.deepEqual((await list(kiran))[0].asked, [], 'the app has not heard of it yet'); await t.round(kiran); assert.deepEqual((await list(kiran))[0].asked, two.asked, 'and then it says the same'); await t.round(kiran);
  // Taken by somebody meanwhile, or put away: it is over. Seen from where the last look ended.
  await t.round(arjun); await t.say(arjun, "I'll take the gas bill"); await t.round(arjun); assert.deepEqual((await look(t, { ...k, after: two.head }, two.asked)).asked, []); assert.deepEqual((await look(t, k)).asked, [], 'also in one look');
});
test('it opens nothing older and nothing newer: not what was written before, and nothing once somebody was taken out', async () => {
  const { t, meera, arjun, kiran, all, hers, sid } = await family(); await t.round(...all); const [k] = await list(kiran), [a] = await list(arjun), him = hers.all()[0].people.find((p) => p.name === 'Arjun')!.id;
  await hers.takeOut(sid, him); await t.round(meera, kiran); await t.say(meera, 'Add gas bill to our list'); await t.say(meera, 'Ask Kiran to take the gas bill'); await t.round(meera);
  await assert.rejects(t.server.transport().call('pull', { after: a.after, max: 200_000 }, a.token), 'who was taken out is not even answered');
  const seen = await look(t, k); assert.deepEqual([seen.asked, seen.lines], [[], 0], 'the key changed, so the phone waits for the app'); const [now] = await list(kiran); assert.ok(now.epoch > k.epoch); assert.notEqual(now.key, k.key);
  // The other way round: the key of today opens nothing from before.
  assert.deepEqual(run<string[]>('openBoxes', { of: now, rows: (await t.server.transport().call('pull', { after: 0, max: 9_000_000 }, now.token) as { rows: { dev: number; n: number; box: Uint8Array }[] }).rows.filter((r) => new DataView(r.box.buffer, r.box.byteOffset).getUint32(2) < now.epoch).map((r) => ({ dev: r.dev, n: r.n, box: b64(r.box) })) }), []);
});
test('what lies on the phone writes nothing, names nobody, and is gone when somebody leaves', async () => {
  const { t, meera, papa, all, hers, ids } = await groups(); await t.round(...all); const mine = await list(meera); assert.deepEqual(mine.map((w) => w.title).sort(), ['Something new in Arjun and me', 'Something new in Flat 402', 'Something new in Parents']); assert.equal(new Set(mine.flatMap((w) => [w.key, w.token, w.space, w.who])).size, 12, 'nothing of one group in another');
  for (const w of mine) { assert.deepEqual(Object.keys(w).sort(), ['after', 'asked', 'epoch', 'go', 'id', 'key', 'space', 'text', 'title', 'token', 'who']); for (const [call, body] of [['push', { items: [{ n: 99, box: new Uint8Array(300) }] }], ['erase', {}]] as const) await assert.rejects(t.server.transport().call(call as 'push', body as never, w.token).then((r) => { if (r && typeof r === 'object' && 'no' in r) throw new Error('no'); })); }
  await hers.leave(ids.Parents); await t.round(...all); assert.deepEqual((await list(meera)).map((w) => w.title).sort(), ['Something new in Arjun and me', 'Something new in Flat 402']); assert.equal((await list(papa)).length, 1);
});
test('spoiled boxes, a flood and a stranger\'s id say nothing and stop nothing', () => {
  assert.deepEqual(run('openBoxes', { of: { space: b64(new Uint8Array(32)), epoch: 1, key: b64(new Uint8Array(32)) }, rows: [{ dev: 1, n: 1, box: '' }, { dev: 1, n: 1, box: '!!' }, { dev: 1, n: 1, box: b64(new Uint8Array(400).fill(1)) }] }), []);
  assert.deepEqual(run('askedIn', { who: 'who:me', boxes: ['', 'AAAA', '!!', b64(new Uint8Array([0xa1, 0x67, 99, 104, 97, 110, 103, 101, 115, 0x81, 0x41, 0x7b]))], was: ['x'] }), { asked: ['x'], news: false });
});
test('switched off, or for somebody in no group, the list is empty, which ends the looking', async () => {
  const { Town } = await import('./shelf-town.ts'), t = new Town(), alone = await t.person(), off = t.open(undefined, undefined, false); assert.deepEqual(await list(alone), []); assert.deepEqual(await list(off), []); assert.ok(readFileSync(new URL('../src/shelves-on.ts', import.meta.url), 'utf8').includes('ON'));
});
