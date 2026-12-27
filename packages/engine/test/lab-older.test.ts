// A lab's report on two devices of one life, one with the version that people have and one with ours. The older one knows no figure with a point in it, so it shows none of them: not a hundred times too much, and not "425 mIU/Ls".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMAT } from '@vidura/core';
import { BIG } from '@vidura/money/fixtures';
import { readFileSync } from 'node:fs';
import { nodeSql } from './node-sql.ts';
import { online, type Version, version } from './version.ts';

const old = await version(online()), ours: Version = { engine: await import('../src/host.ts'), core: await import('@vidura/core'), at: '' }, knows = +/^export const FORMAT = (\d+);/m.exec(readFileSync(`${old.at}/packages/core/src/schema.ts`, 'utf8'))![1] >= FORMAT;
let now = Date.UTC(2026, 11, 23, 5, 12);
const make = (v: Version, sql = nodeSql()) => v.engine.createEngine({ rules: true, clock: () => ++now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, labs: true, papers: { thread: () => 'here' } });
const seen = async (e: ReturnType<typeof make>) => JSON.stringify([await e.once('track', { page: 'body' }), await e.once('find', { words: 'haemoglobin tsh cholesterol' }), await e.once('day', { day: '2026-12-19' }), await e.once('health', {}), await e.say('What was my haemoglobin?')]);

test('an older version shows no figure of a report, keeps all of it, says why, and shows it once it is updated', { skip: knows && 'the version that is online reads them' }, async () => {
  const sql = nodeSql(), a = make(old, sql), b = make(ours); await b.run({ do: 'address', as: 'Meera' }); const d = await b.run({ do: 'file', name: 'report.pdf', type: 'application/pdf', bytes: BIG.pdf }); await b.run({ do: 'paper', paper: d.asks!.paper, key: 'rows', option: 'keep' });
  a.store.join(b.store.snapshot()); a.tick(); const before = await seen(a); assert.doesNotMatch(before, /g\/dL|mg\/dL|11200000|1,12,00,000|µIU/); assert.match(JSON.stringify(await a.once('bell', {})), /newer Vidura/);
  await a.run({ do: 'write', text: 'Said on the older one' }); b.store.join(a.store.snapshot()); b.tick(); assert.equal([...b.store.haps()].filter((h) => h.lab).length, 24, 'nothing is lost by a journey through the older one'); assert.match((await b.once('line', { id: 'lab:hb' })).text, /^11\.2 g\/dL/);
  a.stop(); const c = make(ours, sql); await c.idle(); assert.match((await c.once('line', { id: 'lab:hb' })).text, /^11\.2 g\/dL/); c.stop(); b.stop();
});
