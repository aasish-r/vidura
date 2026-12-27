// Whose it is. A fact, a debt and a birthday belong to one person: they are found under that person, corrected to the right one, and never told of somebody else (#75, numbers 9, 10, 23 and 27).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { type Act, life as begin, type Life } from './acted.ts';
import { createOwn as createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
/** One life whose sentences are read by hand, as a model would give them: a name stands in for itself. */
async function life(sql = nodeSql()) {
  let now = at('2026-12-17T16:40'), acts: object[] = []; const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql, relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  return { e, go: (s: string) => { now = at(s); e.tick(); }, async say(words: string, ...as: object[]): Promise<Turn> { acts = as; const t = await e.say(words); await e.idle(); return t; } };
}
const known = (e: Host) => e.store.things('known').filter((t) => t.state !== 'dropped'), rowsOf = (t: Turn) => (t.lists ?? []).flatMap((l) => l.rows.map((r) => r.name)), all = (t: Turn) => [t.line ?? '', ...rowsOf(t)].join(' | '), person = (e: Host, name: string) => e.store.things('person').find((p) => p.name === name)?.id;
const peanuts = { do: 'remember', what: 'allergic to peanuts', who: 'Kiran' };

test('a fact is found under the person it is about, however the question was read, and says whose it is', async () => {
  const l = await life(); await l.say('Remember that Kiran is allergic to peanuts', peanuts);
  for (const q of [{ do: 'ask_known', what: '', who: 'Kiran' }, { do: 'ask_known', what: 'Kiran', who: 'Kiran' }, { do: 'ask_known', what: 'Kiran' }, { do: 'ask_known', what: 'food', who: 'Kiran' }, { do: 'ask_known', what: 'allergic', who: 'Kiran' }, { do: 'ask_records', what: 'allergic', who: 'Kiran' }, { do: 'ask_words', what: 'allergic', who: 'Kiran' }]) { const t = await l.say('What do you know about Kiran?', q); assert.match(all(t), /peanuts/, JSON.stringify(q)); if (q.do === 'ask_known') assert.match(all(t), /Kiran: Allergic to peanuts/, JSON.stringify(q)); }
  assert.match(all(await l.say('Who is allergic to peanuts?', { do: 'ask_known', what: 'allergic peanuts' })), /Kiran: Allergic/);
});
test('a fact that shares no word with the question is found under the person, beside others that share many', async () => {
  const l = await life(); await l.say('Remember that Kiran lives in Mysuru', { do: 'remember', what: 'lives in Mysuru', who: 'Kiran' }); await l.say('Remember that Kiran wants green tea with honey', { do: 'remember', what: 'Kiran wants green tea with honey', who: 'Kiran' }); assert.match(all(await l.say('What do you know about Kiran and green tea with honey?', { do: 'ask_known', what: 'green tea honey', who: 'Kiran' })), /Kiran: Lives in Mysuru/);
});
test('what is known of one person is never told of another', async () => {
  const l = await life(); await l.say('Remember that Kiran is allergic to peanuts', peanuts); await l.say('Remember that Asha likes tea', { do: 'remember', what: 'likes tea', who: 'Asha' });
  for (const q of [{ do: 'ask_known', what: 'allergic', who: 'Asha' }, { do: 'ask_records', what: 'allergic', who: 'Asha' }, { do: 'ask_known', what: 'allergic to peanuts', who: 'Divya' }]) assert.doesNotMatch(rowsOf(await l.say('Is Asha allergic to anything?', q)).join(), /peanuts/i, JSON.stringify(q));
  for (const q of [{ do: 'ask_known', what: 'tea', who: 'Kiran' }, { do: 'ask_records', what: 'tea', who: 'Kiran' }]) assert.doesNotMatch(rowsOf(await l.say('Does Kiran like tea?', q)).join(), /tea/i, JSON.stringify(q));
});
test('"No, it was Arjun": the fact, the debt, the task and the lunch are his, and nothing is left with Asha', async () => {
  const wrong = { do: 'correct', who: 'Arjun' };
  const f = await life(); await f.say('Remember that Asha is allergic to peanuts', { ...peanuts, who: 'Asha' }); const c = await f.say('No, it was Arjun', wrong); assert.match(c.line!, /Arjun/); assert.equal(known(f.e)[0].about, person(f.e, 'Arjun')); assert.doesNotMatch(rowsOf(await f.say('What do you know about Asha?', { do: 'ask_known', what: '', who: 'Asha' })).join(), /peanuts/i);
  const named = await life(); await named.say('Remember that Asha is allergic to peanuts', { ...peanuts, what: "Asha is allergic to peanuts, so is Asha's son", who: 'Asha' }); await named.say('No, it was Arjun', wrong); assert.equal(known(named.e)[0].name, "Arjun is allergic to peanuts, so is Arjun's son");
  const d = await life(); await d.say('Lent Asha 500', { do: 'lend', who: 'Asha', amount: '500' }); await d.say('No, it was Arjun', wrong); const owed = JSON.stringify(await d.e.once('haveOwe', {})); assert.match(owed, /Arjun owes you/); assert.doesNotMatch(owed, /Asha/); assert.ok(![...d.e.store.haps()].some((h) => h.act === 'do' && /Asha/.test(h.text ?? '')));
  const t = await life(); await t.say('Call Asha tomorrow', { do: 'task', what: 'call Asha', who: 'Asha', day: 'tomorrow' }); await t.say('No, Arjun', wrong); assert.deepEqual(t.e.store.things('task').map((x) => [x.name, x.about === person(t.e, 'Arjun')]), [['Call Arjun', true]]);
  const u = await life(); await u.say('Lunch with Asha on Saturday at 1 pm', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'sat', time: '13:00' }); const w = await u.say('No, with Arjun', wrong); assert.equal(w.line, 'That was wrong. It is Arjun, and I have changed it.'); assert.match(JSON.stringify(await u.e.once('day', { day: '2026-12-19' })), /Lunch with Arjun/);
  assert.ok((await u.e.run({ do: 'undo', change: w.change! })).ok); assert.match(JSON.stringify(await u.e.once('day', { day: '2026-12-19' })), /Lunch with Asha/);
});
test('a correction that changes nothing does not say that it did', async () => {
  const l = await life(); await l.say('Remember that Asha is allergic to peanuts', { ...peanuts, who: 'Asha' }); const t = await l.say('No, it was Asha', { do: 'correct', who: 'Asha' }); assert.doesNotMatch(t.line!, /changed/); assert.equal(t.change ?? '', '');
});
test('two people begin with that name: a correction asks which one, and it is the one that is tapped', async () => {
  const l = await begin('2026-12-17T16:40'); for (const n of ['Kiran Rao', 'Kiran Shah']) await l.say(`Call ${n} tomorrow`, [{ do: 'task', what: `Call ${n}`, who: n, day: '2026-12-18' }]); await l.say('Asha is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Asha' }]); const was = known(l.e)[0].about; assert.equal(was, person(l.e, 'Asha'));
  // Where the AI passes the name on without asking, nothing goes to one of the two by a guess.
  await l.say('No, it was Kiran', [{ do: 'correct', who: 'Kiran' }]); assert.equal(known(l.e)[0].about, was); await l.say('Asha is allergic to nuts too', [{ do: 'avoid', what: 'Nuts', whose: 'Asha' }]);
  const t = await l.asks('No, it was Kiran', [], { sure: false, ask: 'Which Kiran?', options: ['Kiran Rao', 'Kiran Shah'] }); assert.equal(t.state, 'asking'); assert.equal(known(l.e).filter((x) => x.about === was).length, 2); await l.tap(t, t.question!.options.find((o) => o.label === 'Kiran Shah')!.key, [{ do: 'correct', who: 'Kiran Shah' }]); assert.deepEqual(known(l.e).map((x) => x.about).sort(), [was, person(l.e, 'Kiran Shah')].sort());
});
test('whose birthday: the one that was asked for, the coming one too, and never another', async () => {
  const l = await begin('2026-12-17T16:40'), ask = (what: string, more: Act = {}) => l.say(`when is ${what}`, [{ do: 'ask_records', kind: 'when', what, ...more }]); await l.say('x', [{ do: 'event', what: "Amma's birthday", who: 'Amma', day: '2027-01-04' }]); await l.say('y', [{ do: 'event', what: "Asha's birthday", who: 'Asha', day: '2026-12-02' }]);
  for (const t of [await ask("Amma's birthday", { who: 'Amma' }), await ask('Birthday', { who: 'Amma' }), await ask("Amma's birthday")]) { assert.match(t.line!, /4 Jan/); assert.doesNotMatch(all(t), /Asha/); }
  for (const t of [await ask("Divya's birthday", { who: 'Divya' })]) { assert.doesNotMatch(all(t), /4 Jan|2 Dec/, all(t)); assert.match(t.line!, /nothing|not told|no /i); }
  // The same thing has been and is to come: "when is" asks for what comes, "when was" for what has been.
  await l.say('z', [{ do: 'event', what: 'Dentist', day: '2026-12-02' }]); await l.say('z', [{ do: 'event', what: 'Dentist', day: '2027-01-08', time: '10:00' }]); assert.match((await ask('Dentist')).line!, /8 Jan/); assert.doesNotMatch((await ask('Dentist')).line!, /2 Dec/); const last = (await ask('Dentist', { kind: 'last' })).line!; assert.match(last, /2 Dec|The 2nd/); assert.doesNotMatch(last, /8 Jan/);
});

/** The same life on two devices, apart for a while. */
async function apart() {
  const a = await life(), b = await life(); await a.say('Remember that Amma is allergic to nuts', { do: 'remember', what: 'Amma is allergic to nuts', who: 'Amma' }); b.e.store.join(a.e.store.snapshot()); const { id } = known(a.e)[0];
  await b.e.run({ do: 'edit', id, set: { text: 'Amma is allergic to nuts and prawns' } }); a.go('2026-12-18T10:00'); await a.e.run({ do: 'edit', id, set: { text: 'Amma is not allergic to nuts' } });
  const meet = () => { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); a.e.tick(); b.e.tick(); }; meet(); return { a, b, meet };
}
type Asked = { id: string; asks?: { paper: string; key: string; text: string; options: { key: string; label: string }[] } };
const question = async (e: Host) => ((await e.once('bell', {})).questions as Asked[]).filter((q) => q.asks?.key === 'versions');
test('a fact that two devices corrected apart is asked about, and until then both are said and neither leads', async () => {
  const { a, b, meet } = await apart(); for (const { e } of [a, b]) { const [q] = await question(e); assert.deepEqual(q.asks!.options.map((o) => o.label).sort(), ['Amma is allergic to nuts and prawns', 'Amma is not allergic to nuts', 'Both are right']); }
  const t = await a.say('What is Amma allergic to?', { do: 'ask_known', what: 'allergic', who: 'Amma' }); assert.match(t.line!, /nuts and prawns.*not allergic|not allergic.*nuts and prawns/); assert.equal(t.line, 'You told me: “Amma is allergic to nuts and prawns”. You also told me: “Amma is not allergic to nuts”. The bell asks which is right.');
  const [q] = await question(a.e), right = q.asks!.options.find((o) => /prawns/.test(o.label))!; assert.ok((await a.e.run({ do: 'paper', paper: q.asks!.paper, key: 'versions', option: right.key })).ok); assert.deepEqual(known(a.e).map((k) => k.name), ['Amma is allergic to nuts and prawns']); assert.deepEqual(await question(a.e), []);
  b.go('2026-12-18T12:00'); meet(); assert.deepEqual(known(b.e).map((k) => k.name), ['Amma is allergic to nuts and prawns']); assert.deepEqual(await question(b.e), []); assert.match((await b.say('What is Amma allergic to?', { do: 'ask_known', what: 'allergic', who: 'Amma' })).line!, /prawns/);
});
test('the same for a fact that is no allergy: both are said, and no model picks one', async () => {
  const a = await life(), b = await life(); await a.say('Remember that Amma lives in Pune', { do: 'remember', what: 'Amma lives in Pune', who: 'Amma' }); b.e.store.join(a.e.store.snapshot()); const { id } = known(a.e)[0]; await b.e.run({ do: 'edit', id, set: { text: 'Amma lives in Mysuru' } }); a.go('2026-12-18T10:00'); await a.e.run({ do: 'edit', id, set: { text: 'Amma lives in Goa' } }); a.e.store.join(b.e.store.snapshot()); a.e.tick();
  const t = await a.say('Where does Amma live?', { do: 'ask_known', what: 'lives', who: 'Amma' }); assert.match(t.line!, /two devices/i); assert.match(t.line!, /Mysuru/); assert.match(t.line!, /Goa/);
});
test('both may be right, and then nobody asks again', async () => {
  const { a, b, meet } = await apart(), [q] = await question(a.e); assert.ok((await a.e.run({ do: 'paper', paper: q.asks!.paper, key: 'versions', option: 'both' })).ok); assert.equal(known(a.e).length, 2); assert.deepEqual(await question(a.e), []); meet(); assert.deepEqual(await question(b.e), []);
  assert.equal((await a.e.run({ do: 'paper', paper: q.asks!.paper, key: 'versions', option: 'x' })).ok, false); assert.equal(known(b.e).length, 2);
});
test('a correction that says what stands already: that is said, and the next one is still about it (#118)', async () => {
  for (const [first, as, same, next, now] of [['Paid the plumber 500', { do: 'spend', what: 'plumber', amount: '500' }, { amount: '500' }, { amount: '700' }, /₹700/], ['Kiran likes tea', { do: 'remember', what: 'likes tea', who: 'Kiran' }, { what: 'likes tea' }, { what: 'likes coffee' }, /likes coffee/], ['Lunch with Asha tomorrow at 1', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'tomorrow', time: '13:00' }, { day: 'tomorrow' }, { day: 'sat' }, /Sat 19/]] as const) {
    const l = await life(); await l.say(first, as); const said = `No, ${Object.values(same)[0]}`; for (let i = 0; i < 2; i++) assert.equal((await l.say(said, { do: 'correct', ...same })).line, 'That is how it stands already, so I changed nothing.', first); assert.match((await l.say(`No, ${Object.values(next)[0]}`, { do: 'correct', ...next })).line!, now, first);
  }
});
test('"No, Arjun" about a lunch: the lunch as it is now stands below the answer (#118)', async () => { const l = await life(); await l.say('Lunch with Asha tomorrow at 1', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'tomorrow', time: '13:00' }); const t = await l.say('No, Arjun', { do: 'correct', who: 'Arjun' }); assert.ok(t.became?.some((r) => r.name === 'Lunch with Arjun'), JSON.stringify(t.became)); });
test('one device puts the day of a payment right and the other its sum: either is taken back alone (#118)', async () => {
  for (const [fix, field] of [[{ day: 'yesterday' }, 'when'], [{ what: 'electrician' }, 'text']] as const) for (const first of ['day', 'sum'] as const) {
    const a = await life(), b = await life(); await a.say('Paid the plumber 500', { do: 'spend', what: 'plumber', amount: '500' }); b.e.store.join(a.e.store.snapshot()); b.go('2026-12-17T16:42'); a.go('2026-12-17T16:41'); const on = first === 'day' ? a : b, pay = () => [...on.e.store.haps()].find((h) => h.act === 'do' && h.effects.some((e) => e.kind === 'moves'))!, was = JSON.stringify(pay()[field]), sum = () => Math.max(...pay().effects.map((e) => e.n ?? 0));
    const x = await a.say(`No, ${Object.values(fix)[0]}`, { do: 'correct', ...fix }), y = await b.say('No, 700', { do: 'correct', amount: '700' }), sx = a.e.store.snapshot(), sy = b.e.store.snapshot(); a.e.store.join(sy); b.e.store.join(sx); a.go('2026-12-17T16:43'); b.go('2026-12-17T16:43'); assert.equal(sum(), 70000); assert.notEqual(JSON.stringify(pay()[field]), was);
    const d = await on.e.run({ do: 'undo', change: (first === 'day' ? x : y).change! }); assert.ok(d.ok, `${field} ${first} ${JSON.stringify(d)}`); assert.doesNotMatch(d.line ?? '', /except/, `${field} ${first}`); assert.equal(JSON.stringify(pay()[field]) === was, first === 'day'); assert.equal(sum(), first === 'day' ? 70000 : 50000);
  }
});
// Whose a medicine is (#147). The one who takes it rings, and nobody else; and it goes over only on the card, with both names on it.
const D = '2026-12-17', ASP: Act = { do: 'med_set', name: 'Aspirin', times: ['20:00'] }, HERS: Act = { ...ASP, whose: 'Amma' }, hers = "Amma's Aspirin", MINE = { do: 'med_set', of: hers, whose: 'me' } as Act;
const taking = async (...set: Act[]) => { const l = await begin(`${D}T16:40`); await l.say('set', set); return l; };
test('"No, that is mine" right after it was set up: a card with both names, nothing before the yes, and then it rings for the right person alone (#147)', async () => {
  for (const [set, act, is, was] of [[HERS, MINE, 'Aspirin', hers], [HERS, { do: 'med_set', of: hers, whose: 'Divya' }, "Divya's Aspirin", hers], [ASP, { do: 'med_set', of: 'Aspirin', whose: 'Amma' }, hers, 'Aspirin']] as unknown as [Act, Act, string, string][]) {
    const l = await taking(set), t = await l.asks('No, that is mine', [act]), row = t.medicines!.rows[0]; assert.equal(row.how, 'change'); assert.notEqual(row.before!.whoName, row.now.whoName, 'both names are on it'); assert.deepEqual(l.open(D, '2026-12-18'), [`17 20:00 ${was}`, `18 20:00 ${was}`]);
    await l.right(t); assert.deepEqual(l.open(D, '2026-12-18'), [`17 20:00 ${is}`, `18 20:00 ${is}`]); assert.equal(l.meds().length, 1); const who = l.e.store.things('rhythm').find((x) => x.state !== 'dropped')!.about; assert.equal(who && who !== l.e.ctx().w.me ? l.e.store.find(who)!.name : '', is.includes("'") ? is.split("'")[0] : ''); await l.undo(await l.turn(t.id)); assert.deepEqual(l.meds(), [`${was} 20:00`]);
  }
});
test('two hours with a last day, a first day and every other day go along to the other person (#147)', async () => {
  for (const more of [{ times: ['08:00', '20:00'], until: '2027-01-05' }, { day: '2026-12-21' }, { every: 'day', each: 2, day: '2026-12-18' }, { every: 'week', on: [1] }] as Act[]) { const l = await taking({ ...HERS, ...more }), was = l.open(D, '2026-12-31'); assert.ok(was.length); await l.say('mine', [MINE]); assert.deepEqual(l.open(D, '2026-12-31'), was.map((x) => x.replace("Amma's ", '')), JSON.stringify(more)); }
});
test('somebody who has that medicine already keeps their own hours and days: nothing of theirs is cut short (#147, the reader)', async () => {
  for (const [mine, theirs] of [[ASP, { ...HERS, until: '2026-12-21' }], [{ ...ASP, times: ['08:00'] }, HERS]] as [Act, Act][]) { const l = await taking(mine, theirs), was = l.open('2026-12-18', '2026-12-30').filter((x) => !x.includes('Amma')); assert.equal(l.meds().length, 2); await l.say('No, that is mine', [MINE]); const is = l.open('2026-12-18', '2026-12-30'); for (const x of was) assert.ok(is.includes(x), `${x} is gone: ${is}`); assert.equal(new Set(is).size, is.length, 'and nothing rings twice'); }
});
test('an hour that is added for Amma while the other device says "that is mine" rings, and nothing is lost where they meet (#147)', async () => {
  const a = await taking(HERS), b = await begin(`${D}T16:40`); b.e.store.join(a.e.store.snapshot()); a.to('16:41'); b.to('16:42'); await a.say('mine', [MINE]); await b.say('at 8 too', [{ do: 'med_set', of: hers, times: ['08:00', '20:00'] }]); const sa = a.e.store.snapshot(), sb = b.e.store.snapshot(); a.e.store.join(sb); b.e.store.join(sa);
  for (const l of [a, b]) { l.e.tick(); assert.deepEqual(l.open('2026-12-18').map((x) => x.slice(3, 8)), ['08:00', '20:00'], l.open('2026-12-18').join()); }
});
test('one dose that was marked stays marked where the medicine goes to another person, and "not mine" of a dose marks no other one', async () => {
  const l = await taking(ASP); l.to('20:05'); await l.say('Took it', [{ do: 'med_taken', of: 'Aspirin' }]); await l.say('No, Amma', [{ do: 'med_set', of: 'Aspirin', whose: 'Amma' }]); assert.deepEqual(l.all(D).map((x) => x.split(' ').at(-1)), ['done']); assert.deepEqual(l.open('2026-12-18'), [`18 20:00 ${hers}`]);
});
test('"Right" after the last dose of a course sets up nothing that never rings', async () => {
  const l = await taking({ ...HERS, until: '2026-12-18' }), t = await l.asks('mine', [MINE]); l.to('2026-12-20T10:00'); await l.right(t); assert.deepEqual(l.open('2026-12-20', '2026-12-31'), []); assert.deepEqual(l.meds(), []);
});
test('"undo" after a sentence that left nothing behind takes back nothing older unasked (#150)', async () => {
  const LUNCH: Act = { do: 'spend', what: 'Lunch', sum: '400' }, start = async () => { const l = await taking(ASP); l.to('16:42'); await l.say('Lunch 400', [LUNCH]); l.to('16:43'); return l; }, has = (l: Life) => l.haps().some((h) => h.act === 'do' && /lunch/i.test(h.text ?? '')), undo = (l: Life) => l.say('undo', [{ do: 'undo' }]);
  for (const act of [{ do: 'correct', sum: '400' }, { do: 'med_set', of: 'Aspirin', times: ['20:00'] }, { do: 'plan_day', day: D }, { do: 'words', what: 'Called Kiran' }] as Act[]) { const l = await start(); assert.equal((await l.say('x', [act])).change ?? '', '', JSON.stringify(act)); l.to('16:44'); const t = await undo(l); assert.ok(has(l), `${JSON.stringify(act)}: ${t.line}`); assert.match(t.question!.text, /Lunch/); await l.tap(t, t.question!.options[0].key); assert.ok(!has(l), 'and yes'); }
  // A mere question meant no change, and what was taken back already is settled.
  const q = await start(); await q.say('What did I spend today?', [{ do: 'ask_records', kind: 'spent', day: D }]); q.to('16:44'); await undo(q); assert.ok(!has(q)); const two = await start(); await two.say('Kiran likes tea', [{ do: 'remember', what: 'Likes tea', who: 'Kiran' }]); two.to('16:44'); await undo(two); assert.ok(has(two)); two.to('16:45'); await undo(two); assert.ok(!has(two), 'the second one is the one before');
});
test('a medicine keeps its name when it is said whom it is for, and only another name takes its place; the task that was said in between is not touched', async () => {
  const M: Act = { do: 'med_set', name: 'Metformin 500 mg', times: ['09:00'] }, l = await taking(M); await l.say('Call Asha tomorrow', [{ do: 'task', what: 'Call Asha', day: '2026-12-18' }]); await l.say('the tablet is for Amma', [{ do: 'med_set', of: 'Metformin 500 mg', whose: 'Amma' }]); assert.deepEqual(l.meds(), ["Amma's Metformin 500 mg 09:00"]); assert.deepEqual(l.things('task'), ['Call Asha']);
  const n = await taking(M); await n.say('No, it is Metformin 850', [{ do: 'med_set', of: 'Metformin 500 mg', name: 'Metformin 850' }]); assert.deepEqual(n.meds(), ['Metformin 850 09:00']);
});
