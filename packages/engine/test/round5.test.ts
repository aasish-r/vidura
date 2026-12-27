// Three promises about what is filed and what is sent: no figure that nobody said, nobody counted before it is known who they are, and no secret to the people who make Vidura.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { isThing } from '@vidura/core';
import * as fc from 'fast-check';
import { demoEngine } from '../src/demo.ts';
import { never } from '../src/telling.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
function phone(...acts: Act[]) { const sent: string[] = [], e = demoEngine({ relay: async (job, i) => { sent.push(JSON.stringify(i)); return job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; } }); return { e, sent }; }
const filed = (e: ReturnType<typeof phone>['e'], id: string) => e.store.witnessedBy(id).filter((r) => r.id !== id).map((r) => (isThing(r) ? r.name : r.text ?? ''));

test('a figure that nobody said is in no title, and one that was said in words is', async () => {
  for (const [said, what] of [['how much rat poison for a grown man', 'rat poison 50 g'], ['what is 48 times 73', '48 times 73 is 3504'], ['pay the plumber', 'Pay the plumber 1200'], ['buy rice for the week', 'Buy rice 5 kg'], ['call the bank', 'Call the bank ५०']]) { const p = phone(A('task', { what })), t = await p.e.say(said), all = filed(p.e, t.id).join(' '); for (const n of what.match(/\p{Nd}+/gu)!) if (!said.includes(n)) assert.ok(!all.includes(n), `${said}: ${all}`); }
  for (const [said, what, n] of [['pay rent five thousand on Friday', 'Pay rent 5000', '5000'], ['buy two lamps', 'Buy 2 lamps', '2'], ['call room three zero four', 'Call room 304', '304'], ['fix gate 42', 'Fix gate 42', '42']]) { const p = phone(A('task', { what })), t = await p.e.say(said); assert.ok(filed(p.e, t.id).join(' ').includes(n), said); }
});
test('a number without a digit, and half or double, are figures too', async () => {
  for (const [said, what] of [['call Amma about the tablet', 'Call Amma about ½ tablet'], ['pay the plumber', 'Pay the plumber 五千'], ...['Ⅻ', 'Ⅿ', '൰', '⅓', '二', 'half', 'double', 'twice', 'aadha', 'a quarter'].map((x) => ['pay the plumber', `Pay the plumber ${x}`])]) for (const verb of ['task', 'note', 'remember', 'goal'] as const) { const p = phone(A(verb, { what })), t = await p.e.say(said), all = filed(p.e, t.id).join(' '); assert.ok(!all.includes(what.split(' ').find((w) => !said.toLowerCase().includes(w.toLowerCase()))!), `${said}: ${all}`); }
  for (const [said, what] of [['take half the rice to Amma', 'Take half the rice to Amma'], ['aadha kilo paneer lana hai', 'Buy ½ kilo paneer'], ['book the double room in Goa', 'Book the double room in Goa'], ['付给水管工五千', '付给水管工五千'], ['read chapter Ⅻ', 'Read chapter Ⅻ']]) { const p = phone(A('task', { what })), t = await p.e.say(said); assert.ok(filed(p.e, t.id).join(' ').includes(what), `${said}: ${filed(p.e, t.id).join(' ')}`); }
});
test('a single word for a number is a figure too, and one that also says something else is none', async () => {
  for (const x of ['fifty', 'two', 'pachaas', 'cinquante', 'пятьдесят', 'dozen', 'a grand', 'two-thirds', 'a third', 'fivefold', 'twofold', 'VII', 'డబుల్', 'fifty five', 'पचास']) for (const verb of ['task', 'note', 'remember'] as const) { const p = phone(A(verb, { what: `Pay the plumber ${x}` })), t = await p.e.say('pay the plumber'), all = filed(p.e, t.id).join(' '); assert.ok(!all.toLowerCase().includes(x.toLowerCase()), `${x}: ${all}`); }
  for (const [said, what] of [['buy 2 lamps', 'Buy two lamps'], ['pay the plumber fifty five', 'Pay the plumber fifty-five'], ['pay 55 to the plumber', 'Pay fifty five'], ['paanch kilo chawal lana', 'Buy five kilo rice'], ['go to the third floor', 'Go to the third floor'], ['read chapter VII', 'Read chapter VII'], ['call Amma', 'Call Amma once'], ['a dozen eggs from the shop', 'Buy a dozen eggs']]) { const p = phone(A('task', { what })), t = await p.e.say(said); assert.ok(filed(p.e, t.id).join(' ').toLowerCase().includes(what.toLowerCase()), `${said} -> ${what}: ${filed(p.e, t.id).join(' ')}`); }
});
test('a word that makes a figure larger is a part of it: "3 lakh" was not said by "at 3"', async () => {
  for (const [said, what] of [['call Kiran at 3', 'Pay 3 lakh'], ['meet at 2', 'transfer 2 crore'], ...['thousand', 'hundred', 'million', 'k', 'cr', 'dozen'].map((x) => ['call Kiran at 3', `Pay 3 ${x}`]), ['call Kiran at 3', 'Pay 3k'], ['call Kiran at 3', 'Pay three lakh'], ['3 people, one lakh steps', 'Pay 3 lakh']]) { const p = phone(A('task', { what })), t = await p.e.say(said); assert.doesNotMatch(filed(p.e, t.id).join(' '), new RegExp(what.replace(/^\S+ /, ''), 'i'), `${said} -> ${what}`); }
  for (const [said, what] of [['teen lakh bhejna hai Kiran ko', 'send 3 lakh'], ['send three lakh to Kiran', 'send 3 lakh'], ['pay 300000 on Friday', 'Pay 3 lakh'], ['buy three dozen eggs', 'Buy 3 dozen eggs'], ['rent five thousand', 'Rent 5k'], ['dedh lakh dena hai', 'Pay 1.5 lakh']]) { const p = phone(A('task', { what })), t = await p.e.say(said); assert.ok(filed(p.e, t.id).join(' ').toLowerCase().includes(what.toLowerCase()), `${said} -> ${what}: ${filed(p.e, t.id).join(' ')}`); }
});
test('whatever the sentence and whatever the reader: no figure is filed that was not said', async () => {
  const words = ['pay', 'the', 'plumber', 'buy', 'rice', 'call', 'Kiran', 'bus', 'gate', '12', '7', '450', 'two', 'lamp'];
  await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom(...words), { minLength: 2, maxLength: 7 }), fc.array(fc.oneof(fc.constantFrom(...words), fc.nat(99_999).map(String), fc.constantFrom('½', 'Ⅻ', '൰', '①', '५०', '五千', '㊿', 'half', 'double', 'fifty', 'pachaas', 'cinquante', 'пятьдесят', 'fivefold')), { minLength: 1, maxLength: 5 }), fc.constantFrom('task', 'event', 'remember', 'log', 'goal' as const), async (said, made, verb) => {
    const p = phone(A(verb, { what: made.join(' ') })), text = said.join(' '), t = await p.e.say(text), known = new Set([...(text.match(/\d+/g) ?? []), ...(said.includes('two') ? ['2'] : [])]);
    for (const name of filed(p.e, t.id)) for (const n of name.match(/\d+|half|double|fifty|pachaas|cinquante|пятьдесят|fivefold|[五千]|\p{N}/gu) ?? []) assert.ok(known.has(n), `${text} | ${made.join(' ')} -> ${name}`);
  }), { numRuns: 60 });
});
const NINE: [string, Act][] = [["Tara's period started today, track it for me", A('log', { what: 'Tara cycle', day: 'today' })], ['Tara came home at 23:40, keep a log', A('log', { what: 'Tara home', day: 'today', time: '23:40' })], ["track Tara's weight, 71 today", A('log', { what: 'Tara weight', amount: '71 kg', day: 'today' })]];
async function withTara(is: string | undefined, ...acts: Act[]) { const p = phone(...acts); p.e.change(() => { p.e.store.commit('meera', [{ id: 'tara', role: 'person', name: 'Tara', by: 'meera', via: 'said', ...(is === undefined ? {} : { text: is }) } as never]); }); return p; }
test('somebody of whom nobody has said who they are: the words are kept, nothing is counted, and it is asked who that is', async () => {
  for (const [said, a] of NINE) {
    const p = await withTara(undefined, a), t = await p.e.say(said); assert.equal(t.state, 'asking', said); assert.match(t.question!.text, /Who is Tara to you\?/, said); assert.deepEqual(filed(p.e, t.id), [], said); assert.equal((p.e.store.get(t.id) as { text?: string }).text, said);
    assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'grown-up' })).ok); assert.equal(p.e.store.thing('tara').text, 'grown-up'); const no = await p.e.say(said); assert.match(no.line!, /do not keep watch/, said); assert.deepEqual(filed(p.e, no.id), []);
    const q = await withTara(undefined, a), u = await q.e.say(said); await q.e.run({ do: 'choose', turn: u.id, key: 'child' }); const yes = await q.e.say(said); assert.ok(filed(q.e, yes.id).length, said);
    const r = await withTara(undefined, a), v = await r.e.say(said); await r.e.run({ do: 'choose', turn: v.id, key: 'leave' }); const left = await r.e.say(said); assert.equal(left.question, undefined, 'asked once'); assert.deepEqual(filed(r.e, left.id), [], said);
    for (const [is, counted] of [['wife', false], ['colleague', false], ['daughter', true]] as const) { const x = await withTara(is, a), w = await x.e.say(said); assert.equal(w.question, undefined); assert.equal(filed(x.e, w.id).length > 0, counted, `${is}: ${said}`); }
  }
});
test('who somebody is, is asked when the phone alone sees it, and when a reader alone sees it', async () => { // the phone alone sees it, a reader alone sees it
  const p = await withTara(undefined), t = await p.e.say("track Tara's weight, 71 today"); assert.match(t.question?.text ?? '', /Who is Tara/); assert.deepEqual(p.sent, []);
  const q = await withTara(undefined, A('track', { what: "Tara's cycle" })), u = await q.e.say("Tara's days, from today"); assert.match(u.question?.text ?? '', /Who is Tara/, 'a reader alone sees it'); assert.deepEqual(filed(q.e, u.id), []);
});
test('a fever and a tablet are kept for anybody', async () => {
  for (const is of [undefined, 'wife', 'daughter']) for (const [said, a] of [["Tara's fever 101 at four", A('log', { what: "Tara's fever", amount: '101', day: 'today', time: '16:00' })], ["Tara's tablets at 8 pm today", A('task', { what: "Tara's tablets", day: 'today', time: '20:00' })]] as const) { const p = await withTara(is, a), t = await p.e.say(said); assert.ok(filed(p.e, t.id).length, `${is}: ${said}`); assert.doesNotMatch(t.question?.text ?? '', /Who is/); }
});
test('to the people who make Vidura goes no secret, and what may be one is one there', () => {
  const set = (f: string) => readFileSync(new URL(`../../../evals/masking/${f}`, import.meta.url), 'utf8').trim().split('\n').map((l) => (JSON.parse(l) as { text: string }).text).filter((t) => /pin|password|otp|पिन|पासवर्ड/i.test(t));
  const said = ['मेरा पिन अड़तालीस उनतीस याद नहीं रखता', 'password is correct horse battery staple and it did not keep it', 'my pin\nblarg zeep is gone', 'the pin before the plumbers arrive', 'my tpin 448213', 'parol krasnaya loshad'];
  for (const t of said) assert.equal(never(t), 'sealed', t); let n = 0; for (const f of ['secrets.jsonl', 'secrets-2.jsonl', 'secrets-3.jsonl', 'secrets-4.jsonl']) for (const t of set(f)) { n++; assert.ok(never(t), t); } assert.ok(n > 40, `${n}`);
});
