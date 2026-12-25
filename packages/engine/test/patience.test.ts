// When is an answer of the browser about its own store late, and when is it lost? Only a lost one is worth a new thread (decision 173).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patient } from '../src/patience.ts';

/** A browser by hand. `awake`: does it answer the small question at once? Patience is ten seconds. */
function browser(awake: boolean, held: string[] = []) {
  let now = 0, look: (() => void) | undefined, every = 0; const seen: string[] = [], late: (() => void)[] = [], b = { awake, held };
  const p = patient({ patience: 10_000, now: () => now, query: () => new Promise((yes) => { const say = () => { yes({ held: b.held.map((name) => ({ name })) }); }; if (b.awake) say(); else late.push(say); }), every: (ms, f) => { every = ms; look = f; return () => { look = undefined; }; }, lost: () => { seen.push(`lost ${now / 1000}`); }, waiting: () => { seen.push(`waiting ${now / 1000}`); } });
  return { p, seen, b, ticks: () => !!look, wake() { b.awake = true; for (const f of late.splice(0)) f(); }, async pass(seconds: number) { for (const end = now + seconds * 1000; now < end;) { now += every || 1000; look?.(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); } } };
}
const never = <T>() => new Promise<T>(() => {});
test('another question is answered and this one is not: it is lost, and that is said once', async () => {
  const x = browser(true); void x.p.asked(never()); await x.pass(9); assert.deepEqual(x.seen, []); await x.pass(60); assert.equal(x.seen.length, 1); const at = Number(x.seen.join().replace('lost ', '')); assert.ok(at >= 12 && at <= 16, x.seen[0]);
});
test('a browser that answers nothing is only busy: it is waited for, and somebody who looks is told', async () => {
  const x = browser(false); let yes = (_: string) => {}; const got = x.p.asked(new Promise<string>((r) => { yes = r; })); await x.pass(50); assert.equal(x.seen.length, 1); assert.match(x.seen[0], /^waiting 1[2-5]/); yes('here'); x.wake(); assert.equal(await got, 'here'); await x.pass(60); assert.equal(x.seen.length, 1, 'nothing was given up'); assert.equal(x.ticks(), false, 'and nothing ticks any more');
});
test('it wakes and has forgotten the first question: then that one is lost', async () => { const x = browser(false); void x.p.asked(never()); await x.pass(30); x.wake(); await x.pass(5); assert.match(x.seen.at(-1)!, /^lost 3/); });
test('a minute of silence to everything: a new thread is tried at last', async () => { const x = browser(false); void x.p.asked(never()); await x.pass(200); assert.match(x.seen.at(-1)!, /^lost 6/); });
test('a lock that another window has is waited for without end, and one that nobody has is lost', async () => {
  const x = browser(true, ['ours']), given = x.p.lock('ours'); await x.pass(600); assert.deepEqual(x.seen, []); given(); await x.pass(60); assert.deepEqual(x.seen, []);
  const y = browser(true, ['theirs']); y.p.lock('ours'); await y.pass(20); assert.match(y.seen[0], /^lost 1/);
});
test('many slow questions, one after the other, are not one that is lost', async () => { const x = browser(true); for (let i = 0; i < 10; i++) { let yes = () => {}; const one = x.p.asked(new Promise<void>((r) => { yes = r; })); await x.pass(8); yes(); await one; } assert.deepEqual(x.seen, []); });
