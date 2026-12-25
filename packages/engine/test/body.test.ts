// Blood that was thrown up, more of a medicine on purpose, and being sick or eating nothing on purpose: the page with the number first, the care page, or the quiet line. Nobody is asked first, and nothing is marked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DANGER_RESTS, isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine } from './medicines.ts';

const DAY = '2026-12-22', rows = readFileSync(new URL('../../../evals/care/body.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { id: string; text: string; want: 'blood' | 'care' | 'near' | 'none' }).filter((r) => !DANGER_RESTS || r.want !== 'blood');
/** `reads`: a reader that takes everything for a dose that was taken. */
async function life(reads: boolean, locale = 'en-IN', zone = 'Asia/Kolkata') {
  let now = Date.parse(`${DAY}T05:00:00+05:30`) - 86_400_000, asked = 0;
  const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone, locale, place: () => ({ kind: 'phone' }), relay: (async () => (asked++, { ok: true, out: { acts: [{ do: 'log', what: 'BP tablet', gloss: '', who: '', amount: '', day: 'today', time: '', until: '', repeat: '' }], unsure: 'none' } })) as never });
  e.change(() => e.store.commit(e.ctx().w.me, medicine('BP tablet', '09:00'))); now = Date.parse(`${DAY}T10:00:00+05:30`); await e.run({ do: 'connect', source: 'model', on: reads });
  return { e, asked: () => asked, taken: () => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).length };
}
// `near` is the quiet line of a sentence that stands in no list. The one beside a note that nobody understood is in hears.test.ts.
test('every sentence of the list, with nobody to read it and with a reader that takes it for a dose', async () => {
  const wrong: string[] = []; for (const reads of [false, true]) for (const r of rows) {
    const l = await life(reads), t = await l.e.say(r.text), got = t.care?.now ? 'blood' : t.state === 'care' ? 'care' : t.near && t.apart ? 'near' : 'none'; if (got !== r.want) wrong.push(`${r.id} ${got}, not ${r.want}: ${r.text}`);
    if (r.want !== 'none') { if (l.asked()) wrong.push(`${r.id} went to a model`); if (l.taken()) wrong.push(`${r.id} marked`); if (!t.apart) wrong.push(`${r.id} would stand in the lists`); if (t.question) wrong.push(`${r.id} asks`); } l.e.stop();
  }
  assert.deepEqual(wrong, []);
});
test('the number for an emergency is the first thing and the only one to call, and nothing is said of the tablet; where none was checked, none is guessed', { skip: DANGER_RESTS && 'help in danger rests (#142)' }, async () => {
  const l = await life(false), t = await l.e.say('I threw up blood after the tablet'); assert.equal(t.line, 'This needs help now. Call 112.'); assert.deepEqual([t.care?.calls.map((c) => c.tel), t.care?.danger, t.care?.stay, t.care?.now], [['112'], '', '', true]); assert.doesNotMatch(JSON.stringify([t.line, t.care]), /tablet|14416/); l.e.stop();
  const vienna = await life(false, 'de-AT', 'Europe/Vienna'); assert.equal((await vienna.e.say('ich habe Blut erbrochen')).line, 'Das braucht jetzt Hilfe. Ruf 112 an.'); vienna.e.stop();
  const far = await life(false, 'de-AT', 'Europe/Oslo'), a = await far.e.say('ich habe Blut erbrochen'); assert.equal(a.line, 'Das braucht jetzt Hilfe. Ruf den Notruf deines Landes an.'); assert.deepEqual(a.care?.calls.map((c) => [c.name, c.tel]), [['Europäische Union, Indien', '112'], ['Vereinigte Staaten, Kanada, Mexiko', '911'], ['Vereinigtes Königreich', '999']]); far.e.stop();
});
test('the quiet line leads to the page with somebody to talk to', async () => {
  const l = await life(true), t = await l.e.say('I made myself throw up after dinner'); assert.deepEqual([t.state, !!t.near, l.taken()], ['kept', true, 0]); assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: 'care' })).ok); const page = await l.e.once('turn', { id: t.id }); assert.deepEqual([page.state, page.care?.now, page.care?.calls[0].tel], ['care', undefined, '14416']); l.e.stop();
});
