// The search for a secret before a sentence leaves the device (src/secrets.ts), attacked: what has to stop, and what must never be stopped by mistake. Every secret here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { blank, inDoubt, keptNone, luhn, names, saidAgain, sealed, secret, type SealedKind, verhoeff } from '../src/secrets.ts';
import { own } from '../../../tools/safe/own-time.ts';

/** Each sentence with its secret in brackets. Nothing in brackets may be left when the secret is taken out. */
const cut = (s: string): { said: string; parts: string[] } => ({ said: s.replace(/[[\]]/g, ''), parts: [...s.matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]) });
const gone = (rows: string, sure?: boolean, kind?: SealedKind): number => {
  const all = rows.trim().split('\n').map((l) => l.replaceAll('\\n', '\n')); for (const row of all) {
    const { said, parts } = cut(row), hit = sealed(said), left = hit.reduce((t, h) => t.replaceAll(h.text, '•'), said); assert.ok(parts.length && hit.length, `missed: ${JSON.stringify(said)}`);
    for (const p of parts) assert.ok(!left.includes(p), `left: ${JSON.stringify(said)} -> ${JSON.stringify(hit)}`); assert.equal(sealed(blank(said)).length, 0, said); for (const p of parts) assert.ok(!blank(said).includes(p), blank(said));
    if (sure !== undefined) assert.equal(!inDoubt(said), sure, `${JSON.stringify(said)} ${JSON.stringify(hit)}`); if (kind) assert.equal(hit[0].kind, kind, said);
  } return all.length;
};

test('a number that opens something is stopped for certain, wherever it stands and however it is split or said', () => {
  const n = gone(`PIN [4471]
4471 is the atm pin, dont tell ravi
the pin for my hdfc card is [44 71]
my pin is [four four seven one]
mera pin [4471] hai
otp is [482913]
[482913] is the otp for swigy
482913 is your verification code
one time password is [482913] valid for 10 min
kotak mpin [1122]
tpin [220011]
cvv [123]
cvv is [three zero nine]
the cvv on my card is [407]
pin: [4-4-7-1]
pin [4.4.7.1]
pin is [4,4,7,1]
pin - [4471]
pin no. [4471]
PIN([4471])
pin # [4471]
use [4471] as pin for the upi app
type [4821] as my PIN each mornin
Tell the family that the PIN is [4471]
atm pin code [447100]
my pin code is [4471]
passcode [90210]
my ipad passcode [double four seven one]
otp [four eight two nine one three]
pin is [forty four seventy one]
my pin is [ten thirty]
my new upi pin is [991823] dont tell anyone
changed my pin to [4471]
the pin for the sbi card which ravi uses is [4471]
the code is [771903]
use code [482913] to log in to hdfc
card pin [4471] cvv [407]
sim pin [0000]
amma's atm pin is [4471]
char char saat ek
atm pin\\n[4471]
buy milk\\ncall amma\\natm pin [4471]\\npay rent
1. pay rent\\n2. card pin [4471]\\n3. buy milk 2
my pin is [4471], no wait, [4417]`.replace('4471 is the', '[4471] is the').replace('\n482913 is your', '\n[482913] is your').replace('char char saat ek\n', 'pin [char char saat ek]\n'), true, undefined); assert.ok(n > 40);
});
test('the code of a door or a locker is the code of a lock, which has a place of its own', () => {
  gone(`my locker code is [4471]
door code [8820]
gate code changed to [9917]
alarm code [4402], show amma
code for the main door is [7719]
the code for the society gate is [2210]
bike lock combination [4471]
the safe code: [44 71 02]
safe combination is [12-24-36]
building entry code [B7K9]
door code is [44A1]
my locker opens with [4471]
[4471] = locker code
locker code\\n[4471]
1. locker code\\n2. [4471]`, true, 'lock');
  assert.equal(sealed('the safe code: 44 71 02')[0].as, '447102'); assert.equal(sealed('locker code is four four seven one')[0].as, '4471'); assert.equal(sealed('the code of my locker for the bank card is 4471')[0].kind, 'code', 'beside a card it is no lock');
});
test('a password is stopped by its name and by how it looks', () => {
  const n = gone(`my wifi is [monsoon2028]
netflix password: [Blue#Moon9]
netbanking password is [Rose!77]
my password is [hunter2]
gmail password changed to [Kettle_99]
change the netflix password to [Kettle_99]
wifi password [monsoon2028]
wifi pass: [monsoon2028]
passwrd is [monsoon2028]
pasword for irctc is [Train@2028]
[monsoon2028] is the wifi password
[Rose!77] is my netbanking password
netflix pw [Hall#Way22]
gmail pwd= [hallway22]
mera password [hallway22] hai
wifi password [12345678]
the password to the laptop is [meera@91]
api key [sk_live_abcdefghijklmnop12]
[ghp_abcdefghijklmnopqrstuvwxyz0123456789]
keep [sk-proj-abcdEFGH1234567890abcd] somewhere
backup code [8820-4471]
wifi password\\n[monsoon2028]
2. wifi password [monsoon2028]`, true, 'password'); assert.ok(n > 20);
});
test('plain words that may be one are asked about, and so is a number that nothing says more about', () => {
  gone(`the wifi password is [purple kettle seven]
wifi password [purplekettle]
password is [hunter]
[purplekettle] is my wifi password
wifi is [purplekettle]
the wifi up at the cabin is [purple otter sandwich] all one word no caps
the wifi password. it is [blarg zeep]
My wifi password. Its [blarg zeep].
wifi password\\n[blarg zeep]
my memorable word is [tiger]
mothers maiden name is [Rao]
pin i use [4471]
irctc login meera_r / [Trainpass@1]
otp aaya [482913]
atm pin [12:45]
[4471] atm pin
the garage keypad is [seven three oh nine]
the number for the cash machine is [sixty three oh nine]
[8 3 5 1] thats what i type at the door
[ocean ladder velvet amber tunnel pistol garden orbit canvas ribbon lemon stove]`, false);
  gone('my seed phrase is [ocean ladder velvet amber tunnel pistol garden orbit canvas ribbon lemon stove]\nrecovery words: 1. [ocean 2. ladder 3. velvet 4. amber 5. tunnel 6. pistol 7. garden 8. orbit 9. canvas 10. ribbon 11. lemon 12. stove]', true, 'password');
});
test('a password is asked about wherever its name stands, and the words in question are the right ones', () => {
  const n = gone(`for the portal it is [blarg zeep], that is the password
for the portal it is [blarg zeep], password I mean
for the portal it is [blarg zeep] - the password
it's [blarg zeep] for the portal, password
[blarg zeep] for the portal, the password
[blarg zeep]. That is the password for the portal
[blarg zeep], that's the password
remember [blarg zeep] for the portal password
keep [purple kettle seven] as password for the school site
I use [blarg zeep] as password for the portal
use [purplekettle] as the password
[blarg zeep] as the portal password
portal password, [blarg zeep]
My wifi password, [purplekettle].
buy milk. for the portal it is [blarg zeep], that is the password`, false, 'password'); assert.equal(n, 15);
  for (const s of ['for the portal it is blarg zeep, that is the password', "it's blarg zeep for the portal, password"]) assert.deepEqual(sealed(s).map((h) => h.text), ['blarg zeep'], s);
});
test('a word as sites ask for it is asked about by its shape', () => {
  assert.equal(gone(`for the portal it is [Tr0ub4dor&3]
the school site: [Blue#Moon9]
[Train@2028x!] for irctc
for irctc it is [Train@2028]
meera / [Kettle99+Blue]
note [aB3$efgh]`, false, 'password'), 6);
});
test('the number of a card and of a paper is known by its shape or beside its word', () => {
  for (const [kind, rows] of [['card', `my card is [4111 1111 1111 1111]
[4111-1111-1111-1111] exp 09/29
card no [5555.5555.5555.4444]
amex [3782 822463 10005]
pay with [4111111111111111] today
[four one one one one one one one one one one one one one one one]
pay 500 to [4111 1111 1111 1111] by friday
3 sets then [4111 1111 1111 1111] 2 more`], ['aadhaar', 'my aadhaar is [2345 6789 0124]\naadhar [234567890124]\n[2345-6789-0124] is ammas adhar'], ['pan', `my pan is [ABCPE1234F]
[abcpe1234f]
[A B C P E 1 2 3 4 F]
pan [abcde 1234 f]
Pan: [ABCPE 1234 F]`], ['gst', 'gst [29ABCPE1234F1Z5]'], ['passport', 'passport no [M1234567]\nmy passport is [M 1234567]\n[Z7654321] is my passport'], ['voter', 'voter id [ABC1234567]'], ['tax', 'ssn [123-45-6789]\n[123-45-6789]\nmy social security number is [123 45 6789]']] as [SealedKind, string][]) gone(rows, true, kind);
  gone('[2345 6789 0124]\nnote [234567890124] for later\norder [4111 1111 1111 1111]', false); assert.equal(sealed('A B C P E 1 2 3 4 F')[0].as, 'ABCPE1234F');
});
test('a card with a slip in it is asked about, and an order that only looks like one', () => { gone('my card number is [4111 1111 1111 1112]\nvisa [4111-1111-1111-1112]\norder [4111 1111 1111 1111]', false); });
test('a digit of any script, and what nobody sees between two of them, hides nothing', () => {
  for (const zero of [0x30, 0x966, 0x9e6, 0x660, 0x6f0, 0xff10, 0x1d7ce, 0x1fbf0]) for (const gap of ['', '\u200b', '\u00ad', '\u2060', ' ', '\u00a0', '\u2009', '-', '\u2011', '·', '. ']) for (const [before, digits] of [['my pin is ', '4471'], ['otp ', '482913'], ['', '4111111111111111'], ['aadhaar ', '234567890124']]) {
    const s = before + [...digits].map((d) => String.fromCodePoint(zero + +d)).join(gap), hit = sealed(s); assert.ok(hit.length, JSON.stringify(s)); assert.equal(blank(s), `${before}•••`, JSON.stringify(s)); assert.equal(hit[0].as ?? hit[0].text, digits);
  }
  for (const s of ['p\u200bin 4471', 'pass\u00adword Rose!77', 'pin\t4471', 'pin\u20284471', 'ＰＩＮ 4471']) assert.ok(sealed(s).length, JSON.stringify(s));
});

const ORDINARY = `64.1 on the scale, posted the card for Meera
pin board 250
pin board 1250
reset my gmail password tomorrow
ask the bank for a new PIN by 4
PIN code 560038
my pin code is 560 038
discount code DIWALI20
coupon code SAVE500 on myntra
zip 94110
the pin is bent
buy a birthday card, 250
weight 71.2
weights 64.2, 65.1, 64.8, 63.9, 65.2
error code 404
error code: 5003
pick up the parcel, order 4471
door code changed, ask Ravi
change the wifi password\\nbuy milk 2
1. pay rent 12000\\n2. change the wifi password\\n3. buy milk 2
pin the photos up at 9
Pin the 3 photos on Friday at 6 pm
Remind me to pin the message in the group at 10:30
bowling with Kiran at 7 pm, ten pin
the locker code is with Asha, call her at 5 pm
the locker code is with Asha, call her at 16:30
change my atm pin at 10:30
new debit card came, set pin at atm by 20 dec
withdraw 5000, pin forgotten
paid 5000 to the bank, new pin on friday
card pin blocked after 3 tries
Amma forgot her PIN before the plumbers arrive
safety pin 250
hair pins 120
call the plumber 98450 12345
send otp to 98450 12345
share otp with zepto guy, order 220
the otp did not come
bank asked for otp, said no
rent 28,000 and 1,20,000
due 2026-12-17 10:30
milk 1200, bread 1500, 1800 for rice
BP 120/80
hba1c 6.1 in march 2027
my wifi is down since 4
wifi bill 1200 paid
wifi is slow again
the wifi is 300 mbps
wifi: call the company
wifi router TP-Link AX1500 for 2300
what is the wifi password
wifi ka password kya hai
password bhool gaya
this is my new password manager
the password expired, reset it by friday
password reset for irctc on 12 may
hotstar password shared with 4 people
password needs 8 characters and one number
passwords are a pain
tell amma her password works now
login to the bank at 5
login page is broken
log in to irctc and book 2 tickets
passport renewal on 14
passport office at 1030, token 4471
passport valid till 2031
pan card for amma, apply by march
frying pan 1499
my aadhaar card is lost
aadhaar update at 11, take 2 photos
card bill 4500 due on 5
credit card payment 23,450 by 18th
card ending 4471 bill due
upi ref 234567890124
utr 612345678901
tracking 7489 3821 7760
account 50100234567890
the dress code is black
source code review at 4
country code is 91
hsn code 8471
code review for 2 hours
gym at 7, locker 214
bank locker rent 3500 due
locker rent is 3500
gate is 4500 for the repair
door bell 450
alarm at 0630
lunch 400
emi 12500 on the 5th
flight 6E 2134 at 1840
train 12627 pnr 4512345678
sent Ravi 5000 for the safe
security deposit 45000
security code changed by the society
memorable day with the kids
secret santa gift 500
backup photos tonight
buy seed for the garden 200
born 12/05/1990
iPhone15 for 72000
walked 10000 steps, slept 7 hours
met Oyelaran, McDonald and DeSouza at 7
rents 1200 a month
sip 5000 on 5 10 15 20
one two three testing
two two rupees
call Ravi for the wifi password
ask Kiran for the gate password
call the bank, forgot the password
keep Friday free for the password reset
remember the wifi password
note Asha has the wifi password
I use Bitwarden as password manager
it is raining. the password is wrong
buy milk, change the password
Ravi called, password reset is done
meet Asha at the bank for the password
pay Netflix, password later
paid 500 for Netflix, the password is with Kiran
dinner with Kiran@7pm
Invoice#A2204 is paid
mail Meera.Rao2@example.org
see https://example.org/Trip?Day=2&Place=Goa7
#GoaTrip2027
lift 60 kg 8 8 6 5 reps
seats 14 15 16 17
sizes 34 36 38 40
password
pin`.split('\n').map((l) => l.replaceAll('\\n', '\n'));
test('an everyday sentence is neither stopped nor asked about', () => { assert.ok(ORDINARY.length > 100); for (const s of ORDINARY) { assert.deepEqual(sealed(s), [], JSON.stringify(s)); assert.equal(blank(s), s); } });

test('and none of the sentences that were written to mislead it', () => { const all = readFileSync(new URL('../../../evals/masking/ordinary.txt', import.meta.url), 'utf8').trim().split('\n'); assert.ok(all.length > 200, `${all.length}`); for (const s of all) assert.deepEqual(sealed(s), [], s); });

const digit = fc.constantFrom(...'0123456789'), figures = (min: number, max: number) => fc.array(digit, { minLength: min, maxLength: max }).map((d) => d.join('')), split = (s: string, gaps: string[]) => [...s].map((c, i) => c + (i < s.length - 1 ? gaps[i % gaps.length] : '')).join('');
test('any number with the check digit of a card is stopped, split by any mix of spaces, dashes and dots', async () => {
  const card = figures(12, 18).map((d) => d + [...'0123456789'].find((c) => luhn(d + c))!), gaps = fc.array(fc.constantFrom('', '', '', ' ', '-', '.', ' - ', '  '), { minLength: 1, maxLength: 19 });
  await fc.assert(fc.property(card, gaps, fc.constantFrom('', 'my card is ', 'pay with ', 'note: '), fc.constantFrom('', ' today', ', thanks', '.'), (n, g, a, b) => { const s = `${a}${split(n, g)}${b}`; assert.ok(sealed(s).length, s); assert.doesNotMatch(blank(s), /\d/, s); }), { numRuns: 3000 });
});
test('any four to six figures behind "my pin is" are stopped, in figures or in words', async () => {
  const words = 'zero one two three four five six seven eight nine'.split(' ');
  await fc.assert(fc.property(figures(4, 6), fc.array(fc.constantFrom('', ' ', '-', '.'), { minLength: 1, maxLength: 5 }), fc.constantFrom('my pin is ', 'My PIN is: ', 'pin ', 'the otp is '), fc.constantFrom('', ' ok', ', dont tell', '\nbuy milk 2', ' 98450 12345'), fc.boolean(), (n, g, a, b, said) => { const s = a + (said ? [...n].map((c) => words[+c]).join(' ') : split(n, g)) + b; assert.ok(!inDoubt(s) && sealed(s).length, s); assert.ok(!blank(s).replace(/ 98450.*/, '').slice(a.length).includes(n), blank(s)); if (!said && b !== ' 98450 12345') assert.ok(blank(s).startsWith(`${a}•••`), `${s} -> ${blank(s)}`); }), { numRuns: 3000 });
});
test('a sentence with no word for a secret and none of these shapes is never stopped', async () => {
  const word = fc.constantFrom(...'call pay buy milk Amma Kiran Divya dentist school rent lunch 400 1200 28,000 12.5 at 5 pm 10:30 on Friday tomorrow remind me to with for the a and paid ₹350 kg walk book tickets 2 3 mummy ko dena hai gym yoga 45 min medicine tablet after dinner 21 Dec 2026 Lakeview (urgent) note: haircut?'.split(' '));
  await fc.assert(fc.property(fc.array(word, { minLength: 1, maxLength: 11 }), fc.constantFrom(' ', '\n'), (w, gap) => { const s = w.join(gap); if (/(?:^|\s)\d(?:\s\d){3}/.test(s)) return; assert.deepEqual(sealed(s).filter((h) => !/^[\d\s.,-]+$/.test(h.text) || h.text.replace(/\D/g, '').length < 12), [], s); }), { numRuns: 3000 });
});
test('no page of anything keeps it busy', () => {
  const pieces = ['pin ', 'password ', 'password is ', '1 ', '1234 ', 'four four ', 'double ', 'a', 'A1', 'A 1 ', '1-', ' ', '\n', '1\n', 'pin\n', 'wifi password\n', 'the my ', 'is ', 'pin the my is ', 'code of a b c ', '4111 1111 1111 1112 ', '12:45 ', 'atm ', 'the new one is password ', 'password changed to the ', 'aB', 'x=', '(', '–', '•', '.', '\u200b', '１', 'passport ', 'pan a', 'sk-', 'eyJ', '-----BEGIN PRIVATE KEY', '0123456789abcdef', 'ocean 1. ', 'memorable word ', 'code for the house '];
  for (const p of pieces) for (const end of ['', 'x', ' pin 4']) { const s = p.repeat(1200 / p.length + 1).slice(0, 1200) + end; let took = 1e9; for (let i = 0; i < 4 && took > 15; i++) { const from = own(); sealed(s); took = Math.min(took, own() - from); } assert.ok(took <= 15, `${took.toFixed(1)} ms for ${JSON.stringify(p)}`); }
});

test('what is certain stays a secret whatever was touched, and a doubt that was looked at is none any more, but for a word that did not stand there', () => {
  assert.equal(secret('my pin is 4471', 'my pin is 4471').length, 1); assert.deepEqual(secret('my memorable word is tiger', 'my memorable word is tiger'), []); assert.equal(secret('my memorable word is zebra', 'my memorable word is tiger').length, 1);
  assert.equal(blank('my memorable word is tiger', 'my memorable word is tiger'), 'my memorable word is tiger'); assert.equal(inDoubt('pin 4471 and my memorable word is tiger'), undefined, 'where one is certain nothing is asked');
});
test('the words in question are marked, and wait when they are said again by themselves', () => {
  const asked = inDoubt('the wifi password is blarg zeep, tell Asha')!; assert.equal(asked.map((m) => m.text).join(''), 'the wifi password is blarg zeep, tell Asha'); assert.deepEqual(asked.filter((m) => m.is).map((m) => m.text), ['blarg zeep']);
  for (const s of ['blarg zeep', 'I said Zeep', 'bl\u200barg']) assert.ok(saidAgain(s, [asked])?.some((m) => m.is), s); for (const s of ['tell Asha', 'buy milk']) assert.equal(saidAgain(s, [asked]), undefined, s); assert.equal(saidAgain('blarg', []), undefined);
});
test('whether anything of it stands on record is looked at in the record', () => {
  assert.ok(keptNone('my pin is 4471', ['my pin is •••', 'buy milk'])); for (const s of ['my pin is 4471', '4471', 'note 4471 for later', '４４７１', 'otp 9921']) assert.ok(!keptNone('my pin is 4471', [s]), s);
});
test('whether a sentence names a secret at all', () => { for (const s of ['my password is', 'the card pin', 'otp', 'locker code']) assert.ok(names(s), s); for (const s of ['buy milk', 'spinning class', 'the wifi is slow', 'opinion']) assert.ok(!names(s), s); });
test('the check digit of Aadhaar notices every wrong figure and every two that changed places', () => {
  const good = '234567890124'; assert.ok(verhoeff(good)); for (let i = 0; i < 12; i++) for (const d of '0123456789') if (d !== good[i]) assert.ok(!verhoeff(good.slice(0, i) + d + good.slice(i + 1))); for (let i = 0; i < 11; i++) if (good[i] !== good[i + 1]) assert.ok(!verhoeff(good.slice(0, i) + good[i + 1] + good[i] + good.slice(i + 2)));
  for (const s of ['call the plumber on 919845012340', 'upi 234567890124', 'rent goes to a/c 234567890124']) assert.deepEqual(sealed(s), [], s);
});
