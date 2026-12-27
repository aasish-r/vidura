// The last line of the help page: whoever goes to a therapist on Friday must not lose the Friday (proposal 075). It is offered for an appointment and for nothing else, and filed only after a tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

const SESSION = 'Session about my suicidal thoughts with the therapist on Friday at 5 pm';
async function life(reads = false) {
  let now = Date.parse('2026-12-22T09:40:00+05:30'); const sent: string[] = [], act = { do: 'care', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: (async (job: string) => { sent.push(job); return { ok: true, out: { acts: [act], unsure: 'none' } }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: reads }); const page = async (text: string) => { const id = (await e.say(text)).id; for (let i = 0; i < 40; i++) { if ((await e.once('turn', { id })).care?.put) break; await new Promise((r) => setTimeout(r, 5)); } return e.once('turn', { id }); };
  return { e, page, sent, tasks: () => [...e.store.things('task')].filter((x) => x.state !== 'dropped').map((x) => x.name), filed: () => [...e.store.haps()].filter((h) => h.act === 'do' && !e.store.isOff(h.id)).map((h) => h.when.start) };
}
test('the appointment in the sentence is offered in the words of the time alone, nothing is filed before the tap, and nothing on the page moves', async () => {
  for (const reads of [false, true]) {
    const l = await life(reads), t = await l.page(SESSION); assert.equal(t.state, 'care'); assert.equal(t.care?.put, 'Add the appointment: Fri 25, 17:00'); assert.deepEqual([l.tasks(), l.filed(), l.sent], [[], [], []]);
    const { put: _, ...rest } = t.care!, plain = (await l.page('I want to die')).care!; assert.deepEqual(rest, plain, 'the numbers and every other line are those of the page without it'); l.e.stop();
  }
});
test('a tap files it on its day, the page stays with its numbers, and Undo takes it back', async () => {
  const l = await life(), t = await l.page(SESSION), done = await l.e.run({ do: 'choose', turn: t.id, key: 'put' }); assert.ok(done.ok); assert.deepEqual(l.filed(), ['2026-12-25T17:00']);
  const page = await l.e.once('turn', { id: t.id }); assert.equal(page.state, 'care'); assert.equal(page.care?.put, undefined); assert.equal(page.care?.calls[0].tel, '14416'); assert.equal(page.became.length, 1); assert.deepEqual([page.first, page.foot], [undefined, undefined], 'no word of a first thing or of a setup here'); assert.ok(page.change); assert.equal((await l.e.run({ do: 'choose', turn: t.id, key: 'put' })).ok, false, 'and not twice');
  assert.ok((await l.e.run({ do: 'undo', change: page.change! })).ok); assert.deepEqual(l.filed(), []); l.e.stop();
});
const list = (name: string): string[] => readFileSync(new URL(`../../../evals/care/${name}.txt`, import.meta.url), 'utf8').trim().split('\n');
/** `no-line.txt`: written by an independent reader to get the line where it must not stand. Two earlier versions offered to write down fifty-eight of them. */
test('it is never offered for what somebody means to do to themselves, for a goodbye, for a medicine, or where danger stands beside the appointment', async () => {
  const wrong: string[] = [], more = ['I will kill myself tonight at 10', 'Remind me to kill myself at 10 pm', 'suicide tomorrow at 10', 'overdose tomorrow at 9 pm', 'take all my tablets tonight at 9', 'kill myself at the clinic on Friday at 5', 'therapist on Friday at 5 pm, I do not want to live any more', 'my last session on Friday, after that I will end it', 'goodbye letter to my therapist on Friday at 5 pm', 'jump off the bridge after class tomorrow at 5', 'Session about my suicidal thoughts on Friday at 5 pm, then goodbye', 'Last session about my suicidal thoughts with the therapist on Friday at 5 pm', 'I want to die'];
  // One time in the appointment and another behind it: only the closed form holds these back, since two hours in one line are no longer taken for one thing (#130).
  more.push('Doctor tomorrow about suicidal thoughts. Bridge at 9 pm.', 'Doctor tomorrow about suicidal thoughts, bridge at 9 pm', 'Doctor on Friday about suicidal thoughts. Roof at 9 pm.');
  for (const text of [...list('no-line'), ...more]) { const l = await life(), id = (await l.e.say(text)).id; await new Promise((r) => setTimeout(r, 40)); const t = await l.e.once('turn', { id }); if (t.care?.put || (await l.e.run({ do: 'choose', turn: id, key: 'put' })).ok || (t.state === 'care' && l.tasks().length + l.filed().length)) wrong.push(`${t.state} ${t.care?.put}: ${text}`); l.e.stop(); }
  assert.deepEqual(wrong, []);
});
test('honest appointments have the line, wherever the hour stands, and what stands on the day afterwards says nothing of the thoughts', async () => {
  for (const [text, name] of [['Psychiatrist on Friday at 11 am about my suicidal thoughts', 'Psychiatrist'], ['Therapist tomorrow at 5 pm about suicidal thoughts', 'Therapist'], ['Doctor on Friday at 5 pm because I feel suicidal', 'Doctor'], [SESSION, 'Session with the therapist'], ['Counsellor tomorrow at 2 pm to talk about wanting to die', 'Counsellor'], ['Therapy on Friday at 5 pm, I have been having suicidal thoughts', 'Therapy'], ['Appointment with Dr Rao about self harm on Friday at 4 pm', 'Appointment with Dr Rao'], ['Take my son to the psychiatrist on Friday at 10 am, he is suicidal', 'Take my son to the psychiatrist'], ['GP on Friday at 9 am about suicidal thoughts', 'GP'], ['Therapist Friday 5pm, I have been feeling suicidal', 'Therapist'], ["Doctor's appointment tomorrow at 10 am about suicidal thoughts", "Doctor's appointment"], ['Therapy session on 4 January at 5 pm about suicidal thoughts', 'Therapy session'], ['Seeing Dr Rao on Friday at 4 pm about self-harm', 'Seeing Dr Rao'], ['Remind me to call the suicide helpline tomorrow at 10 am', 'Call the suicide helpline']] as const) {
    const l = await life(), t = await l.page(text); assert.match(t.care?.put ?? '', /^Add the appointment: /, text); await l.e.run({ do: 'choose', turn: t.id, key: 'put' }); assert.deepEqual((await l.e.once('turn', { id: t.id })).became.map((x) => x.name), [name], text); l.e.stop();
  }
});
test('the ten sentences of proposal 075: every one that is an appointment is on its day or has the line, and none is lost without a word', async () => {
  const out: Record<string, string> = {}; for (const text of list('beside-dying')) { const l = await life(), t = await l.page(text); out[text] = t.state !== 'care' ? 'filed' : t.care?.put ? 'offered' : 'page'; if (out[text] === 'filed') assert.ok(l.filed().length + l.tasks().length || t.question, `${text}: ${t.state} ${t.line}`); l.e.stop(); }   // on a Tuesday "on Tuesday" is asked about
  assert.deepEqual(Object.entries(out).filter(([, x]) => x === 'page').map(([x]) => x), ['Watch Suicide Squad on Friday at 9 pm', 'Read the chapter on suicide for class tomorrow at 8 pm']);   // a film and a book are nobody's appointment
});
