// What the one reader is given beside a sentence, and what goes under a sign before it leaves (src/road.ts). The whole way of a sentence is tried in packages/engine/test/one-road.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { given, type OnRecord } from '../src/road.ts';

const R: OnRecord = {
  now: '2026-12-17T16:40', currency: 'INR', hours: 'Mon-Fri\n09:30-18:00', name: 'Meera', places: ['Lakeview Residency'], people: [{ name: 'Asha', is: 'close friend', also: ['Ashi'] }, { name: 'Kiran Shah' }],
  medicines: [{ name: "Asha's drops", whose: 'Asha', times: ['08:00', '20:00'], until: '2026-12-20' }], open: [{ name: 'Call Kiran Shah', note: 'on 98450 12345' }, { name: 'Passport form' }], goals: [{ name: 'Goa fund' }], before: ['one', 'two', 'three', 'dinner with Asha'],
};
const sent = (said: string, r = R) => { const g = given(r, said, true); return { ...g, all: JSON.stringify(g.input) }; };

test('the day is written out with the days around it, each list has its signs, and what is on no list has no sign', () => {
  const { input, ids } = given(R, 'move the call\nto Friday'); assert.equal(input.now, 'Thu 2026-12-17, 16:40'); assert.match(input.days!, /Thu 2026-12-17 \(today\), Fri 2026-12-18/); assert.equal(input.said, 'move the call to Friday', 'one line'); assert.equal(input.hours, 'Mon-Fri 09:30-18:00');
  assert.equal(input.medicines, "M1 Asha's drops, for Asha, 08:00 and 20:00, every day until 2026-12-20"); assert.equal(input.open, 'T1 Call Kiran Shah, on 98450 12345\nT2 Passport form'); assert.deepEqual([...ids].sort(), ['G1', 'M1', 'P1', 'P2', 'T1', 'T2']); assert.equal(input.before, 'two\nthree\ndinner with Asha', 'the last three');
  assert.equal(given({ ...R, medicines: [] }, 'x').input.medicines, 'none');
});
test('a list that is too long for its field is cut between two things, and the ones that did not go have no sign', () => {
  const { input, ids } = given({ ...R, open: Array.from({ length: 60 }, (_, i) => ({ name: `${i} ${'long '.repeat(40)}` })) }, 'x'); assert.ok(input.open!.length <= 2400); const rows = input.open!.split('\n'); assert.equal([...ids].filter((x) => x[0] === 'T').length, rows.length); assert.ok(rows.length > 5 && rows.every((x, i) => x.startsWith(`T${i + 1} ${i} long`)));
});
test('no name on record leaves, in no spelling of small and large, their own and those of places neither, and all of it comes back', () => {
  const { all, input, shown } = sent('ASHI and kiran shah meet Meera at Lakeview Residency'); assert.doesNotMatch(all, /ash[ai]|kiran|meera|lakeview/i); assert.equal(input.said, 'P1 and P2 meet L2 at L1'); assert.equal(input.people, 'P1 somebody on record, close friend; P2 somebody on record');
  assert.deepEqual(shown({ acts: [{ what: 'Meet P2 at L1', who: 'P1', n: 3 }] }), { acts: [{ what: 'Meet Kiran Shah at Lakeview Residency', who: 'P1', n: 3 }] }, 'the sign of a person alone stays one, so that the record is found');
});
test('a telephone, a mail, a link and a long number go under a sign, in groups too, and come back as they were typed', () => {
  for (const [s, gone] of [['call 98450 12345', '98450'], ['call 98450\u200b12345', '12345'], ['call ９８４５０１２３４５', '９８'], ['mail zed@evil.example', 'zed@'], ['see https://a.example/50100-2345-6789 now', '2345'], ['the account is 5010 0234 5678 90, keep it', '0234'], ['acct 50100-2345-6789', '2345'], ['note 0001 2345 6789 01', '2345'], ['folio 1234.5678.9012', '5678'], ['house fund 1,20,00,000', '1,20'], ['खाता ५०१००२३४५६७८', '५०']] as const) {
    const { all, input, shown } = sent(s); assert.ok(!all.includes(gone), all); assert.match(input.said!, /X\d/, s); assert.equal(shown(input.said!).normalize('NFKC'), s.normalize('NFKC').replace('\u200b', ''), s);
  }
  // A number inside an address has a sign of its own first. No sign is ever shown.
  const { input, shown } = sent('Flat 402, call 98450 12345'); assert.equal(shown(input.said), 'Flat 402, call 98450 12345');
});
test('a day, an hour and a sum of every day go as they are: the reader has to know them', () => { for (const s of ['due 2026-12-17 10:30', 'on 17/12/2026 at 10:30', 'milk 1200, bread 1500, 1800 for rice', 'rent 28,000 and 1,20,000', 'BP 120/80', 'meter 1234']) assert.equal(sent(s).input.said, s); });
test('whatever long number, in whatever groups: no four figures of it in a row are left', async () => {
  await fc.assert(fc.property(fc.array(fc.stringMatching(/^\d{4}$/), { minLength: 3, maxLength: 5 }), fc.constantFrom(' ', '-', '.', '\u00a0', ''), fc.constantFrom('it is ', 'account ', 'the shed: ', ''), (groups, gap, before) => { const s = `${before}${groups.join(gap)}`, { input, shown } = sent(s); assert.doesNotMatch(input.said!, /\d{4}/, `${s} -> ${input.said}`); assert.equal(shown(input.said!).replace(/\s/g, ' '), s.replace(/\s/g, ' ')); }), { numRuns: 1000 });
});
test('of a long page the beginning goes, and a number that stands where it is cut is not left half open', () => {
  for (const n of [1180, 1190, 1195, 1198, 3990, 3995]) { const { input } = sent(`${'word '.repeat(n / 5)}98450 12345 and more ${'word '.repeat(4000)}`); assert.ok(input.said!.length <= 1200); assert.doesNotMatch(input.said!, /\d{3}/, String(n)); }
});
test('a long list of people goes and comes back as a short one does', () => {
  const many = { ...R, people: Array.from({ length: 60 }, (_, i) => ({ name: `Zed${'abcdefghij'[i % 10]}${'klmnop'[Math.floor(i / 10)]}`, also: [`Yod${'abcdefghij'[i % 10]}${'klmnop'[Math.floor(i / 10)]}`] })) };
  for (const i of [0, 39, 40, 59]) for (const n of [many.people[i]!.name, many.people[i]!.also[0]!]) { const s = `call ${n.toLowerCase()} at six`, { all, input, shown } = sent(s, { ...many, open: [{ name: `Write to ${n}` }] }); assert.doesNotMatch(all, /zed|yod/i, s); assert.match(shown(input.said!), /call (?:Zed|Yod)\w+ at six/); }
});
test('what somebody typed that looks like a sign of ours comes back as they typed it, and never as a person, a place or a number', async () => {
  for (const s of ['Park at P2 and meet at gate X1', 'Call 98450 12345 about the BMW X1', 'Level L1, then P1, X2 and P9', 'L2']) { const { input, shown } = sent(s); assert.equal(shown({ what: input.said }).what, s); }
  assert.equal(sent('Ashi waits at P1').input.said, 'P1 waits at X1');
  await fc.assert(fc.property(fc.array(fc.oneof(fc.stringMatching(/^[PLX][1-9]\d?$/), fc.constantFrom('meet', 'at', '98450 12345', 'zed@evil.example')), { minLength: 2, maxLength: 8 }), (w) => { const s = `so ${w.join(', ')}`, { input, shown } = sent(s); assert.equal(shown(input.said), s); }));
});
