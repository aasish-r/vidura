// What the owner agreed to on 1 January 2027 (docs/decisions/258): plain words for three of our own, a page that begins with what goes now, and one sentence to tap where nothing is yet.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { along } from '@vidura/assistant/jobs';
import type { Rec } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { P } from '../src/further-lines.ts';
import { createEngine } from '../src/host.ts';
import { nodeSql } from './node-sql.ts';

const root = new URL('../../../', import.meta.url).pathname, OURS = /\bthe vault\b|\b(?:the|a|no|any|an AI) model\b|\bmodel[’']s\b|\bsay bar\b/i, read = (f: string) => readFileSync(root + f, 'utf8');
/** What stands between quotation marks, without the comments. */
const shown = (code: string): string[] => code.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '')).flatMap((l) => l.match(/'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g) ?? []);
test('no sentence that is shown says “vault”, “model” or “say bar”', () => {
  assert.ok(OURS.test("'It never passes through the say bar.'") && OURS.test("'To the model'"), 'the search finds what it must');
  const files = [...globSync(['packages/engine/src/**/*lines.ts', 'packages/engine/src/*-words.ts', 'apps/web/src/screens/**/words.ts'], { cwd: root }), 'apps/web/src/copy.ts', 'packages/assistant/src/lines.ts']; assert.ok(files.length > 10, `${files.length} files`); let n = 0;
  for (const f of files) for (const s of shown(read(f))) { n++; assert.ok(!OURS.test(s), `${f}: ${s}`); } assert.ok(n > 1500, `${n} sentences were looked at`);
});
test('the question about the AI promises only what can be done without it', () => { const all = read('packages/assistant/src/lines.ts'); assert.match(all, /mayGoWithout: \{ en: 'If not, what you say is kept under “All you said” on your day, and you can make a task of it\.' \}/); assert.doesNotMatch(all, /fill in everything by hand/); });

test('the page about what leaves begins with what goes at this moment, in each state', () => {
  const now = (...x: Parameters<typeof P.goesNow>) => P.goesNow(...x); assert.equal(now('phone', false, false, false), 'Right now nothing you say or keep goes from this phone.'); assert.equal(now('web', true, false, false), 'Right now a locked copy of your records goes to our server.');
  assert.equal(now('web', true, true, false), `Right now a locked copy of your records goes to our server, and what you say goes to the AI${along.on ? ', with what I remember about it and what your page shows' : ''}.`); assert.match(now('phone', true, true, true), /^Right now a locked copy .*, what you say goes to the AI(, with what I remember about it and what your page shows)?, and one small answer a week goes to us\.$/);
  for (const m of ['yes', 'ask', 'no', undefined] as const) for (const k of ['yes', 'ask', 'elsewhere', 'no'] as const) for (const p of P.promises('phone', true, m, k)) assert.ok(p.id === 'never' || p.when, `${p.id} says how it stands`);
});
/** What one person reads there, in every state that there is. */
const pages = [true, false].flatMap((joined) => (['yes', 'ask', 'no', undefined] as const).flatMap((m) => (['yes', 'ask', 'elsewhere', 'no', undefined] as const).flatMap((k) => [[true, false], [false, true], [false, false]].flatMap(([google, reads]) => (['web', 'phone'] as const).map((kind) => P.promises(kind, joined, m, k, google, reads))))));
test('each part of it is two short sentences at most, and the whole is read in half a minute', () => {
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length; for (const page of pages) { for (const p of page) { const said = p.facts.join(' '); assert.ok((said.match(/\.(?= |$)/g) ?? []).length <= 2, said); assert.ok(words(said) <= (along.on ? 54 : 44), `${words(said)}: ${said}`); } assert.ok(words(page.flatMap((p) => [p.title, p.when ?? '', ...p.facts]).join(' ')) <= (along.on ? 250 : 235)); }
});
test('short, and still it says what somebody would want to know: medicines go, a new name goes as typed, our server learns when something rings, and the Google account opens all of it', () => {
  const all = P.promises('phone', true, 'yes', 'yes', true).flatMap((p) => [p.title, ...p.facts]).join('\n');
  for (const x of ['your medicines, open tasks and goals by name', 'notes and entries your question is about', 'goes as you typed it', 'We don’t have the key', 'can see when a reminder rings, not what it says', 'A payment from them can go', 'what the page before you shows', 'whoever gets in there gets into Vidura', 'Google also learns that you use Vidura', 'about money or the body', 'under Sealed']) assert.ok(all.includes(x), x);
  for (const page of pages) assert.doesNotMatch(JSON.stringify(page), /never leaves|anonymous|secure/i); assert.match(JSON.stringify(P.promises('phone', false, undefined)), /nowhere else/);
  for (const m of ['ask', 'no', undefined] as const) assert.match(P.promises('web', true, m)[0].facts[0], /^If you say yes: /, 'nobody reads that something goes which does not');
  assert.ok(!P.promises('phone', true, 'yes', 'yes').some((p) => p.id === 'google'), 'Google is spoken of where it has to do with it'); assert.match(JSON.stringify(P.promises('web', true, 'yes', undefined, false, true)), /When I read your mail or calendar there/); assert.doesNotMatch(JSON.stringify(P.promises('web', true, 'yes', undefined, false, true)), /key to your records/);
});
test('and what it no longer says stands on the page about privacy, word for word or nearly', () => {
  const page = read('apps/web/privacy.html').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const x of [/the names of your medicines, whose they are, their strength, hours and days/, /the titles of up to 40 open things/, /your goals and what you count; when you work/, /your last three sentences with the answers, from the last half hour/, /What the page in front of you shows goes along too/, /Looking at a page sends nothing/, /the notes and the sentences that have to do with it go with your question/, /swaps some things for signs such as P1/, /goes as you typed it/, /a password or a one-time code is stopped there/, /without your account, your internet address or your device/, /deletes requests and answers within 30 days/, /If its safety systems flag one/, /Neither we nor Cloudflare have the key/, /kept on our server, so that all your devices can open it/, /to its minute/, /one small answer in seven days at most/, /whether you use the Android app, an iPhone or a browser/, /works the answer out by itself\. No words, amounts or names go with it/, /which two answers are yours/, /the wrong answer one time in four/, /We keep no address/, /only your tap sends them/, /the month, whether it is a wish/, /deleted within about three months/, /What you keep under Sealed never goes to the AI/, /What you type or say into the bar on Notes goes to the AI once, as on every page/, /A statement you hand over does not go/, /The mails are read on your device/, /the shop’s name and the day can go/, /hidden folder that Vidura has in your own Google Drive/, /Google could read that folder/, /Google learns that you use Vidura, and when you sign in/, /What an event is called does not go to the AI/, /reads the calendar on your phone, sleep, steps, weight and cycle from Health Connect/]) assert.match(page, x);
});

const life = (model: boolean, ...recs: object[]) => { const e = createEngine({ clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), ...(model ? { relay: (async () => ({ ok: false, why: 'late' })) as never } : {}) }); if (recs.length) e.change(() => { e.store.commit('me', recs as Rec[]); }); return e; }, T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
test('an empty page of tasks or notes offers one sentence, and none once something is there or where nothing would read it', async () => {
  const e = life(true); assert.equal((await e.once('tasks', {})).example, 'Remind me to pay the electricity bill'); assert.equal((await e.once('notes', {})).example, 'Note: the blue tiles, not the green'); e.stop();
  const has = life(true, { id: 't', role: 'task', name: 'Order milk', state: 'open', ...T }, { id: 'n', role: 'note', name: 'Tiles', text: 'grey', ...T }); for (const v of ['tasks', 'notes'] as const) assert.equal((await has.once(v, {})).example, undefined, v); has.stop();
  const none = life(false); for (const v of ['tasks', 'notes'] as const) assert.equal((await none.once(v, {})).example, undefined, v); none.stop();
});
test('a memory is no note: whoever has told only that, or how they are called, is still offered the sentence on the empty page, and with a note no more', async () => {
  const e = life(true); await e.run({ do: 'address', as: 'madam' } as never); const v = await e.once('notes', {}); assert.ok(v.kept, 'something is remembered'); assert.deepEqual([v.items.length, v.example], [0, 'Note: the blue tiles, not the green']); e.stop();
});
test('what is for today stands together on top of Tasks, each with its goal, and nothing stands twice', async () => {
  const D = '2026-12-17', t = (id: string, name: string, day?: string, more: object = {}) => ({ id, role: 'task', name, state: 'open', ...(day ? { due: { day } } : {}), ...T, ...more }), goa = { id: 'goa', role: 'goal', name: 'Goa trip', state: 'open', ...T };
  const at = async (filter: string | undefined, ...recs: object[]) => { const e = life(true, ...recs), v = await e.once('tasks', filter ? { filter } : {}); e.stop(); return v; }, drawn = (v: Awaited<ReturnType<typeof at>>) => v.groups.map((g) => `${g.name}: ${g.rows.map((r) => r.name + (r.tags ? ` [${r.tags.join(', ')}]` : '')).join(', ')}`);
  const many = [goa, t('a', 'Passport form', D), t('b', 'Order milk'), t('c', 'Ask for leave', D, { parent: 'goa', tagWords: ['Work'] }), t('d', 'Book flights', undefined, { parent: 'goa' }), t('e', 'Tax papers', '2026-12-15'), t('f', 'Cake', '2026-12-20'), t('g', 'Gift', D, { tagWords: ['Goa trip'] })];
  const all = await at(undefined, ...many); assert.deepEqual(drawn(all), ['Today: Tax papers, Passport form, Ask for leave [Goa trip, Work], Gift [Goa trip]', 'Later: Cake, Order milk, Book flights [Goa trip]']); assert.equal(all.groups[0].kind, '4 things'); assert.deepEqual(all.groups[0].rows.map((r) => r.right), ['was due Tue 15', 'last day', 'last day', 'last day'], 'the heading says today');
  const ids = all.groups.flatMap((g) => g.rows.map((r) => r.id)); assert.equal(new Set(ids).size, 7); assert.equal(ids.length, 7); assert.equal(all.line, 'Seven of your own.', 'the group says it, and the line says it no more'); assert.equal(all.filters[0].count, 7);
  const work = await at('tag:work', ...many); assert.deepEqual(drawn(work), ['Today: Ask for leave [Goa trip]'], 'under a tag the same'); assert.equal(work.line, 'One under Work.'.replace('under Work', 'at work'));
  const none = await at(undefined, goa, t('b', 'Order milk'), t('d', 'Book flights', undefined, { parent: 'goa', tagWords: ['Work'] })); assert.deepEqual(drawn(none), ['Later: Order milk, Book flights [Goa trip, Work]'], 'no empty group'); assert.match(none.line!, /^Two of your own/); assert.match((await at('tag:work', goa, t('d', 'Book flights', undefined, { parent: 'goa', tagWords: ['Work'] }))).line!, /None is for today\.$/);
  const theirs = await at(undefined, { id: 'arjun', role: 'person', name: 'Arjun', state: 'open', ...T }, t('x', 'See the flat', D, { with: 'arjun', holder: 'arjun' })); assert.ok(!theirs.groups.some((g) => g.id === 'today'), 'what somebody else holds is not yours to do today');
});
