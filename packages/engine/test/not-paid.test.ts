// "Who has not paid me?" names whoever owes them, with a model and without one, and never whom they owe (#182).
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { createEngine } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
test('who has not paid is whoever still owes, in the language of the question, and nobody else', async () => {
  let acts: Act[] = [], up = true, asked = 0; const e = createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 23, 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => { if (job === 'understand') asked++; return up && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); const say = async (s: string, ...a: Act[]) => { acts = a; const t = await e.say(s); await e.idle(); return e.once('turn', { id: t.id }); };
  await say('Kiran owes me 500', A('lend', { who: 'Kiran', amount: '500' })); await say('Arjun owes me 300', A('lend', { who: 'Arjun', amount: '300' })); await say('I owe Divya 200', A('borrow', { who: 'Divya', amount: '200' })); await say('Arjun paid me back 300', A('receive', { who: 'Arjun', amount: '300' }));
  const before = asked; for (const on of [true, false]) { up = on; for (const s of ['Who has not paid me?', 'Who owes me money?', 'Quem não me pagou?', '¿Quién no me ha pagado?']) { const t = await say(s), all = JSON.stringify([t.line, t.lists]); assert.match(all, /Kiran/, s); assert.match(all, /500/, s); assert.doesNotMatch(all, /Arjun|Divya/, s); } }
  assert.equal(asked, before, 'the device knows, and nobody else is asked'); e.stop();
});
test('an answer in Portuguese has no English word around it, and one in English is as it was', async () => {
  let acts: Act[] = []; const e = createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 23, 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job) => (job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) });
  await e.run({ do: 'connect', source: 'model', on: true }); const say = async (s: string, ...a: Act[]) => { acts = a; const t = await e.say(s); await e.idle(); return e.once('turn', { id: t.id }); }, around = (t: Awaited<ReturnType<typeof say>>) => [...t.became.map((r) => r.note), ...(t.lists ?? []).map((l) => l.title), t.foot].filter(Boolean).join(' | ');
  const kept = await say('Lembre que o encanador vem do bairro novo', A('remember', { what: 'o encanador vem do bairro novo' })); assert.match(JSON.stringify(kept.became), /Vou me lembrar/); assert.equal(kept.first?.title, 'Agora no seu Vidura'); assert.doesNotMatch(JSON.stringify([kept.became, kept.first]), /remember|Now in|setup/); assert.match(around(await say('Lembre que a chave é do vizinho', A('remember', { what: 'a chave é do vizinho' }))), /algo que eu sei/);
  const found = around(await say('O que eu disse sobre o encanador?', A('ask_words', { what: 'encanador' }))); assert.match(found, /Procurado neste/); assert.doesNotMatch(found, /You said|What I know|Searched|Notes/);
  assert.match(around(await say('What did I say about the encanador?', A('ask_words', { what: 'encanador' }))), /Searched on this/); e.stop();
});
