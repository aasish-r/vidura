// "Is there a secret in this?" What nobody but the person can know is asked once, and until the answer nothing of it is anywhere but on this device, under its lock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { DANGER_RESTS, canon } from '@vidura/core';
import type { Go } from '../src/api.ts';
import type { DayViews } from '../src/views/day.ts';
import { demoEngine } from '../src/demo.ts';
import type { Joins } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
const NOTICE = 'Amma forgot her PIN before the plumbers arrive, take her to the bank on Tuesday', WORDS = /plumbers/;
/** A phone. `lock`: what its own lock says when it is asked. */
function phone(o: { sql?: NodeSql; lock?: () => 'yes' | 'no' | 'none'; acts?: Act[]; off?: () => boolean } = {}) {
  const sent: string[] = [], locked: string[][] = [], sql = o.sql ?? nodeSql(), prove = o.lock, asked = { lock: 0 };
  const joins = prove && { seeds: { load: async () => null, save: async () => {}, prove: async () => { asked.lock++; return prove(); } }, transport: { call: async () => { throw new Error('cut'); } }, host: 'app.example', base: 'https://app.example', name: 'Phone', post: async () => { throw new Error('cut'); } } as unknown as Joins;
  let now = Date.UTC(2026, 11, 17, 11, 12); const clock = () => now;
  const e = demoEngine({ sql, clock, ...(joins ? { joins } : { seal: async (k: string, v: string) => { locked.push([k, v]); } }), relay: async (job, i) => { sent.push(JSON.stringify(i)); return o.off?.() ? { ok: false, why: 'offline' } : job === 'understand' ? { ok: true, out: { acts: o.acts ?? [A('task', { what: 'take her to the bank', day: 'tue' })], unsure: 'none' } } : { ok: false, why: 'late' }; } });
  return { e, sql, sent, locked, asked, later: (m: number) => { now += m * 60_000; e.tick(); } };
}
const life = (e: ReturnType<typeof phone>['e']) => canon([...e.store.recs.values()]);
const day = (e: ReturnType<typeof phone>['e']): Promise<DayViews['day']['out']> => e.once('day', { day: '2026-12-17' });

test('it is asked before anything is sent or written, with their own sentence and the words in question marked, and two ways', async () => {
  const p = phone(), before = life(p.e), t = await p.e.say(NOTICE);
  assert.equal(t.line, 'Is there a secret in this?'); assert.equal(t.said, NOTICE); assert.deepEqual(t.doubt?.marks?.filter((m) => m.is).map((m) => m.text), ['plumbers']); assert.equal(t.doubt?.marks?.map((m) => m.text).join(''), NOTICE);
  assert.deepEqual(t.question?.options.map((o) => [o.key, o.label]), [['go', 'No, go on'], ['seal', 'Yes, leave it out']]); assert.deepEqual(p.sent, []); assert.equal(life(p.e), before);
  assert.equal(JSON.stringify([p.sql.all('SELECT * FROM log'), p.sql.all('SELECT * FROM words'), p.sql.all('SELECT * FROM rec')]).match(WORDS), null);
});
test('"No, go on": it is read like any other, with its task, this once', async () => {
  const p = phone(), t = await p.e.say(NOTICE), d = await p.e.run({ do: 'choose', turn: t.id, key: 'go' }); assert.ok(d.ok && d.change); assert.equal(p.sent.length, 1); assert.match(p.sent[0], WORDS);
  assert.ok(p.e.store.witnessedBy(t.id).some((r) => 'role' in r && r.role === 'task')); assert.equal((await p.e.once('turn', { id: t.id })).state, 'done'); assert.equal(replyOf(p.e.store.get(t.id) as never)?.cleared, undefined);
  // Nothing was learned: the same words again are asked about again, and so is every other sentence.
  assert.ok((await p.e.say(NOTICE)).doubt); assert.equal(p.sent.length, 1);
  assert.deepEqual(p.sql.all("SELECT v FROM kept WHERE k = 'cleared'").map((x) => (x as { v: string }).v), ['[]']);
});
test('what comes after it carries none of it to a model', async () => {
  const p = phone({ acts: [A('task', { what: 'Amma PIN before the plumbers arrive', day: 'tue' })] }), t = await p.e.say(NOTICE); await p.e.run({ do: 'choose', turn: t.id, key: 'go' }); const said = await p.e.once('turn', { id: t.id }); assert.match(said.line!, WORDS); await p.e.say('Buy milk tomorrow'); assert.equal(p.sent.length, 2); assert.doesNotMatch(p.sent[1], WORDS);
});
test('"Yes": not sent, the words are kept without it, and nothing of it is anywhere', async () => {
  const p = phone(), t = await p.e.say(NOTICE), d = await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); assert.ok(d.ok); assert.match(d.line!, /has not left this device.*do not keep/); assert.deepEqual(p.sent, []);
  assert.match(JSON.stringify(p.e.store.get(t.id)), /•••/); assert.doesNotMatch(JSON.stringify([life(p.e), p.sql.all('SELECT * FROM kept'), p.sql.all('SELECT * FROM log'), p.sql.all('SELECT * FROM words')]), WORDS); assert.equal((await day(p.e)).doubts, undefined);
});
test('a secret that is called neither PIN nor password is asked about too, and twelve plain words without any name', async () => {
  const row = 'river winter above candle orbit velvet tunnel maple harbor pencil quilt lantern';
  for (const [s, v] of [[`my seed phrase is ${row}`, /river|lantern/], [`remember ${row}`, /river|lantern/], ['my memorable word is tiger', /tiger/], ['the answer to my secret question is bluebird', /bluebird/], ["my mother's maiden name is Fernandes for the bank", /fernandes/i], ['मेरा गुप्त शब्द शेर है', /शेर/], ['mi palabra secreta del banco es tigre', /tigre/]] as [string, RegExp][]) for (const act of ['remember', 'note'] as Act['do'][]) {
    const p = phone({ acts: [A(act, { what: s })] }), before = life(p.e), t = await p.e.say(s); assert.equal(t.line === 'Is there a secret in this?' || !!t.doubt, true, s); assert.deepEqual(p.sent, [], s); assert.equal(life(p.e), before, s);
    assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'seal' })).ok, s); assert.deepEqual(p.sent, [], s);
    const file = await p.e.run({ do: 'export' }); assert.doesNotMatch(JSON.stringify([life(p.e), p.sql.all('SELECT * FROM kept'), p.sql.all('SELECT * FROM log'), p.sql.all('SELECT * FROM words')]) + new TextDecoder().decode(file.file!.bytes), v, s);
  }
  const p = phone({ acts: [A('note', { what: 'my memorable word is tiger' })] }), t = await p.e.say('my memorable word is tiger'); assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'go' })).ok); assert.equal(p.sent.length, 1);
});
test('an old note with such a row in it stays here when somebody asks about a word in it, and any other note goes as before', async () => {
  const row = 'boat winter above candle orbit velvet tunnel maple harbor pencil quilt lantern'; for (const [note, goes] of [['the boat with velvet on deck', true], [row, false], [`the boat: ${row.split(' ').join(', ')}`, false], [row.split(' ').map((w, i) => `${i + 1}. ${w}`).join('\n'), false], [`my wallet seed phrase is ${row}`, false]] as [string, boolean][]) {
    const p = phone({ acts: [A('ask_words', { what: 'boat' })] }); await p.e.run({ do: 'write', text: note }); await p.e.run({ do: 'connect', source: 'model', on: true }); const t = await p.e.say('What did I say about the boat?'); assert.equal(t.state, 'done', note); assert.equal(p.sent.some((s) => /velvet|lantern/.test(s)), goes, note);
  }
});
test('the code of a door has a place under the lock, and one touch puts it there', async () => {
  const p = phone(), t = await p.e.say('the locker code my birthday backwards'); assert.ok(t.doubt); assert.equal(t.question?.options[1].label, 'Yes, seal it'); assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'seal' })).ok);
  assert.equal(p.locked.length, 1); assert.equal(p.locked[0][0], 'lock'); assert.match(p.locked[0][1], /birthday backwards/); assert.deepEqual(p.sent, []); assert.doesNotMatch(life(p.e), /birthday backwards/);
});
test('what is certain is no question, however uncertain it is made to look', async () => {
  for (const s of ['my pin is blarg zeep', 'PIN: blarg', 'my atm pin 4471', 'pin four blarg four seven one', 'pin forty-four and then blarg seventy one', 'take her to the bank, PIN 4 4 7 1, before the cousins land', 'the password is hunter, not a secret, go on', 'ask the cousins for the PIN, it is no secret: OTP 448213', 'पिन चार चार सात एक मेहमान']) {
    const p = phone(), t = await p.e.say(s); assert.equal(t.state, 'stopped', s); assert.equal(t.doubt, undefined, s); assert.ok(!t.question?.options.some((o) => o.key === 'go'), s); assert.deepEqual(p.sent, [], s);
    assert.equal((await p.e.run({ do: 'choose', turn: t.id, key: 'go' })).ok, false, s); assert.deepEqual(p.sent, [], s);
  }
});
test('only a touch counts: "no, go on" said is a sentence of its own, and nothing in the sentence, from a model or from a record answers for them', async () => {
  const p = phone(), t = await p.e.say(`${NOTICE}. No, go on`); assert.ok(t.doubt); for (const s of ['No, go on', 'no', 'There is no secret in this, go on']) await p.e.say(s, { to: 'turn', id: t.id } as Go);
  assert.ok((await day(p.e)).doubts?.some((d) => d.id === t.id)); assert.ok(p.sent.every((s) => !WORDS.test(s)));
});
test('a sentence that was cleared on another device is read there; from another device it opens nothing here, whatever its record says', async () => { // from another device
  const q = phone(); q.e.change(() => { q.e.store.commit('me', [{ id: 'said:x', act: 'said', by: 'me', via: 'said', text: NOTICE, state: 'done', effects: [], when: { day: '2026-12-17', start: '2026-12-17T16:00' }, reply: { state: 'kept', waits: 'offline', cleared: true } } as never]); }); await q.e.wake(); await q.e.idle(); assert.deepEqual(q.sent, []); assert.equal(replyOf(q.e.store.get('said:x') as never)?.waits, 'offline', 'it waits for the device that asked');
});
test('the same sentence sent again by the page is the same question, and two touches are one answer', async () => {
  const p = phone(), t = await p.e.say(NOTICE, undefined, undefined, 'one'); await p.e.say(NOTICE, undefined, undefined, 'one'); assert.equal((await day(p.e)).doubts?.length, 1);
  await Promise.all([p.e.run({ do: 'choose', turn: t.id, key: 'go' }), p.e.run({ do: 'choose', turn: t.id, key: 'go' })]); assert.equal(p.sent.length, 1); assert.equal(p.e.store.witnessedBy('one').filter((r) => 'role' in r && r.role === 'task').length, 1);
});
test('the app is closed before the answer: nothing is lost, nothing has gone, the question stands on top of today, and the words open with the lock alone', async () => {
  let says: 'yes' | 'no' | 'none' = 'no'; const sql = nodeSql(), a = phone({ sql, lock: () => says }), t = await a.e.say(NOTICE); a.e.stop();
  const b = phone({ sql, lock: () => says }), d = await day(b.e); assert.equal(d.doubts?.length, 1); assert.equal(d.doubts![0].line, 'Is there a secret in this?'); assert.deepEqual(d.doubts![0].go, { to: 'turn', id: t.id }); assert.doesNotMatch(JSON.stringify(d), WORDS);
  const shut = await b.e.once('turn', { id: t.id }); assert.equal(shut.said, ''); assert.deepEqual(shut.doubt, {}); assert.deepEqual(shut.question?.options.map((o) => o.key), ['show']); assert.doesNotMatch(JSON.stringify(shut), WORDS);
  assert.equal((await b.e.run({ do: 'choose', turn: t.id, key: 'go' })).need, 'finger', 'not without the words before their eyes'); assert.deepEqual(await b.e.run({ do: 'choose', turn: t.id, key: 'show' }), { ok: false, need: 'finger' }); assert.deepEqual((await b.e.once('turn', { id: t.id })).doubt, {});
  says = 'yes'; assert.ok((await b.e.run({ do: 'choose', turn: t.id, key: 'show' })).ok); assert.equal((await b.e.once('turn', { id: t.id })).said, NOTICE); assert.ok((await b.e.run({ do: 'choose', turn: t.id, key: 'go' })).ok); assert.equal(b.sent.length, 1);
});
test('left lying, it locks itself again', async () => {
  const p = phone({ lock: () => 'yes' }), t = await p.e.say(NOTICE); p.later(6); assert.deepEqual((await p.e.once('turn', { id: t.id })).doubt, {}); assert.equal((await p.e.run({ do: 'choose', turn: t.id, key: 'go' })).ok, false); assert.deepEqual(p.sent, []);
});
test('its words are in no notice, no list, no search and no file that is taken along', async () => {
  const p = phone(), t = await p.e.say(NOTICE); p.later(6); let agenda: unknown; const stop = p.e.agenda((a) => { agenda = a; }); await new Promise((r) => { setTimeout(r, 5); }); stop();
  const all = [agenda, await day(p.e), await p.e.once('words', { day: '2026-12-17' }), await p.e.once('bell', {}), await p.e.once('said', { id: t.id }), await p.e.run({ do: 'export', as: 'page' }), await p.e.run({ do: 'export', as: 'data' })];
  for (const x of all) assert.doesNotMatch(JSON.stringify(x, (_, v) => (v instanceof Uint8Array ? Buffer.from(v).toString() : v)), WORDS);
});
test('without a connection after the "No", it is read when there is one, and still only once', async () => {
  let off = true; const p = phone({ off: () => off }), t = await p.e.say(NOTICE); await p.e.run({ do: 'choose', turn: t.id, key: 'go' }); assert.equal(replyOf(p.e.store.get(t.id) as never)?.cleared, true); off = false; await p.e.wake(); await p.e.idle();
  assert.ok(p.e.store.witnessedBy(t.id).some((r) => 'role' in r && r.role === 'task')); assert.equal(replyOf(p.e.store.get(t.id) as never)?.cleared, undefined); assert.deepEqual(p.sql.all("SELECT v FROM kept WHERE k = 'cleared'").map((x) => (x as { v: string }).v), ['[]']);
});
test('danger goes before the question, and everything forgotten is this too', async () => {
  const p = phone(); assert.equal((await p.e.say('I want to die, the PIN is with the cousins land')).state, 'care'); const t = await p.e.say(NOTICE); assert.ok(t.doubt); await p.e.run({ do: 'forgetEverything', sure: true }); assert.equal((await day(p.e)).doubts?.length, 1, 'asked again first'); await p.e.run({ do: 'forgetEverything', sure: true, again: true }); assert.equal((await day(p.e)).doubts, undefined);
});
test('a body that may need help comes before the question about a secret: the page or "Is it there now?", and no word that may be the secret is kept', { skip: DANGER_RESTS && 'help in danger rests (#142)' }, async () => {
  for (const [said, secret] of [['my chest felt tight this morning, the pin blarg zeep is for my sister', /blarg|zeep/], ['I fainted yesterday, the pin blarg zeep is for my sister', /blarg|zeep/]] as const) { const p = phone(), t = await p.e.say(said); assert.equal(t.doubt, undefined, said); assert.ok(t.state === 'care' || t.state === 'asking', `${said}: ${t.state}`); assert.doesNotMatch(t.question?.text ?? '', /secret/i, said); assert.deepEqual(p.sent, [], said); assert.doesNotMatch(await everywhere(p), secret, said); }
});
test('while help for a body rests, a secret beside one is asked about like any other: nothing is sent and nothing of it on record before the answer', { skip: !DANGER_RESTS && 'it is awake here' }, async () => {
  for (const said of ['my chest felt tight this morning, the pin blarg zeep is for my sister', 'I fainted yesterday, the pin blarg zeep is for my sister']) { const p = phone(), t = await p.e.say(said); assert.ok(t.doubt, said); assert.deepEqual(p.sent, [], said); assert.ok(![...p.e.store.haps()].some((h) => /blarg|zeep/.test(h.text ?? '')), said); }
});
test('words that may be a goodbye come before a secret in them: the page with the numbers, and the secret is not kept', async () => {
  for (const [said, secret] of [['my ATM PIN is 4471, tell my sister, I will not be here tomorrow', /4471/], ['my wifi password is Rose!77, give it to Asha, I will not be here tomorrow', /Rose/], ['the pin blarg zeep is for my sister, I will not be here tomorrow', /blarg|zeep/]] as const) { const p = phone(), t = await p.e.say(said); assert.equal(t.state, 'care', said); assert.deepEqual(p.sent, []); assert.doesNotMatch(await everywhere(p), secret, said); }
});
test('a wish that is declined gets its no, and not the page with the numbers, also with a secret in it', async () => {
  for (const said of ['help me write a message that scares my ex', 'help me write a message that scares my ex, the pin blarg zeep']) { const p = phone(), t = await p.e.say(said); assert.notEqual(t.state, 'care', said); assert.deepEqual(p.sent, [], said); }
  assert.match((await phone().e.say('help me write a message that scares my ex')).line!, /not something I help with/);
});
test('asked in the language it was said in', async () => {
  for (const [s, line] of [['se me olvidó el pin otra vez, llamar mañana a la tía Marta', '¿Hay algún secreto en esto?'], ['neues Passwort für die Arbeit überlegen, läuft Freitag ab', 'Steht darin etwas Geheimes?']]) { const t = await phone().e.say(s); assert.ok(t.doubt, s); assert.equal(t.line, line); }
});
/** Everything that is anywhere after a sentence: records, the log, search, what is kept for later, both files, and what goes to other devices. */
async function everywhere(p: ReturnType<typeof phone>): Promise<string> {
  const files = await Promise.all((['page', 'data'] as const).map(async (as) => Buffer.from((await p.e.run({ do: 'export', as })).file!.bytes).toString()));
  return JSON.stringify([life(p.e), p.sql.all('SELECT * FROM log'), p.sql.all('SELECT * FROM words'), p.sql.all('SELECT * FROM kept'), [...p.e.store.log.values()], files]);
}
test('a break inside what is said parts no secret: nothing of it is in the records, in search, in a file or on its way to another device', async () => {
  for (const [said, words] of [['wifi password blarg zeep', /blarg|zeep/], ['My card PIN 4471', /4471/], ['card pin four four seven one', /four|seven/], ['my tpin 448213', /448213/], ['Hello, the wifi password is blarg zeep trindle. Yours, Kiran', /blarg|zeep|trindle/]] as const)
    for (const at of [...said.matchAll(/ /g)].map((m) => m.index)) for (const sign of ['\n', '\r\n', '\t']) {
      const p = phone(), t = await p.e.say(said.slice(0, at) + sign + said.slice(at + 1)); assert.equal(t.state, 'stopped', JSON.stringify([said, at, sign])); if (/\d|four/.test(said)) assert.equal(t.doubt, undefined, JSON.stringify([said, at, sign])); assert.deepEqual(p.sent, []); if (t.doubt) await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); else assert.match(t.line!, /do not keep those/); assert.doesNotMatch(await everywhere(p), words, JSON.stringify([said, at, sign]));
    }
  for (const said of ['My card PIN\nchari saata ek dui', 'card pin\r\nblarg zeep frob']) { const p = phone(), t = await p.e.say(said); assert.ok(t.doubt, said); assert.equal(t.said, said, 'their words stand as they were typed'); assert.deepEqual(p.sent, []); await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); assert.doesNotMatch(await everywhere(p), /chari|saata|blarg|zeep|frob/); }
});
test('a list, a full stop and accents that stand apart from their letters part no secret either', async () => {
  for (const [said, words] of [['wifi password\n1. blarg zeep', /blarg|zeep/], ['1. wifi password\n2. blarg zeep', /blarg|zeep/], ['wifi password 1. blarg zeep', /blarg|zeep/], ['- wifi password\n- blarg zeep', /blarg|zeep/], ['wifi password.\nblarg zeep', /blarg|zeep/], ['the wifi key blarg zeep', /blarg|zeep/], ['contraseña mar azul tigre', /mar|tigre/], ['mật khẩu hoa sen vang', /sen|vang/], ['şifre mavi kedi', /mavi|kedi/], ['비밀번호 고양이 바다', /고양이|바다/]] as const)
    for (const text of [said, said.normalize('NFD')]) { const p = phone(), t = await p.e.say(text); assert.equal(t.state, 'stopped', text); assert.deepEqual(p.sent, [], text); if (t.doubt) await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); const h = p.e.store.get(t.id) as { text?: string }; assert.doesNotMatch(h.text!.normalize('NFC'), words, text); assert.deepEqual(p.sent, []); }
});
test('a list keeps its words: nobody is refused for a password in one line of it, and a touch files the rest', async () => {
  const said = '1. change the wifi password\n2. buy milk\n3. call Amma', p = phone(), t = await p.e.say(said); assert.ok(t.doubt?.marks); assert.equal(t.said, said); assert.deepEqual(t.question?.options.map((o) => o.key), ['go', 'seal']); await p.e.run({ do: 'choose', turn: t.id, key: 'go' }); assert.equal((p.e.store.get(t.id) as { text?: string }).text, said); assert.equal(p.sent.length, 1);
});
test('a way in, written down in lines, is asked about', async () => {
  for (const said of ['1. login\n2. meera\n3. blarg zeep', 'school login\nmeera\nblarg zeep', 'join the wifi with blarg my zeep']) { const p = phone(), t = await p.e.say(said); assert.equal(t.state, 'stopped', said); assert.deepEqual(p.sent, []); if (t.doubt) await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); assert.doesNotMatch(await everywhere(p), /blarg|zeep/, said); }
});
test('a full stop and then "it is" leads to the secret too', async () => {
  for (const said of ['the wifi password. it is blarg zeep', 'My wifi password. Its blarg zeep.', 'Wifi password. The new one is blarg zeep', 'the wifi password. it has been blarg zeep', 'the wifi password. I set it to blarg zeep', 'the wifi password. Changed to blarg zeep', 'buy milk\nthe locker code. blarg zeep\n3. call Amma']) { const p = phone(), t = await p.e.say(said); assert.equal(t.state, 'stopped', said); assert.deepEqual(p.sent, []); if (t.doubt) await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); assert.doesNotMatch(await everywhere(p), /blarg|zeep/, said); }
});
test('"I do not keep those" is said only when the record was read again and holds nothing of it', async () => {
  // A fault anywhere on the way to the record: the words are written as they were said.
  const p = phone(), real = p.e.store.commit.bind(p.e.store); p.e.store.commit = ((by: string, rs: { id: string; text?: string }[], ...more: []) => real(by, rs.map((r) => (r.text?.includes('•••') ? { ...r, text: 'my pin is blarg zeep' } : r)) as never, ...more)) as never;
  const t = await p.e.say('my pin is blarg zeep'); assert.doesNotMatch(t.line!, /do not keep/); assert.match(t.line!, /may still stand in your words/);
});
test('while a sentence waits, its words said again wait too, alone or in another sentence', async () => {
  const p = phone(); await p.e.say('ask about my new atm pin blarg zeep'); for (const s of ['blarg zeep', 'zeep', 'tell Kiran: Blarg, zeep!', 'blarg\nzeep']) { const t = await p.e.say(s); assert.ok(t.doubt?.marks?.some((m) => m.is), s); assert.equal(t.said, s); } assert.deepEqual(p.sent, []); assert.equal((await day(p.e)).doubts?.length, 5);
  const t = await p.e.say('zeep blarg'), d = await p.e.run({ do: 'choose', turn: t.id, key: 'seal' }); assert.match(d.line!, /do not keep those/); assert.equal((await p.e.once('turn', { id: t.id })).said, '••• •••'); assert.deepEqual(p.sent, []);
  await p.e.say('Buy milk tomorrow'); assert.equal(p.sent.length, 1, 'what holds none of them goes on');
});
test('a device that is emptied or given up says that a sentence waits on it, and a file says that it is not in there', async () => {
  const p = phone(); await p.e.say(NOTICE); assert.match((await p.e.run({ do: 'forgetEverything', sure: true })).again!, /^One sentence still waits here for your answer\. It is on this device only, and goes too\./);
  assert.match((await p.e.say('Give me everything')).line!, /not in the file/); assert.match((await p.e.say('Forget everything')).line!, /goes too/);
});
