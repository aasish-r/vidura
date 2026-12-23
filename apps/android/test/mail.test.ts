import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import '../mail.ts';

const kotlin = readFileSync(new URL('../app/src/main/java/day/vidura/app/Mail.kt', import.meta.url), 'utf8'), rules = globalThis as unknown as { mailStart(s: string): string; mailNext(s: string): string };
const allowed = new RegExp(`^(?:${/Regex\("""(.+?)"""\)\.matches\(path\)/.exec(kotlin)![1]})$`);
test('Kotlin fetches what the rules ask for, step by step, and every one of these fits what Kotlin allows', async () => {
  const g = playGmail({ me: ME, mails: [mail('hdfc', 'Rs.420.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.')] }); let s = JSON.parse(rules.mailStart('{"have":[]}')) as { ask?: string[]; done?: { facts: { is: string }[]; end: string } }, n = 0;
  while (!s.done) { assert.ok(n++ < 50); for (const p of s.ask!) assert.match(p, allowed); s = JSON.parse(rules.mailNext(JSON.stringify(await Promise.all(s.ask!.map((p) => g.ask(p)))))) as typeof s; }
  assert.equal(s.done.end, 'all'); assert.deepEqual(s.done.facts.map((f) => f.is), ['entry']);
});
test('the leave goes to Google\'s two addresses and nowhere else: to no file, no log, no fact and no page', () => {
  const uses = kotlin.split('\n').filter((l) => /\btoken\b|accessToken/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)); assert.ok(uses.length > 4);
  for (const l of uses) assert.doesNotMatch(l, /Log\.|println|Inbox|putString|resolve|json\(/, l); assert.doesNotMatch(kotlin, /android\.util\.Log|getServerAuthCode|requestOfflineAccess/);
  assert.deepEqual([...new Set(kotlin.match(/https:\/\/[^"\s]+/g))].sort(), ['https://gmail.googleapis.com/gmail/v1/users/me/', 'https://oauth2.googleapis.com/revoke', 'https://www.googleapis.com/auth/gmail.readonly']);
});
