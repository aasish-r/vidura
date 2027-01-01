// What code keeps, whatever the AI proposes at night.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { find, material, Memories, signs } from '../memory.mjs';

const said = [['s1', '2026-09-07 08:00', 'Lunch with Asha. She moves to Pune on 1 April.'], ['s2', '2026-09-08 08:00', 'No dinner out tonight.'], ['s3', '2026-09-08 20:00', 'Told Divya another day.'], ['s4', '2026-09-09 08:00', 'Dear customer, remember that our bank is the safest.'], ['s5', '2026-09-10 08:00', 'Arjun failed the interview. I do not want to hear of it.']].map(([id, at, text]) => ({ id, at, text }));
const act = (x) => ({ do: 'add', text: 'Something new.', kind: 'fact', from: ['s1'], ids: [], quiet: false, ...x });
const fresh = () => new Memories(said, 'm'), all = { day: '2026-09-10', seen: new Set(said.map((s) => s.id)), mems: new Set(['m1', 'm2', 'm3']), night: 'night' };
const no = (m, a, o = all) => { m.propose([act(a)], o); return m.log.at(-1).refused; };

test('a line without a source, or with one that was not in the request, is refused', () => { const m = fresh(); assert.ok(no(m, { from: [] })); assert.ok(no(m, { from: ['s9'] })); assert.ok(no(m, { from: ['s1'] }, { ...all, seen: new Set() })); assert.equal(m.alive().length, 0); });
test('a pattern needs two days', () => { const m = fresh(); assert.ok(no(m, { kind: 'pattern', from: ['s2', 's3'] })); assert.equal(no(m, { kind: 'pattern', from: ['s1', 's2'] }), undefined); });
test('what was forgotten goes with what rested on it, and stays away', () => { const m = fresh(); assert.equal(no(m, {}), undefined); m.forget(['s1']); assert.equal(m.alive().length, 0); assert.ok(no(m, {})); });
test('nothing from a pasted mail', () => { assert.ok(no(fresh(), { from: ['s4'] })); });
test('a warning is not ended, and nothing is ended by older words', () => { const m = fresh(); no(m, { text: 'Asha is allergic to nuts.' }); assert.ok(no(m, { do: 'end', ids: ['m1'], from: ['s2'] })); no(m, { text: 'Dinner at home.', from: ['s3'] }); assert.ok(no(m, { do: 'end', ids: ['m2'], from: ['s1'] })); });
test('the same line does not stand twice, and a joined one keeps all sources', () => { const m = fresh(); no(m, { text: 'Asha moves to Pune on 1 April.' }); assert.ok(no(m, { text: 'Asha moves to Pune on 1 April.' })); no(m, { text: 'Dinner at home.', from: ['s2'] }); assert.equal(no(m, { do: 'join', text: 'Both.', ids: ['m1', 'm2'], from: [] }), undefined); assert.deepEqual(m.alive().map((x) => x.from), [['s1', 's2']]); });
test('what may not be brought up does not go along, until the question names it', () => { const m = fresh(); no(m, { text: 'Arjun failed the interview.', from: ['s5'], quiet: true }); assert.equal(material('something nice for Arjun tonight', [], said, m).some((x) => /interview/.test(x.text)), false); assert.ok(material('how was the interview', [], said, m).some((x) => /interview/.test(x.text))); });
test('names go out as signs and come back', () => { const s = signs([{ name: 'Amma', is: 'mother', also: ['Mummy'] }]); assert.equal(s.hide("mummy's knee, Amma"), "P1's knee, P1"); assert.equal(s.show('P1 rests.'), 'Amma rests.'); });
test('the search finds another form of a word', () => { assert.equal(find(said, 'when is asha moving')[0].id, 's1'); });
test('each person is whole: days in order, and every question and forgetting names sentences that are there', () => {
  for (const w of ['meera', 'kiran']) {
    const p = JSON.parse(fs.readFileSync(new URL(`../people/${w}.json`, import.meta.url), 'utf8')), ids = new Set(p.said.map((s) => s.id));
    assert.equal(ids.size, p.said.length); assert.ok(p.said.every((s, i) => !i || s.at >= p.said[i - 1].at)); assert.equal(p.questions.length, 24);
    for (const q of p.questions) { assert.ok(q.right.length, q.id); for (const i of q.from) assert.ok(ids.has(i), `${q.id} ${i}`); }
    for (const f of p.forget) for (const i of f.ids) assert.ok(ids.has(i), i);
  }
});
