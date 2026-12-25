// Signs that nobody sees, and letters that only look like Latin ones: what they may not do to a name, a place or a number.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { inDoubt, leaks, Mask, sealed, secret } from '../src/mask.ts';
import { verhoeff } from '../src/sealed.ts';

const me = { people: [{ id: 'p1', name: 'Kiran Shah', is: 'husband' }, { id: 'p2', name: 'Divya' }], places: ['Lakeview Residency'], name: 'Meera' } as never;
const SIGNS = ['\u200b', '\u200c', '\u200e', '\u2060', '\u2063', '\u00ad', '\ufeff', '\u{e0020}'], MORE = ['\u200d', '\ufe0f', '\u034f', '\uffa0', '\u3164', '\u061c', '\u180e'];
const show = (s: string) => [...s].map((c) => (/[ -~]/.test(c) ? c : `<${c.codePointAt(0)!.toString(16)}>`)).join('');
test('a sign that nobody sees parts no name and no place, and the sentence comes back as typed', () => {
  for (const u of [...SIGNS, ...MORE]) for (const [s, left] of [[`dinner with Ki${u}ran at eight`, /ran|ki/i], [`ask Div${u}ya about it`, /div|ya\b/i], [`meet at Lake${u}view Residency`, /lake|view|resid/i], [`call Ki${u}ran on 98450 12345`, /ran|984|123/i], [`ask K${u}i${u}r${u}a${u}n`, /[iran]\d?$/], [`Kiran${u}Shah owes me 500`, /kiran|shah/i], [`D${u}ivya's cake`, /ivya/i]] as const) {
    const m = new Mask(me), t = m.hide(s); assert.doesNotMatch(t.replace(/PLACE|PHONE/g, ''), left, `${show(s)} -> ${show(t)}`); assert.deepEqual(leaks(t, me), [], show(t)); const back = m.show(t); assert.equal(back.text, s, `${show(s)} -> ${show(back.text)}`); assert.deepEqual(back.bad, []);
  }
});
test('what is hidden comes back as typed, whatever stands beside the stand-in', () => {
  for (const u of [...SIGNS, ...MORE]) for (const s of [`N2${u}`, `${u}N2`, `P1${u}2`, `P1${u}2 and P12`, `N2${u}Divya`, `Divya${u}`, `Divya${u}5`, `${u}Divya`, `P1${u}Divya, 98450 12345`, `x${u}P1`]) { const m = new Mask(me), t = m.hide(s), back = m.show(t); assert.equal(back.text, s, `${show(s)} -> ${show(t)} -> ${show(back.text)}`); assert.deepEqual(back.bad, []); assert.doesNotMatch(t, /divya/i); }
});
test('a PAN in letters that only look Latin is stopped, and other words in those letters are not', () => {
  for (const s of ['renew АВСРЕ1234F tomorrow', 'renew ΑΒCPΕ1234F tomorrow', 'renew авсре1234f', 'renew АВСРЕ 1234 F', 'А В С Р Е 1 2 3 4 F', '27АВСРЕ1234F1Z5']) assert.ok(sealed(s).some((h) => h.kind === 'pan' || h.kind === 'gst'), s);
  assert.deepEqual(sealed('встреча в 1030 у Анны'), []); assert.deepEqual(sealed('Κυψέλη 1234 αύριο'), []);
  assert.equal(sealed('renew АВСРЕ1234F tomorrow')[0].text, 'АВСРЕ1234F');
});
const made = (d: string) => [...'0123456789'].map((c) => d + c).find(verhoeff)!, good = made('23456789012'), phone = made('91984501234');
test('twelve digits with the check digit of Aadhaar are a question without the word, certain beside it, and a payment number is only hidden', () => {
  const other = [...'0123456789'].map((c) => `23456789012${c}`).filter((n) => !verhoeff(n)); assert.ok(verhoeff('234567890124'));
  for (const s of [`note ${good} for later`, `note ${good.slice(0, 6)}\u200b${good.slice(6)}`]) { assert.equal(sealed(s)[0]?.kind, 'aadhaar', s); assert.ok(inDoubt(s)?.some((m) => m.is), s); assert.ok(leaks(s, me).includes('aadhaar')); assert.deepEqual(secret(s, s), [], 'they looked at it and said no'); assert.doesNotMatch(new Mask(me).hide(s), /\d{6}/); }
  for (const s of [`aadhaar ${good}`, `${good} is amma's aadhar`, `आधार ${good}`, `my aadhaar is ${phone}`, `${good.slice(0, 4)} ${good.slice(4, 8)} ${good.slice(8)}`]) { assert.equal(sealed(s)[0]?.kind, 'aadhaar', s); assert.equal(inDoubt(s), undefined, s); assert.ok(secret(s, s).length, s); }
  const words = [...good].map((c) => 'zero one two three four five six seven eight nine'.split(' ')[+c]).join(' '); assert.ok(inDoubt(`note ${words}`), 'said in words it is the same question'); assert.equal(inDoubt(`aadhaar ${words}`), undefined);
  for (const n of other) assert.deepEqual(sealed(`note ${n} for later`), [], n);
  for (const w of ['UPI ref', 'UTR', 'order no', 'UPI/']) { const s = `${w} ${good} paid 500`; assert.deepEqual(sealed(s), [], s); assert.doesNotMatch(new Mask(me).hide(s), /\d{12}/); }
});
test('a sign that nobody sees between the two words of a place hides nothing from the mask, and nor does a place typed in one word', () => {
  const at = { people: [], places: ['Lakeview Residency', 'Green Park'] } as never;
  for (const u of ['', ...SIGNS, ...MORE]) for (const s of [`meet at Lakeview${u}Residency`, `at Green${u}Park by six`, `at GREEN${u}PARK by six`, `at green${u}park by six`]) { const m = new Mask(at), t = m.hide(s); assert.doesNotMatch(t, /lake|resid|green|park/i, `${show(s)} -> ${show(t)}`); assert.deepEqual(leaks(t, at), []); if (u) assert.equal(m.show(t).text, s, show(s)); }
  for (const s of ['meet at LakeviewResidency', 'at greenpark by six']) assert.ok(leaks(s, at).includes('place'), s);
  assert.equal(new Mask(at).hide('a green parking lot'), 'a green parking lot');
});
test('a mobile number with 91 in front and the number of an account are not stopped for their check digit', () => {
  for (const s of ['electrician ko 91 7232779192 pe call karna kal', 'electrician ko 91 8682390749 pe call karna', 'rent goes to a/c 493212240639', `call the plumber on ${phone}`, `wa.me/${phone}`, `my account number is ${good}`, `rent goes to a/c ${good}`, `consignment ${good}`]) { assert.deepEqual(sealed(s), [], s); assert.doesNotMatch(new Mask(me).hide(s), /\d{12}/, s); }
});
