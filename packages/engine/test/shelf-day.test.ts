// A link into a group that waits for a day (docs/decisions/279): two people who are never there together, and whoever stands between them with the link and the server in hand. Real keys, the server in memory.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerTo, b64, boundAs, boundIn, commitment, mailboxName, openNote, rand, sealNote, unb64 } from '@vidura/crypto';
import { Store } from '@vidura/core';
import { encode } from '../../sync/src/cbor.ts';
import { NotShared, readLink } from '../src/shelf.ts';
import { BASE, DAY, type Dev, Town } from './shelf-homes.ts';

type Bytes = Uint8Array<ArrayBuffer>; const HOUR = 3_600_000, utf8 = (s: string) => new TextEncoder().encode(s) as Bytes, refused = (why: string) => (e: unknown) => e instanceof NotShared && e.why === why;
const secretOf = (link: string) => readLink(link)!.secret as Bytes, boxOf = (t: Town, link: string) => t.server.boxes.get(b64(mailboxName(secretOf(link)))), noteIn = (t: Town, link: string, slot: 'old1' | 'new1' | 'old2' | 'new2' | 'old3') => { const n = boxOf(t, link)?.notes.get(slot); return n && openNote(secretOf(link), slot, n as Bytes); };
const waitIn = (d: Dev) => JSON.parse((d.records.find(`shelf:${d.shelf().id}`) as unknown as { wait: string }).wait) as { s: string; k: string; o: string };
/** Meera in a group by herself, and somebody else who has Vidura. */
async function two() { const t = new Town(), meera = t.device('Meera'), arjun = t.device('Arjun'); await meera.shelves.make('The family', 'Meera'); meera.shelves.add(meera.shelf().id, [{ role: 'task', name: 'Milk' }]); await t.round(meera); return { t, meera, arjun, sid: meera.shelf().id }; }
const sends = (d: Dev, anew = false) => d.shelves.day.invite(d.shelf().id, BASE, anew), coming = (d: Dev) => d.shelves.day.comings()[0];
/** What stands on a page that is open now. `undefined`: no digits yet. */
const sees = async (d: Dev, n?: number): Promise<string | undefined> => { const stop = new AbortController(); await d.shelves.round(); const at = setTimeout(() => stop.abort(), 60); try { return await d.shelves.day.digits(n ?? d.shelf().id, stop.signal); } catch (e) { if (stop.signal.aborted) return undefined; throw e; } finally { clearTimeout(at); } };
const closed = (...ds: Dev[]) => { for (const d of ds) d.shelves.stop(); }, never = () => new AbortController().signal, inIt = (d: Dev) => d.shelf()?.people.length;
/** The answer that stands on the page of whoever invited, and the one tap for it. */
const asked = (d: Dev): string => d.shelf().invited!.of!, taps = (d: Dev, of = asked(d)) => d.shelves.day.agree(d.shelf().id, of);
/** From where somebody has answered: both could compare the digits, and one tap lets them in. */
async function meets(t: Town, a: Dev, b: Dev) { await t.round(a, b, a); const n = coming(b).n, x = (await sees(a))!, y = await sees(b, n); assert.match(x, /^\d{6}$/); assert.equal(x, y); assert.ok(await taps(a)); const sid = await b.shelves.day.comes(n, never()); await t.round(a, b); return sid; }

test('made in the morning, answered in the evening while the other app is closed, and met the next morning, with every app started anew in between', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); assert.equal(readLink(link)!.offer.until! - t.time, DAY); assert.deepEqual(meera.shelf().invited, { until: readLink(link)!.offer.until, answered: false, digits: false }); await t.round(meera); closed(meera);
  t.time += 10 * HOUR; const from = t.wire.length; const n = await arjun.shelves.day.join(link, 'Arjun'); assert.deepEqual([coming(arjun).answered, coming(arjun).digits, arjun.shelves.all()], [true, false, []], 'she is not there, and he is not in'); await t.round(arjun); assert.equal(await sees(arjun, n), undefined); closed(arjun);
  assert.deepEqual([...new Set(t.wire.slice(from).map((w) => w.call))].sort(), ['linkGet', 'linkPut'], 'nothing of the group was asked for');
  t.time += 11 * HOUR; await meera.again(); await t.round(meera); assert.deepEqual([meera.shelf().invited!.answered, meera.shelf().invited!.as, meera.shelf().invited!.digits, inIt(meera)], [true, 'Arjun', false, 1], 'she hears who answered, and nobody is in'); closed(meera);
  t.time += HOUR; await arjun.again(); await t.round(arjun); assert.equal(coming(arjun).digits, true); closed(arjun); await meera.again(); await arjun.again(); assert.equal(inIt(meera), 1);
  assert.equal(await meets(t, meera, arjun), sid); assert.deepEqual(arjun.names(), ['Milk']); assert.deepEqual(meera.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Meera']); assert.equal(meera.shelf().invited, undefined); assert.deepEqual(arjun.shelves.day.comings(), []); assert.equal(boxOf(t, link), undefined, 'nothing of it lies at the server any more');
});
test('another device of the inviter may be the one that is there, and the one that made the link is not needed', async () => {
  const { t, meera, arjun } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera); await t.round(tablet); closed(meera); assert.ok(tablet.shelf().invited); await arjun.shelves.day.join(link, 'Arjun'); await meets(t, tablet, arjun);
  await meera.again(); await t.round(meera); assert.deepEqual([inIt(meera), meera.shelf().invited], [2, undefined]); assert.equal(arjun.names().length, 1);
});
test('both devices of the inviter answer at once: one answer, the same digits, and one person in', async () => {
  const { t, meera, arjun } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await Promise.all([meera.shelves.round(), tablet.shelves.round()]); await arjun.shelves.round(); await Promise.all([meera.shelves.round(), tablet.shelves.round()]);
  const all = await Promise.all([sees(meera), sees(tablet), sees(arjun, n)]); assert.match(all[0]!, /^\d{6}$/); assert.equal(new Set(all).size, 1); const came = await Promise.all([taps(meera), taps(tablet)]); assert.ok(came[0] && came[1] && came[0].who === came[1].who, 'both are told that he is in'); await arjun.shelves.day.comes(n, never()); await t.round(meera, tablet, arjun); assert.deepEqual([inIt(meera), inIt(tablet), inIt(arjun)], [2, 2, 2]);
});
test('the first who answers has the link: the second is told that it was used, on this device for good', async () => {
  const { t, meera, arjun } = await two(), kiran = t.device('Kiran'), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('used')); assert.deepEqual(kiran.shelves.day.comings(), []); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('ended'));
  assert.equal(await arjun.shelves.day.join(link, 'Arjun'), coming(arjun).n, 'whoever answered may open it again, and it is the same answer'); await meets(t, meera, arjun); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('ended')); assert.equal(inIt(meera), 2);
});
test('whoever holds the link and answers first has other digits than the one it was meant for would see, and cannot make them fit', async () => {
  const { t, meera, arjun } = await two(), thief = t.device('Thief'), link = await sends(meera), n = await thief.shelves.day.join(link, 'Arjun'); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('used')); await t.round(meera, thief, meera); const d = (await sees(meera))!, of = asked(meera); assert.equal(d, await sees(thief, n));
  await meera.shelves.day.takeBack(meera.shelf().id); await t.round(meera, thief); await assert.rejects(taps(meera, of)); assert.deepEqual([inIt(meera), boxOf(t, link), thief.shelves.day.comings()], [1, undefined, []], '"Not the same" ends it at once');
});
test('taken back, by the page or by a new link: the old one opens nothing, before and after somebody answered', async () => {
  const { t, meera, arjun } = await two(), first = await sends(meera); assert.equal(await sends(meera), first, 'asked again it is the one that waits'); const second = await sends(meera, true); assert.notEqual(second, first); assert.equal(boxOf(t, first), undefined); await assert.rejects(arjun.shelves.day.join(first, 'Arjun'), refused('ended'));
  await arjun.shelves.day.join(second, 'Arjun'); await t.round(meera); assert.equal(meera.shelf().invited!.answered, true); await meera.shelves.day.takeBack(meera.shelf().id); assert.equal(meera.shelf().invited, undefined); await t.round(meera, arjun); assert.deepEqual([arjun.shelves.day.comings(), inIt(meera)], [[], 1]);
  // Without a connection it is over on this device at once, and off the server when there is one again.
  const third = await sends(meera); t.off.add(meera.id); await meera.shelves.day.takeBack(meera.shelf().id); assert.equal(meera.shelf().invited, undefined); await t.round(meera); assert.ok(boxOf(t, third)); await arjun.shelves.day.join(third, 'Arjun'); t.off.clear(); await t.round(meera, arjun); assert.deepEqual([boxOf(t, third), inIt(meera), arjun.shelves.day.comings()], [undefined, 1, []]);
});
test('after a day it is over on both sides, also when the server keeps it and says nothing', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const of = asked(meera), box = boxOf(t, link)!; t.time = readLink(link)!.offer.until! + 1; box.until = t.time + 9 * DAY;
  await assert.rejects(taps(meera, of)); await t.round(meera, arjun); assert.deepEqual([meera.shelf().invited, arjun.shelves.day.comings(), inIt(meera)], [undefined, [], 1]); const late = t.device('Late'); await assert.rejects(late.shelves.day.join(link, 'Late'), refused('ended'));
});
test('an answer that comes after the day gets no number back, whatever the server kept', async () => {
  const { t, meera } = await two(), link = await sends(meera), box = boxOf(t, link)!; t.time = readLink(link)!.offer.until! + 1; box.until = t.time + 9 * DAY; box.notes.set('new1', sealNote(secretOf(link), 'new1', rand(32))); await t.round(meera); assert.equal(box.notes.has('old2'), false); assert.equal(meera.shelf().invited, undefined);
});
test('an entry of somebody else, whole in itself, in the place of the one that was bound', async () => {
  const { t, meera, arjun } = await two(), other = await two(), from = await sends(other.meera); await other.arjun.shelves.day.join(from, 'Thief'); await other.t.round(other.meera, other.arjun); const theirs = noteIn(other.t, from, 'new2')!; assert.ok(theirs.length > 1000);
  const link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); boxOf(t, link)!.notes.set('new2', sealNote(secretOf(link), 'new2', theirs)); await t.round(meera); assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1]);
});
test('a server with the link in its hand shows another answer after the first: the link is over, also after a restart', async () => {
  for (const again of [false, true]) {
    const { t, meera, arjun } = await two(), link = await sends(meera), s = secretOf(link); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); const first = noteIn(t, link, 'old2')!, box = boxOf(t, link)!; assert.equal(first.length, 32); if (again) await meera.again();
    box.notes.set('new1', sealNote(s, 'new1', rand(32))); box.notes.delete('old2'); await t.round(meera); assert.equal(box.notes.get('old2'), undefined, 'the second gets no number'); assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1]);
  }
});
test('the number that answers is not in the link, and another answer would get another one', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), w = waitIn(meera), s = secretOf(link); assert.ok(!decodeURIComponent(link).includes(w.k)); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); const new1 = noteIn(t, link, 'new1')!, old2 = noteIn(t, link, 'old2')!; assert.deepEqual(old2, answerTo(unb64(w.k) as Bytes, unb64(w.o) as Bytes, new1)); assert.notDeepEqual(answerTo(unb64(w.k) as Bytes, unb64(w.o) as Bytes, rand(32)), old2);
  await t.round(arjun, meera); for (const { bytes } of t.wire) for (const x of [s, unb64(w.k)]) assert.equal(Buffer.from(bytes).includes(Buffer.from(x)), false, 'neither goes to the server');
});
test('whoever was invited keeps to the first number they answered, and to what they bound themselves to, whatever the server shows them next', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), s = secretOf(link), n = await arjun.shelves.day.join(link, 'Arjun'), bound = noteIn(t, link, 'new1')!; await t.round(meera, arjun); const d = await sees(arjun, n), new2 = noteIn(t, link, 'new2')!; assert.deepEqual(bound, boundAs(s, new2, 'Arjun')); const box = boxOf(t, link)!;
  box.notes.set('old2', sealNote(s, 'old2', rand(32))); box.notes.set('old1', sealNote(s, 'old1', rand(100))); await arjun.again(); await t.round(arjun); assert.equal(await sees(arjun, n), d); assert.deepEqual(noteIn(t, link, 'new2'), new2);
  // Shown a number that is none of hers before she answered: he goes on with it, and her phone ends the link, because that place is taken.
  const other = await two(), l2 = await sends(other.meera), m = await other.arjun.shelves.day.join(l2, 'Arjun'); boxOf(other.t, l2)!.notes.set('old2', sealNote(secretOf(l2), 'old2', rand(32))); await other.t.round(other.arjun); assert.ok(await sees(other.arjun, m)); await other.t.round(other.meera); assert.deepEqual([other.meera.shelf().invited, inIt(other.meera)], [undefined, 1]);
});
test('an entry that is not the one they bound themselves to, and noise in any place, end the link', async () => {
  for (const [slot, what] of [['new2', 'sealed'], ['new2', 'noise'], ['new1', 'noise'], ['new1', 'short'], ['old3', 'noise']] as const) {
    const { t, meera, arjun } = await two(), link = await sends(meera), s = secretOf(link); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun); if (slot !== 'new2') assert.ok(await sees(meera)); boxOf(t, link)!.notes.set(slot, what === 'sealed' ? sealNote(s, slot, rand(900)) : what === 'short' ? sealNote(s, slot, rand(31)) : rand(100));
    await t.round(meera); assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1], `${slot} ${what}`);
  }
  // Their "no" arrived after she had seen the digits: it is looked at once more before somebody is let in.
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun); await sees(meera); const of = asked(meera); boxOf(t, link)!.notes.set('old3', sealNote(secretOf(link), 'old3', utf8('no'))); await assert.rejects(taps(meera, of)); void sid; assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1]);
});
test('"No" on the other side ends it too, before the keys are shown and after', async () => {
  for (const after of [false, true]) {
    const { t, meera, arjun } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); if (after) await t.round(arjun, meera); const of = asked(meera); await arjun.shelves.day.leaveIt(n); assert.deepEqual(arjun.shelves.day.comings(), []);
    await assert.rejects(taps(meera, of)); await t.round(meera); assert.deepEqual([meera.shelf().invited, inIt(meera), boxOf(t, link)], [undefined, 1, undefined]); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('ended'));
  }
});
test('a phone without a connection at any point in between goes on where it was', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); t.off.add(arjun.id); const n = await arjun.shelves.day.join(link, 'Arjun'); assert.deepEqual([coming(arjun).answered, boxOf(t, link)!.notes.has('new1')], [false, false]); await arjun.again(); t.off.clear(); await t.round(arjun); assert.equal(coming(arjun).answered, true);
  t.off.add(meera.id); await t.round(meera); assert.equal(meera.shelf().invited!.answered, false); t.off.clear(); await t.round(meera); t.off.add(arjun.id); await t.round(arjun); assert.equal(coming(arjun).digits, false); t.off.clear(); await t.round(arjun, meera); const d = (await sees(meera))!; assert.equal(await sees(arjun, n), d);
  // Her tap without a connection is kept, and done when there is one. He is not asked again.
  t.off.add(meera.id); assert.equal(await taps(meera), undefined); assert.deepEqual([meera.shelf().invited!.yes, inIt(meera)], [true, 1]); await meera.again(); t.off.clear(); await t.round(meera, arjun, meera); assert.deepEqual([arjun.names(), inIt(meera), arjun.shelf().id], [['Milk'], 2, sid]);
});
test('a device that is stopped after any request goes on with the same answer', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), real = t.server.handle.bind(t.server); let left = 0, cut = 0;
  // The request arrives and its answer is lost, one more each time.
  t.server.handle = (async (call: string, ...a: unknown[]) => { const r = await (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); if (call.startsWith('link') && left-- === 0) { cut++; const { Offline } = await import('@vidura/sync'); throw new Offline('cut'); } return r; }) as never;
  const n = await arjun.shelves.day.join(link, 'Arjun'); for (let i = 0; i < 8; i++) for (const d of [arjun, meera]) { left = i % 4; await d.shelves.round(); await d.again(); } left = -1; assert.ok(cut > 8, `${cut}`); await t.round(arjun, meera, arjun); const x = (await sees(meera))!; assert.match(x, /^\d{6}$/); assert.equal(x, await sees(arjun, n)); await meets(t, meera, arjun); assert.equal(inIt(meera), 2);
});
test('nobody comes in without a tap, however long both are there, and a tap for another answer lets nobody in', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); await assert.rejects(meera.shelves.day.agree(sid, '')); await arjun.shelves.day.join(link, 'Arjun'); for (let i = 0; i < 4; i++) await t.round(meera, arjun); assert.deepEqual([inIt(meera), arjun.shelves.all(), meera.shelf().invited!.digits], [1, [], true]);
  const of = asked(meera), [name, body] = of.split('.'), other = unb64(body); other[0] ^= 1; const named = unb64(body); named[40] ^= 1;
  for (const wrong of ['', `${name}.`, `${name}.${b64(other)}`, `${name}.${b64(named)}`, `${b64(rand(16))}.${body}`, (await sees(meera))!]) await assert.rejects(taps(meera, wrong)); await t.round(meera, arjun); assert.equal(inIt(meera), 1); assert.ok(meera.shelf().invited, 'and the right one still can');
  assert.equal((await taps(meera))!.as, 'Arjun'); t.time += DAY - 1; await t.round(arjun); assert.deepEqual(arjun.names(), ['Milk'], 'let in, and he looks only a day later');
});
test('before the tap nothing of the group goes to the newcomer, and none of its keys', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); const from = t.wire.length; for (let i = 0; i < 3; i++) await t.round(arjun, meera); const ring = meera.shelves.all()[0]; assert.equal(ring.people.length, 1); assert.ok(t.wire.slice(from).every((w) => w.call !== 'ringAdd')); assert.deepEqual(arjun.shelves.all(), []);
});
test('the tap in the evening, when the other phone is closed again: kept, and done for these very keys by any device of the inviter, without asking again', async () => {
  const { t, meera, arjun } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); closed(arjun); await t.round(meera); assert.deepEqual([meera.shelf().invited!.as, meera.shelf().invited!.digits], ['Arjun', false]);
  assert.equal(await taps(meera), undefined, 'his keys are not there yet'); assert.equal(meera.shelf().invited!.yes, true); await t.round(meera); assert.equal(inIt(meera), 1); closed(meera); await arjun.again(); await t.round(arjun); await t.round(tablet); assert.equal(inIt(tablet), 2); await t.round(arjun, tablet); assert.deepEqual(arjun.names(), ['Milk']); assert.equal(tablet.shelf().came!.as, 'Arjun');
});
test('a tap that is kept lets in the keys it was for: others in their place end the link', async () => {
  for (const how of ['another entry', 'another answer'] as const) {
    const { t, meera, arjun } = await two(), link = await sends(meera), s = secretOf(link); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); assert.equal(await taps(meera), undefined); const box = boxOf(t, link)!;
    // Whoever holds the link and the server makes an entry of their own, whole in itself and for this very group, with a server of their own, and puts it in with the same name.
    const own = new Town(); own.time = t.time; own.server.boxes.set(b64(mailboxName(s)), { until: box.until, notes: new Map([['old1', box.notes.get('old1')!], ['old2', sealNote(s, 'old2', rand(32))]]), day: true }); const thief = own.device('Thief'); await thief.shelves.day.join(link, 'Arjun'); const theirs = noteIn(own, link, 'new2')!; assert.ok(theirs.length > 1000);
    if (how === 'another answer') { box.notes.set('new1', sealNote(s, 'new1', boundAs(s, theirs, 'Arjun'))); box.notes.delete('old2'); } box.notes.set('new2', sealNote(s, 'new2', theirs)); await t.round(meera); assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1], how);
  }
});
test('an entry of somebody who is in already, put in by whoever has the link and the server: nobody is told to have come in, and nobody else is offered to be taken out', async () => {
  for (const whose of ['who was in before', 'who came in since']) {
    const { t, meera, arjun } = await two(), kiran = t.device('Kiran'); await t.meet(meera, arjun, 'Arjun'); await t.round(meera, arjun); const link = await sends(meera), s = secretOf(link), box = boxOf(t, link)!; if (whose === 'who came in since') { await t.meet(arjun, kiran, 'Kiran'); await t.round(meera, arjun, kiran); } const there = inIt(meera);
    const members = [...t.server.spaces.values()].map((x) => x.rings.vault.ring!).find((r) => r.members.size > 1)!.members, id = meera.shelf().people.find((p) => p.name === (whose === 'who came in since' ? 'Kiran' : 'Arjun'))!.devices[0], new2 = encode([members.get(id)!, null]) as Bytes;
    box.notes.set('new1', sealNote(s, 'new1', boundAs(s, new2, 'Asha'))); await t.round(meera); const of = asked(meera); box.notes.set('new2', sealNote(s, 'new2', new2)); await assert.rejects(taps(meera, of)); await t.round(meera); assert.deepEqual([meera.shelf().came, meera.shelf().invited, inIt(meera)], [undefined, undefined, there], whose);
  }
});
test('a tap that is kept is over with a no on any device, with a new link, and with the day', async () => {
  for (const how of ['no', 'no on the tablet', 'anew', 'day'] as const) {
    const { t, meera, arjun, sid } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, tablet); await taps(meera); const box = boxOf(t, link)!;
    if (how === 'day') { t.time = readLink(link)!.offer.until! + 1; box.until = t.time + DAY; } else if (how === 'anew') await sends(meera, true); else assert.equal(await (how === 'no' ? meera : tablet).shelves.day.takeBack(sid), 'back'); for (let i = 0; i < 3; i++) await t.round(arjun, meera, tablet);
    assert.deepEqual([inIt(meera), inIt(tablet), arjun.shelves.all(), meera.shelf().invited?.answered ?? false], [1, 1, [], false], how);
  }
});
/** A second device of Meera's whose own records are really apart: it hears of what the first one does when `hear` says so, and not before. */
async function apart() {
  const x = await two(), records = new Store('tablet', () => x.t.time), from = new Map<Store, string>(), hear = (...to: Store[]) => { for (const a of [x.meera.records, records]) for (const b of to) if (a !== b) { const all = a.written(from.get(a) ?? ''); b.receiveAll(all); if (all.length) from.set(a, all.at(-1)!.at); } }; hear(records); const tablet = x.t.device('Tablet', records, x.meera.devices); await x.t.round(x.meera, tablet); hear(x.meera.records, records); await x.t.round(x.meera, tablet);
  const link = await sends(x.meera); hear(records); await x.arjun.shelves.day.join(link, 'Arjun'); await x.t.round(x.meera, x.arjun, x.meera); hear(records); await x.t.round(tablet); assert.equal(asked(tablet), asked(x.meera)); return { ...x, tablet, link, hears: () => hear(x.meera.records, records) };
}
test('a yes and a no on two devices at the same moment, which have not heard of each other: one of them counts, and both are told the truth', async () => {
  let ins = 0, outs = 0; const one = async (at: string, first: number) => {
    const { t, meera, arjun, tablet, sid, hears } = await apart(), of = asked(meera), real = t.server.handle.bind(t.server); let n = 0, no: Promise<string> | undefined; t.server.handle = (async (call: string, ...a: unknown[]) => { if (call === at && !no && n++ === first) no = tablet.shelves.day.takeBack(sid); return (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); }) as never;
    const yes = await taps(meera, of).then((c) => !!c, () => false), told = await (no ?? tablet.shelves.day.takeBack(sid)); t.server.handle = real as never; hears(); await t.round(meera, tablet, arjun); hears(); await t.round(meera, tablet); const is = inIt(meera)! > 1, what = `${at} ${first}: told ${yes} and ${told}`;
    assert.equal(yes, is, what); assert.equal(inIt(tablet), inIt(meera), what); if (is) { ins++; assert.ok(told === 'in' || told === 'other', what); } else { outs++; assert.notEqual(told, 'in', what); } assert.equal(arjun.shelves.all().length, is ? 1 : 0, what);
  };
  await Promise.all(['linkGet', 'linkPut', 'ring', 'ringAdd', 'linkDrop', 'pull'].flatMap((at) => [0, 1, 2, 3].map((first) => one(at, first)))); assert.ok(ins && outs, `${ins} in, ${outs} out: both happened`);
});
test('a no that is done, and a yes on a device that has not heard of it: nobody comes in', async () => {
  const { t, meera, arjun, tablet, sid, hears } = await apart(), of = asked(tablet); assert.equal(await meera.shelves.day.takeBack(sid), 'back'); assert.ok(tablet.shelf().invited, 'it has not heard of the no'); await assert.rejects(taps(tablet, of)); hears(); await t.round(meera, tablet, arjun); assert.deepEqual([inIt(meera), inIt(tablet), arjun.shelves.all()], [1, 1, []]);
});
test('the link leads into one group: another one in its place, from whoever holds the link and the server, gets no answer', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), box = boxOf(t, link)!; box.notes.set('old1', sealNote(secretOf(link), 'old1', rand(100))); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('ended')); assert.equal(box.notes.has('new1'), false);
  const bare = link.slice(0, link.lastIndexOf('.')), next = t.device('Kiran'); await assert.rejects(next.shelves.day.join(bare, 'Kiran'), refused('link'), 'a link that does not say which group');
});
test('the name goes with the first answer, always as long, and only whoever has the link can read it', async () => {
  // Random keys go along as letters, about 14,000 for each link, and now and then four of them spelled "Asha" (2 January 2027). So each name is looked for with a space in it, or by more of it than chance can spell.
  const sizes = new Set<number>(); for (const name of ['A', 'Asha Devi', 'आशा'.repeat(12), '😀'.repeat(40), 'x'.repeat(300)]) { const { t, meera, arjun } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, name); await t.round(meera); const box = boxOf(t, link)!.notes.get('new1')!; sizes.add(box.length); assert.ok(name.startsWith(boundIn(noteIn(t, link, 'new1')!)!.name.slice(0, 1))); assert.ok(meera.shelf().invited!.as!.length <= 80); if (name !== 'A') for (const { call, bytes } of t.wire) assert.equal(Buffer.from(bytes).includes(Buffer.from([...name].slice(0, 12).join(''))), false, `${name.slice(0, 12)} in ${call}`); } assert.equal(sizes.size, 1);
});
test('somebody who came in by mistake is taken out by the device that came, before they said who they are and after, and reads nothing that comes later', async () => {
  for (const before of [true, false]) {
    const { t, meera, arjun, sid } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const c = (await taps(meera))!; if (!before) await t.round(arjun, meera); assert.equal(meera.shelf().came!.who, c.who); await meera.shelves.takeOut(sid, c.who); assert.deepEqual([inIt(meera), meera.shelf().came], [1, undefined]);
    meera.shelves.add(sid, [{ role: 'note', name: 'After that' }]); await t.round(meera, arjun, meera, arjun); assert.equal(JSON.stringify(arjun.shelves.all()).includes('After that'), false); assert.deepEqual(before ? arjun.shelves.all() : arjun.shelf().over, before ? [] : 'out'); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('ended')); assert.equal(inIt(meera), 1);
  }
});
test('whoever was not let in hears of it once, also when nobody looked, and why', async () => {
  for (const how of ['no', 'late'] as const) { const { t, meera, arjun, sid } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); if (how === 'no') await meera.shelves.day.takeBack(sid); else t.time += DAY; await arjun.again(); await t.round(arjun); const all = arjun.shelves.day.overs(); assert.deepEqual(all.map((x) => [x.from, x.shelf, x.why]), [['Meera', 'The family', how]]); assert.ok(arjun.shelves.day.told(all[0].of)); assert.deepEqual(arjun.shelves.day.overs(), []); }
});
test('an app of the version before with a link of this one: both there at once it works with no name, and otherwise nothing is half done', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), old = arjun.shelves.join(link, 'Arjun'); for (let i = 0; i < 40 && !meera.shelf().invited!.digits; i++) { await meera.shelves.round(); await new Promise((d) => { setTimeout(d, 3); }); } const m = await old; assert.equal(meera.shelf().invited!.as, ''); assert.equal(m.digits, await sees(meera)); assert.ok(await taps(meera)); await m.yes(); await t.round(arjun, meera); assert.deepEqual([arjun.names(), inIt(meera)], [['Milk'], 2]);
  // She is not there: its ten minutes go by. Her page still says that somebody opened it, nobody is in, and a new link works.
  const b = await two(), l = await sends(b.meera); closed(b.meera); await assert.rejects(b.arjun.shelves.join(l, 'Arjun')); await b.meera.again(); await b.t.round(b.meera); assert.deepEqual([b.meera.shelf().invited!.answered, inIt(b.meera), b.arjun.shelves.all()], [true, 1, []]); const next = await sends(b.meera, true); await b.arjun.shelves.day.join(next, 'Arjun'); await meets(b.t, b.meera, b.arjun); assert.equal(inIt(b.meera), 2);
});
test('one\u2019s own link, a link of ten minutes, a full group and a group that was left', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); await assert.rejects(meera.shelves.day.join(link, 'Meera'), refused('own')); const ten = `${link.slice(0, link.lastIndexOf('#') + 44)}.${b64(utf8(JSON.stringify(['Meera', 'The family', 1])))}`; await assert.rejects(arjun.shelves.day.join(ten, 'Arjun'), refused('link'));
  const n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); await meera.shelves.leave(sid); assert.equal(boxOf(t, link), undefined); await t.round(arjun); assert.deepEqual(arjun.shelves.day.comings(), []); void n;
});
test('two devices that each made a link while apart: one counts, and the other goes off the server', async () => {
  const { t, meera } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const a = await sends(meera), b = await sends(tablet, true); assert.notEqual(a, b); await t.round(meera, tablet); assert.deepEqual([!!boxOf(t, a), !!boxOf(t, b)], [false, true]); assert.equal(await sends(meera), b);
});
/** Once more as it was found by somebody who attacked it (2 January 2027). */
test('each side keeps its part so that a power cut does not undo it, before the other side sees anything of it', async () => {
  const { t, meera, arjun } = await two(), acts: string[] = []; for (const [who, d] of [['meera', meera], ['arjun', arjun]] as const) { let full = false; const run = d.sql.run.bind(d.sql), all = d.sql.transaction.bind(d.sql); d.sql.run = (q, a) => { if (q.startsWith('PRAGMA synchronous')) full = q.endsWith('FULL'); run(q, a); }; d.sql.transaction = (xs) => { all(xs); if (xs.some((x) => x.args?.includes('bound') || x.args?.includes('pin'))) acts.push(`${who} keeps${full ? '' : ', and a power cut undoes it'}`); }; }
  const real = t.server.handle.bind(t.server); t.server.handle = (async (call: string, ...a: unknown[]) => { if (call === 'linkPut') acts.push('a note leaves'); return (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); }) as never;
  const link = await sends(meera); await t.round(meera); acts.length = 0; await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun); const put = acts.map((x, i) => (x === 'a note leaves' ? acts[i - 1] : '')).filter(Boolean); assert.deepEqual(put, ['arjun keeps', 'meera keeps', 'arjun keeps']); assert.ok(acts.every((x) => !x.includes('power cut')), acts.join(' | '));
});
test('a server that says the same hour for ever does not make the day longer', async () => {
  const { t, meera } = await two(), thief = t.device('Thief'), link = await sends(meera); await thief.shelves.day.join(link, 'Arjun'); await t.round(meera, thief, meera); const d = asked(meera), real = t.server.handle.bind(t.server), then = t.time; assert.ok(d); let out = true;
  t.server.handle = (async (call: string, ...a: unknown[]) => { if (out && call === 'pull') { out = false; for (const s of t.server.spaces.values()) s.sessions.clear(); } const r = await (real as (...x: unknown[]) => Promise<object>)(call, ...a); return 'now' in r ? { ...r, now: then } : r; }) as never; const box = boxOf(t, link)!;
  for (let i = 0; i < 4; i++) { t.time += 8 * HOUR; out = true; box.until = t.time + DAY; await meera.shelves.round(); } assert.equal(meera.shelf().invited, undefined); assert.equal(await sees(meera).catch(() => 'over'), 'over'); await assert.rejects(taps(meera, d)); assert.equal(inIt(meera), 1);
});
test('taken back, or the day gone by, while a yes is on its way: nobody comes in, and a yes that had gone out is told as it is', async () => {
  for (const [when, how] of [['ring', 'back'], ['ring', 'day'], ['ringAdd', 'back']] as const) {
    const { t, meera, arjun, sid } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const d = asked(meera), real = t.server.handle.bind(t.server); let back: Promise<string> | undefined;
    t.server.handle = (async (call: string, ...a: unknown[]) => { if (call === when && !back) { back = how === 'back' ? meera.shelves.day.takeBack(sid) : Promise.resolve('back'); if (how === 'day') t.time += DAY; } return (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); }) as never;
    const yes = await meera.shelves.day.agree(sid, d).then(() => true, () => false), told = await back; assert.ok(back); assert.deepEqual([yes, told, inIt(meera)], when === 'ring' ? [false, 'back', 1] : [true, 'in', 2], `${when} ${how}`); void n;
  }
});
test('one device answers a link once: not again after a no that the server has not heard, not with other words beside the secret, and not after it came in', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'), hash = link.indexOf('#') + 1;
  const other = `${link.slice(0, hash)}${link.slice(hash).split('.')[0]}.${b64(utf8(JSON.stringify(['Somebody', 'Another name', 7, t.time + DAY])))}.${link.slice(hash).split('.')[2]}`; assert.equal(await arjun.shelves.day.join(other, 'Arjun'), n); assert.equal(arjun.shelves.day.comings().length, 1);
  t.off.add(arjun.id); await arjun.shelves.day.leaveIt(n); for (const l of [link, other]) await assert.rejects(arjun.shelves.day.join(l, 'Arjun'), refused('ended')); t.off.clear();
  const next = await two(), l2 = await sends(next.meera); const first = boxOf(next.t, l2)!.notes.get('old1')!; await next.arjun.shelves.day.join(l2, 'Arjun'); await meets(next.t, next.meera, next.arjun); next.t.server.boxes.set(b64(mailboxName(secretOf(l2))), { until: next.t.time + DAY, notes: new Map([['old1', first]]), day: true }); await assert.rejects(next.arjun.shelves.day.join(l2, 'Arjun'), refused('ended'));
});
test('a yes and then a no: whoever was invited does not come in', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); await sees(arjun, n); const real = t.server.handle.bind(t.server); let no: Promise<void> | undefined;
  t.server.handle = (async (call: string, ...a: unknown[]) => { const r = await (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); if (call === 'session' && !no) no = arjun.shelves.day.leaveIt(n); return r; }) as never; await meera.shelves.day.agree(sid, asked(meera)); await arjun.shelves.day.comes(n, AbortSignal.timeout(2_000)).catch(() => {}); assert.ok(no); await no; await t.round(arjun); assert.deepEqual([arjun.shelves.all(), arjun.shelves.day.comings()], [[], []]);
});
test('taking it back says what is so: they are in already, or nobody can say without a connection', async () => {
  const until = async () => { const x = await two(), link = await sends(x.meera); await x.arjun.shelves.day.join(link, 'Arjun'); await x.t.round(x.meera, x.arjun, x.meera); return { ...x, d: asked(x.meera), real: x.t.server.handle.bind(x.t.server) as (...a: unknown[]) => Promise<unknown> }; };
  // The yes arrived, and its answer was lost.
  const a = await until(); let cut = true; a.t.server.handle = (async (call: string, ...x: unknown[]) => { const r = await a.real(call, ...x); if (cut && call === 'ringAdd') { const { Offline } = await import('@vidura/sync'); throw new Offline('cut'); } return r; }) as never; assert.equal(await a.meera.shelves.day.agree(a.sid, a.d), undefined, 'nobody knows yet'); cut = false; assert.equal(await a.meera.shelves.day.takeBack(a.sid), 'in');
  // Taken back after the yes is done, and while it is still tidying up.
  const b = await until(); let told: Promise<string> | undefined; b.t.server.handle = (async (call: string, ...x: unknown[]) => { if (call === 'linkDrop') told ??= b.meera.shelves.day.takeBack(b.sid); return b.real(call, ...x); }) as never; await b.meera.shelves.day.agree(b.sid, b.d); assert.equal(await told, 'in');
  // On another device, which has not heard of it yet.
  const c = await two(), tablet = c.t.device('Tablet', c.meera.records, c.meera.devices); await c.t.round(c.meera, tablet); const link = await sends(c.meera); await c.arjun.shelves.day.join(link, 'Arjun'); await c.t.round(c.meera, c.arjun, c.meera); await taps(c.meera); assert.equal(await tablet.shelves.day.takeBack(c.sid), 'in');
  const e = await until(); e.t.off.add(e.meera.id); assert.equal(await e.meera.shelves.day.takeBack(e.sid), 'unknown'); e.t.off.clear(); const f = await until(); assert.equal(await f.meera.shelves.day.takeBack(f.sid), 'back'); await f.t.round(f.meera); assert.equal(inIt(f.meera), 1);
});
