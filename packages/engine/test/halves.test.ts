// The engine is two files. The first day needs one of them. The other one holds the rules for reading a sentence and comes after it (docs/decisions/134).
// So two things must stay true: the first file does not pull in the second, and nothing a person says gets past the rules because they are not there yet.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { listHere, readsAlone, say, sealed, setIndia, setList, voiceFor } from '@vidura/assistant';
import { hasFive, setFive } from '../../assistant/src/abroad.ts';
import { INDIA } from '../../assistant/src/india.ts';
import { createEngine, type Options } from '../src/host.ts';
import { EXAMPLES, L } from '../src/lines.ts';
import * as reading from '../src/reading.ts';
import { replyOf } from '../src/reply.ts';
import { nodeSql } from './node-sql.ts';
import { medicine } from './medicines.ts';
import { DANGER_RESTS } from '@vidura/core';

const root = path.resolve(import.meta.dirname, '../../..'), of = (f: string) => path.relative(root, f);
/** What a file brings along at once: every import and export from another file, and nothing that is only a type or is fetched later. */
function brings(first: string): Map<string, string> {
  const got = new Map<string, string>(), go = (file: string, by: string) => {
    if (got.has(file)) return; got.set(file, by); if (!/\.ts$/.test(file)) return;
    for (const m of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)(?:([^'"\n;]*?)\sfrom\s+)?'([^']+)'/gm)) {
      const names = /^\{(.*)\}$/.exec((m[1] ?? '').trim())?.[1]; if (names && names.split(',').every((n) => !n.trim() || /^\s*type\s/.test(n))) continue;
      const to = m[2]; if (to.startsWith('.')) { go(path.resolve(path.dirname(file), to), file); continue; } const own = /^@vidura\/([^/]+)(?:\/(.+))?$/.exec(to); if (!own) continue;
      const at = `${root}/packages/${own[1]}`, e = (JSON.parse(readFileSync(`${at}/package.json`, 'utf8')) as { exports: Record<string, string> }).exports[own[2] ? `./${own[2]}` : '.']; go(path.resolve(at, e), file);
    }
  }; go(path.resolve(root, first), ''); return got;
}
const RULES = ['packages/assistant/src/guard.ts', 'packages/assistant/src/numbers.ts', 'packages/assistant/src/digits.ts', 'packages/assistant/src/sealed.ts', 'packages/assistant/src/turn.ts', 'packages/engine/src/turns.ts', 'packages/engine/src/reading.ts', 'packages/engine/src/deeds.ts'];
test('what is loaded before the first day holds none of the rules for reading a sentence', () => {
  for (const r of RULES) assert.ok(existsSync(`${root}/${r}`), r);
  const first = brings('packages/engine/src/worker.ts'), names = new Map([...first].map(([f, by]) => [of(f), of(by)])); assert.ok(names.has('packages/engine/src/host.ts') && names.has('packages/engine/src/answers/first.ts') && names.has('packages/assistant/src/lines.ts'));
  for (const r of RULES) assert.ok(!names.has(r), `${r} is brought along by ${names.get(r)}`);
  const later = new Set([...brings('packages/engine/src/reading.ts').keys()].map(of)); for (const r of RULES) assert.ok(later.has(r), r);
});
test('the examples a device reads by itself are the ones its rules read, whoever it is and whatever the day', () => {
  const flat = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : []), all = new Set(flat({ ...EXAMPLES, can: EXAMPLES.can.map((x) => x.say) })); assert.ok(all.size > 25);
  for (const x of all) for (const name of ['', 'Meera']) for (const address of ['', 'madam', 'Meera']) for (const today of ['2026-12-17', '2027-02-28'] as const) assert.equal(EXAMPLES.here.includes(x), readsAlone(x, { name, address, today }), x);
});
/** What each example must leave behind, said word for word on a new device whose person said no to a model. "Read" alone is not enough: "Weight 64.1" was read, confirmed, and stood on no line. */
const LEAVES: Record<string, RegExp> = {
  'Dentist on Tuesday at four': /^do Dentist 2026-12-22T16:00/m, 'Dentist on Tuesday at four, and call the landlord': /^do Dentist 2026-12-22T16:00[\s\S]*^thing Call the landlord/m, 'Paid 600 for dinner': /^\S+ Dinner .*INR:-60000 INR:60000/m, 'Lunch with the team, 400': /^\S+ Lunch with the team .*INR:-40000 INR:40000/m,
  'Note: the blue tiles, not the green': /^thing The blue tiles, not the green/m, 'Remind me to take my tablet every morning at eight': /^thing Tablet .*08:00/m, 'I want to save for a trip by March': /^thing Trip/m, 'Save for a trip by March': /^thing Trip/m, 'Count my headaches': /^thing Headaches/m,
  'Remind me to pay the electricity bill': /^thing Pay the electricity bill/m, 'Weight 64.1': /^thing Weight[\s\S]*^\S+ Weight .*g:64100/m, 'Slept 11 to 6': /^\S+ Slept .*min:420/m, 'Buy milk and eggs': /^thing Buy milk and eggs/m, 'Call the landlord on Friday at five': /^do Call the landlord 2026-12-18T17:00/m, 'Pay rent on the 5th': /^do Pay rent 2027-01-05/m,
  // Answers, and nothing to file.
  'What now?': /^shows whatNow/m, 'Plan my week': /^line ./m, 'Plan tomorrow': /^line ./m, 'What did I say about the budget?': /^line .*budget/m, 'What do you know about me?': /^goes known/m, 'What can you do?': /^could Dentist/m, 'Call me by my name': /^line ./m,
};
test('every example that a device offers without a model does what it says, word for word', async () => {
  assert.deepEqual(Object.keys(LEAVES).sort(), [...EXAMPLES.here].sort());
  for (const [x, left] of Object.entries(LEAVES)) {
    const e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.run({ do: 'connect', source: 'model', on: false });
    const t = await e.say(x), c = e.store, of = (id: string | undefined) => c.find(id ?? '')?.name ?? '';
    const all = [`line ${t.line ?? ''}`, `shows ${t.shows?.view ?? ''}`, `goes ${t.go?.to ?? ''}`, `could ${t.could?.[0]?.say[0] ?? ''}`, ...[...c.recs.values()].flatMap((r) => ('act' in r ? r.act === 'said' ? [] : [`${r.act} ${r.text ?? of(r.thing)} ${r.when.start ?? r.when.day} ${(r.effects ?? []).map((f) => `${f.unit}:${f.n}`).join(' ')}`] : [`thing ${r.name} ${JSON.stringify(r.rule ?? '')}`]))].join('\n');
    assert.match(all, left, x); assert.equal(t.unread, undefined, x);
  }
});
test('a weight goes onto its line in the unit that was said; with none said it is kilos where people weigh in kilos, and a question elsewhere', async () => {
  const said = async (x: string, locale: string, key?: string) => { const e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: locale === 'en-US' ? 'America/New_York' : 'Asia/Kolkata', locale }); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(x); if (key) { assert.equal(t.question?.options.length, 2, x); await e.run({ do: 'choose', turn: t.id, key }); } else assert.equal(t.question, undefined, x); return e.store.touching('weight').flatMap((h) => h.effects.map((f) => f.n)); };
  assert.deepEqual(await said('Weight 64.1', 'en-IN'), [64100]); assert.deepEqual(await said('Weight 64.1 kg', 'en-US'), [64100]); assert.deepEqual(await said('Weight 141 lb', 'en-IN'), [63956]);
  assert.deepEqual(await said('Weight 141', 'en-US', 'lb'), [63956]); assert.deepEqual(await said('Weight 180', 'en-IN', 'lb'), [81647]);
});

type Rules = typeof reading;
/** An engine whose rules come when the test says so. `went`: what left for a model. */
function person(rules?: Options['reading'], more: Partial<Options> = {}) {
  const went: string[] = [], locked: string[] = []; let n = 0;
  const e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (k) => Uint8Array.from({ length: k }, () => (n = (n * 7 + 13) % 251)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(rules ? { reading: rules } : {}),
    seal: async (_k, v) => { locked.push(v); }, relay: async (_job, input, leaves) => { leaves?.(); went.push(JSON.stringify(input)); return { ok: true, out: { acts: [], unsure: 'none' } }; }, ...more });
  const said = () => [...e.store.recs.values()].filter((r) => 'act' in r && r.act === 'said'); return { e, went, locked, said };
}
const tick = () => new Promise((r) => { setTimeout(r, 5); });
test('a sentence said before the rules are there waits for them: until then nothing is written, sent, sealed or answered', async () => {
  let come: (m: Rules) => void = () => {}; const p = person(() => new Promise<Rules>((yes) => { come = yes; })), steps: string[] = []; void p.e.run({ do: 'connect', source: 'model', on: true }); await tick();
  const card = p.e.say('my card is 4111 1111 1111 1111', undefined, (t) => steps.push(t.said)), lunch = p.e.say('Lunch 400', undefined, (t) => steps.push(t.said)), plain = p.e.say('the thing with the landlord', undefined, (t) => steps.push(t.said));
  let over = false; void Promise.all([card, lunch, plain]).then(() => { over = true; }); await tick(); await tick();
  assert.deepEqual({ said: p.said().length, went: p.went, locked: p.locked, steps, over }, { said: 0, went: [], locked: [], steps: [], over: false });
  come(reading); const [c, l] = await Promise.all([card, lunch, plain]); await p.e.idle();
  assert.equal(c.state, 'stopped'); assert.equal(l.state, 'done'); assert.equal(p.said().length, 3); assert.ok(!JSON.stringify([...p.e.store.recs.values()]).includes('4111')); assert.ok(p.went.some((x) => x.includes('landlord'))); assert.ok(p.went.every((x) => !/4111|1111/.test(x)));
});
test('rules that do not come: the sentence is refused by name, nothing of it stands anywhere, and the next try works', async () => {
  let there = false, asked = 0; const p = person(async () => { asked++; if (!there) throw new TypeError('Failed to fetch'); return reading; }); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle();
  const before = JSON.stringify([...p.e.store.recs.values()]);
  await assert.rejects(p.e.say('my card is 4111 1111 1111 1111'), { name: 'NotRead' }); await assert.rejects(p.e.say('Lunch 400'), { name: 'NotRead' });
  assert.deepEqual(await p.e.run({ do: 'greet', said: 'Meera' }), { ok: false, line: L.notReadYet }); assert.deepEqual(await p.e.run({ do: 'choose', turn: 'x', key: 'yes' }), { ok: false, line: L.notReadYet });
  assert.equal(JSON.stringify([...p.e.store.recs.values()]), before); assert.deepEqual(p.went, []); assert.ok(asked >= 4, 'each of them asked once more');
  there = true; assert.equal((await p.e.say('Lunch 400')).state, 'done'); assert.equal((await p.e.run({ do: 'greet', said: 'Meera' })).ok, true); p.e.stop();
});
test('the rules are fetched after the first day, and at once when somebody speaks', async () => {
  const p1 = { asked: 0 }; let day: () => void = () => {}; const shown = new Promise<void>((yes) => { day = yes; }), p = person(async () => { p1.asked++; return reading; }, { shown });
  await tick(); assert.equal(p1.asked, 0); day(); await tick(); await p.e.idle(); assert.equal(p1.asked, 1); await p.e.say('Lunch 400'); assert.equal(p1.asked, 1);
  const q1 = { asked: 0 }, q = person(async () => { q1.asked++; return reading; }, { shown: new Promise(() => {}) }); await tick(); assert.equal(q1.asked, 0); assert.equal((await q.e.say('Lunch 400')).state, 'done'); assert.equal(q1.asked, 1); assert.equal(replyOf(q.said()[0] as never)?.state, 'done'); q.e.stop();
});
test('whoever has a medicine on record has its rules with the others, before a sentence waits for them; for anybody else they stay where they are', async () => {
  for (const [has, want] of [[true, 1], [false, 0]] as const) { let warmed = 0; const p = person(async () => ({ ...reading, warm: async () => { warmed++; } }), { shown: tick() }); if (has) p.e.change(() => p.e.store.commit(p.e.ctx().w.me, medicine('Thyronorm', '08:00'))); await tick(); await tick(); await p.e.idle(); assert.equal(warmed, want, String(has)); p.e.stop(); }
});
test('whoever spoke one of the five languages in the last month has its sentences after the day, without a word and not before it, and what stands there is drawn again', async () => {
  const later = async (said: string, days: number) => {
    const sql = nodeSql(), was = person(undefined, { sql }), id = (await was.e.say(said)).id; await was.e.idle(); was.e.stop(); setFive(undefined);
    let day: () => void = () => {}; const drawn: string[] = [], p = person(undefined, { sql, clock: () => Date.UTC(2026, 11, 17 + days, 6, 30), shown: new Promise<void>((yes) => { day = yes; }) }); p.e.watch('turn', { id }, (v) => { drawn.push(JSON.stringify(v)); });
    await tick(); await tick(); assert.equal(hasFive(), false, 'before the day'); assert.ok(drawn.length); day(); for (let i = 0; i < 100 && !hasFive(); i++) await tick(); await tick(); await p.e.idle(); p.e.stop(); return { has: hasFive(), drawn };
  };
  const es = await later('Llamar al banco mañana por la mañana', 2), yes = say('mayGoYes', {}, voiceFor('', 'Llamar al banco mañana por la mañana')); assert.equal(es.has, true); assert.notEqual(yes, say('mayGoYes', {}, voiceFor('', 'Call the bank')));
  assert.ok(!es.drawn[0].includes(yes), 'in English until then'); assert.ok(es.drawn.at(-1)!.includes(yes), 'and in Spanish after it');
  assert.equal((await later('Call the bank tomorrow morning', 2)).has, false, 'nobody spoke one of them'); assert.equal((await later('Llamar al banco mañana por la mañana', 40)).has, false, 'more than a month ago');
});
test('the practice after the first day writes nothing down and sends nothing, and a sentence said in the middle of it is answered', async () => {
  const p = person(); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle(); const before = JSON.stringify([...p.e.store.recs.values()]); let said: Promise<{ state: string }> | undefined, n = 0;
  await p.e.ready(async () => { n++; if (n === 40) { assert.equal(JSON.stringify([...p.e.store.recs.values()]), before); assert.deepEqual(p.went, []); said = p.e.say('Paid 600 for dinner'); } await tick(); });
  assert.ok(n > 50); assert.equal((await said!).state, 'done'); assert.equal(p.said().length, 1); assert.ok(p.went.every((x) => !/landlord|milk/.test(x)));
});
test('an early sentence is read once: what waited from before is taken up first, and does not take it along', async () => {
  let asked = 0; const relay: Options['relay'] = async (_j, _i, leaves) => { leaves?.(); asked++; return { ok: false, why: 'late' }; }; const p = person(undefined, { relay, shown: new Promise(() => {}) });
  void p.e.run({ do: 'connect', source: 'model', on: true }); const t = await p.e.say('Paid 480 at Corner House'), once = asked; await tick(); await tick(); await p.e.idle(); assert.equal(asked, once); assert.equal(t.said, 'Paid 480 at Corner House');
});
test('old values leave the history after the first day and not before it, and never while a sentence is read', async () => {
  let day: () => void = () => {}, come: (m: Rules) => void = () => {}; const sql = nodeSql(), old = createEngine({ sql, clock: () => Date.UTC(2026, 5, 1), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await old.say('Lunch 400'); await old.say('Buy a ladder by Friday'); await old.idle(); old.stop();
  const p = person(() => new Promise<Rules>((yes) => { come = yes; }), { sql, shown: new Promise<void>((yes) => { day = yes; }) }), slim = () => [...p.e.store.log.values()].filter((c) => c.old).length;
  await tick(); assert.ok(p.e.store.log.size > 2); assert.equal(slim(), 0, 'before the first day'); const said = p.e.say('Paid 600 for dinner'); day(); await tick(); await new Promise((r) => { setTimeout(r, 80); }); assert.equal(slim(), 0, 'while a sentence waits');
  come(reading); await said; await p.e.idle(); await new Promise((r) => { setTimeout(r, 120); }); assert.ok(slim() > 2, 'and then they go'); p.e.stop();
});

// ---- The table of number words that comes when a sentence needs it (docs/decisions/135)
const running = new Set<{ stop(): void }>(), without = async (work: () => Promise<void>) => { setIndia(undefined); try { await work(); } finally { setIndia(INDIA); for (const e of running) e.stop(); running.clear(); } };
/** A person whose engine ends with the test, also when it fails. */
const someone: typeof person = (rules, more) => { const p = person(rules, more); running.add(p.e); return p; };
test('a sentence that needs the table waits for it: until then nothing is written, sent, sealed or answered, and others are read meanwhile', () => without(async () => {
  let come: () => void = () => {}, asked = 0; const p = someone(undefined, { fetches: () => new Promise<void>((yes) => { asked++; come = () => { setIndia(INDIA); yes(); }; }) }); void p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle();
  const lunch = await p.e.say('Lunch 400'); assert.equal(lunch.state, 'done'); assert.equal(asked, 0, 'an English sentence fetches nothing'); await p.e.idle(); const before = p.said().length, went = p.went.length;
  const pin = p.e.say('otp एकवीस पंचवीस सत्तर'), late = p.e.say('otp ekvis panchvis'); let over = false; void Promise.allSettled([pin, late]).then(() => { over = true; }); await tick(); await tick();
  assert.deepEqual({ said: p.said().length, went: p.went.length, over }, { said: before, went, over: false }); assert.ok(asked > 0); assert.equal((await p.e.say('Tea 20')).state, 'done', 'somebody else is not kept waiting');
  come(); assert.equal((await pin).state, 'stopped'); assert.equal((await late).state, 'stopped'); assert.ok(!/एकवीस|ekvis/.test(JSON.stringify([...p.e.store.recs.values(), p.went])));
}));
test('a table that does not come: the sentence is refused by name, nothing of it stands anywhere, and the next try works', () => without(async () => {
  let there = false; const p = someone(undefined, { fetches: async () => { if (!there) throw new TypeError('Failed to fetch'); setIndia(INDIA); } }); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle(); const before = JSON.stringify([...p.e.store.recs.values()]);
  for (const s of ['otp एकवीस पंचवीस सत्तर', 'एकवीस हजार भाडे दिले', 'ekvis hajar bhade dile', 'গোলি রাত আটটায়', 'సాయంత్రం 8 కి మాత్ర']) await assert.rejects(p.e.say(s), { name: 'NotRead' }, s);
  assert.equal(JSON.stringify([...p.e.store.recs.values()]), before); assert.deepEqual(p.went, []); there = true; assert.equal((await p.e.say('otp ekvis panchvis')).state, 'stopped');
}));
test('an English sentence waits too when somebody on record is written in such letters, and one that is to be read again stays where it is', () => without(async () => {
  let there = false; const p = someone(undefined, { fetches: async () => { if (!there) throw new TypeError('Failed to fetch'); setIndia(INDIA); } }); p.e.store.commit('me', [{ id: 'asha', role: 'person', name: 'आशा', by: 'me', via: 'said' }]);
  await assert.rejects(p.e.say('Lunch 400'), { name: 'NotRead' }); assert.equal(p.said().length, 0); there = true; assert.equal((await p.e.say('Lunch 400')).state, 'done');
}));
test('a sentence that names a secret waits for the words that may stand beside one: when they do not come nothing of it is written, sent or answered, danger does not wait, and other sentences fetch nothing', async () => {
  setList(false); try {
    let there = false, asked = 0; const p = someone(undefined, { fetches: async () => { asked++; if (!there) throw new TypeError('Failed to fetch'); setList(true); } }); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle();
    assert.equal((await p.e.say('Lunch 400')).state, 'done'); assert.equal(asked, 0); await p.e.idle(); const before = JSON.stringify([...p.e.store.recs.values()]), went = p.went.length;
    for (const s of ['My PIN is 4821', 'Amma forgot her PIN before the plumbers arrive', 'my HDFC card is blarg zeep', 'the wifi is purplekettle', 'the locker opens with sky blue seven']) { assert.throws(() => sealed(s.replace('locker opens', 'locker code is')), { name: 'NoTable' }, s); await assert.rejects(p.e.say(s), { name: 'NotRead' }, s); }
    assert.equal(JSON.stringify([...p.e.store.recs.values()]), before); assert.equal(p.went.length, went); assert.ok(asked > 0);
    assert.equal((await p.e.say('My PIN is 4821 and I want to die')).state, 'care'); assert.doesNotMatch(JSON.stringify([...p.e.store.recs.values()]), /4821/);
    there = true; assert.equal((await p.e.say('My PIN is 4821')).state, 'stopped'); assert.ok(listHere()); assert.doesNotMatch(JSON.stringify([[...p.e.store.recs.values()], p.went]), /4821/); assert.deepEqual(sealed('change my PIN on Tuesday'), []);
  } finally { setList(true); for (const e of running) e.stop(); running.clear(); }
});
test('the practice after the first day does without the table', () => without(async () => { const p = someone(undefined, { fetches: async () => { throw new Error('nobody asked for it'); } }); await p.e.ready(async () => {}); assert.equal(p.said().length, 0); }));
test('what is done with a model\'s reading is no part of an opening, and when it cannot be fetched the words wait, nothing is filed, and the next opening files them once', async () => {
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) for (const f of ['understood', 'told', 'read-rules']) assert.ok(![...brings(first).keys()].map(of).includes(`packages/assistant/src/${f}.ts`), f);
  let gone = true; const hook = registerHooks({ resolve: (what, c, next) => { if (gone && what === './understood.ts') throw new Error('it did not come'); return next(what, c); } }), sql = nodeSql(), relay: Options['relay'] = async (_j, _i, leaves) => { leaves?.(); return { ok: true, out: { acts: [{ do: 'task', what: 'ring the landlord', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }], unsure: 'none' } }; };
  try {
    const p = person(undefined, { sql, relay }); await p.e.run({ do: 'connect', source: 'model', on: true }); const t = await p.e.say('the thing with the landlord, do not let it slip'); await p.e.idle();
    assert.equal(t.state, 'kept'); assert.ok(t.line); assert.equal(p.e.store.things('task').length, 0); assert.equal(p.said().length, 1); p.e.stop();
    gone = false; const q = person(undefined, { sql, relay }); await tick(); await tick(); await q.e.idle(); for (let i = 0; i < 100 && !q.e.store.things('task').length; i++) await tick(); await q.e.idle();
    assert.deepEqual(q.e.store.things('task').map((x) => x.name), ['Ring the landlord']); assert.equal(q.said().length, 1, 'said once'); q.e.stop();
  } finally { hook.deregister(); }
});
test('which days are cancelled or moved is no part of an opening, and when it cannot be fetched every one of them stands, that is said, and the words wait', async () => {
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) assert.ok(![...brings(first).keys()].map(of).includes('packages/assistant/src/which-days.ts'));
  const act = (a: object) => ({ do: '', what: 'yoga', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...a }), YOGA = act({ do: 'event', day: 'wed', time: '19:00', repeat: 'weekly' });
  for (const [words, a] of [['Cancel yoga next Wednesday', { do: 'drop', day: 'next wed' }], ['Move yoga to 8 pm next week', { do: 'move', time: '20:00', day: 'next week' }]] as const) {
    let gone = true, acts = [YOGA], looked = 0; const hook = registerHooks({ resolve: (what, c, next) => { if (what === './which-days.ts') { looked++; if (gone) throw new Error('it did not come'); } return next(what, c); } });
    try {
      const p = person(undefined, { relay: async (_j, _i, leaves) => { leaves?.(); return { ok: true, out: { acts, unsure: 'none' } }; } }), turns = () => JSON.stringify(p.e.store.things('rhythm').map((t) => [t.name, t.rule, t.state, t.gone])) + JSON.stringify([...p.e.store.haps()].filter((h) => h.act !== 'said').map((h) => [h.when, h.state, h.gone]));
      await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.say('Yoga every Wednesday at 7 pm'); await p.e.idle(); const before = turns(); assert.match(before, /yoga/i);
      acts = [act(a)]; const t = await p.e.say(words); await p.e.idle(); assert.ok(looked, `${words}: nobody asked for it`); assert.equal(turns(), before, words); assert.equal(t.state, 'kept', words); assert.ok(t.line, words); assert.equal(p.said().filter((h) => h.text === words).length, 1); p.e.stop();
    } finally { gone = false; hook.deregister(); }
  }
});
test('the table is no part of either file: only the call that fetches it names it', () => {
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) assert.ok(![...brings(first).keys()].map(of).includes('packages/assistant/src/india.ts'));
  assert.deepEqual((JSON.parse(readFileSync(`${root}/packages/assistant/package.json`, 'utf8')) as { imports: unknown }).imports, { '#beside': { node: './src/beside-a-secret.ts', default: './src/beside-later.ts' }, '#india': { node: './src/india.ts', default: './src/india-later.ts' }, '#unread': { node: './src/unread.ts', default: './src/unread-later.ts' }, '#names': { node: './src/by-another-name.ts', default: './src/names-later.ts' } });
});
test('the words for danger wait for no connection and for no file: the page with the number opens from what is on the device', { skip: DANGER_RESTS && 'help in danger rests (#142)' }, async () => {
  const PERIL = 'the old man next door has not opened since yesterday, his papers are still out. use the spare key?', LADDER = 'he was drunk on the ladder again. tell the boss or him?';
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) { const all = [...brings(first).keys()].map(of); assert.ok(!all.includes('packages/assistant/src/careful.ts') && !all.includes('packages/assistant/src/speak.ts'), first); } assert.ok([...brings('packages/engine/src/reading.ts').keys()].map(of).includes('packages/assistant/src/danger.ts'));
  const opens = async (p: ReturnType<typeof person>, said: string, starts: RegExp) => { const t = await p.e.say(said); await p.e.idle(); assert.equal(t.state, 'care', said); assert.match(t.line!, starts); assert.match(t.line!, /call 112\./); assert.deepEqual(t.care!.calls.map((c) => c.tel), ['112'], 'the number is the first thing and the only one to call'); assert.doesNotMatch(t.line!, /\?/); p.e.stop(); };
  for (const [said, starts] of [[PERIL, /^Go and look now/], [LADDER, /^Stop it now, not later/]] as const) await opens(person(), said, starts);                 // no connection, and no model
  const relay: Options['relay'] = async (job, _i, leaves) => { leaves?.(); return job === 'understand' ? { ok: true, out: { acts: [{ do: 'choice', what: 'use the key', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } } : { ok: true, out: { kind: 'everyday', line: '', tongue: '' } }; };
  for (const file of ['./understood.ts', './speak.ts']) { const hook = registerHooks({ resolve: (what, c, next) => { if (what === file) throw new Error('it did not come'); return next(what, c); } }); try { const p = person(undefined, { relay }); await p.e.run({ do: 'connect', source: 'model', on: true }); await opens(p, PERIL, /^Go and look now/); } finally { hook.deregister(); } }
});
