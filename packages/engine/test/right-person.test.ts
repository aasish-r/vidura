// Whose it is. A fact, a debt and a birthday belong to one person: they are found under that person, corrected to the right one, and never told of somebody else (#75, numbers 9, 10, 23 and 27).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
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
const pill = (what: string, who = '') => ({ do: 'task', what, who, time: '20:00', repeat: 'daily' });
/** The medicine and its hour, and whose each of them is. */
const doses = (e: Host) => e.store.things().filter((t) => t.state !== 'dropped' && (t.role === 'rhythm' || t.line?.unit === 'dose')).map((t) => `${t.name}/${t.about ? e.store.find(t.about)!.name : 'mine'}`);
const taking = async (who: string, what = 'Aspirin') => { const l = await life(), first = who ? `Give ${who} ${what}` : `Take ${what}`; const t = await l.say(`${first} every day at 8 pm`, pill(first, who)); if (t.question) await l.e.run({ do: 'choose', turn: t.id, key: t.question.options[0].key }); return l; };
test('whose a medicine is: what says the opposite, asks, or names nobody new changes no medicine, and the hour that still rings is named (#118, #147)', async () => {
  for (const [words, act] of [['Nahi, meri nahi hai', { who: 'me' }], ['Divya ki nahi', { who: 'Divya' }], ['No es para Divya', { who: 'Divya' }], ['Não é minha', { who: 'me' }], ["Is it Divya's?", { who: 'Divya' }], ['No, not mine', { who: 'me' }], ['No, for Amma', { who: 'Amma' }], ['No, that is mine and Telma is hers', { who: 'me' }]] as const) {
    const l = await taking('Amma'), was = doses(l.e); assert.equal(was.length, 2); let t = await l.say(words, { do: 'correct', ...act }); assert.deepEqual(doses(l.e), was, words); if (t.question) { await l.e.run({ do: 'choose', turn: t.id, key: t.question.options[0].key }); t = await l.e.once('turn', { id: t.id }); assert.deepEqual(doses(l.e), was, `${words}, and a tap`); } assert.equal(t.change ?? '', '', words); assert.ok((t.line ?? '').includes("Amma's Aspirin") && /20:00/.test(t.line!), `${words}: ${t.line} ${JSON.stringify(t.question)}`); assert.doesNotMatch(t.line!, /have changed|^Kept/, words);
  }
});
test('"No, that is mine" right after it was set up: one question with both names, nothing before the yes, and then it rings for the right person alone (#147)', async () => {
  for (const [from, words, act, to] of [['Amma', 'No, that is mine', { who: 'me' }, ''], ['Amma', "No, that's mine", { what: 'mine' }, ''], ['Amma', 'No, that is mine', {}, ''], ['Amma', 'No, for me', { who: 'me' }, ''], ['Amma', 'Nahi, meri hai', { who: 'me' }, ''], ['Amma', 'No, es mía', { who: 'me' }, ''], ['Amma', 'Nein, das ist meine', { who: 'me' }, ''], ['Amma', 'No, Divya', { who: 'Divya' }, 'Divya'], ['', "No, that is Amma's", { who: 'Amma' }, 'Amma']] as const) {
    const l = await taking(from), was = doses(l.e), t = await l.say(words, { do: 'correct', ...act }), q = t.question!; assert.ok(q, `${words}: ${t.line}`); assert.deepEqual(doses(l.e), was, words); assert.deepEqual(q.options.map((o) => o.key), ['whose', 'leave'], words); for (const n of ['Aspirin', '20:00', from, to]) assert.ok(q.text.includes(n), `${words}: ${q.text}`);
    const no = await taking(from), left = await no.say(words, { do: 'correct', ...act }); await no.e.run({ do: 'choose', turn: left.id, key: 'leave' }); assert.deepEqual(doses(no.e), was, `${words}, left`);
    await l.e.run({ do: 'choose', turn: t.id, key: 'whose' }); const now = l.e.store.things('rhythm').filter((x) => x.state !== 'dropped'); assert.deepEqual(now.map((x) => [x.name, x.about ? l.e.store.find(x.about)!.name : '', x.rule!.at, x.rule!.freq]), [[to ? `${to}'s Aspirin` : 'Aspirin', to, '20:00', 'day']], words);
    const done = await l.e.once('turn', { id: t.id }); assert.ok(done.change); await l.e.run({ do: 'undo', change: done.change! }); assert.deepEqual(doses(l.e).sort(), [...was].sort(), `${words}, undone`);
  }
});
test('"No, that is mine" of two hours with a last day takes both and the day along (#147)', async () => {
  const l = await life(), both = (['08:00', '20:00'] as const).map((time) => ({ ...pill('Aspirin', 'Amma'), time, until: '2027-01-05' })); const t = await l.say('Give Amma Aspirin at 8 am and 8 pm until 5 January', ...both); await l.e.run({ do: 'choose', turn: t.id, key: 'right' });
  const q = await l.say('No, that is mine', { do: 'correct', who: 'me' }); await l.e.run({ do: 'choose', turn: q.id, key: 'whose' }); assert.deepEqual(l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => [x.name, x.rule!.at, x.rule!.until]).sort(), [['Aspirin', '08:00', '2027-01-05'], ['Aspirin', '20:00', '2027-01-05']]);
});
test('later than that, or after two medicines in one sentence, no medicine is asked to go over by "No, that is mine" (#147)', async () => {
  const late = await taking('Amma'); late.go('2026-12-17T16:42'); await late.say('Lunch 400', { do: 'spend', what: 'lunch', amount: '400' }); late.go('2026-12-17T16:43'); const was = doses(late.e), t = await late.say('No, that is mine', { do: 'correct', who: 'me' }); assert.ok(!t.question?.options.some((o) => o.key === 'whose')); assert.deepEqual(doses(late.e), was);
  const two = await life(); await two.say('Kiran likes tea', { do: 'remember', what: 'likes tea', who: 'Kiran' }); two.go('2026-12-17T16:42'); const f = await two.say('Take Aspirin every day at 8 pm and Telma every day at 9 am', pill('Aspirin'), { ...pill('Telma'), time: '09:00' }); if (f.question) await two.e.run({ do: 'choose', turn: f.id, key: f.question.options[0].key });
  const had = doses(two.e); assert.ok(had.length >= 4, `${had}`); const x = await two.say("No, that is Kiran's", { do: 'correct', who: 'Kiran' }); assert.ok(!x.question?.options.some((o) => o.key === 'whose'), x.question?.text); assert.deepEqual(doses(two.e), had);
});
/** What rings, for whom, at which hour, from and until when. */
const rings = (e: Host) => e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => [x.name, x.rule!.at, x.rule!.from, x.rule!.until ?? '']).sort(), over = (t: { question?: { options: { key: string }[] } }) => !!t.question?.options.some((o) => o.key === 'whose');
const yes = async (l: Awaited<ReturnType<typeof life>>, words: string, ...acts: object[]) => { const t = await l.say(words, ...acts); if (t.question) await l.e.run({ do: 'choose', turn: t.id, key: t.question.options[0].key }); return t; };
test('somebody who has that medicine already keeps their own hours and days: nothing is asked, and nothing of theirs is cut short (#147, the reader)', async () => {
  for (const [mine, hers] of [[pill('Aspirin'), { ...pill('Aspirin', 'Amma'), until: '2026-12-21' }], [{ ...pill('Aspirin'), time: '08:00' }, pill('Aspirin', 'Amma')]] as const) {
    const l = await life(); await yes(l, `Take Aspirin every day at ${mine.time === '08:00' ? '8 am' : '8 pm'}`, mine); await yes(l, `Give Amma Aspirin every day at 8 pm${'until' in hers ? ' for 5 days' : ''}`, hers); const was = rings(l.e); assert.equal(was.length, 2);
    const t = await l.say('No, that is mine', { do: 'correct', who: 'me' }); assert.ok(!over(t), t.question?.text); assert.deepEqual(rings(l.e), was);
  }
});
test('an hour that Amma had before is not taken from her with the new one (#147, the reader)', async () => {
  const l = await life(); await yes(l, 'Give Amma Aspirin every day at 8 am', { ...pill('Aspirin', 'Amma'), time: '08:00' }); l.go('2026-12-18T10:00'); const t = await l.say('Give Amma Aspirin every day at 8 pm too', pill('Aspirin', 'Amma')); if (t.question) await l.e.run({ do: 'choose', turn: t.id, key: t.question.options.find((o) => /as well/i.test(o.label))?.key ?? t.question.options[0].key });
  const was = rings(l.e); assert.equal(was.length, 2); assert.ok(!over(await l.say('No, that is mine', { do: 'correct', who: 'me' }))); assert.deepEqual(rings(l.e), was);
});
test('a yes that comes after something else was set ends nothing, and says how it stands (#147, the reader)', async () => {
  const l = await taking('Amma'), t = await l.say('No, that is mine', { do: 'correct', who: 'me' }); assert.ok(over(t)); l.go('2026-12-17T16:45'); const f = await l.say('Give Amma Aspirin every day at 8 am too', { ...pill('Aspirin', 'Amma'), time: '08:00' }); if (f.question) await l.e.run({ do: 'choose', turn: f.id, key: f.question.options.find((o) => /as well/i.test(o.label))?.key ?? f.question.options[0].key });
  const was = rings(l.e); assert.equal(was.length, 2); await l.e.run({ do: 'choose', turn: t.id, key: 'whose' }); assert.deepEqual(rings(l.e), was); assert.match((await l.e.once('turn', { id: t.id })).line!, /Amma's Aspirin rings at 08:00, 20:00/);
});
test('the first day goes along, and it is in the question (#147, the reader)', async () => {
  const l = await life(); await yes(l, 'Give Amma Aspirin every day at 8 pm from Monday', { ...pill('Aspirin', 'Amma'), day: 'mon' }); const [had] = rings(l.e); assert.equal(had[2], '2026-12-21'); const t = await yes(l, 'No, that is mine', { do: 'correct', who: 'me' }); assert.match(t.question!.text, /from Mon/); assert.deepEqual(rings(l.e), [['Aspirin', '20:00', '2026-12-21', '']]);
  const o = await life(); await yes(o, 'Give Amma Aspirin every other day at 8 pm from Friday', { ...pill('Aspirin', 'Amma'), day: 'fri' }); const days = (e: Host) => [...e.store.between('2026-12-17', '2026-12-26')].filter((h) => h.act === 'do').map((h) => h.when.day), was = days(o.e); assert.equal(was[0], '2026-12-18'); assert.ok(over(await yes(o, 'No, that is mine', { do: 'correct', who: 'me' }))); assert.deepEqual(days(o.e), was);
});
test('a word that is no name, and a name that two have, is nobody\'s medicine; Mia on record is no "mine"; and "yes" may be typed (#147, the reader)', async () => {
  for (const [words, who] of [['No, for both', 'both'], ['No, for everyone', 'everyone'], ['No, for him', 'him'], ['No, for dinner', 'dinner'], ['No, Sir', 'Sir']]) { const l = await taking('Amma'); assert.ok(!over(await l.say(words, { do: 'correct', who })), words); }
  const know = async (...names: string[]) => { const l = await life(); for (const [i, name] of names.entries()) { l.go(`2026-12-17T16:4${i}`); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: `who${i}`, role: 'person', name, by: l.e.ctx().w.me, via: 'said' }] as never)); } l.go('2026-12-17T16:44'); await yes(l, 'Give Amma Aspirin every day at 8 pm', pill('Aspirin', 'Amma')); return l; };
  assert.ok(!over(await (await know('Kiran Rao', 'Kiran Shah')).say('No, Kiran', { do: 'correct', who: 'Kiran' })), 'two Kirans');
  const m = await know('Mia'), q = await m.say('No, Mia', { do: 'correct', who: 'Mia' }); assert.match(q.question!.text, /for Mia/); await m.say('Yes'); assert.deepEqual(rings(m.e).map((x) => x[0]), ["Mia's Aspirin"]);
});
test('a yes a little later keeps the count of every other day, or asks anew with the next day (#147, the second look)', async () => {
  const l = await life(); l.go('2026-12-17T19:50'); await yes(l, 'Give Amma Aspirin every other day at 8 pm', pill('Aspirin', 'Amma')); const days = () => [...l.e.store.between('2026-12-18', '2026-12-26')].filter((h) => h.act === 'do').map((h) => h.when.day), was = days(); assert.deepEqual(was, ['2026-12-19', '2026-12-21', '2026-12-23', '2026-12-25']);
  const t = await l.say('No, that is mine', { do: 'correct', who: 'me' }); assert.ok(over(t)); l.go('2026-12-17T20:05'); await l.e.run({ do: 'choose', turn: t.id, key: 'whose' }); const again = await l.e.once('turn', { id: t.id }); assert.match(again.question!.text, /Sat 19/); assert.deepEqual(days(), was);
  await l.e.run({ do: 'choose', turn: t.id, key: 'whose' }); assert.deepEqual(rings(l.e).map((x) => x[0]), ['Aspirin']); assert.deepEqual(days(), was);
});
test('a yes after the last dose of a course sets up nothing, and says nothing that is not so (#147, the second look)', async () => {
  const l = await life(); await yes(l, 'Give Amma Aspirin every day at 8 pm for 2 days', { ...pill('Aspirin', 'Amma'), until: '2026-12-18' }); const t = await l.say('No, that is mine', { do: 'correct', who: 'me' }); assert.ok(over(t)); l.go('2026-12-20T10:00');
  await l.e.run({ do: 'choose', turn: t.id, key: 'whose' }); assert.ok(!l.e.store.things('rhythm').some((x) => x.name === 'Aspirin')); assert.doesNotMatch((await l.e.once('turn', { id: t.id })).line!, /rings/);
});
test('my own strength of it, my own name, and a doctor, a day or a medicine as the "name" are not asked (#147, the second look)', async () => {
  for (const [words, who] of [['No, Doctor', 'Doctor'], ['No, Friday', 'Friday'], ['No, Ecosprin', 'Ecosprin'], ['No, Vidura', 'Vidura']]) { const l = await taking('Amma'); assert.ok(!over(await l.say(words, { do: 'correct', who })), words); }
  const l = await life(); await yes(l, 'Take Aspirin 75 mg every day at 8 pm', pill('Aspirin 75 mg')); await yes(l, 'Give Amma Aspirin every day at 8 pm', pill('Aspirin', 'Amma')); const was = rings(l.e); assert.equal(was.length, 2); assert.ok(!over(await l.say('No, that is mine', { do: 'correct', who: 'me' }))); assert.deepEqual(rings(l.e), was);
});
test('the medicine of somebody who has died is ended by the button that says so', async () => {
  const l = await taking('Amma'); l.go('2026-12-18T10:00'); const t = await l.say('Amma passed away', { do: 'remember', what: 'passed away', who: 'Amma' }), o = t.question?.options[0]; assert.match(o?.label ?? '', /End the reminder/); await l.e.run({ do: 'choose', turn: t.id, key: o!.key }); assert.deepEqual(rings(l.e), []);
});
test('two devices apart: one says "No, that is mine" and yes, the other adds an hour for Amma; each hour rings for whom it was said (#147)', async () => {
  const a = await life(), b = await life(); await a.say('Give Amma Aspirin every day at 8 pm', pill('Aspirin', 'Amma')); b.e.store.join(a.e.store.snapshot()); a.go('2026-12-17T16:41'); b.go('2026-12-17T16:42');
  const t = await a.say('No, that is mine', { do: 'correct', who: 'me' }); await a.e.run({ do: 'choose', turn: t.id, key: 'whose' }); const f = await b.say('Give Amma Aspirin every day at 8 am too', { ...pill('Aspirin', 'Amma'), time: '08:00' }); if (f.question) await b.e.run({ do: 'choose', turn: f.id, key: f.question.options[0].key });
  const sa = a.e.store.snapshot(), sb = b.e.store.snapshot(); a.e.store.join(sb); b.e.store.join(sa); a.go('2026-12-17T16:43'); b.go('2026-12-17T16:43');
  for (const l of [a, b]) { const on = l.e.store.things('rhythm').filter((x) => x.state !== 'dropped').map((x) => [x.name, x.about ? l.e.store.find(x.about)!.name : 'mine', x.rule!.at]).sort(); assert.deepEqual(on, [["Amma's Aspirin", 'Amma', '08:00'], ['Aspirin', 'mine', '20:00']]); }
});
test('one dose that was marked stays mine after "No, Amma", and nothing says that it was changed (#118)', async () => {
  const l = await taking(''); l.go('2026-12-17T20:05'); const took = await l.say('Took Aspirin', { do: 'done', what: 'Aspirin' }); assert.ok(took.change, took.line); const was = JSON.stringify([doses(l.e), [...l.e.store.haps()].filter((h) => h.act === 'do')]);
  const t = await l.say('No, Amma', { do: 'correct', who: 'Amma' }); assert.doesNotMatch(t.line!, /have changed/); assert.equal(t.change ?? '', ''); assert.equal(JSON.stringify([doses(l.e), [...l.e.store.haps()].filter((h) => h.act === 'do')]), was);
});
test('"undo" after a sentence that left nothing behind takes back nothing older unasked (#150)', async () => {
  const lunch = { do: 'spend', what: 'lunch', amount: '400' }, has = (e: Host) => [...e.store.haps()].some((h) => h.act === 'do' && /lunch/i.test(h.text ?? ''));
  for (const [words, act] of [['No, 400', { do: 'correct', amount: '400' }], ['Take Aspirin every day at 8 pm', pill('Take Aspirin')], ['Plan my day', { do: 'plan_day' }], ['Called Kiran', { do: 'done', what: 'call Kiran', who: 'Kiran' }], ['Take on the Meridian website, 14 hours, due the 20th', { do: 'task', what: 'Meridian website', day: '2026-12-20', amount: '14 hours' }]] as const) {
    const l = await taking(''); l.go('2026-12-17T16:42'); await l.say('Lunch 400', lunch); l.go('2026-12-17T16:43'); assert.equal((await l.say(words, act)).change ?? '', '', words); l.go('2026-12-17T16:44');
    const t = await l.say('undo', { do: 'undo' }); assert.ok(has(l.e), `${words}: ${t.line}`); assert.match(t.question!.text, /Lunch/, words); await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.ok(!has(l.e), `${words}, and yes`);
  }
  // A mere question meant no change, and what was taken back already is settled.
  const q = await life(); await q.say('Lunch 400', lunch); q.go('2026-12-17T16:42'); await q.say('What did I spend today?', { do: 'ask_records', what: 'spend', day: 'today' }); q.go('2026-12-17T16:43'); await q.say('undo', { do: 'undo' }); assert.ok(!has(q.e));
  const two = await life(); await two.say('Lunch 400', lunch); two.go('2026-12-17T16:42'); await two.say('Kiran likes tea', { do: 'remember', what: 'likes tea', who: 'Kiran' }); two.go('2026-12-17T16:43'); await two.say('undo', { do: 'undo' }); assert.ok(has(two.e)); two.go('2026-12-17T16:44'); await two.say('undo', { do: 'undo' }); assert.ok(!has(two.e), 'the second one is the one before');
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
