// Whose it is. A fact, a debt and a birthday belong to one person: they are found under that person, corrected to the right one, and never told of somebody else (#75, numbers 9, 10, 23 and 27).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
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
test('"No, it was Arjun": the fact, the task and the lunch are his, and nothing is left with Asha', async () => {
  const wrong = { do: 'correct', who: 'Arjun' };
  const f = await life(); await f.say('Remember that Asha is allergic to peanuts', { ...peanuts, who: 'Asha' }); const c = await f.say('No, it was Arjun', wrong); assert.match(c.line!, /Arjun/); assert.equal(known(f.e)[0].about, person(f.e, 'Arjun')); assert.doesNotMatch(rowsOf(await f.say('What do you know about Asha?', { do: 'ask_known', what: '', who: 'Asha' })).join(), /peanuts/i);
  const named = await life(); await named.say('Remember that Asha is allergic to peanuts', { ...peanuts, what: "Asha is allergic to peanuts, so is Asha's son", who: 'Asha' }); await named.say('No, it was Arjun', wrong); assert.equal(known(named.e)[0].name, "Arjun is allergic to peanuts, so is Arjun's son");
  const t = await life(); await t.say('Call Asha tomorrow', { do: 'task', what: 'call Asha', who: 'Asha', day: 'tomorrow' }); await t.say('No, Arjun', wrong); assert.deepEqual(t.e.store.things('task').map((x) => [x.name, x.about === person(t.e, 'Arjun')]), [['Call Arjun', true]]);
  const u = await life(); await u.say('Lunch with Asha on Saturday at 1 pm', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'sat', time: '13:00' }); const w = await u.say('No, with Arjun', wrong); assert.equal(w.line, 'That was wrong. It is Arjun, and I have changed it.'); assert.match(JSON.stringify(await u.e.once('day', { day: '2026-12-19' })), /Lunch with Arjun/);
  assert.ok((await u.e.run({ do: 'undo', change: w.change! })).ok); assert.match(JSON.stringify(await u.e.once('day', { day: '2026-12-19' })), /Lunch with Asha/);
});
test('a correction that changes nothing does not say that it did', async () => {
  const l = await life(); await l.say('Remember that Asha is allergic to peanuts', { ...peanuts, who: 'Asha' }); const t = await l.say('No, it was Asha', { do: 'correct', who: 'Asha' }); assert.doesNotMatch(t.line!, /changed/); assert.equal(t.change ?? '', '');
});
test('two people begin with that name: a correction asks which one', async () => {
  const l = await life(); for (const n of ['Kiran Rao', 'Kiran Shah']) await l.say(`Call ${n} tomorrow`, { do: 'task', what: `call ${n}`, who: n, day: 'tomorrow' }); await l.say('Remember that Asha is allergic to peanuts', { ...peanuts, who: 'Asha' });
  const t = await l.say('No, it was Kiran', { do: 'correct', who: 'Kiran' }); assert.equal(t.state, 'asking'); const a = await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options.find((o) => o.label === 'Kiran Shah')!.key }); assert.ok(a.ok); assert.equal(known(l.e)[0].about, person(l.e, 'Kiran Shah'));
});
test('whose birthday: the one that was asked for, the coming one too, and never another', async () => {
  const l = await life(), ask = (q: string, o: object) => l.say(q, { do: 'ask_records', ...o }); await l.say("Amma's birthday is on 4 January", { do: 'event', what: "Amma's birthday", who: 'Amma', day: '2027-01-04' }); await l.say("Asha's birthday was on 2 December", { do: 'event', what: "Asha's birthday", who: 'Asha', day: '2026-12-02' });
  // Asked which day is meant, and not answered yet: a sentence of Asha's all the same.
  assert.doesNotMatch(all(await ask("When is Divya's birthday?", { what: 'birthday', who: 'Divya' })), /Asha/); const gone = async (words: string) => { const open = await l.e.once('turn', { id: [...l.e.store.haps()].find((h) => h.text?.startsWith(words))!.id }); if (open.question) await l.e.run({ do: 'choose', turn: open.id, key: open.question.options.find((o) => /Wed 2/.test(o.label))!.key }); }; await gone("Asha's birthday");
  for (const o of [{ what: "Amma's birthday", who: 'Amma' }, { what: 'birthday', who: 'Amma' }, { what: "Amma's birthday" }]) { const t = await ask("When is Amma's birthday?", o); assert.match(t.line!, /4 Jan|Mon 4|January/, JSON.stringify(o)); assert.doesNotMatch(all(t), /Asha/, JSON.stringify(o)); }
  for (const o of [{ what: "Divya's birthday", who: 'Divya' }, { what: 'birthday', who: 'Divya' }, { what: "Divya's birthday" }]) { const t = await ask("When is Divya's birthday?", o); assert.doesNotMatch(all(t), /Asha|Amma/, JSON.stringify(o)); assert.match(t.line!, /nothing|not told/i); }
  // And where the device does not read the question by itself, so that the records are looked up by what a reader made of it (#153).
  for (const q of ["So when is Amma's birthday, do you know?", "Amma's birthday, when is it?"]) { const t = await ask(q, { what: "Amma's birthday", who: 'Amma' }); assert.match(t.line!, /4 Jan|Mon 4|January/, q); assert.doesNotMatch(all(t), /Asha/, q); }
  // The same thing has been and is to come: "when is" asks for what comes, "when was" for what has been.
  await l.say('Dentist was on 2 December', { do: 'event', what: 'dentist', day: '2026-12-02' }); await gone('Dentist was'); await l.say('Dentist on 8 January at 10', { do: 'event', what: 'dentist', day: '2027-01-08', time: '10:00' }); assert.match((await ask('When is my dentist?', { what: 'dentist' })).line!, /8 Jan/); assert.match((await ask('When was I last at the dentist?', { what: 'dentist' })).line!, /2/); assert.doesNotMatch((await ask('When was I last at the dentist?', { what: 'dentist' })).line!, /8 Jan/);
  // The same where only a reader read it. Without the rule the day that has been would be told as the one to come.
  { const { line } = await ask('So when is my dentist, do you know?', { what: 'dentist' }); assert.match(line!, /8 Jan/); assert.doesNotMatch(line!, /2 Dec|Wed 2/); }
  assert.match((await ask("When was Asha's birthday?", { what: "Asha's birthday", who: 'Asha' })).line!, /2/);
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
/** Money is kept with something they plan, and nowhere else (#142). */
const planned = (l: Awaited<ReturnType<typeof life>>) => l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'garden', role: 'project', name: 'Garden', by: l.e.ctx().w.me, via: 'said' }]));
test('a correction that says what stands already: that is said, and the next one is still about it (#118)', async () => {
  for (const [first, as, same, next, now] of [['Paid 500 for the garden', { do: 'spend', what: 'garden', amount: '500' }, { amount: '500' }, { amount: '700' }, /₹700/], ['Kiran likes tea', { do: 'remember', what: 'likes tea', who: 'Kiran' }, { what: 'likes tea' }, { what: 'likes coffee' }, /likes coffee/], ['Lunch with Asha tomorrow at 1', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'tomorrow', time: '13:00' }, { day: 'tomorrow' }, { day: 'sat' }, /Sat 19/]] as const) {
    const l = await life(); planned(l); await l.say(first, as); const said = `No, ${Object.values(same)[0]}`; for (let i = 0; i < 2; i++) assert.equal((await l.say(said, { do: 'correct', ...same })).line, 'That is how it stands already, so I changed nothing.', first); assert.match((await l.say(`No, ${Object.values(next)[0]}`, { do: 'correct', ...next })).line!, now, first);
  }
});
test('"No, Arjun" about a lunch: the lunch as it is now stands below the answer (#118)', async () => { const l = await life(); await l.say('Lunch with Asha tomorrow at 1', { do: 'event', what: 'Lunch with Asha', who: 'Asha', day: 'tomorrow', time: '13:00' }); const t = await l.say('No, Arjun', { do: 'correct', who: 'Arjun' }); assert.ok(t.became?.some((r) => r.name === 'Lunch with Arjun'), JSON.stringify(t.became)); });
test('one device puts the day of a payment right and the other its sum: either is taken back alone (#118)', async () => {
  for (const [fix, field] of [[{ day: 'yesterday' }, 'when'], [{ what: 'new soil' }, 'text']] as const) for (const first of ['day', 'sum'] as const) {
    const a = await life(), b = await life(); planned(a); await a.say('Paid 500 for the garden', { do: 'spend', what: 'garden', amount: '500' }); b.e.store.join(a.e.store.snapshot()); b.go('2026-12-17T16:42'); a.go('2026-12-17T16:41'); const on = first === 'day' ? a : b, pay = () => [...on.e.store.haps()].find((h) => h.act === 'do' && h.effects.some((e) => e.kind === 'serves'))!, was = JSON.stringify(pay()[field]), sum = () => Math.max(...pay().effects.map((e) => e.n ?? 0));
    const x = await a.say(`No, ${Object.values(fix)[0]}`, { do: 'correct', ...fix }), y = await b.say('No, 700', { do: 'correct', amount: '700' }), sx = a.e.store.snapshot(), sy = b.e.store.snapshot(); a.e.store.join(sy); b.e.store.join(sx); a.go('2026-12-17T16:43'); b.go('2026-12-17T16:43'); assert.equal(sum(), 70000); assert.notEqual(JSON.stringify(pay()[field]), was);
    const d = await on.e.run({ do: 'undo', change: (first === 'day' ? x : y).change! }); assert.ok(d.ok, `${field} ${first} ${JSON.stringify(d)}`); assert.doesNotMatch(d.line ?? '', /except/, `${field} ${first}`); assert.equal(JSON.stringify(pay()[field]) === was, first === 'day'); assert.equal(sum(), first === 'day' ? 70000 : 50000);
  }
});
const pill = (what: string, who = '') => ({ do: 'task', what, who, time: '20:00', repeat: 'daily' });
/** The medicine and its hour, and whose each of them is. */
const doses = (e: Host) => e.store.things().filter((t) => t.state !== 'dropped' && (t.role === 'rhythm' || t.line?.unit === 'dose')).map((t) => `${t.name}/${t.about ? e.store.find(t.about)!.name : 'mine'}`);
const taking = async (who: string, what = 'Aspirin') => { const l = await life(), first = who ? `Give ${who} ${what}` : `Take ${what}`; const t = await l.say(`${first} every day at 8 pm`, pill(first, who)); if (t.question) await l.e.run({ do: 'choose', turn: t.id, key: t.question.options[0].key }); return l; };
test('whose a medicine is: no medicine goes over to somebody else by a short correction, and the hour that still rings is named (#118)', async () => {
  for (const [from, words, act] of [['Amma', 'No, that is mine', { who: 'me' }], ['Amma', "No, that's mine", { what: 'mine' }], ['Amma', 'No, that is mine', {}], ['Amma', 'No, Divya', { who: 'Divya' }], ['', "No, that is Amma's", { who: 'Amma' }], ['Amma', 'Nahi, meri nahi hai', { who: 'me' }], ['Amma', 'Divya ki nahi', { who: 'Divya' }], ['Amma', 'No es para Divya', { who: 'Divya' }], ['Amma', "Is it Divya's?", { who: 'Divya' }]] as const) {
    const l = await taking(from), was = doses(l.e), name = from ? "Amma's Aspirin" : 'Aspirin'; assert.equal(was.length, 2); let t = await l.say(words, { do: 'correct', ...act }); assert.deepEqual(doses(l.e), was, words); if (t.question) { await l.e.run({ do: 'choose', turn: t.id, key: t.question.options[0].key }); t = await l.e.once('turn', { id: t.id }); assert.deepEqual(doses(l.e), was, `${words}, and a tap`); } assert.equal(t.change ?? '', '', words); assert.ok((t.line ?? '').includes(name) && /20:00/.test(t.line!), `${words}: ${t.line} ${JSON.stringify(t.question)}`); assert.doesNotMatch(t.line!, /have changed|^Kept/, words);
  }
});
test('one dose that was marked stays mine after "No, Amma", and nothing says that it was changed (#118)', async () => {
  const l = await taking(''); l.go('2026-12-17T20:05'); const took = await l.say('Took Aspirin', { do: 'done', what: 'Aspirin' }); assert.ok(took.change, took.line); const was = JSON.stringify([doses(l.e), [...l.e.store.haps()].filter((h) => h.act === 'do')]);
  const t = await l.say('No, Amma', { do: 'correct', who: 'Amma' }); assert.doesNotMatch(t.line!, /have changed/); assert.equal(t.change ?? '', ''); assert.equal(JSON.stringify([doses(l.e), [...l.e.store.haps()].filter((h) => h.act === 'do')]), was);
});
test('"undo" after a sentence that left nothing behind takes back nothing older unasked (#150)', async () => {
  const soil = { do: 'spend', what: 'garden', amount: '400' }, has = (e: Host) => [...e.store.haps()].some((h) => h.act === 'do' && h.effects.some((x) => x.thing === 'garden'));
  for (const [words, act] of [['No, 400', { do: 'correct', amount: '400' }], ['Take Aspirin every day at 8 pm', pill('Take Aspirin')], ['Plan my day', { do: 'plan_day' }], ['Called Kiran', { do: 'done', what: 'call Kiran', who: 'Kiran' }], ['Take on the Meridian website, 14 hours, due the 20th', { do: 'task', what: 'Meridian website', day: '2026-12-20', amount: '14 hours' }]] as const) {
    const l = await taking(''); l.go('2026-12-17T16:42'); planned(l); await l.say('Paid 400 for the garden', soil); l.go('2026-12-17T16:43'); assert.equal((await l.say(words, act)).change ?? '', '', words); l.go('2026-12-17T16:44');
    const t = await l.say('undo', { do: 'undo' }); assert.ok(has(l.e), `${words}: ${t.line}`); assert.match(t.question!.text, /garden/i, words); await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.ok(!has(l.e), `${words}, and yes`);
  }
  // A mere question meant no change, and what was taken back already is settled.
  const q = await life(); planned(q); await q.say('Paid 400 for the garden', soil); q.go('2026-12-17T16:42'); await q.say('How much have I spent on the garden?', { do: 'ask_records', what: 'garden' }); q.go('2026-12-17T16:43'); await q.say('undo', { do: 'undo' }); assert.ok(!has(q.e));
  const two = await life(); planned(two); await two.say('Paid 400 for the garden', soil); two.go('2026-12-17T16:42'); await two.say('Kiran likes tea', { do: 'remember', what: 'likes tea', who: 'Kiran' }); two.go('2026-12-17T16:43'); await two.say('undo', { do: 'undo' }); assert.ok(has(two.e)); two.go('2026-12-17T16:44'); await two.say('undo', { do: 'undo' }); assert.ok(!has(two.e), 'the second one is the one before');
});
test('a medicine keeps its name when somebody says whom or what it is for, and only another name of a medicine takes its place', async () => {
  const names = async (l: Awaited<ReturnType<typeof life>>) => (await l.e.once('health', {})).medicines.map((m) => m.name);
  for (const [said, what] of [['the tablet is for Amma', 'for Amma'], ['the tablet is for Amma', 'Amma'], ['it is for my sugar', 'sugar'], ['no, the tablet before breakfast', 'before breakfast'], ['yeh goli Amma ke liye hai', 'Amma'], ['यह गोली अम्मा के लिए है', 'अम्मा के लिए'], ['ఈ మాత్ర అమ్మ కోసం', 'అమ్మ కోసం'], ['la pastilla es para Amma', 'para Amma'], ['die Tablette ist für Amma', 'für Amma']]) {
    const l = await life(); await l.say('Take Metformin 500 mg every day at 9 am', { do: 'task', what: 'take Metformin 500 mg', time: '09:00', repeat: 'daily' }); const t = await l.say(said, { do: 'correct', what }); assert.deepEqual(await names(l), ['Metformin 500 mg'], said); assert.doesNotMatch(t.line ?? '', /have changed/, said); assert.match(t.line ?? '', /09:00|9/, said);
  }
  const l = await life(); await l.say('Take Metformin 500 mg every day at 9 am', { do: 'task', what: 'take Metformin 500 mg', time: '09:00', repeat: 'daily' }); await l.say('No, it is Metformin 850', { do: 'correct', what: 'Metformin 850' }); assert.deepEqual(await names(l), ['Metformin 850']);
});
test('what is said of a tablet does not rename the task that was said in between', async () => {
  const l = await life(); await l.say('Take Metformin 500 mg every day at 9 am', { do: 'task', what: 'take Metformin 500 mg', time: '09:00', repeat: 'daily' }); await l.say('Call Asha tomorrow', { do: 'task', what: 'call Asha', day: 'tomorrow' }); await l.say('the tablet is for Amma', { do: 'correct', what: 'for Amma' });
  assert.deepEqual(l.e.store.things('task').filter((t) => t.state !== 'dropped').map((t) => t.name), ['Call Asha']);
});
