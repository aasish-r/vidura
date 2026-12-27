// Small things that a page said and that were not so: the minute, the evening at noon, a task under a question, a month that nobody lived here.
import { couldBeTask } from '@vidura/assistant/could-be';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { everyMinute, toNextMinute } from '../src/minute.ts';

const life = (from: string) => { let now = Date.parse(`${from}:00+05:30`); const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); return { e, to: (t: string) => { now = Date.parse(`${t}:00+05:30`); } }; };
test('the page turns with the clock, wherever in a minute it was opened, and a minute that fails does not stop it', () => {
  for (const s of [0, 1, 30_000, 59_000, 59_999]) { const at = Date.UTC(2026, 11, 17, 6, 46) + s, turn = at + toNextMinute(at); assert.equal(Math.floor(turn / 60_000), Math.floor(at / 60_000) + 1); assert.ok(turn % 60_000 < 100, `${s}: ${turn % 60_000} ms late`); }
  let now = Date.UTC(2026, 11, 17, 6, 46, 48), due: (() => void) | undefined; const seen: number[] = []; everyMinute(() => { seen.push(now % 60_000); if (seen.length === 2) throw new Error('once'); }, { now: () => now, wait: (f, ms) => { due = f; now += ms; } });
  for (let i = 0; i < 4; i++) { const f = due!; const at = now; try { f(); } catch { /* the second one */ } assert.ok(now > at); } assert.equal(seen.length, 4);
});
test('nothing is waiting: at noon it is the rest of the day that is free, in the evening the evening, and at night nothing is given away', async () => {
  for (const [at, line] of [['09:40', 'Nothing is waiting. The evening is yours.'], ['12:16', 'Nothing is waiting. The rest of the day is yours.'], ['16:59', 'Nothing is waiting. The rest of the day is yours.'], ['17:00', 'Nothing is waiting. The evening is yours.'], ['23:30', 'Nothing is waiting.']] as const) {
    const { e, to } = life('2026-12-17T08:00'); await e.say('Remind me to call the bank at 9 am'); to('2026-12-18T08:00'); await e.say('Remind me to pay the milkman at 8:30 am'); to(`2026-12-18T${at}`); const [t] = e.store.things('task').filter((x) => /milk/i.test(x.name)); await e.run({ do: 'tick', id: t.id, done: true }); assert.equal((await e.once('day', { day: '2026-12-18' })).line, line, at); e.stop();
  }
});
test('under a question or a joke stands no button for a task, and in doubt it stays (the hourly session, 7988691548)', async () => {
  for (const no of ['who is your father', 'Who is your father?', 'what can you do', 'kya kar sakta hai tu', 'tera baap kaun hai', 'do you love me', 'Ist deine Schwester da', 'Sind meine Tabletten da', 'haha you are funny, buy me a car', 'lol', 'tell me a joke 😂', '¿Quién es tu padre?', 'quem é o seu pai', 'qui est ton père', 'wer ist dein Vater', 'chi è tuo padre', 'तुम्हारा पिता कौन है', 'మీ నాన్న ఎవరు', 'Will it rain', 'how much did I spend', 'kab jaana hai', 'yaar kaun aa raha hai', 'rent kitna dena hai', 'Where is the plumber', 'Is it a holiday tomorrow', 'is there a holiday tomorrow', 'When is the dentist', 'Wo ist mein Pass', 'Wann ist der Zahnarzt', 'Que hora es', 'মা কে', 'Rent is due when?', 'can you tell me a joke']) assert.equal(couldBeTask(no), false, no);
  for (const yes of ['Someone should ask the landlord about the heating', 'The plumber wants to be called back sometime', 'call maa', 'buy milk and eggs', 'kal 6 baje bank jaana hai', 'maa ko phone karna hai', 'I need to renew my passport', 'Tengo que llamar al banco', 'il faut payer le loyer', 'Ich muss die Miete zahlen', 'बैंक जाना है', 'do the dishes', 'please remind me about the gas', 'Will you remind me about the gas', 'have to see the landlord', 'yaar rent dena hai', 'are yaar rent dena hai', 'Kiran ko paise dene hain', 'Hey, call the plumber', 'Miete zahlen', 'am Montag Miete zahlen', 'মাকে ফোন করতে হবে', 'can you call maa', 'Can you call the plumber?', 'the thing with the landlord, you know', 'nice weather today', 'when Asha comes give her the keys', 'pata karna hai kab flight hai', 'have the car washed', 'comment on the draft for Kiran', 'Quando chegar, ligar para Asha', 'ou acheter du lait', 'call maa?', 'rent is due lol', 'milk', 'plumber Tuesday']) assert.equal(couldBeTask(yes), true, yes);
  for (const [said, may] of [['who is your father', false], ['Someone should ask the landlord about the heating', true]] as const) {
    const { e } = life('2026-12-17T10:00'); await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.once('turn', { id: (await e.say(said)).id }); assert.equal(t.unread, 'held', said); assert.equal(!!t.alone?.task, may, said); const [w] = (await e.once('day', { day: '2026-12-17' })).waiting!; assert.equal(w.text, said, 'the words are kept'); assert.equal(!!w.held, may, said); e.stop();
  }
});
test('nothing is set beside a month ago before there was one, and then it is', async () => {
  const { e, to } = life('2026-12-01T10:00'); await e.say('Remind me to call the bank'); to('2026-12-03T10:00'); assert.doesNotMatch((await e.once('tasks', { side: 'personal' })).line ?? '', /month/); to('2027-01-05T10:00'); await e.say('Remind me to call Asha'); assert.match((await e.once('tasks', { side: 'personal' })).line!, /One more than a month ago/);
});
