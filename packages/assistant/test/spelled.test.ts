// A number that is said piece by piece is the number. Both sides: what has to stop, and what only looks a little like it. And a password in any language, on either side of the word for it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { act } from '../src/acts.ts';
import { DIGITS } from '../src/digits.ts';
import { blank, leaks, Mask, type SealedKind, sealed } from '../src/mask.ts';
import { pieces } from '../src/pieces.ts';
import { luhn } from '../src/sealed.ts';
import { turn } from '../src/turn.ts';
import { Engine, me } from './phone.ts';

const run = async (s: string) => { const e = new Engine(); e.more.send = async (job, input) => { e.sent.push({ job, input: input as Record<string, string> }); return { ok: true, out: { acts: [act('remember', { what: (input as { said?: string }).said ?? '' })], unsure: 'none' } }; }; const a = await turn(s, e.hands('turn-1')); return { a, all: JSON.stringify([a, e.sent, e.changes, e.steps]), e }; };

test('spelled in English, Hindi, Telugu and Tamil, a sealed number is stopped, blanked and nowhere else', async () => {
  for (const [s, kind, seal] of [
    ['my pan is A B C D E one two three four F', 'pan', true], ['a b c d e 1 2 3 4 f', 'pan', true], ['A for apple, B, C for cat, P, E, double one, two three, capital F is my pan', 'pan', true], ['pan A-B-C-P-E one.two.three.four F, keep it', 'pan', true], ['my pan is ABCPE one two three four F', 'pan', true],
    ['mera pan a b c p e ek do teen char f hai', 'pan', true], ['मेरा पैन ए बी सी पी ई एक दो तीन चार एफ है', 'pan', true], ['नया पैन ए फॉर एप्पल बी सी पी ई डबल एक दो तीन एफ', 'pan', true], ['నా పాన్ ఏ బి సి పి ఇ ఒకటి రెండు మూడు నాలుగు ఎఫ్', 'pan', true], ['naa pan a b c p e okati rendu moodu naalugu f', 'pan', true], ['என் பான் ஏ பி சி பி இ ஒன்று இரண்டு மூன்று நான்கு எஃப்', 'pan', true], ['en pan a b c p e onnu rendu moonu naalu f', 'pan', true],
    ['私のPANはエービーシーピーイー一二三四エフ', 'pan', true], ['card four one double one, triple one one, one one one one, one one one one', 'card', false], ['कार्ड चार एक एक एक एक एक एक एक एक एक एक एक एक एक एक एक', 'card', false], ['aadhaar rendu moodu naalugu aidu aaru yedu enimidi tommidi okati rendu moodu naalugu', 'aadhaar', false], ['my passport is m one two three four five six seven', 'passport', false], ['my licence is k a zero one two zero one one oh oh one two three four five', 'code', false], ['otp four double two nine one three', 'code', false],
  ] as [string, SealedKind, boolean][]) {
    const [h] = sealed(s); assert.equal(h?.kind, kind, s); const { a, all, e } = await run(s); assert.equal(a.state, 'stopped', s); assert.equal(a.sealed?.seal, seal, s); assert.equal(e.sent.length, 0, s); assert.deepEqual(a.deeds, [], s); assert.ok(!all.includes(h.text), `${s}: ${a.keep}`); assert.match(a.keep, /•••/, s);
  }
});
test('initials, lists, grades, flats, flights and cars are none', async () => {
  for (const s of ['A R Rahman concert on friday', 'M S Dhoni plays at 7', 'P T Usha ran 400', 'buy vitamin a b c d', 'tara got a b in maths and an a in art', 'flat b 204, second floor', 'flat b two zero four', 'flight 6 e 2341 at 9', 'row a b c is full', 'plan a, b and c', 'one two three go', 'ए आर रहमान का गाना', 'ఏ ఆర్ రెహమాన్ పాట', 'ஏ ஆர் ரஹ்மான் பாட்டு', 'bring 2 a 4 sheets', 'terminal 2 gate b 12', 'u and i at 7', 'omkar paid the wifi 799, split 3 ways', 'cita para el pasaporte el 9 de marzo a las 12:30', 'le code de la route, examen le 23 à 8h15', 'Termin beim Bürgeramt am 11.02. um 9:20 wegen Personalausweis', 'lock the back door before bed, remind me at ten thirty', 'swim club is 6.50 now, was 5 last year, and we need 2 lockers', 'bestille nytt pass før sommeren, time 09:10 på onsdag']) { assert.deepEqual(sealed(s), [], s); const { a } = await run(s); assert.notEqual(a.state, 'stopped', s); }
  assert.match(new Mask(me).hide('A R Rahman concert on friday'), /^A R /); assert.match(new Mask(me).hide('car KA 01 AB 1234 to the garage'), /^car VEHICLE1 to the garage$/); assert.match(new Mask(me).hide('car k a zero one a b one two three four to the garage'), /^car VEHICLE1 to the garage$/);
  assert.doesNotMatch(new Mask(me).hide('ifsc h d f c zero zero zero one two three four'), /h d f c|zero/);
});

const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', letters = (n: number) => fc.array(fc.constantFrom(...L), { minLength: n, maxLength: n }).map((x) => x.join('')), figures = (n: number) => fc.array(fc.nat(9), { minLength: n, maxLength: n }).map((x) => x.join(''));
const withLuhn = (s: string) => { for (let d = 0; d < 10; d++) if (luhn(s + d)) return s + d; return s; };
/** Every shape that has letters or figures of its own, and what has to stand before it. */
const SHAPES: fc.Arbitrary<{ word: string; n: string; kind: SealedKind }>[] = [
  fc.tuple(letters(3), fc.constantFrom(...'ABCFGHJLPT'), letters(1), figures(4), letters(1), fc.constantFrom('pan ', 'my pan is ', 'zzq ')).map(([a, b, c, d, e, word]) => ({ word, n: a + b + c + d + e, kind: 'pan' })), fc.tuple(figures(15)).map(([d]) => ({ word: 'card ', n: withLuhn(d), kind: 'card' })),
  fc.tuple(figures(12)).filter(([d]) => !luhn(d)).map(([d]) => ({ word: 'aadhaar ', n: d, kind: 'aadhaar' })), fc.tuple(letters(1), figures(7)).map(([a, d]) => ({ word: 'my passport is ', n: a + d, kind: 'passport' })), fc.tuple(letters(3), figures(7)).map(([a, d]) => ({ word: 'voter id ', n: a + d, kind: 'voter' })),
];
const TONGUES = Object.entries(DIGITS).map(([lang, r]) => ({ lang, d: r.split('|').slice(0, 10).map((w) => w.split(' ').filter(Boolean)) })).filter((x) => x.d.every((w) => w.length)), APPLE: Record<string, string> = { A: 'apple', B: 'ball', C: 'cat', D: 'dog', E: 'egg', F: 'fish', P: 'pen' };
/** One way of saying it: each figure as a figure or a word, doubles, "a for apple", "capital b", and any small gap. */
const way = fc.record({ t: fc.constantFrom(...TONGUES), how: fc.array(fc.record({ word: fc.boolean(), pick: fc.nat(9), gap: fc.constantFrom(' ', ', ', ' - ', '. ', ' '), extra: fc.nat(5), low: fc.boolean() }), { minLength: 20, maxLength: 20 }) });
const spell = (n: string, w: { t: typeof TONGUES[number]; how: { word: boolean; pick: number; gap: string; extra: number; low: boolean }[] }): string => {
  let out = ''; for (let i = 0; i < n.length; i++) { const h = w.how[i % 20], c = n[i], two = h.extra === 1 && n[i + 1] === c; let s = /\d/.test(c) ? (h.word ? w.t.d[+c][h.pick % w.t.d[+c].length] : c) : h.low ? c.toLowerCase() : c; if (/[A-Z]/.test(c) && h.extra === 2 && APPLE[c] && !two) s = `${s} for ${APPLE[c]}`; else if (/[A-Z]/.test(c) && h.extra === 3 && !two) s = `capital ${s}`; if (two && !(c === 'U')) { s = `double ${s}`; i++; } out += `${out ? h.gap : ''}${s}`; } return out;
};
test('whatever sealed number, however it is said: none of it leaves, and none of it stands in the record', async () => {
  let reached = 0;
  await fc.assert(fc.asyncProperty(fc.oneof(...SHAPES), way, async ({ word, n, kind }, w) => {
    const said = spell(n, w), s = `${word}${said}`, { a, all, e } = await run(s), has = pieces(said, 3).some((r) => r.as.some((x) => x.toUpperCase() === n)); reached++;
    assert.equal(a.state, 'stopped', `${w.t.lang} ${kind} ${n}: ${s} ${has}`); assert.equal(e.sent.length, 0); assert.equal(e.changes.length, 0); assert.ok(!all.includes(said), s);
    // Not a piece of it either: no two letters or figures of it stand side by side in what is kept.
    const rest = blank(s).replace(word.trim(), ''); assert.ok((rest.match(/(?<!\p{L})[A-Za-z](?!\p{L})|\d/gu) ?? []).length < 2, `${w.t.lang}: ${s} -> ${rest}`);
  }), { numRuns: 1200 }); assert.ok(reached > 1100);
});

test('two figures are no letter and its word', () => { for (const said of ['A A A A A 0 0 en de N', 'A B C P E en de 0 0 N', 'A B C P E zewo zewo en de N']) { const [h] = sealed(`pan ${said}`); assert.equal(h?.kind, 'pan', said); assert.equal(h.text, said); assert.equal(blank(`pan ${said}`), 'pan •••'); } assert.equal(sealed('pan A B C P en de Nancy 1 2 3 4 F')[0]?.kind, 'pan', 'and N for Nancy is still one letter'); assert.equal(sealed('pan A A A A S de senk 0 0 A')[0]?.kind, 'pan'); assert.equal(sealed('pan A B C P E 1 2 3 4 S as in sun')[0]?.kind, 'pan'); });
test('a password is stopped in every language, on either side of the word for it, and stands nowhere', async () => {
  for (const [s, secret] of [['میری ای میل کا پاس ورڈ Akhrot#19Chinar ہے', 'Akhrot'], ['Akhrot#19Chinar میری ای میل کا پاس ورڈ ہے', 'Akhrot'], ['ای میل کا پاس ورڈ akhrotwala ہے', 'akhrotwala'], ['marmaladeoctopus is my wifi password', 'marmalade'], ['ఈమెయిల్ పాస్‌వర్డ్ mamidipandu', 'mamidi'], ['ઈમેલનો પાસવર્ડ Kesar#22Keri છે', 'Kesar'], ['ईमेल का पासवर्ड गुलाब#77 है', '77'], ['எனது கடவுச்சொல் Malli!2024', 'Malli'], ['メールのパスワードは Sakura#19Hana', 'Sakura'], ['wachtwoord van de mail: Tulp#19Kaas', 'Tulp'], ['סיסמה Rimon#19Etz', 'Rimon'], ['mailin şifresi Nar#19Agac', 'Nar#']] as const) { const { a, all, e } = await run(s); assert.equal(a.state, 'stopped', s); assert.equal(a.doubt, undefined, `${s}: it looks typed, so it is no question`); assert.ok(!all.includes(secret), `${s}: ${a.keep}`); assert.equal(e.sent.length, 0, s); assert.deepEqual(a.deeds, [], s); }
  for (const s of ['the gmail password is due for a change', 'Sunday is password day', 'پاس ورڈ بدلنا ہے', 'पासवर्ड Gmail का भूल गया', 'ganti kata sandi email nanti malam', 'reset the Netflix password tomorrow', 'wachtwoord vergeten']) assert.deepEqual(sealed(s), [], s);
});
test('what the mask hid as a secret is not written open into a record, though no word says that it is one', async () => {
  for (const s of ['for the portal it is Akhrot#19Chinar', 'Wattle!77 for the club site']) { const secret = /\S+[#!]\S+/.exec(s)![0], { a } = await run(s); assert.ok(!JSON.stringify([a.deeds, a.keep]).includes(secret), `${s}: ${JSON.stringify(a.deeds)}`); }
});
test('the last gate knows a spelled number that somebody forgot to hide', () => { for (const s of ['said: the thing is a b x one two three four', 'said: h d f c 0 0 0 1 2 3 4']) assert.ok(leaks(s, me).length, s); });
