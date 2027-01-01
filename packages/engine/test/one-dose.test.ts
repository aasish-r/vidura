// The same dose told on two devices that had not met: one tablet has one mark, on both. What the model says is invented here. Invented people.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Done } from '../../assistant/src/acting.ts';
import { EVENED } from '@vidura/core';
import { newLinkSecret } from '@vidura/crypto';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import * as fc from 'fast-check';
import { createEngine, type Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { replyOf } from '../src/reply.ts';
import { meeting } from './meeting.ts';

const D = '2026-12-17', N = '2026-12-18', MET = 'Metformin, 500 mg', open: (() => void)[] = []; after(() => { for (const stop of open) stop(); });
/** Two linked devices, on the day at nine, and one medicine that both know: Metformin at these hours, or one for when it is needed. */
async function two(times: string[] | 'needed' | 'none' = ['08:00'], n = 2, from = '09:00') {
  const t = { time: Date.parse(`${D}T${from}:00+05:30`) }, server = new MemoryServer(() => t.time), m = meeting(); let next: unknown = { acts: [], sure: true };
  const all = await Promise.all(Array.from({ length: n }, async () => {
    const d = { cut: false } as { e: Host; cut: boolean; v: Awaited<ReturnType<Host['vault']>> }, kept = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (kept.get(w) ?? null) as never, save: async (w, s) => { kept.set(w, s); } };
    d.e = createEngine({ clock: () => ++t.time, random: (x) => crypto.getRandomValues(new Uint8Array(x)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'act' ? { ok: true, out: next } : { ok: false, why: 'late' }) as never }); await d.e.run({ do: 'connect', source: 'model', on: true });
    d.v = await d.e.vault({ seeds, host: 'app.example', clockwork: { now: () => t.time, random: () => 0.5, after: () => 0, cancel: () => {} }, wait: m.waits(), transport: server.transport((call, _, later) => { m.heard(call, later); if (d.cut) throw new Offline('cut'); }) }); open.push(() => d.e.stop()); return d;
  }));
  const go = async (d: (typeof all)[number]) => { await d.v.go(); await d.e.idle(); await new Promise((yes) => { setTimeout(yes, 1); }); }, cut = () => { for (const d of all) d.cut = true; };
  const meet = async (who = [...all.keys()]) => { const of = who.map((i) => all[i]); for (const d of of) d.cut = false; for (let i = 0; i < 4; i++) for (const d of of) await go(d); for (const d of of) assert.equal(d.e.store.face(), of[0].e.store.face(), 'the same records on both'); };
  await all[0].v.account.begin(server.invite()); await go(all[0]); await all[0].v.account.newPaper(); await all[0].v.account.wroteDown(); for (const d of all.slice(1)) { const s = newLinkSecret(), [old, fresh] = await Promise.all([all[0].v.account.linkOther(s), d.v.account.linkHere(s)]); await Promise.all([old.letIn(), fresh.come()]); }
  const at = (s: string) => { t.time = Math.max(t.time, Date.parse(`${s}:00+05:30`)); for (const d of all) d.e.tick(); };
  const say = async (i: number, text: string, acts: Partial<Done>[]) => {
    next = { acts, sure: true }; const { e } = all[i], { id } = await e.say(text); await e.idle(); 
    const r = await e.once('turn', { id }); assert.equal(r.state, 'done', r.line); return replyOf(e.store.get(id) as never)!.change as string;
  };
  const undo = async (i: number, change: string) => { const d = await all[i].e.run({ do: 'undo', change }); assert.ok(d.ok); return d; };
  /** Every mark of that day as it stands on this device: its hour, and "tick" where it is one of the rule's. */
  const marks = (i: number, day = D) => all[i].e.store.between(day, day).filter((h) => h.act === 'do' && h.state === 'done').map((h) => `${h.when.start?.slice(11) ?? 'no hour'}${h.slot ? ' tick' : ''}`).sort(), both = (want: string[], why = '', day = D) => { for (const i of all.keys()) assert.deepEqual(marks(i, day), want, `${why}, device ${i + 1}`); };
  if (times === 'needed') await say(0, 'Dolo 650, only when it hurts', [{ do: 'task', medicine: 'yes', name: 'Dolo 650', needed: true }]); else if (times !== 'none') await say(0, `Metformin every day at ${times.join(' and ')}`, [{ do: 'task', medicine: 'yes', name: 'Metformin', dose: '500 mg', times: times as never }]); await meet(); cut();
  return { e: all.map((d) => d.e), at, say, undo, meet, cut, marks, both, t };
}
const took = (time?: string, more: Partial<Done> = {}): Partial<Done>[] => [{ do: 'done', medicine: 'yes', id: 'M1', ...(time ? { time: time as never } : {}), ...more }];

test('on the day the medicine was begun, the same dose told on two devices apart stands there once, on both', async () => {
  for (const [a, b, want] of [['08:10', '08:10', '08:10'], [undefined, undefined, 'no hour'], ['08:10', undefined, '08:10'], [undefined, '08:10', '08:10']] as const) {
    const l = await two(); await l.say(0, 'I took my Metformin', took(a)); l.at(`${D}T09:40`); await l.say(1, 'I took my Metformin', took(b)); assert.equal(l.marks(0).length + l.marks(1).length, 2); await l.meet(); l.both([want], `${a}, ${b}`);
    assert.equal((await l.e[1].once('day', { day: D })).above.filter((r) => 'name' in r && r.name === MET).length, 1, 'the day shows it once');
  }
});
test('on a later day it is one tick, whichever hours were told', async () => {
  for (const [a, b] of [['08:10', '08:10'], [undefined, undefined], ['08:10', '08:20']] as const) { const l = await two(); l.at(`${N}T09:30`); await l.say(0, 'took it', took(a)); l.at(`${N}T09:40`); await l.say(1, 'took it', took(b)); await l.meet(); for (const i of [0, 1]) assert.equal(l.marks(i, N).length, 1, `${a}, ${b}`); }
});
test('one for when it is needed: the same minute is one tablet, and two minutes are two', async () => {
  const l = await two('needed'); await l.say(0, 'Dolo at 8:10', took('08:10')); await l.say(1, 'Dolo at 8:10', took('08:10')); await l.say(1, 'and one at 8:50', took('08:50')); await l.meet(); l.both(['08:10', '08:50']);
  const k = await two('needed'); await k.say(0, 'took a Dolo', took()); k.at(`${D}T09:40`); await k.say(1, 'took a Dolo', took()); await k.meet(); for (const i of [0, 1]) assert.equal(k.marks(i).length, 2, 'nobody can know whether that was one');
});
test('in any doubt there are two: another hour, a medicine with two hours a day, two that one device told, and one more that was told after the first was heard of', async () => {
  const l = await two(); await l.say(0, 'at 8:10', took('08:10')); await l.say(1, 'at 8:30', took('08:30')); await l.meet(); l.both(['08:10', '08:30']);
  const k = await two(['07:00', '08:00']); await k.say(0, 'took it', took()); await k.say(1, 'took it', took()); await k.meet(); k.both(['no hour', 'no hour'], 'which of the two hours, nobody can know');
  for (const [a, b] of [[1, 2], [2, 1], [2, 2]]) { const o = await two(); for (const [i, n] of [a, b].entries()) for (let j = 0; j < n; j++) await o.say(i, 'at 8:10', took('08:10')); await o.meet(); o.both(['08:10', '08:10'], `${a} and ${b}`); }
  // Which record stands is up to its id, and that is chance. So it is tried until the one that was told alone has the lowest: then both of the other device could be taken for it.
  for (let i = 0, lowest = false; !lowest; i++) { assert.ok(i < 40, 'chance never made it the lowest'); const o = await two(), ids = [0, 1, 1].map(() => ''); for (const [j, d] of [0, 1, 1].entries()) { await o.say(d, 'at 8:10', took('08:10')); ids[j] = o.e[d].store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done' && !ids.includes(x.id))[0].id; } lowest = ids[0] < ids[1] && ids[0] < ids[2]; await o.meet(); o.both(['08:10', '08:10'], 'one and two, whichever stands'); }
  const h = await two(); await h.say(0, 'took it', took()); await h.meet(); h.at(`${D}T09:40`); await h.say(1, 'took it', took()); await h.meet(); h.both(['09:40', 'no hour'], 'told again, knowing of the first');
});
test('one without its hour, then the devices meet, then both tell the one of 08:40 apart: that one was no other telling of the first, so there are two', async () => {
  for (const [a, b] of [[1, 0], [0, 1]]) { const l = await two(); await l.say(0, 'took it', took()); await l.meet(); l.cut(); for (const i of [a, b]) await l.say(i, 'at 8:40', took('08:40')); await l.meet(); l.both(['08:40', 'no hour'], `${a} first`); await l.meet(); l.both(['08:40', 'no hour'], 'and it stays so'); }
});
test('a dose that was left out is no dose that was taken', async () => {
  const l = await two(), left: Partial<Done>[] = [{ do: 'drop', medicine: 'yes', kind: 'missed', id: 'M1' }]; await l.say(0, 'missed it', left); await l.say(1, 'took it', took()); await l.meet(); for (const i of [0, 1]) assert.equal(l.marks(i).length, 2);
  const k = await two(); for (const i of [0, 1]) await k.say(i, 'missed it', left); await k.meet(); for (const i of [0, 1]) assert.equal(k.marks(i).length, 1);
});
test('told where it was ticked on the other device already: the tick stands, and nothing beside it', async () => {
  const l = await two(); l.at(`${N}T09:30`); await l.say(0, 'at 8:10', took('08:10')); await l.meet(); await l.say(1, 'I took my Metformin at 8:10', took('08:10')); await l.meet(); l.both(['08:10 tick'], '', N);
});
test('the medicine itself was told on both while apart, on one before its hour and on the other after it: the dose is the tick of the first, once', async () => {
  for (const time of ['08:10', undefined]) for (const first of [0, 1]) {
    const l = await two('none', 2, '07:00'), set: Partial<Done>[] = [{ do: 'task', medicine: 'yes', name: 'Metformin', dose: '500 mg', times: ['08:00' as never] }]; await l.say(first, 'Metformin at 8', set); l.at(`${D}T09:00`); await l.say(1 - first, 'Metformin at 8', set);
    const ticked = await l.say(first, 'took it', took(time)); await l.say(1 - first, 'took it', took(time)); await l.meet(); l.both([`${time ?? '09:00'} tick`], `${time}, ${first}`);
    // The tick is taken back, and the other device had told the dose too: its record is there again, so nobody takes it for a dose that nobody told.
    const u = await l.undo(first, ticked); assert.match(u.line ?? '', /except Metformin, 500 mg/); await l.meet(); l.both([time ?? 'no hour'], `taken back, ${time}, ${first}`);
  }
});
test('the medicine was told on both while apart, on one before its hour and on the other after it, and only the second heard that it was taken: nothing rings for it any more, and an Undo of that lets it ring again', async () => {
  const left = async (e: Host) => (await new Promise<Agenda>((yes) => { e.agenda(yes); })).entries.filter((x) => x.about?.startsWith(`dose@${D}`)).length, set: Partial<Done>[] = [{ do: 'task', medicine: 'yes', name: 'Metformin', dose: '500 mg', times: ['08:00' as never] }];
  for (const first of [0, 1]) for (const time of ['08:05', undefined]) {
    const l = await two('none', 2, '07:00'), why = `${first}, ${time}`; await l.say(first, 'Metformin at 8', set); l.at(`${D}T08:03`); await l.say(1 - first, 'Metformin at 8', set); l.at(`${D}T08:10`); const took1 = await l.say(1 - first, 'took it', took(time)); assert.equal(await left(l.e[first]), 2, 'both rings stand there');
    await l.meet(); for (const e of l.e) assert.equal(await left(e), 0, why); await l.undo(1 - first, took1); await l.meet(); for (const e of l.e) assert.equal(await left(e), 2, `taken back, ${why}`);
  }
  // One more that was taken in the evening of a medicine with two hours a day is not known to be this one, so it rings.
  const k = await two('none', 2, '07:00'), twice: Partial<Done>[] = [{ do: 'task', medicine: 'yes', name: 'Metformin', dose: '500 mg', times: ['08:00' as never, '20:00' as never] }]; await k.say(0, 'Metformin at 8 and 8', twice); k.at(`${D}T08:03`); await k.say(1, 'Metformin at 8 and 8', twice); k.at(`${D}T08:10`); await k.say(1, 'took it', took('08:05')); await k.meet(); for (const e of k.e) assert.equal(await left(e), 4, 'in doubt it rings');
  const m = await two('none', 2, '07:00'); await m.say(0, 'Metformin at 8', set); m.at(`${D}T08:03`); await m.say(1, 'Metformin at 8', set); m.at(`${D}T08:10`); await m.say(1, 'missed it', [{ do: 'drop', medicine: 'yes', kind: 'missed', id: 'M1' }]); await m.meet(); for (const e of m.e) assert.equal(await left(e), 2, 'left out is not taken');
});
test('taken back on one device it still stands, because the other one told it too, and the person hears so. Taken back on both it is gone, and an Undo of that brings it back', async () => {
  for (const first of [0, 1]) for (const time of ['08:10', undefined]) {
    const l = await two(), says = [await l.say(0, 'took it', took(time)), await l.say(1, 'took it', took(time))], want = time ?? 'no hour', why = `${first}, ${want}`; await l.meet();
    const u = await l.undo(first, says[first]); assert.equal(u.line, `I put it back, except ${MET}, changed since then.`, why); assert.deepEqual(l.marks(first), [want], `at once, ${why}`); await l.meet(); l.both([want], why);
    const v = await l.undo(1 - first, says[1 - first]); assert.equal(v.line, undefined, why); await l.meet(); l.both([], why); await l.undo(1 - first, v.change!); await l.meet(); l.both([want], `brought back, ${why}`);
  }
});
test('taken back on one before the two have met: what the other one told stands', async () => {
  for (const first of [0, 1]) { const l = await two(), says = [await l.say(0, 'at 8:10', took('08:10')), await l.say(1, 'at 8:10', took('08:10'))]; await l.undo(first, says[first]); await l.meet(); l.both(['08:10']); }
});
test('taken back where it was told, while the other device had told it too, taken the first one off for that, and taken its own back: it is gone on both, one more that is told is one, and an Undo of the Undo brings it back', async () => {
  // Which of the two is taken off is up to their ids, and that is chance. So it is tried until it was the first one, and then the second device puts it up again without having heard that it was taken back.
  for (const then of ['nothing', 'again', 'back', 'back apart', 'back after'] as const) for (let i = 0, off = false; !off; i++) {
    assert.ok(i < 40, 'chance never took it off'); const l = await two('needed'), e = l.e[1], a = await l.say(0, 'at 8:10', took('08:10')); await l.meet(); l.cut(); const [h] = e.store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done');
    const u = (await l.undo(0, a)).change!, b = await l.say(1, 'at 8:10', took('08:10')); await l.e[1].idle(); off = e.store.isOff(h.id); await l.undo(1, b); if (!off) continue; assert.deepEqual(l.marks(1), ['08:10'], 'it has not heard of the Undo, so there the first one stands');
    if (then === 'again') await l.say(0, 'at 8:10', took('08:10')); if (then === 'back apart') await l.undo(0, u); await l.meet(); l.both(then === 'again' || then === 'back apart' ? ['08:10'] : [], then); await l.meet(); l.both(then === 'again' || then === 'back apart' ? ['08:10'] : [], `${then}, and it stays so`);
    if (then === 'back') { await l.undo(0, u); await l.meet(); l.both(['08:10'], then); }
    // Brought back on a device that had not heard what was settled meanwhile, and told on the other once more.
    if (then === 'back after') { l.cut(); await l.undo(0, u); await l.say(1, 'at 8:10', took('08:10')); await l.meet(); l.both(['08:10'], then); await l.meet(); l.both(['08:10'], `${then}, and it stays so`); }
  }
});
test('put to another hour or taken away by hand after they have met, that is the one tablet, and the other record does not come back', async () => {
  for (const how of ['hour', 'gone'] as const) {
    const l = await two(); for (const i of [0, 1]) await l.say(i, 'at 8:10', took('08:10')); await l.meet(); const e = l.e[0], [h] = e.store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done');
    e.change(() => e.store.commit('me', [how === 'gone' ? { id: h.id, gone: true } : { ...h, when: { day: D, start: `${D}T08:40` } }])); await l.meet(); l.both(how === 'gone' ? [] : ['08:40'], how);
  }
});
test('the Undo, or the deletion, is taken back on a device that is away, while the other one hears only of the first and settles that later: the dose stands on both', async () => {
  for (const how of ['undo', 'hand'] as const) for (let i = 0, off = false; !off; i++) {
    assert.ok(i < 40, 'chance never took it off'); const l = await two('needed'), [e0, e] = l.e, a = await l.say(0, 'at 8:10', took('08:10')); await l.meet(); l.cut(); const [h] = e.store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done');
    const gone = how === 'undo' ? (await l.undo(0, a)).change! : e0.change(() => e0.store.commit('me', [{ id: h.id, gone: true }])).at, b = await l.say(1, 'at 8:10', took('08:10')); await e.idle(); off = e.store.isOff(h.id); await l.undo(1, b); if (!off) continue;
    await l.meet([0]); l.cut(); await l.undo(0, gone); l.at(`${D}T09:30`); await l.meet([1]); assert.deepEqual(l.marks(1), [], 'it has heard of the first'); await l.meet(); l.both(['08:10'], how); await l.meet(); l.both(['08:10'], `${how}, and it stays so`);
  }
});
test('put to another hour on a device that had not heard that it was one: what was put there is not lost', async () => {
  // The record that a third device knows is the one that is taken off, in one try of two: the lower id stays. So it is tried until it was.
  for (let i = 0, done = 0; done < 2; i++) {
    assert.ok(i < 40, 'chance never took it off'); const l = await two('needed', 3), e = l.e[2]; await l.say(0, 'at 8:10', took('08:10')); await l.meet(); l.cut(); const [h] = e.store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done');
    await l.say(1, 'at 8:10', took('08:10')); e.change(() => e.store.commit('me', [{ ...h, when: { day: D, start: `${D}T08:40` } }])); await l.meet([0, 1]); assert.deepEqual(l.marks(0), ['08:10']); if (!l.e[0].store.isOff(h.id)) continue; done++;
    await l.meet(); l.both(['08:10', '08:40']);
  }
});
test('deleted by hand where it was told, while the other device had told it too, taken the first one off for that, and taken its own back: it stays deleted, and an Undo brings it back', async () => {
  for (const then of ['nothing', 'back', 'back apart'] as const) for (let i = 0, off = false; !off; i++) {
    assert.ok(i < 40, 'chance never took it off'); const l = await two('needed'), [e0, e] = l.e; await l.say(0, 'at 8:10', took('08:10')); await l.meet(); l.cut(); const [h] = e.store.between(D, D).filter((x) => x.act === 'do' && x.state === 'done');
    const gone = e0.change(() => e0.store.commit('me', [{ id: h.id, gone: true }])), b = await l.say(1, 'at 8:10', took('08:10')); await e.idle(); off = e.store.isOff(h.id); await l.undo(1, b); if (!off) continue;
    if (then === 'back apart') await l.undo(0, gone.at); await l.meet(); l.both(then === 'back apart' ? ['08:10'] : [], then); await l.meet(); l.both(then === 'back apart' ? ['08:10'] : [], `${then}, and it stays so`);
    // The version before this one would take it for its own doing, put the dose up again, and the two would write for ever. So it is not written as something that was evened out.
    if (then !== 'back apart') for (const x of l.e) assert.notEqual(x.store.history.get(x.store.wrote(h.id, 'gone')!)?.say, EVENED);
    if (then === 'back') { await l.undo(0, gone.at); await l.meet(); l.both(['08:10'], then); await l.meet(); l.both(['08:10'], `${then}, and it stays so`); }
  }
});
test('forgotten on one device, the other record of it goes too, and its name with it', async () => {
  const l = await two('needed'); for (const i of [0, 1]) await l.say(i, 'at 8:10', took('08:10')); await l.meet(); const all = [...l.e[0].store.recs.values()].filter((r) => 'act' in r && r.act === 'do' && r.effects.some((x) => x.unit === 'dose')), [h] = all.filter((r) => !r.gone); assert.equal(all.length, 2);
  assert.ok((await l.e[0].run({ do: 'forget', id: h.id })).ok); await l.meet(); for (const e of l.e) for (const r of all) assert.ok(e.store.forgotten.has(r.id)); l.both([]);
});
test('dice: whoever tells, takes back and meets when, there are as many of one minute as one device has told, and never fewer', async () => {
  const step = fc.record({ d: fc.nat(2), act: fc.constantFrom('tell', 'tell', 'undo', 'redo', 'meet', 'cut', 'some'), at: fc.constantFrom('08:10', '08:40') });
  // Half of the tries begin with a dose that all have heard of, and then mostly tell the same minute and take back: what went wrong there was met by the even dice once in some hundred tries.
  const known = fc.array(fc.record({ d: fc.nat(2), act: fc.constantFrom('tell', 'tell', 'tell', 'undo', 'undo', 'undo', 'undo', 'redo', 'redo', 'meet', 'pair'), at: fc.constantFrom('08:10', '08:10', '08:10', '08:10', '08:40') }), { minLength: 5, maxLength: 11, size: 'max' }).map((x) => [{ d: 0, act: 'tell', at: '08:10' }, { d: 0, act: 'meet', at: '08:10' }, ...x]);
  await fc.assert(fc.asyncProperty(fc.oneof(fc.array(step, { minLength: 3, maxLength: 10 }), known), fc.boolean(), fc.constantFrom(2, 3), async (steps, needed, n0) => {
    const l = await two(needed ? 'needed' : ['08:00'], n0), all: { d: number; at: string; change: string; back?: string }[] = []; let n = 0;
    for (const x of steps) {
      const s = { ...x, d: x.d % n0 };
      if (s.act === 'tell') all.push({ d: s.d, at: s.at, change: await l.say(s.d, `at ${s.at}`, took(s.at)) }); else if (s.act === 'some') { l.at(`${D}T09:${String(++n + 10)}`); all.push({ d: s.d, at: 'some', change: await l.say(s.d, 'took it', took()) }); } else if (s.act === 'meet') { await l.meet(); l.cut(); } else if (s.act === 'pair') { await l.meet([0, 1, 2].filter((i) => i < n0 && (n0 < 3 || i !== s.d))); l.cut(); }
      else if (s.act === 'undo') { const x = all.findLast((y) => y.d === s.d && !y.back); if (x) x.back = (await l.undo(s.d, x.change)).change!; } else if (s.act === 'redo') { const x = all.findLast((y) => y.d === s.d && y.back); if (x) { await l.undo(s.d, x.back!); delete x.back; } }
    }
    const some = all.some((x) => x.at === 'some'), live = all.filter((x) => !x.back), most = Math.max(...[0, 1, 2].map((d) => live.filter((x) => x.d === d).length));
    // One without an hour may be one of the others, so only the least and the most of them are known, and that all devices agree.
    await l.meet(); if (some) { const has = l.marks(0); assert.ok(has.length >= most && has.length <= live.length, `${`${n0} ${JSON.stringify(steps)}`}: ${has.join()}`); l.both(has); await l.meet(); l.both(has, 'and it stays so'); return; }
    const want = ['08:10', '08:40'].flatMap((at) => Array.from({ length: Math.max(...[0, 1, 2].map((d) => all.filter((x) => x.d === d && x.at === at && !x.back).length)) }, () => at)); l.both(want, `${n0} ${JSON.stringify(steps)}`); await l.meet(); l.both(want, 'and it stays so');
  }), { numRuns: +(process.env.DICE ?? 12) });
});
