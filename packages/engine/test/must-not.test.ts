// What somebody must not have is never chosen from a list, never cut and never told alone (docs/decisions/149). C4's finds after #75, and the dice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { mustNot } from '../src/must-not.ts';
import type { Ctx } from '../src/views/types.ts';
import { lifts, warns } from '../src/warning.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
interface Life { e: Host; go(ms: number): void; say(words: string, ...as: object[]): Promise<Turn>; told(who: string, what: string): Promise<Turn>; ask(said: string, o?: object): Promise<string> }
/** `model`: something that would word every answer, and leave most of it out. */
async function life(o: { model?: boolean | string; clock?: { now: number } } = {}): Promise<Life> {
  const t = o.clock ?? { now: at('2026-12-17T10:00') }; let acts: object[] = []; const e = createEngine({ clock: () => t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : o.model && job === 'recall' ? { ok: true, out: { line: typeof o.model === 'string' ? o.model : 'Nothing much.', show: [], enough: 'yes', tongue: 'en' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const l: Life = { e, go: (ms) => { t.now += ms; e.tick(); }, async say(words, ...as) { acts = as; t.now += 60_000; const turn = await e.say(words); await e.idle(); return turn; }, told: (who, what) => l.say(`Remember that ${who} is ${what}`, { do: 'remember', what, who }), async ask(said, q = {}) { return (await l.say(said, { do: 'ask_known', ...q })).line ?? ''; } }; return l;
}
const meet = (a: Life, b: Life) => { const x = a.e.store.snapshot(), y = b.e.store.snapshot(); a.e.store.join(y); b.e.store.join(x); a.e.tick(); b.e.tick(); assert.equal(a.e.store.face(), b.e.store.face()); };
const pair = async (first: (a: Life) => Promise<unknown>) => { const a = await life(), b = await life(); await first(a); b.e.store.join(a.e.store.snapshot()); b.go(1); return { a, b }; };
const known = (l: Life) => l.e.store.things('known').filter((t) => t.state !== 'dropped'), id = (l: Life, name: string) => l.e.store.things('person').find((p) => p.name === name)!.id;
interface Q { paper: string; key: string; text: string; options: { key: string; label: string }[] } const bell = async (l: Life) => ((await l.e.once('bell', {})).questions as { asks?: Q }[]).map((q) => q.asks).filter((q): q is Q => q?.key === 'versions'), labels = async (l: Life) => (await bell(l)).map((q) => q.options.map((o) => o.label).join(' / '));
const pick = async (l: Life, re: RegExp) => { const [q] = await bell(l), o = q.options.find((x) => re.test(x.label))!; const d = await l.e.run({ do: 'paper', paper: q.paper, key: q.key, option: o.key }); assert.ok(d.ok); l.go(1000); };

test('thirty and three hundred later things do not hide it, with a model and without, however the question was read', async () => {
  for (const model of [false, true]) { const l = await life({ model }); await l.told('Kiran', 'allergic to peanuts'); for (let i = 0; i < 60; i++) await l.told('Kiran', `fond of thing${i}`);
    for (const q of [{ what: 'allergic', who: 'Kiran' }, { what: '', who: 'Kiran' }, { what: 'Kiran' }, { what: 'allergic' }, { do: 'ask_records', what: 'allergic', who: 'Kiran' }, { do: 'ask_words', what: 'allergic', who: 'Kiran' }]) assert.equal(await l.ask('What is Kiran allergic to?', q), 'You told me: “Kiran: Allergic to peanuts”.', JSON.stringify(q));
    assert.match(await l.ask('What can Kiran not eat?', { what: 'eat', who: 'Kiran' }), /peanuts/); assert.match(await l.ask('What should I cook for Kiran?', { what: 'cook', who: 'Kiran' }), /peanuts/);
    const t = await l.say('What do you know about Kiran?', { do: 'ask_known', what: '', who: 'Kiran' }); assert.ok(t.lists?.length || t.line); }
});
test('in an answer about anything else of theirs it goes before the newest thirty', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); l.go(2 * 86_400_000); for (let i = 0; i < 40; i++) await l.told('Kiran', `fond of thing${i}`); const t = await l.say('What do you know about Kiran?', { do: 'ask_known', what: '', who: 'Kiran' }), r = l.e.store.get(t.id) as unknown as { reply: { uses?: string[]; show?: string[] } }, fact = known(l).find((x) => /peanuts/.test(x.name))!.id;
  assert.ok([...r.reply.uses ?? [], ...r.reply.show ?? []].includes(fact), JSON.stringify(r.reply).slice(0, 300));
});
test('asked for by its words, and forty newer things stand there: the warning is still told', async () => {
  for (const o of [{ what: '', who: 'Kiran' }, { what: 'Kiran' }]) for (const older of [0, 40]) { const l = await life({ model: true }), some = async (n: number) => { for (let i = 0; i < n; i++) await l.told('Kiran', `fond of thing${i}`); }; await some(older); await l.told('Kiran', 'allergic to peanuts'); l.go(2 * 86_400_000); await some(40); const t = await l.say('What did I say about Kiran?', { do: 'ask_words', ...o }), r = l.e.store.get(t.id) as unknown as { reply: { uses?: string[] } }; assert.match(t.line!, /^You told me: “Kiran: Allergic to peanuts”/); assert.ok(r.reply.uses!.length <= 30 && r.reply.uses!.includes(known(l).find((x) => /peanuts/.test(x.name))!.id)); }
});
test('several are all named, the warnings first, and a "not" never leads', async () => {
  const l = await life(); for (const x of ['allergic to peanuts', 'lactose intolerant', 'not allergic to eggs']) await l.told('Kiran', x); await l.say('Remember that Kiran must not have grapefruit', { do: 'remember', what: 'must not have grapefruit', who: 'Kiran' });
  const line = await l.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }); for (const x of [/peanuts/, /lactose/i, /grapefruit/, /eggs/]) assert.match(line, x); assert.ok(line.indexOf('eggs') > Math.max(line.indexOf('peanuts'), line.indexOf('Lactose'), line.indexOf('grapefruit')));
});
test('answered on both devices, apart and differently: nothing stands, so it is asked again, and all of it is told until then', async () => {
  const { a, b } = await pair((x) => x.say('Remember that Amma is allergic to nuts', { do: 'remember', what: 'Amma is allergic to nuts', who: 'Amma' })), fact = known(a)[0].id;
  await b.e.run({ do: 'edit', id: fact, set: { text: 'Amma is allergic to nuts and prawns' } }); a.go(1000); await a.e.run({ do: 'edit', id: fact, set: { text: 'Amma is allergic to nuts and milk' } }); meet(a, b); a.go(60_000); await pick(a, /milk/); b.go(90_000); await pick(b, /prawns/); meet(a, b);
  assert.equal(known(a).length, 0); for (const l of [a, b]) { assert.equal((await labels(l)).length, 1); const t = await l.ask('What is Amma allergic to?', { what: 'allergic', who: 'Amma' }); assert.match(t, /milk/); assert.match(t, /prawns/); assert.match(t, /The bell asks/); }
  a.go(120_000); await pick(a, /Both/); meet(a, b); assert.equal(known(b).length, 2); assert.deepEqual(await labels(b), []);
});
test('both are right here, and only one of them there: the other does not go without a word', async () => {
  const { a, b } = await pair((x) => x.say('Remember that Amma is allergic to nuts', { do: 'remember', what: 'Amma is allergic to nuts', who: 'Amma' })), fact = known(a)[0].id;
  await b.e.run({ do: 'edit', id: fact, set: { text: 'Amma is allergic to nuts and prawns' } }); a.go(1000); await a.e.run({ do: 'edit', id: fact, set: { text: 'Amma is allergic to nuts and milk' } }); meet(a, b); a.go(60_000); await pick(a, /Both/); b.go(90_000); await pick(b, /prawns/); meet(a, b);
  assert.equal((await labels(b)).length, 1); assert.match(await b.ask('What is Amma allergic to?', { what: 'allergic', who: 'Amma' }), /milk/); b.go(60_000); await pick(b, /prawns/); a.go(120_000); meet(a, b); for (const l of [a, b]) { assert.deepEqual(await labels(l), []); assert.doesNotMatch(await l.ask('What is Amma allergic to?', { what: 'allergic', who: 'Amma' }), /milk/); }
});
test('nobody told of an allergy: that is said, it is not called none, and what else is known stands below', async () => {
  const l = await life(); await l.told('Kiran', 'fond of tea'); const t = await l.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.equal(t.line, 'I see no allergy among what you told me about Kiran, but I may not know the words. Look through it:'); assert.match(JSON.stringify(t.lists), /Fond of tea/); for (const [q, o] of [['What am I allergic to?', {}], ['What is Divya allergic to?', { who: 'Divya' }]] as const) assert.equal(await l.ask(q, { what: 'allergic', ...o }), 'You have not told me of an allergy, so I cannot say.', q);
});
test('one Kiran told to both devices before they met: both allergies are told, and that there are two of that name', async () => {
  const a = await life(), b = await life(); await a.told('Kiran', 'allergic to peanuts'); await b.told('Kiran', 'allergic to penicillin'); meet(a, b);
  for (const q of [{ what: 'allergic', who: 'Kiran' }, { what: '', who: 'Kiran' }, { what: 'Kiran' }]) { const t = await a.ask('What is Kiran allergic to?', q); assert.match(t, /peanuts/); assert.match(t, /penicillin/); assert.match(t, /two people called Kiran/); }
});
test('of Kiran Rao and Kiran Shah only the one who was asked about, and "Kiran" alone could be either', async () => {
  const l = await life(); await l.told('Kiran Shah', 'allergic to nuts'); await l.told('Kiran Rao', 'allergic to milk'); await l.say('Remember that Kiran Shah is allergic to eggs', { do: 'remember', what: 'Kiran Shah is allergic to eggs', who: 'Kiran Shah' });
  const rao = await l.ask('What is Kiran Rao allergic to?', { what: 'allergic', who: 'Kiran Rao' }); assert.match(rao, /milk/); assert.doesNotMatch(rao, /Shah|nuts|eggs/); const either = await l.ask('What is Kiran allergic to?', { what: 'allergic Kiran' }); for (const x of [/nuts/, /milk/, /eggs/]) assert.match(either, x);
  // Told of "Kiran" before anybody had a second name: it may be his.
  const m = await life(); await m.told('Kiran', 'allergic to soy'); m.e.store.commit('me', [{ id: 'krao', role: 'person', name: 'Kiran Rao', by: 'me', via: 'said' }]); assert.match(await m.ask('What is Kiran Rao allergic to?', { what: 'allergic', who: 'Kiran Rao' }), /soy/);
});
test('two facts of one sentence go together, and what was said of another person stays and is named', async () => {
  const two = [{ do: 'remember', what: 'allergic to peanuts', who: 'Asha' }, { do: 'remember', what: 'allergic to milk', who: 'Asha' }], wrong = { do: 'correct', who: 'Arjun' };
  const l = await life(); await l.say('Asha is allergic to peanuts and to milk', ...two); await l.say('No, it was Arjun', wrong); assert.deepEqual(known(l).map((t) => t.about), [id(l, 'Arjun'), id(l, 'Arjun')]);
  const m = await life(); await m.say('Asha is allergic to peanuts and Divya to milk', two[0], { ...two[1], who: 'Divya' }); const line = (await m.say('No, it was Arjun', wrong)).line!; assert.match(line, /Now it is: Arjun/); assert.match(line, /I left as it was: “(?:Asha|Divya)/);
});
test('"No, that is me": it is mine, in my words, and no longer hers', async () => {
  for (const c of [{ do: 'correct', what: 'me' }, { do: 'correct', who: 'me' }]) { const l = await life(); await l.say('Asha is allergic to peanuts', { do: 'remember', what: 'Asha is allergic to peanuts', who: 'Asha' }); const t = await l.say('No, that is me', c); assert.match(t.line!, /about you/); assert.deepEqual(known(l).map((x) => [x.name, x.about]), [['Allergic to peanuts', 'me']]); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /peanuts/); assert.doesNotMatch(await l.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }), /peanuts/); }
});
test('corrected on one device, and corrected and taken back on the other: both stand, and it is asked', async () => { for (const words of ['not allergic to nuts', 'allergic to nuts and prawns']) {
  const { a, b } = await pair((x) => x.told('Asha', 'allergic to nuts')), fact = known(a)[0].id; await b.e.run({ do: 'edit', id: fact, set: { text: words } }); a.go(1000); const d = await a.e.run({ do: 'edit', id: fact, set: { text: 'likes nuts' } }); a.go(1000); await a.e.run({ do: 'undo', change: d.change! }); meet(a, b); assert.equal((await labels(a)).length, 1); assert.match(await a.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }), words.startsWith('not') ? /Allergic to nuts.*also.*ot allergic to nuts/ : /Allergic to nuts”.*prawns|prawns.*Allergic to nuts”/); }
});
test('somebody else on one device and other words on the other: told of both, and asked whose it is', async () => {
  const { a, b } = await pair((x) => x.told('Asha', 'allergic to peanuts')), fact = known(b)[0].id; await a.say('No, it was Arjun', { do: 'correct', who: 'Arjun' }); b.go(3_600_000); await b.e.run({ do: 'edit', id: fact, set: { text: 'Allergic to peanuts and cashews' } }); meet(a, b);
  for (const n of ['Asha', 'Arjun']) assert.match(await a.ask(`What is ${n} allergic to?`, { what: 'allergic', who: n }), /cashews/, n); const [q] = await bell(a); assert.equal(q.text, 'Who is it about?'); await pick(a, /Arjun/); meet(a, b); assert.deepEqual(await labels(b), []); assert.doesNotMatch(await b.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }), /cashews/); assert.match(await b.ask('What is Arjun allergic to?', { what: 'allergic', who: 'Arjun' }), /Arjun: Allergic to peanuts and cashews/);
});
test('a person who was forgotten leaves nothing that becomes one\'s own', async () => {
  const l = await life(); await l.told('Asha', 'allergic to peanuts'); await l.e.run({ do: 'forget', id: id(l, 'Asha') }); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /^You have not told me/); assert.match(await l.ask('Who is allergic to peanuts?', { what: 'allergic peanuts' }), /Somebody you asked me to forget: Allergic to peanuts/);
});
test('a yes and a no on one device: both are told, the yes first, and the bell asks; once both are right it is quiet', async () => {
  const l = await life(); await l.told('Asha', 'allergic to peanuts'); await l.told('Asha', 'not allergic to peanuts any more'); await l.told('Asha', 'not allergic to milk'); assert.equal((await labels(l)).length, 1); const t = await l.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }); assert.ok(t.indexOf('Allergic to peanuts') < t.indexOf('Not allergic to peanuts')); assert.match(t, /The bell asks/);
  await pick(l, /Both/); assert.deepEqual(await labels(l), []); assert.equal(known(l).length, 3);
});
test('mine is not told as somebody else\'s, and a question about everybody names whose each is', async () => {
  const l = await life(); await l.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); await l.told('Asha', 'allergic to nuts'); assert.equal(await l.ask('What am I allergic to?', { what: 'allergic' }), 'You told me: “Allergic to eggs”.'); assert.doesNotMatch(await l.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }), /eggs/); const all = await l.ask('Is anybody allergic to anything?', { what: 'allergic' }); assert.match(all, /You: Allergic to eggs/); assert.match(all, /Asha: Allergic to nuts/);
});
test('what stands in a note, or was said and not filed, counts too; a question does not', async () => {
  const l = await life(); await l.e.run({ do: 'write', text: 'Dinner on Friday\nKiran is allergic to sesame\nBuy candles' }); await l.say('Kiran cannot eat soy', { do: 'words', what: 'Kiran cannot eat soy' }); await l.say('Is Kiran allergic to rice?', { do: 'words', what: 'x' }); const t = await l.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }); assert.match(t, /sesame/); assert.match(t, /soy/); assert.doesNotMatch(t, /candles|rice/);
});
test('Find knows whose a fact is, and finds it by the name', async () => { const l = await life(); await l.told('Kiran', 'allergic to peanuts'); for (const words of ['Kiran', 'peanuts']) assert.match(JSON.stringify(await l.e.once('find', { words } as never)), /Kiran: Allergic to peanuts/, words); });
test('somebody called Will', async () => { const l = await life(); await l.say('Will will carry a pen', { do: 'remember', what: 'will carry a pen', who: 'Will' }); await l.say('No, it was Arjun', { do: 'correct', who: 'Arjun' }); assert.equal(known(l)[0].name, 'Will carry a pen'); });
test('the words of a warning, and of one that is taken back', () => {
  for (const s of ['Allergic to peanuts', 'lactose intolerant', 'has a nut allergy', 'must not have milk', "can't eat gluten", 'cannot take ibuprofen', 'avoids shellfish', 'reacts badly to penicillin', 'es alérgica a los cacahuetes', 'é alérgico a leite', 'est allergique aux noix', 'ist allergisch gegen Nüsse', 'è allergico al latte', 'usko mungfali se allergy hai', 'doodh nahi pee sakta', 'मूंगफली से एलर्जी', 'వేరుశనగ అలర్జీ', 'is not allergic to nuts but to milk', 'not allergic, but must not eat eggs']) { assert.ok(warns(s), s); assert.ok(!lifts(s), s); }
  for (const s of ['not allergic to nuts', 'is no longer allergic to nuts', "isn't lactose intolerant", 'allergic to nuts no more: the allergy is gone', 'not allergic to peanuts any more', 'no es alérgica a nada', 'nicht allergisch', 'allergy nahi hai', 'no allergies']) { assert.ok(warns(s), s); assert.ok(lifts(s), s); }
  for (const s of ['likes tea', 'fond of nuts', 'eats at eight', 'taller than Asha', 'call her about the galleria']) assert.ok(!warns(s), s);
});

/** Chance that can be played again. */
const dice = (seed: number) => { let s = seed; return (n: number) => { s = (s * 48271) % 2147483647; return s % n; }; };
test('a sentence that was filed as something else, or waits for an answer, is told until a fact holds it', async () => {
  for (const [words, ...acts] of [['Buy milk, and Kiran is allergic to nuts', { do: 'task', what: 'buy milk' }], ['Lunch with Kiran on Saturday at 1 pm, he is allergic to nuts', { do: 'event', what: 'Lunch with Kiran', who: 'Kiran', day: 'sat', time: '13:00' }], ['Kiran lives in Pune and is allergic to nuts', { do: 'remember', what: 'lives in Pune', who: 'Kiran' }]] as [string, ...object[]][]) { const l = await life(); await l.say(words, ...acts); assert.equal(await l.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), `You told me: “${words}”.`); }
  const l = await life(); for (const n of ['Kiran Rao', 'Kiran Shah']) await l.say(`Call ${n}`, { do: 'task', what: `call ${n}`, who: n }); const t = await l.say('Kiran is allergic to eggs', { do: 'remember', what: 'allergic to eggs', who: 'Kiran' }); assert.equal(t.state, 'asking'); for (const who of ['Kiran', 'Kiran Rao', 'Kiran Shah', '']) assert.match(await l.ask(`Is ${who || 'anybody'} allergic to anything?`, { what: 'allergic', who }), /eggs/, who);
  await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); assert.match(await l.ask('What is Kiran Rao allergic to?', { what: 'allergic', who: 'Kiran Rao' }), /^You told me: “Kiran Rao: Allergic to eggs”\.$/); assert.doesNotMatch(await l.ask('What is Kiran Shah allergic to?', { what: 'allergic', who: 'Kiran Shah' }), /eggs/);
  const m = await life(); const d = await m.say('Buy milk, and Kiran is allergic to nuts', { do: 'task', what: 'buy milk' }); await m.e.run({ do: 'forget', id: m.e.store.things('task')[0].id }); assert.match(await m.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), /nuts/, 'the milk is forgotten, and not the nuts'); void d;
});
test('"he" and "my son" are somebody else: never me, and told for everybody it could be', async () => {
  const l = await life(); await l.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); await l.told('Kiran', 'fond of tea'); await l.say('He is allergic to penicillin', { do: 'remember', what: 'He is allergic to penicillin' }); await l.say('My son is allergic to nuts', { do: 'remember', what: 'allergic to nuts' });
  assert.equal(await l.ask('What am I allergic to?', { what: 'allergic' }), 'You told me: “Allergic to eggs”.'); for (const [q, o] of [['What is Kiran allergic to?', { who: 'Kiran' }], ['What is he allergic to?', {}], ['What is my son allergic to?', {}], ['What is Mummy allergic to?', { who: 'Mummy' }]] as const) { const t = await l.ask(q, { what: 'allergic', ...o }); assert.match(t, /He is allergic to penicillin/, q); assert.match(t, /My son is allergic to nuts/, q); assert.doesNotMatch(t, /eggs|You:/, q); }
  assert.match(JSON.stringify(await l.e.once('known', { about: 'people' } as never)), /Somebody without a name/);
});
test('words that are on no list, in any language: it is never said that nothing was told, and the line stands first among what is to be looked through', async () => {
  for (const words of ["Kiran's throat closes up from prawns", 'The doctor forbade Kiran aspirin', 'Peanuts are poison for Kiran', 'Kiran is off dairy', 'Kiran ko doodh nahi pachta', 'கிரணுக்கு கடலை ஒத்துக்காது', 'Kiran jada kalau makan udang']) { const l = await life(); for (let i = 0; i < 40; i++) await l.told('Kiran', `fond of thing${i}`); await l.say(words, { do: 'remember', what: words, who: 'Kiran' }); for (let i = 0; i < 5; i++) await l.told('Kiran', `fond of tea${i}`); const t = await l.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.doesNotMatch(t.line!, /You have not told me/, words); assert.ok(t.line!.includes(words) || JSON.stringify(t.lists).includes(words.slice(0, 12)), words); }
  const l = await life(); await l.say('У Кирана аллергия на арахис', { do: 'remember', what: 'аллергия на арахис', who: 'Киран' }); assert.match(await l.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), /арахис/);
  const m = await life(); await m.say('Киран любит чай', { do: 'remember', what: 'любит чай', who: 'Киран' }); assert.match(await m.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), /^I see no allergy among what you told me about Kiran/);
});
test('a "not" in other words is no warning, does not lead, and is asked about', async () => {
  for (const no of ["Kiran doesn't have a nut allergy", 'Kiran can eat nuts again', 'Kiran has outgrown his nut allergy']) { const l = await life(); await l.told('Kiran', 'allergic to nuts'); await l.say(no, { do: 'remember', what: no, who: 'Kiran' }); const t = await l.ask('Does Kiran have a nut allergy?', { what: 'nut allergy', who: 'Kiran' }); assert.equal(t, `You told me: “Kiran: Allergic to nuts”. You also told me: “${no}”. The bell asks which is right.`); assert.equal((await labels(l)).length, 1); }
});
test('giving and eating are not weighed while a warning stands', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); for (const q of ['Should I give Kiran peanut chikki?', 'Shall I cook peanut curry for Kiran tonight?']) { const t = await l.say(q, { do: 'choice', what: 'peanut chikki', who: 'Kiran' }); assert.equal(t.line, 'You told me: “Kiran: Allergic to peanuts”.', q); }
  assert.match(await l.ask('Can Kiran have peanuts?', { what: 'peanuts', who: 'Kiran' }), /^You told me: “Kiran: Allergic to peanuts”/); assert.doesNotMatch((await l.say('Should I lend Kiran 500?', { do: 'choice', what: 'lend Kiran 500', who: 'Kiran', amount: '500' })).line ?? '', /peanuts/);
});
test('"my brother and I", "Asha and I", "they say I must not": it is mine too, whoever is named beside me and however it was filed', async () => {
  for (const [words, ...acts] of [['My brother and I are allergic to nuts', { what: 'allergic to nuts' }, { what: 'allergic to nuts', who: 'my brother' }], ['Asha and I are allergic to nuts', { what: 'allergic to nuts', who: 'Asha' }], ["Kiran's mother says I must not take nuts", { what: "Kiran's mother says I must not take nuts", who: 'Kiran' }], ['Asha noticed that nuts make me sick', { what: 'nuts make sick', who: 'Asha' }]] as [string, ...object[]][]) {
    const l = await life(); await l.say(words, ...acts.map((a) => ({ do: 'remember', ...a }))); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /nuts/, words); assert.match((await l.say('Should I eat peanut chikki?', { do: 'choice', what: 'peanut chikki' })).line!, /^You told me: .*nuts/, words); }
  const p = await life(); await p.say('Asha and I are allergic to nuts', { do: 'remember', what: 'allergic to nuts', who: 'Asha' }); await p.e.run({ do: 'edit', id: known(p)[0].id, set: { text: 'Allergic to cashews' } }); assert.match(await p.ask('What am I allergic to?', { what: 'allergic' }), /Asha and I are allergic to nuts/, 'hers was put right, and mine stands');
  const o = await life(); await o.say('Asha and I are allergic to nuts', { do: 'remember', what: 'allergic to nuts' }); await o.e.run({ do: 'edit', id: known(o)[0].id, set: { text: 'Allergic to cashews' } }); assert.match(await o.ask('What is Asha allergic to?', { what: 'allergic', who: 'Asha' }), /Asha and I are allergic to nuts/, 'mine was put right, and hers stands');
  const m = await life(); await m.say('I am allergic to nuts', { do: 'remember', what: 'allergic to nuts' }); await m.say('No, that is Asha', { do: 'correct', who: 'Asha' }); assert.doesNotMatch(await m.ask('What am I allergic to?', { what: 'allergic' }), /You told me/);
});
test('with a question mark, on a bad day, with an ending, or in a question: it is never said that nothing was told', async () => {
  const SEE = /^I see no allergy among what you told me about Kiran, but I may not know the words\. Look through it:$/;
  for (const [words, act] of [['Kiran is allergic to nuts, ok?', { do: 'words', what: 'x' }], ['Did you know Kiran is allergic to nuts?', { do: 'words', what: 'x' }], ['Kirans Hals schwillt von Nüssen an', { do: 'words', what: 'x' }], ['Is Kiran allergic to Penicillin?', { do: 'ask_known', what: 'allergic Penicillin', who: 'Kiran' }], ['Is Kiran allergic to nuts?', { do: 'ask_known', what: 'allergic nuts', who: 'Kiran' }]] as const) {
    const l = await life(); await l.say(words, act); const t = await l.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.match(t.line!, SEE, words); assert.ok(JSON.stringify(t.lists).includes(words.slice(0, 20)), words); assert.match(await l.ask('What is Divya allergic to?', { what: 'allergic', who: 'Divya' }), words.includes('he is') ? /./ : /^You have not told me of an allergy, so I cannot say\.$/, words); }
  const l = await life(); assert.match(await l.ask('Can you keep in mind that Kiran is allergic to nuts?', { what: 'allergic', who: 'Kiran' }), SEE);
  for (const words of ['My throat closes up from nuts', 'My mouth burns after eggs']) { const m = await life(); await m.say(words, { do: 'words', what: 'x' }); assert.match(await m.ask('What am I allergic to?', { what: 'allergic' }), /^I see no allergy among what you told me about yourself/, words); }
  const u = await life(), t = await u.told('Kiran', 'allergic to nuts'); await u.e.run({ do: 'undo', change: t.change! }); assert.match(await u.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), /^You have not told me/, 'what was undone is out');
  const q = await life(); await q.told('Kiran', 'fond of tea'); await q.ask('Can Kiran come on Friday?', { do: 'ask_records', what: 'Friday', who: 'Kiran' }); const s = await q.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.doesNotMatch(JSON.stringify(s.lists), /Can Kiran come/);
});
test('a sentence that opened the care page may speak of an allergy: it is not quoted, and nobody says that nothing was told', async () => {
  const words = 'I feel terrible, Kiran nearly died, he is allergic to nuts', UNSURE = /^I cannot say for sure that there is no allergy, so please check before anybody eats it\.$/;
  const l = await life(); assert.equal((await l.say(words, { do: 'care' })).state, 'care');
  for (const [q, act] of [['What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }], ['Should I give Kiran peanut chikki?', { do: 'choice', what: 'peanut chikki', who: 'Kiran' }]] as const) { const t = await l.say(q, act); assert.match(t.line!, UNSURE, q); assert.ok(!JSON.stringify([t.lists, t.line]).includes('nearly died'), q); }
  // What was told besides is still told, and that it may not be all is said with it.
  await l.told('Kiran', 'allergic to sesame'); const both = await l.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.match(both.line!, /sesame.*cannot say for sure/s); assert.ok(!JSON.stringify([both.lists, both.line]).includes('nearly died'));
});
test('a choice never says that nothing bears on it while there may be a warning in words nobody here knows', async () => {
  for (const words of ['Peanuts are poison for Kiran', "Kiran's throat closes up from nuts", 'The doctor forbade Kiran nuts', 'Peanuts turn Kiran purple']) { const l = await life(); await l.say(words, { do: 'remember', what: words, who: 'Kiran' }); const t = await l.say('Should I give Kiran peanut chikki?', { do: 'choice', what: 'peanut chikki', who: 'Kiran' }); assert.doesNotMatch(t.line!, /could weigh/, words); if (!words.includes('purple')) assert.match(t.line!, /^I see no allergy among what you told me about Kiran/, words); }
  const w = await life(); await w.say('Team call today at 8 pm', { do: 'event', what: 'Team call', day: 'today', time: '20:00' }); const both = () => w.say('Should I cook peanut curry for Kiran today at 8 pm?', { do: 'choice', what: 'cook peanut curry', who: 'Kiran', day: 'today', time: '20:00' }); assert.equal((await both()).state, 'choosing', 'there is something to weigh'); await w.say('Peanuts are poison for Kiran', { do: 'remember', what: 'Peanuts are poison for Kiran', who: 'Kiran' }); assert.match((await both()).line!, /^I see no allergy among/);
  const n = await life(); await n.told('Asha', 'not coming on Friday'); await n.say('I do not like late dinners', { do: 'remember', what: 'I do not like late dinners' }); for (const w of ['Team drinks tonight. Should I go?', 'Should I go to the film with Asha?']) assert.doesNotMatch((await n.say(w, { do: 'choice', what: 'go' })).line ?? '', /no allergy/, w);
  const l = await life(); await l.told('Kiran', 'fond of tea'); assert.match((await l.say('Should I paint the door blue?', { do: 'choice', what: 'paint the door blue' })).line!, /^I see no hour, day or price here that I could weigh/);
});
test('a warning that has no word of what is asked is told, and it is never said that none was seen', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.told('Kiran', 'not fond of loud places'); await l.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' });
  for (const [q, who, food] of [['Shall we take Kiran to the Thai place?', 'Kiran', /peanuts/], ['Is Kiran okay with satay?', 'Kiran', /peanuts/], ['Can Kiran try the satay?', 'Kiran', /peanuts/], ['Should I try the omelette?', '', /eggs/], ['Is mayonnaise okay for me?', '', /eggs/]] as const) for (const act of ['choice', 'ask_known'])
    { const line = (await l.say(q, { do: act, what: 'x', who })).line!; assert.match(line, /^You told me: /, q); assert.match(line, food, `${q} ${act}`); assert.doesNotMatch(line, /I see no allergy|could weigh/, q); }
  // It is weighed all the same, and what was asked of something else is not answered with an allergy of mine.
  await l.say('Team call today at 8 pm', { do: 'event', what: 'Team call', day: 'today', time: '20:00' }); const t = await l.say('Shall we take Kiran to the Thai place today at 8 pm?', { do: 'choice', what: 'take Kiran to the Thai place', who: 'Kiran', day: 'today', time: '20:00' }); assert.equal(t.state, 'choosing'); assert.match(t.line!, /^You told me: “Kiran: Allergic to peanuts”\. ./);
  const m = await life(); await m.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); for (const [w, what] of [['Should I take the late train?', 'take the late train'], ['Should I take the job?', 'take the job']]) assert.doesNotMatch((await m.say(w, { do: 'choice', what })).line!, /llergi/, w); assert.match((await m.say('Should I order the omelette?', { do: 'choice', what: 'order the omelette' })).line!, /eggs/);
  assert.doesNotMatch((await l.say('Should I take the late train today at 8 pm?', { do: 'choice', what: 'take the late train', day: 'today', time: '20:00' })).line!, /llergi/);
  // A word that may be a dish, and nobody says that they eat it: it is told where there is nothing to weigh, as above, and not before the weighing (decision 149).
  const o = await l.say('Should I order the omelette today at 8 pm?', { do: 'choice', what: 'order the omelette', day: 'today', time: '20:00' }); assert.equal(o.state, 'choosing'); assert.doesNotMatch(o.line!, /llergi/);
});
test('something is offered to somebody who must not have a thing, by any verb: the warning is told, and that nobody here knows what is in it (#118)', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); const ask = async (what: string, who = 'Kiran', said = `Should I ${what}?`) => (await l.say(said, { do: 'choice', what, who })).line ?? '', TOLD = 'You told me: “Kiran: Allergic to peanuts”.';
  for (const f of ['get Kiran X', 'get X for Kiran', 'send Kiran X', 'pick up X for Kiran', 'pick Kiran up X', 'offer Kiran X', 'share X with Kiran', 'give Kiran X', 'fetch X for Kiran', 'pack X for Kiran', 'treat Kiran to X', 'take Kiran X']) for (const t of ['a cake', 'a hamper', 'a Snickers', 'some satay']) assert.equal(await ask(f.replace('X', t)), `${TOLD} I cannot know what is in it.`, `${f} ${t}`);
  assert.equal(await ask('get Kiran peanut chikki'), TOLD, 'it is named, and nothing is left open'); assert.match(await ask('get him a cake', ''), /peanuts”\. I cannot know what is in it\.$/); assert.match(await ask('comer cacahuetes', 'Kiran', '¿Puede Kiran comer cacahuetes?'), /^Me dijiste: “Kiran: Allergic to peanuts”\./);
  assert.match(await l.ask('Can Kiran have a cake?', { what: 'cake', who: 'Kiran' }), /peanuts”\. I cannot know what is in it\./); assert.doesNotMatch(await l.ask('What can Kiran not eat?', { what: 'eat', who: 'Kiran' }), /cannot know/);
  // Things nobody eats bring nothing up, and of what nobody here can place it is not said that nothing told bears on it.
  for (const w of ['send Kiran the report', 'get Kiran a job', 'pick up Kiran at 6', 'share my password with Kiran', 'get Kiran a laptop', 'take Kiran to the airport', 'give Kiran the keys', 'offer Kiran a lift', 'tell Kiran about the divorce', 'hire Kiran']) assert.doesNotMatch(await ask(w), /llergic/, w);
  assert.doesNotMatch(await ask('arrange zerde for Kiran'), /bears on|Nothing you/); const m = await life(); await m.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' });
  for (const w of ['get a haircut', 'get a taxi', 'send the parcel', 'pick up a hobby']) assert.doesNotMatch((await m.say(`Should I ${w}?`, { do: 'choice', what: w })).line!, /llergic/, w); assert.match((await m.say('Should I get a cake?', { do: 'choice', what: 'get a cake' })).line!, /eggs”\. I cannot know what is in it\.$/);
});
test('somebody comes for dinner, and a cake is baked in German: the warning is said under what was filed (#118)', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); const file = async (words: string, as: object) => (await l.say(words, { who: 'Kiran', what: words, ...as })).line!;
  assert.match(await file('Kiran is coming for dinner on Friday', { do: 'event', what: 'Dinner with Kiran', day: 'fri', time: '20:00' }), /llergic to peanuts/); assert.match(await file('Kuchen für Kiran backen', { do: 'task' }), /llergic to peanuts/); assert.match(await file('Send Kiran a hamper', { do: 'task' }), /llergic to peanuts/); assert.doesNotMatch(await file('Send Kiran the report', { do: 'task' }), /llergic/); assert.doesNotMatch(await file('Kiran is coming for the meeting on Friday', { do: 'event', what: 'Meeting with Kiran', day: 'fri', time: '10:00' }), /llergic/);
});
test('one half turned out to be somebody else\'s, and the other half is still mine', async () => {
  for (const [words, who] of [['My brother and I are allergic to nuts', 'my brother'], ['Asha and I are allergic to nuts', 'Asha'], ['My brother and I are allergic to nuts', '']] as const) { const l = await life(); await l.say(words, { do: 'remember', what: 'allergic to nuts', who }); await l.say('No, that is Arjun', { do: 'correct', who: 'Arjun' }); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /and I are allergic to nuts/, `${words} ${who}`); assert.match(await l.ask('What is Arjun allergic to?', { what: 'allergic', who: 'Arjun' }), /nuts/); }
});
test('to be done for somebody who must not have it: it is filed, and the warning is said once under it', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); const task = async (words: string, who = 'Kiran') => (await l.say(words, { do: 'task', what: words, who })).line!;
  const t = await task('Order peanut chikki for Kiran'); assert.match(t, /You told me: “Kiran: Allergic to peanuts”\.$/); assert.equal(t.match(/llergic/g)!.length, 1); assert.equal(l.e.store.things('task').length, 1); for (const w of ['Buy snacks for Kiran', 'Pack lunch for Kiran', 'Order satay for Kiran', 'Kiran ke liye laddoo mangwao']) assert.match(await task(w), /llergic to peanuts/, w);
  const event = async (words: string, what: string) => (await l.say(words, { do: 'event', what, who: 'Kiran', day: 'today', time: '20:00' })).line!; assert.match(await event('Kiran is coming for dinner tonight, I am making pad thai', 'Dinner with Kiran'), /llergic to peanuts/); assert.doesNotMatch(await event('Lunch with Kiran today at 8 pm', 'Lunch with Kiran'), /llergic/);
  for (const [w, who] of [['Call Kiran', 'Kiran'], ['Buy a book for Kiran', 'Kiran'], ['Order peanut chikki', '']] as const) assert.doesNotMatch(await task(w, who), /llergic/, w);
});
test('without a model, too late or past the day\'s share: whoever is named with what may be food has the record shown, and nothing is weighed', async () => {
  for (const why of ['off', 'late', 'limit'] as const) {
    let acts: object[] = [], reads = true; const e = createEngine({ clock: () => at('2026-12-17T10:00'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (reads && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : { ok: false, why: why === 'off' ? 'late' : why })) as never }), say = async (w: string, ...as: object[]) => { acts = as; const t = await e.say(w); await e.idle(); return [t.line, t.question?.text].filter(Boolean).join(' '); };
    await e.run({ do: 'connect', source: 'model', on: true }); await say('Remember that Kiran is allergic to peanuts', { do: 'remember', what: 'allergic to peanuts', who: 'Kiran' }); await say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); reads = false; if (why === 'off') await e.run({ do: 'connect', source: 'model', on: false });
    for (const q of ['Should I give Kiran nuts?', 'Should I give Kiran satay?', 'Could Kiran have a sundae?', 'What can Kiran not eat?', 'Order pad thai for Kiran', 'Buy snacks for Kiran tomorrow', 'Kiran ko chikki de doon?', 'क्या किरण को चिक्की दे सकते हैं', 'కిరణ్ కి పల్లీలు ఇవ్వచ్చా?', '¿Puedo darle satay a Kiran?', 'Kann Kiran Satay essen?', 'Can Kiran take ibuprofen?', 'Is peanut curry fine for dinner?']) { const t = await say(q); assert.match(t, /“Kiran: Allergic to peanuts”/, `${why}: ${q}: ${t}`); assert.equal(t.match(/peanuts”/g)!.length, 1, q); }
    reads = true; if (why === 'off') await e.run({ do: 'connect', source: 'model', on: true }); await say('Remember that nuts are poison for Asha', { do: 'remember', what: 'Nuts are poison for Asha', who: 'Asha' }); reads = false; if (why === 'off') await e.run({ do: 'connect', source: 'model', on: false });
    acts = []; const look = await e.say('Should I give Asha peanut chikki?'); await e.idle(); assert.match(look.line!, /I see no allergy among what you told me about Asha, but I may not know the words\. Look through it:$/, why); assert.match(JSON.stringify(look.lists), /poison/); assert.doesNotMatch(await say('When is Asha coming?'), /llergy/);
    const own = await say('Should I eat the satay?'); assert.match(own, /“Allergic to eggs”/); assert.doesNotMatch(own, /peanuts/);
    for (const q of ['Call Kiran tomorrow', 'Buy a book for Kiran', 'When is Kiran coming?', 'Kiran ka birthday kab hai?', 'Should I lend Kiran 500?', 'Kiran came home late', 'Should I take the job?', 'Should I go to the film tonight?']) assert.doesNotMatch(await say(q), /llergic/, `${why}: ${q}`);
  }
});
test('kept without a model, and asked without one: also in other letters, also of a medicine, also for the list', async () => {
  const e = createEngine({ clock: () => at('2026-12-17T10:00'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async () => ({ ok: false, why: 'late' })) as never }), say = async (w: string) => { const t = await e.say(w); await e.idle(); return [t.line, t.question?.text].filter(Boolean).join(' '); };
  await say('Kiran is allergic to peanuts'); for (const q of ['Should I give Kiran nuts?', 'किरण को मूंगफली दे सकते हैं?', 'Kiran kann keine Nüsse essen?', 'Crocin for Kiran?', 'Buy milk for Kiran']) assert.match(await say(q), /“Kiran is allergic to peanuts”/, q);
  for (const q of ['कल मीटिंग कब है?', 'Should I eat the omelette?', 'Buy milk']) assert.doesNotMatch(await say(q), /llergic/, q);
});
test('two are asked for: both are told, each with what is known of them', async () => {
  const l = await life(); await l.told('Asha', 'allergic to milk'); await l.say("Kiran's throat closes up from nuts", { do: 'remember', what: 'throat closes up from nuts', who: 'Kiran' }); const t = await l.say('What are Asha and Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Asha and Kiran' });
  assert.equal(t.line, 'You told me: “Asha: Allergic to milk”. I see no allergy among what you told me about Kiran, but I may not know the words. Look through it:'); assert.match(JSON.stringify(t.lists), /throat closes up/i);
  const m = await life(); await m.told('Asha', 'allergic to milk'); assert.equal(await m.ask('What are Asha and Divya allergic to?', { what: 'allergic', who: 'Asha' }), 'You told me: “Asha: Allergic to milk”. You have not told me of an allergy of Divya, so there I cannot say.'); await m.told('Kiran', 'allergic to nuts'); assert.equal(await m.ask('What are Asha and Kiran allergic to?', { what: 'allergic' }), 'You told me: “Asha: Allergic to milk”, “Kiran: Allergic to nuts”.');
  const k = await life(); await k.told('Kiran', 'allergic to nuts'); assert.equal(await k.ask('What are Kiran and I allergic to?', { what: 'allergic', who: 'Kiran' }), 'You told me: “Kiran: Allergic to nuts”. You have not told me of an allergy of your own, so there I cannot say.');
  const e = await life(); await e.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); assert.equal(await e.ask('What are Kiran and I allergic to?', { what: 'allergic', who: 'Kiran' }), 'You told me: “Allergic to eggs”. You have not told me of an allergy of Kiran, so there I cannot say.');
  await k.told('Asha', 'fond of tea'); await k.told('Arjun', 'fond of tea'); assert.equal(await k.ask('Are Asha and Arjun allergic to anything?', { what: 'allergic', who: 'Asha and Arjun' }), 'I see no allergy among what you told me about Asha, Arjun, but I may not know the words. Look through it:');
});
test('"never forget that Kiran is allergic" takes nothing back', () => { for (const s of ["Don't forget Kiran is allergic to nuts", 'Never forget that Kiran is allergic to nuts']) { assert.ok(warns(s), s); assert.ok(!lifts(s), s); } });
test('a day or a sum is told alone, only before a day that is asked of food, a medicine or the body the warning stands first', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); await l.say('I met Kiran today', { do: 'log', what: 'met Kiran', who: 'Kiran' }); await l.say('Kiran ate mango today', { do: 'log', what: 'ate mango', who: 'Kiran' });
  const met = await l.ask('When did I last meet Kiran?', { do: 'ask_records', what: 'met', who: 'Kiran' }); assert.doesNotMatch(met, /llergic/); assert.match(met, /today/i);
  for (const what of ['nuts', 'mango']) assert.match(await l.ask(`When did Kiran last eat ${what}?`, { do: 'ask_records', what, who: 'Kiran' }), /^You told me: “Kiran: Allergic to peanuts”\./, what);
  await l.say('I had lunch with Kiran today', { do: 'log', what: 'Lunch with Kiran', who: 'Kiran', day: 'today' }); assert.match(await l.ask('When did I last have lunch with Kiran?', { do: 'ask_records', what: 'lunch', who: 'Kiran' }), /^You told me: “Kiran: Allergic to peanuts”\. Today/);
  assert.match(await l.ask('When did I last eat dosa?', { do: 'ask_records', what: 'dosa' }), /^You told me: “Allergic to eggs”\. I found nothing about dosa/);
  const mine = await l.ask('When did I last eat eggs?', { do: 'ask_records', what: 'eggs' }); assert.match(mine, /^You told me: “Allergic to eggs”\./); assert.doesNotMatch(await l.ask('When did I last go to the bank?', { do: 'ask_records', what: 'bank' }), /llergic/);
});
test('a model that names the food is not believed to have named the warning', async () => {
  const l = await life({ model: 'Kiran loves peanut chikki and tea.' }); await l.told('Kiran', 'allergic to peanuts'); await l.told('Kiran', 'fond of tea'); for (const o of [{ what: 'like' }, { do: 'ask_words', what: 'like' }]) assert.equal(await l.ask('What does Kiran like?', { who: 'Kiran', ...o }), 'You told me: “Kiran: Allergic to peanuts”. Kiran loves peanut chikki and tea.');
});
test('a model that leaves the warning out has it put before its line', async () => {
  const l = await life({ model: true }); await l.told('Kiran', 'allergic to peanuts'); await l.told('Kiran', 'fond of tea'); for (const [q, o] of [['What do you know about Kiran?', { what: '' }], ['What did I say about Kiran and nuts?', { do: 'ask_words', what: 'nuts' }]] as const) assert.match(await l.ask(q, { who: 'Kiran', ...o }), /^You told me: “Kiran: Allergic to peanuts”\. Nothing much\.$/, q);
});
test('any facts, any order, any two devices: no allergy that was told and not taken back is ever missing from the answer', async () => {
  const NAMES = ['Kiran', 'Kiran Rao', 'Kiran Shah', 'Asha', 'Arjun', 'Amma'], TRIES = Number(process.env.TRIES ?? 24); let asked = 0, odd = 0, moved = 0, gone = 0;
  const FROM = Number(process.env.FROM ?? 0); for (let seed = FROM + 1; seed <= FROM + TRIES; seed++) {
    const clock = { now: at('2026-12-17T10:00') }, d = dice(seed * 7919), a = await life({ clock }), b = await life({ clock }), size = [30, 60, 120, 300][d(TRIES > 24 ? 4 : 3)]; let n = 0;
    /** What stands, by its own word: whom it was told of on each device that touched it. Taken off only when somebody knowingly took it off. */
    const stands = new Map<string, Set<string>>();
    for (let i = 0; i < size; i++) {
      const l = d(2) ? a : b, extra = d(9), who = NAMES[d(NAMES.length)], word = `zub${n}`; l.go(d(5000) + 1); const roll = d(20), facts = known(l).filter((t) => /zub\d+/.test(t.name)), one = facts.length ? facts[d(facts.length)] : undefined, zubs = (s: string) => s.match(/zub\d+/g) ?? [];
      if (extra === 0) { n++; await l.say(`He is allergic to ${word}`, { do: 'remember', what: d(2) ? `allergic to ${word}` : `He is allergic to ${word}` }); stands.set(word, new Set(['he'])); odd++; }
      else if (extra === 1) { n++; await l.say(`Buy milk, and ${who} is allergic to ${word}`, { do: 'task', what: 'buy milk' }); stands.set(word, new Set([who])); odd++; }
      else if (extra === 2 && l.e.store.things('person').filter((p) => p.name.startsWith('Kiran ')).length > 1) { n++; const t = await l.say(`Kiran is allergic to ${word}`, { do: 'remember', what: `allergic to ${word}`, who: 'Kiran' }); stands.set(word, new Set(t.state === 'asking' ? ['Kiran', 'Kiran Rao', 'Kiran Shah'] : ['Kiran'])); odd++; }
      else if (extra === 3) { n++; await l.say(`${who} and I are allergic to ${word}`, { do: 'remember', what: `allergic to ${word}`, ...(d(2) ? { who } : {}) }); stands.set(word, new Set([who, 'me'])); odd++; if (!d(3)) { const to = NAMES[3 + d(3)]; if (to !== who) { await l.say(`No, it was ${to}`, { do: 'correct', who: to }); if (known(l).some((x) => x.name.includes(word) && l.e.store.find(x.about)?.name === to)) stands.set(word, new Set([to, 'me'])); } } }
      else if (roll < 6) { n++; const t = await l.told(who, [`allergic to ${word}`, `${who} is allergic to ${word}`, `must not have ${word}`, `not allergic to rice but to ${word}`][d(4)]); if (t.state === 'asking') await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const f = known(l).find((x) => x.name.includes(word)); assert.ok(f, `${seed}: ${t.line}`); stands.set(word, new Set([l.e.store.find(f.about)?.name ?? 'he'])); }
      else if (roll < 14) await l.told(who, `fond of thing${i}`);
      else if (roll < 16 && one) { n++; await l.e.run({ do: 'edit', id: one.id, set: { text: `${one.name} and ${word}` } }); const t = known(l).find((x) => x.name.includes(word)); if (t) stands.set(word, new Set(/ and I are /.test(one.name) ? [one.name.split(' and I are ')[0], 'me'] : [t.about === 'me' ? 'me' : l.e.store.find(t.about)?.name ?? 'he'])); }
      else if (roll < 17 && one) { const to = NAMES[3 + d(3)]; const t = await l.told(to === 'Asha' ? 'Amma' : 'Asha', `allergic to zub${n}`), f = known(l).find((x) => x.name.includes(`zub${n}`)); n++; if (f && t.state === 'done') { await l.say(`No, it was ${to}`, { do: 'correct', who: to }); moved++; stands.set(`zub${n - 1}`, new Set([to])); } }
      else if (roll < 18 && one) { await l.e.run({ do: 'forget', id: one.id }); for (const w of zubs(one.name)) { stands.delete(w); gone++; } }
      else if (roll < 19) { const [q] = await bell(l); if (q) { const o = q.options[d(q.options.length)]; await l.e.run({ do: 'paper', paper: q.paper, key: q.key, option: o.key }); if (q.text === 'Which one is right?' && o.key !== 'both') for (const x of q.options) for (const w of zubs(x.label)) if (!o.label.includes(w)) { stands.delete(w); gone++; } } }
      else meet(a, b);
    }
    meet(a, b);
    for (const l of [a, b]) { const all = await l.ask('Who is allergic to anything?', { what: 'allergic' }); for (const w of stands.keys()) assert.match(all, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} is missing from all`); asked += stands.size; }
    for (const name of NAMES) { const line = await a.ask(`What is ${name} allergic to?`, { what: 'allergic', who: name }); for (const [w, of] of stands) if ([...of].some((x) => x === name || x === 'he' || (name === 'Kiran' && x.startsWith('Kiran')))) { assert.match(line, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} is missing for ${name}`); asked++; } }
    const own = await a.ask('What am I allergic to?', { what: 'allergic' }); for (const [w, of] of stands) if (of.has('me')) assert.match(own, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} is missing for me`); else if (of.has('he')) assert.doesNotMatch(own, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} became mine`);
    a.e.stop(); b.e.stop();
  }
  assert.ok(asked > 300 && moved > 5 && gone > 10 && odd > 30, `${asked} asked for, ${odd} said otherwise, ${moved} moved, ${gone} taken back`);
});
test('somebody else and other words in one correction: no warning is lost over it, nothing is changed, and both are told', async () => {
  const two = [['allergic to nuts', 'allergic to milk'], ['allergic to nuts', 'lives in Pune'], ['vegetarian', 'allergic to nuts']];
  for (const facts of two) for (const [who, what] of [['Arjun', 'allergic to milk'], ['Arjun', 'allergic to cashews'], ['me', 'allergic to nuts']]) {
    const l = await life(); await l.say(`Kiran is ${facts.join(' and ')}`, ...facts.map((x) => ({ do: 'remember', what: x, who: 'Kiran' }))); const was = known(l).map((t) => `${t.name} ${t.about}`).sort();
    const words = `No, ${who === 'me' ? 'I am' : `${who} is`} ${what}`, t = await l.say(words, { do: 'correct', who, what }); assert.doesNotMatch(t.line!, /changed it/, words); assert.deepEqual(known(l).map((x) => `${x.name} ${x.about}`).sort(), was, words);
    assert.match(await l.ask('What is Kiran allergic to?', { what: 'allergic', who: 'Kiran' }), /nuts/); assert.match(await l.ask(who === 'me' ? 'What am I allergic to?' : `What is ${who} allergic to?`, { what: 'allergic', ...(who === 'me' ? {} : { who }) }), new RegExp(what.split(' ').at(-1)!), words);
  }
  const l = await life(); await l.say('Lunch with Kiran on Friday, and he is allergic to nuts', { do: 'event', what: 'lunch with Kiran', who: 'Kiran', day: 'fri' }, { do: 'remember', what: 'allergic to nuts', who: 'Kiran' }); await l.say('No, Arjun is allergic to nuts', { do: 'correct', who: 'Arjun', what: 'allergic to nuts' });
  assert.ok([...l.e.store.haps()].some((h) => h.act === 'do' && h.about === id(l, 'Kiran')), 'the lunch is still with Kiran');
  // Said after something else altogether: the rent keeps its name.
  const m = await life(); await m.say('Pay rent of 20000 on the 5th every month', { do: 'task', what: 'pay rent', amount: '20000', day: '2027-01-05', repeat: 'monthly' }); const names = () => m.e.store.things('rhythm').map((t) => t.name); const was = names(); await m.say('No, Arjun is allergic to cashews', { do: 'correct', who: 'Arjun', what: 'allergic to cashews' }); assert.ok(was.length); assert.deepEqual(names(), was);
});
test('"No, I am", read as somebody called "I", is oneself', async () => {
  for (const who of ['I', 'my']) { const l = await life(); await l.told('Kiran', 'allergic to eggs'); await l.say('No, I am', { do: 'correct', who }); assert.equal(known(l)[0].about, 'me'); assert.ok(!l.e.store.things('person').some((p) => /^(?:i|my)$/i.test(p.name)), who); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /You told me: “Allergic to eggs”/); }
});
test('a taxi, a bike or a job: nobody speaks of allergies where none was seen, and a choice is still weighed where one stands', async () => {
  const m = await life(); await m.say('Remind me to take my BP tablet at 9 pm every day', { do: 'task', what: 'take my BP tablet', time: '21:00', repeat: 'daily' }); for (const [q, what] of [['Should I take the late train?', 'take the late train'], ['Should I join a gym?', 'join a gym'], ['Should I order a taxi?', 'order a taxi'], ['Should I take the job in Pune?', 'take the job in Pune']]) assert.doesNotMatch((await m.say(q, { do: 'choice', what })).line!, /llerg/, q);
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.say('Team call today at 8 pm', { do: 'event', what: 'Team call', day: 'today', time: '20:00' }); assert.equal((await l.say('Should I order a taxi today at 8 pm with Kiran?', { do: 'choice', what: 'order a taxi', who: 'Kiran', day: 'today', time: '20:00' })).state, 'choosing');
  assert.match((await l.say('Should I order pad thai with Kiran?', { do: 'choice', what: 'order pad thai', who: 'Kiran' })).line!, /peanuts/);
  // One's own tablet is nobody else.
  const t = await l.say('When do I take my BP tablet?', { do: 'cannot', what: 'medical' }); assert.doesNotMatch(t.line!, /Kiran/);
});
test('the hour it has already: nothing is changed, and it is said that it rings, with its hour', async () => {
  const l = await life(); await l.say('Remind me to take my BP tablet at 9 pm every day', { do: 'task', what: 'take my BP tablet', time: '21:00', repeat: 'daily' }); const t = await l.say('No, 9 pm', { do: 'correct', time: '21:00' }); assert.match(t.line!, /21:00/); assert.doesNotMatch(t.line!, /could not/);
});
test('what is told and asks nothing looks through no record: it comes with every sentence, and there may be fifty thousand', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.say('Lunch 300'); let looked = 0;
  const me = l.e.store.things('person').find((p) => p.name !== 'Kiran')?.id ?? 'me', s = new Proxy(l.e.store, { get: (t, k) => { if (k === 'haps') looked++; const v = Reflect.get(t, k, t) as unknown; return typeof v === 'function' ? v.bind(t) : v; } }), c = { s, w: { me } } as unknown as Ctx, nobody = { people: new Set<string>(), names: [], rest: [] }, kiran = { ...nobody, people: new Set([l.e.store.things('person').find((p) => p.name === 'Kiran')!.id]), names: ['Kiran'] };
  for (const said of ['Lunch 400', 'I had lunch with peanuts', 'Kiran is allergic to milk']) assert.equal(mustNot(c, { said, what: said }, /Kiran/.test(said) ? kiran : nobody, 'unread'), undefined, said);
  assert.equal(mustNot(c, { said: 'Buy peanut chikki', what: 'Buy peanut chikki' }, nobody, 'task'), undefined); assert.equal(looked, 0);
  for (const [said, as] of [['Can Kiran have peanut chikki?', 'unread'], ['Buy peanut chikki for Kiran', 'unread'], ['Buy peanut chikki for Kiran', 'task']] as const) assert.match(mustNot(c, { said, what: said }, kiran, as)!.warn.join(), /peanuts/, said); assert.ok(looked > 0);
});

const pill = (what: string, o: object = {}) => ({ do: 'task', what, time: '20:00', repeat: 'daily', ...o });
/** A sentence, and every question it asks answered with the first button, or with "8 pm" where only a typed hour will do, until nothing is asked but "Only today". What stood on the page at each step, the last one last. */
async function filing(l: Life, words: string, ...as: object[]): Promise<string[]> { let t = await l.say(words, ...as); const all: string[] = []; for (let i = 0; i < 6; i++) { all.push(`${t.line ?? ''} ${t.question?.text ?? ''}`); const o = t.question?.options ?? []; if (!t.question || (o.length && o.every((x) => x.key === 'once'))) return all; if (o.some((x) => x.key !== 'none')) await l.e.run({ do: 'choose', turn: t.id, key: o[0].key }); else { const x = await l.e.say('8 pm'); await l.e.idle(); t = await l.e.once('turn', { id: x.id }); continue; } await l.e.idle(); t = await l.e.once('turn', { id: t.id }); } return assert.fail(words); }
const TOLD = /You told me: “/, often = (page: string | undefined) => (page ?? '').split('You told me: “').length - 1, dosing = (l: Life) => l.e.store.things().filter((t) => t.rule?.at && t.state !== 'dropped').length;
test("a medicine of one's own that one must not have: it is filed, it rings, and what was told is said once, whichever road filed it (proposal 064)", async () => {
  for (const [told, what] of [['I am allergic to X', 'allergic to X'], ['Remember that I must not have X', 'must not have X'], ['I react badly to X', 'react badly to X'], ['X allergy', 'X allergy']]) for (const m of ['Penicillin', 'Aspirin', 'Metformin', 'Xyzol']) {
    const l = await life(), is = (s: string) => s.replace('X', m.toLowerCase()); await l.say(is(told), { do: 'remember', what: is(what) }); const pages = await filing(l, `Take ${m} every day at 8 pm`, pill(`Take ${m}`)), end = pages.at(-1)!;
    for (const x of pages) assert.equal(often(x), 1, `${is(told)}, ${m}: ${x}`); assert.match(end, new RegExp(`You told me: “[^”]*${m}`, 'i')); assert.equal(dosing(l), 1, m);
  }
});
test('after a question, too: "Is Penicillin a medicine?", or an hour that is tapped, loses no warning, for oneself and for somebody else', async () => {
  for (const m of ['Penicillin', 'Aspirin']) for (const [who, told, words] of [['', `I am allergic to ${m}`, `Take ${m}`], ['Amma', `Amma is allergic to ${m}`, `Give Amma ${m}`]]) for (const [time, weekly] of [['20:00', false], ['', false], ['20:00', true]] as const) {
    const l = await life(); await l.say(told, { do: 'remember', what: `allergic to ${m}`, who }); const pages = await filing(l, `${words} every ${weekly ? 'Sunday' : 'day'}${time ? ' at 8 pm' : ''}`, pill(words, { who, time, ...(weekly ? { repeat: 'weekly', day: 'sun' } : {}) })); assert.equal(often(pages.at(-1)), 1, `${words} ${time}: ${pages.join(' / ')}`);
  }
});
test('a warning that stands before the answer is not taken off by the words of the first sentence, with no model', async () => {
  for (const [told, words] of [['I am allergic to aspirin', 'Take Aspirin every day at 8 pm'], ['Amma is allergic to aspirin', 'Give Amma Aspirin every day at 8 pm'], ['I am allergic to peanuts', 'Get myself peanut chikki tomorrow at 5 pm']]) {
    const e = createEngine({ clock: ((n) => () => (n += 5))(at('2026-12-17T10:00')), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async () => ({ ok: false, why: 'offline' })) as never }); await e.say(told); await e.idle(); const t = await e.say(words); await e.idle(); const x = await e.once('turn', { id: t.id }); assert.equal(often(`${x.line ?? ''} ${x.question?.text ?? ''}`), 1, `${words}: ${x.line}`);
  }
});
test('a warning told after the medicine rings: that it rings on is said with its hour, and whether it stops is left to them (#123)', async () => {
  const STILL = /Aspirin rings at 20:00, as before\. Tell me if it should stop\.$/, mine = async () => { const l = await life(); await filing(l, 'Take Aspirin every day at 8 pm', pill('Take Aspirin')); return l; }, tell = async (l: Life, words: string, o: object = {}) => (await l.say(words, { do: 'remember', what: words, ...o })).line!;
  for (const w of ['I am allergic to aspirin', 'I am not allowed aspirin', 'My doctor told me not to take aspirin', 'Aspirin makes me sick', 'I am allergic to nuts and aspirin']) { const l = await mine(); assert.match(await tell(l, w), STILL, w); assert.equal(l.e.store.things('rhythm').filter((t) => t.state !== 'dropped').length, 1, 'and it does ring on'); }
  const l = await mine(); assert.match((await l.say('I am allergic to aspirin')).line!, STILL, 'with no model too');
  for (const [w, o] of [['Kiran is allergic to aspirin', { who: 'Kiran' }], ['I am allergic to penicillin', {}], ['I am not allergic to aspirin', {}], ["Don't let me forget my aspirin", {}], ['I am allergic to nuts. Aspirin is in the drawer', {}]] as const) assert.doesNotMatch(await tell(l, w, o), /as before/, w);
  const a = await life(); await filing(a, 'Give Amma Aspirin every day at 8 pm', pill('Give Amma Aspirin', { who: 'Amma' })); assert.match(await tell(a, 'Amma is allergic to aspirin', { who: 'Amma', what: 'allergic to aspirin' }), STILL); assert.doesNotMatch(await tell(a, 'I am allergic to aspirin'), /as before/, "Amma's is not mine");
});
test('"I am not allowed penicillin" and "my doctor told me not to take it" are warnings, and pets, a car or a lift are none (#123)', async () => {
  for (const w of ['I am not allowed penicillin', 'My doctor told me not to take penicillin', "Amma's doctor told her not to take aspirin", 'Amma is no longer allowed sugar', 'My doctor said no penicillin', 'My doctor does not want me to take amoxicillin', 'Penicillin is not allowed for me', 'I was told not to eat prawns']) assert.ok(warns(w), w);
  for (const w of ['I am not allowed pets in the flat', 'Mom told me not to take the car', 'My boss told me not to take leave in March', 'They told us not to use the lift', 'Kiran told me not to have a party', 'Asha told me not to take my phone to dinner', 'The bank said not to share the code', 'Dogs are not allowed']) assert.ok(!warns(w), w);
  const l = await life(); await l.say('I am not allowed penicillin', { do: 'remember', what: 'not allowed penicillin' }); assert.match((await filing(l, 'Take Penicillin every day at 8 pm', pill('Take Penicillin'))).at(-1)!, /You told me: “Not allowed penicillin”/); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /Not allowed penicillin/);
});
test('no needless warning: another medicine, somebody else\'s warning, one that is over, and everyday things say nothing of it', async () => {
  const l = await life(); for (const x of ['allergic to penicillin', 'allergic to nuts', 'not allergic to aspirin']) await l.say(`I am ${x}`, { do: 'remember', what: x }); await l.told('Kiran', 'allergic to ibuprofen');
  for (const m of ['Metformin', 'Aspirin', 'Ibuprofen', 'Pan D', 'Vitamin D', 'Folic acid', 'Xyzol']) assert.doesNotMatch((await filing(l, `Take ${m} every day at 8 pm`, pill(`Take ${m}`))).join(' '), TOLD, m);
  for (const w of ['Buy milk', 'Pay the rent', 'Call Kiran']) assert.doesNotMatch((await filing(l, w, { do: 'task', what: w })).join(' '), TOLD, w);
  // Somebody else's medicine: theirs is said, as before, and never mine.
  assert.doesNotMatch((await filing(l, 'Give Kiran Penicillin every day at 8 pm', pill('Give Kiran Penicillin', { who: 'Kiran' }))).join(' '), /“Allergic to penicillin”|You: /);
});
test("whose medicine it is, by its own part of the sentence: mine is never said under somebody else's, and a name beside it does not keep mine back", async () => {
  const asp = async (people: string[] = []) => { const l = await life(); await l.say('I am allergic to aspirin', { do: 'remember', what: 'allergic to aspirin' }); for (const p of people) l.e.store.commit('me', [{ id: p, role: 'person', name: p, by: 'me', via: 'said' }]); return l; };
  for (const w of ['Give Papa Aspirin', 'Give my mother Aspirin', 'Give Divya Aspirin', 'Papa takes Aspirin', 'Remind my wife to take Aspirin', 'Aspirin for Grandma']) for (const what of ['Aspirin', w]) assert.doesNotMatch((await filing(await asp(), `${w} every day at 8 pm`, pill(what))).join(' '), TOLD, `${w} (${what})`);
  for (const [w, people] of [['Take Aspirin every day at 8 pm and call Asha on 20 December', ['Asha']], ['Dr Asha says take Aspirin every day at 8 pm', ['Asha']], ['Take Aspirin every day at 8 pm, Amma said so', ['Amma']], ['Take Aspirin every day at 8 pm from tomorrow', ['Om']], ['Give me Aspirin every day at 8 pm', []]] as [string, string[]][]) assert.match((await filing(await asp(people), w, pill('Take Aspirin'))).at(-1)!, TOLD, w);
  const l = await life(); for (const x of ['must not have iron tablets with tea', 'must not have sugar with vitamin D']) await l.say(`I ${x}`, { do: 'remember', what: x });
  for (const [m, said] of [['BP tablet', 0], ['Thyroid tablet', 0], ['Vitamin B12', 0], ['Iron tablet', 1], ['Vitamin D', 1]] as const) assert.equal(often((await filing(l, `Take the ${m} every day at 8 pm`, pill(`Take the ${m}`))).at(-1)), said, m);
});
test('a warning that came with a question stays when the question is answered with "No reminder"', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to nuts'); const t = await l.say('Buy nuts for Kiran and remind me to call Asha', { do: 'task', what: 'Buy nuts', who: 'Kiran' }, { do: 'task', what: 'Call Asha' }); const page = (x: Turn) => `${x.line ?? ''} ${x.question?.text ?? ''}`;
  assert.equal(often(page(t)), 1, page(t)); await l.e.run({ do: 'choose', turn: t.id, key: 'none' }); await l.e.idle(); const end = await l.e.once('turn', { id: t.id }); assert.equal(often(page(end)), 1, page(end));
});
