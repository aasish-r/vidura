// What a source brought is taken out under "What Vidura reads" and on no other page (the owner, 1 January 2027). From an empty app, on two devices, and in one's own words. All of it is invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gmailReader, readBox } from '@vidura/money';
import { accountPdf, mail, ME, playGmail } from '@vidura/money/fixtures';
import { sourceIn } from '../src/brought.ts';
import type { Host } from '../src/host.ts';
import type { Fact } from '../src/phone.ts';
import { type Says, signed } from './hears.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';
import { town } from './town.ts';

const at = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), NOW = at('2026-12-17', '10:00'), DAYS = ['2026-12-10', '2026-12-13', '2026-12-16'];
const nights = (): Fact => ({ id: 'f1', at: NOW, source: 'sleep', kind: 'nights', body: { from: at('2026-12-01', '00:00'), to: NOW, nights: DAYS.map((d) => ({ from: at(d, '00:10'), to: at(d, '07:00'), asleep: 400 })) } }) as Fact;
const MAILS = [['50.00', 'A SAMPLE'], ['70.00', 'B SAMPLE']].map(([n, shop]) => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending 4321 towards ${shop} on 16 Dec, 2026 at 20:10:00.`));
const PAPER = () => accountPdf({ opening: 10_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs: [{ day: '2026-12-03', n: -45_000, words: 'POS SAMPLE SHOES' }, { day: '2026-12-09', n: -128_000, words: 'POS SAMPLE BOOKS' }] });
/** Each source brings something, from nothing. Every account is theirs. */
async function bring(e: Host) {
  await e.run({ do: 'connect', source: 'health', on: true }); await e.take([nights()], async () => null);
  await e.run({ do: 'connect', source: 'mail', on: true }); const g = playGmail({ me: ME, mails: MAILS }); let d = await e.run({ do: 'mail', read: { ...(await readBox(gmailReader((await e.run({ do: 'mail' })).since), (p) => g.ask(p), async () => {}))!, from: NOW } });
  for (let q = (await e.once('bell', {})).questions.find((x) => x.asks?.paper === 'mail')?.asks; q; q = d.asks) d = await e.run({ do: 'paper', paper: q.paper, key: q.key, option: q.options.find((x) => /mine|new/.test(x.key))!.key });
  let p = await e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes: PAPER() }); while (p.asks) p = await e.run({ do: 'paper', paper: p.asks.paper, key: p.asks.key, option: p.asks.options[0].key });
}
const rows = async (e: Host) => (await e.once('brought', {})).rows, of = async (e: Host) => (await rows(e)).map((r) => r.of).sort(), ALL = ['health', 'mail', 'statement'] as const;
/** How many records stand here that came from it. */
const held = (e: Host) => { const hs = [...e.store.haps()].filter((h) => !h.gone), from = (is: (id: string) => boolean) => hs.filter((h) => h.from?.some((s) => is(s.id))).length; return { health: hs.filter((h) => h.id.startsWith('slept:')).length, mail: from((x) => x.startsWith('mail:')), statement: from((x) => !x.startsWith('mail:')) }; };
const here = { papers: { thread: () => 'here' as const } };

test('from an empty app: no page offers it, and What Vidura reads has one way out for each source, in words that say what goes', async () => {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), place: () => ({ kind: 'phone' }), mail: {}, ...here }); assert.deepEqual(await rows(e), []);
  await bring(e); assert.ok(Object.values(held(e)).every((n) => n >= 2), JSON.stringify(held(e)));
  for (const page of ['goals', 'money', 'body', 'time'] as const) assert.doesNotMatch(JSON.stringify(await e.once('track', { page })), /take[- ]?(?:it |them )?out|From Health Connect|From your bank|From a statement/i, page);
  assert.deepEqual((await rows(e)).map((r) => [r.source, r.line, r.label]), [['health', 'From Health Connect, 10 Dec to 16 Dec', 'Take out what Health Connect brought'], ['mail', 'From your bank’s mail, 16 Dec', 'Take out what my bank’s mail brought'], ['files', 'From a statement, 3 Dec to 9 Dec', 'Take out what my statements brought']]); e.stop();
});
test('on two devices: what one of them read is taken out on the other, which never read anything, and comes back whole with Undo', async () => {
  const t = await town(2, (i) => (i ? {} : { mail: {}, ...here, sql: nodeSql() })); await bring(t.e[0]); await t.link(); const was = held(t.e[0]); assert.deepEqual(held(t.e[1]), was);
  assert.equal((await t.e[1].once('reads', {})).rows.find((r) => r.source === 'mail')?.can, false, 'mail cannot be read there'); assert.deepEqual(await of(t.e[1]), [...ALL]);
  for (const x of ALL) {
    const d = await t.e[1].run({ do: 'takeOut', of: x }); assert.ok(d.ok && d.change, x); await t.meet(); for (const e of t.e) { assert.deepEqual(held(e), { ...was, [x]: 0 }, `only what ${x} brought is gone`); assert.ok(!(await of(e)).includes(x)); }
    assert.ok((await t.e[1].run({ do: 'undo', change: d.change! })).ok); await t.meet(); for (const e of t.e) { assert.deepEqual(held(e), was, `${x} is back`); assert.deepEqual(await of(e), [...ALL]); }
  }
  t.stop();
});
test('a source that is off, and that this device cannot read, keeps its way out as long as its entries are here', async () => {
  const t = await town(2, (i) => (i ? {} : { mail: {}, ...here, sql: nodeSql() })); await bring(t.e[0]); await t.link(); await t.e[0].run({ do: 'connect', source: 'mail', on: false }); await t.e[0].run({ do: 'connect', source: 'health', on: false }); await t.meet();
  assert.equal((await t.e[1].once('reads', {})).rows.find((r) => r.source === 'mail'), undefined, 'it has no row of its own there'); const m = (await rows(t.e[1])).find((r) => r.of === 'mail')!; assert.deepEqual([m.name, m.note], ['Mail', 'Not read now. What it brought is still here']); assert.deepEqual(await of(t.e[1]), [...ALL]);
  assert.ok((await t.e[1].run({ do: 'takeOut', of: 'mail' })).ok); await t.meet(); assert.equal(held(t.e[0]).mail, 0); t.stop();
});

const ASKED = 'Take out everything from my bank’s mail';
async function told(acts: Says[], brings = true) {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), mail: {}, ...here, relay: async (job, input) => (job === 'act' ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never });
  await e.run({ do: 'connect', source: 'model', on: true }); if (brings) await bring(e); const was = held(e), t = await e.say(ASKED); await e.idle(); const turn = await e.once('turn', { id: t.id }); assert.deepEqual(held(e), was, 'nothing goes by being said'); e.stop(); return turn;
}
test('asked for in their own words, whichever of its present acts the AI takes, the answer leads to the row and takes nothing out', async () => {
  for (const act of ['forget', 'drop', 'take_out'] as const) { const t = await told([{ do: act, what: 'everything from my bank’s mail' }]); assert.deepEqual([t.state, t.line, t.go, t.change], ['done', 'What your bank’s mail brought goes out with one tap under “What Vidura reads”, in the row of mail.', { to: 'reads' }, undefined], act); }
  assert.equal((await told([{ do: 'forget', what: 'everything from my bank’s mail' }], false)).go, undefined, 'where nothing of it is here it is answered as before');
});
test('a name is a source only where nothing else is named beside it', () => {
  assert.deepEqual(['everything from my bank’s mail', 'bank mail', 'all entries my statements brought', 'what Health Connect brought', 'my health data'].map(sourceIn), ['mail', 'mail', 'statement', 'health', 'health']);
  for (const x of ['the note about the mail', 'mail from Asha', 'reply to the bank’s mail', 'the bank', 'mail and statements', 'health check in March', 'the statement of Kiran', '']) assert.equal(sourceIn(x), undefined, x);
});
