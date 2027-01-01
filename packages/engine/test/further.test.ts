// Week, Track, a line's own page and You are a file that comes when one of them is opened (answers/index.ts). Nothing else may need it, and whoever opens one gets it drawn, or is told.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { comes, everyView } from '../src/answers/index.ts';
import { demoEngine } from '../src/demo.ts';
import type { Host } from '../src/host.ts';
import { asked, fresh, gone } from './fresh.ts';
import { hands } from './hands.ts';

const TODAY = '2026-12-17', settled = () => new Promise<void>((r) => { setTimeout(r, 30); });
/** An app in which nothing was opened yet, and how often a file was asked for since. */
async function app() {
  gone.clear(); const of = fresh(), { demoEngine } = await of<typeof import('../src/demo.ts')>('demo.ts'), { mustCome } = await of<typeof import('../src/answers/index.ts')>('answers/index.ts'), { labsLack } = await of<typeof import('../src/answers/lab-here.ts')>('answers/lab-here.ts'); asked.length = 0;
  /** Whatever is said is lunch for 400. */
  const lunch = () => { const h = hands(); h.hear({ do: 'spend', what: 'Lunch', sum: '400' }); return demoEngine({ relay: h.relay }); };
  return { demoEngine, mustCome, labsLack, lunch, tries: (file: string) => asked.filter((x) => x === file).length };
}
test('the day, a sentence, a thing to do, and the bell need nothing of it, and what is watched is drawn at once', async () => {
  const { demoEngine, mustCome } = await app(), e = demoEngine(), days: unknown[] = []; e.watch('day', { day: TODAY }, (d) => days.push(d)); assert.ok((await e.say('Lunch 400')).id); await settled(); assert.ok(days.length > 0);
  for (const v of ['day', 'turn', 'tasks', 'task', 'bell', 'offer', 'reads'] as const) assert.equal(mustCome(v), false, v); /* A note comes with the rest since January 2027: its page is that of a memory too, and nothing of the first minutes opens one. */ for (const v of ['week', 'track', 'line', 'note', 'person', 'devices'] as const) assert.equal(mustCome(v), true, v); e.stop();
});
test('a page of it is drawn when the file is there, like any other, and goes on being drawn; whoever has left it gets nothing', async () => {
  const { lunch } = await app(), e = lunch(), here: unknown[] = [], left: unknown[] = []; const stop = e.watch('track', { page: 'money' }, (t) => here.push(t)), leave = e.watch('week', { day: TODAY }, (w) => left.push(w)); leave(); assert.deepEqual(here, [], 'never during the call');
  for (let i = 0; i < 40 && !here.length; i++) await settled(); assert.equal(here.length, 1); assert.deepEqual(left, []); await e.say('Lunch 400'); await settled(); assert.equal(here.length, 2, 'a change is drawn'); stop(); await e.say('Chai 20'); await settled(); assert.equal(here.length, 2); e.stop();
});
test('when it does not come, whoever asked is told, nothing else stops, and the next page tries again', async () => {
  const { lunch } = await app(), e = lunch(); gone.add('further'); const drawn: unknown[] = []; let told = 0; e.watch('track', { page: 'money' }, (t) => drawn.push(t), () => { told++; }); await settled(); assert.deepEqual([drawn.length, told], [0, 1]); await assert.rejects(e.once('week', { day: TODAY }), /Failed to fetch/);
  assert.equal((await e.say('Lunch 400')).state, 'done'); gone.clear(); e.watch('track', { page: 'money' }, (t) => drawn.push(t)); for (let i = 0; i < 40 && !drawn.length; i++) await settled(); assert.equal(drawn.length, 1); e.stop();
});
test('a page opened without a connection is drawn by itself when there is one, is told of once, and is not asked for again by somebody who left it', async () => {
  const { demoEngine, tries } = await app(), e = demoEngine(), drawn: unknown[] = []; let told = 0; gone.add('further'); e.watch('notes', {}, (d) => drawn.push(d), () => { told++; }); const leave = e.watch('week', { day: TODAY }, () => { assert.fail('it was left'); }); await settled(); leave(); assert.deepEqual([drawn.length, told], [0, 1]);
  const until = async (is: () => boolean) => { for (let i = 0; i < 300 && !is(); i++) await settled(); assert.ok(is()); }, n = tries('further'); await until(() => tries('further') > n); await settled(); assert.deepEqual([drawn.length, told], [0, 1], 'still none, and said once');
  gone.clear(); await until(() => drawn.length > 0); assert.equal(told, 1); e.stop();
});
test('it comes in the quiet after the first day, before anybody opens a page, and again on waking when it did not: a lost connection takes no page away', async () => {
  const { demoEngine, mustCome, tries } = await app(), n = () => tries('further'); gone.add('further');
  const e = demoEngine() as unknown as Host; assert.equal(n(), 0, 'not before the first day stands'); await e.ready(settled); await settled(); assert.equal(n(), 1); assert.equal(mustCome('devices'), true);
  gone.clear(); await e.wake(); for (let i = 0; i < 40 && mustCome('devices'); i++) await settled(); assert.equal(n(), 2); assert.equal(mustCome('devices'), false);
  gone.add('further'); let told = 0; const drawn: unknown[] = []; e.watch('devices', {}, (d) => drawn.push(d), () => { told++; }); await settled(); assert.deepEqual([drawn.length, told, n()], [1, 0, 2]); await e.wake(); await settled(); assert.equal(n(), 2, 'once here it is not fetched again'); e.stop();
});
test('it comes while a sentence is still being read, so what was noted in the first second can be seen without a connection', async () => {
  const { demoEngine, mustCome } = await app(); let answer = () => {}; const slow = new Promise<void>((yes) => { answer = yes; }), e = demoEngine({ relay: (async () => { await slow; return { ok: false, why: 'late' }; }) as never }) as unknown as Host;
  const said = e.say('Lunch 400'), begun = e.ready(settled); for (let i = 0; i < 40 && mustCome('notes'); i++) await settled(); assert.equal(mustCome('notes'), false); let over = false; void said.then(() => { over = true; }); await settled(); assert.equal(over, false, 'the sentence is still being read'); answer(); await said; await begun; e.stop();
});
test('asked for once it is fetched too, and it says the same as with the file at hand', async () => {
  const at = demoEngine(), track = await at.once('track', { page: 'body' }), week = await at.once('week', { day: TODAY }); at.stop();
  const e = (await app()).demoEngine(); assert.deepEqual(await e.once('track', { page: 'body' }), track); assert.deepEqual(await e.once('week', { day: TODAY }), week); e.stop();
});
test('the file is no part of an opening: only the call that fetches it names it', () => {
  const src = new URL('../src/', import.meta.url).pathname, seen = new Set<string>(), look = (f: string): void => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/^(?:import|export)(?! type)[^'"]*from '(\.[^']+)'/gm)) look(new URL(m[1], `file://${f}`).pathname); };
  for (const first of ['worker.ts', 'reading.ts', 'host.ts']) look(src + first); for (const f of ['further', 'answers/track', 'answers/line', 'answers/week', 'answers/you']) assert.ok(!seen.has(`${src}${f}.ts`), f); assert.ok(seen.has(`${src}answers/known.ts`));
  assert.ok(!seen.has(`${src}look-up.ts`), 'nor is what looks things up'); assert.ok(seen.has(`${src}look.ts`));
  assert.ok(Object.keys(everyView()).includes('track')); assert.equal(typeof comes, 'function');
  assert.deepEqual((JSON.parse(readFileSync(`${src}../package.json`, 'utf8')) as { imports: unknown }).imports, { '#further': { node: './src/further.ts', default: './src/further-later.ts' }, '#lab-pages': { node: './src/answers/lab.ts', default: './src/answers/lab-later.ts' } });
  assert.ok(!seen.has(`${src}answers/lab.ts`), 'the pages of a lab');
});
test('the pages of a lab are fetched by whoever has values of one, by nobody else, and a page that is open is drawn again with them', async () => {
  const value = () => [{ id: 'lab:hb', role: 'line', name: 'Haemoglobin', page: 'body', by: 'meera', via: 'said', made: '2026-12-01T10:00', format: 2, decimals: 6, line: { unit: 'g/dL', shape: 'level', kind: 'body' } }, { id: 'v1', act: 'reading', state: 'done', text: 'Haemoglobin', by: 'meera', via: 'said', when: { day: '2026-12-01' }, format: 2, lab: { test: 'hb', name: 'Haemoglobin', decimals: 6 }, effects: [{ thing: 'lab:hb', kind: 'reads', n: 11_200_000, unit: 'g/dL' }] }] as never[];
  const one = await app(), n = () => one.tries('answers/lab'), e = one.demoEngine(), here: { labs?: unknown }[] = []; await e.once('track', { page: 'body' }); await e.once('line', { id: 'weight' }); assert.equal(n(), 0, 'no value, no file'); e.watch('track', { page: 'body' }, (t) => here.push(t)); await settled(); assert.equal(n(), 0);
  e.change(() => { e.store.commit('meera', value()); }); for (let i = 0; i < 40 && !here.at(-1)?.labs; i++) await settled(); assert.ok(here.at(-1)?.labs, 'a value came while the page was open'); assert.equal(n(), 1); assert.match((await e.once('line', { id: 'lab:hb' })).text, /^11\.2 g\/dL/); assert.equal(n(), 1, 'once'); e.stop();
  // When it does not come, whoever asked is told, and no page says that there is nothing.
  const two = await app(), f = two.demoEngine(), { labsLack } = two; gone.add('answers/lab'); f.change(() => { f.store.commit('meera', value()); }); assert.equal(labsLack('line', f.ctx()), true); assert.equal(labsLack('day', f.ctx()), false); await assert.rejects(f.once('line', { id: 'lab:hb' }), /Failed to fetch/); let told = 0; f.watch('line', { id: 'lab:hb' }, () => {}, () => { told++; }); await settled(); assert.equal(told, 1); gone.clear(); assert.match((await f.once('line', { id: 'lab:hb' })).text, /^11\.2 g\/dL/); f.stop();
});
