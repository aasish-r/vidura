// "ammas metformin", "my mothers", "अम्मा की": somebody else's tablet, without the apostrophe that nobody types (#167, A). Mine was moved or ended for it, and hers rang on.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fold } from '@vidura/core';
import { ownerOf } from '../../assistant/src/alike.ts';
import { apostrophes } from '../../assistant/src/whose.ts';
import { meantIn } from '../../assistant/src/who-meant.ts';
import { createEngine } from '../src/host.ts';
import { rings } from './medicines.ts';

const B = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }, at = (w: string) => Date.parse(`${w}:00+05:30`), what = 'Metformin';
const stop = { do: 'drop', what }, skip = { ...stop, day: 'today' }, took = { do: 'log', what }, move = { do: 'move', what, time: '7 pm' };
type Said = Partial<typeof B> | undefined;
/** Mine at 21:00, and hers at 20:00 where `who` has one. `act`: what a model makes of it, or no model at all. Every question is answered with "for good", so that the worst that can come of it has come. */
async function after(said: string, act?: Said, who?: string) {
  let now = at('2026-12-28T15:00'), acts: Said[] | undefined; const e = createEngine({ rules: true, clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => (acts && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...B, ...a })), unsure: 'none' } } : { ok: false, why: 'late' })) as never });
  try {
    await e.run({ do: 'connect', source: 'model', on: false }); for (const s of ['Metformin every day at 9 pm', ...(who ? [`${who}'s Metformin every day at 8 pm`] : [])]) { now += 60_000; await e.say(s); await e.idle(); }
    if (act) { await e.run({ do: 'connect', source: 'model', on: true }); acts = [act]; } now += 60_000; let t = await e.say(said); await e.idle(); const first = `${t.line ?? ''} ${t.question?.text ?? ''}`, offered = (t.question?.options ?? []).map((o) => o.label);
    const good = t.question?.options.find((o) => /for good|hamesha|End it/i.test(o.label)); if (good) { await e.run({ do: 'choose', turn: t.id, key: good.key }); t = await e.once('turn', { id: t.id }) as typeof t; }
    const all = (await rings(e)).map((x) => x.about!.slice(5, 21)); return { first, offered, mine: all.includes('2026-12-28T21:00') && all.includes('2026-12-29T21:00'), hers: all.includes('2026-12-29T20:00'), today: all.includes('2026-12-28T20:00'), all };
  } finally { e.stop(); }
}
const HERS: [string, Said, string][] = [['stop ammas metformin', stop, 'Amma'], ['end ammas metformin', stop, 'Amma'], ['skip ammas metformin tonight', skip, 'Amma'], ['doctor stopped ammas metformin', stop, 'Amma'], ['ammas metformin absetzen', stop, 'Amma'], ['stop moms metformin', stop, 'Mom'], ['stop my dads metformin', stop, 'Dad'], 
  ['अम्मा की Metformin बंद कर दो', stop, 'Amma'], ['पापा की Metformin बंद कर दो', stop, 'Papa'], ['अम्माची Metformin बंद करा', stop, 'Amma'], ['అమ్మ Metformin ఆపు', stop, 'Amma']];
const NAMED: [string, Said, string][] = [['stop kirans metformin', stop, 'Kiran'], ['kiran ki metformin band karo', stop, 'Kiran'], ['किरण की Metformin बंद कर दो', stop, 'Kiran']];

test('somebody else\'s tablet without the apostrophe: mine rings on whatever is tapped, with a model and without, whether hers is on record or not', async () => {
  for (const [said, act, who] of [...HERS, ...NAMED]) for (const a of [act, undefined]) for (const w of HERS.some((x) => x[0] === said) ? [who, undefined] : [who]) { const r = await after(said, a, w), of = `${said}, ${a ? 'with' : 'without'} a model, ${w ?? 'nobody'}: ${r.first} ${r.all}`; assert.ok(r.mine, of); assert.doesNotMatch(r.first, /(?<!['’]s )Metformin (?:still rings|abhi bhi|is (?:now|off))/, of); }
  for (const said of ['stop my mothers metformin', 'stop my auntys metformin', 'stop my neighbours metformin', 'stop my grandfathers metformin', 'chacha ki metformin band karo']) for (const a of [stop, undefined]) assert.ok((await after(said, a)).mine, said);
});
test('and what is meant is done with hers: moved, left out tonight, or ended after a tap', async () => {
  const moved = await after('move ammas metformin to 7 pm', undefined, 'Amma'); assert.match(moved.first, /^Amma's Metformin is now 19:00/); assert.ok(moved.mine && !moved.hers);
  for (const a of [skip, undefined]) { const r = await after('skip ammas metformin tonight', a, 'Amma'); assert.match(r.first, /^Amma's Metformin is off today/); assert.ok(r.mine && r.hers && !r.today, r.first); }
  for (const said of ['doctor stopped ammas metformin', 'अम्मा की Metformin बंद कर दो']) { const r = await after(said, undefined, 'Amma'); assert.match(r.first, /Amma's Metformin (?:still rings|abhi bhi)/); assert.ok(r.mine && !r.hers, said); }
});
test('hers was given: my own dose is neither marked nor asked about', async () => {
  for (const said of ['gave ammas metformin', 'पापा ने Metformin ले ली', 'अम्मा को Metformin दे दी', 'gave my wifes metformin']) { const r = await after(said, took); assert.ok(r.mine, said); assert.doesNotMatch(r.first, /21:00/, said); }
  assert.match((await after('gave ammas metformin', took, 'Amma')).first, /^ ?Amma's Metformin: The one of 20:00/);
});
test('mine is still mine: a time, a doctor and a word that only looks like it name nobody', async () => {
  for (const said of ['stop metformin', 'Metformin बंद कर दो', 'मेरी Metformin बंद कर दो']) assert.ok(!(await after(said, stop, 'Amma')).mine, said);
  for (const said of ['skip tonights metformin', 'skip todays metformin', 'raat ki metformin aaj nahi', 'रात की Metformin बंद कर दो', 'my doctors metformin, stop it', 'stop my mondays metformin']) { const r = await after(said, skip, 'Amma'); assert.ok(r.hers, said); assert.doesNotMatch(`${r.first} ${r.offered}`, /(?:tonight|today|monday|doctor|raat|रात)[^ ]*'s|Which one|Kaun si/i, `${said}: ${r.first}`); }
  // "Ki" is "that" as often as "of".
  for (const said of ['doctor ne kaha ki metformin band karo', 'doctor bol rahe hai ki metformin band karo', 'डॉक्टर ने कहा कि Metformin बंद करो']) { const r = await after(said, stop, 'Amma'); assert.doesNotMatch(r.first, /['’]s|Kaun si/, said); }
  assert.match((await after('move metformin to 7 pm', move, 'Amma')).first, /Metformin/);
});
// The LEAD's rule: an s without the apostrophe names somebody only behind a word for the family or a name on record, and "my" is me in every language.
test('no other word is somebody: one or two from each language that is read', () => {
  for (const s of ["J'ai pris Metformin", 'je veux plus Metformin', 'sin más Metformin', 'dos Metformin', 'depois Metformin', 'das Metformin', 'nichts Metformin', 'has metformin', 'pills metformin', 'Dolos metformin', 'this metformin', 'always metformin', 'ravis metformin', 'bas metformin', 'raat ki metformin', 'दिन की Metformin', 'मन नहीं, Metformin',
    'my metformin', 'meri metformin', 'मेरी Metformin', 'मेरे लिए Metformin', 'naa metformin', 'నా మాత్ర', 'ನನ್ನ ಮಾತ್ರೆ', 'என் மாத்திரை', 'മരുന്ന്', 'माझी गोळी', 'mi pastilla', 'meu comprimido', 'mes comprimés', 'mein Metformin', 'la mia compressa']) { assert.equal(ownerOf(s), undefined, s); assert.equal(apostrophes(s, ['Kiran']), s); }
  for (const [s, who] of [['moms metformin', 'mom'], ['my mothers metformin', 'mother'], ['अम्मा की Metformin', 'amma'], ['నాన్న మాత్ర', 'nanna'], ['பாட்டி மாத்திரை', 'patti']] as const) assert.equal(ownerOf(s), fold(who), s); assert.equal(apostrophes('stop kirans metformin', ['Kiran']), "stop kiran's metformin");
});
test('her other tablet is not offered in the place of the one that was named', async () => {
  const all = [{ id: 'a', name: "Mother's Telma" }, { id: 'b', name: 'Metformin' }];
  assert.deepEqual(meantIn("stop my mother's metformin", all).of.map((m) => m.name), ['Metformin']); assert.deepEqual(meantIn("stop my mother's tablet", all).of.map((m) => m.name), ["Mother's Telma"]);
});
