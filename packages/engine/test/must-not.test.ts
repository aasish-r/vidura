// What somebody must not have is never chosen from a list, never cut and never told alone (docs/decisions/149). C4's finds after #75, and the dice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';
import { lifts, warns } from '../src/warning.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), BLANK = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
interface Life { e: Host; go(ms: number): void; say(words: string, ...as: object[]): Promise<Turn>; told(who: string, what: string): Promise<Turn>; ask(said: string, o?: object): Promise<string> }
/** `model`: something that would word every answer, and leave most of it out. */
async function life(o: { model?: boolean; clock?: { now: number } } = {}): Promise<Life> {
  const t = o.clock ?? { now: at('2026-12-17T10:00') }; let acts: object[] = []; const e = createEngine({ clock: () => t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', sql: nodeSql(), relay: (async (job: string) => (job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...BLANK, ...a })), unsure: 'none' } } : o.model && job === 'recall' ? { ok: true, out: { line: 'Nothing much.', show: [], enough: 'yes', tongue: 'en' } } : { ok: false, why: 'late' })) as never }); await e.run({ do: 'connect', source: 'model', on: true });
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
  const l = await life(); await l.told('Kiran', 'allergic to peanuts'); for (let i = 0; i < 40; i++) await l.told('Kiran', `fond of thing${i}`); const t = await l.say('What do you know about Kiran?', { do: 'ask_known', what: '', who: 'Kiran' }), r = l.e.store.get(t.id) as unknown as { reply: { uses?: string[]; show?: string[] } }, fact = known(l).find((x) => /peanuts/.test(x.name))!.id;
  assert.ok([...r.reply.uses ?? [], ...r.reply.show ?? []].includes(fact), JSON.stringify(r.reply).slice(0, 300));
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
  const l = await life(); await l.told('Kiran', 'fond of tea'); const t = await l.say('What is Kiran allergic to?', { do: 'ask_known', what: 'allergic', who: 'Kiran' }); assert.equal(t.line, 'You have not told me of an allergy, so I cannot say.'); assert.match(JSON.stringify(t.lists), /Fond of tea/); assert.equal(await l.ask('What am I allergic to?', { what: 'allergic' }), t.line);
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
test('any facts, any order, any two devices: no allergy that was told and not taken back is ever missing from the answer', async () => {
  const NAMES = ['Kiran', 'Kiran Rao', 'Kiran Shah', 'Asha', 'Arjun', 'Amma'], TRIES = Number(process.env.TRIES ?? 24); let asked = 0, moved = 0, gone = 0;
  const FROM = Number(process.env.FROM ?? 0); for (let seed = FROM + 1; seed <= FROM + TRIES; seed++) {
    const clock = { now: at('2026-12-17T10:00') }, d = dice(seed * 7919), a = await life({ clock }), b = await life({ clock }), size = [30, 60, 120, 300][d(TRIES > 24 ? 4 : 3)]; let n = 0;
    /** What stands, by its own word: whom it was told of on each device that touched it. Taken off only when somebody knowingly took it off. */
    const stands = new Map<string, Set<string>>();
    for (let i = 0; i < size; i++) {
      const l = d(2) ? a : b, who = NAMES[d(NAMES.length)], word = `zub${n}`; l.go(d(5000) + 1); const roll = d(20), facts = known(l).filter((t) => /zub\d+/.test(t.name)), one = facts.length ? facts[d(facts.length)] : undefined, zubs = (s: string) => s.match(/zub\d+/g) ?? [];
      if (roll < 6) { n++; const t = await l.told(who, [`allergic to ${word}`, `${who} is allergic to ${word}`, `must not have ${word}`, `not allergic to rice but to ${word}`][d(4)]); if (t.state === 'asking') await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options[0].key }); const f = known(l).find((x) => x.name.includes(word)); assert.ok(f, `${seed}: ${t.line}`); stands.set(word, new Set([l.e.store.find(f.about)!.name])); }
      else if (roll < 14) await l.told(who, `fond of thing${i}`);
      else if (roll < 16 && one) { n++; await l.e.run({ do: 'edit', id: one.id, set: { text: `${one.name} and ${word}` } }); const t = known(l).find((x) => x.name.includes(word)); if (t) stands.set(word, new Set([l.e.store.find(t.about)!.name])); }
      else if (roll < 17 && one) { const to = NAMES[3 + d(3)]; const t = await l.told(to === 'Asha' ? 'Amma' : 'Asha', `allergic to zub${n}`), f = known(l).find((x) => x.name.includes(`zub${n}`)); n++; if (f && t.state === 'done') { await l.say(`No, it was ${to}`, { do: 'correct', who: to }); moved++; stands.set(`zub${n - 1}`, new Set([to])); } }
      else if (roll < 18 && one) { await l.e.run({ do: 'forget', id: one.id }); for (const w of zubs(one.name)) { stands.delete(w); gone++; } }
      else if (roll < 19) { const [q] = await bell(l); if (q) { const o = q.options[d(q.options.length)]; await l.e.run({ do: 'paper', paper: q.paper, key: q.key, option: o.key }); if (q.text === 'Which one is right?' && o.key !== 'both') for (const x of q.options) for (const w of zubs(x.label)) if (!o.label.includes(w)) { stands.delete(w); gone++; } } }
      else meet(a, b);
    }
    meet(a, b);
    for (const l of [a, b]) { const all = await l.ask('Who is allergic to anything?', { what: 'allergic' }); for (const w of stands.keys()) assert.match(all, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} is missing from all`); asked += stands.size; }
    for (const name of NAMES) { const line = await a.ask(`What is ${name} allergic to?`, { what: 'allergic', who: name }); for (const [w, of] of stands) if ([...of].some((x) => x === name || (name === 'Kiran' && x.startsWith('Kiran')))) { assert.match(line, new RegExp(`${w}(?!\\d)`), `${seed}: ${w} is missing for ${name}`); asked++; } }
    a.e.stop(); b.e.stop();
  }
  assert.ok(asked > 300 && moved > 5 && gone > 10, `${asked} asked for, ${moved} moved, ${gone} taken back`);
});
