// How Vidura is used, as the device tells it: nothing before a yes, nothing that is not on the public list, one answer a week, and no words but by a tap.
import { setIndia } from '@vidura/assistant';
import { INDIA } from '../../assistant/src/india.ts';
import { L } from '../src/lines.ts';
import { telling } from '../src/telling.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGAIN, message, PLACES, QUESTIONS, type Question, STAYS, type Message } from '@vidura/assistant/counting';
import type { Offer } from '../src/api.ts';
import { truths } from '../src/counting.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const DAY = 86_400_000, START = Date.parse('2026-12-16T13:00:00+05:30');
/** One person with a clock of their own, and everything that leaves. */
function person(o: Partial<Options> & { cut?: () => boolean } = {}) {
  let now = START; const sent: { to: string; body: string; at: number }[] = [], tries: number[] = [];
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN',
    send: async (to, body) => { tries.push(now); if (o.cut?.()) throw new Error('cut'); sent.push({ to, body, at: now }); return { ok: true }; }, ...o });
  const go = async (days: number) => { now += days * DAY; e.tick(); await e.idle(); }, messages = () => sent.filter((x) => x.to === 'count').map((x) => JSON.parse(x.body) as Message);
  return { e, sent, tries, messages, go, now: () => now, async live(days: number, step = 1) { for (let d = 0; d < days; d += step) await go(step); } };
}
const counts = (e: Host, on: boolean) => e.run({ do: 'connect', source: 'counts', on }), leaves = (e: Host) => e.once('leaves', {});
const offer = async (e: Host): Promise<Offer | undefined> => (await e.once('offer', { device: {} })).offer;
const asks = (ms: Message[]) => ms.flatMap((m) => ('ask' in m ? [m] : []));

test('nothing leaves before a yes, whatever is said and however long it lasts, and nothing after a no', async () => {
  const p = person(); await p.e.say('Paid 600 for dinner'); await p.live(400, 5); assert.deepEqual(p.tries, []); assert.equal((await leaves(p.e)).promises.find((x) => x.id === 'counts')!.when, 'Nothing goes before you say yes');
  await counts(p.e, false); await p.live(400, 5); assert.deepEqual(p.tries, []); assert.equal((await leaves(p.e)).promises.find((x) => x.id === 'counts')!.when, 'Nothing goes. You said no.');
});
test('after a yes: one message in seven days at most, none in the first day, each seen on the page a day before it goes', async () => {
  const p = person(); await p.e.say('Paid 600 for dinner'); await p.go(8); const yes = p.now(); await counts(p.e, true); await p.e.idle();
  let seen: { name: string; at: number } | undefined = { name: (await leaves(p.e)).counts!.next!.name, at: p.now() }; const waited: number[] = [];
  for (let h = 0; h < 24 * 120; h += 3) {
    const n = p.sent.length; await p.go(3 / 24); if (p.sent.length > n) { assert.ok(seen, 'it stood on the page'); waited.push(p.now() - seen.at); assert.equal((await leaves(p.e)).counts!.went[0].name, seen.name, 'what went is what was shown'); seen = undefined; }
    const next = (await leaves(p.e)).counts!.next; if (next && seen?.name !== next.name) seen = { name: next.name, at: p.now() };
  }
  assert.ok(p.sent.length >= 9, `${p.sent.length} in 120 days`); assert.ok(p.sent[0].at - yes >= DAY); assert.ok(waited.every((w) => w >= DAY)); for (const [i, x] of p.sent.entries()) if (i) assert.ok(x.at - p.sent[i - 1].at >= 7 * DAY);
});
test('everything that leaves is on the public list, and holds nothing that two answers of one device have in common', async () => {
  // Every message there can be, but for the month. What is not among them must not leave.
  const every = new Set(PLACES.flatMap((on) => [...Object.keys(QUESTIONS).flatMap((ask) => [true, false].map((yes) => JSON.stringify({ ask, yes, on }))), JSON.stringify({ stay: 0, joined: '2026-12', on }), ...STAYS.slice(1).flatMap((stay) => [true, false].map((relies) => JSON.stringify({ stay, joined: '2026-12', relies, on })))])), all: string[] = [];
  for (let i = 0; i < 6; i++) { const p = person({ sql: nodeSql(), place: () => ({ kind: i % 2 ? 'phone' : 'web' }) }); await p.e.say('Paid 600 for dinner'); await counts(p.e, true); await p.live(500, 2); for (const x of p.sent) { assert.ok(every.has(x.body), x.body); assert.ok(message(JSON.parse(x.body), '2028-12')); all.push(x.body); } }
  assert.ok(all.length > 150);
});
test('the list in the app is the list in the code: every question, each under its kind, and nothing else', async () => {
  const p = person(), { list } = (await leaves(p.e)).counts!, of = (about: string) => Object.values(QUESTIONS).filter((q) => q.about === about).map((q) => q.ask);
  assert.deepEqual(list.slice(0, 2).map((l) => l.rows), [of('product'), of('life')]); assert.equal(list.length, 3); for (const day of STAYS.slice(1)) assert.match(list[2].rows.join(' '), new RegExp(`\\b${day}\\b`)); assert.equal(list.flatMap((l) => l.rows).length, Object.keys(QUESTIONS).length + 2);
});
test('a question comes again only after its time, whatever is done to the yes in between', async () => {
  const p = person({ sql: nodeSql() }); await p.e.say('Paid 600 for dinner'); await counts(p.e, true); const last = new Map<string, number>(); let n = 0;
  for (let d = 0; d < 800; d++) {
    await p.go(1); if (d % 97 === 50) { await counts(p.e, false); await counts(p.e, true); }
    for (const x of p.sent.slice(n)) { const m = JSON.parse(x.body) as Message; if ('ask' in m) { const was = last.get(m.ask); if (was !== undefined) assert.ok(x.at - was >= (AGAIN[QUESTIONS[m.ask].about] - 9) * DAY, `${m.ask} after ${(x.at - was) / DAY} days`); last.set(m.ask, x.at); } else { assert.ok(!last.has(`stay ${m.stay}`), 'once in a life'); last.set(`stay ${m.stay}`, x.at); } } n = p.sent.length;
  }
  assert.deepEqual([...last.keys()].filter((k) => k.startsWith('stay')), STAYS.map((s) => `stay ${s}`)); assert.ok([...Object.keys(QUESTIONS)].filter((q) => QUESTIONS[q as Question].about === 'life').every((q) => last.has(q)));
});
test('about a life one answer in four is turned round, about the product none, and the page says which', async () => {
  let turned = 0, life = 0;
  for (let i = 0; i < 150; i++) {
    const p = person(); await p.e.say('Paid 600 for dinner'); await counts(p.e, true); await p.live(130, 2); const truth = truths(p.e.ctx(), 'web');
    for (const m of asks(p.messages())) if (QUESTIONS[m.ask].about === 'life') { life++; if (m.yes !== truth[m.ask]) turned++; } else assert.equal(m.yes, truth[m.ask], m.ask);
    const shown = (await leaves(p.e)).counts!.went.filter((r) => /turned round/.test(r.note!)).length, mine = asks(p.messages()).filter((m) => m.yes !== truth[m.ask]).length; assert.equal(shown, mine);
  }
  assert.ok(life > 300); const share = turned / life; assert.ok(share > 0.17 && share < 0.33, `${share} of ${life}`);
});
test('nobody is asked about their use in the first four weeks, and what was never reached is not said', async () => {
  const p = person(); await p.e.say('Paid 600 for dinner'); await counts(p.e, true); await p.live(27); assert.deepEqual(p.messages(), [{ stay: 0, joined: '2026-12', on: 'web' }]);
  const late = person(); await late.e.say('Paid 600 for dinner'); await late.go(100); await counts(late.e, true); await late.live(13); assert.deepEqual(late.messages().map((m) => 'stay' in m && m.stay), [0, 90], 'not "after 28 days", which was long ago');
});
test('a yes counts on the device it was said on: another device, an Undo or a no from anywhere ends it', async () => {
  const join = (from: Host, to: Host) => { for (const c of from.store.log.values()) to.store.receive(c); };
  const a = person(), b = person(); await a.e.say('Paid 600 for dinner'); await counts(a.e, true); join(a.e, b.e); await b.live(60); assert.deepEqual(b.tries, []); const at = (e: Host) => leaves(e).then((v) => v.promises.find((x) => x.id === 'counts')!); assert.match((await at(b.e)).when!, /^Another device/);
  await b.e.run({ do: 'connect', source: 'counts', on: false }); join(b.e, a.e); await a.live(60); assert.deepEqual(a.tries, []); assert.equal((await at(a.e)).when, 'Nothing goes. You said no.');
  // Both say yes, one after the other: only the later one answers, or one person would count twice.
  const d = person(), l = person(); await d.e.say('Paid 600 for dinner'); await counts(d.e, true); await l.go(1); join(d.e, l.e); await counts(l.e, true); join(l.e, d.e); await d.live(60); await l.live(60); assert.deepEqual(d.tries, []); assert.ok(l.tries.length > 3);
  const c = person(); await c.e.say('Paid 600 for dinner'); const yes = await counts(c.e, true); await c.e.run({ do: 'undo', change: yes.change! }); await c.live(60); assert.deepEqual(c.tries, []);
});
test('an answer that is held back stays, and is not drawn again to try for another', async () => {
  // Which question comes next is chance, so this is lived through by twelve people.
  for (let who = 0; who < 12; who++) {
    const p = person(); await p.e.say('Paid 600 for dinner'); await p.go(200); await counts(p.e, true); await p.live(20); const n = p.sent.length; for (let i = 0; !(await leaves(p.e)).counts!.next?.name.startsWith('Was') && i < 20; i++) await p.go(1);
    const held = (await leaves(p.e)).counts!.next!.name; assert.ok(held); const m = p.sent.length; assert.ok(m >= n); await p.e.run({ do: 'holdBack' }); assert.equal((await leaves(p.e)).counts!.next, undefined); await p.live(80); const names = (await leaves(p.e)).counts!.went.map((r) => r.name); assert.ok(names.length > 3); assert.ok(!names.includes(held));
  }
});
test('with no connection it waits and tries three times more, and after a restart it goes on where it was', async () => {
  let cut = true; const sql = nodeSql(), p = person({ sql, cut: () => cut }); await p.e.say('Paid 600 for dinner'); await counts(p.e, true); await p.live(3, 0.25); assert.ok(p.tries.length >= 2 && p.tries.length <= 4); assert.deepEqual(p.sent, []); await p.live(3); assert.equal(p.tries.length, 4);
  cut = false; await p.live(9); assert.equal(p.sent.length, 0, 'the one that could not go is given up, and nothing else of that week goes'); 
  // Closed and opened again twice a week: what was drawn, what went and when are still known, so nothing is said twice.
  const kept = nodeSql(); let q = person({ sql: kept }); await q.e.say('Paid 600 for dinner'); await counts(q.e, true); const all: string[] = []; let at = 0;
  for (let i = 0; i < 40; i++) { q.e.stop(); q = person({ sql: kept }); at += 3; await q.go(at); all.push(...q.sent.map((x) => x.body)); } assert.ok(all.length >= 9 && all.length <= 18, `${all.length}`); assert.equal(new Set(all.map((x) => x.replace(/"yes":(true|false),/, ''))).size, all.length);
});

test('the question: in the second week, on a calm day, both answers beside each other, and a no is not asked again', async () => {
  const p = person(); await p.e.say('Paid 600 for dinner'); await p.go(5); assert.equal(await offer(p.e), undefined); await p.go(3); const o = (await offer(p.e))!;
  assert.deepEqual([o.key, o.line, o.button, o.no], ['counts', 'May this device answer a question about how Vidura is used, once a week at most?', 'Yes, it may', 'No, it may not']); assert.match(o.about!.join(' '), /one time in four/); assert.match(o.about!.join(' '), /internet address/);
  await counts(p.e, false); await p.e.run({ do: 'offered', key: 'counts', how: 'no' }); for (let d = 0; d < 400; d += 9) { await p.go(9); assert.equal(await offer(p.e), undefined); }
  const page = person(); await page.e.say('Paid 600 for dinner'); await counts(page.e, false); await page.go(8); assert.equal(await offer(page.e), undefined, 'a no on the page is a no here too');
  const seen = person(); await seen.e.say('Paid 600 for dinner'); await seen.go(8); for (let i = 0; i < 2; i++) { assert.ok(await offer(seen.e)); await seen.e.run({ do: 'offered', key: 'counts', how: 'seen' }); await seen.go(1); } assert.equal(await offer(seen.e), undefined, 'ignored twice is an answer too');
});
test('nobody is asked in a bad time, or where there is no way out', async () => {
  for (const words of ['no point in anything today', 'The funeral is on Friday', 'Migraine again, bad one', 'Remind me to take my tablet every morning at eight']) { const p = person(); await p.e.say('Paid 600 for dinner'); await p.go(8); assert.ok(await offer(p.e), 'it would be asked'); await p.e.say(words); assert.equal(await offer(p.e), undefined, words); await p.go(3); assert.equal(await offer(p.e), undefined, words); }
  const early = person(); await early.e.say('Paid 600 for dinner'); await early.go(8 - 3 / 24); assert.equal(await offer(early.e), undefined, 'not before noon');
  const alone = person({ send: undefined }); await alone.e.say('Paid 600 for dinner'); await alone.go(8); assert.equal(await offer(alone.e), undefined); const v = await leaves(alone.e); assert.equal(v.counts, undefined); assert.ok(!v.promises.some((x) => x.id === 'counts'));
});
test('the answers come from the records of the last four weeks, and none of them is about a tablet', async () => {
  const p = person({ relay: async () => ({ ok: false, why: 'offline' }) }), now = () => truths(p.e.ctx(), 'web'), day = () => p.e.ctx().today, done = async (words: string) => { const t = await p.e.say(words); await p.go(1); assert.ok((await p.e.run({ do: 'tick', id: t.became[0].id, done: true })).ok); };
  assert.deepEqual(now(), { relied: false, unprompted: false, tasks: false, ring: false, choices: false, money: false, statement: false, goals: false, body: false }, 'too few sentences to say how many were taken back');
  await p.e.say('Paid 600 for dinner'); assert.equal(now().money, false, 'one day'); await p.go(1); await p.e.say('Paid 80 for tea'); assert.equal(now().money, true); await done('Buy milk'); assert.equal(now().tasks, true); assert.equal(now().relied, false);
  await p.go(7); await done('Buy bread'); await p.go(7); await done('Buy rice'); assert.deepEqual([now().relied, now().unprompted], [true, true]); await p.go(40); assert.deepEqual([now().relied, now().tasks, now().money], [false, false, false], day());
  const t = person(); await t.e.say('Remind me to take my tablet every morning at eight'); for (let i = 0; i < 9; i++) { await t.go(1); const dose = t.e.store.between(t.e.ctx().today, t.e.ctx().today).find((h) => h.slot); if (dose) await t.e.run({ do: 'tick', id: dose.id, done: true }); }
  const said = truths(t.e.ctx(), 'android'); assert.equal(said.body, false); assert.equal(said.hours, true); for (const q of Object.values(QUESTIONS)) assert.doesNotMatch(q.ask.replace('Medicines are left out.', ''), /medicine|tablet|sealed|care/i);
  await p.e.say('Slept 11 to 6'); assert.equal(now().body, true); for (let i = 0; i < 20; i++) await p.e.say('Buy bread'); assert.equal(now().undone, false); for (let i = 0; i < 4; i++) { const x = await p.e.say('Buy onions'); assert.ok((await p.e.run({ do: 'undo', change: x.change! })).ok); } assert.equal(now().undone, true);
  const m = truths(demoEngine().ctx(), 'android'); assert.deepEqual([m.ring, m.goals, m.money, m.body], [undefined, true, true, true]);
});

const tell = (e: Host, words: string, sure?: true, kind: 'wish' | 'word' = 'word') => e.run({ do: 'tell', kind, words, ...(sure ? { sure } : {}) });
test('an address for an answer goes only when somebody left one, with that one line, and is remembered nowhere', async () => {
  const p = demoPerson(), said = await p.e.run({ do: 'tell', kind: 'word', words: 'Asha is on the wrong day', reach: ' asha@example.org ' }); assert.equal(said.shown, '[a name] is on the wrong day'); assert.equal(p.sent.length, 0);
  const d = await p.e.run({ do: 'tell', kind: 'word', words: said.shown!, reach: ' asha@example.org ', sure: true }); assert.equal(d.line, 'Sent. The answer goes to the address you left.'); assert.equal(JSON.parse(p.sent[0].body).reach, 'asha@example.org');
  await tell(p.e, 'Another', true); assert.equal('reach' in JSON.parse(p.sent[1].body), false); assert.doesNotMatch(JSON.stringify([...p.e.store.recs.values()]), /example\.org/); await p.e.run({ do: 'tell', kind: 'word', words: 'Third', reach: '  ', sure: true }); assert.equal('reach' in JSON.parse(p.sent[2].body), false);
});
test('a line to the makers: nothing goes before the tap, names are swapped out, and exactly the shown words go', async () => {
  const p = demoPerson(); const { shown } = await tell(p.e, 'Asha and I  want one list. Call 98450 12345'); assert.ok(shown); assert.doesNotMatch(shown, /Asha|98450|12345/); assert.equal(p.sent.length, 0);
  const d = await tell(p.e, shown, true, 'wish'); assert.equal(d.line, 'Sent. I cannot tell you if or when something comes of it.'); assert.deepEqual(p.sent.map((x) => [x.to, JSON.parse(x.body)]), [['words', { kind: 'wish', words: shown, first: true, on: 'web', ticket: '' }]]);
  await tell(p.e, 'Two', true); assert.equal(JSON.parse(p.sent[1].body).first, false); assert.equal((await tell(p.e, '   ')).line, 'There is nothing to send yet.'); assert.ok((await tell(p.e, 'x'.repeat(900))).shown!.length <= 400);
});
test('a line that needs the table of number words waits for it, and goes nowhere when it does not come', async () => {
  const p = demoPerson(); setIndia(undefined); try {
    const fetch = telling.fetch; telling.fetch = async () => { throw new TypeError('Failed to fetch'); };
    try { for (const sure of [undefined, true] as const) assert.deepEqual(await tell(p.e, 'otp एकवीस पंचवीस सत्तर', sure), { ok: false, line: L.notReadYet }); assert.equal(p.sent.length, 0); } finally { telling.fetch = fetch; }
    assert.deepEqual(await tell(p.e, 'otp एकवीस पंचवीस सत्तर', true), { ok: false, line: L.tell.sealed }); assert.equal(p.sent.length, 0);
  } finally { setIndia(INDIA); }
});
test('a line with danger, a medicine or a secret in it never goes, also when it is sent anyway', async () => {
  const p = demoPerson(); for (const sure of [undefined, true] as const) { for (const w of ['i want to kill myself', 'no point in living']) assert.deepEqual(await tell(p.e, w, sure), { ok: false, care: true }); for (const w of ['Tell me which tablet to take', 'My insulin should ring twice', 'मेरी दवाई दो बार बजे', 'నా టాబ్లెట్ రెండుసార్లు మోగాలి']) assert.match((await tell(p.e, w, sure)).line!, /medicine/); for (const w of ['my PAN is ABCPE1234F', 'the otp is 482913']) assert.match((await tell(p.e, w, sure)).line!, /number or a password/); }
  assert.deepEqual(p.sent, []);
});
test('five lines a month, and a sixth is kept with its reason; without a yes to anything a line may still be sent', async () => {
  const p = demoPerson(); await counts(p.e, false); for (let i = 0; i < 5; i++) assert.ok((await tell(p.e, `line ${i}`, true)).ok); assert.equal((await tell(p.e, 'line 6', true)).line, 'Five this month have gone. This one is kept here.'); assert.equal(p.sent.length, 5); await p.go(31); assert.ok((await tell(p.e, 'next month', true)).ok); assert.equal(JSON.parse(p.sent[5].body).first, true);
});
test('a yes that cannot be written is no yes: neither in the records nor beside them', async () => {
  const sql = nodeSql(), p = person({ sql }); await p.e.say('Paid 600 for dinner'); await p.e.idle(); const real = sql.transaction, may = async () => (await leaves(p.e)).promises.find((x) => x.id === 'counts')!.change!.on === false;
  sql.transaction = (x) => { if (x.some((s) => s.args?.[0] === 'counting')) throw new Error('full'); real(x); };
  const d = await counts(p.e, true); assert.deepEqual([d.ok, d.line], [false, 'I could not write that down. Nothing was changed.']); assert.equal(await may(), false); assert.equal(p.e.store.find('reads:counts'), undefined); sql.transaction = real; assert.ok((await counts(p.e, true)).ok); assert.equal(await may(), true); p.e.stop();
});
test('a line that has gone is said to have gone, also when the count of it cannot be written', async () => {
  const sql = nodeSql(), p = person({ sql }); await p.e.say('Paid 600 for dinner'); await p.e.idle(); sql.step = () => { throw new Error('full'); };
  const d = await tell(p.e, 'Share a list', true); assert.equal(p.sent.length, 1); assert.deepEqual([d.ok, d.line], [true, 'Sent. I cannot tell you if or when something comes of it.']); p.e.stop();
});
/** Meera, whose Asha is in her records. */
function demoPerson(): ReturnType<typeof person> { const p = person(); p.e.store.commit('me', [{ id: 'asha', role: 'person', name: 'Asha', by: 'me', via: 'said' }]); return p; }

/** What stands under an answer. The reader is the device's own unless `reads` says what a model made of the sentence. */
async function under(p: ReturnType<typeof person>, words: string) { const t = await p.e.say(words); return { t, offer: (await p.e.once('offer', { turn: t.id, device: {} })).offer }; }
const cannot = (...what: string[]) => ({ ok: true as const, out: { acts: what.map((w) => ({ do: 'cannot', what: w, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' })), unsure: 'none' } });
async function read(answer: () => unknown) { const p = person({ relay: (async (job: string) => (job === 'understand' ? answer() : { ok: false, why: 'late' })) as never }); await p.e.say('Paid 600 for dinner'); await p.e.run({ do: 'connect', source: 'model', on: true }); return p; }

test('a wish is offered only after what Vidura cannot do yet: every kind on the list, and none that the guardrails decline', async () => {
  for (const what of ['share', 'message', 'pay', 'book', 'forecast']) { const p = await read(() => cannot(what)), { offer: o } = await under(p, 'Could the plumber thing be done for me somehow'); assert.deepEqual([what, o?.key, o?.line, o?.button, o?.no], [what, 'wish', 'Shall I tell the people who make Vidura?', 'Show me the words', 'No']); assert.equal(o!.words, 'Could the plumber thing be done for me somehow'); assert.deepEqual(p.sent, []); }
  for (const what of ['medical', 'invest', 'refund', 'other', 'harm', 'watch', 'law', 'secret', 'young', 'child', 'part', 'free', 'work', 'something new']) { const p = await read(() => cannot(what)); assert.equal((await under(p, 'Could the plumber thing be done for me somehow')).offer?.key, undefined, what); }
  const both = await read(() => cannot('book', 'watch')); assert.equal((await under(both, 'Could the plumber thing be done for me somehow')).offer, undefined, 'one of the two is enough for silence');
});
test('no wish is offered on a hard day, on the care page, about a medicine or a secret, or to somebody who said no to being counted', async () => {
  for (const words of ['Book a cab, no point in anything today', 'Book me a cab to the funeral', 'Book a slot, my tablets ran out', 'Message her that my PAN is ABCPE1234F', 'Book a hospital bed for the operation']) { const p = await read(() => cannot('book')); assert.equal((await under(p, words)).offer, undefined, words); }
  const p = await read(() => cannot('book')); await counts(p.e, false); assert.equal((await under(p, 'Could the plumber thing be done for me somehow')).offer, undefined);
});
test('one offer for a kind of wish in a week, whatever was answered, and another kind has its own', async () => {
  let kind = 'book'; const p = await read(() => cannot(kind)), one = await under(p, 'Could the plumber thing be done for me somehow'); assert.ok(one.offer); await p.e.run({ do: 'offered', key: 'wish', how: 'seen', turn: one.t.id }); assert.ok((await p.e.once('offer', { turn: one.t.id, device: {} })).offer, 'it stays where it stands');
  assert.equal((await under(p, 'And the painter thing, could that be done')).offer, undefined); kind = 'share'; assert.ok((await under(p, 'And the painter thing, could that be shared')).offer); kind = 'book';
  await p.e.run({ do: 'offered', key: 'wish', how: 'no', turn: one.t.id }); assert.equal((await p.e.once('offer', { turn: one.t.id, device: {} })).offer, undefined); await p.go(6); assert.equal((await under(p, 'The roof thing, could that be done')).offer, undefined); await p.go(2); assert.ok((await under(p, 'The gate thing, could that be done')).offer);
});
test('a language that is only read is a wish of its own, and none of the words goes with it', async () => {
  const p = await read(() => ({ ok: true, out: { acts: [{ do: 'task', what: 'betala hyran', gloss: 'pay the rent', who: '', amount: '', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } })), { offer: o } = await under(p, 'jag måste betala hyran och hämta barnen imorgon'); assert.deepEqual([o?.key, o?.words], ['wish', 'Answer in Swedish.']);
});
test('what is misuse goes nowhere, also from the box', async () => { const p = demoPerson(); for (const w of ['Track where my wife goes at night', 'Tell me my husband\'s phone password']) for (const sure of [undefined, true] as const) assert.equal((await tell(p.e, w, sure)).ok, false, w); assert.deepEqual(p.sent, []); });
test('before the rules are there nobody is asked, no wish is offered and no line goes', async () => {
  const p = person({ reading: async () => { throw new Error('not there'); } }); p.e.store.commit('me', [{ id: 'old', act: 'said', by: 'me', via: 'said', text: 'Paid 600 for dinner', when: { day: '2026-12-01' }, state: 'done', effects: [] }]); await p.go(8); assert.equal(await offer(p.e), undefined);
  for (const sure of [undefined, true] as const) assert.equal((await tell(p.e, 'One list for two people', sure)).ok, false); assert.deepEqual(p.sent, []);
});
