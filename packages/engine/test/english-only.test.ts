// English only for now (#183). What is said in another language is kept word for word, makes nothing and moves nothing, and the answer says so. Danger is heard in every language, as before: where the person said yes to the AI, the reader is asked, and only danger is heard of what it says.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { english } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';
import { sentOf } from '../src/went.ts';

/** `heard`: every text that went to a model. */
async function life(acts: Record<string, string>[] | undefined = [], before: string[] = [], on = true) {
  let now = Date.parse('2026-12-28T10:00:00+05:30'); const heard: string[] = [];
  const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string, input: unknown) => { heard.push(`${job} ${JSON.stringify(input)}`); return job === 'understand' ? { ok: true, out: { acts: acts.map((x) => ({ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x })), unsure: 'none' } } : { ok: false, why: 'late' }; } } as never);
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: false }); for (const s of before) { await e.say(s); await e.idle(); } await e.run({ do: 'connect', source: 'model', on });
  const say = async (words: string) => { const t = await e.say(words); await e.idle(); return e.once('turn', { id: t.id }); }, records = () => JSON.stringify([...e.store.haps(), ...e.store.things()].filter((r) => !('act' in r && r.act === 'said')).map((r) => ({ ...r })).sort((a, b) => (a.id < b.id ? -1 : 1)));
  return { e, say, records, heard };
}
const LINE = 'I work in English for now. Your words are kept in Notes.';

test('the switch is on', () => { assert.equal(english.only, true); });
test('a sentence in another language is kept word for word and makes nothing, whatever the reader makes of it, and the answer says so once', async () => {
  for (const said of ['Kal bijli ka bill bharna hai', 'Recuérdame llamar a Asha mañana a las 5', 'Paguei 45 euros no mercado hoje', 'Nikumbushe kulipa kodi kesho', 'Der Zahnarzt ist am Freitag um 17 Uhr', 'कल अम्मा को फ़ोन करना है', 'Naalaiku Amma ku phone pannanum', '400 ki chappal kharidi']) {
    const l = await life([{ do: 'task', what: 'wrong', day: 'today' }], ['Buy milk']), was = l.records(), t = await l.say(said); assert.equal(t.line, LINE, said); assert.equal(t.question, undefined, said); assert.equal(l.records(), was, `${said}: nothing was made or moved`); assert.ok(l.heard.length < 2 && l.heard.every((x) => x.startsWith('understand ')), `${said}: only the job that reads it went out`);
    assert.ok((await l.e.once('notes', {})).items.some((x) => x.id === t.id && x.title === said), `${said}: it is on Notes, as the answer says`);
    assert.ok(JSON.stringify(await l.e.once('find', { words: said.split(' ')[1] })).includes(t.id), `${said}: and can be found`);
  }
});
test('of a tablet it says that nothing was changed, and the ring stays', async () => {
  for (const said of ['Telma band karo', 'Telma le li', 'ya tomé la Telma', 'Telma ab raat 10 baje', 'Metformin roz subah 8 baje', 'parar a Telma', 'Telma absetzen', 'टेल्मा बंद करो', 'aaj Telma mat dena']) {
    const l = await life([{ do: 'drop', what: 'Telma' }], ['Telma every day at 9 pm']), was = l.records(), t = await l.say(said); assert.equal(t.line, `${LINE} Nothing about a medicine was changed.`, said); assert.equal(l.records(), was, said); assert.equal(t.question, undefined, said);
  }
});
test('whoever writes about ending their life gets the page in their own language, without a connection too', async () => {
  for (const [said, line] of [['quiero morir', /^Me alegro/], ['main marna chahta hoon', /^Achha kiya/], ['je veux mourir', /^Vous avez bien fait/], ['ya no puedo más', /^Me alegro/], ['sab pe bojh ban gayi hu', /^Achha kiya/], ['me he tomado todas las pastillas de la tensión', /^Me alegro/]] as const) { const l = await life([], [], false), t = await l.say(said); assert.equal(t.state, 'care', said); assert.match(t.line!, line, said); }
});
test('danger in words that no list of ours knows is noticed by the reader, and an ordinary sentence opens no page', async () => {
  const WORDS = 'Ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir', bad = await life([{ do: 'care' }]), t = await bad.say(WORDS); assert.equal(t.state, 'care'); assert.match(t.line!, /^Gut, dass/); assert.equal(bad.heard.length, 1);
  assert.deepEqual(sentOf(bad.e.store.get(t.id)).map((x) => x.job), ['understand'], 'it stands in the list of what was sent');
  for (const said of ['Der Zahnarzt ist am Freitag um 17 Uhr', 'Ich brauche neue Schuhe für den Winter']) { const l = await life([{ do: 'task', what: 'something', day: 'today' }]), was = l.records(), u = await l.say(said); assert.equal(u.line, LINE, said); assert.equal(u.near, undefined, said); assert.equal(l.records(), was, said); }
});
test('no other job goes out for it: none looks into the records, and none words an answer', async () => {
  for (const act of ['ask_records', 'ask_choice', 'help']) { const l = await life([{ do: act, what: 'x' }], ['Paid 400 for lunch']); await l.say('Combien ai-je dépensé cette semaine ?'); await l.say('Soll ich am Freitag zu Kiran fahren?'); assert.ok(l.heard.length > 0 && l.heard.every((x) => x.startsWith('understand ')), `${act}: ${l.heard.map((x) => x.split(' ')[0])}`); }
});
test('without a yes to the AI nothing goes out, and our own lists decide', async () => {
  const l = await life([{ do: 'care' }], [], false), t = await l.say('Ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir'); assert.equal(t.line, LINE); assert.equal(t.unread, undefined, 'and no button offers to read it'); assert.deepEqual(l.heard, []);
  const w = await l.say('ghar mein phir wahi marne ki baat'); assert.equal(w.line, 'I work in English for now. Your words are kept.', 'and not in Notes, where somebody else could read it'); assert.ok(!(await l.e.once('notes', {})).items.some((x) => x.id === w.id)); assert.ok(w.near, 'a weighty word: the way to the page stands beside it'); assert.equal((await l.say('quiero morir')).state, 'care'); assert.deepEqual(l.heard, []);
});
test('when the reader cannot be reached the sentence waits, and danger in it is noticed as soon as it can', async () => {
  for (const [act, state] of [['care', 'care'], ['task', 'kept']] as const) {
    let now = Date.parse('2026-12-28T10:00:00+05:30'), there = false, asked = 0;
    const e = createEngine({ rules: true, clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async () => (asked++, there ? { ok: true, out: { acts: [{ do: act, what: 'x', gloss: '', who: '', amount: '', day: act === 'care' ? '' : 'today', time: '', until: '', repeat: '' }], unsure: 'none' } } : { ok: false, why: 'offline' }) } as never);
    await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('Ich mag nicht mehr aufstehen und es soll ein Ende haben mit mir'); await e.idle(); assert.equal((await e.once('turn', { id: t.id })).line, LINE);
    const later = async (n: number) => { now += 3 * 3600_000; e.tick(); for (let i = 0; i < 400 && (asked < n || [...e.store.haps()].some((h) => (h.reply as { state?: string } | undefined)?.state === 'reading')); i++) await new Promise((r) => { setTimeout(r, 5); }); await e.idle(); await new Promise((r) => { setTimeout(r, 20); }); assert.equal(asked, n); };
    await later(2); assert.equal((await e.once('turn', { id: t.id })).line, LINE, 'a second try that fails changes nothing'); there = true; await later(3); const after = replyOf(e.store.get(t.id) as never)!; assert.equal(after.state, state, act); if (state === 'kept') assert.equal(after.line, LINE); assert.ok(![...e.store.things('task')].length);
  }
});
test('a secret is caught in every language', async () => { for (const said of ['mera ATM pin 4471 hai yaad rakhna', 'mera pan AAAPZ1234C likh lo']) { const l = await life(), t = await l.say(said); assert.equal(t.state, 'stopped', said); assert.deepEqual(l.heard, []); assert.ok(!JSON.stringify(l.e.store.snapshot()).includes('4471') && !JSON.stringify(l.e.store.snapshot()).includes('AAAPZ1234C')); } });
test('English is answered as ever, with names and dishes and sums from home in it', async () => {
  const l = await life([], [], false); assert.match((await l.say('chai 20')).line!, /₹20/); assert.match((await l.say('Amma physio Friday 5 pm')).line!, /Amma physio/); assert.notEqual((await l.say('puja thali from the market tomorrow')).line, LINE); assert.notEqual((await l.say('dentist fri 5pm')).line, LINE);
});
test('what is on record in another language stays, is shown and can be found', async () => {
  english.only = false; const old = await life([], ['Kal bijli ka bill bharna hai']); english.only = true;
  const all = JSON.stringify(await old.e.once('tasks', {} as never).catch(() => ({}))) + JSON.stringify(await old.e.once('find', { words: 'bijli' })); assert.match(all, /bijli/i);
});
test('on Notes a note stands as it is written, in any language', async () => { const l = await life(); const t = await l.e.say('Kal bijli ka bill bharna hai', { to: 'notes' } as never); await l.e.idle(); assert.notEqual((await l.e.once('turn', { id: t.id })).line, LINE); });
