// The counting without a browser: every rule, a computer that sleeps, a script that is stopped, and dice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Look } from '../src/count.ts';
import { DAY, keeper, type Store } from '../src/keep.ts';
import { siteOf } from '../src/site.ts';
import { long, today } from '../src/today.ts';

const S = 1000, MIN = 60 * S, WHO = 'a-name-made-by-chance', T0 = Date.UTC(2026, 11, 14, 9);
const disk = () => { const at = new Map<string, unknown>(); const store: Store = { get: async (...n) => Object.fromEntries(n.filter((k) => at.has(k)).map((k) => [k, structuredClone(at.get(k))])), all: async () => Object.fromEntries(at), put: async (o) => { for (const [k, v] of Object.entries(o)) at.set(k, structuredClone(v)); }, drop: async (n) => { for (const k of n) at.delete(k); } }; return { at, store }; };
/** A computer: what is in front of it, and a beat every 30 seconds while it is awake. `restart`: Chrome stopped the script. */
async function computer(connected = true) {
  let t = T0, look: Look = { there: true, sound: false }, n = 0; const d = disk(), make = () => keeper(d.store, async () => look, () => t, () => `pc${++n}`); let k = make();
  const ask = (q: object, who = WHO) => k.answer({ v: 1, who, ...q }); if (connected) await ask({ ask: 'begin' });
  return {
    d, ask, now: () => t, get k() { return k; }, restart() { k = make(); },
    async see(l: Partial<Look>) { look = { there: true, sound: false, ...l }; await k.now(); },
    quiet(l: Partial<Look>) { look = { there: true, sound: false, ...l }; },
    async pass(ms: number) { for (const end = t + ms; t < end;) { t = Math.min(end, t + 30 * S); await k.now(true); } }, sleep(ms: number) { t += ms; },
    async sums() { const s = await k.seen(), by: Record<string, number> = {}; for (const [site, a, b] of s.all) by[site] = (by[site] ?? 0) + (b - a) / S; return by; },
  };
}
const a = 'films.example', b = 'work.example';

test('the name of a site is all that is kept of an address', () => {
  for (const [from, to] of Object.entries({ 'https://www.youtube.com/watch?v=x&t=3': 'youtube.com', 'https://m.youtube.com/': 'youtube.com', 'https://news.bbc.co.uk/1': 'bbc.co.uk', 'https://www.gov.uk/tax': 'gov.uk', 'https://meera:pw@example.com:8443/#a': 'example.com', 'https://docs.google.com/document/d/1': 'docs.google.com', 'https://www.google.com/search?q=x': 'google.com', 'https://meera.blogspot.com/': 'blogspot.com',
    'chrome://settings': undefined, 'file:///home/x': undefined, 'http://localhost:3000/': undefined, 'http://192.168.1.4/': undefined, 'http://[::1]/': undefined, 'http://printer/': undefined, 'http://nas.local/': undefined, 'about:blank': undefined, '': undefined })) assert.equal(siteOf(from), to, from);
});
test('a site counts from when it comes to the front until another one does', async () => { const c = await computer(); await c.see({ site: a }); await c.pass(10 * MIN); await c.see({ site: b }); await c.pass(5 * MIN); await c.see({}); await c.pass(5 * MIN); assert.deepEqual(await c.sums(), { [a]: 600, [b]: 300 }); });
test('two minutes without a touch end it, and the two minutes do not count', async () => { const c = await computer(); await c.see({ site: a }); await c.pass(12 * MIN); await c.see({ site: a, there: false }); await c.pass(60 * MIN); assert.deepEqual(await c.sums(), { [a]: 600 }); await c.see({ site: a }); await c.pass(MIN); assert.deepEqual(await c.sums(), { [a]: 660 }, 'and it goes on when somebody is back'); });
test('a film counts without a touch, ends with its sound, and a lock ends it though it plays', async () => {
  const c = await computer(); await c.see({ site: a, sound: true }); await c.see({ site: a, sound: true, there: false }); await c.pass(90 * MIN); await c.see({ site: a, there: false }); await c.pass(30 * MIN); assert.deepEqual(await c.sums(), { [a]: 5400 });
  await c.see({ site: a, sound: true }); await c.pass(MIN); await c.see({ site: a, sound: true, shut: true }); await c.pass(30 * MIN); assert.deepEqual(await c.sums(), { [a]: 5460 });
});
test('a change that nobody told of ends at the last look, and not when it was found', async () => { const c = await computer(); await c.see({ site: a }); await c.pass(5 * MIN); c.sleep(29 * S); c.quiet({}); await c.k.now(true); assert.deepEqual(await c.sums(), { [a]: 300 }); });
test('a computer that slept, a browser that was gone and a clock put back leave a gap', async () => {
  const c = await computer(); await c.see({ site: a }); await c.pass(5 * MIN); c.sleep(8 * 60 * MIN); await c.k.now(); await c.pass(MIN); assert.deepEqual(await c.sums(), { [a]: 360 });
  c.sleep(-60 * MIN); await c.k.now(); await c.pass(MIN); assert.deepEqual(await c.sums(), { [a]: 420 });
});
test('the script is stopped again and again, and a long read is one stretch', async () => { const c = await computer(); await c.see({ site: a }); for (let i = 0; i < 80; i++) { await c.pass(30 * S); c.restart(); } assert.deepEqual((await c.k.seen()).all, [[a, T0, T0 + 40 * MIN]]); });
test('two things in one moment do not write over each other, however slowly the disk answers', async () => {
  for (let n = 0; n < 40; n++) {
    const d = disk(), late = async (k: number) => { for (let i = 0; i < (n * 7 + k * 5) % 11; i++) await null; }; let t = T0, k = 0, here = a; const st = d.store, slow: Store = { get: async (...x) => { await late(++k); return st.get(...x); }, all: async () => { await late(++k); return st.all(); }, put: async (o) => { await late(++k); await st.put(o); }, drop: async (x) => { await late(++k); await st.drop(x); } };
    const kp = keeper(slow, async () => ({ site: here, there: true, sound: false }), () => t, () => 'pc'); await kp.answer({ v: 1, who: WHO, ask: 'begin' }); for (let m = 0; m < 2; m++) { t += 30 * S; await kp.now(true); }
    here = b; await Promise.all([kp.now(), kp.now(), kp.answer({ v: 1, who: WHO, ask: 'days', until: t }), kp.now()]); t += 30 * S; await Promise.all([kp.now(true), kp.now()]); assert.deepEqual((await kp.seen()).all, [[a, T0, T0 + MIN], [b, T0 + MIN, T0 + 90 * S]], `round ${n}`);
  }
});
test('dice: whatever happens, all sites together are never more than the time that passed, and no moment counts twice', async () => {
  let seed = 20261227; const roll = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 2 ** 32) * n); }; let counted = 0;
  for (let life = 0; life < 150; life++) {
    const c = await computer(); let passed = 0;
    for (let i = 0; i < 60; i++) { const site = [a, b, undefined][roll(3)], ms = roll(4 * MIN); await c.see({ ...(site ? { site } : {}), there: roll(4) > 0, sound: roll(3) === 0, ...(roll(9) ? {} : { shut: true as const }) }); if (roll(6)) await c.pass(ms); else c.sleep(ms * 20); passed += roll(1) + ms; if (!roll(4)) c.restart(); if (!roll(8)) await c.ask({ ask: 'days', until: c.now() - roll(MIN * 9) }); if (!roll(20)) await c.k.pause(!!roll(2)); }
    const all = (await c.k.seen()).all, sum = all.reduce((n, [, x, y]) => n + y - x, 0); assert.ok(sum <= passed, `life ${life}: ${sum} of ${passed}`); counted += sum; for (const [i, x] of all.entries()) assert.ok(x[2] >= x[1] && (!i || x[1] >= all[i - 1][2]), `life ${life}, stretch ${i}`);
  }
  assert.ok(counted > 100 * MIN, 'and something was counted at all');
});
test('nothing is counted before somebody connects, and only those records get it', async () => {
  const c = await computer(false); await c.see({ site: a }); await c.pass(10 * MIN); assert.equal(c.d.at.size, 0); assert.deepEqual(await c.ask({ ask: 'days', until: c.now() }), { v: 1, is: 'ask' });
  await c.ask({ ask: 'begin' }); await c.pass(10 * MIN); await c.see({ site: b }); const other = 'somebody-elses-name'; for (const q of [{ ask: 'days', until: c.now() }, { ask: 'forget', until: c.now() }, { ask: 'stop' }, { ask: 'there' }, { ask: 'tell', words: {}, work: [] }]) assert.deepEqual(await c.ask(q, other), { v: 1, is: 'ask' }, q.ask);
  assert.deepEqual((await c.sums())[a], 600, 'and nothing of it is gone'); await c.ask({ ask: 'begin' }, other); assert.deepEqual((await c.ask({ ask: 'days', until: c.now() }, other))?.all, [], 'who connects anew gets nothing of the one before');
});
test('a day is there until Vidura has it, and what came after stays', async () => {
  const c = await computer(); await c.see({ site: a }); await c.pass(20 * MIN); const cut = T0 + 15 * MIN, first = await c.ask({ ask: 'days', until: cut }), again = await c.ask({ ask: 'days', until: cut }); assert.deepEqual(first, again, 'asked twice it is the same');
  assert.ok(first!.all!.some(([, x, y]) => x === T0 && y >= cut)); await c.ask({ ask: 'forget', until: cut }); const s = await c.sums(); assert.equal(s[a], 300); assert.equal((await c.ask({ ask: 'days', until: cut }))?.since, cut);
});
test('after fourteen days it goes, fetched or not', async () => { const c = await computer(); await c.see({ site: a }); await c.pass(MIN); await c.see({}); c.sleep(13 * DAY); await c.k.now(); assert.deepEqual(await c.sums(), { [a]: 60 }); c.sleep(DAY); await c.k.now(); assert.deepEqual(await c.sums(), {}); assert.ok(![...c.d.at.keys()].some((k) => k.startsWith('d:'))); });
test('turned off in Vidura it stops and what waited is gone; a pause is a gap of an hour', async () => {
  const c = await computer(); await c.see({ site: a }); await c.pass(MIN); await c.k.pause(true); await c.pass(59 * MIN); assert.deepEqual(await c.sums(), { [a]: 60 }); assert.ok((await c.k.seen()).paused); await c.pass(3 * MIN); assert.deepEqual(await c.sums(), { [a]: 180 });
  await c.ask({ ask: 'stop' }); await c.pass(9 * MIN); assert.deepEqual(await c.sums(), {}); assert.equal((await c.k.seen()).on, false);
});
test('what is no question of ours gets no answer and changes nothing', async () => { const c = await computer(); const was = JSON.stringify([...c.d.at]); for (const q of [null, 'days', {}, { v: 2, who: WHO, ask: 'days', until: 1 }, { v: 1, who: 'short', ask: 'stop' }, { v: 1, who: WHO, ask: 'days' }, { v: 1, who: WHO, ask: 'forget', until: '9' }, { v: 1, who: WHO, ask: 'tell', words: [], work: [] }, { v: 1, who: WHO, ask: 'whose' }]) assert.equal(await c.k.answer(q), undefined); assert.equal(JSON.stringify([...c.d.at]), was); });
test('the small window: the sentence, the two groups, and nothing that does not count', () => {
  const s = (site: string, from: number, m: number): [string, number, number] => [site, T0 + from * MIN, T0 + (from + m) * MIN], all = [s('youtube.com', 0, 48), s('reddit.com', 60, 22), s('docs.google.com', 100, 150), s('github.com', 260, 95), s('bank.example', 400, 30)], day = [T0, T0 + DAY] as const;
  const t = today({ on: true, all, told: { words: {}, work: [[T0, T0 + 480 * MIN]] } }, ...day); assert.equal(t.line, 'YouTube had 48 minutes of your workday.'); assert.deepEqual(t.groups.map((g) => [g.word, long(g.ms), g.sites.map((x) => `${x.site} ${long(x.ms)}`)]), [['takes', '1h 10m', ['youtube.com 48m', 'reddit.com 22m']], ['useful', '4h 05m', ['docs.google.com 2h 30m', 'github.com 1h 35m']]]);
  assert.equal(today({ on: true, all, told: { words: {}, work: [] } }, ...day).line, 'YouTube had 48 minutes today.', 'the hours of work are not known'); assert.equal(today({ on: true, all, told: { words: { 'youtube.com': 'useful' }, work: [] } }, ...day).line, 'Reddit had 22 minutes today.', 'their own word goes before our guess');
  // K1, 27 December: two sites of 35 and 26 seconds, and the window said that nothing was counted (#193).
  const few: [string, number, number][] = [['one.example', T0, T0 + 35_000], ['two.example', T0 + 40_000, T0 + 66_000]], told = { words: {}, work: [] }; assert.equal(today({ on: true, all: few.slice(0, 1), told }, ...day).line, 'Less than a minute today, none of it on sites that take your time.'); assert.equal(today({ on: true, all: few, told }, ...day).line, '1 minute today, none of it on sites that take your time.');
  const u = today({ on: true, all: [['youtube.com', T0, T0 + 35_000]], told }, ...day); assert.equal(u.line, 'YouTube had less than a minute today.'); assert.equal(long(u.groups[0].ms), '<1m');
  assert.equal(today({ on: true, all: [], told: { words: {}, work: [] } }, ...day).line, 'Nothing counted yet today.');
});
