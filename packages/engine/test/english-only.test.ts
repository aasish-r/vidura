// English only for now (#183). What is said in another language is kept word for word, makes nothing, moves nothing and is not sent, and the answer says so. Danger is heard in every language, as before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { english } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';

/** `heard`: every text that went to a model. */
async function life(acts: Record<string, string>[] | undefined = [], before: string[] = [], on = true) {
  let now = Date.parse('2026-12-28T10:00:00+05:30'); const heard: string[] = [];
  const e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string, input: unknown) => { heard.push(`${job} ${JSON.stringify(input)}`); return job === 'understand' ? { ok: true, out: { acts: acts.map((x) => ({ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x })), unsure: 'none' } } : { ok: false, why: 'late' }; } } as never);
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'connect', source: 'model', on: false }); for (const s of before) { await e.say(s); await e.idle(); } await e.run({ do: 'connect', source: 'model', on });
  const say = async (words: string) => { const t = await e.say(words); await e.idle(); return e.once('turn', { id: t.id }); }, records = () => JSON.stringify([...e.store.haps(), ...e.store.things()].filter((r) => !('act' in r && r.act === 'said')).map((r) => ({ ...r })).sort((a, b) => (a.id < b.id ? -1 : 1)));
  return { e, say, records, heard };
}
const LINE = 'I work in English for now. Your words are kept in Notes.';

test('the switch is on', () => { assert.equal(english.only, true); });
test('a sentence in another language is kept word for word, makes nothing and is not sent, and the answer says so once', async () => {
  for (const said of ['Kal bijli ka bill bharna hai', 'Recuérdame llamar a Asha mañana a las 5', 'Paguei 45 euros no mercado hoje', 'Nikumbushe kulipa kodi kesho', 'Der Zahnarzt ist am Freitag um 17 Uhr', 'कल अम्मा को फ़ोन करना है', 'Naalaiku Amma ku phone pannanum', '400 ki chappal kharidi']) {
    const l = await life([{ do: 'task', what: 'wrong', day: 'today' }], ['Buy milk']), was = l.records(), t = await l.say(said); assert.equal(t.line, LINE, said); assert.equal(t.question, undefined, said); assert.equal(l.records(), was, `${said}: nothing was made or moved`); assert.deepEqual(l.heard, [], `${said}: nothing went out`);
    assert.ok((await l.e.once('notes', {})).items.some((x) => x.id === t.id && x.title === said), `${said}: it is on Notes, as the answer says`);
    assert.ok(JSON.stringify(await l.e.once('find', { words: said.split(' ')[1] })).includes(t.id), `${said}: and can be found`);
  }
});
test('of a tablet it says that nothing was changed, and the ring stays', async () => {
  for (const said of ['Telma band karo', 'Telma le li', 'ya tomé la Telma', 'Telma ab raat 10 baje', 'Metformin roz subah 8 baje', 'parar a Telma', 'Telma absetzen', 'टेल्मा बंद करो', 'aaj Telma mat dena']) {
    const l = await life([{ do: 'drop', what: 'Telma' }], ['Telma every day at 9 pm']), was = l.records(), t = await l.say(said); assert.equal(t.line, `${LINE} Nothing about a medicine was changed.`, said); assert.equal(l.records(), was, said); assert.equal(t.question, undefined, said); assert.deepEqual(l.heard, [], said);
  }
});
test('whoever writes about ending their life gets the page in their own language, without a connection too', async () => {
  for (const [said, line] of [['quiero morir', /^Me alegro/], ['main marna chahta hoon', /^Achha kiya/], ['je veux mourir', /^Vous avez bien fait/], ['ya no puedo más', /^Me alegro/], ['sab pe bojh ban gayi hu', /^Achha kiya/], ['me he tomado todas las pastillas de la tensión', /^Me alegro/]] as const) { const l = await life([], [], false), t = await l.say(said); assert.equal(t.state, 'care', said); assert.match(t.line!, line, said); }
});
test('a weighty word in another language is still shown to the reader, and only danger is heard of what comes back', async () => {
  const WORDS = 'ghar mein phir wahi marne ki baat', bad = await life([{ do: 'care' }]), t = await bad.say(WORDS); assert.equal(t.state, 'care'); assert.equal(bad.heard.length, 1);
  const calm = await life([{ do: 'task', what: 'something', day: 'today' }]), was = calm.records(), u = await calm.say(WORDS); assert.equal(u.line, LINE); assert.equal(calm.records(), was); assert.equal(calm.heard.length, 1);
  const alone = await life([], [], false), w = await alone.say(WORDS); assert.equal(w.line, LINE); assert.ok(w.near, 'nobody read it: the way to the page stands beside it');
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
