// A tablet on two devices, in every order that a person can bring about: marked, taken back, brought back, and the devices meet. It is taken as long as one mark stands, on both devices, and then nothing rings: whichever of two medicines stays, and where it was told once and both devices had it before (#166). And what is said about an Undo is so.
// By dice this was not enough: on 26 December a fault needed six steps of one device in one order, and four thousand random lives did not meet it. All orders of six steps are 432.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orders, read, type Step, words } from './orders.ts';
import { D, DAILY, hours, names, rings, tick, town } from './town.ts';

type Way = 0 | 1 | 'once';
const WAYS: Way[] = [0, 1, 'once'];
/** Undefined when it is right. `first`: which of the two medicines stays when they become one, or `once`: there is one, and the devices were linked when it was told. */
async function play(steps: Step[], first: Way): Promise<string | undefined> {
  const t = await town(), marks: { d: number; change: string; back?: string }[] = []; let linked = first === 'once'; t.at(`${D}T10:00`);
  if (first === 'once') { await t.say(0, DAILY); await t.link(); } else { const of = names(t, first); for (const i of [0, 1]) await t.say(i, DAILY, undefined, of[i]); } t.at(`${D}T20:05`);
  const meet = async () => { if (linked) return t.meet(); linked = true; return t.link(); }, open = (i: number) => t.e[i].store.between(D, D).filter((h) => h.slot).map((h) => h.state);
  try {
    for (const { d, act } of steps) {
      if (act === 'meet') await meet(); else if (act === 'tick') { assert.deepEqual(open(d), ['planned'], 'there is nothing to mark'); marks.push({ d, change: await tick(t.e[d], D) }); }
      else {
        const x = marks.findLast((y) => y.d === d && !y.back === (act === 'undo')); if (!x) return undefined;      // nothing was brought back before, so there is nothing to take away: a shorter order says the same
        const done = await t.e[d].run({ do: 'undo', change: x.back ?? x.change }); assert.ok(done.ok, `${act} was refused`);
        // Where it was marked anew meanwhile on that very device, nothing is brought back, and the person is told so: it is one tablet with one mark, and whoever takes that one back means the tablet (K1, #100).
        const anew = act === 'redo' && marks.some((y) => y.d === d && !y.back); if (act === 'undo') x.back = done.change; else if (!anew) x.back = undefined;
        // It says that the tablet was left as it was where that is so, and nowhere else: another mark still stands on this device, or nothing was brought back.
        assert.equal(/except Metformin/.test(done.line ?? ''), act === 'undo' ? open(d)[0] === 'done' : anew, `${act}${d} said “${done.line ?? ''}”, and it is ${open(d)[0]}`);
      }
    }
    if (!linked) await meet(); await meet(); const taken = marks.some((y) => !y.back);
    for (const [i, e] of t.e.entries()) { assert.equal(hours(e).length, 1, 'it is one medicine'); assert.deepEqual(open(i), [taken ? 'done' : 'planned'], `device ${i}`); assert.equal((await rings(e, D)).length, taken ? 0 : 2, `what rings on device ${i}`); }
  } catch (e) { return `${words(steps)}, ${first === 'once' ? 'told once' : `medicine ${first}`}: ${(e as Error).message.replace(/\s+/g, ' ')}`; } finally { t.stop(); }
}
// DEEP: how many steps. Four in each check, seven once a day (tools/safe/lives.ts). SHARE=1/4: the second of four processes.
const DEEP = Number(process.env.DEEP ?? 4), [share, of] = (process.env.SHARE ?? '0/1').split('/').map(Number);
test('every order of marks, undos and meetings, up to so many steps: taken as long as one mark stands', async () => {
  const all = orders(DEEP).filter((_, i) => i % of === share), wrong: string[] = []; for (const steps of all) for (const first of WAYS) { const w = await play(steps, first); if (w) wrong.push(w); }
  console.log(`   ${all.length} orders of up to ${DEEP} steps`); assert.deepEqual(wrong, []);
});
test('the orders that went wrong on 26 December', async () => {
  for (const w of ['tick0 tick1 undo1 undo0', 'tick0 tick1 undo0 undo1', 'tick0 tick1 meet undo1', 'tick0 tick1 meet undo0', 'tick0 undo0 meet tick1 meet redo0 undo1', 'tick0 undo0 meet tick1 meet undo1 redo0', 'tick0 undo0 tick1 undo1 meet redo0', 'tick0 undo0 tick0 meet redo0', 'tick0 undo0 tick0 undo0 meet redo0 redo0', 'tick0 tick1 undo0 undo1 meet tick0 redo0', 'tick0 tick1 undo0 tick0 undo1 meet undo0', 'tick0 undo0 tick0 undo0 redo0 redo0', 'tick0 undo0 tick0 undo0 meet redo0', 'tick0 undo0 tick0 meet undo0 redo0', 'tick0 undo0 meet tick0 redo0 undo0', 'tick0 undo0 tick0 redo0 undo0']) for (const first of WAYS) assert.equal(await play(read(w), first), undefined);
});
test('all of them are there: counted, and with the one of that night', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => orders(n).length), [1, 4, 12, 39, 127, 432]); assert.ok(orders(6).some((s) => words(s) === 'tick0 undo0 tick0 undo0 meet redo0'));
});
