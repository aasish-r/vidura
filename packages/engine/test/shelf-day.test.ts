// A link into a group that waits for a day (docs/decisions/279): two people who are never there together, and whoever stands between them with the link and the server in hand. Real keys, the server in memory.
import './day-on.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerTo, b64, commitment, mailboxName, openNote, rand, sealNote, unb64 } from '@vidura/crypto';
import { NotShared, readLink } from '../src/shelf.ts';
import { BASE, DAY, type Dev, Town } from './shelf-homes.ts';

type Bytes = Uint8Array<ArrayBuffer>; const HOUR = 3_600_000, utf8 = (s: string) => new TextEncoder().encode(s) as Bytes, refused = (why: string) => (e: unknown) => e instanceof NotShared && e.why === why;
const secretOf = (link: string) => readLink(link)!.secret as Bytes, boxOf = (t: Town, link: string) => t.server.boxes.get(b64(mailboxName(secretOf(link)))), noteIn = (t: Town, link: string, slot: 'old1' | 'new1' | 'old2' | 'new2' | 'old3') => { const n = boxOf(t, link)?.notes.get(slot); return n && openNote(secretOf(link), slot, n as Bytes); };
const waitIn = (d: Dev) => JSON.parse((d.records.find(`shelf:${d.shelf().id}`) as unknown as { wait: string }).wait) as { s: string; k: string; o: string };
/** Meera in a group by herself, and somebody else who has Vidura. */
async function two() { const t = new Town(), meera = t.device('Meera'), arjun = t.device('Arjun'); await meera.shelves.make('The family', 'Meera'); meera.shelves.add(meera.shelf().id, [{ role: 'task', name: 'Milk' }]); await t.round(meera); return { t, meera, arjun, sid: meera.shelf().id }; }
const sends = (d: Dev, anew = false) => d.shelves.day.invite(d.shelf().id, BASE, anew), coming = (d: Dev) => d.shelves.day.comings()[0];
/** What stands on a page that is open now. `undefined`: no digits yet. */
const sees = async (d: Dev, n?: number): Promise<string | undefined> => { const stop = new AbortController(), at = setTimeout(() => stop.abort(), 60); try { return await (n === undefined ? d.shelves.day.digits(d.shelf().id, stop.signal) : d.shelves.day.theirs(n, stop.signal)); } catch (e) { if (stop.signal.aborted) return undefined; throw e; } finally { clearTimeout(at); } };
const closed = (...ds: Dev[]) => { for (const d of ds) d.shelves.stop(); }, never = () => new AbortController().signal, inIt = (d: Dev) => d.shelf()?.people.length;
/** From where both have answered: the digits on both pages, and two times yes. */
async function meets(t: Town, a: Dev, b: Dev) { await t.round(a, b, a); const n = coming(b).n, x = (await sees(a))!, y = await sees(b, n); assert.match(x, /^\d{6}$/); assert.equal(x, y); await a.shelves.day.agree(a.shelf().id, x); const sid = await b.shelves.day.come(n, x, never()); await t.round(a, b); return sid; }

test('made in the morning, answered in the evening while the other app is closed, and met the next morning, with every app started anew in between', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); assert.equal(readLink(link)!.offer.until! - t.time, DAY); assert.deepEqual(meera.shelf().invited, { until: readLink(link)!.offer.until, answered: false, digits: false }); await t.round(meera); closed(meera);
  t.time += 10 * HOUR; const from = t.wire.length; const n = await arjun.shelves.day.join(link, 'Arjun'); assert.deepEqual([coming(arjun).answered, coming(arjun).digits, arjun.shelves.all()], [true, false, []], 'she is not there, and he is not in'); await t.round(arjun); assert.equal(await sees(arjun, n), undefined); closed(arjun);
  assert.deepEqual([...new Set(t.wire.slice(from).map((w) => w.call))].sort(), ['linkGet', 'linkPut'], 'nothing of the group was asked for');
  t.time += 11 * HOUR; await meera.again(); await t.round(meera); assert.deepEqual([meera.shelf().invited!.answered, meera.shelf().invited!.digits, inIt(meera)], [true, false, 1], 'she hears that somebody answered, and nobody is in'); closed(meera);
  t.time += HOUR; await arjun.again(); await t.round(arjun); assert.equal(coming(arjun).digits, true); closed(arjun); await meera.again(); await arjun.again(); assert.equal(inIt(meera), 1);
  assert.equal(await meets(t, meera, arjun), sid); assert.deepEqual(arjun.names(), ['Milk']); assert.deepEqual(meera.shelf().people.map((p) => p.name).sort(), ['Arjun', 'Meera']); assert.equal(meera.shelf().invited, undefined); assert.deepEqual(arjun.shelves.day.comings(), []); assert.equal(boxOf(t, link), undefined, 'nothing of it lies at the server any more');
});
test('another device of the inviter may be the one that is there, and the one that made the link is not needed', async () => {
  const { t, meera, arjun } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera); await t.round(tablet); closed(meera); assert.ok(tablet.shelf().invited); await arjun.shelves.day.join(link, 'Arjun'); await meets(t, tablet, arjun);
  await meera.again(); await t.round(meera); assert.deepEqual([inIt(meera), meera.shelf().invited], [2, undefined]); assert.equal(arjun.names().length, 1);
});
test('both devices of the inviter answer at once: one answer, the same digits, and one person in', async () => {
  const { t, meera, arjun } = await two(), tablet = t.device('Tablet', meera.records, meera.devices); await t.round(meera, tablet); const link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await Promise.all([meera.shelves.round(), tablet.shelves.round()]); await arjun.shelves.round(); await Promise.all([meera.shelves.round(), tablet.shelves.round()]);
  const all = await Promise.all([sees(meera), sees(tablet), sees(arjun, n)]); assert.match(all[0]!, /^\d{6}$/); assert.equal(new Set(all).size, 1); await Promise.allSettled([meera.shelves.day.agree(meera.shelf().id, all[0]!), tablet.shelves.day.agree(tablet.shelf().id, all[0]!)]); await arjun.shelves.day.come(n, all[0]!, never()); await t.round(meera, tablet, arjun); assert.deepEqual([inIt(meera), inIt(tablet), inIt(arjun)], [2, 2, 2]);
});
test('the first who answers has the link: the second is told that it was used, on this device for good', async () => {
  const { t, meera, arjun } = await two(), kiran = t.device('Kiran'), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('used')); assert.deepEqual(kiran.shelves.day.comings(), []); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('ended'));
  assert.equal(await arjun.shelves.day.join(link, 'Arjun'), coming(arjun).n, 'whoever answered may open it again, and it is the same answer'); await meets(t, meera, arjun); await assert.rejects(kiran.shelves.day.join(link, 'Kiran'), refused('ended')); assert.equal(inIt(meera), 2);
});
test('whoever holds the link and answers first has other digits than the one it was meant for would see, and cannot make them fit', async () => {
  const { t, meera, arjun } = await two(), thief = t.device('Thief'), link = await sends(meera), n = await thief.shelves.day.join(link, 'Arjun'); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('used')); await t.round(meera, thief, meera); const d = (await sees(meera))!; assert.equal(d, await sees(thief, n));
  await meera.shelves.day.takeBack(meera.shelf().id); await t.round(meera, thief); await assert.rejects(meera.shelves.day.agree(meera.shelf().id, d)); assert.deepEqual([inIt(meera), boxOf(t, link), thief.shelves.day.comings()], [1, undefined, []], '"Not the same" ends it at once');
});
test('taken back, by the page or by a new link: the old one opens nothing, before and after somebody answered', async () => {
  const { t, meera, arjun } = await two(), first = await sends(meera); assert.equal(await sends(meera), first, 'asked again it is the one that waits'); const second = await sends(meera, true); assert.notEqual(second, first); assert.equal(boxOf(t, first), undefined); await assert.rejects(arjun.shelves.day.join(first, 'Arjun'), refused('ended'));
  await arjun.shelves.day.join(second, 'Arjun'); await t.round(meera); assert.equal(meera.shelf().invited!.answered, true); await meera.shelves.day.takeBack(meera.shelf().id); assert.equal(meera.shelf().invited, undefined); await t.round(meera, arjun); assert.deepEqual([arjun.shelves.day.comings(), inIt(meera)], [[], 1]);
  // Without a connection it is over on this device at once, and off the server when there is one again.
  const third = await sends(meera); t.off.add(meera.id); await meera.shelves.day.takeBack(meera.shelf().id); assert.equal(meera.shelf().invited, undefined); await t.round(meera); assert.ok(boxOf(t, third)); await arjun.shelves.day.join(third, 'Arjun'); t.off.clear(); await t.round(meera, arjun); assert.deepEqual([boxOf(t, third), inIt(meera), arjun.shelves.day.comings()], [undefined, 1, []]);
});
test('after a day it is over on both sides, also when the server keeps it and says nothing', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const d = (await sees(meera))!, box = boxOf(t, link)!; t.time = readLink(link)!.offer.until! + 1; box.until = t.time + 9 * DAY;
  await assert.rejects(meera.shelves.day.agree(meera.shelf().id, d)); await t.round(meera, arjun); assert.deepEqual([meera.shelf().invited, arjun.shelves.day.comings(), inIt(meera)], [undefined, [], 1]); const late = t.device('Late'); await assert.rejects(late.shelves.day.join(link, 'Late'), refused('ended'));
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
  const { t, meera, arjun } = await two(), link = await sends(meera), s = secretOf(link), n = await arjun.shelves.day.join(link, 'Arjun'), bound = noteIn(t, link, 'new1')!; await t.round(meera, arjun); const d = await sees(arjun, n), new2 = noteIn(t, link, 'new2')!; assert.deepEqual(bound, commitment(s, new2)); const box = boxOf(t, link)!;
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
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun); const d = (await sees(meera))!; boxOf(t, link)!.notes.set('old3', sealNote(secretOf(link), 'old3', utf8('no'))); await assert.rejects(meera.shelves.day.agree(sid, d)); assert.deepEqual([meera.shelf().invited, inIt(meera)], [undefined, 1]);
});
test('"No" on the other side ends it too, before the digits and after them', async () => {
  for (const after of [false, true]) {
    const { t, meera, arjun } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera); if (after) await t.round(arjun, meera); const d = after ? await sees(meera) : undefined; await arjun.shelves.day.leaveIt(n); assert.deepEqual(arjun.shelves.day.comings(), []);
    if (d) await assert.rejects(meera.shelves.day.agree(meera.shelf().id, d)); await t.round(meera); assert.deepEqual([meera.shelf().invited, inIt(meera), boxOf(t, link)], [undefined, 1, undefined]); await assert.rejects(arjun.shelves.day.join(link, 'Arjun'), refused('ended'));
  }
});
test('a phone without a connection at any point in between goes on where it was', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); t.off.add(arjun.id); const n = await arjun.shelves.day.join(link, 'Arjun'); assert.deepEqual([coming(arjun).answered, boxOf(t, link)!.notes.has('new1')], [false, false]); await arjun.again(); t.off.clear(); await t.round(arjun); assert.equal(coming(arjun).answered, true);
  t.off.add(meera.id); await t.round(meera); assert.equal(meera.shelf().invited!.answered, false); t.off.clear(); await t.round(meera); t.off.add(arjun.id); await t.round(arjun); assert.equal(coming(arjun).digits, false); t.off.clear(); await t.round(arjun, meera); const d = (await sees(meera))!; assert.equal(await sees(arjun, n), d);
  t.off.add(meera.id); await assert.rejects(meera.shelves.day.agree(sid, d)); assert.equal(meera.shelf().invited!.digits, true, 'nothing is lost, and she says it again'); t.off.clear();
  // He said yes and closed the page. He is in when she has said it too, and nobody asks him again.
  const stop = new AbortController(); setTimeout(() => stop.abort(), 30); await assert.rejects(arjun.shelves.day.come(n, d, stop.signal)); assert.equal(coming(arjun).yes, true); await arjun.again(); await t.round(arjun); assert.deepEqual(arjun.shelves.all(), []); await meera.shelves.day.agree(sid, d); await t.round(arjun, meera); assert.deepEqual([arjun.names(), inIt(meera)], [['Milk'], 2]);
});
test('a device that is stopped after any request goes on with the same answer', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), real = t.server.handle.bind(t.server); let left = 0, cut = 0;
  // The request arrives and its answer is lost, one more each time.
  t.server.handle = (async (call: string, ...a: unknown[]) => { const r = await (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); if (call.startsWith('link') && left-- === 0) { cut++; const { Offline } = await import('@vidura/sync'); throw new Offline('cut'); } return r; }) as never;
  const n = await arjun.shelves.day.join(link, 'Arjun'); for (let i = 0; i < 8; i++) for (const d of [arjun, meera]) { left = i % 4; await d.shelves.round(); await d.again(); } left = -1; assert.ok(cut > 8, `${cut}`); await t.round(arjun, meera, arjun); const x = (await sees(meera))!; assert.match(x, /^\d{6}$/); assert.equal(x, await sees(arjun, n)); await meets(t, meera, arjun); assert.equal(inIt(meera), 2);
});
test('nobody comes in without both yes, and digits that did not stand on the page are no yes', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await assert.rejects(meera.shelves.day.agree(sid, '000000')); await assert.rejects(arjun.shelves.day.come(n, '000000', never())); await t.round(meera, arjun, meera); const d = (await sees(meera))!, wrong = d === '123456' ? '654321' : '123456'; await assert.rejects(meera.shelves.day.agree(sid, wrong)); assert.equal(inIt(meera), 1);
  await meera.shelves.day.agree(sid, d); await t.round(arjun, arjun); assert.deepEqual(arjun.shelves.all(), [], 'she said yes, and he has not yet'); t.time += DAY - 1; await t.round(arjun); assert.equal(coming(arjun)?.digits, true, 'let in just before the end, he has a day more to say it'); await sees(arjun, n); await arjun.shelves.day.come(n, d, never()); assert.deepEqual(arjun.names(), ['Milk']);
});
test('one\u2019s own link, a link of ten minutes, a full group and a group that was left', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera); await assert.rejects(meera.shelves.day.join(link, 'Meera'), refused('own')); const ten = link.replace(/\.[^.]+$/, `.${b64(utf8(JSON.stringify(['Meera', 'The family', 1])))}`); await assert.rejects(arjun.shelves.day.join(ten, 'Arjun'), refused('link'));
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
  const { t, meera } = await two(), thief = t.device('Thief'), link = await sends(meera); await thief.shelves.day.join(link, 'Arjun'); await t.round(meera, thief, meera); const d = (await sees(meera))!, real = t.server.handle.bind(t.server), then = t.time; assert.ok(d); let out = true;
  t.server.handle = (async (call: string, ...a: unknown[]) => { if (out && call === 'pull') { out = false; for (const s of t.server.spaces.values()) s.sessions.clear(); } const r = await (real as (...x: unknown[]) => Promise<object>)(call, ...a); return 'now' in r ? { ...r, now: then } : r; }) as never; const box = boxOf(t, link)!;
  for (let i = 0; i < 4; i++) { t.time += 8 * HOUR; out = true; box.until = t.time + DAY; await meera.shelves.round(); } assert.equal(meera.shelf().invited, undefined); assert.equal(await sees(meera).catch(() => 'over'), 'over'); await assert.rejects(meera.shelves.day.agree(meera.shelf().id, d)); assert.equal(inIt(meera), 1);
});
test('taken back, or the day gone by, while a yes is on its way: nobody comes in, and a yes that had gone out is told as it is', async () => {
  for (const [when, how] of [['ring', 'back'], ['ring', 'day'], ['ringAdd', 'back']] as const) {
    const { t, meera, arjun, sid } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const d = (await sees(meera))!, real = t.server.handle.bind(t.server); let back: Promise<string> | undefined;
    t.server.handle = (async (call: string, ...a: unknown[]) => { if (call === when && !back) { back = how === 'back' ? meera.shelves.day.takeBack(sid) : Promise.resolve('back'); if (how === 'day') t.time += DAY; } return (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); }) as never;
    const yes = await meera.shelves.day.agree(sid, d).then(() => true, () => false), told = await back; assert.ok(back); assert.deepEqual([yes, told, inIt(meera)], when === 'ring' ? [false, 'back', 1] : [true, 'in', 2], `${when} ${how}`); void n;
  }
});
test('one device answers a link once: not again after a no that the server has not heard, not with other words beside the secret, and not after it came in', async () => {
  const { t, meera, arjun } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'), [a, b] = link.split('.').length > 2 ? [link.slice(0, link.lastIndexOf('.')), link.slice(link.lastIndexOf('.') + 1)] : [link, '']; void b;
  const other = `${a}.${b64(utf8(JSON.stringify(['Somebody', 'Another name', 7, t.time + DAY])))}`; assert.equal(await arjun.shelves.day.join(other, 'Arjun'), n); assert.equal(arjun.shelves.day.comings().length, 1);
  t.off.add(arjun.id); await arjun.shelves.day.leaveIt(n); for (const l of [link, other]) await assert.rejects(arjun.shelves.day.join(l, 'Arjun'), refused('ended')); t.off.clear();
  const next = await two(), l2 = await sends(next.meera); await next.arjun.shelves.day.join(l2, 'Arjun'); await meets(next.t, next.meera, next.arjun); next.t.server.boxes.set(b64(mailboxName(secretOf(l2))), { until: next.t.time + DAY, notes: new Map([['old1', sealNote(secretOf(l2), 'old1', rand(90))]]), day: true }); await assert.rejects(next.arjun.shelves.day.join(l2, 'Arjun'), refused('ended'));
});
test('a yes and then a no: whoever was invited does not come in', async () => {
  const { t, meera, arjun, sid } = await two(), link = await sends(meera), n = await arjun.shelves.day.join(link, 'Arjun'); await t.round(meera, arjun, meera); const d = (await sees(meera))!; await sees(arjun, n); await meera.shelves.day.agree(sid, d); const real = t.server.handle.bind(t.server); let no: Promise<void> | undefined;
  t.server.handle = (async (call: string, ...a: unknown[]) => { const r = await (real as (...x: unknown[]) => Promise<unknown>)(call, ...a); if (call === 'ring' && !no) no = arjun.shelves.day.leaveIt(n); return r; }) as never; await arjun.shelves.day.come(n, d, AbortSignal.timeout(2_000)).catch(() => {}); assert.ok(no); await no; await t.round(arjun); assert.deepEqual([arjun.shelves.all(), arjun.shelves.day.comings()], [[], []]);
});
test('taking it back says what is so: they are in already, or nobody can say without a connection', async () => {
  const until = async () => { const x = await two(), link = await sends(x.meera); await x.arjun.shelves.day.join(link, 'Arjun'); await x.t.round(x.meera, x.arjun, x.meera); return { ...x, d: (await sees(x.meera))!, real: x.t.server.handle.bind(x.t.server) as (...a: unknown[]) => Promise<unknown> }; };
  // The yes arrived, and its answer was lost.
  const a = await until(); let cut = true; a.t.server.handle = (async (call: string, ...x: unknown[]) => { const r = await a.real(call, ...x); if (cut && call === 'ringAdd') { const { Offline } = await import('@vidura/sync'); throw new Offline('cut'); } return r; }) as never; await assert.rejects(a.meera.shelves.day.agree(a.sid, a.d)); cut = false; assert.equal(await a.meera.shelves.day.takeBack(a.sid), 'in');
  // Taken back after the yes is done, and while it is still tidying up.
  const b = await until(); let told: Promise<string> | undefined; b.t.server.handle = (async (call: string, ...x: unknown[]) => { if (call === 'linkDrop') told ??= b.meera.shelves.day.takeBack(b.sid); return b.real(call, ...x); }) as never; await b.meera.shelves.day.agree(b.sid, b.d); assert.equal(await told, 'in');
  // On another device, which has not heard of it yet.
  const c = await two(), tablet = c.t.device('Tablet', c.meera.records, c.meera.devices); await c.t.round(c.meera, tablet); const link = await sends(c.meera); await c.arjun.shelves.day.join(link, 'Arjun'); await c.t.round(c.meera, c.arjun, c.meera); await c.meera.shelves.day.agree(c.sid, (await sees(c.meera))!); assert.equal(await tablet.shelves.day.takeBack(c.sid), 'in');
  const e = await until(); e.t.off.add(e.meera.id); assert.equal(await e.meera.shelves.day.takeBack(e.sid), 'unknown'); e.t.off.clear(); const f = await until(); assert.equal(await f.meera.shelves.day.takeBack(f.sid), 'back'); await f.t.round(f.meera); assert.equal(inIt(f.meera), 1);
});
