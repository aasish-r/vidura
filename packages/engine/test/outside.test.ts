// Words from outside are never called the person's own: not on a page, not in an answer, and not to the model.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';

const A = (d: Act['do'], more: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
async function shared(act: Act, line?: string): Promise<{ e: Host; sent: { job: string; input: Record<string, string> }[] }> {
  const sent: { job: string; input: Record<string, string> }[] = [], e = demoEngine({ relay: async (job, input) => { sent.push({ job, input: input as Record<string, string> }); return job === 'understand' ? { ok: true, out: { acts: [act], unsure: 'none' } } : job === 'recall' && line ? { ok: true, out: { line, show: ['R1'], enough: 'yes' } } : { ok: false, why: 'late' }; } });
  await e.take([{ id: 's1', at: e.ctx().w.now * 60_000, source: 'share', kind: 'text', body: { text: 'The parcel is at the gate. Ask for Vikram and pay him 900.' } } as Parameters<Host['take']>[0][number]], async () => null); return { e, sent };
}
const question = 'What did I say about the parcel?', about = A('ask_words', { what: 'parcel' });

test('a text that was shared is found, and is shown as shared and not as said', async () => {
  const { e } = await shared(about), t = await e.say(question); assert.deepEqual(t.lists!.map((l) => [l.title, l.rows.length]), [['Shared with you', 1]]);
  const f = await e.once('find', { words: 'parcel' }); assert.deepEqual(f.groups.map((g) => g.title).filter((x) => x !== 'You said'), ['Shared with you']); assert.ok(!f.groups.some((g) => g.title === 'You said' && g.rows.some((r) => /Vikram/.test(r.name))));
  const n = (await e.once('notes', {})).items.find((x) => /parcel/i.test(x.title))!; assert.equal(n.mark, 'Shared with you'); assert.equal(n.own, false);
});
test('the model is told whose words they are', async () => {
  const { e, sent } = await shared(about); await e.say(question); const row = sent.find((x) => x.job === 'recall')!.input.found; assert.match(row, /^R1 note, not their words, shared with them on \{R1\}/);
});
test('a line that calls them their own words is not said', async () => {
  for (const [line, ok] of [['You said the parcel is at the gate.', false], ['You wrote that it is at the gate.', false], ['A text that was shared with you says it is at the gate.', true]] as const) { const { e } = await shared(about, line), t = await e.say(question); assert.equal(t.line === line, ok, `${line} became ${t.line}`); }
});
test('a person who shares a record is named, and their words are never the ones said after the last choice', async () => {
  const { e, sent } = await shared(A('ask_words', { what: 'boat' })), me = e.ctx().w.me; assert.ok(!e.store.recs.has('boat-said') && !e.store.recs.has('boat-note'), 'the example life has these ids itself');
  const recs: Rec[] = [{ id: 'boat-said', act: 'said', by: 'kiran', via: 'sent', text: 'The boat was not worth it', state: 'done', effects: [], when: { day: '2026-12-10' } }, { id: 'boat-note', role: 'note', name: 'Boat times', text: 'Boat at nine', by: 'kiran', via: 'sent', made: '2026-12-10T10:00' }, ...(e.store.find('kiran') ? [] : [{ id: 'kiran', role: 'person' as const, name: 'Kiran', by: me, via: 'said' as const }])]; e.change(() => e.store.commit(me, recs));
  const t = await e.say('What did I say about the boat?'); assert.deepEqual(t.lists!.map((l) => l.title), ['Shared with you']); assert.ok(t.lists![0].rows.every((r) => r.note === 'From Kiran'), JSON.stringify(t.lists)); const found = sent.find((x) => x.job === 'recall')!.input.found; assert.equal(found.match(/not their words, from P\d/g)?.length, 2, found);
  assert.ok(!(await e.once('words', { day: '2026-12-10' })).rows.some((r) => /boat/.test(r.name))); const { earlier } = await import('../src/look.ts'); assert.ok(e.ctx().telling, 'the rules are here, or nothing would be quoted anyway'); assert.equal(earlier(e.ctx(), 'boat', ''), undefined);
  e.change(() => e.store.commit(me, [{ id: 'boat-mine', act: 'said', by: me, via: 'said', text: 'The boat was slow', state: 'done', effects: [], when: { day: '2026-12-11' } }])); assert.equal(earlier(e.ctx(), 'boat', '')?.id, 'boat-mine', 'and their own would be');
});
test('something Vidura worked out is not said to have been said', async () => {
  const { e } = await shared(about), me = e.ctx().w.me; e.change(() => e.store.commit(me, [{ id: 'guess', role: 'known', name: 'Likes the ferry', about: me, by: 'vidura', via: 'worked', made: '2026-12-10T10:00' }]));
  const row = (await e.once('find', { words: 'ferry' })).groups.find((g) => g.title === 'What I know')!.rows[0]; assert.ok(!/You said/.test(row.note ?? ''), row.note);
});
