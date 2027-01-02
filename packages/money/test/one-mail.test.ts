// One whole mail for the person to look at: its words, and nothing that could run, load or lead anywhere. Invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IS_ID, oneMail, pathOf } from '../src/one-mail.ts';

const ID = '19a0c0de00001234', b64 = (s: string) => Buffer.from(s).toString('base64url');
const answer = (html: string, id = ID) => ({ id, payload: { mimeType: 'text/html', headers: [{ name: 'From', value: 'Sample Bank <alerts@bank.example>' }, { name: 'Subject', value: 'Account update' }, { name: 'Date', value: 'Fri, 1 Jan 2027 18:42:10 +0530' }], body: { data: b64(html) } } });
test('a mail comes out as its words, line by line, with who wrote it and when', () => {
  assert.deepEqual(oneMail(answer('<style>p{color:red}</style><script>run()</script><p>Dear Customer,</p><img src="https://pictures.example/x.gif" alt="seen"><p>Rs. 900.00 is debited. See <a href="https://bank.example/">our website</a>.</p><form action="https://forms.example/"><input name="pin"></form>'), ID),
    { from: 'Sample Bank <alerts@bank.example>', on: 'Fri, 1 Jan 2027 18:42', subject: 'Account update', lines: ['Dear Customer,', 'Rs. 900.00 is debited. See our website.'] });
});
test('another mail than the one that was asked for, and one without words, show nothing; a long one says that it goes on', () => {
  assert.equal(oneMail(answer('<p>x</p>', '19a0c0de00009999'), ID), undefined); assert.equal(oneMail(answer('<img src="x">'), ID), undefined); for (const x of [null, undefined, {}, [], { id: ID }]) assert.equal(oneMail(x, ID), undefined);
  const long = oneMail(answer('<p>word word word</p>'.repeat(900)), ID)!; assert.equal(long.cut, true); assert.ok(long.lines.length > 50);
});
test('only a number as Google writes them is asked for', () => { assert.ok(IS_ID.test(ID)); for (const bad of ['', '../profile', `${ID}?x`, `${ID}/modify`, 'M0001']) assert.ok(!IS_ID.test(bad), bad); assert.equal(pathOf(ID), `messages/${ID}?format=full&fields=id,payload`); });
