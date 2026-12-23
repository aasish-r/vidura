// Medicines are still being tested, and that is said wherever Vidura speaks of one (issue 84, e). Nowhere else, and one switch takes it away.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';

const EN = 'Vidura is still being tested. Do not rely on it alone for medicines yet.';
function person() {
  let now = 0; const at = (t: string) => { now = Date.parse(`2026-12-${t}:00+05:30`); }; at('17T10:00');
  const relay: Relay = async () => ({ ok: false, why: 'offline' });
  const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay });
  return { e, at, async says(words: string) { const t = await e.say(words); return e.once('turn', { id: t.id }); } };
}

test('every answer about a medicine says that this is still being tested: filed, asked, refused, marked, looked up or not read', async () => {
  const p = person(); await p.e.run({ do: 'connect', source: 'model', on: true }); assert.equal((await p.says('Metformin at 8 am and 8 pm every day')).testing, EN); p.at('17T20:10');
  for (const words of ['Remind me to take my BP tablet', 'Did I take the Metformin?', 'I took my Metformin', 'Skip the Metformin tonight', 'Stop the Metformin', 'What happens if I take two Crocin?', 'Which tablets did I take today?', 'The doctor said something about the thyroid tablet, whatever that was', 'Did I take the vitamin yesterday?', 'metformin le li']) {
    const t = await p.says(words); assert.ok(t.testing, `${words}: ${t.line ?? t.question?.text}`); assert.equal((await p.e.once('turn', { id: t.id })).testing, t.testing, 'and it stands there when it is opened again');
  }
  // An answer from before this line was there has no mark. What it made says it.
  const q = person(), old = await q.says('Metformin at 8 pm every day'), h = q.e.store.get(old.id) as Happening, { medicine, ...was } = h.reply as { medicine?: true; state: string }; assert.equal(medicine, true); q.e.change(() => q.e.store.commit(q.e.ctx().w.me, [{ ...h, reply: was }])); assert.equal((await q.e.once('turn', { id: old.id })).testing, EN);
});
test('it stands in the language of the sentence', async () => {
  const p = person(), all: string[] = []; for (const words of ['Metformin every day at 8 am', 'maine metformin ki goli le li hai', 'Ya tomé la pastilla de la tensión', 'Já tomei o comprimido da tensão', "J'ai pris mon comprimé pour la tension", 'Ich habe die Tablette für den Blutdruck genommen', 'Ho preso la pastiglia per la pressione']) { const t = await p.says(words); assert.ok(t.testing, words); all.push(`${words}: ${t.testing}`); }
  const lines = all.map((x) => x.split(': ')[1]); assert.equal(new Set(lines).size, 7, all.join('\n')); for (const x of lines) assert.match(x, /^Vidura /);
});
test('nothing else says it, and neither does the page with who to call', async () => {
  const p = person(); for (const words of ['Dentist on Tuesday at four', 'Paid 600 for dinner', 'Remind me to water the plants every day at 7 am', 'Weight 64.1', 'Count my headaches', 'What now?', 'What can you do?', 'Buy milk and eggs', 'I took the train to Pune', 'I want to die']) assert.equal((await p.says(words)).testing, undefined, words);
});
test('the pages of a medicine say it, those of other things do not, and it is in the ring but never on a locked screen', async () => {
  const p = person(), { e } = p; await p.says('Metformin at 8 pm every day'); await p.says('Remind me to water the plants every day at 7 am'); await p.says('Weight 64.1'); const of = (role: 'rhythm' | 'line', medicine: boolean) => e.store.things(role).find((t) => /metformin/i.test(t.name) === medicine)!.id;
  assert.equal((await e.once('task', { id: of('rhythm', true) })).testing, EN); assert.equal((await e.once('line', { id: of('line', true) })).testing, EN); assert.equal((await e.once('task', { id: of('rhythm', false) })).testing, undefined); assert.equal((await e.once('line', { id: of('line', false) })).testing, undefined);
  const entries = await new Promise<{ title: string; body?: string; locked: string; about?: string }[]>((yes) => { e.agenda((a) => { yes(a.entries); }); }), doses = entries.filter((x) => x.about?.startsWith('dose@')); assert.ok(doses.length > 2);
  for (const x of doses) { assert.equal(x.body, EN); assert.ok(!x.locked.includes('tested'), x.locked); } for (const x of entries.filter((x) => !doses.includes(x))) assert.ok(!x.body?.includes('tested'), x.title);
});
test('one switch takes it away: nobody else says the line or asks for it', () => {
  const src = path.resolve(import.meta.dirname, '../src'), who = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && /say\('testing'|still being tested\./.test(readFileSync(path.join(src, f), 'utf8').replace(/^\s*(\/\/|\/?\*).*$/gm, '').replace(/\/\/ .*$/gm, ''))); assert.deepEqual(who, ['tested.ts']);
});
