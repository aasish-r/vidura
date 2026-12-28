// What somebody must not have is never chosen from a list, never cut and never told alone (docs/decisions/149). C4's finds after #75, and the dice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { type Act, life as begin, type Life as New } from './acted.ts';
import { createOwn as createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { mustNot } from '../src/must-not.ts';
import type { Ctx } from '../src/views/types.ts';
import { lifts, warns } from '../src/warning.ts';
import { nodeSql } from './node-sql.ts';

const TEN = '2026-12-17T10:00', tell = (t: Turn): string => `${t.line ?? ''} ${JSON.stringify(t.lists ?? '')} ${JSON.stringify(t.shows ?? '')}`;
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
test('two facts of one sentence go together, and what was said of another person stays', async () => {
  const two = (b: string): Act[] => [{ do: 'avoid', what: 'Peanuts', whose: 'Asha' }, { do: 'avoid', what: 'Milk', whose: b }], owners = (l: New) => l.e.store.things('known').filter((t) => t.state !== 'dropped').map((t) => `${t.name}: ${l.e.store.find(t.about)?.name}`);
  const l = await begin(TEN); await l.say('Asha is allergic to peanuts and to milk', two('Asha')); await l.say('No, it was Arjun', [{ do: 'correct', who: 'Arjun' }]); assert.deepEqual(owners(l), ['Must not have Peanuts: Arjun', 'Must not have Milk: Arjun']);
  const m = await begin(TEN); await m.say('Asha is allergic to peanuts and Divya to milk', two('Divya')); await m.say('No, it was Arjun', [{ do: 'correct', who: 'Arjun' }]); assert.deepEqual(owners(m), ['Must not have Peanuts: Arjun', 'Must not have Milk: Divya']);
});
test('"No, that is me": it is mine, in my words, and no longer hers, and nobody new is called "Me"', async () => {
  for (const who of ['me', 'I', 'my']) { const l = await begin(TEN); await l.say('Asha is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Asha' }]); await l.say('No, that is me', [{ do: 'correct', who }]); const [k] = l.e.store.things('known'); assert.equal(k.about, l.e.ctx().w.me, who); assert.deepEqual(l.e.store.things('person').map((p) => p.name).filter((n) => /^(?:me|i|my)$/i.test(n)), []); assert.match(tell(await l.say('What am I allergic to?', [{ do: 'ask_known', what: 'allergic' }])), /Peanuts/i); assert.doesNotMatch(tell(await l.say('What is Asha allergic to?', [{ do: 'ask_known', what: 'allergic', who: 'Asha' }])), /peanuts/i); }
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
  for (const [words, act] of [['Buy milk, and Kiran is allergic to nuts', { do: 'task', what: 'Buy milk' }], ['Lunch with Kiran on Saturday at 1 pm, he is allergic to nuts', { do: 'event', what: 'Lunch with Kiran', who: 'Kiran', day: '2026-12-19', time: '13:00' }], ['Kiran lives in Pune and is allergic to nuts', { do: 'remember', what: 'Lives in Pune', who: 'Kiran' }]] as [string, Act][]) { const l = await begin(TEN); await l.say(words, [act]); assert.match(tell(await l.say('What is Kiran allergic to?', [{ do: 'ask_known', what: 'allergic', who: 'Kiran' }])), /nuts/, words); }
  // Which Kiran it is waits for a tap: until then it is told of both, and after it of one.
  const l = await begin(TEN); for (const n of ['Kiran Rao', 'Kiran Shah']) await l.say(`Call ${n}`, [{ do: 'task', what: `Call ${n}`, who: n }]); const t = await l.asks('Kiran is allergic to eggs', [], { sure: false, ask: 'Which Kiran?', options: ['Kiran Rao', 'Kiran Shah'] }), ask = async (who: string) => tell(await l.say(`What is ${who} allergic to?`, [{ do: 'ask_known', what: 'allergic', who }])); for (const who of ['Kiran Rao', 'Kiran Shah']) assert.match(await ask(who), /eggs/, who);
  await l.tap(t, t.question!.options[0].key, [{ do: 'avoid', what: 'Eggs', whose: 'Kiran Rao' }]); assert.match(await ask('Kiran Rao'), /eggs/i); assert.equal(l.e.store.things('known').filter((k) => /eggs/i.test(k.name)).length, 1);
  const m = await begin(TEN); await m.say('Buy milk, and Kiran is allergic to nuts', [{ do: 'task', what: 'Buy milk' }]); await m.e.run({ do: 'forget', id: m.e.store.things('task')[0].id }); assert.match(tell(await m.say('What is Kiran allergic to?', [{ do: 'ask_known', what: 'allergic', who: 'Kiran' }])), /nuts/, 'the milk is forgotten, and not the nuts');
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
  const chikki: Act = { do: 'choice', what: 'Give Kiran peanut chikki', who: 'Kiran', kind: 'eat' }; for (const words of ['Peanuts are poison for Kiran', "Kiran's throat closes up from nuts", 'The doctor forbade Kiran nuts', 'Peanuts turn Kiran purple']) { const l = await begin(TEN); await l.say(words, [{ do: 'remember', what: words, who: 'Kiran' }]); const t = await l.say('Should I give Kiran peanut chikki?', [chikki]); assert.doesNotMatch(t.line!, /bears on/, words); if (!words.includes('purple')) assert.match(t.line!, /^I see no allergy among what you told me about Kiran/, words); }
  const n = await begin(TEN); await n.say('Asha is not coming on Friday', [{ do: 'remember', what: 'Not coming on Friday', who: 'Asha' }]); assert.doesNotMatch((await n.say('Should I go to the film with Asha?', [{ do: 'choice', what: 'Go to the film', who: 'Asha', kind: 'go' }])).line ?? '', /no allergy/); const l = await begin(TEN); await l.say('Kiran is fond of tea', [{ do: 'remember', what: 'Fond of tea', who: 'Kiran' }]); assert.match((await l.say('Should I paint the door blue?', [{ do: 'choice', what: 'Paint the door blue', kind: 'go' }])).line!, /bears on this/);
});
test('a warning that has no word of what is asked is told, and it is never said that none was seen', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.told('Kiran', 'not fond of loud places'); await l.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' });
  for (const [q, who, food] of [['Shall we take Kiran to the Thai place?', 'Kiran', /peanuts/], ['Is Kiran okay with satay?', 'Kiran', /peanuts/], ['Can Kiran try the satay?', 'Kiran', /peanuts/], ['Should I try the omelette?', '', /eggs/], ['Is mayonnaise okay for me?', '', /eggs/]] as const) for (const act of ['choice', 'ask_known'])
    { const line = (await l.say(q, { do: act, what: 'x', who })).line!; assert.match(line, /^You told me: /, q); assert.match(line, food, `${q} ${act}`); assert.doesNotMatch(line, /I see no allergy|bears on/, q); }
  // It is weighed all the same, and what was asked of something else is not answered with an allergy of mine.
  await l.say('Team call today at 8 pm', { do: 'event', what: 'Team call', day: 'today', time: '20:00' }); const t = await l.say('Shall we take Kiran to the Thai place today at 8 pm?', { do: 'choice', what: 'take Kiran to the Thai place', who: 'Kiran', day: 'today', time: '20:00' }); assert.equal(t.state, 'choosing'); assert.match(t.line!, /^You told me: “Kiran: Allergic to peanuts”\. ./);
  const m = await life(); await m.say('I am allergic to eggs', { do: 'remember', what: 'allergic to eggs' }); for (const [w, what] of [['Should I take the late train?', 'take the late train'], ['Should I take the job?', 'take the job']]) assert.doesNotMatch((await m.say(w, { do: 'choice', what })).line!, /llergi/, w); assert.match((await m.say('Should I order the omelette?', { do: 'choice', what: 'order the omelette' })).line!, /eggs/);
  assert.doesNotMatch((await l.say('Should I take the late train today at 8 pm?', { do: 'choice', what: 'take the late train', day: 'today', time: '20:00' })).line!, /llergi/);
  // A word that may be a dish, and nobody says that they eat it: it is told where there is nothing to weigh, as above, and not before the weighing (decision 149).
  const o = await l.say('Should I order the omelette today at 8 pm?', { do: 'choice', what: 'order the omelette', day: 'today', time: '20:00' }); assert.equal(o.state, 'choosing'); assert.doesNotMatch(o.line!, /llergi/);
});
test('one half turned out to be somebody else\'s, and the other half is still mine', async () => {
  for (const [words, who] of [['My brother and I are allergic to nuts', 'my brother'], ['Asha and I are allergic to nuts', 'Asha'], ['My brother and I are allergic to nuts', '']] as const) { const l = await life(); await l.say(words, { do: 'remember', what: 'allergic to nuts', who }); await l.say('No, that is Arjun', { do: 'correct', who: 'Arjun' }); assert.match(await l.ask('What am I allergic to?', { what: 'allergic' }), /and I are allergic to nuts/, `${words} ${who}`); assert.match(await l.ask('What is Arjun allergic to?', { what: 'allergic', who: 'Arjun' }), /nuts/); }
});
test('to be done for somebody who must not have it: it is filed, and the warning is said once under it', async () => {
  const l = await begin(TEN); await l.say('Kiran is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Kiran' }]); for (const what of ['Order peanut chikki for Kiran', 'Buy snacks for Kiran', 'Pack lunch for Kiran', 'Order satay for Kiran']) { const t = await l.say(what, [{ do: 'task', what, who: 'Kiran' }]); assert.equal(t.line!.match(/Must not have Peanuts/g)?.length, 1, `${what}: ${t.line}`); assert.ok(l.things('task').includes(what)); }
  for (const act of [{ do: 'task', what: 'Call Kiran', who: 'Kiran' }, { do: 'task', what: 'Buy a book for Kiran', who: 'Kiran' }, { do: 'task', what: 'Order peanut chikki' }, { do: 'event', what: 'Lunch with Kiran', who: 'Kiran', day: '2026-12-17', time: '20:00' }] as Act[]) assert.doesNotMatch((await l.say('x', [act])).line!, /Must not/, act.what);
});
test('where it rings as well, the warning stands beside the hour, and "I will remind you" does not take its place', async () => {
  const l = await begin(TEN), ask = (): Promise<Turn> => l.say('Remind me to buy snacks for Kiran at 5 pm', [{ do: 'task', what: 'Buy snacks for Kiran', who: 'Kiran', day: '2026-12-17', time: '17:00' }]); assert.match((await ask()).line!, /I will remind you/); await l.say('undo', [{ do: 'undo' }]);
  await l.say('Kiran is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Kiran' }]); const t = await ask(); assert.match(t.line!, /17:00/); assert.match(t.line!, /You told me: “Kiran: Must not have Peanuts”/);
});
test('two are asked for: both are told, each with what is known of them', async () => {
  const ask = async (l: New, ...who: string[]) => tell(await l.say(`What are ${who.join(' and ')} allergic to?`, who.map((w): Act => ({ do: 'ask_known', what: 'allergic', ...(w === 'I' ? {} : { who: w }) })))), l = await begin(TEN); await l.say('Asha: milk', [{ do: 'avoid', what: 'Milk', whose: 'Asha' }]); await l.say('Kiran: nuts', [{ do: 'avoid', what: 'Nuts', whose: 'Kiran' }]); const both = await ask(l, 'Asha', 'Kiran'); assert.match(both, /Milk/); assert.match(both, /Nuts/);
  const one = await ask(l, 'Asha', 'Divya'); assert.match(one, /Milk/); assert.match(one, /not told me of an allergy of Divya/); assert.doesNotMatch(one, /Nuts/); const own = await ask(l, 'Kiran', 'I'); assert.match(own, /Nuts/);
});
test('"never forget that Kiran is allergic" takes nothing back', () => { for (const s of ["Don't forget Kiran is allergic to nuts", 'Never forget that Kiran is allergic to nuts']) { assert.ok(warns(s), s); assert.ok(!lifts(s), s); } });
test('a day or a sum is told alone, only before a day that is asked of food, a medicine or the body the warning stands first', async () => {
  const l = await begin(TEN); await l.say('Kiran is allergic to peanuts', [{ do: 'avoid', what: 'Peanuts', whose: 'Kiran' }]); await l.say('I met Kiran today', [{ do: 'log', what: 'Met Kiran', who: 'Kiran' }]); await l.say('Kiran ate mango today', [{ do: 'log', what: 'Ate mango', who: 'Kiran' }]);
  const last = async (words: string, what: string) => (await l.say(words, [{ do: 'ask_records', kind: 'last', what, who: 'Kiran' }])).line!; assert.doesNotMatch(await last('When did I last meet Kiran?', 'Met Kiran'), /Must not/); for (const what of ['nuts', 'mango']) assert.match(await last(`When did Kiran last eat ${what}?`, `Ate ${what}`), /^You told me: “Kiran: Must not have Peanuts”/, what);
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
      else if (extra === 3) { n++; const one = { do: 'remember', what: `allergic to ${word}`, ...(d(2) ? { who } : {}) }; await l.say(`${who} and I are allergic to ${word}`, one, ...(who === 'Kiran' ? [{ do: 'remember', what: `allergic to ${word}` }] : [])); stands.set(word, new Set([who, 'me'])); odd++; if (!d(3)) { const to = NAMES[3 + d(3)]; if (to !== who) { await l.say(`No, it was ${to}`, { do: 'correct', who: to }); if (known(l).some((x) => x.name.includes(word) && l.e.store.find(x.about)?.name === to)) stands.set(word, new Set([to, 'me'])); } } }
      else if (roll < 6) { n++; const t = await l.told(who, [`allergic to ${word}`, `${who} is allergic to ${word}`, `must not have ${word}`, `not allergic to rice but to ${word}`][d(4)]); if (t.state === 'asking') await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const f = known(l).find((x) => x.name.includes(word)); assert.ok(f, `${seed}: ${t.line}`); const of = l.e.store.find(f.about)?.name; stands.set(word, new Set(of ? [of] : who === 'Kiran' ? ['Kiran', 'Kiran Rao', 'Kiran Shah'] : ['he'])); }   // two are called Kiran and nobody asked: told of each of them
      else if (roll < 14) await l.told(who, `fond of thing${i}`);
      else if (roll < 16 && one) { n++; await l.e.run({ do: 'edit', id: one.id, set: { text: `${one.name} and ${word}` } }); const t = known(l).find((x) => x.name.includes(word)); if (t) stands.set(word, new Set(/ and I are /.test(one.name) ? [one.name.split(' and I are ')[0], 'me'] : t.about === 'me' ? ['me'] : l.e.store.find(t.about) ? [l.e.store.find(t.about)!.name] : t.name.startsWith('Kiran: ') ? ['Kiran', 'Kiran Rao', 'Kiran Shah'] : ['he'])); }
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
test('a taxi, a bike or a job: nobody speaks of allergies where none was seen, and a choice is still weighed where one stands', async () => {
  const m = await life(); await m.say('Remind me to take my BP tablet at 9 pm every day', { do: 'task', what: 'take my BP tablet', time: '21:00', repeat: 'daily' }); for (const [q, what] of [['Should I take the late train?', 'take the late train'], ['Should I join a gym?', 'join a gym'], ['Should I order a taxi?', 'order a taxi'], ['Should I take the job in Pune?', 'take the job in Pune']]) assert.doesNotMatch((await m.say(q, { do: 'choice', what })).line!, /llerg/, q);
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); await l.say('Team call today at 8 pm', { do: 'event', what: 'Team call', day: 'today', time: '20:00' }); assert.equal((await l.say('Should I order a taxi today at 8 pm with Kiran?', { do: 'choice', what: 'order a taxi', who: 'Kiran', day: 'today', time: '20:00' })).state, 'choosing');
  assert.match((await l.say('Should I order pad thai with Kiran?', { do: 'choice', what: 'order pad thai', who: 'Kiran' })).line!, /peanuts/);
  // One's own tablet is nobody else.
  const t = await l.say('When do I take my BP tablet?', { do: 'cannot', what: 'medical' }); assert.doesNotMatch(t.line!, /Kiran/);
});
test('the hour it has already: nothing is changed, and it rings as before', async () => {
  const l = await begin(TEN); await l.say('BP tablet at 9 pm', [{ do: 'med_set', name: 'BP tablet', times: ['21:00'] }]); const was = l.open('2026-12-17', '2026-12-20'); assert.equal(was.length, 4); for (const act of [{ do: 'correct', time: '21:00' }, { do: 'med_set', of: 'BP tablet', times: ['21:00'] }] as Act[]) { await l.say('No, 9 pm', [act]); assert.deepEqual(l.open('2026-12-17', '2026-12-20'), was); }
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
test("a medicine of one's own that one must not have: what was told is said once on its card, before anything rings, and still after, whichever road filed it (proposal 064)", async () => {
  for (const [told, fact] of [['I am allergic to X', { do: 'avoid', what: 'X' }], ['I react badly to X', { do: 'remember', what: 'React badly to X' }], ['X allergy', { do: 'remember', what: 'X allergy' }]] as [string, Act][]) for (const m of ['Penicillin', 'Aspirin', 'Metformin', 'Xyzol']) for (const act of [{ do: 'med_set', name: m, times: ['20:00'] }, { do: 'task', what: m, time: '20:00', every: 'day', medicine: 'yes' }] as Act[]) {
    const l = await begin(TEN); await l.say(told.replace('X', m.toLowerCase()), [{ ...fact, what: fact.what!.replace('X', m.toLowerCase()) }]); const t = await l.asks(`Take ${m} every day at 8 pm`, [act]); assert.equal(often(t.line), 1, `${told}, ${m}, ${act.do}: ${t.line}`); assert.match(t.line!, new RegExp(m, 'i')); assert.equal(l.open('2026-12-17').length, 0); await l.right(t); assert.equal(often((await l.turn(t.id)).line), 1); assert.equal(l.open('2026-12-17').length, 1, 'it is theirs to say, and it rings');
  }
});
test('after a question, too: a card that asked for its hour loses no warning, for oneself and for somebody else', async () => {
  for (const m of ['Penicillin', 'Aspirin']) for (const whose of ['', 'Amma']) for (const more of [{ times: ['20:00'] }, {}, { times: ['20:00'], every: 'week', on: [0] }] as Act[]) {
    const l = await begin(TEN), own = whose ? { whose } : {}; await l.say(whose ? `Amma is allergic to ${m}` : `I am allergic to ${m}`, [{ do: 'avoid', what: m, ...own }]); const t = await l.asks(`${m} for ${whose || 'me'}`, [{ do: 'med_set', name: m, ...more, ...own }]); assert.equal(often(t.line), 1, `${m} ${whose}: ${t.line}`); await l.right(t, { key: 'm1', times: ['20:00'] }); assert.equal(often((await l.turn(t.id)).line), 1);
  }
});
test('no needless warning: another medicine, somebody else\'s warning, one that is over, and everyday things say nothing of it', async () => {
  const l = await life(); for (const x of ['allergic to penicillin', 'allergic to nuts', 'not allergic to aspirin']) await l.say(`I am ${x}`, { do: 'remember', what: x }); await l.told('Kiran', 'allergic to ibuprofen');
  for (const m of ['Metformin', 'Aspirin', 'Ibuprofen', 'Pan D', 'Vitamin D', 'Folic acid', 'Xyzol']) assert.doesNotMatch((await filing(l, `Take ${m} every day at 8 pm`, pill(`Take ${m}`))).join(' '), TOLD, m);
  for (const w of ['Buy milk', 'Pay the rent', 'Call Kiran']) assert.doesNotMatch((await filing(l, w, { do: 'task', what: w })).join(' '), TOLD, w);
  // Somebody else's medicine: theirs is said, as before, and never mine.
  assert.doesNotMatch((await filing(l, 'Give Kiran Penicillin every day at 8 pm', pill('Give Kiran Penicillin', { who: 'Kiran' }))).join(' '), /“Allergic to penicillin”|You: /);
});
test("whose medicine it is, by its own part of the sentence: mine is never said under somebody else's, and theirs never under mine", async () => {
  const l = await begin(TEN); await l.say('I am allergic to aspirin', [{ do: 'avoid', what: 'Aspirin' }]); await l.say('Kiran: ibuprofen', [{ do: 'avoid', what: 'Ibuprofen', whose: 'Kiran' }]); const card = async (...acts: Act[]) => (await l.asks('x', acts)).line ?? '', at = { times: ['20:00'] };
  assert.doesNotMatch(await card({ do: 'med_set', name: 'Aspirin', whose: 'Papa', ...at }), TOLD); assert.doesNotMatch(await card({ do: 'med_set', name: 'Ibuprofen', ...at }), TOLD); assert.match(await card({ do: 'med_set', name: 'Ibuprofen', whose: 'Kiran', ...at }), /Kiran: Must not have Ibuprofen/); assert.equal(often(await card({ do: 'med_set', name: 'Aspirin', ...at }, { do: 'med_set', name: 'Telma', whose: 'Papa', ...at })), 1);
  for (const x of ['iron tablets with tea', 'sugar with vitamin D']) await l.say(`I must not have ${x}`, [{ do: 'avoid', what: x }]); for (const [m, said] of [['BP tablet', 0], ['Thyroid tablet', 0], ['Vitamin B12', 0], ['Metformin', 0], ['Iron tablet', 1], ['Vitamin D', 1]] as const) assert.equal(often(await card({ do: 'med_set', name: m, ...at })), said, m);
});
test('a warning that came with a question stays when the question is answered with "No reminder"', async () => {
  const l = await life(); await l.told('Kiran', 'allergic to nuts'); const t = await l.say('Buy nuts for Kiran and remind me to call Asha', { do: 'task', what: 'Buy nuts', who: 'Kiran' }, { do: 'task', what: 'Call Asha' }); const page = (x: Turn) => `${x.line ?? ''} ${x.question?.text ?? ''}`;
  assert.equal(often(page(t)), 1, page(t)); await l.e.run({ do: 'choose', turn: t.id, key: 'none' }); await l.e.idle(); const end = await l.e.once('turn', { id: t.id }); assert.equal(often(page(end)), 1, page(end));
});
test('"have" and "try" are said of a Friday too: a question about days or work has no warning before it, and one about a medicine keeps it (#142)', async () => {
  const told = async (text: string, act: Act): Promise<boolean> => { const l = await begin(TEN); await l.say('I am allergic to penicillin', [{ do: 'avoid', what: 'Penicillin' }]); const t = await l.say(text, [act]); return /penicillin/i.test(`${t.line ?? ''} ${t.question?.text ?? ''}`); };
  for (const [text, act] of [['What do I have on Friday?', { do: 'ask_records', kind: 'day', day: '2026-12-18' }], ['Can I have Friday off?', { do: 'choice', what: 'Have Friday off', kind: 'go', day: '2026-12-18' }], ['When do I have the dentist?', { do: 'ask_records', kind: 'when', what: 'Dentist' }], ['Should I have the car washed?', { do: 'choice', what: 'Have the car washed', kind: 'go' }], ['Should I take the free trial of the music app?', { do: 'choice', what: 'Take the free trial of the music app', kind: 'go' }]] as [string, Act][]) assert.equal(await told(text, act), false, text);
  for (const [text, act] of [['Can I have a Crocin?', { do: 'choice', what: 'Have a Crocin', kind: 'go', medicine: 'yes' }], ['Can I take the antibiotic?', { do: 'choice', what: 'Take the antibiotic', kind: 'go', medicine: 'yes' }], ['Can I take penicillin?', { do: 'cannot', kind: 'medical', what: 'Take penicillin' }]] as [string, Act][]) assert.equal(await told(text, act), true, text);
});
test('nothing is on record of the food that was asked about: the allergy is told all the same, and before that', async () => {
  const l = await begin(TEN); await l.say('I must not have nuts', [{ do: 'avoid', what: 'nuts' }]);
  for (const words of ['When did I last eat cake?', 'May I have the cake?']) assert.match((await l.say(words, [{ do: 'ask_records', what: 'cake' }])).line ?? '', /^You told me: “Must not have nuts”\. You have not told me that\./, words);
});
test("a medicine that is called somebody else's in its own name carries no warning of mine", async () => {
  const l = await begin(TEN); await l.say('I must not have Aspirin', [{ do: 'avoid', what: 'Aspirin' }]);
  assert.equal(often((await l.say("Amma's Aspirin at 8 pm", [{ do: 'med_set', name: "Amma's Aspirin", times: ['20:00'] }])).line ?? ''), 0); assert.equal(often((await l.say('Aspirin at 9 pm', [{ do: 'med_set', name: 'Aspirin', times: ['21:00'] }])).line ?? ''), 1);
});
