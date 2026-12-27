// The engine is two files. The first day needs one of them. The other one holds what is done with a sentence and comes after it (docs/decisions/134).
// So two things must stay true: the first file does not pull in the second, and nothing a person says gets past what guards it because that is not there yet.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { listHere, sealed, setIndia, setList } from '@vidura/assistant';
import { INDIA } from '../../assistant/src/india.ts';
import { createEngine, type Options } from '../src/host.ts';
import { L } from '../src/lines.ts';
import * as reading from '../src/reading.ts';
import { replyOf } from '../src/reply.ts';
import type { Told } from './hands.ts';
import { medicine } from './medicines.ts';
import { nodeSql } from './node-sql.ts';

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
test('a weight that was told in pounds and one in kilos stand on one line, in one unit', async () => {
  const p = person(); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.say('Weight 141 lb'); await p.e.say('Weight 64.1 kg'); await p.e.idle(); assert.deepEqual(p.e.store.touching('weight').flatMap((h) => h.effects.map((f) => f.n)).sort(), [63956, 64100]); p.e.stop();
});

type Rules = typeof reading;
/** What the AI makes of what is said in this file. */
const HEARD: [RegExp, Told][] = [[/lunch/i, { do: 'spend', what: 'Lunch', sum: '400' }], [/tea/i, { do: 'spend', what: 'Tea', sum: '20' }], [/dinner/i, { do: 'spend', what: 'Dinner', sum: '600' }], [/landlord/i, { do: 'task', what: 'Ring the landlord' }], [/ladder/i, { do: 'task', what: 'Buy a ladder', until: '2026-06-05' }], [/lb/, { do: 'log', what: 'Weight', n: 141, unit: 'lb' }], [/kg/, { do: 'log', what: 'Weight', n: 64.1, unit: 'kg' }]];
const heard = (job: string, input: unknown) => (job === 'act' ? { ok: true as const, out: { acts: HEARD.filter(([w]) => w.test((input as { said: string }).said)).map(([, a]) => a), sure: true } } : { ok: false as const, why: 'late' as const });
/** An engine whose rules come when the test says so. `went`: what left for a model. */
function person(rules?: Options['reading'], more: Partial<Options> = {}) {
  const went: string[] = [], locked: string[] = []; let n = 0;
  const e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (k) => Uint8Array.from({ length: k }, () => (n = (n * 7 + 13) % 251)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(rules ? { reading: rules } : {}),
    seal: async (_k, v) => { locked.push(v); }, relay: async (job, input, leaves) => { leaves?.(); went.push(JSON.stringify(input)); return heard(job, input); }, ...more });
  /** With a yes to the AI. */
  const on = () => e.run({ do: 'connect', source: 'model', on: true }), said = () => [...e.store.recs.values()].filter((r) => 'act' in r && r.act === 'said'); return { on, e, went, locked, said };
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
  await tick(); assert.equal(p1.asked, 0); day(); await tick(); await p.e.idle(); assert.equal(p1.asked, 1); await p.on(); await p.e.say('Lunch 400'); assert.equal(p1.asked, 1);
  const sql = nodeSql(), was = person(undefined, { sql }); await was.on(); was.e.stop(); const q1 = { asked: 0 }, q = person(async () => { q1.asked++; return reading; }, { sql, shown: new Promise(() => {}) }); await tick(); assert.equal(q1.asked, 0); { const t = await q.e.say('Lunch 400'); assert.equal(t.state, 'done', t.line); } assert.equal(q1.asked, 1); assert.equal(replyOf(q.said()[0] as never)?.state, 'done'); q.e.stop();
});
test('whoever has a medicine on record has its rules with the others, before a sentence waits for them; for anybody else they stay where they are', async () => {
  for (const [has, want] of [[true, 1], [false, 0]] as const) { let warmed = 0; const p = person(async () => ({ ...reading, warm: async () => { warmed++; } }), { shown: tick() }); if (has) p.e.change(() => p.e.store.commit(p.e.ctx().w.me, medicine('Thyronorm', '08:00'))); await tick(); await tick(); await p.e.idle(); assert.equal(warmed, want, String(has)); p.e.stop(); }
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
  let day: () => void = () => {}, come: (m: Rules) => void = () => {}; const sql = nodeSql(), old = createEngine({ sql, clock: () => Date.UTC(2026, 5, 1), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job, input) => heard(job, input) }); await old.run({ do: 'connect', source: 'model', on: true }); await old.say('Lunch 400'); await old.say('Buy a ladder by Friday'); await old.idle(); old.stop();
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
  let there = false; const p = someone(undefined, { fetches: async () => { if (!there) throw new TypeError('Failed to fetch'); setIndia(INDIA); } }); await p.on(); p.e.store.commit('me', [{ id: 'asha', role: 'person', name: 'आशा', by: 'me', via: 'said' }]);
  await assert.rejects(p.e.say('Lunch 400'), { name: 'NotRead' }); assert.equal(p.said().length, 0); there = true; { const t = await p.e.say('Lunch 400'); assert.equal(t.state, 'done', t.line); }
}));
test('a sentence that names a secret waits for the words that may stand beside one: when they do not come nothing of it is written, sent or answered, danger does not wait, and other sentences fetch nothing', async () => {
  setList(false); try {
    let there = false, asked = 0; const p = someone(undefined, { fetches: async () => { asked++; if (!there) throw new TypeError('Failed to fetch'); setList(true); } }); await p.e.run({ do: 'connect', source: 'model', on: true }); await p.e.idle();
    assert.equal((await p.e.say('Lunch 400')).state, 'done'); assert.equal(asked, 0); await p.e.idle(); const before = JSON.stringify([...p.e.store.recs.values()]), went = p.went.length;
    for (const s of ['My PIN is 4821', 'Amma forgot her PIN before the plumbers arrive', 'my HDFC card is blarg zeep', 'the wifi is purplekettle', 'the locker opens with sky blue seven']) { assert.throws(() => sealed(s.replace('locker opens', 'locker code is')), { name: 'NoTable' }, s); await assert.rejects(p.e.say(s), { name: 'NotRead' }, s); }
    assert.equal(JSON.stringify([...p.e.store.recs.values()]), before); assert.equal(p.went.length, went); assert.ok(asked > 0);
    assert.equal((await p.e.say('My PIN is 4821 and I want to die')).state, 'care'); assert.doesNotMatch(JSON.stringify([...p.e.store.recs.values()]), /4821/); assert.equal(p.went.length, went, 'and it is sent nowhere');
    there = true; assert.equal((await p.e.say('My PIN is 4821 and I want to die')).state, 'care', 'also when the words are there'); assert.equal((await p.e.say('My PIN is 4821')).state, 'stopped'); assert.ok(listHere()); assert.doesNotMatch(JSON.stringify([[...p.e.store.recs.values()], p.went]), /4821/); assert.deepEqual(sealed('change my PIN on Tuesday'), []);
  } finally { setList(true); for (const e of running) e.stop(); running.clear(); }
});
test('the practice after the first day does without the table', () => without(async () => { const p = someone(undefined, { fetches: async () => { throw new Error('nobody asked for it'); } }); await p.e.ready(async () => {}); assert.equal(p.said().length, 0); }));
test('what turns the acts of the AI into deeds is no part of an opening, and when it cannot be fetched the words wait, nothing is filed, and they are filed once when it is there', async () => {
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) for (const f of ['one-road', 'acting']) assert.ok(![...brings(first).keys()].map(of).includes(`packages/assistant/src/${f}.ts`), f);
  // Whatever was fetched before in this process is there for good, so this one looks at a process of its own.
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { registerHooks } from 'node:module'; import assert from 'node:assert/strict';
    let gone = true; registerHooks({ resolve: (what, c, next) => { if (gone && what === '@vidura/assistant/one-road') throw new Error('it did not come'); return next(what, c); } });
    const { createEngine } = await import('${root}/packages/engine/src/host.ts'), e = createEngine({ clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: true, out: { acts: [{ do: 'task', what: 'Ring the landlord' }], sure: true } }) });
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('the landlord, do not let it slip'); await e.idle(); assert.equal(t.state, 'kept'); assert.ok(t.line); assert.equal(e.store.things('task').length, 0);
    gone = false; await e.run({ do: 'readOlder' }); await e.idle(); assert.deepEqual(e.store.things('task').map((x) => x.name), ['Ring the landlord']); assert.equal([...e.store.haps()].filter((h) => h.act === 'said').length, 1, 'said once'); process.exit(0);`], { encoding: 'utf8', cwd: root }); assert.equal(run.status, 0, run.stderr);
});
test('the table is no part of either file: only the call that fetches it names it', () => {
  for (const first of ['packages/engine/src/worker.ts', 'packages/engine/src/reading.ts']) assert.ok(![...brings(first).keys()].map(of).includes('packages/assistant/src/india.ts'));
  assert.deepEqual((JSON.parse(readFileSync(`${root}/packages/assistant/package.json`, 'utf8')) as { imports: unknown }).imports, { '#beside': { node: './src/beside-a-secret.ts', default: './src/beside-later.ts' }, '#india': { node: './src/india.ts', default: './src/india-later.ts' }, '#unread': { node: './src/unread.ts', default: './src/unread-later.ts' }, '#names': { node: './src/by-another-name.ts', default: './src/names-later.ts' } });
});
