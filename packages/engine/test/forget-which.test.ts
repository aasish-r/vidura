// Which fact is forgotten. What is forgotten does not come back, so two buttons never look the same (issue 136, row 40).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Thing } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';

const NAME = 'Getting divorced';
/** Facts in the same words: about whom, and when each was told. */
function life(of: [id: string, who: string, made: string][], who = '') {
  const act: Act = { do: 'forget', what: 'getting divorced', gloss: '', who, amount: '', day: '', time: '', until: '', repeat: '' };
  const e = demoEngine({ relay: async (job) => (job === 'understand' ? { ok: true, out: { acts: [act], unsure: 'none' } } : { ok: false, why: 'late' }) });
  const people = [...new Set(of.map(([, w]) => w))].map((w) => ({ id: `p-${w}`, role: 'person', name: w, by: 'meera', via: 'said' }));
  e.change(() => { e.store.commit('meera', [...people, ...of.map(([id, w, made]) => ({ id, role: 'known', name: NAME, about: `p-${w}`, by: 'meera', via: 'said', made }))] as unknown as Thing[]); });
  return e;
}
const TWO: [string, string, string][] = [['f-kabir', 'Kabir', '2026-12-10T10:00'], ['f-tara', 'Tara', '2026-12-10T10:00']];
const labels = (t: { question?: { options: { label: string }[] } }) => t.question!.options.map((o) => o.label);

test('two facts in the same words: the buttons say whom each is about, and the tapped one goes', async () => {
  const e = life(TWO), t = await e.say('Forget the thing about getting divorced'); assert.equal(t.state, 'asking');
  const ls = labels(t); assert.equal(new Set(ls).size, ls.length, ls.join(' | ')); const i = ls.findIndex((l) => /Tara/.test(l)); assert.ok(i >= 0 && ls.some((l) => /Kabir/.test(l)), ls.join(' | '));
  await e.run({ do: 'choose', turn: t.id, key: t.question!.options[i].key });
  assert.equal(e.store.find('f-tara'), undefined); assert.equal(e.store.find('f-kabir')?.name, NAME); e.stop();
});
test('the name that was said decides, and the question before it says whose it is', async () => {
  for (const [who, goes, stays] of [['Tara', 'f-tara', 'f-kabir'], ['Kabir', 'f-kabir', 'f-tara']]) {
    const e = life(TWO, who), t = await e.say(`Forget that ${who} is getting divorced`); assert.equal(t.state, 'asking'); assert.match(t.question!.text, new RegExp(who)); assert.deepEqual(t.question!.options.map((o) => o.key), ['forget', 'keep']);
    assert.ok(e.store.find(goes), 'nothing goes before the tap'); await e.run({ do: 'choose', turn: t.id, key: 'forget' });
    assert.equal(e.store.find(goes), undefined); assert.ok(e.store.find(stays)); e.stop();
  }
});
test('two about one person in the same words are told apart by their day', async () => {
  const e = life([['f-1', 'Tara', '2026-12-10T10:00'], ['f-2', 'Tara', '2026-12-14T10:00']], 'Tara'), t = await e.say('Forget that Tara is getting divorced'), ls = labels(t);
  assert.equal(ls.length, 2); assert.equal(new Set(ls).size, 2, ls.join(' | ')); e.stop();
});
