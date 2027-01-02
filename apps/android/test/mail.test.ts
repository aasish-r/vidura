import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { mail, ME, playClock, playGmail, playLimit, REFUSED } from '@vidura/money/fixtures';
import { EYES } from '@vidura/money/eyes';
import { IS_ID, pathOf } from '@vidura/money/gmail';
import '../mail.ts';

const kotlin = readFileSync(new URL('../app/src/main/java/day/vidura/app/Mail.kt', import.meta.url), 'utf8'), rules = globalThis as unknown as { mailStart(s: string, at?: number): string; mailNext(s: string, at?: number): string; mailStop(): string };
const allowed = new RegExp(`^(?:${/Regex\("""(.+?)"""\)\.matches\(path\)/.exec(kotlin)![1]})$`);
test('Kotlin fetches what the rules ask for, step by step, and every one of these fits what Kotlin allows', async () => {
  const g = playGmail({ me: ME, mails: [mail('hdfc', 'Rs.420.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.')] }); let s = JSON.parse(rules.mailStart('{"have":[]}')) as { ask?: string[]; done?: { facts: { is: string }[]; end: string } }, n = 0;
  while (!s.done) { assert.ok(n++ < 50); for (const p of s.ask!) assert.match(p, allowed); s = JSON.parse(rules.mailNext(JSON.stringify(await Promise.all(s.ask!.map((p) => g.ask(p)))))) as typeof s; }
  assert.equal(s.done.end, 'all'); assert.deepEqual(s.done.facts.map((f) => f.is), ['entry']);
});
test('the leave goes to Google\'s two addresses and nowhere else: to no file, no log, no fact and no page', () => {
  const uses = kotlin.split('\n').filter((l) => /\btoken\b|accessToken/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)); assert.ok(uses.length > 4);
  for (const l of uses) assert.doesNotMatch(l, /Log\.|println|Inbox|putString|resolve|json\(/, l); assert.doesNotMatch(kotlin, /android\.util\.Log|getServerAuthCode|requestOfflineAccess/);
  assert.deepEqual([...new Set(kotlin.match(/https:\/\/[^"\s]+/g))].sort(), ['https://gmail.googleapis.com/gmail/v1/users/me/', 'https://www.googleapis.com/auth/gmail.readonly']);
  // Whose it is and that it is over is asked at one more address of Google's, in a file of its own, and in the body and never in the address.
  const whose = readFileSync(new URL('../app/src/main/java/day/vidura/app/MailLeave.kt', import.meta.url), 'utf8'); assert.deepEqual(whose.match(/https?:\/\/[^"\s]+/g), ['https://oauth2.googleapis.com']); assert.doesNotMatch(whose, /\bLog\.|println|putString|Inbox/); assert.match(whose, /instanceFollowRedirects = false/); assert.doesNotMatch(whose, /\?(?:access_)?token=/);
  // Before it is used, and before it is given back, Google has said that it belongs to the project for mail. Nothing takes a leave from Google's library past that.
  assert.match(kotlin, /return when \(google\.whose\(t\)\)/); assert.match(kotlin, /google\.giveBack\(t\)/); assert.doesNotMatch(kotlin, /\/revoke|revokeAccess/); assert.equal(kotlin.match(/\.accessToken/g)!.length, 2, 'in `token` and in `stop`');
});
test('step by step as Kotlin goes: below Google\'s limit, with the waits of the rules, until its eight minutes are over, and the next reading brings the rest', async () => {
  const mails = Array.from({ length: 600 }, (_, i) => mail('hdfc', `Rs.${i + 1}.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`)), limit = playLimit('any 60 seconds', { refusals: true }), c = playClock(5_000); type Done = { facts: { id: string }[]; seen: string[]; end: string; why?: string }; const MOST = Number(/MOST = (\d+) \* 60_000L/.exec(kotlin)![1]) * 60_000; assert.ok(MOST < 9.5 * 60_000, 'Android ends such work after ten');
  const reads = async (have: string[]): Promise<Done> => { const g = playGmail({ me: ME, mails }), until = c.now() + MOST; let s = JSON.parse(rules.mailStart(JSON.stringify({ have, hard: [] }), c.now())) as { ask: string[]; wait?: number; done?: Done }; while (!s.done) { if (c.now() + (s.wait ?? 0) > until) return JSON.parse(rules.mailStop()) as Done; if (s.wait) await c.rest(s.wait); const got = await Promise.all(s.ask.map((p) => (limit.lets(c.now(), p) ? g.ask(p) : REFUSED))); await c.rest(200); s = JSON.parse(rules.mailNext(JSON.stringify(got), c.now())) as typeof s; } return s.done; };
  const one = await reads([]); assert.deepEqual([one.end, one.why], ['later', 'time']); assert.ok(one.facts.length > 350, `${one.facts.length}`); const two = await reads(one.seen); assert.equal(two.end, 'all'); assert.equal(new Set([...one.facts, ...two.facts].map((f) => f.id)).size, 600); assert.equal(one.facts.length + two.facts.length, 600); assert.equal(limit.refused, 0);
});
test('Kotlin does what the rules cannot: it tells the time, waits as long as they say, hands them Google\'s word for a no, and keeps what was read when Android ends the work', () => {
  for (const x of [/mailStart\(.*elapsedRealtime\(\)/, /mailNext\(.*elapsedRealtime\(\)/, /delay\(wait\)/, /errorStream/, /CancellationException\) \{ runCatching \{ piece\(JSONObject\(js\.run\("mailStop\(\)"\)\)\) \}; throw e \}/]) assert.match(kotlin, x);
});
test('the phone and the page agree which reader this is, so that both look once more at what an older one looked at', () => {
  assert.equal(Number(/const val EYES = (\d+)/.exec(kotlin)![1]), EYES); assert.match(kotlin, /getInt\(SEEN_BY, 1\) < EYES\).*remove\(AFTER\)\.remove\(HAVE\)\.remove\(HARD\)\.remove\(READ\)\.remove\(OWED\)/);
});
test('one mail to look at: Kotlin asks for what the page would ask, takes the same numbers, and keeps nothing of it', () => {
  const look = /suspend fun look\([\s\S]*?\n    \}\n/.exec(kotlin)![0]; assert.match(pathOf('19a0c0de00001234'), allowed); assert.ok(look.includes(`"${pathOf('$id')}"`)); assert.ok(look.includes(`"${IS_ID.source.slice(1, -1)}"`)); assert.doesNotMatch(look, /Kept|Inbox|putString|Log\./);
});
