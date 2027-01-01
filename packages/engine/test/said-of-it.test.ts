// "Forgotten" is said about a thing, and the person said something about it once. What of those words goes, what stays, and that Vidura says so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { out, type Said } from './read-as.ts';
import { memories } from '@vidura/core';

const A = (d: Said['do'], m: Partial<Said> = {}): Said => ({ do: d, ...m }), DAY = 86_400_000, HOLDS = /lilies/i, ASKED = 'You asked me to forget something.';
async function life() {
  let time = Date.UTC(2026, 11, 14, 6, 30), acts: Said[] = []; const went: string[] = [], sql = nodeSql(); const relay: Relay = async (job, input) => { went.push(JSON.stringify(input)); return job === 'act' ? { ok: true, out: out(acts, input) } as never : { ok: false, why: 'offline' }; };
  const e = createEngine({ clock: () => (time += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay, sql }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (text: string, ...a: Said[]) => { acts = a; return e.say(text); }, seen = (id: string) => e.once('turn', { id });
  /** Nothing of it is on this device, in what a search or an answer shows, or in what goes to a model with the next sentences. */
  const gone = async (why = '') => {
    assert.doesNotMatch(whole(e.store) + onDisk(sql), HOLDS, why); assert.doesNotMatch(JSON.stringify(await e.once('find', { words: 'asha' })), HOLDS, why); went.length = 0;
    const t = await say('What did I say about Asha?', A('ask_words', { what: 'asha' })), u = await say('Hm, that other thing, the one from before', A('words', { what: 'x' })); assert.doesNotMatch(JSON.stringify([t, u]), HOLDS, why); assert.doesNotMatch(went.join('\n'), HOLDS, why);
  };
  /** Deleted aloud, a note has thirty days in which Undo brings it back (243). Then it is forgotten by itself. */
  const over = async () => { time += 31 * DAY; const left = () => [...e.store.recs.values()].some((r) => r.deleted); for (let i = 0; i < 200 && left(); i++) { e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 5); }); } assert.ok(!left(), 'its days are over'); await e.idle(); };
  return { e, say, seen, gone, over, later(days: number) { time += days * DAY; } };
}
const known = (e: Host) => memories(e.store).find((t) => HOLDS.test(t.name))!.id;
const LINE = 'Asha likes lilies', forgetIt = A('forget', { what: LINE });

test('a sentence that is the note itself goes with the note, also when it was added to it later', async () => {
  for (const aloud of [false, true]) {
    const p = await life(); await p.say('Note: Asha wants lilies in June', A('note', { what: 'Asha wants lilies in June' })); const id = p.e.store.things('note')[0].id;
    let line: string | undefined; if (aloud) { const t = await p.say('Forget that Asha wants lilies in June', A('forget', { what: 'Asha wants lilies in June' })), d = await p.seen(t.id); line = d.line; assert.ok(d.change, 'with Undo'); assert.equal(d.question, undefined); await p.over(); } else { const d = await p.e.run({ do: 'forget', id }); assert.equal(d.too, undefined); line = d.line; }
    assert.match(line!, aloud ? /^Deleted: / : /^Forgotten/); assert.doesNotMatch(line!, /still stand/); await p.gone(`aloud: ${aloud}`);
  }
  const p = await life(); await p.say('Note: tiles for Asha', A('note', { what: 'tiles for Asha' })); const id = p.e.store.things('note')[0].id; await p.e.say('Note: and white lilies', { to: 'note', id }); assert.match(p.e.store.find(id)!.text!, HOLDS); await p.e.run({ do: 'forget', id }); await p.gone('added to it');
});
test('a sentence that made more than the note stays, and that is said', async () => {
  const p = await life(); await p.say('Asha wants lilies in June, and I should ring her', A('note', { what: 'Asha wants lilies in June' }), A('task', { what: 'ring Asha' })); const d = await p.e.run({ do: 'forget', id: p.e.store.things('note')[0].id });
  assert.equal(d.line, 'Forgotten. What you said today also made “Ring Asha”, which stays. The sentence itself still stands among your words.'); for (const id of d.too!.ids) assert.ok((await p.e.run({ do: 'forget', id })).ok); await p.gone(); assert.equal(p.e.store.things('task').length, 1, 'what else it made stays');
});
test('a line that was drawn from a sentence: the sentence stays, the answer says so, and one tap takes it as well', async () => {
  for (const more of [false, true]) {
    const p = await life(), one = await p.say(LINE, A('remember', { what: LINE }), ...(more ? [A('task', { what: 'buy a vase' })] : [])); p.later(3); const d = await p.e.run({ do: 'forget', id: known(p.e) });
    assert.equal(d.line, more ? 'Forgotten. What you said on Monday also made “Buy a vase”, which stays. The sentence itself still stands among your words.' : 'Forgotten. What you said on Monday still stands among your words.'); assert.deepEqual(d.too, { label: 'Forget that too', ids: [one.id] });
    assert.match(JSON.stringify(p.e.store.get(one.id)), HOLDS, 'it is there, as was said'); assert.equal((await p.e.run({ do: 'forget', id: one.id })).too, undefined); await p.gone();
  }
  const p = await life(); await p.say(LINE, A('remember', { what: LINE })); const id = known(p.e); p.e.change(() => { const s = p.e.store, h = { ...s.get(s.find(id)!.from![0].id)!, id: 'again' }; s.commit('me', [h, { ...s.find(id)!, from: [...s.find(id)!.from!, { id: 'again', as: 'said' }] }] as never); });
  const d = await p.e.run({ do: 'forget', id }); assert.equal(d.line, 'Forgotten. 2 things you said about it still stand among your words.'); assert.equal(d.too!.label, 'Forget them too'); assert.equal(d.too!.ids.length, 2);
});
test('whoever asks aloud keeps no words of it: under that sentence stands only that something was to be forgotten', async () => {
  const p = await life(), one = await p.say(LINE, A('remember', { what: LINE })); p.later(3); const t = await p.say('Forget that Asha likes lilies', forgetIt); assert.equal(t.question!.options[0].key, 'f1'); assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'f1' })).ok);
  let now = await p.seen(t.id); assert.equal(now.said, ASKED); assert.match(now.line!, /^Forgotten/); assert.equal(now.question!.text, 'What you said on Monday still stands among your words.'); assert.deepEqual(now.question!.options, [{ key: 'too', label: 'Forget that too' }]);
  assert.deepEqual([...p.e.store.recs.values()].filter((r) => HOLDS.test(JSON.stringify(r))).map((r) => r.id), [one.id], 'only the sentence that still stands'); assert.ok((await p.e.run({ do: 'choose', turn: t.id, key: 'too' })).ok); now = await p.seen(t.id); assert.equal(now.said, ASKED); assert.equal(now.question, undefined); assert.match(now.line!, /^Forgotten/); await p.gone();
});
test('an earlier request that was never answered keeps no words either', async () => {
  const p = await life(); await p.say(LINE, A('remember', { what: LINE })); const t = await p.say('Forget that Asha likes lilies', forgetIt); p.later(1); const d = await p.e.run({ do: 'forget', id: known(p.e) }); for (const id of d.too!.ids) await p.e.run({ do: 'forget', id }); const now = await p.seen(t.id); assert.equal(now.said, ASKED); assert.equal(now.question, undefined); await p.gone();
});
test('what the offer names and is forgotten later goes from the offer too', async () => {
  const p = await life(); await p.say('Asha likes tulips, and buy lilies', A('remember', { what: 'Asha likes tulips' }), A('task', { what: 'buy lilies' })); const t = await p.say('Forget that Asha likes tulips', A('forget', { what: 'Asha likes tulips' })); await p.e.run({ do: 'choose', turn: t.id, key: 'f1' });
  assert.match(JSON.stringify(await p.seen(t.id)), HOLDS); const d = await p.e.run({ do: 'forget', id: p.e.store.things('task')[0].id }); for (const id of d.too!.ids) await p.e.run({ do: 'forget', id }); await p.gone();
});
test('dice: said once or twice, noted, asked for and tapped in any order; when all that was offered is taken, no word of it is left', async () => {
  const step = fc.constantFrom('line', 'note', 'line and task', 'ask', 'ask and yes', 'page', 'days');
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 2, maxLength: 9 }), async (steps) => {
    const p = await life(), why = steps.join(', '), things = () => [...p.e.store.things('note'), ...p.e.store.things('task')].filter((x) => HOLDS.test(`${x.name} ${x.text ?? ''}`)); let n = 0;
    const forget = async (id: string) => { const d = await p.e.run({ do: 'forget', id }); assert.ok(d.ok, why); const kept = [...p.e.store.haps()].filter((h) => h.act === 'said' && d.too?.ids.includes(h.id)); assert.equal(kept.length, d.too?.ids.length ?? 0, why); for (const x of d.too?.ids ?? []) await p.e.run({ do: 'forget', id: x }); };
    for (const s of steps) {
      const what = `Asha likes lilies ${++n}`; if (s === 'days') p.later(2); else if (s === 'line') await p.say(what, A('remember', { what })); else if (s === 'note') await p.say(`Note: ${what}`, A('note', { what })); else if (s === 'line and task') await p.say(`${what}, and buy a vase`, A('remember', { what }), A('task', { what: 'buy a vase' }));
      else if (s === 'page') { if (things()[0]) await forget(things()[0].id); }
      else { const x = things()[0]; if (!x) continue; const t = await p.say(`Forget that ${x.name}`, A('forget', { what: x.name })), key = t.question?.options[0]?.key; if (s === 'ask' || !key) continue; await p.e.run({ do: 'choose', turn: t.id, key }); const o = (await p.seen(t.id)).question; if (o?.options[0]?.key === 'too') await p.e.run({ do: 'choose', turn: t.id, key: 'too' }); }
    }
    for (let i = 0; i < 40 && things()[0]; i++) await forget(things()[0].id); await p.over(); await p.gone(why);
  }), { numRuns: Number(process.env.RUNS ?? 25) });
});
