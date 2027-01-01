// What the owner agreed to on 1 January 2027 (docs/decisions/258): plain words for three of our own, a page that begins with what goes now, and one sentence to tap where nothing is yet.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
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
test('the question about the AI promises only what can be done without it', () => { const all = read('packages/assistant/src/lines.ts'); assert.match(all, /mayGoWithout: \{ en: 'If not, what you say is kept in Notes, and you can make a task of it\.' \}/); assert.doesNotMatch(all, /fill in everything by hand/); });

test('the page about what leaves begins with what goes at this moment, in each state', () => {
  const now = (...x: Parameters<typeof P.goesNow>) => P.goesNow(...x); assert.equal(now('phone', false, false, false), 'Right now nothing you say or keep goes from this phone.'); assert.equal(now('web', true, false, false), 'Right now a locked copy of your records goes to our server.');
  assert.equal(now('web', true, true, false), 'Right now a locked copy of your records goes to our server, and what you say goes to the AI.'); assert.match(now('phone', true, true, true), /^Right now a locked copy .*, what you say goes to the AI, and one small answer .* the people who make Vidura\.$/);
  for (const m of ['yes', 'ask', 'no', undefined] as const) for (const k of ['yes', 'ask', 'elsewhere', 'no'] as const) for (const p of P.promises('phone', true, m, k)) assert.ok(p.id === 'never' || p.when, `${p.id} says how it stands`);
});
test('and nothing was left out of it', () => {
  const said = (joined: boolean, google = false) => P.promises('phone', joined, 'yes', 'yes', google).flatMap((p) => [p.title, ...p.facts]).join('\n'), all = said(true);
  for (const x of ['cannot read it', 'names of your medicines and their hours', 'titles of what is open', 'your goals and what you count', 'when you work', 'the last half hour', 'the lines I find go too', 'signs like P1', 'goes as you typed it', 'a password or a card number stays here', 'not told whose request it is', 'within 30 days, unless its safety systems flag it', 'in seven days at most', 'an iPhone or a browser', 'No words, amounts or names go', 'one time in four', 'an internet address', 'when you send it and not before', 'within about three months', 'kept under Sealed', 'What you write in Notes, before you ask about it', 'Your statements and mail']) assert.ok(all.includes(x), x);
  assert.match(said(true, true), /only your devices and your own Google account hold/); assert.match(said(false), /nowhere else/);
});

const life = (model: boolean, ...recs: object[]) => { const e = createEngine({ clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), ...(model ? { relay: (async () => ({ ok: false, why: 'late' })) as never } : {}) }); if (recs.length) e.change(() => { e.store.commit('me', recs as Rec[]); }); return e; }, T = { by: 'me', via: 'said', made: '2026-12-10T09:00' };
test('an empty page of tasks or notes offers one sentence, and none once something is there or where nothing would read it', async () => {
  const e = life(true); assert.equal((await e.once('tasks', {})).example, 'Remind me to pay the electricity bill'); assert.equal((await e.once('notes', {})).example, 'Note: the blue tiles, not the green'); e.stop();
  const has = life(true, { id: 't', role: 'task', name: 'Order milk', state: 'open', ...T }, { id: 'n', role: 'note', name: 'Tiles', text: 'grey', ...T }); for (const v of ['tasks', 'notes'] as const) assert.equal((await has.once(v, {})).example, undefined, v); has.stop();
  const none = life(false); for (const v of ['tasks', 'notes'] as const) assert.equal((await none.once(v, {})).example, undefined, v); none.stop();
});
test('the first line of Tasks names what is for today, two of them at most, and says how the pile grows where nothing is', async () => {
  const t = (id: string, name: string, day?: string) => ({ id, role: 'task', name, state: 'open', ...(day ? { due: { day } } : {}), ...T }), D = '2026-12-17', line = async (...recs: object[]) => { const e = life(true, ...recs), { line: l } = await e.once('tasks', {}); e.stop(); return l!; };
  assert.match(await line(t('a', 'Passport form', D), t('b', 'Order milk')), /^Two of your own\. Only the passport form is for today\.$/); assert.match(await line(t('a', 'Passport form', D), t('b', 'Gate code', D)), /^Two of your own\. The passport form and Gate code are for today\.$/i);
  assert.match(await line(...['Passport form', 'Gate code', 'Tax papers', 'Cake'].map((n, i) => t(`${i}`, n, D))), /and two more are for today\.$/); assert.doesNotMatch(await line(t('b', 'Order milk')), /today/); assert.match((await demoEngine().once('tasks', {})).line!, /electricity bill/);
});
