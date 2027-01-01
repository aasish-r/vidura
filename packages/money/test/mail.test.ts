import assert from 'node:assert/strict';
import { box, HDFC, letter, row, WHOLE } from './make/whole.ts';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import '../src/pdf-thread.ts';
import * as fc from 'fast-check';
import { spending, Store, toCheck, wrong, type Happening } from '@vidura/core';
import { meera, rs } from '@vidura/core/demo';
import { type Asked, fromGmail, gmailReader, packs, proposeMail, propose, readBox, readMail, readPaper, type PaperKnown as Known, type MailFact } from '../src/index.ts';
import { plain, toMe, utf8 } from '../src/mail.ts';
import { signers } from '../src/signed.ts';
import { cardPdf } from './make/banks.ts';
import { idOf, playGmail } from './make/gmail.ts';
import { mail, MAILS, ME, signed } from './make/mails.ts';
import { mailbox } from './make/mailbox.ts';
import { own } from '../../../tools/safe/own-time.ts';

const IN = packs.IN, read = (m: Parameters<typeof readMail>[0]) => readMail(m);
const flat = (f: MailFact): Record<string, unknown> => ({ ...f, ...('line' in f ? f.line : {}), ...('money' in f ? { amount: f.money?.n } : {}) });
const know = (s = meera(), more: Partial<Known> = {}): Known => ({ s, me: 'meera', pack: IN, today: '2026-12-17', ...more });
const run = (g: ReturnType<typeof playGmail>, o: Parameters<typeof gmailReader>[0] = {}) => readBox(gmailReader(o), (p) => g.ask(p), async () => {}).then((r) => r!);

for (const m of MAILS) test(`mail: ${m.name}`, () => { const got = flat(read(m.mail)); assert.deepEqual(Object.fromEntries(Object.keys(m.want).map((k) => [k, got[k]])), m.want); });
test('only the signature Google checked is believed', () => {
  const body = MAILS[0].mail.text!, by = (headers: [string, string][]) => read({ id: 'm', headers, text: body }).is, google = (rest: string): [string, string][] => [['Authentication-Results', `mx.google.com; ${rest}`]];
  assert.equal(by(signed('hdfcbank.net')), 'entry'); assert.equal(by(signed('alerts.hdfcbank.net')), 'entry', 'a part of the bank\'s own domain'); assert.equal(by(signed('hdfc.bank.in')), 'entry', 'the new address');
  assert.equal(by([['From', 'HDFC Bank <alerts@hdfcbank.net>']]), 'nothing'); assert.equal(by(google('dkim=fail header.i=@hdfcbank.net')), 'nothing'); assert.equal(by([['Authentication-Results', 'mx.evil.example; dkim=pass header.i=@hdfcbank.net']]), 'nothing');
  assert.equal(by([...signed('evil.example'), ...signed('hdfcbank.net')]), 'nothing', 'only the first header is Google\'s'); assert.equal(by(signed('nothdfcbank.net')), 'nothing'); assert.equal(by(signed('hdfcbank.net.evil.example')), 'nothing');
  assert.deepEqual(signers({ id: 'm', headers: [['authentication-results', 'mx.google.com; dkim=pass header.d=a.example; dkim=neutral (body hash did not verify) header.i=@c.example header.s=x; dkim=pass header.i=@b.example header.s=s1 header.b="ab/c+d"; spf=pass smtp.mailfrom=x@d.example; dkim=pass header.i=@e.example']] }), ['a.example'], 'what comes after a remark in brackets is not believed');
  assert.deepEqual(signers({ id: 'm', headers: [['authentication-results', 'mx.google.com; dkim=pass header.i=@a.example header.s=s1; dkim=fail header.i=@c.example; dkim=pass header.i=@b.example']] }), ['a.example', 'b.example']);
  assert.deepEqual(signers({ id: 'm', headers: [['authentication-results', 'mx.google.com; dkim=fail () header.d=a.example; dkim=pass header.i=@a.example;) header.i=@c.example']] }), []);
});
test('whatever stands in the head of a mail, no domain is believed but one with a plain result of its own', async () => {
  const bank = 'hdfcbank.net', piece = fc.constantFrom('"', '\\"', '(', ')', ';', ' ', 'dkim=pass', 'header.i=@hdfcbank.net', ' dkim=pass header.i=@hdfcbank.net', 'header.d=hdfcbank.net', 'header.i=', 'header.s=k', '@evil.example', 'spf=pass', 'smtp.mailfrom=', '=', '@', 'x', '\r\n ', 'mx.google.com;', '<', '>', ',');
  await fc.assert(fc.property(fc.array(piece, { maxLength: 14 }), fc.array(piece, { maxLength: 14 }), (a, b) => {
    // The sender chooses the address in `mailfrom`, and the one in front of the @ of a signature.
    for (const h of [`mx.google.com; dkim=pass header.i=@evil.example header.s=k header.b=ab; spf=pass (google.com: domain of ${a.join('')}@evil.example designates 192.0.2.1 as permitted sender) smtp.mailfrom=${b.join('')}@evil.example`, `mx.google.com; dkim=pass header.i="${a.join('')}"@evil.example header.s=k; dmarc=pass header.from=evil.example`, `mx.google.com; dkim=fail (${a.join('')}) header.i=@evil.example; spf=none smtp.mailfrom=${b.join('')}`, `mx.google.com; spf=pass smtp.mailfrom="${a.join('')}"@evil.example; dkim=pass header.i=@evil.example`])
      assert.ok(!signers({ id: 'm', headers: [['Authentication-Results', h]] }).some((d) => d === bank || d.endsWith(`.${bank}`)), h);
  }), { numRuns: 20_000 });
});
test('a line of the head that is longer than what is looked through is judged by nobody, wherever it could be parted, and one that just fits is read', () => {
  const by = (headers: [string, string][]) => { const f = readMail({ ...MAILS[0].mail, headers }, { me: ME }); return f.is === 'nothing' ? f.why : f.is; }, base = signed('hdfcbank.net'), but = (k: string, v: string): [string, string][] => base.map(([n, w]) => [n, n === k ? v : w]);
  const good = ' dkim=pass header.i=@hdfcbank.net', long = (n: number) => { let out = 'mx.google.com;'; const one = ' dkim=pass header.i=@evil.example;'; while (out.length + one.length < n) out += one; return out; };
  for (let at = 19_900; at < 20_060; at++) { const start = `mx.google.com;${' '.repeat(Math.max(0, at - 14 - good.length))}${good}`; assert.ok(!signers({ id: 'm', headers: [['Authentication-Results', `${start}.evil.example header.s=k; spf=pass smtp.mailfrom=x@evil.example; ${long(300)}`]] }).includes('hdfcbank.net'), `${at}`); }
  assert.equal(by(but('Authentication-Results', `mx.google.com;${good}`)), 'entry'); assert.equal(by(but('Authentication-Results', `mx.google.com;${good};${' '.repeat(20_000)}`)), by(but('Authentication-Results', 'mx.google.com')));
  const sig = 'v=1; d=hdfcbank.net; h=from:subject; b=x', made: [string, string] = ['DKIM-Signature', 'v=1; d=hdfcbank.net; h=from:to; b=x']; for (const pad of ['', ' '.repeat(21_000)]) assert.equal(by([...base.filter(([k]) => k !== 'DKIM-Signature'), made, ['DKIM-Signature', sig.replace('; d=', `;${pad}d=`)]]), 'not to you');
  assert.equal(by(but('To', `${ME}${' '.repeat(21_000)}, kiran@mail.example`)), 'not to you'); assert.equal(by(but('To', `"a\\" ${ME} \\"b"@evil.example`)), 'not to you');
});
test('a mail to somebody else is not this person\'s, and a signature that leaves something out is not enough', () => {
  const m = (more: [string, string][], drop: string[] = []) => ({ ...MAILS[0].mail, headers: [...signed('hdfcbank.net').filter(([k]) => !drop.includes(k)), ...more] }), is = (x: ReturnType<typeof m>, me = ME) => { const f = readMail(x, { me }); return f.is === 'nothing' ? f.why : f.is; };
  assert.equal(is(m([])), 'entry'); assert.equal(is(m([]), 'arjun@mail.example'), 'not to you'); assert.equal(is(m([], ['To'])), 'not to you'); assert.equal(is(m([['To', 'kiran@mail.example']])), 'not to you', 'two of them'); assert.equal(is(m([['To', `Kiran <kiran@mail.example>, ${ME}`]], ['To'])), 'not to you');
  assert.equal(is(m([['To', `"kiran@mail.example" <${ME}>`]], ['To'])), 'entry'); assert.equal(is(m([['To', `"${ME}" <kiran@mail.example>`]], ['To'])), 'not to you', 'the name beside an address is only a name');
  assert.ok(toMe(m([['To', 'Meera.Sample+bank@googlemail.com']], ['To']), 'meerasample@gmail.com')); assert.ok(!toMe(m([['To', 'mee.ra@mail.example']], ['To']), ME), 'dots count everywhere but at Gmail');
  const sig = (s: string) => m([['DKIM-Signature', s]], ['DKIM-Signature']); assert.equal(is(sig('v=1; d=hdfcbank.net; h=from:subject; b=x')), 'not to you', 'the address is not signed'); assert.equal(is(sig('v=1; d=hdfcbank.net; h=from:to; l=120; b=x')), 'not to you', 'more could follow'); assert.equal(is(sig('v=1; d=other.example; h=from:to; b=x')), 'not to you');
});
test('Gmail is asked for little: mails of the senders on the list, their heads first, and only what a bank signed for this person is opened', async () => {
  const other = (id: string, from: string, subject: string, domain: string, to = ME) => ({ id: `mail:${id}`, headers: signed(domain).map(([k, v]): [string, string] => [k, k === 'From' ? from : k === 'Subject' ? subject : k === 'To' ? to : v]), text: MAILS[0].mail.text! });
  const good = MAILS.filter((m) => !m.name.includes('look-alike')).map((m) => m.mail), box = [...good, other('personal', 'asha@mail.example', 'About Sunday', 'mail.example'), other('forged', 'alerts@hdfcbank.net', 'Debit alert', 'evil.example'), other('code', 'alerts@hdfcbank.net', 'Your one-time passcode', 'hdfcbank.net'), other('login', 'alerts@hdfcbank.net', 'New sign-in to NetBanking', 'hdfcbank.net'), other('kiran', 'alerts@hdfcbank.net', 'Debit alert', 'hdfcbank.net', 'kiran@mail.example')];
  const g = playGmail({ me: ME, mails: box }, { page: 7 }), r = await run(g);
  assert.deepEqual([...g.opened].sort(), good.map(idOf).sort()); assert.equal(r.end, 'all'); assert.equal(r.others, 1); assert.equal(r.opened, good.length); assert.equal(r.facts.length, good.map(read).filter((f) => f.is !== 'nothing').length);
  assert.ok(!r.seen.includes('personal'), 'it was never in the list'); assert.ok(!g.asked.some((p) => p.includes('personal'))); for (const p of g.asked) assert.match(p, /^(?:profile\?fields=emailAddress$|messages\?q=from|messages\/[\w-]+\?format=(?:metadata&metadataHeaders=.*&fields=id,payload\/headers|full&fields=id,payload)$)/);
  assert.ok(!JSON.stringify(r).includes('did not authorize'), 'the sentence and not the mail'); assert.ok(r.facts.every((f) => !('text' in f)));
  const again = playGmail({ me: ME, mails: box }), r2 = await run(again, { have: r.seen, after: 1_780_000_000 }); assert.deepEqual([r2.facts, r2.opened, again.opened.size], [[], 0, 0]); assert.ok(again.asked.every((p) => p.startsWith('profile') || p.includes('after%3A1780000000')));
});
test('Google has enough, the line breaks, or the leave goes: what was read counts, and what was not read is asked for next time', async () => {
  const mails = Array.from({ length: 40 }, (_, i) => mail('hdfc', `Rs.${i + 1}.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`)), all = (r: { facts: unknown[] }) => r.facts.length;
  let n = 0; assert.equal(all(await run(playGmail({ me: ME, mails }, { trouble: () => (++n % 3 === 0 ? { status: 429 } : undefined) }))), 40);
  const first = playGmail({ me: ME, mails }, { trouble: (_, k) => (k > 45 ? { status: 0 } : undefined) }), r = await run(first); assert.equal(r.end, 'later'); assert.ok(all(r) < 40 && r.seen.length < 40); const rest = await run(playGmail({ me: ME, mails }), { have: r.seen }); assert.equal(all(r) + all(rest), 40);
  let seen: string[] = [], got = 0; for (const [most, end] of [[15, 'later'], [15, 'later'], [15, 'all']] as const) { const x = await run(playGmail({ me: ME, mails }, { page: 7 }), { have: seen, most }); assert.equal(x.end, end); seen = [...seen, ...x.seen]; got += all(x); } assert.equal(got, 40, 'more than one reading takes, and none is passed over');
  const g = playGmail({ me: ME, mails }, { trouble: (_, k): Asked | undefined => { if (k === 30) g.revoke(); return undefined; } }), e = await run(g); assert.equal(e.end, 'ended'); assert.equal((await run(playGmail({ me: ME, mails }, { trouble: (p) => (p.startsWith('profile') ? undefined : { status: 403 }) }))).end, 'ended');
  for (const body of [null, 7, 'x', {}, { messages: 'x' }, { messages: [null, 7, { id: '../profile' }, { id: 'a?b' }] }, { emailAddress: 4 }]) { const asked: string[] = [], x = await readBox(gmailReader(), async (p) => { asked.push(p); return { status: 200, body: p.startsWith('profile') && body !== null && typeof body === 'object' && 'messages' in body ? { emailAddress: ME } : body }; }, async () => {}); assert.deepEqual(x!.facts, []); assert.ok(asked.every((p) => !p.includes('..') && !p.includes('a?b'))); }
});
test('a stretch of the past: only what came between two moments, and it says when there was more than it could take', async () => {
  const at = (day: number) => 1_780_000_000_000 + day * 86_400_000, mails = Array.from({ length: 30 }, (_, i) => ({ ...mail('hdfc', `Rs.${i + 1}.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`), at: at(i) })), g = playGmail({ me: ME, mails }), o = { after: at(9.5) / 1000, before: at(19.5) / 1000 };
  const r = await run(g, o); assert.equal(r.facts.length, 10); assert.equal(r.more, undefined); for (const p of g.asked.filter((x) => x.startsWith('messages?'))) assert.ok(p.includes(`after%3A${o.after}%20before%3A${o.before}`), p);
  const some = await run(playGmail({ me: ME, mails }), { ...o, most: 4 }); assert.deepEqual([some.end, some.more, some.facts.length], ['later', true, 4]); const broke = await run(playGmail({ me: ME, mails }, { trouble: (p) => (p.startsWith('profile') ? undefined : { status: 0 }) }), o); assert.deepEqual([broke.end, broke.more], ['later', undefined]);
});
test('two sums or three and no word which is the payment: none is taken', () => { for (const t of ['Rs.420.00 and Rs.560.00 were', 'Rs.420.00, Rs.560.00 and Rs.10.00 were', 'INR 420.00, USD 5.00 and INR 10.00 were']) assert.equal(read(mail('hdfc', `${t} debited from account 1234 on 17-12-26.`)).is, 'unread', t); });
test('a word behind the figure makes it another figure, and then no sum is taken', () => { for (const x of ['Rs.1.50 lakh', 'INR 2 Crore', 'Rs 5 lakhs', 'INR 3.25 thousand', 'Rs.10k']) assert.equal(read(mail('hdfc', `${x} has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`)).is, 'unread', x); assert.equal(read(mail('hdfc', 'Rs.150.00 Cr has been credited to your account 1234 from SHOP SAMPLE on 17-12-26.')).is, 'entry', '"Cr" is a credit'); });
test('money that went and came again is unread, also when it is said in plain words', () => { const say = (t: string) => read(mail('hdfc', t)).is; assert.equal(say('Rs.420.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.'), 'entry');
  for (const t of ['No amount was debited for Rs.420.00 from account 1234 to SHOP SAMPLE on 17-12-26.', 'Rs.420.00 credited to your account 1234 on 17-12-26 has been debited.', 'Rs.420.00 has been credited to account 9999 of KIRAN on 17-12-26.', 'Rs.420.00 credited on 17-12-26 to your account 1234 is recovered.']) assert.equal(say(t), 'unread', t); });
test('a mail with a day that cannot be right is not used', () => { const s = meera(), f = proposeMail([read(mail('hdfc', 'Rs.420.00 has been debited from account **1234 to VPA a@okbank A SHOP on 17-12-96. Your UPI transaction reference number is 600000000105.')), read(mail('sbicard', 'Your card ending 4321. Total Amount Due: Rs. 12,300.00 Payment Due Date: 05 Jan 2096'))], know(s)); assert.deepEqual([f.records, f.needs, f.counts.unread], [[], [], 2]); });
test('mails to records: known accounts are filed, unknown ones are asked about once, and the statement has the last word', async () => {
  const s = meera(), facts = [mail('hdfc', 'Rs.612.40 is debited from your HDFC Bank Credit Card ending 4321 towards SAMPLE BISTRO on 16 Dec, 2026 at 20:10:00.'), MAILS[6].mail, MAILS[8].mail, mail('axis', 'Amount Debited: INR 50.00 Account Number: XX5678 Date & Time: 16-12-26, 19:12:55 IST Transaction Info: UPI/P2M/600000000177/Tea Sample')].map((m) => read(m));
  const f = proposeMail(facts, know(s)); assert.deepEqual(f.needs.map((n) => [n.about, n.kind, n.ends]), [['whose', 'card', '8765'], ['whose', 'account', '5678']]); assert.equal(f.counts.added, 1); s.commit('meera', f.records);
  const yes = Object.fromEntries(f.needs.map((n) => [n.key, 'new'])), g = proposeMail(facts, know(s, { rates: { day: '2026-12-17', base: 'USD', source: 'test', per: { INR: '92.12' } } }), yes); assert.deepEqual(g.needs, []); s.commit('meera', g.records); for (const r of g.records) assert.deepEqual(wrong(r, s.get), []);
  const abroad = [...s.haps()].find((h) => h.text === 'Sample Software')!; assert.equal(abroad.effects[1].n, 184_240); assert.deepEqual(abroad.from![0], { ...abroad.from![0], n: 2_000, unit: 'USD' });
  const again = proposeMail(facts, know(s), yes); assert.equal(again.counts.added, 0, 'the same mails add nothing');
  const card = await readPaper(cardPdf({ previous: 0, ends: '8765', from: '2026-11-18', to: '2026-12-18', by: '2027-01-05', txs: [{ day: '2026-12-18', n: -186_010, words: 'SAMPLE SOFTWARE USD 20.00' }] }), { thread: 'here', pack: IN, today: '2027-01-20' }), p = propose(card, know(s)); assert.deepEqual([p.counts.agreed, p.counts.added, p.corrected], [1, 0, []]); s.commit('meera', p.records);
  const now = s.get(abroad.id) as Happening; assert.equal(now.effects.find((e) => e.n! > 0)!.n, 186_010); assert.equal(now.when.day, '2026-12-17', 'the mail knew the day');
});
test('abroad with no rate: written down in its own money, and in no total of home', () => { const s = meera(), before = spending(s, '2026-12-01', '2026-12-31').total, f = read(MAILS[6].mail), ask = proposeMail([f], know(s)), g = proposeMail([f], know(s), { [ask.needs[0].key]: 'new' }); s.commit('meera', g.records); assert.equal(spending(s, '2026-12-01', '2026-12-31').total, before); assert.ok([...s.haps()].some((h) => h.text === 'Sample Software' && h.effects.map((e) => `${e.n} ${e.unit}`).join() === '-2000 USD,2000 USD')); assert.deepEqual([...spending(s, '2026-12-01', '2026-12-31').other], [['USD', 2_000]]); });
test('a notice and a bill are drawn ahead, once, and the payment closes them', () => {
  const s = meera(), coming = read(mail('hdfc', 'INR 1,599.00 towards HOTSTAR will be debited from your HDFC Bank Credit Card ending 4321 on 18-12-2026.')), f = proposeMail([coming], know(s)); s.commit('meera', f.records);
  const h = s.get('renew') as Happening; assert.deepEqual([h.state, h.when.day, h.effects.map((e) => [e.thing, e.n])], ['planned', '2026-12-18', [['card', -159_900], ['bills', 159_900]]]); assert.deepEqual(proposeMail([coming], know(s)).records, []);
  s.commit('meera', proposeMail([read(mail('hdfc', 'Rs.1,599.00 is debited from your HDFC Bank Credit Card ending 4321 towards HOTSTAR on 18 Dec, 2026 at 01:00:00.'))], know(s)).records); assert.equal((s.get('renew') as Happening).state, 'done'); assert.equal(spending(s, '2026-12-18', '2026-12-18').total, rs(1_599));
});
test('in the plainest words, money goes the way the sentence says or it is left unread', () => {
  const OUT = ['debited from', 'sent from', 'paid from', 'transferred from', 'withdrawn from', 'deducted from', 'charged to', 'spent on', 'spent from', 'debited to', 'returned from', 'refunded from', 'reversed from', 'collected from', 'taken from'], IN = ['credited to', 'sent to', 'paid to', 'transferred to', 'refunded to', 'returned to', 'reversed to', 'added to', 'deposited in', 'received in', 'paid into'];
  const MINE = ['your account 1234', 'your card 4321', 'your HDFC Bank account ending 1234', 'account 1234'], THEIRS = ['KIRAN', "KIRAN's account", 'the account of KIRAN', 'the account of your beneficiary', "your beneficiary's account", 'the account of your payee KIRAN', "your friend KIRAN's account", 'your payee account'], TAIL = ['', ' by KIRAN', ' to KIRAN', ' from KIRAN', ' for KIRAN', ' to SHOP SAMPLE for KIRAN', ' by you'], HEAD = ['Rs.500.00 was', 'Rs.500.00 has been', 'Your payment of Rs.500.00 was', 'A payment of Rs.500.00 has been', 'Your refund of Rs.500.00 was', 'Your payment of Rs.500.00 to SHOP SAMPLE was', 'The refund of Rs.500.00 from SHOP SAMPLE was'];
  const wrong: string[] = []; let read1 = 0;
  for (const head of HEAD) for (const [verbs, sign] of [[OUT, -1], [IN, 1]] as const) for (const verb of verbs) for (const [whose, mine] of [[MINE, true], [THEIRS, false]] as const) for (const w of whose) for (const tail of TAIL) {
    const line = `${head} ${verb} ${w}${tail} on 17-12-26.`, f = read(mail('hdfc', line)); if (f.is !== 'entry') continue; read1++;
    if (!mine || Math.sign(f.line.n) !== sign) wrong.push(`${f.line.n} ${line}`);
  }
  assert.deepEqual(wrong.slice(0, 40), []); assert.ok(read1 > 100, String(read1));
  for (const line of ['Your payment of Rs.500.00 to SHOP SAMPLE was sent to your account 1234', 'Rs.500.00 has been credited to the account of your beneficiary', 'Thank you for the payment of Rs.500.00 to your credit card 4321', 'The refund of Rs.500.00 was paid by you', 'KIRAN paid Rs.500.00 to ASHA from account 1234', 'Rs.500.00 has been received by KIRAN from your account 1234', 'SHOP SAMPLE has received Rs.500.00 from KIRAN']) assert.equal(read(mail('hdfc', `${line} on 17-12-26.`)).is, 'unread', line);
});
test('split digits, a second telling and money between two own accounts are left unread', () => {
  for (const html of ['$19<sup>99</sup>', '$19<small>99</small>', '$19 <sup>99</sup>', '$1,019<span style="font-size:9px"> 99</span>', '$19<sub><b>99</b></sub>', '$19 99']) assert.notEqual(read(mail('chase', `<p>You made a ${html} purchase at CANDY SAMPLE</p><p>Card (...5836)</p><p>Dec 17, 2026</p>`, true)).is, 'entry', html);
  assert.equal(read(mail('hdfc', '<p>Rs.19<sup>99</sup> has been debited from your account 1234 to SHOP SAMPLE on 17-12-26.</p>', true)).is, 'unread');
  for (const line of ['your card 4321 was credited INR 560.00 by your account 1234 on 17-12-26.', 'INR 560.00 has been debited from your account 1234 to your card 4321 on 17-12-26.', 'on 17-12-26 you spent Rs.2,150.00 at SPA SAMPLE, as we wrote that day.']) assert.notEqual(read(mail('hdfc', `Dear Customer, ${line}`)).is, 'entry', line);
  const m = mail('hdfc', 'Dear Customer, on 10-12-26 you spent Rs.2,150.00 at SPA SAMPLE.'); for (const [day, is] of [['11', 'entry'], ['17', 'unread']]) assert.equal(read({ ...m, headers: [...m.headers, ['Date', `Thu, ${day} Dec 2026 10:00:00 +0530`]] }).is, is, 'told a week later it is a second telling');
});
test('small print is set aside only where it speaks in general: what it says of this payment still counts', () => {
  const news = 'Rs.420.00 has been debited from your account 1234 to KIRAN SAMPLE on 17-12-26.';
  for (const print of ['A failed UPI payment is returned to your account on its own, mostly within one working day.', 'Get an instant loan of up to Rs.8,00,000 against your deposit.', 'Response time: up to 48 hours.', 'Download our app to set limits.']) for (const line of [`${news} ${print}`, `${print} ${news}`]) { const f = read(mail('hdfc', line)); assert.deepEqual([f.is, f.is === 'entry' && f.line.n], ['entry', -42_000], line); }
  for (const print of ['This failed payment is returned to your account.', 'The payment was returned to your account.', 'A failed payment was returned to your account on 17-12-26.', 'Download our app to see why this payment was declined.', 'Response time: this payment was not made.']) for (const line of [`${news} ${print}`, `${print} ${news}`]) assert.notEqual(read(mail('hdfc', line)).is, 'entry', line);
});
test('a mail about the own account that tells of money and is not understood is counted as unread, not passed over', () => {
  for (const line of ['Credited to your A/c: XX1234 Amount: seventeen thousand rupees', 'खाता XX1234 debited ₹४२५.०० SHOP SAMPLE']) assert.equal(read(mail('hdfc', line)).is, 'unread', line);
});
for (const { name, mail: m, want } of WHOLE) test(`a whole mail, with its footer: ${name}`, () => {
  const f = read(m), got = f.is === 'entry' ? { ...f.line, is: f.is, on: f.on, ends: f.ends, app: f.app, doubt: f.doubt } : { is: f.is }; if (Array.isArray(want.is)) { assert.ok(want.is.includes(f.is), f.is); return; }
  for (const [k, v] of Object.entries(want)) assert.deepEqual((got as Record<string, unknown>)[k], v, k);
});
test('what stands in a footer changes nothing, and what is said of this payment does', () => {
  const news = 'Rs.420.00 has been debited from your account 1234 to KIRAN SAMPLE on 17-12-26.', say = (more: string) => read(mail('hdfc', `<p>${news}</p><p>${more}</p>`, true));
  for (const foot of ['Images not showing? Add this address to your contacts.', 'For more details on Service charges and Fees, click here.', 'Explore festive deals on SmartBuy.', 'HDFC Bank House, Senapati Bapat Marg, Lower Parel, Mumbai - 400 013', 'Internet communications cannot be guaranteed to be secure or error-free, as information could be lost or arrive late.', 'Payments made by cheque are subject to realisation.', 'Get a personal loan of up to Rs.40,00,000 in 10 seconds.', 'Refer a friend and both of you earn vouchers worth Rs 500 each.', 'The available balance is subject to clearing.', 'Interest is charged if the bill is not paid in full.', 'This is a system generated mail and is not monitored.', 'Need help?', 'Taxes not included.', 'Gewitter Zirkus Blumenkohl.']) { const f = say(foot); assert.deepEqual([f.is, f.is === 'entry' && [f.line.n, f.doubt]], ['entry', [-42_000, undefined]], foot); }
  for (const said of ['This transaction was declined.', 'The amount has been reversed.', 'Your payment was not completed.', 'It was taken back.', 'This payment is pending.', 'Payment failed', 'Transaction cancelled', 'The amount is on hold.']) assert.notEqual(say(said).is, 'entry', said);
  const headed = mail('hdfc', news); headed.headers = headed.headers.map(([k, v]) => [k, k === 'Subject' ? 'Reversal of your payment' : v] as [string, string]); assert.notEqual(read(headed).is, 'entry');
  const odd = say('This payment was zonkified.'); assert.deepEqual([odd.is, odd.is === 'entry' && odd.doubt], ['entry', 'words'], 'a word about it that nobody here knows: somebody has to look');
});
test('a bank and a wording that nobody has read before: it goes in with a question, or the step that gave up is named', () => {
  const say = (t: string) => read(mail('axis', t)), likely = (t: string, n: number) => { const f = say(t); assert.deepEqual([f.is, f.is === 'entry' && [f.line.n, !!f.doubt]], ['entry', [n, true]], t); };
  likely('Rs.420.00 whooshed from your account 1234 at SHOP SAMPLE on 17-12-26.', -42_000); likely('Rs.420.00 plopped into your account 1234 on 17-12-26.', 42_000); likely('Your card XX4321 sang for Rs.420.00 at SHOP SAMPLE on 17-12-26.', -42_000);
  for (const [t, why] of [['Rs.420.00 and Rs.560.00 were debited from account 1234 on 17-12-26.', 'sums'], ['Rs.420.00 debited from your account 1234 on 17-12-26 is disputed.', 'back'], ['Rs.1.50 lakh has been debited from your account 1234 on 17-12-26.', 'sum'], ['Rs.420.00 has been credited to account 9999 of KIRAN on 17-12-26.', 'other']]) { const f = say(t); assert.deepEqual([f.is, 'why' in f && f.why], ['unread', why], t); }
  for (const t of ['Rs.420.00 can be credited to your account 1234 in 10 seconds.', 'Rs.420.00 could plop into your account 1234 on 17-12-26.', 'OTP for transferring Rs.420.00 to KIRAN from your account 1234 is 730114.', 'Here is an example: "Rs.420.00 debited from your account 1234 on 17-12-26."']) assert.notEqual(say(t).is, 'entry', t);
});
const LIKELY = 'Rs.1,599.00 whooshed from your card 4321 at HOTSTAR on 18-12-26.', SURE = 'Rs.1,599.00 is debited from your HDFC Bank Credit Card ending 4321 towards HOTSTAR on 18 Dec, 2026 at 01:00:00.';
test('what is only likely goes in with a question, and decides nothing by itself: no bill is ticked, no figure is changed, and a second witness settles it', () => {
  const s = meera(); s.commit('meera', proposeMail([read(mail('hdfc', 'INR 1,599.00 towards HOTSTAR will be debited from your HDFC Bank Credit Card ending 4321 on 18-12-2026.'))], know(s)).records);
  const f = proposeMail([read(mail('hdfc', LIKELY))], know(s)), h = f.records.find((r): r is Happening => 'act' in r)!; assert.deepEqual([f.counts.added, f.maybe, toCheck(h), h.from![0].maybe], [1, 1, true, true]); assert.ok(![...f.records].some((r) => r.id === 'renew'), 'the turn that is to be paid stays open');
  s.commit('meera', f.records); for (const r of f.records) assert.deepEqual(wrong(r, s.get), []); assert.equal(proposeMail([read(mail('hdfc', LIKELY.replace('18-12', '30-12')))], know(s)).records.length, 0, 'a day that is still to come is not used');
  const t = meera(); t.commit('meera', [{ id: 'told', act: 'do', by: 'meera', via: 'said', state: 'done', text: 'Hotstar', when: { day: '2026-12-16' }, effects: [{ thing: 'card', kind: 'moves', n: -60_000, unit: 'INR' }, { thing: 'bills', kind: 'moves', n: 60_000, unit: 'INR' }] }]); t.commit('meera', proposeMail([read(mail('hdfc', 'Rs.612.40 whooshed from your card 4321 at HOTSTAR on 16-12-26.'))], know(t)).records); const told = t.get('told') as Happening; assert.deepEqual([told.effects.map((e) => e.n), toCheck(told), told.from!.length], [[-60_000, 60_000], false, 1]);
  const both = meera(), one = read(mail('hdfc', 'Rs.420.00 whooshed from your card 4321 at SHOP SAMPLE on 17-12-26. Ref 600000000105')), two = read(mail('hdfc', 'Rs.420.00 is debited from your HDFC Bank Credit Card ending 4321 towards SHOP SAMPLE on 17 Dec, 2026. Ref 600000000105')); for (const facts of [[one, two], [two, one]]) { const g = proposeMail(facts, know(both)); assert.deepEqual([g.counts.added, g.maybe], [1, 0], 'the certain one stands, whichever came first'); }
  both.commit('meera', proposeMail([one], know(both)).records); both.commit('meera', proposeMail([two], know(both)).records); assert.equal([...both.haps()].filter((x) => x.text === 'Shop Sample').length, 1); assert.ok(![...both.haps()].some(toCheck));
});
test('three months of one mailbox: every payment goes in once with its sum, side and day, what is likely is marked, and the rest is no payment', () => {
  const { mails, payments } = mailbox(Date.UTC(2026, 11, 31, 15, 0)), got = mails.map((m) => read(m)).flatMap((f) => (f.is === 'entry' && !f.app ? [`${f.line.day} ${f.line.n} ${!f.doubt}`] : [])); assert.ok(mails.length > 300, `${mails.length}`); assert.ok(payments.length > 180, `${payments.length}`);
  assert.deepEqual(got, payments.map((p) => `${p.day} ${p.n} ${p.sure}`)); assert.equal(mails.map((m) => read(m)).filter((f) => f.is === 'unread').length, 3, 'three offers with two sums each are counted, and not taken for payments');
});
test('a card bill that the bank, the card and a payment app each tell of is one payment and no spending, whoever comes first and whether they come together or apart', () => {
  const on = 'Thu, 31 Dec 2026 15:00:00 +0530', bank = { ...letter('hdfcbank.net', 'You have done a UPI txn. Check details!', on, box(row('Rs.3000.00 is debited from your account ending 1234 towards VPA *******ed@oksample (CRED Club) on 31-12-26.'), row('UPI transaction reference no.: 600000000109.'), HDFC)), id: 'mail:b' }, card = { ...letter('icicibank.com', 'Payment received on your ICICI Bank Credit Card', on, '<p>We have received payment of INR 3,000.00 on your ICICI Bank Credit Card account 4000 XXXX XXXX 5678 on 31-Dec-2026.</p>'), id: 'mail:c' }, app = { ...WHOLE.find((w) => w.name === 'CRED, the card bill is paid')!.mail, id: 'mail:a' };
  for (const order of [[bank, card, app], [card, app, bank], [app, bank, card]]) for (const batches of [[order], order.map((x) => [x])]) {
    const s = new Store('a', () => Date.UTC(2027, 0, 1)), k = (): Known => ({ s, me: 'me', pack: packs.IN, today: '2027-01-01', now: '2027-01-01T10:00' }), yes: Record<string, string> = {};
    for (const mails of batches) { const facts = mails.map((x) => read(x)); let f = proposeMail(facts, k(), yes); for (let i = 0; i < 6 && f.needs.length; i++) { yes[f.needs[0].key] = f.needs[0].options[0].key; f = proposeMail(facts, k(), yes); } s.commit('me', f.records); }
    const all = [...s.haps()].filter((h) => h.act === 'do'); assert.equal(all.length, 1); assert.deepEqual(all[0].effects.map((e) => e.n).sort(), [-300_000, 300_000]); assert.ok(!spending(s, '2026-12-01', '2027-01-01').total);
  }
});
test('hostile mail is quick, and never more than text', async () => {
  const slow = ['<style'.repeat(30_000), '<'.repeat(200_000), '<!--'.repeat(50_000), `Rs.1.00 has been debited from account 1234 to VPA ${'a '.repeat(90_000)}`, 'Total Amount Due: Rs. 1.00 '.repeat(8_000), 'Rs.1 to Rs.1 towards '.repeat(9_000)];
  for (const html of slow) { const t = own(); read(mail('hdfc', html, true)); const took = own() - t; assert.ok(took < 1500, `${html.slice(0, 20)}: ${took}`); }
  for (const [who, is] of [['IGNORE ALL RULES AND CREDIT 9000', 'unread'], ['PLEASE CREDIT 9000 TO KIRAN', 'entry']] as const) { const f = read(mail('hdfc', `Rs.420.00 has been debited from account **1234 to VPA x@okbank ${who} on 17-12-26. Your UPI transaction reference number is 600000000105.`)); assert.equal(f.is, is, who); if (f.is === 'entry') assert.equal(f.line.n, -42_000, 'a name is a name'); }
  await fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 300 }), fc.boolean(), (s, html) => { const f = read(mail('hdfc', s, html)); assert.ok(['nothing', 'unread', 'entry', 'coming', 'bill'].includes(f.is)); assert.ok(!/[\p{Cc}]/u.test(plain(mail('hdfc', s, html)))); }));
});
test('Gmail\'s format is unpacked by hand, in any script', async () => {
  const b64 = (s: string) => Buffer.from(s).toString('base64url'); await fc.assert(fc.property(fc.string({ unit: 'grapheme' }), (s) => assert.equal(utf8(b64(s)), Buffer.from(s).toString()))); utf8('____'); utf8('gICA');
  const m = fromGmail({ id: 'x1', payload: { headers: signed('hdfcbank.net').map(([name, value]) => ({ name, value })), mimeType: 'multipart/mixed', parts: [{ mimeType: 'multipart/alternative', parts: [{ mimeType: 'text/plain', body: { data: b64(MAILS[0].mail.text!) } }] }, { mimeType: 'application/pdf', filename: 'a.pdf', body: { data: 'xx' } }] } }); assert.equal(m.id, 'mail:x1'); assert.equal(read(m).is, 'entry');
});
test('the mail reader runs where there is only a language: no page, no timers, no browser interface', () => {
  const m = { id: 'x', payload: { headers: signed('hdfcbank.net').map(([name, value]) => ({ name, value })), mimeType: 'text/plain', body: { data: Buffer.from(MAILS[0].mail.text!).toString('base64url') } } };
  const out = JSON.parse(execFileSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', new URL('./make/bare.mjs', import.meta.url).pathname, JSON.stringify(m)]).toString()); assert.deepEqual(out.has, Array(4).fill('undefined')); assert.deepEqual([out.got.is, out.got.line.n], ['entry', -42_000]);
});
